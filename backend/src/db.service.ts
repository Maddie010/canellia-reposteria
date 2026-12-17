import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool, PoolClient, types } from 'pg';

// Tipos de PostgreSQL → JavaScript: DECIMAL/NUMERIC y BIGINT (COUNT, SUM) como número,
// fechas como texto (sin desfase de zona horaria). BOOLEAN ya llega como true/false.
types.setTypeParser(1700, v => parseFloat(v));                            // NUMERIC
types.setTypeParser(20, v => parseInt(v, 10));                            // BIGINT
types.setTypeParser(1082, v => v);                                        // DATE        → 'YYYY-MM-DD'
types.setTypeParser(1114, v => v.replace(' ', 'T').replace(/\.\d+$/, '')); // TIMESTAMP   → 'YYYY-MM-DDTHH:MM:SS'
types.setTypeParser(1184, v => v);                                        // TIMESTAMPTZ → texto tal cual

/** Convierte los marcadores ? en $1, $2, ... (PostgreSQL), sin tocar los ? que estén dentro de textos entre comillas. */
export function aPlaceholders(sql: string): string {
  let n = 0, comilla = false, salida = '';
  for (const ch of sql) {
    if (ch === "'") comilla = !comilla;
    salida += ch === '?' && !comilla ? `$${++n}` : ch;
  }
  return salida;
}

/** Conexión de transacción: c.query(sql, params) con signos ? como parámetros. */
export interface Tx { query(texto: string, params?: any[]): Promise<any[]>; }

@Injectable()
export class DbService implements OnModuleInit, OnModuleDestroy {
  private log = new Logger('DB');
  readonly pool: Pool;

  constructor() {
    const ssl = process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined;
    this.pool = process.env.DATABASE_URL
      ? new Pool({ connectionString: process.env.DATABASE_URL, ssl, max: 10, connectionTimeoutMillis: 5000 })
      : new Pool({
          host: process.env.DB_HOST || 'localhost',
          port: Number(process.env.DB_PORT || 5432),
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASSWORD ?? '',
          database: process.env.DB_NAME || 'canellia',
          ssl,
          max: 10,
          connectionTimeoutMillis: 5000,
        });
    // Un error en una conexión inactiva no debe tumbar el proceso.
    this.pool.on('error', e => this.log.error(`Error en conexión inactiva: ${e.message}`));
  }

  async onModuleInit() {
    // Reintenta unos segundos: en Docker/Kubernetes la base puede tardar en arrancar.
    const max = Number(process.env.DB_REINTENTOS || 15);
    for (let i = 1; i <= max; i++) {
      try {
        await this.pool.query('SELECT 1');
        this.log.log('Conectado a PostgreSQL');
        return;
      } catch (e: any) {
        this.log.warn(`Esperando a PostgreSQL (${i}/${max}): ${e.message || e.code}`);
        if (i < max) await new Promise(r => setTimeout(r, 2000));
      }
    }
    // Sin base de datos el backend no debe arrancar.
    throw new Error('No se pudo conectar con PostgreSQL. Revisa DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME o DATABASE_URL.');
  }

  async query<T = any>(texto: string, params: any[] = []): Promise<T[]> {
    const r = await this.pool.query(aPlaceholders(texto), params);
    return r.rows as T[];
  }

  async one<T = any>(texto: string, params: any[] = []): Promise<T | undefined> {
    return (await this.query<T>(texto, params))[0];
  }

  async tx<T>(fn: (c: Tx) => Promise<T>): Promise<T> {
    const con: PoolClient = await this.pool.connect();
    try {
      await con.query('BEGIN');
      const r = await fn({ query: async (t, p = []) => (await con.query(aPlaceholders(t), p)).rows });
      await con.query('COMMIT');
      return r;
    } catch (e) {
      await con.query('ROLLBACK');
      throw e;
    } finally {
      con.release();
    }
  }

  onModuleDestroy() {
    return this.pool.end();
  }
}
