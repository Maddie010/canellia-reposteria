import { getT, setT } from './db.js'
import { hoy, uid } from './util.js'

// Descuenta del inventario los ingredientes de las recetas vinculadas a los productos del pedido.
export function descontarIngredientes(pedido) {
  if (pedido.ingredientesDescontados) return { faltantes: [], aplicados: 0 }
  const recetas = getT('recetas').filter(r => !r.eliminado)
  const usos = {}
  pedido.items.forEach(it => {
    const r = recetas.find(x => x.productoId === it.pid)
    if (!r) return
    const tandas = it.cant / (r.rendimiento || 1)
    r.ingredientes.forEach(g => { usos[g.insumoId] = (usos[g.insumoId] || 0) + g.cant * tandas })
  })
  const insumos = getT('insumos')
  const faltantes = Object.entries(usos).filter(([id, c]) => (insumos.find(i => i.id === id)?.stock || 0) < c).map(([id]) => insumos.find(i => i.id === id)?.nombre)
  const r3 = n => Math.round(n * 1000) / 1000
  setT('insumos', l => l.map(i => (usos[i.id] != null ? { ...i, stock: Math.max(0, r3(i.stock - usos[i.id])) } : i)))
  setT('movimientos', l => [...Object.entries(usos).map(([id, c]) => ({ id: uid('m'), insumoId: id, tipo: 'Salida', cantidad: r3(c), fecha: hoy(), motivo: `Pedido ${pedido.id}` })), ...l])
  setT('pedidos', l => l.map(p => (p.id === pedido.id ? { ...p, ingredientesDescontados: true } : p)))
  return { faltantes, aplicados: Object.keys(usos).length }
}
