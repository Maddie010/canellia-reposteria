import { iso } from '../lib/util.js'
import Ic from './Icons.jsx'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
// Cuadrícula mensual reutilizable (sitio público y panel administrativo).
export default function MesGrid({ base, setBase, celda, onDia, sel }) {
  const a = base.getFullYear(), m = base.getMonth()
  const primero = new Date(a, m, 1)
  const desfase = (primero.getDay() + 6) % 7
  const dias = new Date(a, m + 1, 0).getDate()
  const celdas = Array.from({ length: Math.ceil((desfase + dias) / 7) * 7 }, (_, i) => (i < desfase || i >= desfase + dias ? null : new Date(a, m, i - desfase + 1)))
  const mover = n => setBase(new Date(a, m + n, 1))
  return (
    <div className="mes">
      <div className="mes-cab">
        <button className="icono" onClick={() => mover(-1)} aria-label="Mes anterior"><Ic n="chevl" /></button>
        <h3>{MESES[m]} {a}</h3>
        <button className="icono" onClick={() => mover(1)} aria-label="Mes siguiente"><Ic n="chev" /></button>
      </div>
      <div className="mes-grid">
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => <div key={d} className="mes-dow">{d}</div>)}
        {celdas.map((d, i) => {
          if (!d) return <div key={i} className="mes-vacio" />
          const f = iso(d), c = celda(f)
          return (
            <button key={i} className={`mes-dia ${c.clase || ''}${sel === f ? ' sel' : ''}`} disabled={c.off} onClick={() => onDia(f)}>
              <span className="num">{d.getDate()}</span>
              {c.etq && <span className="etq">{c.etq}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
