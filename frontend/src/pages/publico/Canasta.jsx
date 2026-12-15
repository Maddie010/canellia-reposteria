import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Campo, Pasos } from '../../components/Ui.jsx'
import { Foto } from '../../components/Marca.jsx'
import { getT, notificar, setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { fechasLibres, horasLibres } from '../../lib/agenda.js'
import { precioPres } from '../../lib/carrito.js'
import { ahoraHM, bs, esEmail, fecha, hoy } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

const TAMANOS = [['Pequeña', 6, 35], ['Mediana', 12, 55], ['Grande', 20, 85]]
const ENVOLTURAS = [['Papel kraft y lazo', 0], ['Caja con ventana', 15], ['Cesta de mimbre', 30], ['Cesta premium con tarjeta', 55]]
const CATS = ['cupcakes', 'galletas', 'postres', 'fina', 'tradicionales', 'chocolateria', 'bolleria']
const PASOS = ['Tamaño y envoltura', 'Elige tus postres', 'Dedicatoria', 'Entrega', 'Tus datos']
const VACIO = { tamano: 'Mediana', envoltura: 'Papel kraft y lazo', sel: {}, dedicatoria: '', ocasion: '', fecha: '', hora: '', nombre: '', telefono: '', email: '', notas: '' }

export default function Canasta() {
  const { user, esAdmin } = useAuth()
  const { aviso } = useUi()
  const nav = useNavigate()
  const cfg = useT('config')
  const pedidos = useT('pedidos')
  const clientes = useT('clientes')
  const productos = useT('productos').filter(p => p.activo !== false && !p.eliminado && p.stock > 0 && CATS.includes(p.categoria))
  const cli = clientes.find(c => c.id === user?.clienteId)
  const [d, setD] = useState(() => ({ ...VACIO, ...(getT('borradorCanasta') || {}) }))
  const [paso, setPaso] = useState(0)
  const [err, setErr] = useState({})
  const set = (k, v) => setD(x => ({ ...x, [k]: v }))
  const tam = TAMANOS.find(t => t[0] === d.tamano) || TAMANOS[1]
  const cupo = tam[1]
  const elegidos = productos.filter(p => d.sel[p.id] > 0)
  const total = elegidos.reduce((s, p) => s + d.sel[p.id], 0)
  const base = tam[2] + (ENVOLTURAS.find(e => e[0] === d.envoltura)?.[1] || 0)
  const subPostres = elegidos.reduce((s, p) => s + precioPres(p, 0) * d.sel[p.id], 0)
  const totalBs = base + subPostres
  const fechas = fechasLibres(cfg, pedidos, 10, 2)
  const horas = d.fecha ? horasLibres(d.fecha, pedidos) : []
  const nombre = d.nombre || user?.nombre || '', telefono = d.telefono || user?.telefono || cli?.telefono || '', email = d.email || user?.email || ''
  const mas = (p, n) => setD(x => {
    const act = x.sel[p.id] || 0, sumaOtros = Object.entries(x.sel).reduce((s, [k, v]) => s + (k === p.id ? 0 : v), 0)
    const nuevo = Math.max(0, Math.min(act + n, p.stock, cupo - sumaOtros))
    const sel = { ...x.sel }; nuevo ? sel[p.id] = nuevo : delete sel[p.id]
    return { ...x, sel }
  })

  function validar(p) {
    const e = {}
    if (p === 1 && total < 1) e.sel = 'Elige al menos un postre para tu canasta.'
    if (p === 3) { if (!d.fecha) e.fecha = 'Elige una fecha disponible.'; if (!d.hora) e.hora = 'Elige una hora.' }
    if (p === 4) { if (nombre.trim().length < 3) e.nombre = 'Escribe tu nombre.'; if (!/^\d{7,}$/.test(telefono.replace(/\D/g, ''))) e.telefono = 'Escribe un teléfono válido.'; if (!esEmail(email)) e.email = 'Escribe un correo válido.' }
    setErr(e); return !Object.keys(e).length
  }
  function enviar() {
    if (!validar(4)) return
    const datos = { ...d, nombre, telefono, email }
    if (!user) { setT('borradorCanasta', datos); nav('/login', { state: { from: '/personalizados?tipo=canasta', motivo: 'Para enviar tu canasta inicia sesión o crea tu cuenta. Guardamos tu selección.' } }); return }
    const id = 'CNL-' + (getT('pedidos').length + 1001)
    const items = [
      { pid: 'custom', nombre: `Canasta ${d.tamano.toLowerCase()} con postres`, pres: `${d.envoltura} · ${total} postres`, precio: base, cant: 1 },
      ...elegidos.map(p => ({ pid: p.id, nombre: p.nombre, pres: p.pres[0].n, precio: precioPres(p, 0), cant: d.sel[p.id], img: p.img })),
    ]
    setT('pedidos', p => [{
      id, clienteId: user.clienteId || user.id, clienteNombre: nombre, telefono, tipo: 'Personalizado', items, descuento: 0, promocion: null, pagos: [], estado: 'Pendiente', repartidor: '',
      entrega: { tipo: 'Recojo', direccion: '', fecha: d.fecha, hora: d.hora }, personalizado: { tipo: 'Canasta de postres', ...d, nombre, telefono, email }, creado: hoy() + 'T' + ahoraHM(),
      historial: [{ estado: 'Pendiente', fecha: hoy(), hora: ahoraHM() }], cancelacionSolicitada: false, notas: d.notas,
    }, ...p])
    setT('borradorCanasta', null)
    notificar('u1', `Nueva canasta con postres ${id} de ${nombre}.`)
    aviso('Pedido de canasta enviado. Te confirmaremos los detalles.')
    nav(`/pedido/${id}`)
  }
  return (
    <section className="sec sec-claro personal">
      <Tit nivel={1} className="titulo script">Canasta con postres</Tit>
      <p className="centro muted">Arma una canasta de regalo con tus postres favoritos en {PASOS.length} pasos. <Link to="/personalizados">Volver a opciones</Link></p>
      <Pasos actual={paso} total={PASOS.length} />
      <div className="pers-grid">
        <div className="pers-prev"><div className="estim">
          <Tit nivel={4}>Tu canasta</Tit>
          <p className="fila"><span>Canasta {d.tamano.toLowerCase()} ({cupo} postres)</span><b>{bs(tam[2])}</b></p>
          <p className="fila"><span>{d.envoltura}</span><b>{bs(base - tam[2])}</b></p>
          {elegidos.map(p => <p key={p.id} className="fila"><span>{d.sel[p.id]} × {p.nombre}</span><b>{bs(precioPres(p, 0) * d.sel[p.id])}</b></p>)}
          <p className="fila"><span>Postres elegidos</span><b>{total} / {cupo}</b></p>
          <p className="fila total"><span>Total estimado</span><strong>{bs(totalBs)}</strong></p>
        </div></div>
        <div className="panel">
          <h3>{paso + 1}. {PASOS[paso]}</h3>
          {paso === 0 && <>
            <div className="campo"><span>Tamaño de la canasta</span><div className="chips">{TAMANOS.map(([n, c, p]) => <button type="button" key={n} className={d.tamano === n ? 'on' : ''} onClick={() => setD(x => ({ ...x, tamano: n, sel: {} }))}>{n} · {c} postres · {bs(p)}</button>)}</div></div>
            <div className="campo"><span>Envoltura</span><div className="chips">{ENVOLTURAS.map(([n, p]) => <button type="button" key={n} className={d.envoltura === n ? 'on' : ''} onClick={() => set('envoltura', n)}>{n}{p ? ` · +${bs(p)}` : ''}</button>)}</div></div>
          </>}
          {paso === 1 && <>
            <p className="muted">Elige hasta {cupo} postres. Llevas <b>{total}</b>.</p>
            <div className="canasta-lista">{productos.map(p => (
              <div key={p.id} className={'canasta-item' + (d.sel[p.id] ? ' on' : '')}>
                <Foto src={p.img} alt={p.nombre} />
                <div><b>{p.nombre}</b><small>{bs(precioPres(p, 0))} · {p.pres[0].n}</small></div>
                <div className="cant"><button type="button" aria-label="Quitar uno" onClick={() => mas(p, -1)}>−</button><span>{d.sel[p.id] || 0}</span><button type="button" aria-label="Agregar uno" disabled={total >= cupo} onClick={() => mas(p, 1)}>+</button></div>
              </div>))}</div>
            {err.sel && <small className="error">{err.sel}</small>}
          </>}
          {paso === 2 && <>
            <Campo t="Ocasión (opcional)"><input value={d.ocasion} onChange={e => set('ocasion', e.target.value)} placeholder="Cumpleaños, agradecimiento, aniversario…" /></Campo>
            <Campo t="Mensaje de la tarjeta (opcional)"><input maxLength="60" value={d.dedicatoria} onChange={e => set('dedicatoria', e.target.value)} placeholder="Con cariño, para Ana" /></Campo>
            <Campo t="Notas adicionales"><textarea rows="2" value={d.notas} onChange={e => set('notas', e.target.value)} /></Campo>
          </>}
          {paso === 3 && <>
            <div className="campo"><span>Fecha de entrega</span><div className="chips">{fechas.map(f => <button type="button" key={f} className={d.fecha === f ? 'on' : ''} onClick={() => setD(x => ({ ...x, fecha: f, hora: '' }))}>{fecha(f)}</button>)}</div>{err.fecha && <small className="error">{err.fecha}</small>}</div>
            <div className="campo"><span>Hora de entrega</span>
              {!d.fecha ? <p className="aviso-caja">Elige primero una fecha para ver las horas disponibles.</p> : <div className="chips">{horas.map(h => <button type="button" key={h} className={d.hora === h ? 'on' : ''} onClick={() => set('hora', h)}>{h}</button>)}</div>}
              {err.hora && <small className="error">{err.hora}</small>}</div>
          </>}
          {paso === 4 && <>
            <Campo t="Nombre completo" error={err.nombre}><input value={nombre} onChange={e => set('nombre', e.target.value)} /></Campo>
            <Campo t="Teléfono" error={err.telefono}><input value={telefono} onChange={e => set('telefono', e.target.value)} /></Campo>
            <Campo t="Correo" error={err.email}><input type="email" value={email} onChange={e => set('email', e.target.value)} /></Campo>
            {!user && <p className="muted">Al enviar te pediremos iniciar sesión o crear tu cuenta. Tu selección se guarda.</p>}
          </>}
          <div className="pers-nav">
            <button className="btn btn-sec" disabled={paso === 0} onClick={() => setPaso(paso - 1)}>Atrás</button>
            {paso < PASOS.length - 1 ? <button className="btn" onClick={() => validar(paso) && setPaso(paso + 1)}>Siguiente</button> : (esAdmin ? <Link className="btn" to="/admin/calendario">Registrar pedido desde el panel</Link> : <button className="btn" onClick={enviar}>Enviar pedido</button>)}
          </div>
        </div>
      </div>
    </section>
  )
}
