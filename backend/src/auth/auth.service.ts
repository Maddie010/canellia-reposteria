import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { DbService } from '../db.service';
import { fuerza, navegador, nuevoId } from '../common/utils';
import { CaptchaService } from './captcha.service';
import { MailService } from './mail.service';
import { huella, tablaRevocados } from '../common/sesion';
import { CambiarPasswordDto, LoginDto, RegistroDto, ResetDto } from './auth.dto';

const MAX_INTENTOS = Number(process.env.MAX_INTENTOS || 3);
const BLOQUEO_MIN = Number(process.env.BLOQUEO_MINUTOS || 2);
const RECUP_MIN = Number(process.env.RECUPERACION_MINUTOS || 30);
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

const SEL_USUARIO = `
  SELECT u.id, u.nombre, u.email, u.password_hash, u.hash_algoritmo, u.telefono, u.foto, u.activo, u.cliente_id, r.nombre AS rol,
         c.fecha_nacimiento, c.es_madre
  FROM usuarios u JOIN roles r ON r.id = u.rol_id LEFT JOIN clientes c ON c.id = u.cliente_id`;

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
      fechaNacimiento: u.fecha_nacimiento || null, esMadre: !!u.es_madre,
    };
  }

  private async emitir(u: any) {
    const token = await this.jwt.signAsync({ sub: u.id, email: u.email, rol: u.rol, nombre: u.nombre, pv: huella(u.password_hash), jti: randomBytes(16).toString('hex') });
    return { token, user: this.publico(u) };
  }

  // ---------- Registro con validación de fortaleza y contraseña encriptada (bcrypt) ----------
  async registrar(d: RegistroDto, ip: string, ua: string) {
    const email = d.email.trim().toLowerCase();
    const f = fuerza(d.password);
    if (f.pts < 3) throw new BadRequestException(`Contraseña ${f.nivel}: usa 8+ caracteres con mayúsculas, minúsculas y números.`);
    const nac = new Date(d.fechaNacimiento);
    const edad = (Date.now() - nac.getTime()) / 31557600000;
    if (isNaN(edad) || edad < 12 || edad > 110) throw new BadRequestException('Escribe una fecha de nacimiento válida.');
    if (await this.db.one('SELECT 1 FROM usuarios WHERE email = ? UNION SELECT 1 FROM clientes WHERE email = ?', [email, email]))
      throw new ConflictException('Ese correo ya está registrado. Inicia sesión.');

    const hash = await bcrypt.hash(d.password, 10);
    const clienteId = nuevoId('c', 10), usuarioId = nuevoId('u', 10);
    await this.db.tx(async c => {
      await c.query(
        `INSERT INTO clientes (id, nombre, telefono, email, fecha_nacimiento, es_madre, activo, eliminado, creado)
         VALUES (?,?,?,?,?,?,TRUE,FALSE,CURRENT_DATE)`,
        [clienteId, d.nombre.trim(), d.telefono.trim(), email, d.fechaNacimiento.slice(0, 10), !!d.esMadre],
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

    const bl = await this.db.one<{ seg: number }>(
      `SELECT GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (bloqueado_hasta - NOW()))))::int AS seg FROM intentos_login WHERE email = ?`,
      [email],
    );
    if (bl && bl.seg > 0) this.bloqueada(bl.seg);

    if (!(await this.captcha.verificar(d.captchaId, d.captchaTexto)))
      throw new BadRequestException('El código de verificación no coincide. Inténtalo con el nuevo código.');

    const u = await this.db.one(`${SEL_USUARIO} WHERE u.email = ? AND u.eliminado = FALSE`, [email]);
    let correcto = false;
    if (u && u.hash_algoritmo === 'sha256-demo') {
      // Cuenta cargada con el hash de demostración: se valida una vez y se migra a bcrypt.
      correcto = sha256(d.password) === u.password_hash;
      if (correcto) {
        u.password_hash = await bcrypt.hash(d.password, 10);
        await this.db.query(`UPDATE usuarios SET password_hash = ?, hash_algoritmo = 'bcrypt' WHERE id = ?`, [u.password_hash, u.id]);
      }
    } else if (u) {
      correcto = await bcrypt.compare(d.password, u.password_hash);
    }

    if (!correcto) {
      await this.db.query(
        `INSERT INTO intentos_login (email, intentos) VALUES (?, 1)
         ON CONFLICT (email) DO UPDATE SET intentos = intentos_login.intentos + 1`,
        [email],
      );
      const r = await this.db.one<{ intentos: number }>('SELECT intentos FROM intentos_login WHERE email = ?', [email]);
      if (r!.intentos >= MAX_INTENTOS) {
        await this.db.query(
          `UPDATE intentos_login SET intentos = 0, bloqueado_hasta = NOW() + make_interval(mins => ?::int) WHERE email = ?`,
          [BLOQUEO_MIN, email],
        );
        await this.registrarAcceso(email, 'bloqueo temporal', ip, ua);
        throw new HttpException(
          { statusCode: 423, message: `Tercer intento fallido. Cuenta bloqueada por ${BLOQUEO_MIN} minutos.`, segundos: BLOQUEO_MIN * 60 },
          423,
        );
      }
      await this.registrarAcceso(email, 'intento fallido', ip, ua);
      throw new UnauthorizedException(`Correo o contraseña incorrectos. Te quedan ${MAX_INTENTOS - r!.intentos} intentos.`);
    }
    if (!u.activo) throw new ForbiddenException('Usuario desactivado. Contacta a la administración.');

    await this.db.query('DELETE FROM intentos_login WHERE email = ?', [email]);
    await this.registrarAcceso(email, 'ingreso', ip, ua);
    return this.emitir(u);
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

  // ---------- Recuperar contraseña: token de un solo uso con vencimiento ----------
  async olvido(emailRaw: string, ip: string, ua: string) {
    const email = emailRaw.trim().toLowerCase();
    const mensaje = 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.';
    const u = await this.db.one('SELECT id, nombre FROM usuarios WHERE email = ? AND eliminado = FALSE AND activo = TRUE', [email]);
    if (!u) return { mensaje };

    // Máximo 3 solicitudes cada 30 minutos, para que no llenen de correos a nadie.
    const n = await this.db.one<{ n: number }>(
      'SELECT COUNT(*) AS n FROM tokens_recuperacion WHERE usuario_id = ? AND expira > NOW()', [u.id]);
    if (n!.n >= 3) return { mensaje };

    const token = randomBytes(32).toString('hex');
    // Solo vale el último enlace solicitado.
    await this.db.query('UPDATE tokens_recuperacion SET usado = TRUE WHERE usuario_id = ?', [u.id]);
    await this.db.query(
      `INSERT INTO tokens_recuperacion (token_hash, usuario_id, expira, usado)
       VALUES (?, ?, NOW() + make_interval(mins => ?::int), FALSE)`,
      [sha256(token), u.id, RECUP_MIN],
    );
    const base = (process.env.FRONTEND_URL || '').split(',')[0].trim() || 'http://localhost:5173';
    // El enlace solo sale por correo (nunca en la respuesta). Sin await: tarda igual exista o no la cuenta.
    void this.mail.enviarRecuperacion(email, u.nombre, `${base}/reset/${token}`, RECUP_MIN).catch(() => false);
    await this.registrarAcceso(email, 'recuperación solicitada', ip, ua);
    return { mensaje };
  }

  async restablecer(d: ResetDto, ip: string, ua: string) {
    const f = fuerza(d.password);
    if (f.pts < 3) throw new BadRequestException(`Contraseña ${f.nivel}: usa 8+ caracteres con mayúsculas, minúsculas y números.`);
    const hash = await bcrypt.hash(d.password, 10);
    const email = await this.db.tx(async c => {
      // Marcar y comprobar en una sola sentencia: el enlace no se puede usar dos veces a la vez.
      const [t] = await c.query(
        'UPDATE tokens_recuperacion SET usado = TRUE WHERE token_hash = ? AND usado = FALSE AND expira > NOW() RETURNING usuario_id',
        [sha256(d.token)],
      );
      if (!t) throw new BadRequestException('El enlace venció o no es válido. Solicita uno nuevo.');
      const [u] = await c.query(
        `UPDATE usuarios SET password_hash = ?, hash_algoritmo = 'bcrypt' WHERE id = ? AND activo = TRUE AND eliminado = FALSE RETURNING email`,
        [hash, t.usuario_id],
      );
      if (!u) throw new BadRequestException('El usuario ya no está disponible.');
      await c.query('DELETE FROM intentos_login WHERE email = ?', [u.email]);
      return u.email as string;
    });
    await this.registrarAcceso(email, 'contraseña restablecida', ip, ua);
    return { ok: true, mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' };
  }

  async cambiarPassword(id: string, d: CambiarPasswordDto, ip: string, ua: string) {
    const u = await this.db.one('SELECT email, password_hash FROM usuarios WHERE id = ?', [id]);
    if (!u || !(await bcrypt.compare(d.actual, u.password_hash))) throw new BadRequestException('La contraseña actual no es correcta.');
    const f = fuerza(d.nueva);
    if (f.pts < 3) throw new BadRequestException(`Contraseña ${f.nivel}: usa 8+ caracteres con mayúsculas, minúsculas y números.`);
    await this.db.query(`UPDATE usuarios SET password_hash = ?, hash_algoritmo = 'bcrypt' WHERE id = ?`, [await bcrypt.hash(d.nueva, 10), id]);
    await this.registrarAcceso(u.email, 'contraseña cambiada', ip, ua);
    // Token nuevo para esta sesión; los anteriores quedan invalidados.
    const nuevo = await this.db.one(`${SEL_USUARIO} WHERE u.id = ?`, [id]);
    return { ok: true, token: (await this.emitir(nuevo)).token };
  }
}
