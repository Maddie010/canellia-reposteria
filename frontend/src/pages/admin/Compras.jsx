import { useState } from 'react'
import { Campo, Confirmar, Modal, Stat, Vacio } from '../../components/Ui.jsx'
import { auditar, getT, setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { bs, clase, fecha, hoy, uid } from '../../lib/util.js'

const FORMAS = ['Efectivo', 'Transferencia', 'QR', 'Crédito']
const vacia = () => ({ id: uid('cp'), proveedorId: '', insumoId: '', cantidad: 1, costo: 0, total: 0, formaPago: 'Efectivo', estadoPago: 'Pendiente', recepcion: 'Pedida', comprobante: '', fecha: hoy(), notas: '' })
const redondo = n => Math.round(n * 100) / 100

// Compras y abastecimiento: el inventario SOLO aumenta cuando la compra se marca como recibida.
export default function Compras() {
  const { user } = useAuth()
  const { aviso } = useUi()
  const compras = useT('compras').filter(c => !c.eliminado)
  const provs = useT('proveedores').filter(p => !p.eliminado)
  const insumos = useT('insumos')
  const [f, setF] = useState({ rec: '', pago: '', q: '' })
  const [form, setForm] = useState(null)
  const [err, setErr] = useState({})
  const [conf, setConf] = useState(null)
  const rec = c => c.recepcion || 'Recibida' // compras antiguas ya sumadas al inventario
  const pn = id => provs.find(p => p.id === id)?.nombre || '—'
  const inn = id => insumos.find(i => i.id === id)?.nombre || '—'
  const un = id => insumos.find(i => i.id === id)?.unidad || ''
  const vis = compras.filter(c => (!f.rec || rec(c) === f.rec) && (!f.pago || c.estadoPago === f.pago) && (!f.q || `${pn(c.proveedorId)} ${inn(c.insumoId)} ${c.comprobante}`.toLowerCase().includes(f.q.toLowerCase())))
  const porRecibir = compras.filter(c => rec(c) === 'Pedida')
  const porPagar = compras.filter(c => c.estadoPago !== 'Pagado' && rec(c) !== 'Cancelada')

  function guardar() {
    const e = {}
    if (!form.proveedorId) e.proveedorId = 'Elige un proveedor.'
    if (!form.insumoId) e.insumoId = 'Elige el insumo.'
    if (!(form.cantidad > 0)) e.cantidad = 'La cantidad debe ser mayor que cero.'
    if (!(form.costo >= 0) || form.costo === '') e.costo = 'Escribe el precio unitario.'
    setErr(e); if (Object.keys(e).length) return
    const reg = { ...form, total: redondo(form.cantidad * form.costo), fechaPago: form.estadoPago === 'Pagado' ? form.fechaPago || form.fecha : '' }
    const existe = getT('compras').some(c => c.id === reg.id)
    setT('compras', l => (existe ? l.map(c => (c.id === reg.id ? reg : c)) : [reg, ...l]))
    auditar(user?.email, 'Compras', existe ? 'Editó compra' : 'Registró compra', reg.id, existe ? getT('compras').find(c => c.id === reg.id) : null, reg)
    aviso(existe ? 'Compra actualizada' : 'Compra registrada. El inventario aumentará al confirmar la recepción.'); setForm(null)
  }
  function recibir(c) {
    if (rec(c) !== 'Pedida') return
    setT('insumos', l => l.map(i => (i.id === c.insumoId ? { ...i, stock: Math.round((i.stock + c.cantidad) * 1000) / 1000, precioCompra: c.costo } : i)))
    setT('movimientos', l => [{ id: uid('m'), insumoId: c.insumoId, tipo: 'Entrada', cantidad: c.cantidad, fecha: hoy(), motivo: `Compra ${c.comprobante || c.id}` }, ...l])
    setT('compras', l => l.map(x => (x.id === c.id ? { ...x, recepcion: 'Recibida', fechaRecepcion: hoy() } : x)))
    auditar(user?.email, 'Compras', 'Confirmó recepción', c.id, { recepcion: 'Pedida' }, { recepcion: 'Recibida', stock: `+${c.cantidad} ${inn(c.insumoId)}` })
    aviso(`Recepción confirmada: +${c.cantidad} ${un(c.insumoId)} de ${inn(c.insumoId)} en el inventario.`)
  }
  function pagar(c) {
    setT('compras', l => l.map(x => (x.id === c.id ? { ...x, estadoPago: 'Pagado', fechaPago: hoy(), formaPago: x.formaPago || 'Efectivo' } : x)))
    auditar(user?.email, 'Compras', 'Marcó compra como pagada', c.id, { estadoPago: c.estadoPago }, { estadoPago: 'Pagado' })
    aviso('Pago registrado.')
  }
  function cancelar(c) {
    setT('compras', l => l.map(x => (x.id === c.id ? { ...x, recepcion: 'Cancelada' } : x)))
    auditar(user?.email, 'Compras', 'Canceló compra', c.id, { recepcion: rec(c) }, { recepcion: 'Cancelada' }); setConf(null); aviso('Compra cancelada.')
  }
  const set = (k, v) => setForm(x => ({ ...x, [k]: v }))
  return (
    <>
      <div className="stats">
        <Stat t="Compras por recibir" v={porRecibir.length} sub="No suman al inventario todavía" tono="dorado" />
        <Stat t="Pagos pendientes" v={bs(porPagar.reduce((s, c) => s + c.total, 0))} sub={`${porPagar.length} compras`} tono="rosa" />
        <Stat t="Compras del mes" v={bs(compras.filter(c => rec(c) !== 'Cancelada' && c.fecha.startsWith(hoy().slice(0, 7))).reduce((s, c) => s + c.total, 0))} />
      </div>
      <div className="crud-cab">
        <input value={f.q} onChange={e => setF({ ...f, q: e.target.value })} placeholder="Buscar proveedor, insumo o comprobante…" aria-label="Buscar" />
        <select value={f.rec} onChange={e => setF({ ...f, rec: e.target.value })} aria-label="Recepción"><option value="">Toda recepción</option>{['Pedida', 'Recibida', 'Cancelada'].map(x => <option key={x}>{x}</option>)}</select>
        <select value={f.pago} onChange={e => setF({ ...f, pago: e.target.value })} aria-label="Pago"><option value="">Todo pago</option>{['Pendiente', 'Pagado'].map(x => <option key={x}>{x}</option>)}</select>
        <button className="btn" onClick={() => { setErr({}); setForm(vacia()) }}>Nueva compra</button>
      </div>
      {vis.length === 0 ? <Vacio texto="Aún no hay compras con esos filtros. Registra una compra a un proveedor." /> : (
        <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Fecha</th><th>Proveedor</th><th>Insumo</th><th>Cantidad</th><th>P. unitario</th><th>Total</th><th>Pago</th><th>Recepción</th><th>Acciones</th></tr></thead>
          <tbody>{vis.slice(0, 60).map(c => (
            <tr key={c.id}><td>{fecha(c.fecha)}</td><td>{pn(c.proveedorId)}</td><td>{inn(c.insumoId)}</td><td>{c.cantidad} {un(c.insumoId)}</td><td>{bs(c.costo)}</td><td>{bs(c.total)}</td>
              <td><span className={clase(c.estadoPago)}>{c.estadoPago}</span>{c.formaPago ? <small> · {c.formaPago}</small> : null}</td><td><span className={clase(rec(c))}>{rec(c)}</span></td>
              <td className="acciones">
                {rec(c) === 'Pedida' && <button className="btn btn-mini" onClick={() => recibir(c)}>Confirmar recepción</button>}
                {c.estadoPago !== 'Pagado' && rec(c) !== 'Cancelada' && <button className="btn btn-mini btn-sec" onClick={() => pagar(c)}>Marcar pagada</button>}
                {rec(c) === 'Pedida' && <><button className="btn btn-mini btn-sec" onClick={() => { setErr({}); setForm(c) }}>Editar</button><button className="btn btn-mini btn-sec" onClick={() => setConf(c)}>Cancelar</button></>}
              </td></tr>))}</tbody></table></div>
      )}
      {vis.length > 60 && <p className="muted">Mostrando 60 de {vis.length}. Usa los filtros para acotar.</p>}
      {form && (
        <Modal titulo={getT('compras').some(c => c.id === form.id) ? 'Editar compra' : 'Nueva compra'} onClose={() => setForm(null)} pie={<><button className="btn btn-sec" onClick={() => setForm(null)}>Cancelar</button><button className="btn" onClick={guardar}>Guardar compra</button></>}>
          <div className="form-grid">
            <Campo t="Proveedor" error={err.proveedorId}><select value={form.proveedorId} onChange={e => set('proveedorId', e.target.value)}><option value="">Selecciona…</option>{provs.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></Campo>
            <Campo t="Insumo / ingrediente" error={err.insumoId}><select value={form.insumoId} onChange={e => { const i = insumos.find(x => x.id === e.target.value); setForm(x => ({ ...x, insumoId: e.target.value, costo: i?.precioCompra ?? x.costo })) }}><option value="">Selecciona…</option>{insumos.map(i => <option key={i.id} value={i.id}>{i.nombre} ({i.unidad})</option>)}</select></Campo>
            <Campo t={`Cantidad ${un(form.insumoId) ? '(' + un(form.insumoId) + ')' : ''}`} error={err.cantidad}><input type="number" min="0" step="any" value={form.cantidad} onChange={e => set('cantidad', e.target.value === '' ? '' : +e.target.value)} /></Campo>
            <Campo t="Precio unitario (Bs)" error={err.costo}><input type="number" min="0" step="any" value={form.costo} onChange={e => set('costo', e.target.value === '' ? '' : +e.target.value)} /></Campo>
            <Campo t="Forma de pago"><select value={form.formaPago} onChange={e => set('formaPago', e.target.value)}>{FORMAS.map(x => <option key={x}>{x}</option>)}</select></Campo>
            <Campo t="Estado de pago"><select value={form.estadoPago} onChange={e => set('estadoPago', e.target.value)}><option>Pendiente</option><option>Pagado</option></select></Campo>
            <Campo t="Fecha de la compra"><input type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)} /></Campo>
            <Campo t="N.º de comprobante"><input value={form.comprobante} onChange={e => set('comprobante', e.target.value)} /></Campo>
          </div>
          <p className="fila total"><span>Total de la compra</span><strong>{bs((form.cantidad || 0) * (form.costo || 0))}</strong></p>
          <p className="muted">El inventario no cambia hasta que confirmes la recepción de la compra.</p>
        </Modal>
      )}
      {conf && <Confirmar titulo="Cancelar compra" texto={`La compra a ${pn(conf.proveedorId)} por ${bs(conf.total)} se cancelará y no sumará al inventario.`} ok="Cancelar compra" onClose={() => setConf(null)} onOk={() => cancelar(conf)} />}
    </>
  )
}
