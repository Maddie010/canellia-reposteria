import {
  applyDecorators, CanActivate, createParamDecorator, ExecutionContext, ForbiddenException, Injectable,
  SetMetadata, UnauthorizedException, UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { DbService } from '../db.service';
import { huella, tablaRevocados } from './sesion';

export interface Sesion { sub: string; email: string; rol: string; nombre: string; jti: string; pv: string; exp: number }

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwt: JwtService, private reflector: Reflector, private db: DbService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const [tipo, token] = String(req.headers.authorization || '').split(' ');
    if (tipo !== 'Bearer' || !token) throw new UnauthorizedException('Debes iniciar sesión.');
    try {
      req.user = await this.jwt.verifyAsync<Sesion>(token);
    } catch {
      throw new UnauthorizedException('Tu sesión venció o no es válida. Inicia sesión de nuevo.');
    }
    // El token no basta: el usuario debe seguir activo, con la misma contraseña y sin haber cerrado sesión.
    await tablaRevocados(this.db);
    const u = await this.db.one<{ password_hash: string; rol: string }>(
      `SELECT u.password_hash, r.nombre AS rol FROM usuarios u JOIN roles r ON r.id = u.rol_id
       WHERE u.id = ? AND u.activo = TRUE AND u.eliminado = FALSE
         AND NOT EXISTS (SELECT 1 FROM sesiones_cerradas s WHERE s.jti = ?)`,
      [req.user.sub, req.user.jti || ''],
    );
    if (!u || huella(u.password_hash) !== req.user.pv) throw new UnauthorizedException('Tu sesión ya no es válida. Inicia sesión de nuevo.');
    req.user.rol = u.rol;
    const roles = this.reflector.getAllAndOverride<string[]>('roles', [ctx.getHandler(), ctx.getClass()]);
    if (roles?.length && !roles.includes(req.user.rol)) throw new ForbiddenException('No tienes permiso para esta acción.');
    return true;
  }
}

/** @Auth() = cualquier usuario con sesión · @Auth('administrador') = solo ese rol (permisos). */
export const Auth = (...roles: string[]) =>
  applyDecorators(
    SetMetadata('roles', roles),
    UseGuards(JwtAuthGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Sin sesión o sesión vencida' }),
    ApiForbiddenResponse({ description: 'Sin permiso' }),
  );

export const Yo = createParamDecorator((_: unknown, ctx: ExecutionContext): Sesion => ctx.switchToHttp().getRequest().user);
