// Cliente de la API NestJS. En desarrollo Vite redirige /api a http://localhost:3000 (vite.config.ts);
// en Docker/Kubernetes lo hace nginx; en un hosting separado se define VITE_API_URL en el build.
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
const CLAVE = 'cnl_token'

let token = null
try { token = localStorage.getItem(CLAVE) } catch { /* sin almacenamiento */ }

export const hayToken = () => !!token
export function guardarToken(t) {
  token = t
  try { t ? localStorage.setItem(CLAVE, t) : localStorage.removeItem(CLAVE) } catch { /* sin almacenamiento */ }
}

export async function api(ruta, { method = 'GET', body, blob = false } = {}) {
  let res
  try {
    res = await fetch(BASE + ruta, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw Object.assign(new Error('No se pudo conectar con el servidor. Revisa tu conexión.'), { status: 0 })
  }
  if (!res.ok) {
    const j = await res.json().catch(() => null)
    const msg = Array.isArray(j?.message) ? j.message.join(' ') : j?.message || 'Ocurrió un error en el servidor.'
    // Sesión vencida en una ruta protegida (no en el login): la app cierra la sesión.
    if (res.status === 401 && token && !ruta.startsWith('/auth/login')) window.dispatchEvent(new Event('cnl-expirada'))
    throw Object.assign(new Error(msg), { status: res.status, datos: j })
  }
  if (blob) return res.blob()
  return res.status === 204 ? null : res.json()
}

// Abre el PDF en otra pestaña sin descargarlo. La pestaña se crea antes de pedir el archivo para evitar el bloqueo de ventanas.
export async function verPdf(ruta) {
  const w = window.open('', '_blank')
  try {
    const url = URL.createObjectURL(await api(ruta, { blob: true }))
    // Si el navegador bloqueó la pestaña, se descarga en vez de abandonar la aplicación.
    if (w) w.location = url
    else Object.assign(document.createElement('a'), { href: url, download: 'reporte.pdf' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch (e) { w?.close(); throw e }
}
export async function descargar(ruta, nombre) {
  const b = await api(ruta, { blob: true })
  const url = URL.createObjectURL(b)
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
