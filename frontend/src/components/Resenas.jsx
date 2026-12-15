import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Campo } from './Ui.jsx'
import { setT, useT } from '../lib/db.js'
import { useAuth, useUi } from '../lib/ctx.js'
import { estrellas, fecha, hoy, uid } from '../lib/util.js'
import Tit from './Tit.jsx'

// Valoraciones y reseñas: solo opinan clientes con un pedido entregado que incluya el producto; el administrador las modera.
export default function Resenas({ p }) {
  const { user } = useAuth()
  const { aviso } = useUi()
  const todas = useT('resenas')
  const pedidos = useT('pedidos')
  const pub = todas.filter(r => r.productoId === p.id && r.estado === 'Publicada')
  const prom = pub.length ? pub.reduce((s, r) => s + r.estrellas, 0) / pub.length : 0
  const compro = !!user && user.rol === 'cliente' && pedidos.some(o => o.clienteId === user.clienteId && o.estado === 'Entregado' && o.items.some(i => i.pid === p.id))
  const yaOpino = !!user && todas.some(r => r.productoId === p.id && r.usuarioId === user.id)
  const [est, setEst] = useState(5)
  const [texto, setTexto] = useState('')
  const [err, setErr] = useState('')
  function enviar(e) {
    e.preventDefault()
    if (texto.trim().length < 10) return setErr('Cuéntanos un poco más (mínimo 10 caracteres).')
    setT('resenas', l => [{ id: uid('rs'), productoId: p.id, usuarioId: user.id, nombre: user.nombre.split(' ')[0], estrellas: est, texto, estado: 'Pendiente', fecha: hoy() }, ...l])
    setTexto(''); setErr(''); aviso('¡Gracias! Tu reseña se publicará cuando la revisemos.')
  }
  return (
    <section className="sec sec-claro angosto" id="resenas">
      <Tit nivel={2} className="titulo">Valoraciones y reseñas</Tit>
      <p className="centro">{pub.length ? <><b className="estrellas">{estrellas(prom)}</b> {prom.toFixed(1)} de 5 · {pub.length} reseña{pub.length > 1 ? 's' : ''}</> : 'Aún no hay reseñas de este producto.'}</p>
      <div className="opiniones">{pub.map(r => <blockquote key={r.id}><p><span className="estrellas">{estrellas(r.estrellas)}</span> {r.texto}</p><footer>{r.nombre} · {fecha(r.fecha)}</footer></blockquote>)}</div>
      {compro && !yaOpino && (
        <form className="panel" onSubmit={enviar} noValidate>
          <Tit nivel={3}>Escribe tu reseña</Tit>
          <div className="campo"><span>Tu valoración</span><div className="chips">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} className={est === n ? 'on' : ''} onClick={() => setEst(n)} aria-label={`${n} estrellas`}>{n} ★</button>)}</div></div>
          <Campo t="Tu opinión" error={err}><textarea rows="3" value={texto} onChange={e => setTexto(e.target.value)} /></Campo>
          <button className="btn">Enviar reseña</button>
        </form>
      )}
      {yaOpino && <p className="aviso-caja">Ya enviaste tu reseña de este producto. ¡Gracias!</p>}
      {!user && <p className="centro muted">Inicia sesión para valorar productos que ya recibiste. <Link to="/login">Entrar</Link></p>}
      {user && user.rol === 'cliente' && !compro && !yaOpino && <p className="centro muted">Podrás valorar este producto cuando recibas un pedido que lo incluya.</p>}
    </section>
  )
}
