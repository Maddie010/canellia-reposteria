import { BadRequestException, Injectable } from '@nestjs/common';
import { DbService } from '../db.service';

export interface Reporte {
  titulo: string; tipo: string; desde: string; hasta: string;
  columnas: string[]; filas: (string | number)[][]; total: number;
  etiquetaGrafico: string; grafico: { x: string; y: number }[];
}
export const TIPOS = ['productos', 'categorias', 'usuarios', 'accesos'];
const LIMITE = 500;
const fecha = (d: string) => String(d).slice(0, 10);

@Injectable()
export class ReportesService {
  constructor(private db: DbService) {}
  private fechas(desde?: string, hasta?: string) {
    const re = /^\d{4}-\d{2}-\d{2}$/;
    const h = hasta && re.test(hasta) ? hasta : new Date().toLocaleDateString('en-CA');
    const d = desde && re.test(desde) ? desde : new Date(Date.now() - 30 * 86400000).toLocaleDateString('en-CA');
    if (d > h) throw new BadRequestException('La fecha inicial no puede ser posterior a la fecha final.');
    return { desde: d, hasta: h };
  }
  async dashboard() {
    const n = await this.db.one(`SELECT
      (SELECT COUNT(*) FROM productos WHERE eliminado = FALSE) AS productos,
      (SELECT COUNT(*) FROM categorias WHERE eliminado = FALSE) AS categorias,
      (SELECT COUNT(*) FROM usuarios WHERE eliminado = FALSE) AS usuarios,
      (SELECT COUNT(*) FROM accesos_log) AS accesos`);
    const grafico = await this.db.query(`SELECT c.nombre, COUNT(p.id) AS total FROM categorias c
      LEFT JOIN productos p ON p.categoria_id = c.id AND p.eliminado = FALSE
      WHERE c.eliminado = FALSE GROUP BY c.id, c.nombre ORDER BY c.nombre`);
    const q = (sql: string) => this.db.query(sql);
    const porDia = await q(`SELECT to_char(d, 'DD/MM') AS dia,
        COUNT(a.id) FILTER (WHERE a.evento = 'ingreso')::int AS ingresos,
        COUNT(a.id) FILTER (WHERE a.evento = 'salida')::int AS salidas
      FROM generate_series(CURRENT_DATE - 13, CURRENT_DATE, interval '1 day') d
      LEFT JOIN accesos_log a ON a.fecha::date = d::date GROUP BY d ORDER BY d`);
    const porMes = await q(`SELECT to_char(m, 'MM/YY') AS mes,
        COUNT(a.id) FILTER (WHERE a.evento = 'ingreso')::int AS ingresos,
        COUNT(a.id) FILTER (WHERE a.evento = 'salida')::int AS salidas,
        COUNT(a.id) FILTER (WHERE a.evento IN ('intento fallido', 'bloqueo temporal'))::int AS fallidos
      FROM generate_series(date_trunc('month', CURRENT_DATE) - interval '11 months', date_trunc('month', CURRENT_DATE), interval '1 month') m
      LEFT JOIN accesos_log a ON date_trunc('month', a.fecha) = m GROUP BY m ORDER BY m`);
    const precios = await q(`SELECT c.nombre, ROUND(AVG(p.precio), 2) AS promedio FROM categorias c
      JOIN productos p ON p.categoria_id = c.id AND p.eliminado = FALSE
      WHERE c.eliminado = FALSE GROUP BY c.id, c.nombre ORDER BY c.nombre`);
    const roles = await q(`SELECT r.nombre, COUNT(u.id)::int AS total FROM roles r
      LEFT JOIN usuarios u ON u.rol_id = r.id AND u.eliminado = FALSE GROUP BY r.id, r.nombre ORDER BY r.nombre`);
    const navegadores = await q(`SELECT COALESCE(navegador, 'Otro') AS nombre, COUNT(*)::int AS total
      FROM accesos_log GROUP BY 1 ORDER BY 2 DESC LIMIT 6`);
    const eventos = await q(`SELECT evento AS nombre, COUNT(*)::int AS total FROM accesos_log GROUP BY 1 ORDER BY 2 DESC LIMIT 6`);
    const porcentajes = await this.db.one(`SELECT
      (SELECT COALESCE(ROUND(100.0 * COUNT(*) FILTER (WHERE activo) / NULLIF(COUNT(*), 0)), 0)::int FROM productos WHERE NOT eliminado) AS "productos",
      (SELECT COALESCE(ROUND(100.0 * COUNT(*) FILTER (WHERE activo) / NULLIF(COUNT(*), 0)), 0)::int FROM categorias WHERE NOT eliminado) AS "categorias",
      (SELECT COALESCE(ROUND(100.0 * COUNT(*) FILTER (WHERE activo) / NULLIF(COUNT(*), 0)), 0)::int FROM usuarios WHERE NOT eliminado) AS "usuarios",
      (SELECT COALESCE(ROUND(100.0 * COUNT(*) FILTER (WHERE evento = 'ingreso') / NULLIF(COUNT(*), 0)), 0)::int
         FROM accesos_log WHERE evento IN ('ingreso', 'intento fallido', 'bloqueo temporal')) AS "exito"`);
    return { ...n, grafico, porDia, porMes, precios, roles, navegadores, eventos, porcentajes };
  }
  async generar(tipo: string, d?: string, h?: string, evento?: string): Promise<Reporte> {
    if (!TIPOS.includes(tipo)) throw new BadRequestException(`Tipo inválido. Usa: ${TIPOS.join(', ')}.`);
    const { desde, hasta } = this.fechas(d, h);
    const base = { tipo, desde, hasta };
    if (tipo === 'productos') {
      const filas = await this.db.query(`SELECT p.nombre, c.nombre AS categoria, p.precio, p.activo FROM productos p JOIN categorias c ON c.id=p.categoria_id WHERE p.eliminado=FALSE ORDER BY p.nombre LIMIT ${LIMITE}`);
      const n = await this.db.one<{n:number}>('SELECT COUNT(*) AS n FROM productos WHERE eliminado=FALSE');
      const g = await this.db.query(`SELECT c.nombre AS x, COUNT(p.id)::int AS y FROM categorias c LEFT JOIN productos p ON p.categoria_id=c.id AND p.eliminado=FALSE WHERE c.eliminado=FALSE GROUP BY c.id,c.nombre ORDER BY c.nombre`);
      return {...base,titulo:'Reporte de productos',columnas:['Producto','Categoría','Precio','Estado'],filas:filas.map(r=>[r.nombre,r.categoria,`Bs ${Number(r.precio).toFixed(2)}`,r.activo?'Activo':'Inactivo']),total:Number(n?.n||0),etiquetaGrafico:'Productos por categoría',grafico:g.map(r=>({x:r.x,y:Number(r.y)}))};
    }
    if (tipo === 'categorias') {
      const filas = await this.db.query(`SELECT c.nombre,c.activo,COUNT(p.id)::int AS productos FROM categorias c LEFT JOIN productos p ON p.categoria_id=c.id AND p.eliminado=FALSE WHERE c.eliminado=FALSE GROUP BY c.id ORDER BY c.nombre LIMIT ${LIMITE}`);
      const n = await this.db.one<{n:number}>('SELECT COUNT(*) AS n FROM categorias WHERE eliminado=FALSE');
      return {...base,titulo:'Reporte de categorías',columnas:['Categoría','Productos','Estado'],filas:filas.map(r=>[r.nombre,Number(r.productos),r.activo?'Activa':'Inactiva']),total:Number(n?.n||0),etiquetaGrafico:'Productos por categoría',grafico:filas.map(r=>({x:r.nombre,y:Number(r.productos)}))};
    }
    if (tipo === 'usuarios') {
      const filas = await this.db.query(`SELECT u.nombre,u.email,r.nombre AS rol,u.activo,u.creado FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE u.eliminado=FALSE ORDER BY u.nombre LIMIT ${LIMITE}`);
      const n = await this.db.one<{n:number}>('SELECT COUNT(*) AS n FROM usuarios WHERE eliminado=FALSE');
      const g = await this.db.query(`SELECT r.nombre AS x,COUNT(u.id)::int AS y FROM roles r LEFT JOIN usuarios u ON u.rol_id=r.id AND u.eliminado=FALSE GROUP BY r.id,r.nombre ORDER BY r.nombre`);
      return {...base,titulo:'Reporte de usuarios',columnas:['Nombre','Correo','Rol','Estado','Registro'],filas:filas.map(r=>[r.nombre,r.email,r.rol,r.activo?'Activo':'Inactivo',fecha(r.creado)]),total:Number(n?.n||0),etiquetaGrafico:'Usuarios por rol',grafico:g.map(r=>({x:r.x,y:Number(r.y)}))};
    }
    const ev = evento === 'ingreso' || evento === 'salida' ? evento : null;
    const filas = await this.db.query(`SELECT fecha,usuario_email,evento,ip,navegador FROM accesos_log WHERE fecha >= ?::date AND fecha < ?::date + 1 AND (?::text IS NULL OR evento = ?) ORDER BY fecha DESC LIMIT ${LIMITE}`,[desde,hasta,ev,ev]);
    const n = await this.db.one<{n:number}>('SELECT COUNT(*) AS n FROM accesos_log WHERE fecha >= ?::date AND fecha < ?::date + 1 AND (?::text IS NULL OR evento = ?)',[desde,hasta,ev,ev]);
    const g = await this.db.query(`SELECT evento AS x,COUNT(*)::int AS y FROM accesos_log WHERE fecha >= ?::date AND fecha < ?::date + 1 AND (?::text IS NULL OR evento = ?) GROUP BY evento ORDER BY evento`,[desde,hasta,ev,ev]);
    return {...base,titulo:'Reporte de accesos',columnas:['Fecha y hora','Usuario','Evento','IP','Navegador'],filas:filas.map(r=>[String(r.fecha).replace('T',' ').slice(0,19),r.usuario_email,r.evento,r.ip||'—',r.navegador||'—']),total:Number(n?.n||0),etiquetaGrafico:'Accesos por evento',grafico:g.map(r=>({x:r.x,y:Number(r.y)}))};
  }
}
