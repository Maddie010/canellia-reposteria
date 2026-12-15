import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductoCard from '../../components/ProductoCard.jsx'
import { Vacio } from '../../components/Ui.jsx'
import { useT } from '../../lib/db.js'
import { useI18n } from '../../lib/ctx.js'
import { precioPres } from '../../lib/carrito.js'
import { imgUrl } from '../../data/catalogo.js'
import Tit from '../../components/Tit.jsx'
import Sugeridos from '../../components/Sugeridos.jsx'

const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const POR = 12
export default function Catalogo() {
  const { t } = useI18n()
  const [sp, setSp] = useSearchParams()
  const categorias = useT('categorias').filter(c => c.activo !== false && !c.eliminado)
  const todos = useT('productos').filter(p => p.activo !== false && !p.eliminado)
  const cat = sp.get('cat') || '', q = norm(sp.get('q') || '').trim()
  const tope = Math.max(...todos.map(p => precioPres(p, 0)))
  const [max, setMax] = useState(tope)
  const [disp, setDisp] = useState(false)
  const [orden, setOrden] = useState('pop')
  const [vista, setVista] = useState('tarjetas')
  const [pag, setPag] = useState(1)
  const lista = useMemo(() => {
    const l = todos.filter(p => (!cat || p.categoria === cat) && (!q || norm(`${p.nombre} ${p.desc || ''} ${categorias.find(c => c.id === p.categoria)?.nombre || ''}`).includes(q)) && precioPres(p, 0) <= max && (!disp || p.stock > 0))
    const f = { pop: (a, b) => b.ventas - a.ventas, menor: (a, b) => a.precio - b.precio, mayor: (a, b) => b.precio - a.precio, az: (a, b) => a.nombre.localeCompare(b.nombre) }[orden]
    return [...l].sort(f)
  }, [todos, categorias, cat, q, max, disp, orden])
  const paginas = Math.max(1, Math.ceil(lista.length / POR))
  const pagina = Math.min(pag, paginas)
  const cambiarCat = c => { const n = new URLSearchParams(); if (c) n.set('cat', c); setSp(n); setPag(1) }
  const quitarFiltros = () => { setSp(new URLSearchParams()); setMax(tope); setDisp(false); setPag(1) }
  return (
    <>
      <section className="banner" style={{ '--foto': `url(${imgUrl('1488477181946-6428a0291777')})` }}>
        <Tit nivel={1} className="script" n="cake">{t('nav_catalogo')}</Tit><p>Todo se hornea a diario. Elige, agrega y reserva tu fecha.</p>
      </section>
      <div className="cat-pag">
        <aside className="filtros" aria-label="Filtros">
          <Tit nivel={3} n="tag">{t('categorias')}</Tit>
          <button className={!cat ? 'on' : ''} onClick={() => cambiarCat('')}>Todos los productos</button>
          {categorias.map(c => <button key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => cambiarCat(c.id)}><span>{c.icono}</span>{c.nombre}</button>)}
          <Tit nivel={3}>Precio</Tit>
          <input type="range" min="5" max={tope} value={max} onChange={e => { setMax(+e.target.value); setPag(1) }} aria-label="Precio máximo" />
          <p className="muted">Hasta Bs {max}</p>
          <label className="check"><input type="checkbox" checked={disp} onChange={e => { setDisp(e.target.checked); setPag(1) }} /> Solo disponibles</label>
        </aside>
        <div>
          <div className="cat-barra">
            <span>{lista.length} resultados{q && ` para “${sp.get('q')}”`}</span>
            <div>
              <select value={orden} onChange={e => setOrden(e.target.value)} aria-label="Ordenar"><option value="pop">Más populares</option><option value="menor">Precio: menor a mayor</option><option value="mayor">Precio: mayor a menor</option><option value="az">Nombre A–Z</option></select>
              <select value={vista} onChange={e => setVista(e.target.value)} aria-label="Vista"><option value="tarjetas">Tarjetas</option><option value="foto">Fotos grandes</option></select>
            </div>
          </div>
          {lista.length === 0 ? <><Vacio texto={q ? `No encontramos “${sp.get('q')}”${cat ? ' en esta categoría' : ''}. Prueba con otra palabra o mira todo el catálogo.` : 'No encontramos productos con esos filtros. Prueba ampliando el precio o cambiando de categoría.'}><button className="btn" onClick={quitarFiltros}>Quitar filtros y ver todo</button></Vacio><Sugeridos /></> : (
            <div className={'grid-p' + (vista === 'foto' ? ' grid-foto' : '')}>{lista.slice((pagina - 1) * POR, pagina * POR).map(p => <ProductoCard key={p.id} p={p} grande={vista === 'foto'} />)}</div>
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
