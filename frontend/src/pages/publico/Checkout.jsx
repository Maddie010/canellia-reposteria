import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Campo, Vacio } from '../../components/Ui.jsx'
import { getT, notificar, setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { fechasLibres, horasLibres } from '../../lib/agenda.js'
import { mejorPromo, usosPrevios } from '../../lib/promos.js'
import PromoCliente from '../../components/PromoCliente.jsx'
import { bs, fecha, ahoraHM, hoy } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

export default function Checkout() {
  const { user, esAdmin } = useAuth()
  const { aviso } = useUi()
  const nav = useNavigate()
  const items = useT('carrito')
  const cfg = useT('config')
  const pedidos = useT('pedidos')
  const promos = useT('promociones')
  const ventas = useT('ventas')
  const clientes = useT('clientes')
  const zonas = useT('zonas').filter(z => z.activo !== false && !z.eliminado)
  const cli = clientes.find(c => c.id === user?.clienteId)
  const [tipo, setTipo] = useState('Recojo')
  const [dir, setDir] = useState(cli?.direccion || '')
  const [zona, setZona] = useState('')
  const fechas = fechasLibres(cfg, pedidos, 10, 1)
  const [f, setF] = useState(fechas[0] || '')
  const horas = f ? horasLibres(f, pedidos) : []
  const [h, setH] = useState('')
  const [metodo, setMetodo] = useState(cfg.metodosPago[0])
  const [notas, setNotas] = useState('')
  const [err, setErr] = useState({})
  if (esAdmin) return <Navigate to="/admin" replace />
  if (!user) return <Navigate to="/login" state={{ from: '/checkout', motivo: 'Inicia sesión para confirmar tu pedido.' }} replace />
  if (!items.length) return <section className="sec sec-claro angosto"><Vacio texto="No hay productos para confirmar."><Link className="btn" to="/catalogo">Ir al catálogo</Link></Vacio></section>
  const subtotal = items.reduce((s, i) => s + i.precio * i.cant, 0)
  const mp = mejorPromo(cli, promos, usosPrevios(pedidos, ventas), subtotal, hoy())
  const descuento = mp ? mp.descuento : 0
  const z = zonas.find(x => x.id === zona)
  const envio = tipo === 'Domicilio' && z ? (subtotal - descuento >= cfg.envioGratisDesde ? 0 : z.costo) : 0
  const total = subtotal - descuento + envio
  const anticipo = Math.round(total * cfg.anticipoPct) / 100
  function enviar(e) {
    e.preventDefault()
    const er = {}
    if (!f) er.f = 'Elige una fecha de entrega.'
    if (!h || !horas.includes(h)) er.h = 'Elige un horario disponible.'
    if (tipo === 'Domicilio' && dir.trim().length < 6) er.d = 'Escribe la dirección de entrega.'
    if (tipo === 'Domicilio' && !z) er.z = 'Elige tu zona de entrega.'
    setErr(er)
    if (Object.keys(er).length) return
    const id = 'CNL-' + (getT('pedidos').length + 1001)
    setT('pedidos', p => [{
      id, clienteId: user.clienteId || user.id, clienteNombre: user.nombre, telefono: user.telefono || cli?.telefono || '', tipo: 'Catálogo',
      items: items.map(i => ({ pid: i.pid, nombre: i.nombre, pres: i.pres, precio: i.precio, cant: i.cant })), descuento, envio, promocion: mp ? mp.registro : null, pagos: [], estado: 'Pendiente', repartidor: '',
      entrega: { tipo, direccion: tipo === 'Domicilio' ? dir : '', zonaId: tipo === 'Domicilio' ? zona : '', fecha: f, hora: h, estadoEntrega: tipo === 'Domicilio' ? 'Sin asignar' : 'Pendiente' }, personalizado: null, metodoAnticipo: metodo,
      creado: hoy() + 'T' + ahoraHM(), historial: [{ estado: 'Pendiente', fecha: hoy(), hora: ahoraHM() }], cancelacionSolicitada: false, notas,
    }, ...p])
    notificar('u1', `Nuevo pedido ${id} de ${user.nombre} por ${bs(total)}.`)
    setT('carrito', [])
    aviso(`Pedido ${id} enviado. Sube tu comprobante de pago para confirmarlo.`)
    nav(`/pedido/${id}`)
  }
  return (
    <section className="sec sec-claro angosto">
      <Tit nivel={1} className="titulo">Confirmar pedido</Tit>
      <form className="form-grid" onSubmit={enviar} noValidate>
        <div className="panel">
          <Tit nivel={3}>Entrega</Tit>
          <div className="seg">{['Recojo', 'Domicilio'].map(x => <button type="button" key={x} className={tipo === x ? 'on' : ''} onClick={() => setTipo(x)}>{x === 'Recojo' ? 'Retiro en tienda' : 'A domicilio'}</button>)}</div>
          {tipo === 'Domicilio' && <>
            <Campo t="Zona de entrega" error={err.z}><select value={zona} onChange={e => setZona(e.target.value)}><option value="">Elige tu zona</option>{zonas.map(x => <option key={x.id} value={x.id}>{x.nombre} · {bs(x.costo)} · ~{x.minutos} min</option>)}</select></Campo>
            <Campo t="Dirección de entrega" error={err.d}><input value={dir} onChange={e => setDir(e.target.value)} /></Campo>
          </>}
          <div className="campo"><span>Fecha</span><div className="chips">{fechas.map(x => <button type="button" key={x} className={f === x ? 'on' : ''} onClick={() => { setF(x); setH('') }}>{fecha(x)}</button>)}</div>{err.f && <small className="error">{err.f}</small>}</div>
          <div className="campo"><span>Hora</span>
            {!f ? <p className="aviso-caja">Elige primero una fecha para ver las horas disponibles.</p> : <div className="chips">{horas.map(x => <button type="button" key={x} className={h === x ? 'on' : ''} onClick={() => setH(x)}>{x}</button>)}</div>}
            {err.h && <small className="error">{err.h}</small>}</div>
          <Campo t="Método de pago del anticipo"><select value={metodo} onChange={e => setMetodo(e.target.value)}>{cfg.metodosPago.map(m => <option key={m}>{m}</option>)}</select></Campo>
          <Campo t="Notas para tu pedido (opcional)"><textarea rows="2" value={notas} onChange={e => setNotas(e.target.value)} /></Campo>
        </div>
        <div className="panel resumen">
          <Tit nivel={3}>Resumen</Tit>
          <ul>{items.map((i, k) => <li key={k}><span>{i.cant} × {i.nombre} <small>({i.pres})</small></span><b>{bs(i.precio * i.cant)}</b></li>)}</ul>
          <PromoCliente cliente={cli} aplicada={mp} />
          <p className="fila"><span>Subtotal</span><b>{bs(subtotal)}</b></p>
          {descuento > 0 && <p className="fila"><span>Promoción {mp.promo.titulo} (−{mp.promo.descuentoPct}%)</span><b>-{bs(descuento)}</b></p>}
          {tipo === 'Domicilio' && <p className="fila"><span>Envío</span><b>{z ? (envio ? bs(envio) : 'Gratis') : '—'}</b></p>}
          <p className="fila total"><span>Total</span><strong>{bs(total)}</strong></p>
          <p className="fila"><span>Anticipo ({cfg.anticipoPct}%)</span><b>{bs(anticipo)}</b></p>
          <p className="fila"><span>Saldo al recibir</span><b>{bs(total - anticipo)}</b></p>
          <p className="muted">Al enviar, verás cómo pagar el anticipo y podrás subir tu comprobante. Tu pedido se confirma cuando lo verifiquemos.</p>
          <button className="btn">Enviar pedido</button>
        </div>
      </form>
    </section>
  )
}
