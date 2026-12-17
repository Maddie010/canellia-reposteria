import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes, randomInt } from 'crypto';
import { DbService, Tx } from '../db.service';
import { exigirSegura, navegador, nuevoId } from '../common/utils';
import { CaptchaService } from './captcha.service';
import { MailService } from './mail.service';
import { huella, tablaRevocados } from '../common/sesion';
import { CambiarPasswordDto, LoginDto, RegistroDto, ResetDto, PerfilDto, CodigoDto } from './auth.dto';

const MAX_INTENTOS = Number(process.env.MAX_INTENTOS || 3);
const BLOQUEO_MIN = Number(process.env.BLOQUEO_MINUTOS || 2);
const CODIGO_MIN = 10;
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

const SEL_USUARIO = `
  SELECT u.id, u.nombre, u.email, u.password_hash, u.hash_algoritmo, u.telefono, u.foto, u.activo, u.cliente_id, r.nombre AS rol,
         c.fecha_nacimiento
  FROM usuarios u JOIN roles r ON r.id = u.rol_id LEFT JOIN clientes c ON c.id = u.cliente_id`;

// Contador de errores del código, separado de los intentos de inicio de sesión.
const claveCodigo = (email: string) => 'c:' + sha256(email);

@Injectable()
export class AuthService {
  constructor(private db: DbService, private jwt: JwtService, private captcha: CaptchaService, private mail: MailService) {}

  // ---------- Log de accesos: usuario, IP, evento, navegador, fecha y hora ----------
  async registrarAcceso(email: string, evento: string, ip: string, ua: string) {
    await this.db.query(
      'INSERT INTO accesos_log (usuario_email, evento, ip, navegador, fecha) VALUES (?, ?, ?, ?, NOW())',
      [email, evento, ip, navegador(ua)],
    );
  }

  private publico(u: any) {
    return {
      id: u.id, nombre: u.nombre, email: u.email, rol: u.rol, clienteId: u.cliente_id || null,
      telefono: u.telefono || '', foto: u.foto || '', activo: u.activo, eliminado: false,
      fechaNacimiento: u.fecha_nacimiento || null,
    };
  }

  private async emitir(u: any) {
    const token = await this.jwt.signAsync({ sub: u.id, email: u.email, rol: u.rol, nombre: u.nombre, pv: huella(u.password_hash), jti: randomBytes(16).toString('hex') });
    return { token, user: this.publico(u) };
  }

  // ---------- Registro con validación de fortaleza y contraseña encriptada (bcrypt) ----------
  async registrar(d: RegistroDto, ip: string, ua: string) {
    const email = d.email.trim().toLowerCase();
    const f = exigirSegura(d.password);
    const nac = new Date(d.fechaNacimiento);
    const edad = (Date.now() - nac.getTime()) / 31557600000;
    if (isNaN(edad) || edad < 18 || edad > 110) throw new BadRequestException('Debes tener al menos 18 años para registrarte.');
    if (await this.db.one('SELECT 1 FROM usuarios WHERE email = ? UNION SELECT 1 FROM clientes WHERE email = ?', [email, email]))
      throw new ConflictException('Ese correo ya está registrado. Inicia sesión.');

    const hash = await bcrypt.hash(d.password, 10);
    const clienteId = nuevoId('c', 10), usuarioId = nuevoId('u', 10);
    await this.db.tx(async c => {
      await c.query(
        `INSERT INTO clientes (id, nombre, telefono, email, fecha_nacimiento, activo, eliminado, creado)
         VALUES (?,?,?,?,?,TRUE,FALSE,CURRENT_DATE)`,
        [clienteId, d.nombre.trim(), d.telefono.trim(), email, d.fechaNacimiento.slice(0, 10)],
      );
      await c.query(
        `INSERT INTO usuarios (id, nombre, email, password_hash, hash_algoritmo, rol_id, cliente_id, telefono, activo, eliminado, creado)
         VALUES (?,?,?,?,'bcrypt',2,?,?,TRUE,FALSE,CURRENT_DATE)`,
        [usuarioId, d.nombre.trim(), email, hash, clienteId, d.telefono.trim()],
      );
    });
    await this.registrarAcceso(email, 'ingreso', ip, ua);
    const u = await this.db.one(`${SEL_USUARIO} WHERE u.id = ?`, [usuarioId]);
    return { ...(await this.emitir(u)), fuerza: f.nivel };
  }

