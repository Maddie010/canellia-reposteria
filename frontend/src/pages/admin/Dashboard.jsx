import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Stat } from '../../components/Ui.jsx'
import { useT } from '../../lib/db.js'
import { useUi } from '../../lib/ctx.js'
import { descargarCSV, bs, clase, fecha, hoy, mas, totalPedido } from '../../lib/util.js'
import { ingresosDe, ingresosTodos, sumar } from '../../lib/finanzas.js'
import Tit from '../../components/Tit.jsx'
import { descripcionPromo } from '../../lib/promos.js'

const COL = ['#d9d1b4', '#8fa07f', '#d3bf86', '#aab79a', '#c9cfb5']
export default function Dashboard() {
  const { aviso } = useUi()
  const ventas = useT('ventas'), pedidos = useT('pedidos'), clientes = useT('clientes').filter(c => !c.eliminado)
  const productos = useT('productos'), insumos = useT('insumos').filter(i => !i.eliminado), logs = useT('logs'), promos = useT('promociones')
  const mes = hoy().slice(0, 7)
  const hoyTot = sumar(ingresosDe(ventas, pedidos, hoy()))
  const mesTot = sumar(ingresosTodos(ventas, pedidos).filter(i => i.fecha.startsWith(mes)))
  const n = e => pedidos.filter(p => p.estado === e).length
  const serie = Array.from({ length: 14 }, (_, i) => { const f = mas(i - 13); return { dia: f.slice(5), ventas: sumar(ingresosDe(ventas, pedidos, f)) } })
  const top = [...productos].filter(p => !p.eliminado).sort((a, b) => b.ventas - a.ventas).slice(0, 6).map(p => ({ nombre: p.nombre.length > 18 ? p.nombre.slice(0, 17) + '…' : p.nombre, ventas: p.ventas }))
  const alertas = insumos.filter(i => i.stock <= i.stockMin || i.vencimiento <= mas(14))
  const metodos = ['Efectivo', 'QR', 'Transferencia'].map(m => ({ name: m, value: sumar(ingresosTodos(ventas, pedidos).filter(i => i.metodo === m && i.fecha.startsWith(mes))) }))
  const proximos = pedidos.filter(p => p.entrega.fecha >= hoy() && ['Confirmado', 'En preparación', 'Por entregar', 'Pendiente'].includes(p.estado)).sort((a, b) => a.entrega.fecha.localeCompare(b.entrega.fecha)).slice(0, 6)
  const oferta = promos.find(p => p.activo !== false && !p.eliminado)
  return (
    <div className="dash">
      <div className="dash-acc">
        <button className="btn btn-sec btn-mini" onClick={() => { descargarCSV('ventas-canellia.csv', ventas.map(v => ({ id: v.id, fecha: v.fecha, hora: v.hora, total: v.total, metodo: v.metodo, estado: v.estado }))); aviso('Ventas exportadas a CSV') }}>Exportar ventas (CSV)</button>
      </div>
      <div className="stats">
        <Stat t="Ventas del día" v={bs(hoyTot)} tono="rosa" /><Stat t="Ingresos del mes" v={bs(mesTot)} tono="dorado" /><Stat t="Clientes registrados" v={clientes.length} />
        <Stat t="Pedidos pendientes" v={n('Pendiente')} /><Stat t="Confirmados" v={n('Confirmado')} /><Stat t="En preparación" v={n('En preparación')} /><Stat t="Por entregar" v={n('Por entregar')} />
      </div>
      <div className="dash-grid">
        <section className="panel g2"><Tit nivel={3}>Ventas de los últimos 14 días</Tit>
          <ResponsiveContainer width="100%" height={240}><AreaChart data={serie}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.14)" /><XAxis dataKey="dia" fontSize={11} /><YAxis fontSize={11} /><Tooltip formatter={v => bs(v)} /><Area dataKey="ventas" stroke="#d9d1b4" fill="#d9d1b4" name="Ventas" /></AreaChart></ResponsiveContainer></section>
        <section className="panel"><Tit nivel={3}>Ingresos por método (mes)</Tit>
          <ResponsiveContainer width="100%" height={240}><PieChart><Pie data={metodos} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} label={e => e.name}>{metodos.map((m, i) => <Cell key={m.name} fill={COL[i]} />)}</Pie><Tooltip formatter={v => bs(v)} /></PieChart></ResponsiveContainer></section>
        <section className="panel g2"><Tit nivel={3}>Productos más vendidos</Tit>
          <ResponsiveContainer width="100%" height={240}><BarChart data={top}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.14)" /><XAxis dataKey="nombre" fontSize={10} interval={0} /><YAxis fontSize={11} /><Tooltip /><Bar dataKey="ventas" fill="#d3bf86" radius={[6, 6, 0, 0]} name="Unidades" /></BarChart></ResponsiveContainer></section>
        {oferta && <section className="panel oferta"><small>Promoción vigente</small><h3>{oferta.titulo}</h3><p>{descripcionPromo(oferta)}</p><Link className="btn btn-mini" to="/admin/promociones">Gestionar promociones</Link></section>}
        <section className="panel g2"><Tit nivel={3}>Próximas entregas</Tit>
          <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Pedido</th><th>Cliente</th><th>Entrega</th><th>Estado</th><th>Total</th></tr></thead><tbody>
            {proximos.map(p => <tr key={p.id}><td>{p.id}</td><td>{p.clienteNombre}</td><td>{fecha(p.entrega.fecha)} {p.entrega.hora}</td><td><span className={clase(p.estado)}>{p.estado}</span></td><td>{bs(totalPedido(p))}</td></tr>)}
          </tbody></table></div></section>
        <section className="panel"><Tit nivel={3}>Alertas de inventario</Tit>
          {alertas.length === 0 ? <p className="muted">Todo en orden.</p> : <ul className="alertas">{alertas.map(i => <li key={i.id}><b>{i.nombre}</b><span>{i.stock <= i.stockMin ? `Stock bajo: ${i.stock} ${i.unidad} (mín. ${i.stockMin})` : `Vence ${fecha(i.vencimiento)}`}</span></li>)}</ul>}
          <Link to="/admin/inventario">Ir a inventario</Link></section>
        <section className="panel g3"><Tit nivel={3}>Actividad reciente</Tit>
          <ul className="actividad">{logs.slice(0, 6).map(l => <li key={l.id}><b>{l.usuario}</b> · {l.evento}<small>{new Date(l.fecha).toLocaleString('es-BO')}</small></li>)}</ul></section>
      </div>
    </div>
  )
}
