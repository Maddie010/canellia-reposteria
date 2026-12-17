import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Campo, Modal } from './Ui.jsx'
import { useAuth, useUi } from '../lib/ctx.js'

// Ventana "Mi perfil": sirve para el administrador y para los clientes.
export default function Perfil({ onClose }) {
  const { user, actualizarPerfil } = useAuth()
  const { aviso } = useUi()
  const [f, setF] = useState({ nombre: user.nombre, email: user.email, telefono: user.telefono || '', fechaNacimiento: user.fechaNacimiento || '', actual: '', nueva: '' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const campo = k => ({ value: f[k], onChange: e => setF(x => ({ ...x, [k]: e.target.value })) })

  async function guardar(e) {
    e.preventDefault()
    setEnviando(true)
    const r = await actualizarPerfil(f)
    if (!r.ok) { setError(r.msg); setEnviando(false); return }
    aviso('Tus datos se actualizaron')
    onClose()
  }

  // Se dibuja en <body> para que el menú lateral no recorte la ventana.
  return createPortal(
    <Modal titulo="Mi perfil" onClose={onClose} ancho={560}
      pie={<><button type="button" className="btn btn-sec" onClick={onClose}>Cancelar</button><button className="btn" form="perfil-form" disabled={enviando}>Guardar</button></>}>
      <form id="perfil-form" onSubmit={guardar} noValidate>
        <Campo t="Nombre completo"><input {...campo('nombre')} /></Campo>
        <Campo t="Correo"><input type="email" {...campo('email')} /></Campo>
        <Campo t="Teléfono"><input {...campo('telefono')} /></Campo>
        {user.rol === 'cliente' && <Campo t="Fecha de nacimiento"><input type="date" {...campo('fechaNacimiento')} /></Campo>}
        <Campo t="Nueva contraseña (opcional)"><input type="password" autoComplete="new-password" {...campo('nueva')} /></Campo>
        <Campo t="Contraseña actual (solo si cambias correo o contraseña)"><input type="password" autoComplete="current-password" {...campo('actual')} /></Campo>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </Modal>, document.body)
}
