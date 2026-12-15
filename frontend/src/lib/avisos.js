// Avisos a los clientes sobre sus pedidos. Las notificaciones aparecen en la campana y en "Notificaciones" de su cuenta;
// además se puede mandar el mismo texto por WhatsApp o correo desde el detalle del pedido.
import { getT, notificar, setT } from './db.js'
import { ahoraHM, hoy } from './util.js'

export function mensajeEstado(p, e) {
  const dom = p.entrega?.tipo === 'Domicilio'
  const m = {
    Pendiente: `Recibimos tu pedido ${p.id}. En breve te confirmamos.`,
    Confirmado: `¡Confirmamos tu pedido ${p.id}! Ya lo tenemos agendado para el ${p.entrega?.fecha || ''} a las ${p.entrega?.hora || ''}.`,
    'En preparación': `Estamos preparando tu pedido ${p.id} con mucho cariño.`,
    'Por entregar': dom ? `Tu pedido ${p.id} está listo y va en camino.` : `Tu pedido ${p.id} está listo para que pases a retirarlo.`,
    Entregado: `Tu pedido ${p.id} fue entregado. ¡Gracias por elegir CANELLIA!`,
    Cancelado: `Tu pedido ${p.id} fue cancelado. Si tienes dudas, escríbenos.`,
    Rechazado: `No pudimos aceptar tu pedido ${p.id}. Escríbenos y te ayudamos con otra opción.`,
  }
  return m[e] || `Tu pedido ${p.id} ahora está: ${e}.`
}

// Cuentas (usuarios) que pertenecen al cliente del pedido.
const cuentasDe = p => getT('usuarios').filter(u => u.clienteId === p.clienteId)

// Envía un aviso a la cuenta del cliente. Devuelve cuántas cuentas lo recibieron (0 si el cliente no tiene cuenta).
export function avisarCliente(p, texto) {
  const cuentas = cuentasDe(p)
  cuentas.forEach(u => notificar(u.id, texto))
  return cuentas.length
}

// Cambia el estado de un pedido, lo anota en el historial y avisa al cliente. Un solo lugar para todas las pantallas.
export function cambiarEstadoPedido(id, estado, extra = {}) {
  let anterior
  setT('pedidos', l => l.map(x => {
    if (x.id !== id) return x
    anterior = x
    return { ...x, ...extra, estado, historial: [...x.historial, { estado, fecha: hoy(), hora: ahoraHM() }] }
  }))
  if (anterior) avisarCliente(anterior, mensajeEstado(anterior, estado))
  return anterior
}

// Teléfono boliviano de 8 dígitos → formato internacional para wa.me
export const waLink = (telefono, texto) => {
  let n = String(telefono || '').replace(/\D/g, '')
  if (n.length === 8) n = '591' + n
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`
}

// Que ningún buzón quede vacío: si la cuenta no tiene avisos, se crean el de bienvenida y los de sus últimos pedidos.
export function asegurarAvisos(u) {
  if (!u || getT('notificaciones').some(n => n.usuarioId === u.id)) return
  if (u.rol === 'administrador') {
    const pend = getT('pedidos').filter(p => p.estado === 'Pendiente').length
    notificar(u.id, pend ? `Tienes ${pend} pedido${pend === 1 ? '' : 's'} pendiente${pend === 1 ? '' : 's'} por confirmar.` : 'Bienvenido al panel de CANELLIA. Aquí verás los pedidos nuevos y los avisos del sistema.')
    return
  }
  const mios = getT('pedidos').filter(p => p.clienteId === u.clienteId).sort((a, b) => (b.creado || '').localeCompare(a.creado || '')).slice(0, 3)
  mios.reverse().forEach(p => notificar(u.id, mensajeEstado(p, p.estado), (p.creado || new Date().toISOString()).length === 16 ? p.creado + ':00' : p.creado, true))
  notificar(u.id, `¡Hola, ${String(u.nombre || '').split(' ')[0]}! Te damos la bienvenida a CANELLIA. Aquí te avisaremos cada vez que cambie el estado de tus pedidos.`)
}
