import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductoCard from '../../components/ProductoCard.jsx'
import { Vacio } from '../../components/Ui.jsx'
import { useT } from '../../lib/db.js'
import { imgUrl } from '../../lib/imagenes.js'
import Tit from '../../components/Tit.jsx'

const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const POR = 12
export default function Catalogo() {
  const [sp, setSp] = useSearchParams()
  const categorias = useT('categorias').filter(c => c.activo !== false && !c.eliminado)
  const todos = useT('productos').filter(p => p.activo !== false && !p.eliminado)
  const cat = sp.get('cat') || '', q = norm(sp.get('q') || '').trim()
  const [orden, setOrden] = useState('pop')
  const [pag, setPag] = useState(1)
  const lista = useMemo(() => {
    const l = todos.filter(p => (!cat || p.categoria === cat) && (!q || norm(`${p.nombre} ${p.desc || ''} ${categorias.find(c => c.id === p.categoria)?.nombre || ''}`).includes(q)))
    const f = { pop: () => 0, menor: (a, b) => a.precio - b.precio, mayor: (a, b) => b.precio - a.precio, az: (a, b) => a.nombre.localeCompare(b.nombre) }[orden]
    return [...l].sort(f)
  }, [todos, categorias, cat, q, orden])
  const paginas = Math.max(1, Math.ceil(lista.length / POR))
  const pagina = Math.min(pag, paginas)
  const cambiarCat = c => { const n = new URLSearchParams(); if (c) n.set('cat', c); setSp(n); setPag(1) }
  const quitarFiltros = () => { setSp(new URLSearchParams()); setPag(1) }
  return (
    <>
      <section className="banner" style={{ '--foto': `url(${imgUrl('1488477181946-6428a0291777')})` }}>
        <Tit nivel={1} className="script" n="cake">Catálogo</Tit><p>Todo se hornea a diario. Conoce nuestras creaciones.</p>
      </section>
      <div className="cat-pag">
        <aside className="filtros" aria-label="Filtros">
          <Tit nivel={3} n="tag">Categorías</Tit>
          <button className={!cat ? 'on' : ''} onClick={() => cambiarCat('')}>Todos los productos</button>
          {categorias.map(c => <button key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => cambiarCat(c.id)}><span>{c.icono}</span>{c.nombre}</button>)}
        </aside>
        <div>
          <div className="cat-barra">
            <span>{lista.length} resultados{q && ` para “${sp.get('q')}”`}</span>
            <div>
              <select value={orden} onChange={e => setOrden(e.target.value)} aria-label="Ordenar"><option value="pop">Orden predeterminado</option><option value="menor">Precio: menor a mayor</option><option value="mayor">Precio: mayor a menor</option><option value="az">Nombre A–Z</option></select>
            </div>
          </div>
          {lista.length === 0 ? <><Vacio texto={q ? `No encontramos “${sp.get('q')}”${cat ? ' en esta categoría' : ''}. Prueba con otra palabra o mira todo el catálogo.` : 'No encontramos productos con esos filtros. Prueba cambiando de categoría.'}><button className="btn" onClick={quitarFiltros}>Quitar filtros y ver todo</button></Vacio></> : (
            <div className="grid-p">{lista.slice((pagina - 1) * POR, pagina * POR).map(p => <ProductoCard key={p.id} p={p} />)}</div>
          )}
          {paginas > 1 && (
            <div className="paginacion">
              <button disabled={pagina === 1} onClick={() => setPag(pagina - 1)}>Anterior</button>
              {Array.from({ length: paginas }, (_, i) => <button key={i} className={pagina === i + 1 ? 'on' : ''} onClick={() => setPag(i + 1)}>{i + 1}</button>)}
              <button disabled={pagina === paginas} onClick={() => setPag(pagina + 1)}>Siguiente</button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
