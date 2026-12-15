import { useState } from 'react'
import CrudTable from '../../components/CrudTable.jsx'
import { Stat, Tabs, Vacio } from '../../components/Ui.jsx'
import Tit from '../../components/Tit.jsx'
import { useT } from '../../lib/db.js'
import { bs, fecha, hoy } from '../../lib/util.js'
import { CUMPLEANOS, DIA_MADRE, descripcionPromo, estadoPromo, usosPrevios, yaUsada } from '../../lib/promos.js'

const MD = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
export default function Promociones() {
  const promos = useT('promociones').filter(p => !p.eliminado)
  const pedidos = useT('pedidos')
  const ventas = useT('ventas')
  const clientes = useT('clientes').filter(c => !c.eliminado && c.activo !== false)
  const [tab, setTab] = useState('config')
  const anio = hoy().slice(0, 4)
  const previos = usosPrevios(pedidos, ventas)
  const usos = previos.filter(p => p.promocion && !['Cancelado', 'Rechazado'].includes(p.estado) && p.creado.slice(0, 4) === anio)
  const porCodigo = c => usos.filter(p => p.promocion.codigo === c)
  const monto = c => porCodigo(c).reduce((s, p) => s + (p.promocion.descuento || 0), 0)
  const elegibles = p => clientes.filter(c => estadoPromo(p, c, hoy()).ok && !yaUsada(p, c, previos, hoy()))
  const filasUso = [
    ...pedidos.filter(p => p.promocion && !['Cancelado', 'Rechazado'].includes(p.estado)).map(p => ({ id: p.id, fecha: p.creado.slice(0, 10), cliente: p.clienteNombre, promo: p.promocion.nombre, desc: p.descuento })),
    ...ventas.filter(v => v.promocion && v.estado === 'Completada').map(v => ({ id: v.id, fecha: v.fecha, cliente: v.cliente, promo: v.promocion.nombre, desc: v.descuento })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 60)
  return (
    <>
      <p className="muted">En CANELLIA solo existen dos promociones: <b>Día de la Madre</b> (solo para mamás) y <b>Cumpleañeros</b>. Cada cliente usa cada una una vez al año y no se acumulan.</p>
      <div className="stats">
        {promos.map(p => <Stat key={p.id} t={`${p.titulo}: usos este año`} v={porCodigo(p.codigo).length} sub={`Descontado: ${bs(monto(p.codigo))}`} tono={p.codigo === DIA_MADRE ? 'rosa' : 'dorado'} />)}
        <Stat t="Clientes con su cumpleaños en la ventana" v={clientes.filter(c => elegibles(promos.find(p => p.codigo === CUMPLEANOS) || {}).includes(c)).length} />
        <Stat t="Mamás registradas" v={clientes.filter(c => c.esMadre).length} />
      </div>
      <Tabs valor={tab} onChange={setTab} tabs={[['config', 'Configuración'], ['elegibles', 'Elegibles ahora'], ['usos', 'Uso reciente']]} />
      {tab === 'config' && (
        <>
          <CrudTable tabla="promociones" titulo="Promociones" singular="promoción" sinAgregar sinEliminar
            columnas={[{ k: 'titulo', t: 'Promoción' }, { k: 'descuentoPct', t: 'Descuento', render: r => `${r.descuentoPct}%` }, { k: 'condicion', t: 'Quién', txt: r => (r.condicion === 'madre' ? 'Solo mamás' : 'Cumpleañeros'), render: r => (r.condicion === 'madre' ? 'Solo mamás' : 'Cumpleañeros') }, { k: 'vigencia', t: 'Vigencia', txt: r => descripcionPromo(r), render: r => descripcionPromo(r) }]}
            campos={[
              { k: 'titulo', t: 'Nombre de la promoción', req: true },
              { k: 'descuentoPct', t: 'Descuento (%)', tipo: 'number', min: 1, req: true, val: v => (v > 100 ? 'No puede superar 100.' : '') },
              { k: 'vigencia', t: 'Vigencia', tipo: 'select', opts: [{ v: 'fechas', t: 'Solo en sus fechas' }, { v: 'siempre', t: 'Activa siempre (modo de prueba)' }], req: true },
              { k: 'desde', t: 'Desde (MM-DD)', ocultar: d => d.codigo !== DIA_MADRE, ayuda: 'Ejemplo: 05-20', val: (v, d) => (d.vigencia === 'siempre' || MD.test(v || '') ? '' : 'Usa el formato MM-DD, por ejemplo 05-20.') },
              { k: 'hasta', t: 'Hasta (MM-DD)', ocultar: d => d.codigo !== DIA_MADRE, ayuda: 'Ejemplo: 05-31', val: (v, d) => (d.vigencia === 'siempre' ? '' : !MD.test(v || '') ? 'Usa el formato MM-DD, por ejemplo 05-31.' : v < d.desde ? 'Debe ser posterior a la fecha de inicio.' : '') },
              { k: 'ventanaDias', t: 'Días antes y después del cumpleaños', tipo: 'number', min: 0, ocultar: d => d.codigo !== CUMPLEANOS, val: v => (v > 30 ? 'Máximo 30 días.' : '') },
              { k: 'img', t: 'Imagen (enlace)', tipo: 'url', ancho: true },
            ]} />
          <p className="muted">Para probar el Día de la Madre fuera de fecha, cambia la vigencia a “Activa siempre (modo de prueba)” y vuelve a “Solo en sus fechas” al terminar.</p>
        </>
      )}
      {tab === 'elegibles' && promos.map(p => {
        const lista = elegibles(p)
        return (
          <section key={p.id} className="panel">
            <Tit nivel={3} n="tag">{p.titulo}: {lista.length} clientes elegibles ahora</Tit>
            {lista.length === 0 ? <Vacio texto="Nadie es elegible en este momento (la promoción está fuera de sus fechas o ya fue usada)." /> : (
              <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Cliente</th><th>Teléfono</th><th>Cumpleaños</th><th>Mamá</th></tr></thead>
                <tbody>{lista.slice(0, 25).map(c => <tr key={c.id}><td>{c.nombre}</td><td>{c.telefono}</td><td>{fecha(c.fechaNacimiento).replace(/ \d{4}$/, '')}</td><td>{c.esMadre ? 'Sí' : '—'}</td></tr>)}</tbody></table></div>
            )}
          </section>
        )
      })}
      {tab === 'usos' && (
        filasUso.length === 0 ? <Vacio texto="Todavía no se aplicó ninguna promoción." /> : (
          <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Fecha</th><th>Pedido / venta</th><th>Cliente</th><th>Promoción</th><th>Descuento</th></tr></thead>
            <tbody>{filasUso.map(r => <tr key={r.id}><td>{fecha(r.fecha)}</td><td>{r.id}</td><td>{r.cliente}</td><td>{r.promo}</td><td>{bs(r.desc)}</td></tr>)}</tbody></table></div>
        )
      )}
    </>
  )
}
