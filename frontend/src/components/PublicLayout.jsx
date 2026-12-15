import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Ic from './Icons.jsx'
import { Logo } from './Marca.jsx'
import Sidebar from './Sidebar.jsx'
import Footer from './Footer.jsx'
import AgenteChat from './AgenteChat.jsx'
import { useAuth, useI18n } from '../lib/ctx.js'
import { useT } from '../lib/db.js'

const LINKS = [['/', 'nav_inicio'], ['/catalogo', 'nav_catalogo'], ['/personalizados', 'nav_personalizados'], ['/calendario', 'nav_calendario'], ['/nosotros', 'nav_nosotros'], ['/contacto', 'nav_contacto']]

export default function PublicLayout() {
  const { t } = useI18n()
  const { user, esAdmin } = useAuth()
  const carrito = useT('carrito')
  const favs = useT('favoritos')
  const notis = useT('notificaciones')
  const nav = useNavigate()
  const loc = useLocation()
  const [q, setQ] = useState('')
  const [abierto, setAbierto] = useState(false)
  const enHome = loc.pathname === '/'
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => { if (loc.pathname === '/catalogo') setQ(new URLSearchParams(loc.search).get('q') || '') }, [loc.pathname, loc.search])
  const unidades = carrito.reduce((s, i) => s + i.cant, 0)
  const sinLeer = user ? notis.filter(n => n.usuarioId === user.id && !n.leida).length : 0
  return (
    <div className={`pub sb-auto${abierto ? ' abierto' : ''}${esAdmin ? ' vista-admin' : ''}`}>
      <Sidebar cerrar={() => setAbierto(false)} />
      <div className="pub-cuerpo">
        <header className={'hdr' + (enHome ? ' hdr--home' : '')}>
          <Link to="/" className="hdr-marca" aria-label="CANELLIA, inicio"><Logo size={46} /></Link>
          <nav className="hdr-nav" aria-label="Principal">
            {LINKS.map(([to, k]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'on' : '')} onClick={() => setAbierto(false)}>{t(k)}</NavLink>)}
          </nav>
          {!esAdmin && (
            <form className="hdr-buscar" onSubmit={e => { e.preventDefault(); nav(q.trim() ? `/catalogo?q=${encodeURIComponent(q.trim())}` : '/catalogo') }} role="search">
              <Ic n="search" s={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={t('buscar')} aria-label={t('buscar')} />
            </form>
          )}
          <div className="hdr-acc">
            {user ? (esAdmin ? <Link className="btn btn-mini" to="/admin">{t('panel')}</Link> : <Link className="hdr-ic" to="/perfil" aria-label={t('perfil')} title={t('perfil')}><span className="avatar">{user.nombre[0]}</span></Link>)
              : <><Link className="btn btn-mini btn-sec" to="/login">{t('entrar')}</Link><Link className="btn btn-mini hdr-reg" to="/registro">{t('registrarse')}</Link></>}
            {!esAdmin && <Link to="/favoritos" className="hdr-ic" aria-label={t('favoritos')} title={t('favoritos')}><Ic n="heart" />{favs.length > 0 && <b>{favs.length}</b>}</Link>}
            {user && <Link to="/notificaciones" className="hdr-ic" aria-label={t('notificaciones')} title={t('notificaciones')}><Ic n="bell" />{sinLeer > 0 && <b>{sinLeer}</b>}</Link>}
            {!esAdmin && <Link to="/carrito" className="hdr-ic" aria-label={t('carrito')} title={t('carrito')}><Ic n="cart" />{unidades > 0 && <b>{unidades}</b>}</Link>}
          </div>
          <button className="hdr-menu icono" onClick={() => setAbierto(v => !v)} aria-label="Menú"><Ic n={abierto ? 'x' : 'menu'} /></button>
        </header>
        <main><Outlet /></main>
        <Footer />
        {!esAdmin && <AgenteChat />}
      </div>
      {esAdmin && <div className="franja-admin" role="status"><Ic n="eye" s={16} /><span>Vista de administrador: así ve el sitio un cliente.</span><Link to="/admin">Volver al panel</Link></div>}
    </div>
  )
}
