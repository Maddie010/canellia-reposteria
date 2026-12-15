import { useRef } from 'react'
import { Link } from 'react-router-dom'
import ProductoCard from '../../components/ProductoCard.jsx'
import { Foto } from '../../components/Marca.jsx'
import Ic from '../../components/Icons.jsx'
import { useT } from '../../lib/db.js'
import { useAuth, useI18n } from '../../lib/ctx.js'
import Tit from '../../components/Tit.jsx'
import { descripcionPromo, resumenPromos, usosPrevios } from '../../lib/promos.js'
import { bs, hoy as fechaHoy } from '../../lib/util.js'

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
  const { t } = useI18n()
  const { esAdmin, user } = useAuth()
  const cfg = useT('config')
  const productos = vivos(useT('productos'))
  const categorias = vivos(useT('categorias'))
  const promos = vivos(useT('promociones'))
  const galeria = vivos(useT('galeria'))
  const testi = vivos(useT('testimonios'))
  const todosClientes = useT('clientes')
  const clientes = todosClientes.length
  const pedidos = useT('pedidos')
  const ventas = useT('ventas')
  const miCliente = todosClientes.find(c => c.id === user?.clienteId)
  const miEstado = miCliente && !esAdmin ? resumenPromos(miCliente, promos, usosPrevios(pedidos, ventas), fechaHoy()) : []
  const dest = productos.filter(p => p.destacado).slice(0, 6)
  const top = [...productos].sort((a, b) => b.ventas - a.ventas).slice(0, 4)
  const escaparate = categorias.map(c => productos.filter(p => p.categoria === c.id && p.stock > 0).sort((x, y) => y.ventas - x.ventas)[0]).filter(Boolean).slice(0, 9)
  return (
    <>
      <section className="fo">
        <p className="fo-kicker">{t('hero_kicker')}</p>
        <h1 className="fo-titulo">{cfg.nombre ? cfg.nombre.charAt(0).toUpperCase() + cfg.nombre.slice(1).toLowerCase() : 'Canellia'}</h1>
        <div className="fo-escena">
          <button className="fo-flecha izq" aria-label="Anterior" onClick={() => car.mover(-1)}>‹</button>
          <button className="fo-flecha der" aria-label="Siguiente" onClick={() => car.mover(1)}>›</button>
          <div className="fo-fila" ref={car.ref} {...car.h} tabIndex={0} aria-label="Productos del catálogo, desliza para ver más">
            {escaparate.map(p => (
              <Link key={p.id} to={`/producto/${p.id}`} className="fo-card" aria-label={p.nombre} draggable={false}>
                <span className="fo-in">
                  <Foto src={p.img} alt={p.nombre} />
                  <span className="fo-card-txt"><b>{p.nombre}</b><small>{bs(p.pres[0].p)}</small></span>
                </span>
              </Link>
            ))}
          </div>
        </div>
        <Link className="btn fo-mas" to="/catalogo">{t('ver_mas')}</Link>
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
          <li><strong>{clientes * 120}+</strong><span>clientes felices</span></li>
          <li><strong>{productos.length}</strong><span>productos artesanales</span></li>
        </ul>
      </section>

      {!esAdmin && (
      <section className="sec sec-oscuro">
        <Tit nivel={2} className="titulo" n="star">{t('destacados')}</Tit>
        <div className="grid-p">{dest.map(p => <ProductoCard key={p.id} p={p} />)}</div>
      </section>
      )}

      {!esAdmin && (
      <section className="sec sec-claro">
        <Tit nivel={2} className="titulo" n="tag">{t('categorias')}</Tit>
        <div className="cats">{categorias.map(c => <Link key={c.id} to={`/catalogo?cat=${c.id}`} className="cat"><span>{c.icono}</span>{c.nombre}</Link>)}</div>
      </section>
      )}

      <section className="sec sec-rosa">
        <Tit nivel={2} className="titulo" n="tag">{t('promociones')}</Tit>
        <div className="promos">{promos.map(p => (
          <article key={p.id} className="promo"><Foto src={p.img} alt={p.titulo} /><div><Tit nivel={3} n="tag">{p.titulo}</Tit><p>{descripcionPromo(p)}</p>{miEstado.find(r => r.promo.id === p.id)?.ok && <span className="chip-ok">Disponible para ti ahora</span>}</div></article>
        ))}</div>
      </section>

      {!esAdmin && (
      <section className="sec sec-oscuro">
        <Tit nivel={2} className="titulo" n="star">{t('masvendidos')}</Tit>
        <div className="grid-p">{top.map(p => <ProductoCard key={p.id} p={p} />)}</div>
      </section>
      )}

      {!esAdmin && (
      <section className="sec sec-claro">
        <Tit nivel={2} className="titulo" n="calendar">{t('reserva_t')}</Tit>
        <ol className="pasos3">
          <li><Ic n="cart" s={28} /><h3>{t('reserva_1')}</h3><p>Elige del catálogo o diseña tu torta.</p></li>
          <li><Ic n="calendar" s={28} /><h3>{t('reserva_2')}</h3><p>Reserva en el calendario según disponibilidad.</p></li>
          <li><Ic n="pin" s={28} /><h3>{t('reserva_3')}</h3><p>La dirección está en <Link to="/contacto">Contacto</Link>.</p></li>
        </ol>
      </section>
      )}

      <section className="sec sec-oscuro">
        <Tit nivel={2} className="titulo" n="image">{t('galeria')}</Tit>
        <div className="galeria">{galeria.map(g => <Foto key={g.id} src={g.img} alt={g.titulo} />)}</div>
      </section>

      <section className="sec sec-rosa">
        <Tit nivel={2} className="titulo" n="chat">{t('testimonios')}</Tit>
        <div className="testi">{testi.map(x => <blockquote key={x.id}><p>“{x.texto}”</p><footer>{'★'.repeat(x.estrellas)} {x.nombre}</footer></blockquote>)}</div>
      </section>

      <section className="sec sec-claro contacto-home sola">
        <div>
          <Tit nivel={2} className="titulo" n="phone">{t('nav_contacto')}</Tit>
          <p><Ic n="phone" s={16} /> {cfg.telefono}</p><p><Ic n="mail" s={16} /> {cfg.correo}</p><p><Ic n="clock" s={16} /> {cfg.horarios}</p>
          <Link className="btn" to="/contacto">{t('nav_contacto')}</Link>
        </div>
      </section>
    </>
  )
}
