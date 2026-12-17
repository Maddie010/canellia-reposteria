import { useState } from 'react'
import logoImg from '../assets/logo.png'

export function Logo({ size = 46 }) {
  return <img src={logoImg} alt="Logo de CANELLIA" height={size} style={{ height: size, width: 'auto' }} />
}
function FotoInterna({ src, alt, className }) {
  const [mal, setMal] = useState(false)
  if (!src || mal) {
    return (
      <div className={'foto-resp ' + (className || '')} role="img" aria-label={alt}>
        <img src={logoImg} alt="" /><span>{alt}</span>
      </div>
    )
  }
  return <img src={src} alt={alt} loading="lazy" className={className} onError={() => setMal(true)} />
}
export function Foto(props) { return <FotoInterna key={props.src} {...props} /> }
