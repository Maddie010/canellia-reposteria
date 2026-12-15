import { useT } from '../lib/db.js'
import { bs, fecha, pagado, saldo, totalPedido } from '../lib/util.js'
import { Logo } from './Marca.jsx'

// Comprobante imprimible (PDF desde el diálogo de impresión del navegador).
export default function Comprobante({ doc, tipo = 'pedido' }) {
  const cfg = useT('config')
  const clientes = useT('clientes')
  const esPedido = tipo === 'pedido'
  const cli = esPedido ? clientes.find(c => c.id === doc.clienteId) : null
  const total = esPedido ? totalPedido(doc) : doc.total
  const pag = esPedido ? pagado(doc) : doc.total
  return (
    <div className="print-area comprobante">
      <div className="comp-cab">
        <Logo size={70} />
        <div>
          <h2 className="script">{cfg.nombre}</h2>
          <p>Pastelería artesanal · EST&apos;D 1996</p>
          <p>Dirección: consulta la sección Contacto del sitio</p>
          <p>Tel. {cfg.telefono} · {cfg.correo} · NIT {cfg.nit}</p>
        </div>
        <div className="comp-num"><strong>{esPedido ? 'Comprobante de pedido' : 'Comprobante de venta'}</strong><span>N.º {doc.id}</span><span>Emisión: {fecha(new Date().toLocaleDateString('en-CA'))}</span></div>
      </div>
      <h4>Cliente</h4>
      <table className="comp-tab"><tbody>
        <tr><td>Nombre</td><td>{esPedido ? doc.clienteNombre : doc.cliente}</td><td>CI / NIT</td><td>{cli?.ci || '—'}</td></tr>
        <tr><td>Teléfono</td><td>{esPedido ? doc.telefono : '—'}</td><td>Correo</td><td>{cli?.email || '—'}</td></tr>
        {esPedido && <tr><td>Entrega</td><td>{doc.entrega.tipo} · {fecha(doc.entrega.fecha)} {doc.entrega.hora}</td><td>Dirección</td><td>{doc.entrega.tipo === 'Domicilio' ? doc.entrega.direccion : 'Retiro en tienda'}</td></tr>}
      </tbody></table>
      {esPedido && <p className="comp-etq">Tipo: <b>{doc.tipo}</b> · Estado: <b>{doc.estado}</b></p>}
      {esPedido && doc.personalizado && (
        <>
          <h4>Detalle de la torta personalizada</h4>
          <p className="comp-etq">{['evento', 'porciones', 'pisos', 'forma', 'sabor', 'relleno', 'cobertura', 'decoracion', 'tematica', 'dedicatoria'].filter(k => doc.personalizado[k]).map(k => `${k}: ${doc.personalizado[k]}`).join(' · ')}</p>
        </>
      )}
      <h4>Detalle</h4>
      <table className="comp-tab lineas"><thead><tr><th>Producto</th><th>Presentación</th><th>Cant.</th><th>P. unit.</th><th>Subtotal</th></tr></thead>
        <tbody>{doc.items.map((i, k) => <tr key={k}><td>{i.nombre}</td><td>{i.pres || '—'}</td><td>{i.cant}</td><td>{bs(i.precio)}</td><td>{bs(i.precio * i.cant)}</td></tr>)}</tbody></table>
      <div className="comp-tot">
        {doc.descuento > 0 && <p>Descuento{doc.promocion ? ` (${doc.promocion.nombre} ${doc.promocion.pct}%)` : ''}: <b>-{bs(doc.descuento)}</b></p>}
        <p>Total: <b>{bs(total)}</b></p>
        <p>{esPedido ? 'Anticipo / pagos' : 'Pagado'}: <b>{bs(pag)}</b></p>
        {esPedido && <p>Saldo pendiente: <b>{bs(saldo(doc))}</b></p>}
        {!esPedido && <p>Método de pago: <b>{doc.metodo}</b></p>}
      </div>
      {esPedido && doc.pagos.length > 0 && <p className="comp-etq">Pagos: {doc.pagos.map(g => `${fecha(g.fecha)} ${bs(g.monto)} (${g.metodo})`).join(' · ')}</p>}
      <p className="comp-pol"><b>Políticas de cancelación:</b> {cfg.politicaCancelacion}</p>
      <div className="comp-firmas"><span>Entregué conforme</span><span>Recibí conforme</span></div>
      <p className="comp-pie">Gracias por elegir {cfg.nombre} · {cfg.horarios}</p>
    </div>
  )
}
