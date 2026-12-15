import { useEffect } from 'react'
import Ic from './Icons.jsx'
import Tit from './Tit.jsx'

export function Modal({ titulo, onClose, children, ancho = 640, pie }) {
  useEffect(() => {
    const f = e => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', f)
    return () => document.removeEventListener('keydown', f)
  }, [onClose])
  return (
    <div className="modal-fondo" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} style={{ maxWidth: ancho }} onMouseDown={e => e.stopPropagation()}>
        <div className="modal-cab"><Tit nivel={3}>{titulo}</Tit><button className="icono" onClick={onClose} aria-label="Cerrar"><Ic n="x" /></button></div>
        <div className="modal-cuerpo">{children}</div>
        {pie && <div className="modal-pie">{pie}</div>}
      </div>
    </div>
  )
}
export function Confirmar({ titulo, texto, ok = 'Confirmar', onOk, onClose }) {
  return (
    <Modal titulo={titulo} onClose={onClose} ancho={420} pie={<><button className="btn btn-sec" onClick={onClose}>Cancelar</button><button className="btn" onClick={() => { onOk(); onClose() }}>{ok}</button></>}>
      <p>{texto}</p>
    </Modal>
  )
}
export function Campo({ t, error, children, ayuda }) {
  return <label className="campo"><span>{t}</span>{children}{ayuda && <small className="ayuda">{ayuda}</small>}{error && <small className="error" role="alert">{error}</small>}</label>
}
export function Tabs({ tabs, valor, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map(t => {
        const [k, l] = Array.isArray(t) ? t : [t, t]
        return <button key={k} role="tab" aria-selected={valor === k} className={valor === k ? 'on' : ''} onClick={() => onChange(k)}>{l}</button>
      })}
    </div>
  )
}
export const Vacio = ({ texto, children }) => <div className="vacio"><p>{texto}</p>{children}</div>
export const Stat = ({ t, v, sub, tono }) => <div className={'stat ' + (tono || '')}><span>{t}</span><strong>{v}</strong>{sub && <em>{sub}</em>}</div>
export function Pasos({ actual, total }) {
  return <div className="barra-pasos" aria-label={`Paso ${actual + 1} de ${total}`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i <= actual ? 'on' : ''} />)}</div>
}
