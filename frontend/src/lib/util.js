export const uid = (p = 'id') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const iso = d => d.toLocaleDateString('en-CA')
export const hoy = () => iso(new Date())
export const mas = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d) }
export const bs = n => 'Bs ' + Number(n || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const fecha = f => (f ? new Date(f + 'T00:00').toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
export const MODULOS = [
  { k: 'dashboard', t: 'Panel de Control', i: 'chart', g: 'Administración' },
  { k: 'productos', t: 'Productos y categorías', i: 'cake', g: 'Administración' },
  { k: 'usuarios', t: 'Usuarios y roles', i: 'user', g: 'Administración' },
  { k: 'reportes', t: 'Reportes PDF', i: 'file', g: 'Administración' },
  { k: 'seguridad', t: 'Seguridad y accesos', i: 'shield', g: 'Administración' },
]
export function fuerza(p = '') {
  let pts = 0
  if (p.length >= 8) pts++
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) pts++
  if (/\d/.test(p)) pts++
  if (/[^A-Za-z0-9]/.test(p)) pts++
  if (p.length < 8) pts = Math.min(pts, 2)
  return { pts, nivel: pts <= 2 ? 'débil' : pts === 3 ? 'intermedia' : 'fuerte' }
}
export const esEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
export const edadDe = (nac, hoyISO) => hoyISO.slice(0, 4) - nac.slice(0, 4) - (hoyISO.slice(5) < nac.slice(5) ? 1 : 0)
