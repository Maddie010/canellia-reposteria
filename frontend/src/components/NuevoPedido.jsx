import { useState } from 'react'
import { Campo, Modal } from './Ui.jsx'
import { getT, setT, useT } from '../lib/db.js'
import { useUi } from '../lib/ctx.js'
import { HORAS } from '../lib/agenda.js'
import { ahoraHM, bs, hoy, mas } from '../lib/util.js'
import { mejorPromo, usosPrevios } from '../lib/promos.js'
import Tit from './Tit.jsx'

// Registro manual de pedidos / reservas desde el panel.
export default function NuevoPedido({ onClose, fechaInicial }) {
  const { aviso } = useUi()
  const clientes = useT('clientes').filter(c => !c.eliminado && c.activo !== false)
  const productos = useT('productos').filter(p => !p.eliminado && p.activo !== false)
  const [f, setF] = useState({ clienteId: '', tipo: 'Recojo', direccion: '', fecha: fechaInicial || mas(1), hora: HORAS[2], notas: '' })
  const [items, setItems] = useState([])
  const [prod, setProd] = useState('')
  const [cant, setCant] = useState(1)
  const [err, setErr] = useState('')
  const promos = useT('promociones')
  const pedidos = useT('pedidos')
  const ventas = useT('ventas')
  const sub = items.reduce((s, i) => s + i.precio * i.cant, 0)
  const mp = mejorPromo(clientes.find(c => c.id === f.clienteId), promos, usosPrevios(pedidos, ventas), sub, hoy())
  const total = sub - (mp ? mp.descuento : 0)
  const addItem = () => {
    const p = productos.find(x => x.id === prod)
    if (!p) return
    setItems(l => [...l, { pid: p.id, nombre: p.nombre, pres: p.pres[0].n, precio: p.pres[0].p, cant }])
    setProd(''); setCant(1)
  }
  function guardar() {
    const c = clientes.find(x => x.id === f.clienteId)
    if (!c) return setErr('Elige un cliente.')
    if (!items.length) return setErr('Agrega al menos un producto.')
    if (f.fecha < hoy()) return setErr('La fecha no puede estar en el pasado.')
    const id = 'CNL-' + (getT('pedidos').length + 1001)
    setT('pedidos', l => [{
      id, clienteId: c.id, clienteNombre: c.nombre, telefono: c.telefono, tipo: 'Catálogo', items, descuento: mp ? mp.descuento : 0, promocion: mp ? mp.registro : null, pagos: [], estado: 'Confirmado', repartidor: '',
      entrega: { tipo: f.tipo, direccion: f.tipo === 'Domicilio' ? f.direccion || c.direccion : '', fecha: f.fecha, hora: f.hora }, personalizado: null,
      creado: hoy() + 'T' + ahoraHM(), historial: [{ estado: 'Confirmado', fecha: hoy(), hora: ahoraHM() }], cancelacionSolicitada: false, notas: f.notas,
    }, ...l])
    aviso(`Pedido ${id} registrado`)
    onClose()
  }
  return (
    <Modal titulo="Registrar pedido" onClose={onClose} ancho={720} pie={<><button className="btn btn-sec" onClick={onClose}>Cancelar</button><button className="btn" onClick={guardar}>Registrar pedido</button></>}>
      <div className="form-cols">
        <Campo t="Cliente *"><select value={f.clienteId} onChange={e => setF({ ...f, clienteId: e.target.value })}><option value="">Selecciona…</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Campo>
        <Campo t="Entrega"><select value={f.tipo} onChange={e => setF({ ...f, tipo: e.target.value })}><option>Recojo</option><option>Domicilio</option></select></Campo>
        <Campo t="Fecha *"><input type="date" min={hoy()} value={f.fecha} onChange={e => setF({ ...f, fecha: e.target.value })} /></Campo>
        <Campo t="Hora"><select value={f.hora} onChange={e => setF({ ...f, hora: e.target.value })}>{HORAS.map(h => <option key={h}>{h}</option>)}</select></Campo>
        {f.tipo === 'Domicilio' && <div className="ancho-total"><Campo t="Dirección"><input value={f.direccion} onChange={e => setF({ ...f, direccion: e.target.value })} /></Campo></div>}
        <div className="ancho-total"><Campo t="Notas"><input value={f.notas} onChange={e => setF({ ...f, notas: e.target.value })} /></Campo></div>
      </div>
      <Tit nivel={4}>Productos</Tit>
      <div className="linea-add">
        <select value={prod} onChange={e => setProd(e.target.value)} aria-label="Producto"><option value="">Producto…</option>{productos.map(p => <option key={p.id} value={p.id}>{p.nombre} · {bs(p.pres[0].p)}</option>)}</select>
        <input type="number" min="1" value={cant} onChange={e => setCant(Math.max(1, +e.target.value))} aria-label="Cantidad" />
        <button className="btn btn-sec" onClick={addItem}>Agregar</button>
      </div>
      <ul className="lineas">{items.map((i, k) => <li key={k}><span>{i.cant} × {i.nombre}</span><b>{bs(i.precio * i.cant)}</b><button className="icono" onClick={() => setItems(l => l.filter((_, x) => x !== k))} aria-label="Quitar">×</button></li>)}</ul>
      {mp && <p className="fila"><span>Promoción {mp.promo.titulo} (−{mp.promo.descuentoPct}%)</span><b>-{bs(mp.descuento)}</b></p>}
      <p className="fila"><span>Total</span><strong>{bs(total)}</strong></p>
      {err && <p className="error" role="alert">{err}</p>}
    </Modal>
  )
}
