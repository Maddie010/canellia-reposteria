import { BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, Injectable, NotFoundException, OnApplicationBootstrap, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsEmail, IsIn, IsOptional, IsString, Length, MaxLength, MinLength } from 'class-validator';
import * as bcrypt from 'bcryptjs';
import { Auth, Sesion, Yo } from './common/auth.decorator';
import { exigirSegura, nuevoId } from './common/utils';
import { DbService, Tx } from './db.service';

class ActivoDto { @IsBoolean() activo: boolean; }

class UsuarioDto {
  @IsString() @MinLength(3, { message: 'Escribe el nombre completo.' }) @MaxLength(120)
  nombre: string;

  @IsEmail({}, { message: 'Escribe un correo válido.' }) @MaxLength(160)
  email: string;

  @IsIn(['administrador', 'cliente'], { message: 'El rol debe ser administrador o cliente.' })
  rol: 'administrador' | 'cliente';

  @IsOptional() @IsString() @MaxLength(20)
  telefono?: string;

  /** Obligatoria al crear; al editar solo si se quiere cambiar */
  @IsOptional() @IsString() @MaxLength(100)
  password?: string;

  /** Solo para clientes */
  @IsOptional() @IsDateString({}, { message: 'Fecha de nacimiento no válida.' })
  fechaNacimiento?: string;
}

const SEL = `SELECT u.id, u.nombre, u.email, r.nombre AS rol, u.telefono, u.activo, u.eliminado, c.fecha_nacimiento AS "fechaNacimiento"
  FROM usuarios u JOIN roles r ON r.id = u.rol_id LEFT JOIN clientes c ON c.id = u.cliente_id`;

@ApiTags('Usuarios y roles')
@Auth('administrador')
@Controller('usuarios')
export class UsuariosController {
  constructor(private db: DbService) {}

  @Get()
  @ApiOperation({ summary: 'Lista usuarios (incluye los eliminados lógicamente, sin contraseñas)' })
  listar() {
    return this.db.query(`${SEL} ORDER BY u.nombre`);
  }