  // ---------- Login: CAPTCHA + 3 intentos + bloqueo temporal ----------
  async login(d: LoginDto, ip: string, ua: string) {
    const email = d.email.trim().toLowerCase();

    // Aviso rápido si ya está bloqueada. La comprobación que manda es la de la transacción.
    const bl = await this.db.one<{ seg: number }>(
      `SELECT GREATEST(0, CEIL(EXTRACT(EPOCH FROM (bloqueado_hasta - clock_timestamp()::timestamp))))::int AS seg
       FROM intentos_login WHERE email = ?`,
      [email],
    );
    if (bl && bl.seg > 0) this.bloqueada(bl.seg);

    if (!(await this.captcha.verificar(d.captchaId, d.captchaTexto)))
      throw new BadRequestException('El código de verificación no coincide. Inténtalo con el nuevo código.');

    // Atómico: la fila del correo queda bloqueada hasta el COMMIT, así los intentos simultáneos
    // (también desde otras réplicas) se atienden de uno en uno. Los errores se lanzan DESPUÉS
    // del COMMIT para que el contador no se deshaga con un ROLLBACK.
    const r = await this.db.tx(async c => {
      const [fila] = await c.query(
        `INSERT INTO intentos_login (email, intentos) VALUES (?, 0)
         ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
         RETURNING intentos,
           GREATEST(0, CEIL(EXTRACT(EPOCH FROM (bloqueado_hasta - clock_timestamp()::timestamp))))::int AS seg`,
        [email],
      );
      // Durante el bloqueo no se mira la contraseña, aunque sea correcta.
      if (fila.seg > 0) return { tipo: 'bloqueada' as const, seg: fila.seg as number };

      const [u] = await c.query(`${SEL_USUARIO} WHERE u.email = ? AND u.eliminado = FALSE`, [email]);
      let correcto = false;
      if (u && u.hash_algoritmo === 'sha256-demo') {
        // Cuentas antiguas: se validan una vez y se convierten a bcrypt.
        correcto = sha256(d.password) === u.password_hash;
        if (correcto) {
          u.password_hash = await bcrypt.hash(d.password, 10);
          await c.query(`UPDATE usuarios SET password_hash = ?, hash_algoritmo = 'bcrypt' WHERE id = ?`, [u.password_hash, u.id]);
        }
      } else if (u) {
        correcto = await bcrypt.compare(d.password, u.password_hash);
      }

      if (!correcto) {
        const intentos = fila.intentos + 1;
        if (intentos >= MAX_INTENTOS) {
          await c.query(
            `UPDATE intentos_login SET intentos = 0,
               bloqueado_hasta = clock_timestamp()::timestamp + make_interval(mins => ?::int) WHERE email = ?`,
            [BLOQUEO_MIN, email],
          );
          return { tipo: 'bloqueo' as const };
        }
        await c.query('UPDATE intentos_login SET intentos = ?, bloqueado_hasta = NULL WHERE email = ?', [intentos, email]);
        return { tipo: 'fallo' as const, quedan: MAX_INTENTOS - intentos };
      }
      if (!u.activo) return { tipo: 'inactivo' as const };
      await c.query('DELETE FROM intentos_login WHERE email = ?', [email]);
      return { tipo: 'ok' as const, u };
    });

    if (r.tipo === 'bloqueada') this.bloqueada(r.seg);
    if (r.tipo === 'bloqueo') {
      await this.registrarAcceso(email, 'bloqueo temporal', ip, ua);
      throw new HttpException(
        { statusCode: 423, message: `Tercer intento fallido. Cuenta bloqueada por ${BLOQUEO_MIN} minutos.`, segundos: BLOQUEO_MIN * 60 },
        423,
      );
    }
    if (r.tipo === 'fallo') {
      await this.registrarAcceso(email, 'intento fallido', ip, ua);
      throw new UnauthorizedException(`Correo o contraseña incorrectos. Te quedan ${r.quedan} intentos.`);
    }
    if (r.tipo === 'inactivo') throw new ForbiddenException('Usuario desactivado. Contacta a la administración.');
    await this.registrarAcceso(email, 'ingreso', ip, ua);
    return this.emitir(r.u);
  }

  private bloqueada(seg: number): never {
    const min = Math.floor(seg / 60), s = seg % 60;
    throw new HttpException(
      { statusCode: 423, message: `Cuenta bloqueada temporalmente. Intenta de nuevo en ${min ? min + ' min ' : ''}${s} s.`, segundos: seg },
      423,
    );
  }

