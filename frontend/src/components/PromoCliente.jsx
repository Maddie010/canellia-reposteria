import Ic from './Icons.jsx'
import { useT } from '../lib/db.js'
import { hoy } from '../lib/util.js'
import { resumenPromos, usosPrevios } from '../lib/promos.js'

// Estado de las 2 promociones para un cliente: disponible, ya usada o por qué no aplica.
export default function PromoCliente({ cliente, aplicada }) {
  const promos = useT('promociones')
  const pedidos = useT('pedidos')
  const ventas = useT('ventas')
  const lista = resumenPromos(cliente, promos, usosPrevios(pedidos, ventas), hoy())
  return (
    <div className="promo-cli">
      {lista.map(r => (
        <div key={r.promo.id} className={'promo-fila' + (r.ok ? ' ok' : '')}>
          <Ic n={r.ok ? 'check' : 'tag'} s={16} />
          <div><b>{r.promo.titulo} · {r.promo.descuentoPct}%</b><small>{r.ok ? (aplicada?.promo.id === r.promo.id ? '¡Aplicada a este pedido!' : 'Disponible para ti ahora.') : r.motivo}</small></div>
        </div>
      ))}
    </div>
  )
}
