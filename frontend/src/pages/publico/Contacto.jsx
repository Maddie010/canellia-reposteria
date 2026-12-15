import { useState } from 'react'
import { Campo } from '../../components/Ui.jsx'
import { Mapa } from '../../components/Marca.jsx'
import Ic from '../../components/Icons.jsx'
import { setT, useT } from '../../lib/db.js'
import { useUi } from '../../lib/ctx.js'
import { esEmail, hoy, uid } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

export default function Contacto() {
  const cfg = useT('config')
  const faq = useT('faq').filter(f => f.activo !== false && !f.eliminado)
  const { aviso } = useUi()
  const [f, setF] = useState({ nombre: '', email: '', mensaje: '' })
  const [err, setErr] = useState({})
  function enviar(e) {
    e.preventDefault()
    const er = {}
    if (f.nombre.trim().length < 2) er.nombre = 'Escribe tu nombre.'
    if (!esEmail(f.email)) er.email = 'Escribe un correo válido.'
    if (f.mensaje.trim().length < 10) er.mensaje = 'Escribe tu mensaje (mínimo 10 caracteres).'
    setErr(er)
    if (Object.keys(er).length) return
    setT('mensajes', m => [{ id: uid('ms'), ...f, fecha: hoy(), estado: 'Nuevo', respuesta: '' }, ...m])
    setF({ nombre: '', email: '', mensaje: '' }); aviso('Mensaje enviado. Te responderemos pronto.')
  }
  return (
    <section className="sec sec-claro">
      <Tit nivel={1} className="titulo script">Contacto</Tit>
      <div className="contacto-grid">
        <div>
          <ul className="info-lista">
            <li><Ic n="pin" /><span>{cfg.direccion}</span></li><li><Ic n="phone" /><span>{cfg.telefono}</span></li>
            <li><Ic n="whatsapp" /><a href={`https://wa.me/${cfg.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a></li>
            <li><Ic n="mail" /><span>{cfg.correo}</span></li><li><Ic n="clock" /><span>{cfg.horarios}</span></li>
            <li className="redes">{[['instagram', cfg.redes.instagram], ['facebook', cfg.redes.facebook], ['tiktok', cfg.redes.tiktok]].map(([n, h]) => <a key={n} href={h} target="_blank" rel="noreferrer" aria-label={n}><Ic n={n} /></a>)}</li>
          </ul>
          <Mapa lat={cfg.lat} lng={cfg.lng} />
        </div>
        <form className="panel" onSubmit={enviar} noValidate>
          <Tit nivel={3}>Escríbenos</Tit>
          <Campo t="Nombre" error={err.nombre}><input value={f.nombre} onChange={e => setF({ ...f, nombre: e.target.value })} /></Campo>
          <Campo t="Correo" error={err.email}><input type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Campo>
          <Campo t="Mensaje" error={err.mensaje}><textarea rows="4" value={f.mensaje} onChange={e => setF({ ...f, mensaje: e.target.value })} /></Campo>
          <button className="btn">Enviar mensaje</button>
        </form>
      </div>
      <Tit nivel={2} className="titulo" id="faq">Preguntas frecuentes</Tit>
      <div className="faq">{faq.map(q => <details key={q.id}><summary>{q.pregunta}</summary><p>{q.respuesta}</p></details>)}</div>
    </section>
  )
}
