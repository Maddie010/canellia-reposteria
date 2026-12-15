import { useState } from 'react'
import { Link } from 'react-router-dom'
import Ic from './Icons.jsx'
import { Logo } from './Marca.jsx'
import { Modal } from './Ui.jsx'
import { setT, useT } from '../lib/db.js'
import { useI18n, useUi } from '../lib/ctx.js'
import { esEmail } from '../lib/util.js'
import Tit from './Tit.jsx'

export default function Footer() {
  const { t } = useI18n()
  const { aviso } = useUi()
  const cfg = useT('config')
  const [pol, setPol] = useState(null)
  const [nom, setNom] = useState('')
  const [mail, setMail] = useState('')
  const [err, setErr] = useState('')
  const POL = {
    'Política de entrega': 'Entregamos en La Paz y zona sur. El costo del domicilio se confirma al aceptar el pedido. Los retiros en tienda se coordinan en la fecha y hora elegidas.',
    'Política de cancelación': cfg.politicaCancelacion,
    'Términos y condiciones': 'Los pedidos quedan confirmados al registrar el anticipo. Los precios están expresados en bolivianos (Bs). Las imágenes son referenciales.',
    'Privacidad': 'Usamos tus datos solo para gestionar tus pedidos y comunicarnos contigo. No los compartimos con terceros.',
  }
  function suscribir(e) {
    e.preventDefault()
    if (nom.trim().length < 2) return setErr('Escribe tu nombre.')
    if (!esEmail(mail)) return setErr('Escribe un correo válido.')
    setT('newsletter', n => [...n, { nombre: nom, email: mail }])
    setErr(''); setNom(''); setMail(''); aviso('¡Gracias! Ya eres parte de la comunidad CANELLIA.')
  }
  return (
    <>
      <section className="news">
        <Tit nivel={2} className="script" n="mail">{t('news_t')}</Tit>
        <p>{t('news_p')}</p>
        <form onSubmit={suscribir} className="news-form">
          <input placeholder="Nombre" value={nom} onChange={e => setNom(e.target.value)} aria-label="Nombre" />
          <input placeholder="correo@ejemplo.com" value={mail} onChange={e => setMail(e.target.value)} aria-label="Correo electrónico" />
          <button className="btn">{t('suscribir')}</button>
        </form>
        {err && <p className="error" role="alert">{err}</p>}
      </section>
      <footer className="foot">
        <div className="foot-grid">
          <div><Tit nivel={4} n="phone">{t('f_contactanos')}</Tit><p>{cfg.telefono}</p><p>{cfg.correo}</p><p>{cfg.horarios}</p></div>
          <div><Tit nivel={4} n="cake">{t('f_sobre')}</Tit><Link to="/nosotros">Nuestra historia</Link><Link to="/nosotros">Equipo</Link><Link to="/nosotros">Especialidades</Link></div>
          <div><Tit nivel={4} n="star">{t('f_celebraciones')}</Tit>{['Cumpleaños', 'Bodas', 'Bautizos', 'Día de la Madre', 'Todos Santos', 'Navidad'].map(c => <p key={c}>{c}</p>)}</div>
          <div><Tit nivel={4} n="shield">{t('f_servicio')}</Tit>{Object.keys(POL).map(k => <button key={k} className="enlace" onClick={() => setPol(k)}>{k}</button>)}<Link to="/contacto">Preguntas frecuentes</Link></div>
        </div>
        <div className="foot-redes">
          <Tit nivel={4} n="heart">{t('f_siguenos')}</Tit>
          <div>{[['instagram', cfg.redes.instagram], ['facebook', cfg.redes.facebook], ['tiktok', cfg.redes.tiktok], ['whatsapp', `https://wa.me/${cfg.whatsapp}`]].map(([n, h]) => <a key={n} href={h} target="_blank" rel="noreferrer" aria-label={n}><Ic n={n} /></a>)}</div>
        </div>
        <div className="foot-base"><Logo size={38} /><span className="script">{cfg.nombre}</span><small>EST&apos;D 1996 · © {new Date().getFullYear()} {cfg.nombre}. Todos los derechos reservados.</small></div>
      </footer>
      {pol && <Modal titulo={pol} onClose={() => setPol(null)} ancho={480}><p>{POL[pol]}</p></Modal>}
    </>
  )
}
