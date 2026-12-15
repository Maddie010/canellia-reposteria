import { useState } from 'react'
import { Campo, Modal, Stat, Tabs, Vacio } from '../../components/Ui.jsx'
import CrudTable from '../../components/CrudTable.jsx'
import { auditar, getT, setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { ahoraHM, bs, clase, fecha, hoy, uid } from '../../lib/util.js'

const ESTADOS = ['Solicitada', 'En revisión', 'Aprobada', 'Resuelta', 'Rechazada']
const vacia = () => ({ id: uid('dv'), origen: 'Pedido', origenId: '', pedidoId: '', clienteNombre: '', tipo: 'Devolución', motivo: '', evidencia: '', pagado: 0, monto: 0, resolucion: 'Reembolso', reposicion: { productoId: '', cantidad: 1 }, estado: 'Solicitada', respuesta: '', fecha: hoy(), aplicada: false, historial: [{ estado: 'Solicitada', fecha: hoy(), hora: ahoraHM() }] })

// Devoluciones y reclamos: cada caso se asocia a una venta o pedido y su resolución tiene efecto real.
export default function Devoluciones() {
  const { user } = useAuth()
  const { aviso } = useUi()
  const [tab, setTab] = useState('dev')
  const devs = useT('devoluciones').filter(d => !d.eliminado)
  const pedidos = useT('pedidos'), ventas = useT('ventas'), productos = useT('productos')
  const [f, setF] = useState('')
  const [form, setForm] = useState(null)
  const [ver, setVer] = useState(null)
  const [nota, setNota] = useState('')
  const vis = devs.filter(d => !f || d.estado === f)
  const origen = (o, id) => (o === 'Venta' ? ventas.find(v => v.id === id) : pedidos.find(p => p.id === id))
  const buscar = () => {
    const x = origen(form.origen, form.origenId.trim())
    if (!x) return aviso(`No existe ${form.origen === 'Venta' ? 'la venta' : 'el pedido'} ${form.origenId}.`, 'error')
    const pagado = form.origen === 'Venta' ? x.total : (x.pagos || []).reduce((s, g) => s + g.monto, 0)
    setForm({ ...form, pedidoId: x.id, clienteNombre: form.origen === 'Venta' ? x.cliente : x.clienteNombre, pagado, monto: Math.min(form.monto || pagado, pagado) })
  }
  function crear() {
    if (!form.pedidoId) return aviso('Busca primero la venta o el pedido.', 'error')
    if (!form.motivo.trim()) return aviso('Escribe el motivo.', 'error')
    if (form.monto > form.pagado) return aviso('El monto no puede superar lo pagado.', 'error')
    setT('devoluciones', l => [form, ...l]); auditar(user?.email, 'Devoluciones', 'Registró caso', form.id, null, { origen: form.origen, id: form.pedidoId, monto: form.monto }); setForm(null); aviso('Caso registrado')
  }
  function mover(d, estado, extra = {}) {
    if (estado === 'Resuelta') return resolver(d)
    const nuevo = { ...d, ...extra, estado, historial: [...(d.historial || []), { estado, fecha: hoy(), hora: ahoraHM(), usuario: user?.email, nota }] }
    setT('devoluciones', l => l.map(x => (x.id === d.id ? nuevo : x))); auditar(user?.email, 'Devoluciones', `Pasó a ${estado}`, d.id, { estado: d.estado }, { estado }); setNota(''); setVer(nuevo)
  }
  function resolver(d) {
    if (d.aplicada) return
    const efectos = []
    if (d.resolucion === 'Reembolso' && d.monto > 0) {
      if (d.origen === 'Venta') {
        const v = ventas.find(x => x.id === d.pedidoId)
        if (v && d.monto >= v.total && v.estado === 'Completada') {
          setT('ventas', l => l.map(x => (x.id === v.id ? { ...x, estado: 'Anulada' } : x)))
          setT('productos', ps => ps.map(p => { const i = v.items.find(g => g.pid === p.id); return i ? { ...p, stock: p.stock + i.cant } : p }))
          efectos.push(`Venta ${v.id} anulada y stock devuelto`)
        } else setT('ventas', l => l.map(x => (x.id === d.pedidoId ? { ...x, reembolsado: (x.reembolsado || 0) + d.monto } : x)))
      } else {
        setT('pedidos', l => l.map(p => (p.id === d.pedidoId ? { ...p, pagos: [...p.pagos, { id: 'g' + Date.now().toString(36), fecha: hoy(), monto: -d.monto, metodo: 'Efectivo', reembolso: true }] } : p)))
      }
      efectos.push(`Reembolso de ${bs(d.monto)} registrado como egreso de caja`)
      setT('movimientos', l => l)
      const caja = getT('cajas').find(c => c.fecha === hoy() && c.estado === 'Abierta')
      if (caja) setT('cajas', l => l.map(c => (c.id === caja.id ? { ...c, movs: [...(c.movs || []), { id: uid('mc'), tipo: 'Egreso', concepto: `Reembolso ${d.id}`, monto: d.monto, hora: ahoraHM(), usuario: user?.email }] } : c)))
    }
    if (d.resolucion === 'Reposición' && d.reposicion?.productoId) {
      const p = getT('productos').find(x => x.id === d.reposicion.productoId)
      if (!p || p.stock < d.reposicion.cantidad) return aviso('No hay stock suficiente del producto de reposición.', 'error')
      setT('productos', ps => ps.map(x => (x.id === p.id ? { ...x, stock: x.stock - d.reposicion.cantidad } : x)))
      efectos.push(`Reposición: −${d.reposicion.cantidad} ${p.nombre} del stock`)
    }
    const nuevo = { ...d, estado: 'Resuelta', aplicada: true, efecto: efectos.join(' · ') || 'Sin efecto económico', historial: [...(d.historial || []), { estado: 'Resuelta', fecha: hoy(), hora: ahoraHM(), usuario: user?.email, nota: efectos.join(' · ') }] }
    setT('devoluciones', l => l.map(x => (x.id === d.id ? nuevo : x)))
    auditar(user?.email, 'Devoluciones', 'Resolvió caso', d.id, { estado: d.estado }, { estado: 'Resuelta', efecto: nuevo.efecto }); aviso('Caso resuelto. ' + nuevo.efecto); setVer(nuevo)
  }
  const set = (k, v) => setForm(x => ({ ...x, [k]: v }))
  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['dev', `Devoluciones (${devs.filter(d => !['Resuelta', 'Rechazada'].includes(d.estado)).length} abiertas)`], ['rec', 'Reclamos']]} />
      {tab === 'dev' && <>
        <div className="stats"><Stat t="Casos abiertos" v={devs.filter(d => !['Resuelta', 'Rechazada'].includes(d.estado)).length} tono="dorado" /><Stat t="Reembolsado" v={bs(devs.filter(d => d.aplicada && d.resolucion === 'Reembolso').reduce((s, d) => s + d.monto, 0))} tono="rosa" /></div>
        <div className="crud-cab"><select value={f} onChange={e => setF(e.target.value)} aria-label="Estado"><option value="">Todos los estados</option>{ESTADOS.map(x => <option key={x}>{x}</option>)}</select><button className="btn" onClick={() => setForm(vacia())}>Nuevo caso</button></div>
        {vis.length === 0 ? <Vacio texto="No hay casos de devolución con ese filtro." /> : (
          <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Fecha</th><th>Origen</th><th>Cliente</th><th>Motivo</th><th>Monto</th><th>Resolución</th><th>Estado</th><th></th></tr></thead>
            <tbody>{vis.slice(0, 50).map(d => <tr key={d.id}><td>{fecha(d.fecha)}</td><td>{d.origen || 'Pedido'} {d.pedidoId}</td><td>{d.clienteNombre}</td><td>{d.motivo}</td><td>{bs(d.monto)}</td><td>{d.resolucion || 'Reembolso'}</td><td><span className={clase(d.estado)}>{d.estado}</span></td><td><button className="btn btn-mini btn-sec" onClick={() => { setNota(''); setVer(d) }}>Gestionar</button></td></tr>)}</tbody></table></div>
        )}
      </>}
      {tab === 'rec' && (
        <CrudTable tabla="reclamos" titulo="Reclamos" singular="reclamo" nuevo={() => ({ id: uid('rc'), clienteNombre: '', pedidoId: '', tipo: 'Reclamo', asunto: '', mensaje: '', estado: 'Abierto', respuesta: '', resolucion: '', fecha: hoy() })}
          filtros={[{ k: 'estado', t: 'Estado', opts: ['Abierto', 'En proceso', 'Resuelto'] }, { k: 'tipo', t: 'Tipo', opts: ['Reclamo', 'Consulta', 'Sugerencia'] }]}
          columnas={[{ k: 'fecha', t: 'Fecha', render: r => fecha(r.fecha) }, { k: 'clienteNombre', t: 'Cliente' }, { k: 'pedidoId', t: 'Pedido / venta' }, { k: 'tipo', t: 'Tipo' }, { k: 'asunto', t: 'Asunto' }, { k: 'estado', t: 'Estado' }]}
          campos={[{ k: 'clienteNombre', t: 'Cliente', req: true }, { k: 'pedidoId', t: 'N.º de pedido o venta' }, { k: 'tipo', t: 'Tipo', tipo: 'select', opts: ['Reclamo', 'Consulta', 'Sugerencia'], req: true }, { k: 'estado', t: 'Estado', tipo: 'select', opts: ['Abierto', 'En proceso', 'Resuelto'], req: true },
            { k: 'asunto', t: 'Asunto', req: true, ancho: true }, { k: 'mensaje', t: 'Mensaje', tipo: 'textarea', req: true, ancho: true }, { k: 'resolucion', t: 'Resolución', tipo: 'select', opts: ['', 'Reembolso', 'Reposición', 'Disculpa / cortesía', 'Sin cambios'] }, { k: 'respuesta', t: 'Respuesta al cliente', tipo: 'textarea', ancho: true }]} />
      )}
      {form && (
        <Modal titulo="Nuevo caso de devolución" ancho={720} onClose={() => setForm(null)} pie={<><button className="btn btn-sec" onClick={() => setForm(null)}>Cancelar</button><button className="btn" onClick={crear}>Registrar caso</button></>}>
          <div className="form-grid">
            <Campo t="Origen"><select value={form.origen} onChange={e => setForm({ ...form, origen: e.target.value, pedidoId: '', origenId: '' })}><option>Pedido</option><option>Venta</option></select></Campo>
            <Campo t={form.origen === 'Venta' ? 'N.º de venta (V-1001)' : 'N.º de pedido (CNL-1001)'}><div className="fila"><input value={form.origenId} onChange={e => set('origenId', e.target.value)} /><button type="button" className="btn btn-mini" onClick={buscar}>Buscar</button></div></Campo>
          </div>
          {form.pedidoId && <p className="aviso-caja">{form.origen} {form.pedidoId} · {form.clienteNombre} · pagado {bs(form.pagado)}</p>}
          <div className="form-grid">
            <Campo t="Resolución solicitada"><select value={form.resolucion} onChange={e => set('resolucion', e.target.value)}><option>Reembolso</option><option>Reposición</option></select></Campo>
            {form.resolucion === 'Reembolso' ? <Campo t="Monto a devolver (Bs)"><input type="number" min="0" value={form.monto} onChange={e => set('monto', e.target.value === '' ? '' : +e.target.value)} /></Campo>
              : <Campo t="Producto de reposición"><select value={form.reposicion.productoId} onChange={e => set('reposicion', { ...form.reposicion, productoId: e.target.value })}><option value="">Selecciona…</option>{productos.filter(p => !p.eliminado).map(p => <option key={p.id} value={p.id}>{p.nombre} (stock {p.stock})</option>)}</select></Campo>}
          </div>
          <Campo t="Motivo"><textarea rows="2" value={form.motivo} onChange={e => set('motivo', e.target.value)} /></Campo>
          <Campo t="Evidencia (enlace a foto o descripción)"><input value={form.evidencia} onChange={e => set('evidencia', e.target.value)} placeholder="https://… o 'foto enviada por WhatsApp'" /></Campo>
        </Modal>
      )}
      {ver && (
        <Modal titulo={`Caso ${ver.id} · ${ver.origen || 'Pedido'} ${ver.pedidoId}`} ancho={700} onClose={() => setVer(null)}>
          <p className="fila"><span>Cliente</span><b>{ver.clienteNombre}</b></p>
          <p className="fila"><span>Resolución / monto</span><b>{ver.resolucion || 'Reembolso'} · {bs(ver.monto)}</b></p>
          <p><b>Motivo:</b> {ver.motivo || '—'}</p>
          {ver.evidencia && <p><b>Evidencia:</b> {/^https?:/.test(ver.evidencia) ? <a href={ver.evidencia} target="_blank" rel="noreferrer">ver</a> : ver.evidencia}</p>}
          {ver.efecto && <p className="aviso-caja">Efecto aplicado: {ver.efecto}</p>}
          <p className="fila"><span>Estado</span><span className={clase(ver.estado)}>{ver.estado}</span></p>
          {!['Resuelta', 'Rechazada'].includes(ver.estado) && <>
            <Campo t="Nota para el historial"><input value={nota} onChange={e => setNota(e.target.value)} /></Campo>
            <div className="acciones">
              {ver.estado === 'Solicitada' && <button className="btn btn-mini" onClick={() => mover(ver, 'En revisión')}>Poner en revisión</button>}
              {['Solicitada', 'En revisión'].includes(ver.estado) && <button className="btn btn-mini" onClick={() => mover(ver, 'Aprobada')}>Aprobar</button>}
              {ver.estado === 'Aprobada' && <button className="btn btn-mini" onClick={() => mover(ver, 'Resuelta')}>Resolver y aplicar efecto</button>}
              <button className="btn btn-mini btn-sec" onClick={() => mover(ver, 'Rechazada')}>Rechazar</button>
            </div></>}
          <h4>Historial</h4>
          {(ver.historial || []).map((h, i) => <p key={i} className="fila"><span>{fecha(h.fecha)} {h.hora}{h.usuario ? ` · ${h.usuario}` : ''}{h.nota ? ` · ${h.nota}` : ''}</span><b>{h.estado}</b></p>)}
        </Modal>
      )}
    </>
  )
}