  async salir(email: string, jti: string, exp: number, ip: string, ua: string) {
    await tablaRevocados(this.db);
    await this.db.query('DELETE FROM sesiones_cerradas WHERE expira < NOW()');
    await this.db.query('INSERT INTO sesiones_cerradas (jti, expira) VALUES (?, to_timestamp(?::bigint)) ON CONFLICT DO NOTHING', [jti, exp]);
    await this.registrarAcceso(email, 'salida', ip, ua);
    return { ok: true };
  }

  async yo(id: string) {
    const u = await this.db.one(`${SEL_USUARIO} WHERE u.id = ? AND u.eliminado = FALSE`, [id]);
    if (!u || !u.activo) throw new UnauthorizedException('Tu usuario ya no está disponible.');
    return this.publico(u);
  }

  // ---------- Mi perfil: cada usuario edita solo sus datos (el id sale del token) ----------
  async editarPerfil(id: string, d: PerfilDto, ip: string, ua: string) {
    const email = d.email.trim().toLowerCase();
    try {
      await this.db.tx(async c => {
        const [u] = await c.query('SELECT email, password_hash, cliente_id FROM usuarios WHERE id = ? FOR NO KEY UPDATE', [id]);
        const cambiaCorreo = email !== u.email;
        if ((cambiaCorreo || d.nueva) && !(await bcrypt.compare(d.actual, u.password_hash)))
          throw new BadRequestException('Escribe tu contraseña actual correcta para cambiar el correo o la contraseña.');
        let hash: string | null = null;
        if (d.nueva) { exigirSegura(d.nueva); hash = await bcrypt.hash(d.nueva, 10); }
        const tel = d.telefono.trim();
        if (u.cliente_id) {
          const edad = (Date.now() - new Date(d.fechaNacimiento).getTime()) / 31557600000;
          if (!tel || !(edad >= 18 && edad <= 110)) throw new BadRequestException('Escribe tu teléfono y una fecha de nacimiento válida (mayor de 18 años).');
          await c.query('UPDATE clientes SET nombre = ?, email = ?, telefono = ?, fecha_nacimiento = ? WHERE id = ?',
            [d.nombre.trim(), email, tel, d.fechaNacimiento, u.cliente_id]);
        }
        await c.query(
          `UPDATE usuarios SET nombre = ?, email = ?, telefono = ?, password_hash = COALESCE(?::text, password_hash),
             hash_algoritmo = CASE WHEN ?::text IS NULL THEN hash_algoritmo ELSE 'bcrypt' END WHERE id = ?`,
          [d.nombre.trim(), email, tel || null, hash, hash, id],
        );
        // Los enlaces de recuperación enviados antes dejan de servir.
        if (cambiaCorreo || hash) await c.query('UPDATE tokens_recuperacion SET usado = TRUE WHERE usuario_id = ? AND usado = FALSE', [id]);
      });
    } catch (e: any) {
      if (e.code === '23505') throw new ConflictException('Ese correo ya está registrado.');
      throw e;
    }
    await this.registrarAcceso(email, 'perfil actualizado', ip, ua);
    return this.emitir(await this.db.one(`${SEL_USUARIO} WHERE u.id = ?`, [id]));
  }

  // ---------- Recuperar contraseña: código de 6 dígitos, un solo uso, vence en 10 minutos ----------
  async olvido(emailRaw: string, ip: string, ua: string) {
    const email = emailRaw.trim().toLowerCase();
    const mensaje = 'Si la cuenta existe, se generó un código de verificación.';
    const t = await this.db.tx(async c => {
      const [u] = await c.query(
        'SELECT id, nombre, rol_id FROM usuarios WHERE email = ? AND eliminado = FALSE AND activo = TRUE FOR NO KEY UPDATE',
        [email],
      );
      if (!u) return null;
      const [n] = await c.query('SELECT COUNT(*) AS n FROM tokens_recuperacion WHERE usuario_id = ? AND expira > NOW()', [u.id]);
      if (n.n >= 3) return null; // máximo 3 códigos cada 10 minutos

      const codigo = String(randomInt(0, 1000000)).padStart(6, '0');
      // Solo vale el último código. Se guarda cifrado, nunca en claro.
      await c.query('UPDATE tokens_recuperacion SET usado = TRUE WHERE usuario_id = ? AND usado = FALSE', [u.id]);
      await c.query(
        `INSERT INTO tokens_recuperacion (token_hash, usuario_id, expira, usado)
         VALUES (?, ?, NOW() + make_interval(mins => ?::int), FALSE)`,
        [await bcrypt.hash(codigo, 8), u.id, CODIGO_MIN],
      );
      await c.query('DELETE FROM intentos_login WHERE email = ?', [claveCodigo(email)]);
      return { codigo, nombre: u.nombre as string, rol: u.rol_id as number };
    });
    if (!t) return { mensaje };

    void this.mail.enviarRecuperacion(email, t.nombre, t.codigo, CODIGO_MIN)
      .then(enviado => (enviado ? undefined : this.registrarAcceso(email, 'error al enviar correo', ip, ua)))
      .catch(() => undefined);
    await this.registrarAcceso(email, 'recuperación solicitada', ip, ua);
    // SOLO PARA DEMOSTRACIÓN. Nunca se muestra el código de un administrador.
    const mostrar = process.env.MOSTRAR_CODIGO_PRUEBA === 'true' && t.rol === 2;
    return mostrar ? { mensaje, codigoPrueba: t.codigo } : { mensaje };
  }

