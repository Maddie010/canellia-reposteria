import { useEffect, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Pie, PieChart, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Stat } from '../../components/Ui.jsx'
import Tit from '../../components/Tit.jsx'
import { api } from '../../lib/api.js'

const COLOR = ['#d3bf86', '#c98f8f', '#9fb58c', '#e9e2c8']
const REJILLA = 'rgba(255,255,255,.12)'
const EJE = { fontSize: 10, tickLine: false, axisLine: false }
const GLOBO = { contentStyle: { background: '#2f342a', border: 'none', borderRadius: 10, color: '#fff' }, itemStyle: { color: '#fff' }, cursor: { fill: REJILLA } }

function Panel({ titulo, ancho, alto = 240, children }) {
  return (
    <section className={'panel' + (ancho ? ' g2' : '')}>
      <Tit nivel={3}>{titulo}</Tit>
      <ResponsiveContainer width="100%" height={alto}>{children}</ResponsiveContainer>
    </section>
  )
}

// Anillo de porcentaje
const Anillo = ({ texto, valor, color }) => (
  <div style={{ textAlign: 'center' }}>
    <div style={{ width: 96, height: 96, margin: '0 auto 8px', borderRadius: '50%', display: 'grid', placeItems: 'center', background: `conic-gradient(${color} ${valor}%, ${REJILLA} 0)` }}>
      <div style={{ width: 76, height: 76, borderRadius: '50%', display: 'grid', placeItems: 'center', background: '#3d4238', color: '#fff', fontWeight: 700 }}>{valor}%</div>
    </div>
    <small>{texto}</small>
  </div>
)

// Todos los gráficos usan datos calculados en PostgreSQL.
export default function Dashboard() {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api('/dashboard').then(setD).catch(e => setError(e.message)) }, [])
  if (error) return <p className="error" role="alert">No se pudo cargar el dashboard: {error}</p>
  if (!d) return <p className="muted">Cargando…</p>
  const p = d.porcentajes
  return (
    <div className="dash">
      <div className="stats">
        <Stat t="Productos" v={d.productos} tono="rosa" /><Stat t="Categorías" v={d.categorias} tono="dorado" /><Stat t="Usuarios" v={d.usuarios} /><Stat t="Accesos registrados" v={d.accesos} />
      </div>
      <div className="dash-grid">
        <Panel titulo="Accesos de los últimos 14 días" ancho>
          <AreaChart data={d.porDia}><CartesianGrid stroke={REJILLA} /><XAxis dataKey="dia" {...EJE} /><YAxis {...EJE} width={34} allowDecimals={false} /><Tooltip {...GLOBO} /><Legend />
            <Area type="linear" dataKey="ingresos" stroke={COLOR[0]} fill={COLOR[0]} fillOpacity={0.25} strokeWidth={2} dot />
            <Area type="linear" dataKey="salidas" stroke={COLOR[1]} fill={COLOR[1]} fillOpacity={0.25} strokeWidth={2} dot />
          </AreaChart>
        </Panel>
        <Panel titulo="Precio promedio (Bs)">
          <AreaChart data={d.precios}><XAxis dataKey="nombre" hide /><Tooltip {...GLOBO} />
            <Area type="monotone" dataKey="promedio" name="Promedio Bs" stroke={COLOR[2]} fill={COLOR[2]} fillOpacity={0.35} strokeWidth={3} />
          </AreaChart>
        </Panel>

        <Panel titulo="Productos por categoría" ancho alto={300}>
          <BarChart data={d.grafico} margin={{ top: 18 }}><XAxis dataKey="nombre" {...EJE} interval={0} angle={-35} textAnchor="end" height={90} /><Tooltip {...GLOBO} />
            <Bar dataKey="total" name="Productos" barSize={16} radius={8}>
              {d.grafico.map((x, i) => <Cell key={x.nombre} fill={COLOR[i % COLOR.length]} />)}
              <LabelList dataKey="total" position="top" fill="#fff" fontSize={12} />
            </Bar>
          </BarChart>
        </Panel>
        <Panel titulo="Usuarios por rol" alto={300}>
          <PieChart><Tooltip {...GLOBO} /><Legend />
            <Pie data={d.roles} dataKey="total" nameKey="nombre" innerRadius="55%" outerRadius="80%" paddingAngle={3} stroke="none">
              {d.roles.map((x, i) => <Cell key={x.nombre} fill={COLOR[i % COLOR.length]} />)}
            </Pie>
          </PieChart>
        </Panel>

        <Panel titulo="Actividad por mes" ancho>
          <BarChart data={d.porMes}><CartesianGrid stroke={REJILLA} vertical={false} /><XAxis dataKey="mes" {...EJE} /><YAxis {...EJE} width={34} allowDecimals={false} /><Tooltip {...GLOBO} /><Legend />
            <Bar dataKey="ingresos" stackId="a" fill={COLOR[0]} barSize={14} />
            <Bar dataKey="salidas" stackId="a" fill={COLOR[2]} />
            <Bar dataKey="fallidos" stackId="a" fill={COLOR[1]} radius={[6, 6, 0, 0]} />
          </BarChart>
        </Panel>
        <Panel titulo="Accesos por navegador">
          <RadarChart data={d.navegadores} outerRadius="70%"><PolarGrid stroke={REJILLA} /><PolarAngleAxis dataKey="nombre" fontSize={11} /><Tooltip {...GLOBO} />
            <Radar dataKey="total" name="Accesos" stroke={COLOR[0]} fill={COLOR[0]} fillOpacity={0.5} />
          </RadarChart>
        </Panel>

        <section className="panel g2">
          <Tit nivel={3}>Indicadores</Tit>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 14 }}>
            <Anillo texto="Productos activos" valor={p.productos} color={COLOR[0]} />
            <Anillo texto="Categorías activas" valor={p.categorias} color={COLOR[1]} />
            <Anillo texto="Usuarios activos" valor={p.usuarios} color={COLOR[2]} />
            <Anillo texto="Ingresos exitosos" valor={p.exito} color={COLOR[3]} />
          </div>
        </section>
        <Panel titulo="Eventos de acceso">
          <BarChart data={d.eventos} layout="vertical"><XAxis type="number" hide /><YAxis type="category" dataKey="nombre" {...EJE} width={110} /><Tooltip {...GLOBO} />
            <Bar dataKey="total" name="Eventos" barSize={12} radius={6}>
              {d.eventos.map((x, i) => <Cell key={x.nombre} fill={COLOR[i % COLOR.length]} />)}
            </Bar>
          </BarChart>
        </Panel>
      </div>
    </div>
  )
}
