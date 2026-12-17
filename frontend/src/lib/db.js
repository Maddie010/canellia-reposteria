// Catálogo en memoria, cargado y modificado siempre a través de la API (PostgreSQL). Sin datos simulados.
import { useSyncExternalStore } from 'react'
import { api } from './api.js'
import { imgCat } from './imagenes.js'

const RUTA = { productos: '/productos', categorias: '/categorias' }
let estado = { productos: [], categorias: [], cargando: true }
let esAdmin = false
let turno = 0
const subs = new Set()
const publicar = cambios => { estado = { ...estado, ...cambios }; subs.forEach(f => f()) }
const suscribir = f => { subs.add(f); return () => subs.delete(f) }
export const useT = k => useSyncExternalStore(suscribir, () => estado[k])
export const useCargando = () => useT('cargando')

// imgPropia es lo guardado en la base; img puede ser la foto de respaldo de la categoría.
const deApi = p => {
  const img = p.img || imgCat(p.categoria)
  return { ...p, imgPropia: p.img || '', img, galeria: p.galeria?.length > 1 ? p.galeria : [img, imgCat(p.categoria, 1), imgCat(p.categoria, 2)] }
}

export async function cargarCatalogo(admin = esAdmin) {
  esAdmin = admin
  const mio = ++turno
  const sufijo = admin ? '/admin/todos' : ''
  try {
    const [categorias, productos] = await Promise.all([api('/categorias' + sufijo), api('/productos' + sufijo)])
    if (mio === turno) publicar({ categorias, productos: productos.map(deApi), cargando: false })
  } catch (e) {
    if (mio !== turno) return
    publicar({ cargando: false })
    window.dispatchEvent(new CustomEvent('cnl-error', { detail: e.message }))
  }
}

const cuerpo = (tabla, d) => tabla === 'categorias'
  ? { nombre: d.nombre, icono: d.icono }
  : { nombre: d.nombre, categoria: d.categoria, pres: d.pres, desc: d.desc, alergenos: d.alergenos, img: d.img }

async function enviar(ruta, opciones) {
  await api(ruta, opciones)
  await cargarCatalogo(true)
}
export const crear = (t, d) => enviar(RUTA[t], { method: 'POST', body: cuerpo(t, d) })
export const editar = (t, d) => enviar(`${RUTA[t]}/${d.id}`, { method: 'PUT', body: cuerpo(t, d) })
export const eliminar = (t, id) => enviar(`${RUTA[t]}/${id}`, { method: 'DELETE' })
export const restaurar = (t, id) => enviar(`${RUTA[t]}/${id}/restaurar`, { method: 'POST' })
export const cambiarActivo = (t, id, activo) => enviar(`${RUTA[t]}/${id}/activo`, { method: 'PATCH', body: { activo } })
