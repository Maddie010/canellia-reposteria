import { Logo } from './Marca.jsx'
import { SITIO } from '../lib/sitio.js'

export default function Footer() {
  return (
    <footer className="foot">
      <div className="foot-base"><Logo size={38} /><span className="script">{SITIO.nombre}</span><small>EST&apos;D 1996 · © {new Date().getFullYear()} {SITIO.nombre}. Todos los derechos reservados.</small></div>
    </footer>
  )
}
