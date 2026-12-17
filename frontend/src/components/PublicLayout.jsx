import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Ic from './Icons.jsx'
import { Logo } from './Marca.jsx'
import Sidebar from './Sidebar.jsx'
import Footer from './Footer.jsx'
import { useAuth } from '../lib/ctx.js'
import Perfil from './Perfil.jsx'

export const LINKS = [['/', 'Inicio'], ['/catalogo', 'Catálogo'], ['/nosotros', 'Nosotros']]

export default function PublicLayout() {
  const { user, esAdmin } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const [q, setQ] = useState('')
  const [abierto, setAbierto] = useState(false)
  const [perfil, setPerfil] = useState(false)
  const enHome = loc.pathname === '/'
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => { if (loc.pathname === '/catalogo') setQ(new URLSearchParams(loc.search).get('q') || '') }, [loc.pathname, loc.search])
  return (
    <div className={`pub sb-auto${abierto ? ' abierto' : ''}${esAdmin ? ' vista-admin' : ''}`}>
      <Sidebar cerrar={() => { setAbierto(false); document.activeElement?.blur() }} />
      {abierto && <button className="sb-velo" aria-label="Cerrar menú" onClick={() => setAbierto(false)} />}
      <div className="pub-cuerpo">
        <header className={'hdr' + (enHome ? ' hdr--home' : '')}>
          <Link to="/" className="hdr-marca" aria-label="CANELLIA, inicio"><Logo size={46} /></Link>
          <nav className="hdr-nav" aria-label="Principal">
            {LINKS.map(([to, k]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'on' : '')} onClick={() => setAbierto(false)}>{k}</NavLink>)}
          </nav>
          {!esAdmin && (
            <form className="hdr-buscar" onSubmit={e => { e.preventDefault(); nav(q.trim() ? `/catalogo?q=${encodeURIComponent(q.trim())}` : '/catalogo') }} role="search">
              <Ic n="search" s={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={'Buscar productos'} aria-label={'Buscar productos'} />
            </form>
          )}
          <div className="hdr-acc">
            {user ? (esAdmin ? <Link className="btn btn-mini" to="/admin">Panel</Link> : <button type="button" className="avatar" title="Mi perfil" aria-label="Mi perfil" style={{ border: 0, cursor: 'pointer' }} onClick={() => setPerfil(true)}>{user.nombre[0]}</button>)
              : <><Link className="btn btn-mini btn-sec" to="/login">Iniciar sesión</Link><Link className="btn btn-mini hdr-reg" to="/registro">Registrarse</Link></>}
          </div>
          <button className="hdr-menu icono" onClick={() => setAbierto(v => !v)} aria-label="Menú"><Ic n={abierto ? 'x' : 'menu'} /></button>
        </header>
        <main><Outlet /></main>
        <Footer />
      </div>
      {esAdmin && <div className="franja-admin" role="status"><Ic n="eye" s={16} /><span>Vista de administrador: así ve el sitio un cliente.</span><Link to="/admin">Volver al panel</Link></div>}
      {perfil && user && <Perfil onClose={() => setPerfil(false)} />}
    </div>
  )
}
