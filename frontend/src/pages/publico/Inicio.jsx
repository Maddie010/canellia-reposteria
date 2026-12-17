import { useRef } from 'react'
import { Link } from 'react-router-dom'
import ProductoCard from '../../components/ProductoCard.jsx'
import { Foto } from '../../components/Marca.jsx'
import { useT } from '../../lib/db.js'
import { SITIO } from '../../lib/sitio.js'
import { useAuth } from '../../lib/ctx.js'
import Tit from '../../components/Tit.jsx'
import { bs } from '../../lib/util.js'

const vivos = a => a.filter(x => x.activo !== false && !x.eliminado)
// Carrusel que se desliza con el dedo, el mouse (arrastrando), la rueda o las flechas.
function useDeslizar() {
  const ref = useRef(null), est = useRef({ down: false, x: 0, sl: 0, movio: false })
  const h = {
    onPointerDown: e => { if (e.pointerType === 'touch') return; const r = ref.current; est.current = { down: true, x: e.clientX, sl: r.scrollLeft, movio: false }; r.classList.add('arrastrando') },
    onPointerMove: e => { const s = est.current; if (!s.down) return; const dx = e.clientX - s.x; if (Math.abs(dx) > 5) s.movio = true; ref.current.scrollLeft = s.sl - dx },
    onPointerUp: () => { est.current.down = false; ref.current?.classList.remove('arrastrando') },
    onPointerLeave: () => { est.current.down = false; ref.current?.classList.remove('arrastrando') },
    onClickCapture: e => { if (est.current.movio) { e.preventDefault(); e.stopPropagation(); est.current.movio = false } }, // arrastrar no abre el producto
    onWheel: e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && ref.current.scrollWidth > ref.current.clientWidth) { const r = ref.current, max = r.scrollWidth - r.clientWidth; if ((e.deltaY > 0 && r.scrollLeft < max) || (e.deltaY < 0 && r.scrollLeft > 0)) { r.scrollLeft += e.deltaY; e.preventDefault() } } },
  }
  const mover = d => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.7, behavior: 'smooth' })
  return { ref, h, mover }
}
export default function Inicio() {
  const car = useDeslizar()
  const { esAdmin } = useAuth()
  const productos = vivos(useT('productos'))
  const categorias = vivos(useT('categorias'))
  const dest = productos.slice(0, 6)
  const escaparate = categorias.map(c => productos.filter(p => p.categoria === c.id)[0]).filter(Boolean).slice(0, 9)
  return (
    <>
      <section className="fo">
        <p className="fo-kicker">Pastelería artesanal</p>
        <h1 className="fo-titulo">{SITIO.nombre ? SITIO.nombre.charAt(0).toUpperCase() + SITIO.nombre.slice(1).toLowerCase() : 'Canellia'}</h1>
        <div className="fo-escena">
          <button className="fo-flecha izq" aria-label="Anterior" onClick={() => car.mover(-1)}>‹</button>
          <button className="fo-flecha der" aria-label="Siguiente" onClick={() => car.mover(1)}>›</button>
          <div className="fo-fila" ref={car.ref} {...car.h} tabIndex={0} aria-label="Productos del catálogo, desliza para ver más">
            {escaparate.map(p => (
              <Link key={p.id} to={`/producto/${p.id}`} className="fo-card" aria-label={p.nombre} draggable={false}>
                <span className="fo-in">
                  <Foto src={p.img} alt={p.nombre} />
                  <span className="fo-card-txt"><b>{p.nombre}</b><small>{bs(p.precio)}</small></span>
                </span>
              </Link>
            ))}
          </div>
        </div>
        <Link className="btn fo-mas" to="/catalogo">Ver catálogo</Link>
        <div className="fo-chips">
          {categorias.map(c => <Link key={c.id} to={`/catalogo?cat=${c.id}`}>{c.nombre}</Link>)}
        </div>
      </section>

      <section className="sec sec-claro presentacion">
        <div>
          <Tit nivel={2} className="titulo">Dulces momentos, hechos a mano</Tit>
          <p>En CANELLIA horneamos desde 1996 con la receta de casa: mantequilla de verdad, chocolate de cobertura y fruta de temporada. Cada torta se prepara el mismo día en que se entrega.</p>
          <Link className="btn" to="/nosotros">Conoce nuestra historia</Link>
        </div>
        <ul className="cifras">
          <li><strong>{new Date().getFullYear() - 1996}</strong><span>años horneando</span></li>
          <li><strong>{productos.length}</strong><span>productos artesanales</span></li>
        </ul>
      </section>

      {!esAdmin && (
      <section className="sec sec-oscuro">
        <Tit nivel={2} className="titulo" n="star">Destacados</Tit>
        <div className="grid-p">{dest.map(p => <ProductoCard key={p.id} p={p} />)}</div>
      </section>
      )}

      {!esAdmin && (
      <section className="sec sec-claro">
        <Tit nivel={2} className="titulo" n="tag">Categorías</Tit>
        <div className="cats">{categorias.map(c => <Link key={c.id} to={`/catalogo?cat=${c.id}`} className="cat"><span>{c.icono}</span>{c.nombre}</Link>)}</div>
      </section>
      )}

    </>
  )
}
