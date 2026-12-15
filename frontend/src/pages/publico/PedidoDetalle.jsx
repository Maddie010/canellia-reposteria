import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Confirmar, Modal, Vacio } from '../../components/Ui.jsx'
import Comprobante from '../../components/Comprobante.jsx'
import Ic from '../../components/Icons.jsx'
import { notificar, setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { LINEA, bs, clase, fecha, pagado, saldo, totalPedido } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

export default function PedidoDetalle() {
  const { id } = useParams()
  const { user, esAdmin } = useAuth()
  const { aviso } = useUi()
  const cfg = useT('config')
  const p = useT('pedidos').find(x => x.id === id)
  const [conf, setConf] = useState(false)
  const [doc, setDoc] = useState(false)
  if (!user) return <Navigate to="/login" state={{ from: `/pedido/${id}` }} replace />
  if (!p || (user.rol === 'cliente' && p.clienteId !== user.clienteId)) return <section className="sec sec-claro angosto"><Vacio texto="No encontramos ese pedido en tu cuenta."><Link className="btn" to="/mis-pedidos">Ver mis pedidos</Link></Vacio></section>
  const cancelado = ['Cancelado', 'Rechazado'].includes(p.estado)
  const idx = LINEA.indexOf(p.estado)
  const hist = e => p.historial.find(h => h.estado === e)
  const pedirCancelacion = () => {
    setT('pedidos', l => l.map(x => (x.id === p.id ? { ...x, cancelacionSolicitada: true } : x)))
    notificar('u1', `El cliente ${p.clienteNombre} solicitó cancelar el pedido ${p.id}.`)
    aviso('Solicitud de cancelación enviada. Te responderemos pronto.')
  }
  return (
    <section className="sec sec-claro angosto">
      <p><Link to={esAdmin ? '/admin/pedidos' : '/mis-pedidos'}>← {esAdmin ? 'Pedidos' : 'Mis pedidos'}</Link></p>
      <Tit nivel={1} className="titulo">Pedido {p.id}</Tit>
      <div className="trk-tarjetas">
        <div className="trk verde"><small>Estado</small><b className={clase(p.estado)}>{p.estado}</b></div>
        <div className="trk azul"><small>Entrega estimada</small><b>{fecha(p.entrega.fecha)} · {p.entrega.hora}</b></div>
      </div>
      <div className="panel">
        <Tit nivel={3}>Seguimiento</Tit>
        {cancelado ? <p>Este pedido fue {p.estado.toLowerCase()}.</p> : (
          <ol className="timeline">{LINEA.map((e, i) => (
            <li key={e} className={i <= idx ? 'hecho' : ''}><i>{i <= idx && <Ic n="check" s={14} />}</i><div><b>{e}</b><small>{hist(e) ? `${fecha(hist(e).fecha)} ${hist(e).hora}` : i === LINEA.length - 1 ? `Estimado: ${fecha(p.entrega.fecha)}` : 'Pendiente'}</small></div></li>
          ))}</ol>
        )}
      </div>
      <div className="panel">
        <Tit nivel={3}>Detalle</Tit>
        <ul className="lineas">{p.items.map((i, k) => <li key={k}><span>{i.cant} × {i.nombre} <small className="muted">({i.pres})</small></span><b>{bs(i.precio * i.cant)}</b></li>)}</ul>
        {p.personalizado && <p className="muted">Personalizado: {[p.personalizado.sabor, p.personalizado.relleno, p.personalizado.cobertura, p.personalizado.decoracion].filter(Boolean).join(' · ')}</p>}
        {p.promocion && <p className="fila"><span>Promoción {p.promocion.nombre} (−{p.promocion.pct}%)</span><b>-{bs(p.descuento)}</b></p>}
        <p className="fila"><span>Total</span><strong>{bs(totalPedido(p))}</strong></p>
        <p className="fila"><span>Anticipo y pagos</span><b>{bs(pagado(p))}</b></p>
        <p className="fila"><span>Saldo pendiente</span><b>{bs(saldo(p))}</b></p>
        <p className="muted">{p.entrega.tipo === 'Domicilio' ? `Entrega a domicilio: ${p.entrega.direccion}` : 'Retiro en tienda (la dirección está en la sección Contacto)'}</p>
      </div>
      <div className="cart-acc">
        <button className="btn btn-sec" onClick={() => setDoc(true)}><Ic n="print" s={16} /> Comprobante</button>
        {!cancelado && p.estado !== 'Entregado' && (p.cancelacionSolicitada ? <span className="muted">Cancelación solicitada</span> : <button className="btn btn-sec" onClick={() => setConf(true)}>Solicitar cancelación</button>)}
      </div>
      {conf && <Confirmar titulo="Solicitar cancelación" texto={`Revisaremos tu solicitud según la política: ${cfg.politicaCancelacion}`} ok="Enviar solicitud" onOk={pedirCancelacion} onClose={() => setConf(false)} />}
      {doc && <Modal titulo="Comprobante" onClose={() => setDoc(false)} ancho={820} pie={<button className="btn" onClick={() => window.print()}>Imprimir / Guardar PDF</button>}><Comprobante doc={p} /></Modal>}
    </section>
  )
}
