import { useState } from 'react'
import { Campo } from '../../components/Ui.jsx'
import { setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { fecha, hoy, uid } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

function Opinion({ tabla, titulo, intro, ejemplo }) {
  const { user } = useAuth()
  const { aviso } = useUi()
  const lista = useT(tabla).filter(x => !x.eliminado && x.aprobado)
  const [nombre, setNombre] = useState(user?.nombre.split(' ')[0] || '')
  const [texto, setTexto] = useState('')
  const [err, setErr] = useState({})
  function enviar(e) {
    e.preventDefault()
    const er = {}
    if (nombre.trim().length < 2) er.nombre = 'Escribe tu nombre.'
    if (texto.trim().length < 10) er.texto = 'Cuéntanos un poco más (mínimo 10 caracteres).'
    setErr(er)
    if (Object.keys(er).length) return
    setT(tabla, l => [{ id: uid('o'), nombre, texto, fecha: hoy(), aprobado: true, eliminado: false, activo: true }, ...l])
    setTexto(''); aviso('¡Gracias! Tu mensaje ya está publicado.')
  }
  return (
    <section className="sec sec-claro angosto">
      <Tit nivel={1} className="titulo script">{titulo}</Tit>
      <p className="centro muted">{intro}</p>
      <form className="panel" onSubmit={enviar} noValidate>
        <Campo t="Tu nombre" error={err.nombre}><input value={nombre} onChange={e => setNombre(e.target.value)} /></Campo>
        <Campo t="Tu mensaje" error={err.texto}><textarea rows="3" value={texto} onChange={e => setTexto(e.target.value)} placeholder={ejemplo} /></Campo>
        <button className="btn">Publicar</button>
      </form>
      <div className="opiniones">{lista.map(o => <blockquote key={o.id}><p>{o.texto}</p><footer>{o.nombre} · {fecha(o.fecha)}</footer></blockquote>)}</div>
    </section>
  )
}
export const Comentarios = () => <Opinion tabla="comentarios" titulo="Comentarios" intro="Cuéntanos cómo fue tu experiencia con CANELLIA." ejemplo="La torta llegó puntual y estaba deliciosa…" />
export const Sugerencias = () => <Opinion tabla="sugerencias" titulo="Sugerencias" intro="¿Qué sabor o servicio te gustaría ver en CANELLIA?" ejemplo="Me encantaría una torta sin gluten…" />
