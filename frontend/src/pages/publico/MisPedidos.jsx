import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Tabs, Vacio } from '../../components/Ui.jsx'
import { useT } from '../../lib/db.js'
import { useAuth } from '../../lib/ctx.js'
import { bs, clase, fecha, pagado, saldo, totalPedido } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'
import Sugeridos from '../../components/Sugeridos.jsx'

export default function MisPedidos() {
  const { user, esAdmin } = useAuth()
  const todos = useT('pedidos')
  const [tab, setTab] = useState('curso')
  if (!user) return <Navigate to="/login" state={{ from: '/mis-pedidos' }} replace />
  if (esAdmin) return <Navigate to="/admin/pedidos" replace />
  const mios = todos.filter(p => user.rol !== 'cliente' || p.clienteId === user.clienteId)
  const curso = ['Pendiente', 'Confirmado', 'En preparación', 'Por entregar']
  const lista = mios.filter(p => (tab === 'curso' ? curso.includes(p.estado) : !curso.includes(p.estado))).sort((a, b) => b.id.localeCompare(a.id))
  return (
    <section className="sec sec-claro angosto">
      <Tit nivel={1} className="titulo script">Mis pedidos</Tit>
      <Tabs tabs={[['curso', 'En curso'], ['historial', 'Historial']]} valor={tab} onChange={setTab} />
      {lista.length === 0 ? <Vacio texto={tab === 'curso' ? 'No tienes pedidos en curso.' : 'Aún no tienes pedidos finalizados.'}><><Link className="btn" to="/catalogo">Hacer un pedido</Link> <Link className="btn btn-sec" to="/personalizados">Pedido personalizado</Link></></Vacio> : (
        <div className="ped-lista">{lista.map(p => (
          <article key={p.id} className="ped-card">
            <header><strong>{p.id}</strong><span className={clase(p.estado)}>{p.estado}</span></header>
            <p className="muted">{p.tipo} · Solicitado el {fecha(p.creado.slice(0, 10))}</p>
            <p>{p.items.map(i => `${i.cant}× ${i.nombre}`).join(', ')}</p>
            <div className="ped-nums"><span>Total <b>{bs(totalPedido(p))}</b></span><span>Pagado <b>{bs(pagado(p))}</b></span><span>Saldo <b>{bs(saldo(p))}</b></span><span>Entrega <b>{fecha(p.entrega.fecha)}</b></span></div>
            <Link className="btn btn-mini" to={`/pedido/${p.id}`}>Ver seguimiento</Link>
          </article>
        ))}</div>
      )}
      {lista.length === 0 && <Sugeridos titulo="Para tu primer pedido" />}
    </section>
  )
}
