import { Link } from 'react-router-dom'
import { Foto } from './Marca.jsx'
import { useAuth } from '../lib/ctx.js'
import { bs } from '../lib/util.js'

export default function ProductoCard({ p, grande = false }) {
  const { esAdmin } = useAuth()
  return (
    <article className={'pcard' + (grande ? ' pcard--foto' : '')}>
      <Link to={`/producto/${p.id}`} className="pcard-img" aria-label={p.nombre}>
        <Foto src={p.img} alt={p.nombre} />
      </Link>
      <div className="pcard-info">
        <h3><Link to={`/producto/${p.id}`}>{p.nombre}</Link></h3>
        <div className="pcard-pie">
          <span className="precio">{bs(p.precio)}</span>
          <Link className="btn btn-mini btn-sec" to={esAdmin ? '/admin/productos' : `/producto/${p.id}`}>{esAdmin ? 'Gestionar' : 'Ver detalle'}</Link>
        </div>
      </div>
    </article>
  )
}
