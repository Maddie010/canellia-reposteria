import { createHash } from 'crypto';
import { DbService } from '../db.service';

/** Huella de la contraseña: al cambiarla, los tokens anteriores dejan de servir. */
export const huella = (hash: string) => createHash('sha256').update(hash).digest('hex').slice(0, 16);

let tabla: Promise<unknown> | undefined;
export function tablaRevocados(db: DbService) {
  return (tabla ??= db.query('CREATE TABLE IF NOT EXISTS sesiones_cerradas (jti TEXT PRIMARY KEY, expira TIMESTAMPTZ NOT NULL)'));
}
