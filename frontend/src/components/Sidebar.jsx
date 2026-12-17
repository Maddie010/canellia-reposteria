import { useState } from 'react'
import { Link } from 'react-router-dom'
import Perfil from './Perfil.jsx'
import Ic from './Icons.jsx'
import { Foto, Logo } from './Marca.jsx'
import { useAuth } from '../lib/ctx.js'
import { imgUrl } from '../lib/imagenes.js'

export default function Sidebar({ cerrar }) {
  const { user, esAdmin, logout } = useAuth()
  const [perfil, setPerfil] = useState(false)
  const item = (to, icono, texto, clase = '') => <Link className={'sb-item ' + clase} to={to} onClick={cerrar} title={texto}><Ic n={icono} /><span className="sb-txt">{texto}</span></Link>
  return (
    <aside className="sb" aria-label="Menú lateral">
      <div className="sb-inner">
        <Link className="sb-logo" to="/" onClick={cerrar} aria-label="Cerrar menú e ir al inicio"><Logo size={44} /></Link>
        <div className="sb-pastel"><Foto src={imgUrl('1587668178277-295251f900ce')} alt="Pastelito" /></div>
        <hr />
        {item('/', 'cake', 'Inicio', 'sb-movil')}{item('/catalogo', 'tag', 'Catálogo', 'sb-movil')}{item('/nosotros', 'star', 'Nosotros', 'sb-movil')}
        {esAdmin && item('/admin', 'settings', 'Panel')}
        {user ? <button className="sb-item" onClick={() => { logout(); cerrar() }} title="Cerrar sesión"><Ic n="logout" /><span className="sb-txt">Cerrar sesión</span></button>
          : <>{item('/login', 'user', 'Iniciar sesión')}{item('/registro', 'file', 'Registrarse', 'sb-movil')}</>}
        <div className="sb-usuario">
          <button type="button" className="sb-ucard" disabled={!user} onClick={() => setPerfil(true)} title="Mi perfil" style={{ border: 0, font: 'inherit', color: 'inherit', textAlign: 'left', width: '100%', cursor: user ? 'pointer' : 'default' }}>
            <span className="avatar grande">{user ? user.nombre[0] : <Ic n="user" />}</span>
            <span className="sb-txt"><b>{user ? user.nombre : 'Invitado'}</b><small>{user ? user.email : 'Sin sesión'}</small></span>
          </button>
        </div>
      </div>
      {perfil && user && <Perfil onClose={() => setPerfil(false)} />}
    </aside>
  )
}
