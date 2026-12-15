import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Campo, Pasos } from '../../components/Ui.jsx'
import { getT, notificar, setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { fechasLibres, horasLibres } from '../../lib/agenda.js'
import { mejorPromo, usosPrevios } from '../../lib/promos.js'
import { ahoraHM, bs, esEmail, fecha, hoy } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'
import Canasta from './Canasta.jsx'

const EVENTOS = ['Cumpleaños', 'Boda', 'Bautizo', 'Aniversario', 'Quince años', 'Baby shower', 'Graduación', 'Día de la Madre', 'Otro']
const FORMAS = [['Redonda', 0], ['Cuadrada', 15], ['Corazón', 30]]
const SABORES = [['Vainilla', 0], ['Chocolate', 0], ['Red Velvet', 20], ['Tres leches', 15], ['Zanahoria', 10], ['Limón', 10]]
const RELLENOS = [['Dulce de leche', 0], ['Crema pastelera', 0], ['Frutillas con crema', 25], ['Ganache de chocolate', 25], ['Queso crema', 20]]
const COBERTURAS = [['Crema de mantequilla', 0, '#f6c9d3'], ['Ganache de chocolate', 40, '#5a3a2a'], ['Fondant blanco', 80, '#fff7f3'], ['Fondant rosa', 80, '#f2a9bb']]
const DECOS = [['Sencilla', 0], ['Flores de azúcar', 60], ['Figuras modeladas', 120], ['Temática completa', 180]]
const PASOS = ['Evento y tamaño', 'Sabor y relleno', 'Cobertura y decoración', 'Detalles', 'Entrega', 'Tus datos']
const VACIO = { evento: 'Cumpleaños', porciones: 15, pisos: 1, forma: 'Redonda', sabor: 'Vainilla', relleno: 'Dulce de leche', cobertura: 'Crema de mantequilla', decoracion: 'Sencilla', tematica: '', imagen: '', dedicatoria: '', fecha: '', hora: '', nombre: '', telefono: '', email: '', notas: '' }
const extra = (lista, v) => lista.find(x => x[0] === v)?.[1] || 0

function estimar(d) {
  const lineas = [
    ['Base (' + d.porciones + ' porciones)', d.porciones * 9], ['Pisos adicionales', (d.pisos - 1) * 60], ['Forma ' + d.forma.toLowerCase(), extra(FORMAS, d.forma)],
    ['Sabor ' + d.sabor, extra(SABORES, d.sabor)], ['Relleno', extra(RELLENOS, d.relleno)], ['Cobertura', extra(COBERTURAS, d.cobertura)], ['Decoración ' + d.decoracion.toLowerCase(), extra(DECOS, d.decoracion)],
  ].filter(l => l[1] > 0)
  return { lineas, total: lineas.reduce((s, l) => s + l[1], 0) }
}

function Lista({ k, lista, d, set }) {
  return <div className="chips">{lista.map(x => <button type="button" key={x[0]} className={d[k] === x[0] ? 'on' : ''} onClick={() => set(k, x[0])}>{x[0]}{x[1] > 0 && <small> +{x[1]}</small>}</button>)}</div>
}

function Vista({ d }) {
  const col = COBERTURAS.find(c => c[0] === d.cobertura)?.[2]
  return (
    <div className="prev" aria-label="Vista previa de tu torta">
      <div className="prev-torta">
        {Array.from({ length: d.pisos }, (_, i) => (
          <div key={i} className={'piso ' + d.forma.toLowerCase()} style={{ width: 240 - i * 55, background: col }}>
            {i === d.pisos - 1 && d.dedicatoria && <span className="script">{d.dedicatoria.slice(0, 24)}</span>}
          </div>
        ))}
        <div className="prev-plato" />
      </div>
      <p><b>{d.evento}</b> · {d.porciones} porciones · {d.pisos} {d.pisos === 1 ? 'piso' : 'pisos'}</p>
      <p className="muted">{d.sabor} con {d.relleno.toLowerCase()}</p>
    </div>
  )
}

function TortaPersonalizada() {
  const { user, esAdmin } = useAuth()
  const { aviso } = useUi()
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const cfg = useT('config')
  const pedidos = useT('pedidos')
  const clientes = useT('clientes')
  const cli = clientes.find(c => c.id === user?.clienteId)
  const [d, setD] = useState(() => ({ ...VACIO, ...(getT('borrador') || {}), ...(sp.get('fecha') ? { fecha: sp.get('fecha') } : {}) }))
  const [paso, setPaso] = useState(0)
  const [err, setErr] = useState({})
  const set = (k, v) => setD(x => ({ ...x, [k]: v }))
  const est = estimar(d)
  const promos = useT('promociones')
  const ventas = useT('ventas')
  const mp = mejorPromo(cli, promos, usosPrevios(pedidos, ventas), est.total, hoy())
  const fechas = fechasLibres(cfg, pedidos, 10)
  const horas = d.fecha ? horasLibres(d.fecha, pedidos) : []
  const nombre = d.nombre || user?.nombre || '', telefono = d.telefono || user?.telefono || cli?.telefono || '', email = d.email || user?.email || ''

  function validar(p) {
    const e = {}
    if (p === 4) { if (!d.fecha) e.fecha = 'Elige una fecha disponible.'; if (!d.hora) e.hora = 'Elige una hora.' }
    if (p === 5) { if (nombre.trim().length < 3) e.nombre = 'Escribe tu nombre.'; if (!/^\d{7,}$/.test(telefono.replace(/\D/g, ''))) e.telefono = 'Escribe un teléfono válido.'; if (!esEmail(email)) e.email = 'Escribe un correo válido.' }
    setErr(e); return !Object.keys(e).length
  }
  function enviar() {
    if (!validar(5)) return
    const datos = { ...d, nombre, telefono, email }
    if (!user) { setT('borrador', datos); nav('/login', { state: { from: '/personalizados', motivo: 'Para enviar tu solicitud inicia sesión o crea tu cuenta. Guardamos tu diseño.' } }); return }
    const id = 'CNL-' + (getT('pedidos').length + 1001)
    setT('pedidos', p => [{
      id, clienteId: user.clienteId || user.id, clienteNombre: nombre, telefono, tipo: 'Personalizado',
      items: [{ pid: 'custom', nombre: `Torta de ${d.evento.toLowerCase()}`, pres: `${d.porciones} porciones · ${d.pisos} pisos`, precio: est.total, cant: 1 }], descuento: mp ? mp.descuento : 0, promocion: mp ? mp.registro : null, pagos: [], estado: 'Pendiente', repartidor: '',
      entrega: { tipo: 'Recojo', direccion: '', fecha: d.fecha, hora: d.hora }, personalizado: { ...d }, creado: hoy() + 'T' + ahoraHM(),
      historial: [{ estado: 'Pendiente', fecha: hoy(), hora: ahoraHM() }], cancelacionSolicitada: false, notas: d.notas,
    }, ...p])
    setT('borrador', null)
    notificar('u1', `Solicitud de torta personalizada ${id} de ${nombre}.`)
    aviso('Solicitud enviada. Te confirmaremos precio y detalles.')
    nav(`/pedido/${id}`)
  }
  return (
    <section className="sec sec-claro personal">
      <Tit nivel={1} className="titulo script">Tu torta, a tu manera</Tit>
      <p className="centro muted">Diseña tu torta en {PASOS.length} pasos. El precio es una estimación; lo confirmamos contigo.</p>
      <Pasos actual={paso} total={PASOS.length} />
      <div className="pers-grid">
        <div className="pers-prev"><Vista d={d} /><div className="estim"><Tit nivel={4}>Estimación</Tit>{est.lineas.map(l => <p key={l[0]} className="fila"><span>{l[0]}</span><b>{bs(l[1])}</b></p>)}{mp && <p className="fila"><span>Promoción {mp.promo.titulo} (−{mp.promo.descuentoPct}%)</span><b>-{bs(mp.descuento)}</b></p>}<p className="fila total"><span>Total estimado</span><strong>{bs(est.total - (mp ? mp.descuento : 0))}</strong></p></div></div>
        <div className="panel">
          <h3>{paso + 1}. {PASOS[paso]}</h3>
          {paso === 0 && <>
            <Campo t="Tipo de evento"><select value={d.evento} onChange={e => set('evento', e.target.value)}>{EVENTOS.map(x => <option key={x}>{x}</option>)}</select></Campo>
            <Campo t={`Porciones: ${d.porciones}`}><input type="range" min="8" max="80" step="1" value={d.porciones} onChange={e => set('porciones', +e.target.value)} /></Campo>
            <Campo t="Número de pisos"><div className="seg">{[1, 2, 3].map(n => <button type="button" key={n} className={d.pisos === n ? 'on' : ''} onClick={() => set('pisos', n)}>{n}</button>)}</div></Campo>
            <div className="campo"><span>Forma</span><Lista d={d} set={set} k="forma" lista={FORMAS} /></div>
          </>}
          {paso === 1 && <>
            <div className="campo"><span>Sabor del bizcocho</span><Lista d={d} set={set} k="sabor" lista={SABORES} /></div>
            <div className="campo"><span>Relleno</span><Lista d={d} set={set} k="relleno" lista={RELLENOS} /></div>
          </>}
          {paso === 2 && <>
            <div className="campo"><span>Cobertura</span><Lista d={d} set={set} k="cobertura" lista={COBERTURAS} /></div>
            <div className="campo"><span>Decoración</span><Lista d={d} set={set} k="decoracion" lista={DECOS} /></div>
            <Campo t="Temática o colores (opcional)"><input value={d.tematica} onChange={e => set('tematica', e.target.value)} placeholder="Ej.: unicornios, rosa y dorado" /></Campo>
          </>}
          {paso === 3 && <>
            <Campo t="Imagen de referencia (enlace, opcional)" ayuda="Pega el enlace de una foto que te inspire."><input type="url" value={d.imagen} onChange={e => set('imagen', e.target.value)} placeholder="https://…" /></Campo>
            <Campo t="Dedicatoria (opcional)"><input maxLength="40" value={d.dedicatoria} onChange={e => set('dedicatoria', e.target.value)} placeholder="Feliz cumpleaños, Ana" /></Campo>
            <Campo t="Notas adicionales"><textarea rows="2" value={d.notas} onChange={e => set('notas', e.target.value)} /></Campo>
          </>}
          {paso === 4 && <>
            <p className="muted">Las tortas personalizadas se reservan con {cfg.anticipacionDias} días de anticipación.</p>
            <div className="campo"><span>Fecha de entrega</span><div className="chips">{fechas.map(f => <button type="button" key={f} className={d.fecha === f ? 'on' : ''} onClick={() => setD(x => ({ ...x, fecha: f, hora: '' }))}>{fecha(f)}</button>)}</div>{err.fecha && <small className="error">{err.fecha}</small>}</div>
            <div className="campo"><span>Hora de entrega</span>
              {!d.fecha ? <p className="aviso-caja">Elige primero una fecha para ver las horas disponibles.</p> : <div className="chips">{horas.map(h => <button type="button" key={h} className={d.hora === h ? 'on' : ''} onClick={() => set('hora', h)}>{h}</button>)}</div>}
              {err.hora && <small className="error">{err.hora}</small>}</div>
          </>}
          {paso === 5 && <>
            <Campo t="Nombre completo" error={err.nombre}><input value={nombre} onChange={e => set('nombre', e.target.value)} /></Campo>
            <Campo t="Teléfono" error={err.telefono}><input value={telefono} onChange={e => set('telefono', e.target.value)} /></Campo>
            <Campo t="Correo" error={err.email}><input type="email" value={email} onChange={e => set('email', e.target.value)} /></Campo>
            {!user && <p className="muted">Al enviar la solicitud te pediremos iniciar sesión o crear tu cuenta. Tu diseño se guarda.</p>}
          </>}
          <div className="pers-nav">
            <button className="btn btn-sec" disabled={paso === 0} onClick={() => setPaso(paso - 1)}>Atrás</button>
            {paso < PASOS.length - 1 ? <button className="btn" onClick={() => validar(paso) && setPaso(paso + 1)}>Siguiente</button> : (esAdmin ? <Link className="btn" to="/admin/calendario">Registrar pedido desde el panel</Link> : <button className="btn" onClick={enviar}>Enviar solicitud</button>)}
          </div>
        </div>
      </div>
    </section>
  )
}

// Página única de "Pedido personalizado": elige entre torta o canasta con postres.
export default function Personalizados() {
  const [sp] = useSearchParams()
  const tipo = sp.get('tipo')
  const hayBorrador = !!sp.get('fecha') || (getT('borrador') && !Array.isArray(getT('borrador')))
  if (tipo === 'canasta') return <Canasta />
  if (tipo === 'torta' || hayBorrador) return <TortaPersonalizada />
  return (
    <section className="sec sec-claro personal">
      <Tit nivel={1} className="titulo script">Pedido personalizado</Tit>
      <p className="centro muted">¿Qué quieres que preparemos para ti?</p>
      <div className="pers-opciones">
        <Link className="pers-op" to="/personalizados?tipo=torta"><span className="pers-op-ic">🎂</span><h3>Pedir una torta</h3><p>Diseña tu torta: sabor, relleno, cobertura y decoración.</p><span className="btn">Diseñar mi torta</span></Link>
        <Link className="pers-op" to="/personalizados?tipo=canasta"><span className="pers-op-ic">🧺</span><h3>Canasta con postres</h3><p>Una canasta de regalo con cupcakes, galletas y postres a tu elección.</p><span className="btn">Armar mi canasta</span></Link>
      </div>
    </section>
  )
}
