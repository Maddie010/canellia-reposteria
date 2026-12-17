import { Injectable } from '@nestjs/common';
import { DbService } from '../db.service';

@Injectable()
export class LogsService {
  constructor(private db: DbService) {}

  async listar(q: { evento?: string; usuario?: string; ip?: string; navegador?: string; desde?: string; hasta?: string; pagina?: number; limite?: number }) {
    const limite = Math.min(Math.max(Number(q.limite) || 10, 1), 200);
    const pagina = Math.max(Number(q.pagina) || 1, 1);
    const cond: string[] = [];
    const p: any[] = [];
    if (q.evento) { p.push(q.evento); cond.push('evento = ?'); }
    if (q.usuario) { p.push(`%${q.usuario.toLowerCase()}%`); cond.push('LOWER(usuario_email) LIKE ?'); }
    if (q.ip) { p.push(`%${q.ip}%`); cond.push('ip ILIKE ?'); }
    if (q.navegador) { p.push(`%${q.navegador}%`); cond.push('navegador ILIKE ?'); }
    if (q.desde) { p.push(q.desde); cond.push('fecha >= ?'); }
    if (q.hasta) { p.push(q.hasta); cond.push('fecha < (?::date + 1)'); }
    const where = cond.length ? 'WHERE ' + cond.join(' AND ') : '';
    const total = await this.db.one<{ n: number }>(`SELECT COUNT(*) AS n FROM accesos_log ${where}`, p);
    const items = await this.db.query(
      `SELECT id, usuario_email AS usuario, evento, ip, navegador, fecha FROM accesos_log ${where}
       ORDER BY fecha DESC, id DESC LIMIT ${limite} OFFSET ${(pagina - 1) * limite}`, p);
    return { total: total?.n || 0, pagina, limite, items };
  }

  async resumen() {
    const r = await this.db.one(
      `SELECT COUNT(CASE WHEN evento = 'ingreso' AND fecha::date = CURRENT_DATE THEN 1 END) AS ingresos_hoy,
              COUNT(CASE WHEN evento = 'intento fallido' THEN 1 END) AS intentos_fallidos,
              COUNT(CASE WHEN evento = 'bloqueo temporal' THEN 1 END) AS bloqueos
       FROM accesos_log`);
    return { ingresosHoy: r!.ingresos_hoy, intentosFallidos: r!.intentos_fallidos, bloqueos: r!.bloqueos };
  }

  bloqueados() {
    return this.db.query(
      `SELECT email, FLOOR(EXTRACT(EPOCH FROM (bloqueado_hasta - NOW())))::int AS segundos
       FROM intentos_login WHERE bloqueado_hasta > NOW() ORDER BY bloqueado_hasta DESC`);
  }

  async desbloquear(email: string) {
    await this.db.query('DELETE FROM intentos_login WHERE email = ?', [email.toLowerCase()]);
    return { ok: true };
  }
}
