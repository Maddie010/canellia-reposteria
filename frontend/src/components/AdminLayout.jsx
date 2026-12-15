import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import Ic from './Icons.jsx'
import { Logo } from './Marca.jsx'
import Tit from './Tit.jsx'
import { useAuth } from '../lib/ctx.js'
import { MODULOS } from '../lib/util.js'

export function AdminGuard() {
  const { user, esAdmin } = useAuth()
  const loc = useLocation()
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname, motivo: 'Ingresa con tu cuenta del panel administrativo.' }} replace />
  if (!esAdmin) return <Navigate to="/" replace />
  return <Outlet />
}
const PUBLICAS = [['/', 'Inicio'], ['/catalogo', 'Catálogo'], ['/personalizados', 'Pedidos personalizados'], ['/calendario', 'Calendario'], ['/mis-pedidos', 'Mis pedidos'], ['/nosotros', 'Nosotros'], ['/contacto', 'Contacto']]

export default function AdminLayout() {
  const { user, puede, logout } = useAuth()
  const loc = useLocation()
  const [abierto, setAbierto] = useState(false)
  const grupos = [...new Set(MODULOS.map(m => m.g))]
  const actual = MODULOS.find(m => (m.k === 'dashboard' ? loc.pathname === '/admin' : loc.pathname.startsWith('/admin/' + m.k)))
  return (
    <div className={'adm' + (abierto ? ' abierto' : '')}>
      <aside className="adm-sb">
        <Link to="/admin" className="adm-logo" onClick={() => setAbierto(false)}><Logo size={56} /><span className="script">Canellia</span></Link>
        <nav aria-label="Módulos">
          {grupos.map(g => {
            const mods = MODULOS.filter(m => m.g === g && puede(m.k))
            return mods.length ? (
              <details key={g} open className="adm-grupo"><summary>{g}<Ic n="chevd" s={14} /></summary>
                {mods.map(m => <NavLink key={m.k} to={m.k === 'dashboard' ? '/admin' : '/admin/' + m.k} end={m.k === 'dashboard'} className={({ isActive }) => 'adm-link' + (isActive ? ' on' : '')} onClick={() => setAbierto(false)}><Ic n={m.i} s={18} />{m.t}</NavLink>)}
              </details>
            ) : null
          })}
        </nav>
        <button className="adm-salir" onClick={logout}><Ic n="logout" s={16} /> Cerrar sesión</button>
      </aside>
      {abierto && <button className="adm-velo" aria-label="Cerrar menú" onClick={() => setAbierto(false)} />}
      <div className="adm-main">
        <header className="adm-top">
          <button className="icono adm-menu" onClick={() => setAbierto(v => !v)} aria-label="Abrir menú"><Ic n={abierto ? 'x' : 'menu'} /></button>
          <Tit nivel={1} n={actual?.i}>{actual?.t || 'Panel'}</Tit>
          <div className="adm-acc">
            <details className="menu-vista"><summary className="btn btn-sec btn-mini">Vista de cliente <Ic n="chevd" s={14} /></summary>
              <div>{PUBLICAS.map(([to, t]) => <Link key={to} to={to}>{t}</Link>)}</div>
            </details>
            <Link className="btn btn-mini" to="/">Ver sitio</Link>
            <span className="avatar" title={user.nombre}>{user.nombre[0]}</span>
          </div>
        </header>
        <main className="adm-cont"><Outlet /></main>
        <footer className="adm-pie">CANELLIA · Panel administrativo · EST&apos;D 1996</footer>
      </div>
    </div>
  )
}
