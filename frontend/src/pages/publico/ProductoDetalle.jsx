import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Foto } from '../../components/Marca.jsx'
import ProductoCard from '../../components/ProductoCard.jsx'
import Resenas from '../../components/Resenas.jsx'
import { useFavoritos } from '../../lib/favoritos.js'
import Ic from '../../components/Icons.jsx'
import { Vacio } from '../../components/Ui.jsx'
import { useT } from '../../lib/db.js'
import { useAuth, useI18n, useUi } from '../../lib/ctx.js'
import { agregar, precioPres } from '../../lib/carrito.js'
import { fechasLibres } from '../../lib/agenda.js'
import { bs, fecha } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

export default function ProductoDetalle() {
  const { id } = useParams()
  const { t } = useI18n()
  const { aviso } = useUi()
  const { esAdmin } = useAuth()
  const nav = useNavigate()
  const categorias = useT('categorias')
  const productos = useT('productos')
  const cfg = useT('config')
  const pedidos = useT('pedidos')
  const [favs, alt] = useFavoritos()
  const p = productos.find(x => x.id === id && !x.eliminado)
  const [k, setK] = useState(0)
  const [cant, setCant] = useState(1)
  const [foto, setFoto] = useState(0)
  const [retiro, setRetiro] = useState('')
  if (!p) return <section className="sec sec-claro"><Vacio texto="Este producto no existe o ya no está disponible."><Link className="btn" to="/catalogo">Volver al catálogo</Link></Vacio></section>
  const fotos = [p.img, ...p.galeria]
  const fechas = fechasLibres(cfg, pedidos, 8, 1)
  const cat = categorias.find(c => c.id === p.categoria)
  const rel = productos.filter(x => x.categoria === p.categoria && x.id !== p.id && !x.eliminado && x.activo !== false).slice(0, 4)
  const sin = p.stock <= 0
  return (
    <>
      <section className="sec sec-claro detalle">
        <div className="det-fotos">
          <Foto src={fotos[foto]} alt={p.nombre} className="det-main" />
          <div className="det-mini">{fotos.map((f, i) => <button key={i} className={foto === i ? 'on' : ''} onClick={() => setFoto(i)} aria-label={`Foto ${i + 1}`}><Foto src={f} alt={`${p.nombre} ${i + 1}`} /></button>)}</div>
        </div>
        <div className="det-info">
          <p className="muted"><Link to={`/catalogo?cat=${p.categoria}`}>{cat?.nombre}</Link></p>
          <h1 className="script">{p.nombre}</h1>
          <p className="det-precio">{bs(precioPres(p, k))} {p.descuento > 0 && <s>{bs(p.pres[k].p)}</s>}</p>
          <p className="muted">Precios en bolivianos, impuestos incluidos.</p>
          <label className="campo"><span>Presentación</span>
            <select value={k} onChange={e => setK(+e.target.value)}>{p.pres.map((x, i) => <option key={i} value={i}>{x.n} · {bs(precioPres(p, i))}</option>)}</select>
          </label>
          <div className="campo"><span>Fecha de retiro (opcional)</span>
            <div className="chips">{fechas.map(f => <button key={f} className={retiro === f ? 'on' : ''} onClick={() => setRetiro(retiro === f ? '' : f)}>{fecha(f)}</button>)}</div>
            {retiro && <small className="ayuda">La fecha se confirma al finalizar tu pedido.</small>}
          </div>
          {esAdmin ? <div className="det-acc"><Link className="btn" to="/admin/productos">Editar en el panel</Link></div> : (
          <div className="det-acc">
            <div className="cantidad"><button onClick={() => setCant(Math.max(1, cant - 1))} aria-label="Menos">−</button><span>{cant}</span><button onClick={() => setCant(cant + 1)} aria-label="Más">+</button></div>
            <button className="btn" disabled={sin} onClick={() => { agregar(p, k, cant); aviso(`${p.nombre} agregado al carrito`) }}>{sin ? t('agotado') : t('agregar')}</button>
            <button className="btn btn-sec" disabled={sin} onClick={() => { agregar(p, k, cant); nav('/carrito') }}>Comprar ahora</button>
            <button className={'icono fav' + (favs.includes(p.id) ? ' on' : '')} onClick={() => alt(p.id)} aria-pressed={favs.includes(p.id)} aria-label="Favorito"><Ic n="heart" /></button>
          </div>
          )}
          <p className="muted">{sin ? 'Sin stock por ahora.' : p.stock < 10 ? `Quedan pocas unidades (${p.stock}).` : 'Disponible hoy.'}</p>
          <details open><summary><Ic n="file" s={16} /> Descripción</summary><p>{p.desc}</p></details>
          <details><summary><Ic n="shield" s={16} /> Alérgenos</summary><div className="chips estatico">{p.alergenos.map(a => <span key={a}>{a}</span>)}</div></details>
        </div>
      </section>
      <Resenas p={p} />
      {rel.length > 0 && <section className="sec sec-oscuro"><Tit nivel={2} className="titulo">También te puede gustar</Tit><div className="grid-p">{rel.map(r => <ProductoCard key={r.id} p={r} />)}</div></section>}
    </>
  )
}
