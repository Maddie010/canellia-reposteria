import { useState } from 'react'
import { useT } from '../lib/db.js'
import logoImg from '../assets/logo.png'

export function Logo({ size = 46 }) {
  const cfg = useT('config')
  return <img src={cfg.logoUrl || logoImg} alt="Logo de CANELLIA" height={size} style={{ height: size, width: 'auto' }} />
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
export function Mapa({ lat, lng, alto = 320 }) {
  const b = `${lng - 0.004}%2C${lat - 0.003}%2C${lng + 0.004}%2C${lat + 0.003}`
  return (
    <div className="mapa" style={{ height: alto }}>
      <iframe title="Ubicación de CANELLIA" loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${b}&layer=mapnik&marker=${lat}%2C${lng}`} />
      <a className="btn btn-mini mapa-link" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}>Cómo llegar</a>
    </div>
  )
}
