import { Injectable } from '@nestjs/common';
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import { DbService } from '../db.service';
import { dibujarCaptcha } from './captcha.imagen';

const ABC = 'ACDEFHJKLMNPRTUVWXY347';
const VIDA_MS = 5 * 60 * 1000;

/**
 * El servidor entrega solo una imagen PNG (píxeles): el código no viaja como texto.
 * El identificador lleva expiración, un valor aleatorio y un HMAC. Cada identificador
 * sirve una sola vez, también con varias réplicas (se anota en PostgreSQL).
 */
@Injectable()
export class CaptchaService {
  private tabla?: Promise<unknown>;

  constructor(private db: DbService) {}

  private firmar(codigo: string, exp: string, azar: string) {
    return createHmac('sha256', process.env.JWT_SECRET!).update(`captcha|${codigo}|${exp}|${azar}`).digest('hex');
  }

  generar() {
    const codigo = Array.from({ length: 5 }, () => ABC[randomInt(ABC.length)]).join('');
    const exp = String(Date.now() + VIDA_MS);
    const azar = randomBytes(12).toString('hex');
    const id = Buffer.from(`${exp}.${azar}.${this.firmar(codigo, exp, azar)}`).toString('base64url');
    return { id, imagen: 'data:image/png;base64,' + dibujarCaptcha(codigo).toString('base64'), expiraEnSegundos: VIDA_MS / 1000 };
  }

  async verificar(id: string, texto: string): Promise<boolean> {
    const [exp, azar, firma] = Buffer.from(String(id), 'base64url').toString().split('.');
    if (!firma || !(Number(exp) > Date.now())) return false;

    this.tabla ??= this.db.query('CREATE TABLE IF NOT EXISTS captcha_usados (azar TEXT PRIMARY KEY, expira TIMESTAMPTZ NOT NULL)');
    await this.tabla;
    await this.db.query('DELETE FROM captcha_usados WHERE expira < NOW()');
    // Se quema el identificador acierte o no; si ya estaba anotado, se rechaza.
    const nuevo = await this.db.query(
      'INSERT INTO captcha_usados (azar, expira) VALUES (?, to_timestamp(?::bigint / 1000)) ON CONFLICT DO NOTHING RETURNING azar',
      [azar, exp],
    );
    if (!nuevo.length) return false;

    const esperada = Buffer.from(this.firmar(String(texto).trim().toUpperCase(), exp, azar));
    const recibida = Buffer.from(firma);
    return esperada.length === recibida.length && timingSafeEqual(esperada, recibida);
  }
}
