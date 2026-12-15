import { Children } from 'react'
import Ic from './Icons.jsx'
import { iconoDe } from '../lib/iconos.js'

// Título o subtítulo con su ícono. Sin la propiedad "n" elige el ícono según el texto.
export default function Tit({ nivel = 2, n, children, ...resto }) {
  const Tag = 'h' + nivel
  const texto = Children.toArray(children).filter(c => typeof c === 'string' || typeof c === 'number').join(' ')
  return <Tag {...resto}><Ic n={n || iconoDe(texto)} s={nivel >= 3 ? 20 : 26} />{children}</Tag>
}
