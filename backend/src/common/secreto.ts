import { randomBytes } from 'crypto';
import { DbService } from '../db.service';

/**
 * Si JWT_SECRET falta o es uno de los textos de ejemplo del repositorio, se usa un secreto
 * aleatorio guardado en PostgreSQL (el mismo para todas las réplicas).
 */
export async function prepararSecreto() {
  const s = process.env.JWT_SECRET || '';
  if (s.length >= 24 && !/^(cambia|secreto)/i.test(s)) return;
  const db = new DbService();
  await db.onModuleInit();
  try {
    await db.query('CREATE TABLE IF NOT EXISTS secreto_app (id INT PRIMARY KEY, valor TEXT NOT NULL)');
  } catch {
    // Otra réplica la está creando en este momento.
  }
  await db.query('INSERT INTO secreto_app (id, valor) VALUES (1, ?) ON CONFLICT DO NOTHING', [randomBytes(48).toString('hex')]);
  process.env.JWT_SECRET = (await db.one<{ valor: string }>('SELECT valor FROM secreto_app WHERE id = 1'))!.valor;
  await db.onModuleDestroy();
}
