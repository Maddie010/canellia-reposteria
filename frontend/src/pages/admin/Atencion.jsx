import { useState } from 'react'
import CrudTable from '../../components/CrudTable.jsx'
import { Tabs } from '../../components/Ui.jsx'
import { getT, setT, useT } from '../../lib/db.js'
import { useUi } from '../../lib/ctx.js'
import { ahoraHM, bs, fecha, hoy, uid } from '../../lib/util.js'

export default function Atencion() {
  const { aviso } = useUi()
  const [tab, setTab] = useState('mensajes')
  const pagos = useT('pagosCliente')
  const verificar = (r, ok) => {
    setT('pagosCliente', l => l.map(x => (x.id === r.id ? { ...x, estado: ok ? 'Verificado' : 'Rechazado' } : x)))
    if (ok) {
      const ped = getT('pedidos').find(p => p.id === r.pedidoId)
      if (ped) setT('pedidos', l => l.map(p => (p.id === r.pedidoId ? { ...p, pagos: [...p.pagos, { id: 'g' + Date.now().toString(36), fecha: hoy(), monto: r.monto, metodo: r.metodo }], estado: p.estado === 'Pendiente' ? 'Confirmado' : p.estado, historial: p.estado === 'Pendiente' ? [...p.historial, { estado: 'Confirmado', fecha: hoy(), hora: ahoraHM() }] : p.historial } : p)))
    }
    aviso(ok ? 'Pago verificado y registrado en el pedido' : 'Pago rechazado')
  }
  const pendientes = pagos.filter(p => p.estado === 'Por verificar' && !p.eliminado).length
  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['mensajes', 'Mensajes de contacto'], ['pagos', `Pagos por verificar (${pendientes})`]]} />
      {tab === 'mensajes' && (
        <CrudTable tabla="mensajes" titulo="Mensajes" singular="mensaje" nuevo={() => ({ id: uid('ms'), nombre: '', email: '', mensaje: '', fecha: hoy(), estado: 'Nuevo', respuesta: '' })}
          columnas={[{ k: 'fecha', t: 'Fecha', render: r => fecha(r.fecha) }, { k: 'nombre', t: 'Nombre' }, { k: 'email', t: 'Correo' }, { k: 'mensaje', t: 'Mensaje' }, { k: 'estado', t: 'Estado' }]}
          campos={[{ k: 'nombre', t: 'Nombre', req: true }, { k: 'email', t: 'Correo', tipo: 'email', req: true }, { k: 'estado', t: 'Estado', tipo: 'select', opts: ['Nuevo', 'Respondido'] }, { k: 'mensaje', t: 'Mensaje', tipo: 'textarea', req: true, ancho: true }, { k: 'respuesta', t: 'Respuesta', tipo: 'textarea', ancho: true }]} />
      )}
      {tab === 'pagos' && (
        <CrudTable tabla="pagosCliente" titulo="Pagos por verificar" singular="comprobante" nuevo={() => ({ id: uid('pc'), pedidoId: '', clienteNombre: '', monto: 0, metodo: 'QR', referencia: '', url: '', fecha: hoy(), estado: 'Por verificar', motivo: '' })}
          extra={r => (r.estado === 'Por verificar' ? <><button className="btn btn-mini" onClick={() => verificar(r, true)}>Verificar</button><button className="btn btn-mini btn-sec" onClick={() => verificar(r, false)}>Rechazar</button></> : null)}
          filtros={[{ k: 'estado', t: 'Estado', opts: ['Por verificar', 'Verificado', 'Rechazado'] }]}
          columnas={[{ k: 'fecha', t: 'Fecha', render: r => fecha(r.fecha) }, { k: 'pedidoId', t: 'Pedido' }, { k: 'clienteNombre', t: 'Cliente' }, { k: 'monto', t: 'Monto', render: r => bs(r.monto) }, { k: 'metodo', t: 'Método' }, { k: 'referencia', t: 'Referencia' }, { k: 'estado', t: 'Estado' }]}
          campos={[{ k: 'pedidoId', t: 'N.º de pedido', req: true }, { k: 'clienteNombre', t: 'Cliente', req: true }, { k: 'monto', t: 'Monto (Bs)', tipo: 'number', min: 0.01, req: true }, { k: 'metodo', t: 'Método', tipo: 'select', opts: ['QR', 'Transferencia', 'Efectivo'] }, { k: 'referencia', t: 'Referencia / N.º de operación' }, { k: 'url', t: 'Comprobante (enlace)', tipo: 'url' }, { k: 'estado', t: 'Estado', tipo: 'select', opts: ['Por verificar', 'Verificado', 'Rechazado'] }]} />
      )}
    </>
  )
}
