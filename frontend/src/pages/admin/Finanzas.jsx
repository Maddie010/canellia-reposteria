import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import CrudTable from '../../components/CrudTable.jsx'
import { Stat, Tabs } from '../../components/Ui.jsx'
import Tit from '../../components/Tit.jsx'
import { useT } from '../../lib/db.js'
import { ingresosTodos, sumar } from '../../lib/finanzas.js'
import { bs, fecha, hoy, mas, uid } from '../../lib/util.js'

const CATS = ['Alquiler', 'Servicios básicos', 'Sueldos', 'Transporte', 'Marketing', 'Mantenimiento', 'Otros']
export default function Finanzas() {
  const [tab, setTab] = useState('res')
  const ventas = useT('ventas'), pedidos = useT('pedidos'), gastos = useT('gastos').filter(g => !g.eliminado), compras = useT('compras').filter(c => !c.eliminado && c.estadoPago === 'Pagado')
  const ing = ingresosTodos(ventas, pedidos)
  const meses = Array.from({ length: 12 }, (_, k) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (11 - k)); return d.toLocaleDateString('en-CA').slice(0, 7) })
  const serie = meses.map(m => ({ mes: m.slice(2), Ingresos: Math.round(sumar(ing.filter(i => i.fecha.startsWith(m)))), Gastos: Math.round(gastos.filter(g => g.fecha.startsWith(m)).reduce((s, g) => s + g.monto, 0) + compras.filter(c => c.fecha.startsWith(m)).reduce((s, c) => s + c.total, 0)) }))
  const mesAct = serie[11]
  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['res', 'Resumen'], ['gastos', 'Gastos']]} />
      {tab === 'res' && (
        <>
          <div className="stats"><Stat t="Ingresos del mes" v={bs(mesAct.Ingresos)} tono="rosa" /><Stat t="Gastos y compras del mes" v={bs(mesAct.Gastos)} /><Stat t="Utilidad del mes" v={bs(mesAct.Ingresos - mesAct.Gastos)} tono="dorado" /><Stat t="Utilidad de 12 meses" v={bs(serie.reduce((s, m) => s + m.Ingresos - m.Gastos, 0))} /></div>
          <section className="panel"><Tit nivel={3} n="chart">Ingresos y gastos de los últimos 12 meses</Tit>
            <ResponsiveContainer width="100%" height={280}><BarChart data={serie}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.14)" /><XAxis dataKey="mes" fontSize={11} /><YAxis fontSize={11} /><Tooltip formatter={v => bs(v)} /><Legend /><Bar dataKey="Ingresos" fill="#d3bf86" radius={[6, 6, 0, 0]} /><Bar dataKey="Gastos" fill="#8fa07f" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></section>
        </>
      )}
      {tab === 'gastos' && (
        <CrudTable tabla="gastos" titulo="Gastos" singular="gasto" nuevo={() => ({ id: uid('gs'), fecha: hoy(), categoria: 'Otros', concepto: '', monto: 0, metodo: 'Efectivo', comprobante: '' })}
          filtros={[{ k: 'categoria', t: 'Categoría', opts: CATS }]}
          columnas={[{ k: 'fecha', t: 'Fecha', render: r => fecha(r.fecha) }, { k: 'categoria', t: 'Categoría' }, { k: 'concepto', t: 'Concepto' }, { k: 'monto', t: 'Monto', render: r => bs(r.monto) }, { k: 'metodo', t: 'Método' }, { k: 'comprobante', t: 'Comprobante' }]}
          campos={[{ k: 'fecha', t: 'Fecha', tipo: 'date', req: true, val: v => (v > mas(0) ? 'La fecha no puede ser futura.' : '') }, { k: 'categoria', t: 'Categoría', tipo: 'select', opts: CATS, req: true }, { k: 'concepto', t: 'Concepto', req: true, ancho: true }, { k: 'monto', t: 'Monto (Bs)', tipo: 'number', min: 0.01, req: true }, { k: 'metodo', t: 'Método de pago', tipo: 'select', opts: ['Efectivo', 'Transferencia', 'QR'] }, { k: 'comprobante', t: 'N.º de comprobante' }]} />
      )}
    </>
  )
}
