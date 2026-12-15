import { useState } from 'react'
import { Link } from 'react-router-dom'
import MesGrid from '../../components/MesGrid.jsx'
import { useT } from '../../lib/db.js'
import { estadoDia, horasLibres } from '../../lib/agenda.js'
import { fecha } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

const ETQ = { libre: 'Disponible', ocupado: 'Ocupado', bloqueado: 'No disponible', antelacion: 'Muy pronto', pasado: '' }
export default function CalendarioPublico() {
  const cfg = useT('config')
  const pedidos = useT('pedidos')
  const [base, setBase] = useState(() => new Date())
  const [sel, setSel] = useState('')
  const est = sel ? estadoDia(sel, cfg, pedidos) : ''
  return (
    <section className="sec sec-claro">
      <Tit nivel={1} className="titulo script">Calendario de entregas</Tit>
      <p className="centro muted">Consulta qué fechas tenemos libres. Los pedidos personalizados necesitan {cfg.anticipacionDias} días de anticipación.</p>
      <div className="cal-pub">
        <MesGrid base={base} setBase={setBase} sel={sel} onDia={setSel}
          celda={f => { const e = estadoDia(f, cfg, pedidos); return { clase: 'd-' + e, etq: ETQ[e], off: e === 'pasado' } }} />
        <aside className="panel">
          <h3>{sel ? fecha(sel) : 'Elige un día'}</h3>
          {sel && est === 'libre' && <>
            <p>Horarios disponibles:</p>
            <div className="chips estatico">{horasLibres(sel, pedidos).map(h => <span key={h}>{h}</span>)}</div>
            <Link className="btn" to={`/personalizados?fecha=${sel}`}>Reservar esta fecha</Link>
          </>}
          {sel && est !== 'libre' && <p className="muted">{est === 'ocupado' ? 'Ese día ya no tiene cupos.' : est === 'bloqueado' ? 'No atendemos ese día.' : `Necesitamos al menos ${cfg.anticipacionDias} días de anticipación.`} Prueba con otra fecha.</p>}
          {!sel && <p className="muted">Toca un día del calendario para ver los horarios.</p>}
          <ul className="leyenda"><li className="d-libre">Disponible</li><li className="d-ocupado">Ocupado</li><li className="d-bloqueado">No disponible</li><li className="d-antelacion">Muy pronto</li></ul>
          <p className="muted">{cfg.horarios}</p>
        </aside>
      </div>
    </section>
  )
}