  @Post()
  @ApiOperation({ summary: 'Crear usuario con rol' })
  async crear(@Body() d: UsuarioDto) {
    if (!d.password) throw new BadRequestException('La contraseña es obligatoria.');
    exigirSegura(d.password);
    const id = nuevoId('u', 10);
    const hash = await bcrypt.hash(d.password, 10);
    await this.guardando(async c => {
      const clienteId = d.rol === 'cliente' ? await this.cliente(c, d, null) : null;
      await c.query(
        `INSERT INTO usuarios (id, nombre, email, password_hash, hash_algoritmo, rol_id, cliente_id, telefono, activo, eliminado, creado)
         VALUES (?,?,?,?,'bcrypt',?,?,?,TRUE,FALSE,CURRENT_DATE)`,
        [id, d.nombre.trim(), d.email.trim().toLowerCase(), hash, d.rol === 'cliente' ? 2 : 1, clienteId, d.telefono?.trim() || null],
      );
    });
    return this.uno(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Editar datos, rol y (opcionalmente) contraseña' })
  async editar(@Param('id') id: string, @Body() d: UsuarioDto, @Yo() yo: Sesion) {
    if (id === yo.sub && d.rol !== 'administrador') throw new BadRequestException('No puedes quitarte tu propio rol de administrador.');
    let hash: string | null = null;
    if (d.password) { exigirSegura(d.password); hash = await bcrypt.hash(d.password, 10); }
    await this.guardando(async c => {
      const [u] = await c.query('SELECT cliente_id FROM usuarios WHERE id = ? AND eliminado = FALSE FOR NO KEY UPDATE', [id]);
      if (!u) throw new NotFoundException('Usuario no encontrado.');
      const clienteId = d.rol === 'cliente' ? await this.cliente(c, d, u.cliente_id) : null;
      await c.query(
        `UPDATE usuarios SET nombre = ?, email = ?, rol_id = ?, cliente_id = ?, telefono = ?,
           password_hash = COALESCE(?::text, password_hash), hash_algoritmo = CASE WHEN ?::text IS NULL THEN hash_algoritmo ELSE 'bcrypt' END
         WHERE id = ?`,
        [d.nombre.trim(), d.email.trim().toLowerCase(), d.rol === 'cliente' ? 2 : 1, clienteId, d.telefono?.trim() || null, hash, hash, id],
      );
    });
    return this.uno(id);
  }

  @Patch(':id/activo')
  @ApiOperation({ summary: 'Activar o desactivar' })
  async estado(@Param('id') id: string, @Body() d: ActivoDto, @Yo() yo: Sesion) {
    if (id === yo.sub && !d.activo) throw new BadRequestException('No puedes desactivar tu propia cuenta.');
    return this.marcar(id, 'UPDATE usuarios SET activo = ? WHERE id = ? AND eliminado = FALSE RETURNING id', [d.activo, id]);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminación lógica' })
  async eliminar(@Param('id') id: string, @Yo() yo: Sesion) {
    if (id === yo.sub) throw new BadRequestException('No puedes eliminar tu propia cuenta.');
    return this.marcar(id, 'UPDATE usuarios SET eliminado = TRUE WHERE id = ? AND eliminado = FALSE RETURNING id', [id]);
  }

  @Post(':id/restaurar') @HttpCode(200)
  @ApiOperation({ summary: 'Restaurar un usuario eliminado' })
  restaurar(@Param('id') id: string) {
    return this.marcar(id, 'UPDATE usuarios SET eliminado = FALSE, activo = TRUE WHERE id = ? RETURNING id', [id]);
  }

  private uno(id: string) {
    return this.db.one(`${SEL} WHERE u.id = ?`, [id]);
  }

  private async marcar(id: string, sql: string, params: any[]) {
    await this.guardando(async c => {
      if (!(await c.query(sql, params)).length) throw new NotFoundException('Usuario no encontrado.');
    });
    return this.uno(id);
  }

  /** Crea o actualiza la ficha de cliente que exige el rol cliente. */
  private async cliente(c: Tx, d: UsuarioDto, actual: string | null): Promise<string> {
    const email = d.email.trim().toLowerCase();
    let id = actual;
    if (!id) id = (await c.query('SELECT id FROM clientes WHERE email = ?', [email]))[0]?.id ?? null;
    if (!d.telefono?.trim() || !d.fechaNacimiento) throw new BadRequestException('Un cliente necesita teléfono y fecha de nacimiento.');
    const edad = (Date.now() - new Date(d.fechaNacimiento).getTime()) / 31557600000;
    if (edad < 18 || edad > 110) throw new BadRequestException('El cliente debe tener al menos 18 años.');
    const datos = [d.nombre.trim(), d.telefono.trim(), email, d.fechaNacimiento.slice(0, 10)];
    if (id) {
      await c.query('UPDATE clientes SET nombre = ?, telefono = ?, email = ?, fecha_nacimiento = ? WHERE id = ?', [...datos, id]);
      return id;
    }
    id = nuevoId('c', 10);
    await c.query('INSERT INTO clientes (nombre, telefono, email, fecha_nacimiento, id, creado) VALUES (?,?,?,?,?,CURRENT_DATE)', [...datos, id]);
    return id;
  }

  /** Transacción que nunca deja el sistema sin un administrador activo. */
  private async guardando(fn: (c: Tx) => Promise<void>) {
    try {
      await this.db.tx(async c => {
        await c.query('SELECT pg_advisory_xact_lock(724001)');
        await fn(c);
        if (!(await c.query('SELECT 1 FROM usuarios WHERE rol_id = 1 AND activo AND NOT eliminado LIMIT 1')).length)
          throw new BadRequestException('Debe quedar al menos un administrador activo.');
      });
    } catch (e: any) {
      if (e.code === '23505') throw new ConflictException('Ese correo ya está registrado (revisa también los eliminados).');
      throw e;
    }
  }
}

/** Crea el primer administrador desde variables de entorno: no hay credenciales escritas en el repositorio. */
@Injectable()
export class AdminInicial implements OnApplicationBootstrap {
  constructor(private db: DbService) {}
  // onApplicationBootstrap: se ejecuta cuando DbService ya comprobó la conexión.
  async onApplicationBootstrap() {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase(), clave = process.env.ADMIN_PASSWORD;
    if (!email || !clave) return;
    if (await this.db.one('SELECT 1 FROM usuarios WHERE rol_id = 1')) return;
    exigirSegura(clave);
    await this.db.query(`INSERT INTO usuarios (id, nombre, email, password_hash, rol_id, creado) VALUES ('admin', 'Administrador', ?, ?, 1, CURRENT_DATE)
      ON CONFLICT DO NOTHING`, [email, await bcrypt.hash(clave, 10)]);
  }
}