  /** Devuelve el código vigente si es correcto. Al tercer error el código se anula. */
  private async comprobarCodigo(c: Tx, email: string, codigo: string) {
    const [u] = await c.query('SELECT id FROM usuarios WHERE email = ? AND eliminado = FALSE AND activo = TRUE FOR NO KEY UPDATE', [email]);
    if (!u) return null;
    const [t] = await c.query('SELECT token_hash FROM tokens_recuperacion WHERE usuario_id = ? AND usado = FALSE AND expira > NOW()', [u.id]);
    if (!t) return null;
    if (await bcrypt.compare(codigo, t.token_hash)) return { id: u.id as string, hash: t.token_hash as string };
    const [f] = await c.query(
      `INSERT INTO intentos_login (email, intentos) VALUES (?, 1)
       ON CONFLICT (email) DO UPDATE SET intentos = LEAST(intentos_login.intentos + 1, 3) RETURNING intentos`,
      [claveCodigo(email)],
    );
    if (f.intentos >= 3) await c.query('UPDATE tokens_recuperacion SET usado = TRUE WHERE usuario_id = ?', [u.id]);
    return null;
  }

  private codigoInvalido(): never {
    throw new BadRequestException('Código incorrecto o vencido. Tras 3 errores debes solicitar uno nuevo.');
  }

  async verificarCodigo(d: CodigoDto) {
    const r = await this.db.tx(c => this.comprobarCodigo(c, d.email.trim().toLowerCase(), d.codigo));
    if (!r) this.codigoInvalido();
    return { ok: true };
  }

  async restablecer(d: ResetDto, ip: string, ua: string) {
    exigirSegura(d.password);
    const email = d.email.trim().toLowerCase();
    const hash = await bcrypt.hash(d.password, 10);
    // El error se lanza después del COMMIT para que el contador de intentos quede guardado.
    const ok = await this.db.tx(async c => {
      const r = await this.comprobarCodigo(c, email, d.codigo);
      if (!r) return false;
      await c.query('UPDATE tokens_recuperacion SET usado = TRUE WHERE token_hash = ?', [r.hash]);
      await c.query(`UPDATE usuarios SET password_hash = ?, hash_algoritmo = 'bcrypt' WHERE id = ?`, [hash, r.id]);
      // Un bloqueo de inicio de sesión vigente se respeta.
      await c.query(
        'DELETE FROM intentos_login WHERE email IN (?, ?) AND (bloqueado_hasta IS NULL OR bloqueado_hasta <= clock_timestamp()::timestamp)',
        [email, claveCodigo(email)],
      );
      return true;
    });
    if (!ok) this.codigoInvalido();
    await this.registrarAcceso(email, 'contraseña restablecida', ip, ua);
    return { ok: true, mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' };
  }

  async cambiarPassword(id: string, d: CambiarPasswordDto, ip: string, ua: string) {
    const u = await this.db.one('SELECT email, password_hash FROM usuarios WHERE id = ?', [id]);
    if (!u || !(await bcrypt.compare(d.actual, u.password_hash))) throw new BadRequestException('La contraseña actual no es correcta.');
    exigirSegura(d.nueva);
    await this.db.query(`UPDATE usuarios SET password_hash = ?, hash_algoritmo = 'bcrypt' WHERE id = ?`, [await bcrypt.hash(d.nueva, 10), id]);
    await this.registrarAcceso(u.email, 'contraseña cambiada', ip, ua);
    // Token nuevo para esta sesión; los anteriores quedan invalidados.
    const nuevo = await this.db.one(`${SEL_USUARIO} WHERE u.id = ?`, [id]);
    return { ok: true, token: (await this.emitir(nuevo)).token };
  }
}
