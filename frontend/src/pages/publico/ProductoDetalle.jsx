import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Foto } from '../../components/Marca.jsx'
import ProductoCard from '../../components/ProductoCard.jsx'
import Ic from '../../components/Icons.jsx'
import { Vacio } from '../../components/Ui.jsx'
import { useCargando, useT } from '../../lib/db.js'
import { useAuth } from '../../lib/ctx.js'
import { bs } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

export default function ProductoDetalle() {
  const { id } = useParams()
  const { esAdmin } = useAuth()
  const categorias = useT('categorias')
  const productos = useT('productos')
  const p = productos.find(x => x.id === id && !x.eliminado)
  const [foto, setFoto] = useState(0)
  const cargando = useCargando()
  if (!p && cargando) return <section className="sec sec-claro"><Vacio texto="Cargando…" /></section>
  if (!p) return <section className="sec sec-claro"><Vacio texto="Este producto no existe o ya no está disponible."><Link className="btn" to="/catalogo">Volver al catálogo</Link></Vacio></section>
  const fotos = [p.img, ...p.galeria]
  const cat = categorias.find(c => c.id === p.categoria)
  const rel = productos.filter(x => x.categoria === p.categoria && x.id !== p.id && !x.eliminado && x.activo !== false).slice(0, 4)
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
          <p className="det-precio">{bs(p.precio)}</p>
          <p className="muted">Precios en bolivianos, impuestos incluidos.</p>
          {esAdmin && <div className="det-acc"><Link className="btn" to="/admin/productos">Editar en el panel</Link></div>}
          <details open><summary><Ic n="file" s={16} /> Descripción</summary><p>{p.desc}</p></details>
        </div>
      </section>
      {rel.length > 0 && <section className="sec sec-oscuro"><Tit nivel={2} className="titulo">También te puede gustar</Tit><div className="grid-p">{rel.map(r => <ProductoCard key={r.id} p={r} />)}</div></section>}
    </>
  )
}
