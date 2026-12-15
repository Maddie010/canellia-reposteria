import { useState } from 'react'
import { Campo, Confirmar, Modal, Tabs, Vacio } from '../../components/Ui.jsx'
import Comprobante from '../../components/Comprobante.jsx'
import NuevoPedido from '../../components/NuevoPedido.jsx'
import Ic from '../../components/Icons.jsx'
import { setT, useT } from '../../lib/db.js'
import { avisarCliente, cambiarEstadoPedido, mensajeEstado, waLink } from '../../lib/avisos.js'
import { useUi } from '../../lib/ctx.js'
import { ESTADOS, bs, clase, fecha, hoy, pagado, saldo, totalPedido } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

function Detalle({ id, onClose }) {
  const { aviso } = useUi()
  const cfg = useT('config')
  const clientes = useT('clientes')
  const p = useT('pedidos').find(x => x.id === id)
  const [monto, setMonto] = useState('')
  const [metodo, setMetodo] = useState(cfg.metodosPago[0])
  const [doc, setDoc] = useState(false)
  const [conf, setConf] = useState(null)
  const [aviso1, setAviso1] = useState('')
  const [editado, setEditado] = useState(false)
  if (!p) return null
  const cli = clientes.find(c => c.id === p.clienteId)
  const textoAviso = editado ? aviso1 : mensajeEstado(p, p.estado)
  const editable = ['Pendiente', 'Confirmado'].includes(p.estado)
  const mut = c => setT('pedidos', l => l.map(x => (x.id === id ? { ...x, ...(typeof c === 'function' ? c(x) : c) } : x)))
  const estado = e => {
    cambiarEstadoPedido(p.id, e)
    setEditado(false)
    aviso(`Pedido ${p.id}: ${e}. Se avisó al cliente.`)
  }
  const enviarCuenta = () => {
    if (!textoAviso.trim()) return aviso('Escribe el mensaje para el cliente.', 'error')
    const n = avisarCliente(p, textoAviso.trim())
    aviso(n ? 'Mensaje enviado a la cuenta del cliente.' : 'Este cliente no tiene cuenta en la web: usa WhatsApp o correo.', n ? 'ok' : 'error')
  }
  const pagar = () => {
    const m = +monto
    if (!m || m <= 0) return aviso('Escribe un monto mayor a cero.', 'error')
    if (m > saldo(p)) return aviso(`El monto supera el saldo (${bs(saldo(p))}).`, 'error')
    mut(x => ({ pagos: [...x.pagos, { id: 'g' + Date.now().toString(36), fecha: hoy(), monto: m, metodo }] }))
    setMonto(''); aviso('Pago registrado')
  }
  const cambiarCant = (k, v) => mut(x => ({ items: x.items.map((i, j) => (j === k ? { ...i, cant: Math.max(1, v) } : i)) }))
  return (
    <Modal titulo={`Pedido ${p.id}`} onClose={onClose} ancho={820}>
      <div className="ped-cab"><span className={clase(p.estado)}>{p.estado}</span><span>{p.tipo}</span><span>{p.clienteNombre} · {p.telefono}</span></div>
      {p.cancelacionSolicitada && !['Cancelado'].includes(p.estado) && <p className="aviso-caja">El cliente solicitó cancelar este pedido. Revisa la política y usa “Registrar cancelación”.</p>}
      <p className="muted">Entrega: {p.entrega.tipo} · {fecha(p.entrega.fecha)} {p.entrega.hora}{p.entrega.tipo === 'Domicilio' && ` · ${p.entrega.direccion}`}</p>
      <Tit nivel={4}>Productos {editable && <small className="muted">(puedes modificar cantidades)</small>}</Tit>
      <ul className="lineas">{p.items.map((i, k) => (
        <li key={k}><span>{editable ? <input className="mini" type="number" min="1" value={i.cant} onChange={e => cambiarCant(k, +e.target.value)} aria-label="Cantidad" /> : i.cant} × {i.nombre} <small className="muted">({i.pres})</small></span><b>{bs(i.precio * i.cant)}</b>
          {editable && p.items.length > 1 && <button className="icono" aria-label="Quitar" onClick={() => mut(x => ({ items: x.items.filter((_, j) => j !== k) }))}><Ic n="trash" s={14} /></button>}</li>
      ))}</ul>
      {p.personalizado && <p className="muted">Personalizado: {Object.entries(p.personalizado).filter(([k, v]) => v && !['nombre', 'telefono', 'email', 'fecha', 'hora', 'notas'].includes(k)).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>}
      {p.promocion && <p className="aviso-caja">Promoción aplicada: <b>{p.promocion.nombre}</b> ({p.promocion.pct}%) · -{bs(p.descuento)}</p>}
      <p className="fila"><span>Total</span><strong>{bs(totalPedido(p))}</strong></p>
      <p className="fila"><span>Pagado</span><b>{bs(pagado(p))}</b></p>
      <p className="fila"><span>Saldo</span><b>{bs(saldo(p))}</b></p>
      {p.entrega.tipo === 'Domicilio' && <Campo t="Repartidor"><input value={p.repartidor || ''} onChange={e => mut({ repartidor: e.target.value })} placeholder="Nombre del repartidor" /></Campo>}
      {!['Cancelado', 'Rechazado'].includes(p.estado) && saldo(p) > 0 && (
        <div className="linea-add"><input type="number" min="0" placeholder="Monto (Bs)" value={monto} onChange={e => setMonto(e.target.value)} aria-label="Monto" /><select value={metodo} onChange={e => setMetodo(e.target.value)}>{cfg.metodosPago.map(m => <option key={m}>{m}</option>)}</select><button className="btn btn-sec" onClick={pagar}>Registrar anticipo / pago</button></div>
      )}
      {p.pagos.length > 0 && <ul className="lineas">{p.pagos.map(g => <li key={g.id}><span>{fecha(g.fecha)} · {g.metodo}</span><b>{bs(g.monto)}</b></li>)}</ul>}
      <Tit nivel={4}>Avisar al cliente</Tit>
      <p className="muted">Se envía solo cuando cambias el estado. También puedes escribirle tú: llega a su campana de notificaciones, o por WhatsApp / correo.</p>
      <textarea rows="2" value={textoAviso} onChange={e => { setAviso1(e.target.value); setEditado(true) }} aria-label="Mensaje para el cliente" />
      <div className="modal-pie sin-borde">
        <button className="btn btn-sec" onClick={enviarCuenta}>Enviar a su cuenta</button>
        <a className="btn btn-sec" target="_blank" rel="noreferrer" href={waLink(p.telefono, textoAviso)}>WhatsApp</a>
        <a className="btn btn-sec" href={`mailto:${cli?.email || ''}?subject=${encodeURIComponent('Tu pedido ' + p.id + ' en CANELLIA')}&body=${encodeURIComponent(textoAviso)}`}>Correo</a>
      </div>
      <Tit nivel={4}>Historial</Tit>
      <ul className="hist">{p.historial.map((h, k) => <li key={k}>{fecha(h.fecha)} {h.hora} · {h.estado}</li>)}</ul>
      <div className="modal-pie sin-borde">
        <button className="btn btn-sec" onClick={() => setDoc(true)}><Ic n="print" s={16} /> Comprobante</button>
        {p.estado === 'Pendiente' && <><button className="btn btn-sec" onClick={() => setConf('Rechazado')}>Rechazar</button><button className="btn" onClick={() => estado('Confirmado')}>Confirmar</button></>}
        {['Confirmado', 'En preparación', 'Por entregar'].includes(p.estado) && <button className="btn" onClick={() => estado(ESTADOS[ESTADOS.indexOf(p.estado) + 1])}>Pasar a “{ESTADOS[ESTADOS.indexOf(p.estado) + 1]}”</button>}
        {!['Entregado', 'Cancelado', 'Rechazado'].includes(p.estado) && <button className="btn btn-sec" onClick={() => setConf('Cancelado')}>Registrar cancelación</button>}
      </div>
      {conf && <Confirmar titulo={conf === 'Cancelado' ? 'Registrar cancelación' : 'Rechazar pedido'} texto={`El pedido ${p.id} pasará a “${conf}”. Quedará en el historial y no se elimina.`} ok="Confirmar" onOk={() => estado(conf)} onClose={() => setConf(null)} />}
      {doc && <Modal titulo="Comprobante" onClose={() => setDoc(false)} ancho={820} pie={<button className="btn" onClick={() => window.print()}>Imprimir / Guardar PDF</button>}><Comprobante doc={p} /></Modal>}
    </Modal>
  )
}

export default function Pedidos() {
  const { aviso } = useUi()
  const pedidos = useT('pedidos')
  const [tab, setTab] = useState('Todos')
  const [q, setQ] = useState('')
  const [d, setD] = useState('')
  const [h, setH] = useState('')
  const [pag, setPag] = useState(1)
  const [sel, setSel] = useState(null)
  const [nuevo, setNuevo] = useState(false)
  const vis = pedidos.filter(p => (tab === 'Todos' || p.estado === tab) && (!q || (p.clienteNombre + p.id).toLowerCase().includes(q.toLowerCase())) && (!d || p.entrega.fecha >= d) && (!h || p.entrega.fecha <= h)).sort((a, b) => b.id.localeCompare(a.id))
  const paginas = Math.max(1, Math.ceil(vis.length / 10))
  const pg = Math.min(pag, paginas)
  const cambiar = (p, e) => {
    cambiarEstadoPedido(p.id, e)
    aviso(`Pedido ${p.id}: ${e}. Se avisó al cliente.`)
  }
  return (
    <div className="crud">
      <div className="crud-cab">
        <label className="crud-bus"><Ic n="search" s={16} /><input value={q} onChange={e => { setQ(e.target.value); setPag(1) }} placeholder="Buscar por cliente o N.º de pedido…" aria-label="Buscar" /></label>
        <label className="fecha-f">Entrega desde<input type="date" value={d} onChange={e => setD(e.target.value)} /></label>
        <label className="fecha-f">hasta<input type="date" value={h} onChange={e => setH(e.target.value)} /></label>
        <button className="btn" onClick={() => setNuevo(true)}><Ic n="plus" s={16} /> Registrar pedido</button>
      </div>
      <Tabs valor={tab} onChange={t => { setTab(t); setPag(1) }} tabs={['Todos', ...ESTADOS].map(e => [e, `${e} (${e === 'Todos' ? pedidos.length : pedidos.filter(p => p.estado === e).length})`])} />
      {vis.length === 0 ? <Vacio texto="No hay pedidos con estos filtros." /> : (
        <div className="tabla-wrap"><table className="tabla">
          <thead><tr><th>Pedido</th><th>Cliente</th><th>Tipo</th><th>Productos</th><th>Entrega</th><th>Total</th><th>Saldo</th><th>Estado</th><th className="acc">Ver</th></tr></thead>
          <tbody>{vis.slice((pg - 1) * 10, pg * 10).map(p => (
            <tr key={p.id}>
              <td><b>{p.id}</b>{p.cancelacionSolicitada && <small className="alerta"> · pide cancelar</small>}</td><td>{p.clienteNombre}</td><td>{p.tipo}</td>
              <td className="corto">{p.items.map(i => `${i.cant}× ${i.nombre}`).join(', ')}</td><td>{fecha(p.entrega.fecha)} {p.entrega.hora}</td><td>{bs(totalPedido(p))}</td><td>{bs(saldo(p))}</td>
              <td><select className={'sel-estado ' + clase(p.estado)} value={p.estado} onChange={e => cambiar(p, e.target.value)} aria-label="Cambiar estado">{ESTADOS.map(e => <option key={e}>{e}</option>)}</select></td>
              <td className="acc"><button className="icono" aria-label="Ver detalle" onClick={() => setSel(p.id)}><Ic n="eye" s={16} /></button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <div className="crud-pie"><span>Mostrando {vis.length ? (pg - 1) * 10 + 1 : 0}–{Math.min(pg * 10, vis.length)} de {vis.length}</span>
        <div className="paginacion"><button disabled={pg === 1} onClick={() => setPag(pg - 1)}>Anterior</button><span>{pg} / {paginas}</span><button disabled={pg === paginas} onClick={() => setPag(pg + 1)}>Siguiente</button></div></div>
      <p className="muted">Los pedidos no se eliminan: se cancelan o rechazan y quedan en el historial.</p>
      {sel && <Detalle id={sel} onClose={() => setSel(null)} />}
      {nuevo && <NuevoPedido onClose={() => setNuevo(false)} />}
    </div>
  )
}
