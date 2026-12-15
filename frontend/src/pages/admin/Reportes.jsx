import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Logo } from '../../components/Marca.jsx'
import { Tabs } from '../../components/Ui.jsx'
import { api, descargar } from '../../lib/api.js'
import { useUi } from '../../lib/ctx.js'
import { descargarCSV, fecha, hoy, mas } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

const TIPOS = [['ventas', 'Ventas'], ['pedidos', 'Pedidos'], ['clientes', 'Clientes'], ['productos', 'Productos'], ['accesos', 'Accesos']]

// Reportes con datos reales de PostgreSQL: tabla + gráfico estadístico en pantalla y PDF generado por el servidor.
export default function Reportes() {
  const { aviso } = useUi()
  const [tipo, setTipo] = useState('ventas')
  const [desde, setDesde] = useState(mas(-30))
  const [hasta, setHasta] = useState(hoy())
  const [r, setR] = useState(null)
  const [error, setError] = useState('')
  const [bajando, setBajando] = useState(false)
  const qs = `desde=${desde}&hasta=${hasta}`

  useEffect(() => {
    let vivo = true
    api(`/reportes/${tipo}?${qs}`).then(x => { if (vivo) { setR(x); setError('') } }).catch(e => { if (vivo) { setR(null); setError(e.message) } })
    return () => { vivo = false }
  }, [tipo, qs])

  async function pdf() {
    setBajando(true)
    try { await descargar(`/reportes/${tipo}/pdf?${qs}`, `reporte-${tipo}.pdf`) } catch (e) { aviso(e.message, 'error') }
    setBajando(false)
  }
  return (
    <>
      <div className="no-print">
        <Tabs valor={tipo} onChange={setTipo} tabs={TIPOS} />
        <div className="crud-cab">
          <label className="fecha-f">Desde<input type="date" value={desde} max={hasta} onChange={e => setDesde(e.target.value)} /></label>
          <label className="fecha-f">Hasta<input type="date" value={hasta} min={desde} onChange={e => setHasta(e.target.value)} /></label>
          <button className="btn btn-sec" disabled={!r} onClick={() => descargarCSV(`reporte-${tipo}.csv`, r.filas.map(f => Object.fromEntries(r.columnas.map((c, i) => [c, f[i]]))))}>Exportar CSV</button>
          <button className="btn" disabled={!r || bajando} onClick={pdf}>{bajando ? 'Generando…' : 'Descargar PDF'}</button>
        </div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {r && (
        <div className="print-area reporte">
          <div className="comp-cab"><Logo size={56} /><div><Tit nivel={2} className="script">CANELLIA</Tit><p>{r.titulo} · {fecha(r.desde)} a {fecha(r.hasta)}</p></div></div>
          <section className="panel"><h3>{r.etiquetaGrafico}</h3>
            {r.grafico.length ? <ResponsiveContainer width="100%" height={240}><BarChart data={r.grafico}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.14)" /><XAxis dataKey="x" fontSize={10} interval={0} /><YAxis fontSize={11} /><Tooltip /><Bar dataKey="y" fill="#d3bf86" radius={[6, 6, 0, 0]} name={r.etiquetaGrafico} /></BarChart></ResponsiveContainer> : <p className="muted">No hay datos para el período elegido.</p>}</section>
          <div className="tabla-wrap"><table className="tabla"><thead><tr>{r.columnas.map(c => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>{r.filas.map((f, i) => <tr key={i}>{f.map((x, k) => <td key={k}>{x}</td>)}</tr>)}</tbody></table></div>
          <p className="muted">Mostrando {r.filas.length} de {r.total} registros · Generado el {fecha(hoy())}</p>
        </div>
      )}
    </>
  )
}
