import { Injectable, Logger } from '@nestjs/common';
import { DbService } from '../db.service';
import { ChatDto } from './agente.dto';

const SISTEMA = `Eres "Cani", el asistente virtual de CANELLIA, una pastelería artesanal en La Paz, Bolivia (casa con tradición desde 1996).
Ayudas a los clientes a elegir productos del catálogo, resolver dudas de alérgenos, presentaciones, precios (en bolivianos, Bs), promociones y pedidos.
Reglas:
- Responde SIEMPRE en español, breve, cálido y claro (máximo 5 oraciones).
- Usa SOLO los productos y precios del CATÁLOGO que te doy. Si algo no está, dilo y sugiere contactar a la tienda.
- Promociones vigentes: "Día de la Madre" (50 % para mamás, del 20 al 31 de mayo) y "Cumpleañeros" (50 % desde 3 días antes hasta 3 días después del cumpleaños). Una por pedido, una vez al año.
- No inventes datos de pedidos de clientes ni pidas contraseñas.`;

@Injectable()
export class AgenteService {
  private log = new Logger('Agente');
  constructor(private db: DbService) {}

  /** Busca productos relacionados con la consulta para dárselos como contexto al modelo (RAG simple). */
  private async catalogo(consulta: string) {
    const palabras = consulta.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9ñ]+/).filter(w => w.length >= 3).slice(0, 6);
    // Las palabras ya vienen en minúsculas y sin tildes: se comparan con las columnas también en minúsculas y sin tildes.
    const sa = (col: string) => `translate(LOWER(${col}), 'áéíóúü', 'aeiouu')`;
    const cond = palabras.map(() => `(${sa('p.nombre')} LIKE ? OR ${sa('c.nombre')} LIKE ? OR ${sa("COALESCE(p.descripcion,'')")} LIKE ?)`).join(' OR ');
    const params = palabras.flatMap(w => [`%${w}%`, `%${w}%`, `%${w}%`]);
    const coincidencias = palabras.length
      ? await this.db.query(
          `SELECT p.nombre, p.precio, p.alergenos, p.stock, c.nombre AS categoria FROM productos p JOIN categorias c ON c.id = p.categoria_id
           WHERE p.activo = TRUE AND p.eliminado = FALSE AND (${cond})
           ORDER BY p.ventas DESC LIMIT 8`, params)
      : [];
    if (coincidencias.length) return coincidencias;
    return this.db.query(
      `SELECT p.nombre, p.precio, p.alergenos, p.stock, c.nombre AS categoria FROM productos p JOIN categorias c ON c.id = p.categoria_id
       WHERE p.activo = TRUE AND p.eliminado = FALSE ORDER BY p.ventas DESC LIMIT 8`);
  }

  async chat(d: ChatDto) {
    const prods = await this.catalogo(d.mensaje);
    const contexto = prods.map(p => `- ${p.nombre} (${p.categoria}): Bs ${p.precio}${p.alergenos ? ` · alérgenos: ${p.alergenos}` : ''}${p.stock <= 0 ? ' · AGOTADO' : ''}`).join('\n');
    const clave = process.env.ANTHROPIC_API_KEY;

    if (clave) {
      try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': clave, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({
            model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
            max_tokens: 400,
            system: `${SISTEMA}\n\nCATÁLOGO RELEVANTE:\n${contexto || '(sin coincidencias)'}`,
            messages: [...(d.historial || []).map(t => ({ role: t.rol, content: t.texto })), { role: 'user', content: d.mensaje }],
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const j: any = await res.json();
        const texto = (j.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n').trim();
        if (texto) return { respuesta: texto, modo: 'ia', productos: prods.map(p => p.nombre) };
      } catch (e: any) {
        this.log.warn(`Falló el modelo, uso respuesta básica: ${e.message}`);
      }
    }
    return { respuesta: this.basica(d.mensaje, prods), modo: 'basico', productos: prods.map(p => p.nombre) };
  }

  /** Modo sin IA externa: reglas simples sobre el catálogo real. */
  private basica(msg: string, prods: any[]): string {
    const m = msg.toLowerCase();
    if (/hola|buen[oa]s|saludos/.test(m) && m.length < 25) return '¡Hola! Soy Cani, el asistente de CANELLIA 🍰. Pregúntame por tortas, precios, alérgenos o promociones.';
    if (/promo|descuento|cumple|madre|oferta/.test(m))
      return 'Tenemos 2 promociones: Día de la Madre (50 % para mamás, del 20 al 31 de mayo) y Cumpleañeros (50 % desde 3 días antes hasta 3 días después de tu cumpleaños). Se usa una por pedido y una vez al año; se aplica sola al finalizar tu compra si tu perfil tiene la fecha de nacimiento.';
    if (/horario|hora|abierto|atienden/.test(m)) return 'Consulta nuestro horario en la sección Contacto. Para pedidos personalizados te recomendamos hacerlos con anticipación.';
    if (/pago|qr|transfer|tarjeta|efectivo/.test(m)) return 'Aceptamos efectivo, QR, transferencia y tarjeta. Para pedidos se pide un anticipo al confirmar.';
    if (!prods.length) return 'No encontré ese producto en el catálogo. Revisa la sección Catálogo o escríbenos desde Contacto.';
    const lista = prods.slice(0, 5).map(p => `${p.nombre} (Bs ${p.precio})${p.stock <= 0 ? ' — agotado' : ''}`).join(', ');
    const alerg = /alerg|gluten|lact|huevo|nuez|vegan/.test(m) ? ' Revisa los alérgenos en la ficha de cada producto; para opciones especiales contáctanos con anticipación.' : '';
    return `Te puedo sugerir: ${lista}.${alerg}`;
  }
}
