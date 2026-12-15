import { useSyncExternalStore } from 'react'
import { SEED } from '../data/seed.js'

// Almacenamiento local con la misma forma que tendrá la API del backend:
// cada "tabla" es un arreglo (o un objeto, como la configuración) guardado en localStorage.
const PRE = 'cnl_'
const VERSION = '3'
const cache = {}
const subs = new Set()

try {
  if (localStorage.getItem(PRE + 'version') !== VERSION) {
    Object.keys(localStorage).filter(k => k.startsWith(PRE)).forEach(k => localStorage.removeItem(k))
    localStorage.setItem(PRE + 'version', VERSION)
  }
} catch { /* sin almacenamiento disponible */ }

function persistir(k, v) {
  try { localStorage.setItem(PRE + k, JSON.stringify(v)) } catch { /* solo memoria */ }
}
export function getT(k) {
  if (!(k in cache)) {
    let v
    try { const s = localStorage.getItem(PRE + k); if (s) v = JSON.parse(s) } catch { /* ignorar */ }
    if (v === undefined) { v = SEED[k] ? SEED[k]() : []; persistir(k, v) }
    cache[k] = v
  }
  return cache[k]
}
// Tablas que se guardan también en el backend (NestJS + PostgreSQL). lib/sync.js registra aquí su manejador.
const syncs = {}
export const registrarSync = (k, fn) => { syncs[k] = fn }
export function setT(k, v, sinSync = false) {
  const antes = getT(k)
  const n = typeof v === 'function' ? v(antes) : v
  cache[k] = n
  persistir(k, n)
  subs.forEach(f => f())
  if (!sinSync && syncs[k]) syncs[k](antes, n)
  return n
}
// Reemplaza una tabla con datos que llegaron del backend, sin volver a enviarlos.
export const hidratar = (k, filas) => setT(k, filas, true)
const suscribir = f => { subs.add(f); return () => subs.delete(f) }
export const useT = k => useSyncExternalStore(suscribir, () => getT(k))
export function reiniciarDatos() {
  Object.keys(localStorage).filter(k => k.startsWith(PRE)).forEach(k => localStorage.removeItem(k))
  location.reload()
}
export const addLog = (usuario, evento) =>
  setT('logs', l => [{ id: 'l' + l.length + '-' + Date.now().toString(36), usuario, evento, ip: '190.129.45.12 (demo)', navegador: navegadorCorto(), fecha: new Date().toISOString() }, ...l])
function navegadorCorto() {
  const ua = navigator.userAgent
  return ua.includes('Edg') ? 'Edge' : ua.includes('Firefox') ? 'Firefox' : ua.includes('Chrome') ? 'Chrome' : ua.includes('Safari') ? 'Safari' : 'Otro'
}
export const notificar = (usuarioId, texto, fecha = new Date().toISOString(), leida = false) =>
  setT('notificaciones', n => [{ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), usuarioId, texto, fecha, leida }, ...n])
// antes / despues: valores anteriores y posteriores del registro (opcional) para la pantalla de Auditoría.
export const auditar = (usuario, modulo, accion, registro, antes = null, despues = null) =>
  setT('auditoria', l => [{ id: 'au' + Date.now().toString(36) + l.length, fecha: new Date().toISOString(), usuario, modulo, accion, registro: String(registro ?? ''), ...(antes != null || despues != null ? { antes, despues } : {}) }, ...l].slice(0, 1500))
