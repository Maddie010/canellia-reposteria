import { useState } from 'react'
import { Campo, Confirmar, Modal, Stat, Tabs, Vacio } from '../../components/Ui.jsx'
import Comprobante from '../../components/Comprobante.jsx'
import { getT, setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { precioPres } from '../../lib/carrito.js'
import { mejorPromo, usosPrevios } from '../../lib/promos.js'
import PromoCliente from '../../components/PromoCliente.jsx'
import { ahoraHM, bs, clase, fecha, hoy, saldo, totalPedido } from '../../lib/util.js'
import { esperadoEfectivo, ingresosDe, sumar } from '../../lib/finanzas.js'
import Tit from '../../components/Tit.jsx'

function NuevaVenta({ caja, onVenta }) {
  const { user } = useAuth()
  const { aviso } = useUi()
  const cfg = useT('config')
  const productos = useT('productos').filter(p => !p.eliminado && p.activo !== false && p.stock > 0)
  const clientes = useT('clientes').filter(c => !c.eliminado)
  const [q, setQ] = useState('')
  const [lin, setLin] = useState([])
  const [metodo, setMetodo] = useState(cfg.metodosPago[0])
  const [cli, setCli] = useState('')
  const pedidosAll = useT('pedidos')
  const ventasAll = useT('ventas')
  const promos = useT('promociones')
  const sub = lin.reduce((s, i) => s + i.precio * i.cant, 0)
  const cliObj = clientes.find(c => c.id === cli)
  const mp = cliObj ? mejorPromo(cliObj, promos, usosPrevios(pedidosAll, ventasAll), sub, hoy()) : null
  const descBs = mp ? mp.descuento : 0
  const total = sub - descBs
  const lista = productos.filter(p => p.nombre.toLowerCase().includes(q.toLowerCase())).slice(0, 12)
  const add = p => setLin(l => (l.some(x => x.pid === p.id) ? l.map(x => (x.pid === p.id ? { ...x, cant: Math.min(p.stock, x.cant + 1) } : x)) : [...l, { pid: p.id, nombre: p.nombre, precio: precioPres(p, 0), cant: 1 }]))
  function cobrar() {
    if (!caja || caja.estado !== 'Abierta') return aviso('Abre la caja del día antes de registrar ventas.', 'error')
    if (!lin.length) return aviso('Agrega productos a la venta.', 'error')
    const v = { id: 'V-' + (getT('ventas').length + 1001), fecha: hoy(), hora: ahoraHM(), items: lin, subtotal: sub, descuento: descBs, total, metodo, cliente: cliObj?.nombre || 'Mostrador', clienteId: cliObj?.id || '', promocion: mp ? mp.registro : null, estado: 'Completada', usuario: user.nombre }
    setT('ventas', l => [v, ...l])
    setT('productos', ps => ps.map(p => { const i = lin.find(x => x.pid === p.id); return i ? { ...p, stock: Math.max(0, p.stock - i.cant), ventas: p.ventas + i.cant } : p }))
    setLin([]); aviso(`Venta ${v.id} registrada`); onVenta(v)
  }
  return (
    <div className="pos">
      <div className="panel"><label className="crud-bus"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar producto…" aria-label="Buscar producto" /></label>
        <div className="pos-prods">{lista.map(p => <button key={p.id} onClick={() => add(p)}><b>{p.nombre}</b><small>{bs(precioPres(p, 0))} · stock {p.stock}</small></button>)}</div></div>
      <div className="panel">
        <Tit nivel={3}>Venta actual</Tit>
        {lin.length === 0 ? <p className="muted">Toca un producto para agregarlo.</p> : <ul className="lineas">{lin.map(i => (
          <li key={i.pid}><span>{i.nombre}</span>
            <span className="cantidad"><button onClick={() => setLin(l => l.map(x => (x.pid === i.pid ? { ...x, cant: Math.max(1, x.cant - 1) } : x)))} aria-label="Menos">−</button><span>{i.cant}</span><button onClick={() => setLin(l => l.map(x => (x.pid === i.pid ? { ...x, cant: x.cant + 1 } : x)))} aria-label="Más">+</button></span>
            <b>{bs(i.precio * i.cant)}</b><button className="icono" onClick={() => setLin(l => l.filter(x => x.pid !== i.pid))} aria-label="Quitar">×</button></li>))}</ul>}
        <Campo t="Cliente"><select value={cli} onChange={e => setCli(e.target.value)}><option value="">Mostrador</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Campo>
        {cliObj && <PromoCliente cliente={cliObj} aplicada={mp} />}
        <Campo t="Método de pago"><select value={metodo} onChange={e => setMetodo(e.target.value)}>{cfg.metodosPago.map(m => <option key={m}>{m}</option>)}</select></Campo>
        <p className="fila"><span>Subtotal</span><b>{bs(sub)}</b></p><p className="fila"><span>{mp ? `Promoción ${mp.promo.titulo} (−${mp.promo.descuentoPct}%)` : 'Descuento'}</span><b>-{bs(descBs)}</b></p><p className="fila total"><span>Total</span><strong>{bs(total)}</strong></p>
        <button className="btn ancho" onClick={cobrar}>Cobrar</button>
      </div>
    </div>
  )
}

function Cobro({ p, onClose }) {
  const { aviso } = useUi()
  const cfg = useT('config')
  const [m, setM] = useState(saldo(p))
  const [met, setMet] = useState(cfg.metodosPago[0])
  return (
    <Modal titulo={`Cobrar saldo · ${p.id}`} onClose={onClose} ancho={420} pie={<><button className="btn btn-sec" onClick={onClose}>Cancelar</button><button className="btn" onClick={() => {
      if (!m || m <= 0 || m > saldo(p)) return aviso(`Escribe un monto entre 1 y ${bs(saldo(p))}.`, 'error')
      setT('pedidos', l => l.map(x => (x.id === p.id ? { ...x, pagos: [...x.pagos, { id: 'g' + Date.now().toString(36), fecha: hoy(), monto: +m, metodo: met }] } : x)))
      aviso('Cobro registrado'); onClose()
    }}>Registrar cobro</button></>}>
      <p>{p.clienteNombre} · saldo {bs(saldo(p))}</p>
      <Campo t="Monto (Bs)"><input type="number" value={m} onChange={e => setM(+e.target.value)} /></Campo>
      <Campo t="Método"><select value={met} onChange={e => setMet(e.target.value)}>{cfg.metodosPago.map(x => <option key={x}>{x}</option>)}</select></Campo>
    </Modal>
  )
}

export default function Ventas() {
  const { aviso } = useUi()
  const ventas = useT('ventas'), pedidos = useT('pedidos'), cajas = useT('cajas')
  const [tab, setTab] = useState('venta')
  const [doc, setDoc] = useState(null)
  const [anular, setAnular] = useState(null)
  const [cobro, setCobro] = useState(null)
  const [desde, setDesde] = useState('')
  const [ini, setIni] = useState(200)
  const [contado, setContado] = useState('')
  const caja = cajas.find(c => c.fecha === hoy())
  const esperado = caja ? esperadoEfectivo(caja, ventas, pedidos, getT('compras')) : 0
  const pend = pedidos.filter(p => !['Cancelado', 'Rechazado'].includes(p.estado) && saldo(p) > 0)
  const hist = ventas.filter(v => !desde || v.fecha >= desde)
  const abrir = () => { if (ini < 0) return; setT('cajas', l => [{ id: 'cj' + (l.length + 1), fecha: hoy(), apertura: +ini, horaApertura: ahoraHM(), estado: 'Abierta', cierre: null, contado: null }, ...l]); aviso('Caja abierta') }
  const cerrar = () => {
    if (contado === '' || contado < 0) return aviso('Escribe el efectivo contado.', 'error')
    setT('cajas', l => l.map(c => (c.id === caja.id ? { ...c, estado: 'Cerrada', horaCierre: ahoraHM(), contado: +contado, esperado, diferencia: +contado - esperado } : c)))
    aviso('Caja cerrada'); setContado('')
  }
  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['venta', 'Nueva venta'], ['hist', 'Historial de ventas'], ['saldos', `Saldos pendientes (${pend.length})`], ['caja', 'Caja']]} />
      {tab === 'venta' && (caja?.estado === 'Abierta' ? <NuevaVenta caja={caja} onVenta={v => setDoc(v)} /> : <Vacio texto="La caja de hoy no está abierta. Ábrela en la pestaña Caja para registrar ventas." />)}
      {tab === 'hist' && (
        <div className="crud">
          <div className="crud-cab"><label className="fecha-f">Desde<input type="date" value={desde} onChange={e => setDesde(e.target.value)} /></label></div>
          <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Venta</th><th>Fecha</th><th>Cliente</th><th>Método</th><th>Total</th><th>Estado</th><th className="acc">Acciones</th></tr></thead>
            <tbody>{hist.map(v => <tr key={v.id}><td>{v.id}</td><td>{fecha(v.fecha)} {v.hora}</td><td>{v.cliente}</td><td>{v.metodo}</td><td>{bs(v.total)}</td><td><span className={clase(v.estado === 'Completada' ? 'Entregado' : 'Cancelado')}>{v.estado}</span></td>
              <td className="acc"><button className="btn btn-mini btn-sec" onClick={() => setDoc(v)}>Comprobante</button>{v.estado === 'Completada' && <button className="btn btn-mini btn-sec" onClick={() => setAnular(v)}>Anular</button>}</td></tr>)}</tbody></table></div>
          <p className="muted">Las ventas no se eliminan: se anulan y quedan registradas.</p>
        </div>
      )}
      {tab === 'saldos' && (pend.length === 0 ? <Vacio texto="No hay saldos pendientes." /> : (
        <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Pedido</th><th>Cliente</th><th>Entrega</th><th>Total</th><th>Saldo</th><th className="acc">Cobrar</th></tr></thead>
          <tbody>{pend.map(p => <tr key={p.id}><td>{p.id}</td><td>{p.clienteNombre}</td><td>{fecha(p.entrega.fecha)}</td><td>{bs(totalPedido(p))}</td><td><b>{bs(saldo(p))}</b></td><td className="acc"><button className="btn btn-mini" onClick={() => setCobro(p)}>Cobrar</button></td></tr>)}</tbody></table></div>
      ))}
      {tab === 'caja' && (
        <div className="dash">
          {!caja ? (
            <div className="panel angosto"><Tit nivel={3}>Apertura de caja</Tit><Campo t="Efectivo inicial (Bs)"><input type="number" min="0" value={ini} onChange={e => setIni(+e.target.value)} /></Campo><button className="btn" onClick={abrir}>Abrir caja</button></div>
          ) : (
            <>
              <div className="stats"><Stat t="Efectivo inicial" v={bs(caja.apertura)} /><Stat t="Ingresos de hoy" v={bs(sumar(ingresosDe(ventas, pedidos, hoy())))} tono="rosa" /><Stat t="Efectivo esperado en caja" v={bs(esperado)} tono="dorado" /><Stat t="Estado" v={caja.estado} sub={`Abierta a las ${caja.horaApertura}`} /></div>
              {caja.estado === 'Abierta' ? (
                <div className="panel angosto"><Tit nivel={3}>Arqueo y cierre</Tit><p className="muted">Cuenta el efectivo físico y compáralo con lo esperado.</p>
                  <Campo t="Efectivo contado (Bs)"><input type="number" min="0" value={contado} onChange={e => setContado(e.target.value === '' ? '' : +e.target.value)} /></Campo>
                  {contado !== '' && <p className={'fila ' + (contado - esperado === 0 ? '' : 'alerta')}><span>Diferencia</span><b>{bs(contado - esperado)}</b></p>}
                  <button className="btn" onClick={cerrar}>Cerrar caja</button></div>
              ) : <p className="aviso-caja">Caja cerrada. Contado {bs(caja.contado)}; diferencia {bs(caja.diferencia)}.</p>}
            </>
          )}
          <Tit nivel={3}>Historial de cajas</Tit>
          <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Fecha</th><th>Apertura</th><th>Esperado</th><th>Contado</th><th>Diferencia</th><th>Estado</th></tr></thead>
            <tbody>{cajas.map(c => <tr key={c.id}><td>{fecha(c.fecha)}</td><td>{bs(c.apertura)}</td><td>{c.esperado != null ? bs(c.esperado) : '—'}</td><td>{c.contado != null ? bs(c.contado) : '—'}</td><td>{c.diferencia != null ? bs(c.diferencia) : '—'}</td><td>{c.estado}</td></tr>)}</tbody></table></div>
        </div>
      )}
      {doc && <Modal titulo="Comprobante" onClose={() => setDoc(null)} ancho={820} pie={<button className="btn" onClick={() => window.print()}>Imprimir / Guardar PDF</button>}><Comprobante doc={doc} tipo="venta" /></Modal>}
      {anular && <Confirmar titulo="Anular venta" texto={`La venta ${anular.id} por ${bs(anular.total)} quedará anulada y el stock se devolverá.`} ok="Anular venta" onClose={() => setAnular(null)} onOk={() => {
        setT('ventas', l => l.map(v => (v.id === anular.id ? { ...v, estado: 'Anulada' } : v)))
        setT('productos', ps => ps.map(p => { const i = anular.items.find(x => x.pid === p.id); return i ? { ...p, stock: p.stock + i.cant } : p }))
        aviso('Venta anulada')
      }} />}
      {cobro && <Cobro p={cobro} onClose={() => setCobro(null)} />}
    </>
  )
}
