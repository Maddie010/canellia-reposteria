import { Link, Navigate } from 'react-router-dom'
import { Vacio } from '../../components/Ui.jsx'
import { setT, useT } from '../../lib/db.js'
import { useAuth } from '../../lib/ctx.js'
import Tit from '../../components/Tit.jsx'

export default function Notificaciones() {
  const { user } = useAuth()
  const todas = useT('notificaciones')
  if (!user) return <Navigate to="/login" state={{ from: '/notificaciones' }} replace />
  const mias = todas.filter(n => n.usuarioId === user.id)
  const marcar = () => setT('notificaciones', l => l.map(n => (n.usuarioId === user.id ? { ...n, leida: true } : n)))
  return (
    <section className="sec sec-claro angosto">
      <Tit nivel={1} className="titulo script">Notificaciones</Tit>
      {mias.length === 0 ? <Vacio texto="No tienes avisos nuevos. Te escribiremos aquí cuando cambie el estado de tus pedidos."><Link className="btn" to="/mis-pedidos">Ver mis pedidos</Link></Vacio> : (
        <>
          <button className="btn btn-sec btn-mini" onClick={marcar}>Marcar todas como leídas</button>
          <ul className="notis">{mias.map(n => <li key={n.id} className={n.leida ? '' : 'nueva'}><p>{n.texto}</p><small>{new Date(n.fecha).toLocaleString('es-BO')}</small></li>)}</ul>
        </>
      )}
    </section>
  )
}
