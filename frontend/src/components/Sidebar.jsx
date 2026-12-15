import { useState } from 'react'
import { Link } from 'react-router-dom'
import Ic from './Icons.jsx'
import { Foto, Logo } from './Marca.jsx'
import { useAuth, useI18n } from '../lib/ctx.js'
import { useT } from '../lib/db.js'
import { IDIOMAS } from '../data/i18n.js'
import { imgUrl } from '../data/catalogo.js'

function traduccionAutomatica() {
  if (document.getElementById('gt-script')) return
  window.googleTranslateElementInit = () => new window.google.translate.TranslateElement({ pageLanguage: 'es', autoDisplay: false }, 'gt-el')
  const s = document.createElement('script')
  s.id = 'gt-script'
  s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit'
  document.body.appendChild(s)
}

function Item({ to, href, icono, texto, onClick, badge, cerrar }) {
  const cuerpo = <><Ic n={icono} /><span className="sb-txt">{texto}</span>{badge > 0 && <b className="sb-badge">{badge}</b>}</>
  if (to) return <Link className="sb-item" to={to} onClick={cerrar} title={texto}>{cuerpo}</Link>
  if (href) return <a className="sb-item" href={href} target="_blank" rel="noreferrer" title={texto}>{cuerpo}</a>
  return <button className="sb-item" onClick={onClick} title={texto}>{cuerpo}</button>
}

// Barra lateral de vidrio: se abre al pasar el mouse, sin necesidad de clic, y muestra los títulos.
export default function Sidebar({ cerrar }) {
  const { t, lang, setLang } = useI18n()
  const { user, esAdmin, logout } = useAuth()
  const cfg = useT('config')
  const notis = useT('notificaciones')
  const [idioma, setIdioma] = useState(false)
  const sinLeer = user ? notis.filter(n => n.usuarioId === user.id && !n.leida).length : 0
  return (
    <aside className="sb" aria-label="Menú lateral">
      <div className="sb-inner">
        <Link className="sb-logo" to="/" onClick={cerrar} aria-label="CANELLIA, inicio"><Logo size={44} /></Link>
        <div className="sb-pastel"><Foto src={imgUrl('1587668178277-295251f900ce')} alt="Pastelito" /></div>
        <hr />
        {user ? (
          <>
            <Item cerrar={cerrar} to="/perfil" icono="user" texto={t('perfil')} />
            {!esAdmin && <Item cerrar={cerrar} to="/mis-pedidos" icono="file" texto={t('nav_pedidos')} />}
            <Item cerrar={cerrar} to="/notificaciones" icono="bell" texto={t('notificaciones')} badge={sinLeer} />
            {esAdmin && <Item cerrar={cerrar} to="/admin" icono="settings" texto={t('panel')} />}
            <Item icono="logout" texto={t('salir')} onClick={() => { logout(); cerrar?.() }} />
          </>
        ) : <Item cerrar={cerrar} to="/login" icono="user" texto={t('entrar')} />}
        <hr />
        <div className="sb-redes">
          {[['instagram', cfg.redes.instagram, 'Instagram'], ['facebook', cfg.redes.facebook, 'Facebook'], ['tiktok', cfg.redes.tiktok, 'TikTok'], ['whatsapp', `https://wa.me/${cfg.whatsapp}`, 'WhatsApp']].map(([n, h, l]) => <a key={n} className="sb-red" href={h} target="_blank" rel="noreferrer" aria-label={l} title={l}><Ic n={n} /></a>)}
        </div>
        <hr />
        <Item cerrar={cerrar} to="/comentarios" icono="chat" texto={t('comentarios')} />
        <Item cerrar={cerrar} to="/sugerencias" icono="bulb" texto={t('sugerencias')} />
        <hr />
        <Item cerrar={cerrar} icono="globe" texto={`${t('idioma')} · ${IDIOMAS.find(i => i.c === lang)?.f}`} onClick={() => setIdioma(v => !v)} />
        {idioma && (
          <div className="sb-idiomas">
            {IDIOMAS.map(i => <button key={i.c} className={lang === i.c ? 'on' : ''} onClick={() => { setLang(i.c); setIdioma(false) }}><span>{i.f}</span><span className="sb-txt">{i.n}</span></button>)}
            <button onClick={traduccionAutomatica}><span>🌐</span><span className="sb-txt">Otro idioma (traducción automática)</span></button>
            <div id="gt-el" />
          </div>
        )}
        <div className="sb-usuario">
          {user ? (
            <Link className="sb-ucard" to="/perfil" onClick={cerrar} title={`${user.nombre} · ${user.email}`}>
              <span className="avatar grande">{user.nombre[0]}</span>
              <span className="sb-txt"><b>{user.nombre}</b><small>{user.email}</small><em>{esAdmin ? 'Administrador' : 'Cliente'}</em></span>
            </Link>
          ) : (
            <Link className="sb-ucard" to="/login" onClick={cerrar} title={t('entrar')}>
              <span className="avatar grande"><Ic n="user" /></span>
              <span className="sb-txt"><b>Invitado</b><small>{t('entrar')} para ver tus pedidos</small></span>
            </Link>
          )}
        </div>
      </div>
    </aside>
  )
}
