import { BadRequestException, Injectable } from '@nestjs/common';
import { DbService } from '../db.service';

export interface Reporte {
  titulo: string; tipo: string; desde: string; hasta: string;
  columnas: string[]; filas: (string | number)[][]; total: number;
  etiquetaGrafico: string; grafico: { x: string; y: number }[];
}
export const TIPOS = ['ventas', 'pedidos', 'clientes', 'productos', 'accesos'];
const LIMITE = 500;
const bs = (n: number) => 'Bs ' + Number(n || 0).toFixed(2);
const dia = (d: string) => String(d).slice(0, 10);

@Injectable()
export class ReportesService {
  constructor(private db: DbService) {}

  private fechas(desde?: string, hasta?: string) {
    const re = /^\d{4}-\d{2}-\d{2}$/;
    const h = hasta && re.test(hasta) ? hasta : new Date().toLocaleDateString('en-CA');
    const d = desde && re.test(desde) ? desde : new Date(Date.now() - 30 * 86400000).toLocaleDateString('en-CA');
    return { desde: d, hasta: h };
  }

  async generar(tipo: string, d?: string, h?: string): Promise<Reporte> {
    if (!TIPOS.includes(tipo)) throw new BadRequestException(`Tipo de reporte inválido. Usa: ${TIPOS.join(', ')}.`);
    const { desde, hasta } = this.fechas(d, h);
    const base = { tipo, desde, hasta };

    if (tipo === 'ventas') {
      const filas = await this.db.query(
        `SELECT id, fecha, cliente_nombre, metodo, estado, total FROM ventas WHERE fecha BETWEEN ? AND ? ORDER BY fecha DESC, hora DESC LIMIT ${LIMITE}`, [desde, hasta]);
      const n = await this.db.one<{ n: number }>('SELECT COUNT(*) AS n FROM ventas WHERE fecha BETWEEN ? AND ?', [desde, hasta]);
      const g = await this.db.query(
        `SELECT TO_CHAR(fecha, 'MM-DD') AS x, SUM(total) AS y FROM ventas WHERE estado = 'Completada' AND fecha BETWEEN ? AND ? GROUP BY fecha ORDER BY fecha DESC LIMIT 16`, [desde, hasta]);
      return { ...base, titulo: 'Reporte de ventas', columnas: ['Venta', 'Fecha', 'Cliente', 'Método', 'Estado', 'Total'],
        filas: filas.map(r => [r.id, dia(r.fecha), r.cliente_nombre, r.metodo, r.estado, bs(r.total)]), total: n!.n,
        etiquetaGrafico: 'Ventas completadas por día (Bs)', grafico: g.reverse().map(r => ({ x: r.x, y: Math.round(r.y * 100) / 100 })) };
    }
    if (tipo === 'pedidos') {
      const filas = await this.db.query(
        `SELECT p.id, p.entrega_fecha, c.nombre AS cliente, p.tipo, p.estado, p.total FROM pedidos p JOIN clientes c ON c.id = p.cliente_id
         WHERE p.entrega_fecha BETWEEN ? AND ? ORDER BY p.entrega_fecha DESC LIMIT ${LIMITE}`, [desde, hasta]);
      const n = await this.db.one<{ n: number }>('SELECT COUNT(*) AS n FROM pedidos WHERE entrega_fecha BETWEEN ? AND ?', [desde, hasta]);
      const g = await this.db.query(`SELECT estado AS x, COUNT(*) AS y FROM pedidos WHERE entrega_fecha BETWEEN ? AND ? GROUP BY estado ORDER BY y DESC`, [desde, hasta]);
      return { ...base, titulo: 'Reporte de pedidos', columnas: ['Pedido', 'Entrega', 'Cliente', 'Tipo', 'Estado', 'Total'],
        filas: filas.map(r => [r.id, dia(r.entrega_fecha), r.cliente, r.tipo, r.estado, bs(r.total)]), total: n!.n,
        etiquetaGrafico: 'Pedidos por estado', grafico: g.map(r => ({ x: r.x, y: r.y })) };
    }
    if (tipo === 'clientes') {
      const filas = await this.db.query(
        `SELECT c.nombre, c.creado, c.telefono, COUNT(p.id) AS pedidos, COALESCE(SUM(p.total), 0) AS comprado
         FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.estado NOT IN ('Cancelado','Rechazado')
         WHERE c.eliminado = FALSE GROUP BY c.id ORDER BY comprado DESC, c.nombre LIMIT ${LIMITE}`);
      const n = await this.db.one<{ n: number }>('SELECT COUNT(*) AS n FROM clientes WHERE eliminado = FALSE');
      return { ...base, titulo: 'Reporte de clientes (mayor compra primero)', columnas: ['Cliente', 'Registro', 'Teléfono', 'Pedidos', 'Total comprado'],
        filas: filas.map(r => [r.nombre, dia(r.creado), r.telefono, r.pedidos, bs(r.comprado)]), total: n!.n,
        etiquetaGrafico: 'Top 10 clientes por monto comprado (Bs)', grafico: filas.slice(0, 10).map(r => ({ x: String(r.nombre).split(' ')[0], y: Math.round(r.comprado * 100) / 100 })) };
    }
    if (tipo === 'productos') {
      const filas = await this.db.query(
        `SELECT nombre, stock, ventas, precio FROM productos WHERE eliminado = FALSE ORDER BY ventas DESC, nombre LIMIT ${LIMITE}`);
      const n = await this.db.one<{ n: number }>('SELECT COUNT(*) AS n FROM productos WHERE eliminado = FALSE');
      return { ...base, titulo: 'Reporte de productos (más vendidos primero)', columnas: ['Producto', 'Stock', 'Unidades vendidas', 'Precio'],
        filas: filas.map(r => [r.nombre, r.stock, r.ventas, bs(r.precio)]), total: n!.n,
        etiquetaGrafico: 'Top 10 productos por unidades vendidas', grafico: filas.slice(0, 10).map(r => ({ x: String(r.nombre).slice(0, 14), y: r.ventas })) };
    }
    // accesos
    const filas = await this.db.query(
      `SELECT fecha, usuario_email, evento, ip, navegador FROM accesos_log
       WHERE fecha >= ?::date AND fecha < ?::date + 1 ORDER BY fecha DESC LIMIT ${LIMITE}`, [desde, hasta]);
    const n = await this.db.one<{ n: number }>('SELECT COUNT(*) AS n FROM accesos_log WHERE fecha >= ?::date AND fecha < ?::date + 1', [desde, hasta]);
    const g = await this.db.query(`SELECT evento AS x, COUNT(*) AS y FROM accesos_log WHERE fecha >= ?::date AND fecha < ?::date + 1 GROUP BY evento ORDER BY y DESC`, [desde, hasta]);
    return { ...base, titulo: 'Reporte de accesos al sistema', columnas: ['Fecha y hora', 'Usuario', 'Evento', 'IP', 'Navegador'],
      filas: filas.map(r => [String(r.fecha).replace('T', ' ').slice(0, 19), r.usuario_email, r.evento, r.ip || '—', r.navegador || '—']), total: n!.n,
      etiquetaGrafico: 'Accesos por tipo de evento', grafico: g.map(r => ({ x: r.x, y: r.y })) };
  }
}
