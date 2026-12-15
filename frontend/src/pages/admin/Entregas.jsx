import { useState } from 'react'
import CrudTable from '../../components/CrudTable.jsx'
import { Tabs, Vacio } from '../../components/Ui.jsx'
import { setT, useT } from '../../lib/db.js'
import { useUi } from '../../lib/ctx.js'
import { bs, clase, fecha, uid } from '../../lib/util.js'

const ESTADOS = ['Sin asignar', 'Asignado', 'En camino', 'Entregado']
export default function Entregas() {
  const { aviso } = useUi()
  const [tab, setTab] = useState('rutas')
  const pedidos = useT('pedidos')
  const reps = useT('repartidores').filter(r => !r.eliminado && r.activo !== false)
  const zonas = useT('zonas').filter(z => !z.eliminado)
  const zn = id => zonas.find(z => z.id === id)?.nombre || '—'
  const lista = pedidos.filter(p => p.entrega.tipo === 'Domicilio' && !['Entregado', 'Cancelado', 'Rechazado'].includes(p.estado)).sort((a, b) => (a.entrega.fecha + a.entrega.hora).localeCompare(b.entrega.fecha + b.entrega.hora)).slice(0, 50)
  const cambiar = (id, cambio, entrega) => { setT('pedidos', l => l.map(p => (p.id === id ? { ...p, ...cambio, entrega: { ...p.entrega, ...entrega } } : p))); aviso('Entrega actualizada') }
  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['rutas', 'Entregas a domicilio'], ['rep', 'Repartidores'], ['zonas', 'Zonas de entrega']]} />
      {tab === 'rutas' && (lista.length === 0 ? <Vacio texto="No hay entregas a domicilio pendientes." /> : (
        <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Pedido</th><th>Cliente</th><th>Dirección</th><th>Zona</th><th>Entrega</th><th>Repartidor</th><th>Estado</th></tr></thead>
          <tbody>{lista.map(p => (
            <tr key={p.id}><td><b>{p.id}</b></td><td>{p.clienteNombre}</td><td>{p.entrega.direccion}</td><td>{zn(p.entrega.zonaId)}</td><td>{fecha(p.entrega.fecha)} {p.entrega.hora}</td>
              <td><select value={p.repartidor || ''} onChange={e => cambiar(p.id, { repartidor: e.target.value }, { estadoEntrega: e.target.value && p.entrega.estadoEntrega === 'Sin asignar' ? 'Asignado' : p.entrega.estadoEntrega })} aria-label="Repartidor"><option value="">Sin asignar</option>{reps.map(r => <option key={r.id}>{r.nombre}</option>)}</select></td>
              <td><select className={'sel-estado ' + clase(p.entrega.estadoEntrega === 'Entregado' ? 'Entregado' : p.entrega.estadoEntrega === 'En camino' ? 'En preparación' : 'Pendiente')} value={p.entrega.estadoEntrega || 'Sin asignar'} onChange={e => cambiar(p.id, {}, { estadoEntrega: e.target.value })} aria-label="Estado de la entrega">{ESTADOS.map(s => <option key={s}>{s}</option>)}</select></td></tr>
          ))}</tbody></table></div>
      ))}
      {tab === 'rep' && (
        <CrudTable tabla="repartidores" titulo="Repartidores" singular="repartidor" nuevo={() => ({ id: uid('rp'), nombre: '', telefono: '', vehiculo: 'Moto', zona: '' })}
          columnas={[{ k: 'nombre', t: 'Nombre' }, { k: 'telefono', t: 'Teléfono' }, { k: 'vehiculo', t: 'Vehículo' }, { k: 'zona', t: 'Zona' }]}
          campos={[{ k: 'nombre', t: 'Nombre completo', req: true }, { k: 'telefono', t: 'Teléfono', req: true, val: v => (String(v).replace(/\D/g, '').length < 7 ? 'Escribe un teléfono válido.' : '') }, { k: 'vehiculo', t: 'Vehículo', tipo: 'select', opts: ['Moto', 'Bicicleta', 'Auto', 'A pie'], req: true }, { k: 'zona', t: 'Zona principal' }]} />
      )}
      {tab === 'zonas' && (
        <CrudTable tabla="zonas" titulo="Zonas" singular="zona" nuevo={() => ({ id: uid('zn'), nombre: '', costo: 0, minutos: 30 })}
          columnas={[{ k: 'nombre', t: 'Zona' }, { k: 'costo', t: 'Costo de envío', render: r => bs(r.costo) }, { k: 'minutos', t: 'Tiempo estimado', render: r => `${r.minutos} min` }]}
          campos={[{ k: 'nombre', t: 'Nombre de la zona', req: true }, { k: 'costo', t: 'Costo de envío (Bs)', tipo: 'number', min: 0, req: true }, { k: 'minutos', t: 'Tiempo estimado (minutos)', tipo: 'number', min: 1, req: true }]} />
      )}
    </>
  )
}
