import { BadRequestException } from '@nestjs/common';
import { randomBytes } from 'crypto';

export const navegador = (ua = ''): string =>
  ua.includes('Edg') ? 'Edge' : ua.includes('OPR') ? 'Opera' : ua.includes('Firefox') ? 'Firefox'
  : ua.includes('Chrome') ? 'Chrome' : ua.includes('Safari') ? 'Safari' : 'Otro';

export const ipDe = (req: any): string =>
  String(req?.ip || req?.socket?.remoteAddress || '').replace('::ffff:', '').slice(0, 45);

export const nuevoId = (prefijo: string, n = 8): string => prefijo + randomBytes(8).toString('hex').slice(0, n);

// Fortaleza: 8+ caracteres, mayúsculas y minúsculas, números, símbolos. Menos de 8 siempre es débil.
export function fuerza(p = ''): { pts: number; nivel: 'débil' | 'intermedia' | 'fuerte' } {
  let pts = 0;
  if (p.length >= 8) pts++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) pts++;
  if (/\d/.test(p)) pts++;
  if (/[^A-Za-z0-9]/.test(p)) pts++;
  if (p.length < 8) pts = Math.min(pts, 2);
  return { pts, nivel: pts <= 2 ? 'débil' : pts === 3 ? 'intermedia' : 'fuerte' };
}

/** Rechaza contraseñas débiles. bcrypt solo usa los primeros 72 bytes, por eso hay un máximo. */
export function exigirSegura(p: string) {
  const f = fuerza(p);
  if (f.pts < 3) throw new BadRequestException(`Contraseña ${f.nivel}: usa 8+ caracteres con mayúsculas, minúsculas y números.`);
  if (Buffer.byteLength(p) > 72) throw new BadRequestException('La contraseña es demasiado larga (máximo 72 bytes).');
  return f;
}
