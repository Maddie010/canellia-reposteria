import { useState } from 'react'
import MesGrid from '../../components/MesGrid.jsx'
import NuevoPedido from '../../components/NuevoPedido.jsx'
import { Tabs } from '../../components/Ui.jsx'
import Ic from '../../components/Icons.jsx'
import { setT, useT } from '../../lib/db.js'
import { useUi } from '../../lib/ctx.js'
import { bs, clase, fecha, hoy, iso, totalPedido, uid } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

const H0 = 8, H1 = 20
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const inicioSemana = d => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x }
export default function CalendarioAdmin() {
  const { aviso } = useUi()
  const pedidos = useT('pedidos').filter(p => !['Cancelado', 'Rechazado'].includes(p.estado))
  const cfg = useT('config')
  const ordenes = useT('ordenes').filter(o => !o.eliminado)
  const recs = useT('recordatorios')
  const [vista, setVista] = useState('semana')
  const [ref, setRef] = useState(() => new Date())
  const [nuevo, setNuevo] = useState(null)
  const [bloq, setBloq] = useState('')
  const [rec, setRec] = useState({ texto: '', fecha: hoy() })
  const mover = n => { const d = new Date(ref); d.setDate(d.getDate() + n * (vista === 'dia' ? 1 : 7)); setRef(d) }
  const dias = vista === 'dia' ? [new Date(ref)] : Array.from({ length: 7 }, (_, i) => { const d = inicioSemana(ref); d.setDate(d.getDate() + i); return d })
  const horas = Array.from({ length: H1 - H0 }, (_, i) => H0 + i)
  const proximos = [...pedidos].filter(p => p.entrega.fecha >= hoy()).sort((a, b) => (a.entrega.fecha + a.entrega.hora).localeCompare(b.entrega.fecha + b.entrega.hora))
  const bloquear = () => { if (!bloq || cfg.fechasBloqueadas.includes(bloq)) return; setT('config', c => ({ ...c, fechasBloqueadas: [...c.fechasBloqueadas, bloq].sort() })); setBloq(''); aviso('Fecha bloqueada para los clientes') }
  return (
    <div className="cal-adm">
      <div className="cal-cab">
        <Tabs valor={vista} onChange={setVista} tabs={[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['lista', 'Lista']]} />
        {(vista === 'dia' || vista === 'semana') && <div className="cal-nav"><button className="icono" onClick={() => mover(-1)} aria-label="Anterior"><Ic n="chevl" /></button><strong>{dias[0].toLocaleDateString('es-BO', { day: 'numeric', month: 'short' })}{dias.length > 1 && ` – ${dias[6].toLocaleDateString('es-BO', { day: 'numeric', month: 'short' })}`}</strong><button className="icono" onClick={() => mover(1)} aria-label="Siguiente"><Ic n="chev" /></button><button className="btn btn-sec btn-mini" onClick={() => setRef(new Date())}>Volver a hoy</button></div>}
        <button className="btn" onClick={() => setNuevo(hoy())}><Ic n="plus" s={16} /> Nueva reserva</button>
      </div>
      <div className="cal-cuerpo">
        <div>
          {(vista === 'dia' || vista === 'semana') && (
            <div className="sem" style={{ '--cols': dias.length }}>
              <div className="sem-cab"><span />{dias.map(d => <b key={iso(d)} className={iso(d) === hoy() ? 'hoy' : ''}>{DIAS[(d.getDay() + 6) % 7]} {d.getDate()}{cfg.fechasBloqueadas.includes(iso(d)) && <small> · cerrado</small>}</b>)}</div>
              <div className="sem-cuerpo">
                <div className="sem-horas">{horas.map(h => <span key={h}>{String(h).padStart(2, '0')}:00</span>)}</div>
                {dias.map(d => (
                  <div key={iso(d)} className={'sem-col' + (cfg.fechasBloqueadas.includes(iso(d)) ? ' cerrado' : '')} style={{ height: horas.length * 54 }}>
                    {pedidos.filter(p => p.entrega.fecha === iso(d)).map(p => {
                      const h = +p.entrega.hora.slice(0, 2) + +p.entrega.hora.slice(3) / 60
                      return <div key={p.id} className={'bloque ' + clase(p.estado)} style={{ top: (h - H0) * 54, height: 50 }} title={`${p.id} · ${p.clienteNombre}`}><b>{p.entrega.hora}</b> {p.items[0].nombre}<small>{p.clienteNombre}</small></div>
                    })}
                    {ordenes.filter(o => o.fecha === iso(d)).map((o, k) => <div key={o.id} className="bloque prod" style={{ top: 4 + k * 24, height: 22, left: '55%' }}>Producción</div>)}
                  </div>
                ))}
              </div>
            </div>
          )}
          {vista === 'mes' && <MesGrid base={ref} setBase={setRef} onDia={f => setNuevo(f)} celda={f => { const n = pedidos.filter(p => p.entrega.fecha === f).length; const b = cfg.fechasBloqueadas.includes(f); return { clase: b ? 'd-bloqueado' : n >= cfg.capacidadDia ? 'd-ocupado' : n ? 'd-ocupado leve' : '', etq: b ? 'Cerrado' : n ? `${n} pedido${n > 1 ? 's' : ''}` : '' } }} />}
          {vista === 'lista' && (
            <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Fecha</th><th>Hora</th><th>Pedido</th><th>Cliente</th><th>Entrega</th><th>Estado</th><th>Total</th></tr></thead>
              <tbody>{proximos.map(p => <tr key={p.id}><td>{fecha(p.entrega.fecha)}</td><td>{p.entrega.hora}</td><td>{p.id}</td><td>{p.clienteNombre}</td><td>{p.entrega.tipo}</td><td><span className={clase(p.estado)}>{p.estado}</span></td><td>{bs(totalPedido(p))}</td></tr>)}</tbody></table></div>
          )}
        </div>
        <aside className="cal-lado">
          <div className="panel"><Tit nivel={3}>Fechas no disponibles</Tit>
            <div className="linea-add"><input type="date" min={hoy()} value={bloq} onChange={e => setBloq(e.target.value)} aria-label="Fecha a bloquear" /><button className="btn btn-sec btn-mini" onClick={bloquear}>Bloquear</button></div>
            <ul className="lineas">{cfg.fechasBloqueadas.map(f => <li key={f}><span>{fecha(f)}</span><button className="icono" aria-label="Quitar" onClick={() => setT('config', c => ({ ...c, fechasBloqueadas: c.fechasBloqueadas.filter(x => x !== f) }))}>×</button></li>)}</ul>
            <p className="muted">Horario: {cfg.horarios}</p></div>
          <div className="panel"><Tit nivel={3}>Recordatorios</Tit>
            <div className="linea-add"><input value={rec.texto} onChange={e => setRec({ ...rec, texto: e.target.value })} placeholder="Ej.: comprar colorantes" aria-label="Recordatorio" /><input type="date" value={rec.fecha} onChange={e => setRec({ ...rec, fecha: e.target.value })} aria-label="Fecha" /></div>
            <button className="btn btn-sec btn-mini" onClick={() => { if (rec.texto.trim().length < 3) return aviso('Escribe el recordatorio.', 'error'); setT('recordatorios', l => [...l, { id: uid('rc'), ...rec }]); setRec({ texto: '', fecha: hoy() }) }}>Agregar recordatorio</button>
            <ul className="lineas">{[...recs].sort((a, b) => a.fecha.localeCompare(b.fecha)).map(r => <li key={r.id}><span>{fecha(r.fecha)} · {r.texto}</span><button className="icono" aria-label="Quitar" onClick={() => setT('recordatorios', l => l.filter(x => x.id !== r.id))}>×</button></li>)}</ul></div>
        </aside>
      </div>
      {nuevo && <NuevoPedido fechaInicial={nuevo} onClose={() => setNuevo(null)} />}
    </div>
  )
}
