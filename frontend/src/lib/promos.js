// Las únicas dos promociones del sistema:
//  - DIA_MADRE: 50 % solo para mamás, en las fechas del Día de la Madre.
//  - CUMPLEANOS: 50 % para cumpleañeros, en la semana de su cumpleaños.
// Cada cliente la usa una vez al año por promoción y no se acumulan (se aplica una sola por pedido).
export const DIA_MADRE = 'DIA_MADRE'
export const CUMPLEANOS = 'CUMPLEANOS'
const MS = 86400000
const f2 = n => Math.round(n * 100) / 100
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const fmtMD = md => `${+md.slice(3)} de ${MESES[+md.slice(0, 2) - 1]}`

// Días entre una fecha y el cumpleaños más cercano (año anterior, actual o siguiente).
export function diasAlCumple(nacimiento, hoyISO) {
  const [hy, hm, hd] = hoyISO.split('-').map(Number)
  const [, m, d] = nacimiento.split('-').map(Number)
  const t0 = Date.UTC(hy, hm - 1, hd)
  return Math.min(...[-1, 0, 1].map(k => Math.abs(Math.round((Date.UTC(hy + k, m - 1, d) - t0) / MS))))
}
export const edadDe = (nacimiento, hoyISO) => {
  const a = +hoyISO.slice(0, 4) - +nacimiento.slice(0, 4)
  return hoyISO.slice(5) < nacimiento.slice(5) ? a - 1 : a
}

// ¿Está vigente la promoción para este cliente en esa fecha?
export function estadoPromo(promo, cliente, hoyISO) {
  if (!promo || promo.activo === false || promo.eliminado) return { ok: false, motivo: 'La promoción está desactivada.' }
  if (promo.codigo === DIA_MADRE) {
    if (!cliente?.esMadre) return { ok: false, motivo: 'Es solo para mamás.' }
    const md = hoyISO.slice(5)
    if (promo.vigencia !== 'siempre' && !(md >= promo.desde && md <= promo.hasta)) return { ok: false, motivo: `Vigente del ${fmtMD(promo.desde)} al ${fmtMD(promo.hasta)}.` }
    return { ok: true }
  }
  if (!cliente?.fechaNacimiento) return { ok: false, motivo: 'Registra tu fecha de nacimiento en Mi perfil.' }
  if (promo.vigencia !== 'siempre' && diasAlCumple(cliente.fechaNacimiento, hoyISO) > promo.ventanaDias) return { ok: false, motivo: `Vigente ${promo.ventanaDias} días antes y después de tu cumpleaños.` }
  return { ok: true }
}

const NO_CUENTAN = ['Cancelado', 'Rechazado']
export const yaUsada = (promo, cliente, pedidos, hoyISO) =>
  pedidos.some(p => p.clienteId === cliente.id && p.promocion?.codigo === promo.codigo && !NO_CUENTAN.includes(p.estado) && p.creado.slice(0, 4) === hoyISO.slice(0, 4))

// Resumen de cada promoción para mostrar al cliente (disponible, usada o por qué no aplica).
export function resumenPromos(cliente, promos, pedidos, hoyISO) {
  return promos.filter(p => p.activo !== false && !p.eliminado).map(p => {
    const e = estadoPromo(p, cliente, hoyISO)
    if (e.ok && yaUsada(p, cliente, pedidos, hoyISO)) return { promo: p, ok: false, usada: true, motivo: 'Ya la usaste este año.' }
    return { promo: p, ...e }
  })
}

// La mejor promoción aplicable a una compra (o null).
export function mejorPromo(cliente, promos, pedidos, subtotal, hoyISO) {
  if (!cliente || !(subtotal > 0)) return null
  const lista = resumenPromos(cliente, promos, pedidos, hoyISO).filter(r => r.ok).sort((a, b) => b.promo.descuentoPct - a.promo.descuentoPct)
  if (!lista.length) return null
  const p = lista[0].promo
  return { promo: p, descuento: f2(subtotal * p.descuentoPct / 100), registro: { id: p.id, codigo: p.codigo, nombre: p.titulo, pct: p.descuentoPct, descuento: f2(subtotal * p.descuentoPct / 100) } }
}

export const descripcionPromo = p => (p.codigo === DIA_MADRE
  ? `${p.descuentoPct}% de descuento solo para mamás${p.vigencia === 'siempre' ? ' (activa ahora)' : `, del ${fmtMD(p.desde)} al ${fmtMD(p.hasta)}`}. Una vez por año.`
  : `${p.descuentoPct}% de descuento para cumpleañeros${p.vigencia === 'siempre' ? ' (activa ahora)' : `: ${p.ventanaDias} días antes y ${p.ventanaDias} después de tu cumpleaños`}. Una vez por año.`)

// Une pedidos y ventas de mostrador para saber si el cliente ya usó una promoción este año.
export const usosPrevios = (pedidos, ventas) => [...pedidos, ...ventas.filter(v => v.promocion).map(v => ({ clienteId: v.clienteId, promocion: v.promocion, estado: v.estado === 'Anulada' ? 'Cancelado' : 'Entregado', creado: v.fecha }))]
