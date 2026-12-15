import { randomBytes } from 'crypto';

export const navegador = (ua = ''): string =>
  ua.includes('Edg') ? 'Edge' : ua.includes('OPR') ? 'Opera' : ua.includes('Firefox') ? 'Firefox'
  : ua.includes('Chrome') ? 'Chrome' : ua.includes('Safari') ? 'Safari' : 'Otro';

export const ipDe = (req: any): string =>
  String(req?.ip || req?.socket?.remoteAddress || '').replace('::ffff:', '').slice(0, 45);

export const nuevoId = (prefijo: string, n = 8): string => prefijo + randomBytes(8).toString('hex').slice(0, n);

// Fortaleza de contraseña: 8+ caracteres, mayúsculas y minúsculas, números, símbolos.
export function fuerza(p = ''): { pts: number; nivel: 'débil' | 'intermedia' | 'fuerte' } {
  let pts = 0;
  if (p.length >= 8) pts++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) pts++;
  if (/\d/.test(p)) pts++;
  if (/[^A-Za-z0-9]/.test(p)) pts++;
  return { pts, nivel: pts <= 2 ? 'débil' : pts === 3 ? 'intermedia' : 'fuerte' };
}
