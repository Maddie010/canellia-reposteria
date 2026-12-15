import { hoy } from './util.js'
export const ingresosTodos = (ventas, pedidos) => [
  ...ventas.filter(v => v.estado === 'Completada').map(v => ({ fecha: v.fecha, monto: v.total, metodo: v.metodo, origen: 'Venta ' + v.id })),
  ...pedidos.flatMap(p => (p.pagos || []).map(g => ({ fecha: g.fecha, monto: g.monto, metodo: g.metodo, origen: 'Pedido ' + p.id }))),
]
export const ingresosDe = (ventas, pedidos, f) => ingresosTodos(ventas, pedidos).filter(i => i.fecha === f)
export const sumar = l => l.reduce((s, i) => s + i.monto, 0)
// Movimientos de efectivo de una caja: ingresos/egresos manuales + compras pagadas en efectivo ese día.
export const movsCaja = (caja, compras = []) => [
  ...(caja.movs || []).map(m => ({ ...m, auto: false })),
  ...compras.filter(c => !c.eliminado && c.estadoPago === 'Pagado' && (c.formaPago || 'Efectivo') === 'Efectivo' && (c.fechaPago || c.fecha) === caja.fecha && c.recepcion !== 'Cancelada' && c.formaPago)
    .map(c => ({ id: 'auto-' + c.id, tipo: 'Egreso', concepto: `Compra ${c.comprobante || c.id}`, monto: c.total, hora: '', auto: true })),
]
export const esperadoEfectivo = (caja, ventas, pedidos, compras = []) => {
  const mv = movsCaja(caja, compras)
  const ing = mv.filter(m => m.tipo === 'Ingreso').reduce((s, m) => s + m.monto, 0), egr = mv.filter(m => m.tipo === 'Egreso').reduce((s, m) => s + m.monto, 0)
  return Math.round((caja.apertura + sumar(ingresosDe(ventas, pedidos, caja.fecha).filter(i => i.metodo === 'Efectivo')) + ing - egr) * 100) / 100
}
export const hoyISO = hoy
export const costoReceta = (r, insumos) => r.ingredientes.reduce((s, i) => s + i.cant * (insumos.find(x => x.id === i.insumoId)?.precioCompra || 0), 0)
