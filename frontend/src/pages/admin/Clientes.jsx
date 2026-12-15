import { useState } from 'react'
import CrudTable from '../../components/CrudTable.jsx'
import { Tabs } from '../../components/Ui.jsx'
import { useT } from '../../lib/db.js'
import { bs, clase, fecha, pagado, totalPedido, uid, hoy } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

function Historial({ c }) {
  const pedidos = useT('pedidos').filter(p => p.clienteId === c.id)
  const total = pedidos.reduce((s, p) => s + totalPedido(p), 0)
  return (
    <>
      <Tit nivel={4}>Historial de compras y pagos</Tit>
      {pedidos.length === 0 ? <p className="muted">Este cliente aún no tiene pedidos.</p> : (
        <>
          <table className="tabla"><thead><tr><th>Pedido</th><th>Fecha</th><th>Estado</th><th>Total</th><th>Pagado</th></tr></thead>
            <tbody>{pedidos.map(p => <tr key={p.id}><td>{p.id}</td><td>{fecha(p.entrega.fecha)}</td><td><span className={clase(p.estado)}>{p.estado}</span></td><td>{bs(totalPedido(p))}</td><td>{bs(pagado(p))}</td></tr>)}</tbody></table>
          <p className="fila"><span>Total comprado</span><strong>{bs(total)}</strong></p>
        </>
      )}
    </>
  )
}
export default function Clientes() {
  const [tab, setTab] = useState('clientes')
  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['clientes', 'Clientes'], ['comentarios', 'Comentarios'], ['sugerencias', 'Sugerencias']]} />
      {tab === 'clientes' && (
        <CrudTable tabla="clientes" titulo="Clientes" singular="cliente" nuevo={() => ({ id: uid('c'), nombre: '', ci: '', telefono: '', email: '', direccion: '', fechaNacimiento: '', esMadre: false, observaciones: '', creado: hoy() })} detalle={c => <Historial c={c} />}
          columnas={[{ k: 'nombre', t: 'Nombre' }, { k: 'ci', t: 'CI / NIT' }, { k: 'telefono', t: 'Teléfono' }, { k: 'email', t: 'Correo' }, { k: 'fechaNacimiento', t: 'Cumpleaños', render: r => (r.fechaNacimiento ? fecha(r.fechaNacimiento).replace(/ \d{4}$/, '') : '—') }, { k: 'esMadre', t: 'Mamá', txt: r => (r.esMadre ? 'sí' : ''), render: r => (r.esMadre ? 'Sí' : '—') }, { k: 'creado', t: 'Registro', render: r => fecha(r.creado) }]}
          campos={[
            { k: 'nombre', t: 'Nombre completo', req: true }, { k: 'ci', t: 'CI / NIT' }, { k: 'telefono', t: 'Teléfono', req: true, val: v => (String(v).replace(/\D/g, '').length < 7 ? 'Escribe un teléfono válido.' : '') },
            { k: 'email', t: 'Correo', tipo: 'email', req: true }, { k: 'fechaNacimiento', t: 'Fecha de nacimiento', tipo: 'date', req: true, ayuda: 'Define su promoción de cumpleaños.', val: v => (v && v > hoy() ? 'La fecha no puede ser futura.' : '') }, { k: 'esMadre', t: 'Es mamá (promoción Día de la Madre)', tipo: 'checkbox' },
            { k: 'direccion', t: 'Dirección', ancho: true }, { k: 'observaciones', t: 'Observaciones', tipo: 'textarea', ancho: true },
          ]} />
      )}
      {tab !== 'clientes' && (
        <CrudTable key={tab} tabla={tab} titulo={tab === 'comentarios' ? 'Comentarios' : 'Sugerencias'} singular={tab === 'comentarios' ? 'comentario' : 'sugerencia'} sinActivar
          nuevo={() => ({ id: uid('o'), nombre: '', texto: '', fecha: hoy(), aprobado: true })}
          columnas={[{ k: 'nombre', t: 'Autor' }, { k: 'texto', t: 'Mensaje' }, { k: 'fecha', t: 'Fecha', render: r => fecha(r.fecha) }]}
          campos={[{ k: 'nombre', t: 'Autor', req: true }, { k: 'texto', t: 'Mensaje', tipo: 'textarea', ancho: true, req: true }, { k: 'aprobado', t: 'Visible en el sitio', tipo: 'checkbox' }]} />
      )}
    </>
  )
}
