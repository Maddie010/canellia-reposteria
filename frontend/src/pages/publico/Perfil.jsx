import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Campo } from '../../components/Ui.jsx'
import { Medidor } from './Auth.jsx'
import { setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { fuerza, hoy } from '../../lib/util.js'
import { edadDe } from '../../lib/promos.js'
import PromoCliente from '../../components/PromoCliente.jsx'
import Tit from '../../components/Tit.jsx'

export default function Perfil() {
  const { user, logout, cambiarPassword } = useAuth()
  const { aviso } = useUi()
  const clientes = useT('clientes')
  const [f, setF] = useState(() => ({ nombre: user?.nombre || '', telefono: user?.telefono || '', foto: user?.foto || '', direccion: clientes.find(c => c.id === user?.clienteId)?.direccion || '', fechaNacimiento: clientes.find(c => c.id === user?.clienteId)?.fechaNacimiento || '', esMadre: !!clientes.find(c => c.id === user?.clienteId)?.esMadre }))
  const [pw, setPw] = useState({ actual: '', nueva: '' })
  const [err, setErr] = useState('')
  if (!user) return <Navigate to="/login" state={{ from: '/perfil' }} replace />
  const guardar = e => {
    e.preventDefault()
    if (f.nombre.trim().length < 3) return setErr('Escribe tu nombre completo.')
    if (user.clienteId && f.fechaNacimiento && (f.fechaNacimiento > hoy() || edadDe(f.fechaNacimiento, hoy()) < 12)) return setErr('Escribe una fecha de nacimiento válida.')
    setErr('')
    setT('usuarios', us => us.map(u => (u.id === user.id ? { ...u, nombre: f.nombre, telefono: f.telefono, foto: f.foto } : u)))
    if (user.clienteId) setT('clientes', cs => cs.map(c => (c.id === user.clienteId ? { ...c, nombre: f.nombre, telefono: f.telefono, direccion: f.direccion, fechaNacimiento: f.fechaNacimiento, esMadre: f.esMadre } : c)))
    aviso('Perfil actualizado')
  }
  async function cambiar(e) {
    e.preventDefault()
    if (fuerza(pw.nueva).pts < 3) return aviso('La nueva contraseña es débil: usa 8+ caracteres, mayúsculas y números.', 'error')
    const r = await cambiarPassword(pw.actual, pw.nueva)
    if (!r.ok) return aviso(r.msg, 'error')
    setPw({ actual: '', nueva: '' }); aviso('Contraseña actualizada')
  }
  return (
    <section className="sec sec-claro angosto">
      <Tit nivel={1} className="titulo script">Mi perfil</Tit>
      <div className="perfil-cab">
        {f.foto ? <img src={f.foto} alt="Tu foto" className="avatar grande" /> : <span className="avatar grande">{user.nombre[0]}</span>}
        <div><strong>{user.nombre}</strong><p className="muted">{user.email} · {user.rol}</p></div>
      </div>
      <form className="panel" onSubmit={guardar} noValidate>
        <Tit nivel={3}>Datos personales</Tit>
        <Campo t="Nombre completo"><input value={f.nombre} onChange={e => setF({ ...f, nombre: e.target.value })} /></Campo>
        <Campo t="Teléfono"><input value={f.telefono} onChange={e => setF({ ...f, telefono: e.target.value })} /></Campo>
        {user.clienteId && <Campo t="Dirección de entrega"><input value={f.direccion} onChange={e => setF({ ...f, direccion: e.target.value })} /></Campo>}
        {user.clienteId && <Campo t="Fecha de nacimiento" ayuda="Para tu promoción de cumpleaños."><input type="date" min="1900-01-01" max={hoy()} value={f.fechaNacimiento} onChange={e => setF({ ...f, fechaNacimiento: e.target.value })} /></Campo>}
        {user.clienteId && <label className="check"><input type="checkbox" checked={f.esMadre} onChange={e => setF({ ...f, esMadre: e.target.checked })} /> Soy mamá (promoción del Día de la Madre)</label>}
        <Campo t="Fotografía (enlace)"><input type="url" value={f.foto} onChange={e => setF({ ...f, foto: e.target.value })} placeholder="https://…" /></Campo>
        {err && <p className="error">{err}</p>}
        <button className="btn">Guardar cambios</button>
      </form>
      {user.clienteId && <div className="panel"><Tit nivel={3} n="tag">Mis promociones</Tit><PromoCliente cliente={clientes.find(c => c.id === user.clienteId)} /></div>}
      <form className="panel" onSubmit={cambiar}>
        <Tit nivel={3}>Cambiar contraseña</Tit>
        <Campo t="Contraseña actual"><input type="password" value={pw.actual} onChange={e => setPw({ ...pw, actual: e.target.value })} /></Campo>
        <Campo t="Nueva contraseña"><input type="password" value={pw.nueva} onChange={e => setPw({ ...pw, nueva: e.target.value })} /></Campo>
        <Medidor pass={pw.nueva} />
        <button className="btn btn-sec">Actualizar contraseña</button>
      </form>
      <div className="cart-acc"><Link className="btn btn-sec" to="/mis-pedidos">Mis pedidos</Link><button className="btn btn-sec" onClick={logout}>Cerrar sesión</button></div>
    </section>
  )
}
