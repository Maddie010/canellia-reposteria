import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import CrudTable from '../../components/CrudTable.jsx'
import { Campo, Modal, Tabs } from '../../components/Ui.jsx'
import { setT, useT } from '../../lib/db.js'
import { useUi } from '../../lib/ctx.js'
import { bs, fecha, hoy, mas, uid } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

const CATS = ['Secos', 'Lácteos', 'Frescos', 'Chocolates', 'Aromas', 'Dulces', 'Empaques', 'Otros']
const UNIDADES = ['kg', 'g', 'l', 'ml', 'unid']
function Movimiento({ insumo, tipo = 'Entrada', onClose }) {
  const { aviso } = useUi()
  const insumos = useT('insumos').filter(i => !i.eliminado)
  const [f, setF] = useState({ insumoId: insumo?.id || '', tipo, cantidad: 1, motivo: tipo === 'Entrada' ? 'Compra' : '' })
  const ins = insumos.find(i => i.id === f.insumoId)
  function guardar() {
    if (!ins) return aviso('Elige un insumo.', 'error')
    if (!(f.cantidad > 0)) return aviso('La cantidad debe ser mayor a cero.', 'error')
    if (f.tipo !== 'Entrada' && f.cantidad > ins.stock) return aviso(`Solo hay ${ins.stock} ${ins.unidad} en stock.`, 'error')
    setT('insumos', l => l.map(i => (i.id === ins.id ? { ...i, stock: Math.round((i.stock + (f.tipo === 'Entrada' ? f.cantidad : -f.cantidad)) * 1000) / 1000 } : i)))
    setT('movimientos', l => [{ id: uid('m'), ...f, fecha: hoy() }, ...l])
    aviso('Movimiento registrado'); onClose()
  }
  return (
    <Modal titulo="Registrar movimiento" onClose={onClose} ancho={460} pie={<><button className="btn btn-sec" onClick={onClose}>Cancelar</button><button className="btn" onClick={guardar}>Registrar</button></>}>
      <Campo t="Insumo"><select value={f.insumoId} onChange={e => setF({ ...f, insumoId: e.target.value })}><option value="">Selecciona…</option>{insumos.map(i => <option key={i.id} value={i.id}>{i.nombre} ({i.stock} {i.unidad})</option>)}</select></Campo>
      <Campo t="Tipo"><select value={f.tipo} onChange={e => setF({ ...f, tipo: e.target.value })}><option>Entrada</option><option>Salida</option><option>Merma</option></select></Campo>
      <Campo t={`Cantidad${ins ? ` (${ins.unidad})` : ''}`}><input type="number" min="0" step="any" value={f.cantidad} onChange={e => setF({ ...f, cantidad: +e.target.value })} /></Campo>
      <Campo t="Motivo"><input value={f.motivo} onChange={e => setF({ ...f, motivo: e.target.value })} placeholder="Compra, producción, producto vencido…" /></Campo>
    </Modal>
  )
}
export default function Inventario() {
  const [tab, setTab] = useState('insumos')
  const [mov, setMov] = useState(null)
  const insumos = useT('insumos').filter(i => !i.eliminado)
  const movs = useT('movimientos')
  const nom = id => insumos.find(i => i.id === id)?.nombre || '—'
  const alertas = insumos.filter(i => i.stock <= i.stockMin || i.vencimiento <= mas(30))
  const mermas = Array.from({ length: 7 }, (_, k) => { const f = mas(k - 6); return { dia: f.slice(5), mermas: movs.filter(m => m.tipo === 'Merma' && m.fecha === f).reduce((s, m) => s + m.cantidad, 0) } })
  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['insumos', 'Insumos'], ['mov', 'Movimientos'], ['alertas', `Alertas (${alertas.length})`]]} />
      {tab === 'insumos' && (
        <CrudTable tabla="insumos" titulo="Insumos" singular="insumo" nuevo={() => ({ id: uid('i'), nombre: '', categoria: 'Secos', unidad: 'kg', stock: 0, stockMin: 1, precioCompra: 0, vencimiento: mas(90), foto: '' })}
          filtros={[{ k: 'categoria', t: 'Categoría', opts: CATS }]}
          extra={r => <button className="btn btn-mini btn-sec" onClick={() => setMov({ insumo: r })}>Movimiento</button>}
          columnas={[{ k: 'nombre', t: 'Insumo' }, { k: 'categoria', t: 'Categoría' }, { k: 'stock', t: 'Stock', render: r => <span className={r.stock <= r.stockMin ? 'alerta' : ''}>{r.stock} {r.unidad}</span> }, { k: 'stockMin', t: 'Mínimo' }, { k: 'precioCompra', t: 'Precio compra', render: r => bs(r.precioCompra) }, { k: 'vencimiento', t: 'Vence', render: r => fecha(r.vencimiento) }]}
          campos={[
            { k: 'nombre', t: 'Nombre', req: true }, { k: 'categoria', t: 'Categoría', tipo: 'select', opts: CATS, req: true }, { k: 'unidad', t: 'Unidad de medida', tipo: 'select', opts: UNIDADES, req: true },
            { k: 'stock', t: 'Stock actual', tipo: 'number', min: 0, req: true }, { k: 'stockMin', t: 'Stock mínimo', tipo: 'number', min: 0, req: true }, { k: 'precioCompra', t: 'Precio de compra (Bs por unidad)', tipo: 'number', min: 0, req: true },
            { k: 'vencimiento', t: 'Fecha de vencimiento', tipo: 'date' }, { k: 'foto', t: 'Fotografía (enlace)', tipo: 'url' },
          ]} />
      )}
      {tab === 'mov' && (
        <div className="crud">
          <div className="crud-cab"><span className="muted">Los movimientos no se eliminan: son el historial del inventario.</span><button className="btn" onClick={() => setMov({})}>+ Registrar movimiento</button></div>
          <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Fecha</th><th>Insumo</th><th>Tipo</th><th>Cantidad</th><th>Motivo</th></tr></thead>
            <tbody>{movs.slice(0, 40).map(m => <tr key={m.id}><td>{fecha(m.fecha)}</td><td>{nom(m.insumoId)}</td><td><span className={'est ' + (m.tipo === 'Entrada' ? 'est-entregado' : m.tipo === 'Merma' ? 'est-cancelado' : 'est-en-preparacion')}>{m.tipo}</span></td><td>{m.cantidad}</td><td>{m.motivo}</td></tr>)}</tbody></table></div>
        </div>
      )}
      {tab === 'alertas' && (
        <>
          <div className="stock-cards">{alertas.map(i => (
            <article key={i.id} className="stock-card"><h4>{i.nombre}</h4><p>{i.stock} {i.unidad} <small className="muted">(mín. {i.stockMin})</small></p>
              <div className="barra"><i style={{ width: Math.min(100, (i.stock / Math.max(i.stockMin * 2, 1)) * 100) + '%' }} /></div>
              {i.vencimiento <= mas(30) && <p className="alerta">Vence {fecha(i.vencimiento)}</p>}
              <button className="btn btn-mini" onClick={() => setMov({ insumo: i, tipo: 'Entrada' })}>Reabastecer</button></article>
          ))}</div>
          <section className="panel"><Tit nivel={3}>Tendencia de mermas (últimos 7 días)</Tit>
            <ResponsiveContainer width="100%" height={220}><BarChart data={mermas}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.14)" /><XAxis dataKey="dia" fontSize={11} /><YAxis fontSize={11} /><Tooltip /><Bar dataKey="mermas" fill="#aab79a" radius={[6, 6, 0, 0]} name="Mermas" /></BarChart></ResponsiveContainer></section>
        </>
      )}
      {mov && <Movimiento insumo={mov.insumo} tipo={mov.tipo} onClose={() => setMov(null)} />}
    </>
  )
}
