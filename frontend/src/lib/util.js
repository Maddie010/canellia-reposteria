export const uid = (p = 'id') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const iso = d => d.toLocaleDateString('en-CA')
export const hoy = () => iso(new Date())
export const mas = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d) }
export const ahoraHM = () => new Date().toLocaleTimeString('en-GB').slice(0, 5)
export const bs = n => 'Bs ' + Number(n || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const fecha = f => (f ? new Date(f + 'T00:00').toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
export const ESTADOS = ['Pendiente', 'Confirmado', 'En preparación', 'Por entregar', 'Entregado', 'Cancelado', 'Rechazado']
export const LINEA = ['Pendiente', 'Confirmado', 'En preparación', 'Por entregar', 'Entregado']
export const clase = e => 'est est-' + String(e).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s/g, '-')
export const MODULOS = [
  { k: 'dashboard', t: 'Panel de Control', i: 'chart', g: 'General' },
  { k: 'calendario', t: 'Calendario y programación', i: 'calendar', g: 'General' },
  { k: 'ventas', t: 'Ventas y pagos', i: 'dollar', g: 'Ventas y clientes' },
  { k: 'pedidos', t: 'Gestión de pedidos', i: 'file', g: 'Ventas y clientes' },
  { k: 'clientes', t: 'Gestión de clientes', i: 'users', g: 'Ventas y clientes' },
  { k: 'promociones', t: 'Promociones', i: 'star', g: 'Ventas y clientes' },
  { k: 'entregas', t: 'Entregas y repartos', i: 'truck', g: 'Ventas y clientes' },
  { k: 'devoluciones', t: 'Devoluciones y reclamos', i: 'chat', g: 'Ventas y clientes' },
  { k: 'productos', t: 'Productos y categorías', i: 'cake', g: 'Productos y producción' },
  { k: 'recetas', t: 'Recetas', i: 'flask', g: 'Productos y producción' },
  { k: 'produccion', t: 'Producción', i: 'flask', g: 'Productos y producción' },
  { k: 'inventario', t: 'Inventario e insumos', i: 'box', g: 'Productos y producción' },
  { k: 'proveedores', t: 'Proveedores', i: 'truck', g: 'Productos y producción' },
  { k: 'compras', t: 'Compras y abastecimiento', i: 'box', g: 'Productos y producción' },
  { k: 'caja', t: 'Caja y cierre diario', i: 'dollar', g: 'Administración financiera' },
  { k: 'finanzas', t: 'Gastos y finanzas', i: 'dollar', g: 'Administración financiera' },
  { k: 'reportes', t: 'Reportes y estadísticas', i: 'chart', g: 'Administración financiera' },
  { k: 'usuarios', t: 'Usuarios y permisos', i: 'user', g: 'Administración del sistema' },
  { k: 'seguridad', t: 'Seguridad y accesos', i: 'shield', g: 'Administración del sistema' },
  { k: 'auditoria', t: 'Auditoría', i: 'eye', g: 'Administración del sistema' },
  { k: 'atencion', t: 'Atención al cliente', i: 'chat', g: 'Administración del sistema' },
  { k: 'config', t: 'Configuración', i: 'settings', g: 'Administración del sistema' },
]
export async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('')
}
export function fuerza(p = '') {
  let pts = 0
  if (p.length >= 8) pts++
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) pts++
  if (/\d/.test(p)) pts++
  if (/[^A-Za-z0-9]/.test(p)) pts++
  return { pts, nivel: pts <= 2 ? 'débil' : pts === 3 ? 'intermedia' : 'fuerte' }
}
export const esEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
export function navegador() {
  const ua = navigator.userAgent
  return ua.includes('Edg') ? 'Edge' : ua.includes('Firefox') ? 'Firefox' : ua.includes('Chrome') ? 'Chrome' : ua.includes('Safari') ? 'Safari' : 'Otro'
}
export const totalPedido = p => Math.max(0, p.items.reduce((s, i) => s + i.precio * i.cant, 0) - (p.descuento || 0) + (p.envio || 0))
export const pagado = p => (p.pagos || []).reduce((s, x) => s + x.monto, 0)
export const saldo = p => Math.max(0, totalPedido(p) - pagado(p))
export function descargarCSV(nombre, filas) {
  if (!filas.length) return
  const cols = Object.keys(filas[0])
  const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'
  const txt = [cols.join(','), ...filas.map(f => cols.map(c => esc(f[c])).join(','))].join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + txt], { type: 'text/csv;charset=utf-8' }))
  a.download = nombre
  a.click()
  URL.revokeObjectURL(a.href)
}
export const estrellas = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n))
