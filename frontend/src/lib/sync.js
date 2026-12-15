// Sincroniza las tablas "productos" y "categorias" con el backend: lo que el administrador agrega, edita,
// activa, elimina (papelera) o restaura en el CRUD se guarda en PostgreSQL por la API.
import { api, hayToken } from './api.js'
import { hidratar, registrarSync, setT } from './db.js'
import { imgCat } from '../data/catalogo.js'

const alerta = msg => window.dispatchEvent(new CustomEvent('cnl-error', { detail: msg }))
let esAdmin = false
export const fijarAdmin = v => { esAdmin = v }

// Producto de la API → forma que usa la interfaz (galería de respaldo con las fotos de la categoría).
const deApi = p => ({ ...p, img: p.img || imgCat(p.categoria), galeria: p.galeria?.length > 1 ? p.galeria : [p.img || imgCat(p.categoria), imgCat(p.categoria, 1), imgCat(p.categoria, 2)] })

export async function cargarCatalogo(admin) {
  try {
    const suf = admin ? '/admin/todos' : ''
    const [cats, prods] = await Promise.all([api('/categorias' + suf), api('/productos' + suf)])
    if (cats.length) hidratar('categorias', cats)
    if (prods.length) hidratar('productos', prods.map(deApi))
  } catch { /* sin backend: la app sigue con los datos locales de demostración */ }
}

function manejador(tabla, ruta, normalizar = x => x) {
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  return async (antes, ahora) => {
    if (!esAdmin || !hayToken()) return // los clientes no escriben el catálogo (p. ej. al descontar stock en una compra)
    const previo = new Map(antes.map(x => [x.id, x]))
    try {
      for (const r of ahora) {
        const a = previo.get(r.id)
        if (a && igual(a, r)) continue
        if (!a) { // nuevo: el servidor genera el id definitivo y reemplazamos la fila local
          const creado = normalizar(await api(ruta, { method: 'POST', body: r }))
          setT(tabla, l => l.map(x => (x.id === r.id ? creado : x)), true)
        } else if (a.eliminado !== r.eliminado) {
          if (r.eliminado) await api(`${ruta}/${r.id}`, { method: 'DELETE' })
          else await api(`${ruta}/${r.id}/restaurar`, { method: 'POST' })
        } else {
          const { activo: _activo, ...sinActivo } = a
          const { activo: nuevoActivo, ...resto } = r
          if (!igual(sinActivo, resto)) await api(`${ruta}/${r.id}`, { method: 'PUT', body: r })
          if (a.activo !== nuevoActivo) await api(`${ruta}/${r.id}/activo`, { method: 'PATCH', body: { activo: nuevoActivo !== false } })
        }
      }
    } catch (e) {
      alerta(e.message || 'No se pudo guardar en el servidor.')
      cargarCatalogo(true) // deshace el cambio local recargando lo que hay en la base
    }
  }
}

registrarSync('productos', manejador('productos', '/productos', deApi))
registrarSync('categorias', manejador('categorias', '/categorias'))
