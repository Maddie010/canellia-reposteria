import { Link } from 'react-router-dom'
import { Foto } from './Marca.jsx'
import Ic from './Icons.jsx'
import { useFavoritos } from '../lib/favoritos.js'
import { useT } from '../lib/db.js'
import { agregar, precioPres } from '../lib/carrito.js'
import { useAuth, useI18n, useUi } from '../lib/ctx.js'
import { bs, estrellas } from '../lib/util.js'

export default function ProductoCard({ p, grande = false }) {
  const { t } = useI18n()
  const { aviso } = useUi()
  const { esAdmin } = useAuth()
  const [favs, alternar] = useFavoritos()
  const minimo = Math.min(...p.pres.map((_, k) => precioPres(p, k)))
  const agotado = p.stock <= 0
  const rs = useT('resenas').filter(r => r.productoId === p.id && r.estado === 'Publicada')
  const prom = rs.length ? rs.reduce((s, r) => s + r.estrellas, 0) / rs.length : 0
  return (
    <article className={'pcard' + (grande ? ' pcard--foto' : '')}>
      <Link to={`/producto/${p.id}`} className="pcard-img" aria-label={p.nombre}>
        <Foto src={p.img} alt={p.nombre} />
        <span className="pcard-tags">
          {p.masVendido && <b>Más vendido</b>}{p.nuevo && <b className="n">Nuevo</b>}{p.descuento > 0 && <b className="d">-{p.descuento}%</b>}{agotado && <b className="a">{t('agotado')}</b>}
        </span>
      </Link>
      {!esAdmin && <button className={'pcard-fav' + (favs.includes(p.id) ? ' on' : '')} onClick={() => alternar(p.id)} aria-pressed={favs.includes(p.id)} aria-label="Agregar a favoritos"><Ic n="heart" s={18} /></button>}
      <div className="pcard-info">
        <h3><Link to={`/producto/${p.id}`}>{p.nombre}</Link></h3>
        {rs.length > 0 && <p className="pcard-pres"><span className="estrellas">{estrellas(prom)}</span> ({rs.length})</p>}
        <p className="pcard-pres">{p.pres.length > 1 ? `${p.pres.length} presentaciones` : p.pres[0].n}</p>
        <div className="pcard-pie">
          <span className="precio">{p.pres.length > 1 && <small>{t('desde')} </small>}{bs(minimo)}</span>
          {esAdmin ? <Link className="btn btn-mini btn-sec" to="/admin/productos">Gestionar</Link> : (
          <button className="btn btn-mini" disabled={agotado} onClick={() => { agregar(p, p.pres.length > 1 ? p.pres.findIndex((_, k) => precioPres(p, k) === minimo) : 0); aviso(`${p.nombre} agregado al carrito`) }}>{agotado ? t('agotado') : t('agregar')}</button>
          )}
        </div>
      </div>
    </article>
  )
}
