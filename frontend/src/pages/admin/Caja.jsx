import { useState } from 'react'
import { Campo, Modal, Stat, Vacio } from '../../components/Ui.jsx'
import Tit from '../../components/Tit.jsx'
import { auditar, getT, setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { esperadoEfectivo, ingresosDe, movsCaja, sumar } from '../../lib/finanzas.js'
import { ahoraHM, bs, fecha, hoy, uid } from '../../lib/util.js'

const METODOS = ['Efectivo', 'QR', 'Transferencia', 'Tarjeta']
// Caja y cierre diario: apertura, ingresos/egresos, arqueo con diferencia y cierre del día.
export default function Caja() {
  const { user } = useAuth()
  const { aviso } = useUi()
  const cajas = useT('cajas'), ventas = useT('ventas'), pedidos = useT('pedidos'), compras = useT('compras')
  const caja = cajas.find(c => c.fecha === hoy())
  const [ini, setIni] = useState(200)
  const [contado, setContado] = useState('')
  const [nota, setNota] = useState('')
  const [mov, setMov] = useState(null)
  const [ver, setVer] = useState(null)
  const abierta = caja?.estado === 'Abierta'
  const ing = caja ? ingresosDe(ventas, pedidos, caja.fecha) : []
  const mv = caja ? movsCaja(caja, compras) : []
  const esperado = caja ? (abierta ? esperadoEfectivo(caja, ventas, pedidos, compras) : caja.esperado) : 0
  const dif = contado === '' ? null : Math.round((contado - esperado) * 100) / 100
  const porMetodo = METODOS.map(m => [m, sumar(ing.filter(i => i.metodo === m))])
  const sinCerrar = cajas.filter(c => c.estado === 'Abierta' && c.fecha < hoy())

  const abrir = () => {
    if (!(ini >= 0) || ini === '') return aviso('El saldo inicial no puede ser negativo.', 'error')
    const c = { id: uid('cj'), fecha: hoy(), apertura: +ini, horaApertura: ahoraHM(), estado: 'Abierta', cierre: null, contado: null, movs: [], abiertaPor: user?.email }
    setT('cajas', l => [c, ...l]); auditar(user?.email, 'Caja', 'Abrió caja', c.id, null, { apertura: c.apertura }); aviso('Caja abierta')
  }
  const guardarMov = () => {
    if (!mov.concepto.trim() || !(mov.monto > 0)) return aviso('Escribe el concepto y un monto mayor que cero.', 'error')
    const m = { id: uid('mc'), tipo: mov.tipo, concepto: mov.concepto.trim(), monto: +mov.monto, hora: ahoraHM(), usuario: user?.email }
    setT('cajas', l => l.map(c => (c.id === caja.id ? { ...c, movs: [...(c.movs || []), m] } : c)))
    auditar(user?.email, 'Caja', `Registró ${m.tipo.toLowerCase()} de caja`, caja.id, null, m); setMov(null); aviso('Movimiento registrado')
  }
  const cerrar = () => {
    if (contado === '' || contado < 0) return aviso('Escribe el efectivo contado en el arqueo.', 'error')
    if (dif !== 0 && !nota.trim()) return aviso('Hay una diferencia: escribe una observación para poder cerrar.', 'error')
    const cierre = { estado: 'Cerrada', horaCierre: ahoraHM(), contado: +contado, esperado, diferencia: dif, observacion: nota.trim(), cerradaPor: user?.email }
    setT('cajas', l => l.map(c => (c.id === caja.id ? { ...c, ...cierre } : c)))
    auditar(user?.email, 'Caja', 'Cerró caja', caja.id, { estado: 'Abierta' }, cierre); aviso('Caja cerrada'); setContado(''); setNota('')
  }
  return (
    <>
      {sinCerrar.length > 0 && <p className="aviso-caja">Hay {sinCerrar.length} caja(s) de días anteriores sin cerrar. Ciérralas desde el historial.</p>}
      {!caja ? (
        <div className="panel angosto"><Tit nivel={3}>Apertura de caja</Tit><p className="muted">Registra el efectivo con el que empieza el día.</p>
          <Campo t="Saldo inicial (Bs)"><input type="number" min="0" value={ini} onChange={e => setIni(e.target.value === '' ? '' : +e.target.value)} /></Campo><button className="btn" onClick={abrir}>Abrir caja</button></div>
      ) : (
        <>
          <div className="stats">
            <Stat t="Saldo inicial" v={bs(caja.apertura)} sub={`Abierta a las ${caja.horaApertura}`} />
            <Stat t="Ingresos de hoy" v={bs(sumar(ing))} sub={`${ing.length} cobros`} tono="rosa" />
            <Stat t="Egresos de caja" v={bs(mv.filter(m => m.tipo === 'Egreso').reduce((s, m) => s + m.monto, 0))} />
            <Stat t="Efectivo esperado" v={bs(esperado)} tono="dorado" sub={caja.estado} />
          </div>
          <div className="dash-2">
            <div className="panel"><Tit nivel={3}>Ingresos por método</Tit>
              {porMetodo.map(([m, v]) => <p key={m} className="fila"><span>{m}</span><b>{bs(v)}</b></p>)}
              <p className="muted">Solo el efectivo entra al arqueo; QR, transferencia y tarjeta se concilian aparte.</p></div>
            <div className="panel"><Tit nivel={3}>Movimientos de caja</Tit>
              {mv.length === 0 ? <p className="muted">Sin ingresos ni egresos manuales hoy.</p> : mv.map(m => <p key={m.id} className="fila"><span>{m.hora} {m.concepto}{m.auto ? ' (automático)' : ''}</span><b>{m.tipo === 'Egreso' ? '−' : '+'}{bs(m.monto)}</b></p>)}
              {abierta && <div className="acciones"><button className="btn btn-mini" onClick={() => setMov({ tipo: 'Ingreso', concepto: '', monto: '' })}>Registrar ingreso</button><button className="btn btn-mini btn-sec" onClick={() => setMov({ tipo: 'Egreso', concepto: '', monto: '' })}>Registrar egreso</button></div>}</div>
          </div>
          {abierta ? (
            <div className="panel angosto"><Tit nivel={3}>Arqueo y cierre del día</Tit>
              <p className="muted">Cuenta el efectivo físico y compáralo con lo esperado ({bs(esperado)}).</p>
              <Campo t="Efectivo contado (Bs)"><input type="number" min="0" value={contado} onChange={e => setContado(e.target.value === '' ? '' : +e.target.value)} /></Campo>
              {dif !== null && <p className={'fila ' + (dif === 0 ? '' : 'alerta')}><span>{dif === 0 ? 'Caja cuadrada' : dif > 0 ? 'Sobrante' : 'Faltante'}</span><b>{bs(dif)}</b></p>}
              {dif !== null && dif !== 0 && <Campo t="Observación de la diferencia"><textarea rows="2" value={nota} onChange={e => setNota(e.target.value)} /></Campo>}
              <button className="btn" onClick={cerrar}>Cerrar caja del día</button></div>
          ) : <p className="aviso-caja">Caja cerrada a las {caja.horaCierre}. Esperado {bs(caja.esperado)} · contado {bs(caja.contado)} · diferencia {bs(caja.diferencia)}.</p>}
        </>
      )}
      <Tit nivel={3}>Historial de cierres</Tit>
      {cajas.length === 0 ? <Vacio texto="Todavía no hay cierres de caja." /> : (
        <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Fecha</th><th>Saldo inicial</th><th>Esperado</th><th>Contado</th><th>Diferencia</th><th>Estado</th><th></th></tr></thead>
          <tbody>{cajas.slice(0, 40).map(c => <tr key={c.id}><td>{fecha(c.fecha)}</td><td>{bs(c.apertura)}</td><td>{c.esperado != null ? bs(c.esperado) : '—'}</td><td>{c.contado != null ? bs(c.contado) : '—'}</td>
            <td className={c.diferencia ? 'alerta' : ''}>{c.diferencia != null ? bs(c.diferencia) : '—'}</td><td>{c.estado}</td><td><button className="btn btn-mini btn-sec" onClick={() => setVer(c)}>Detalle</button></td></tr>)}</tbody></table></div>
      )}
      {mov && (
        <Modal titulo={`Registrar ${mov.tipo.toLowerCase()} de caja`} onClose={() => setMov(null)} pie={<><button className="btn btn-sec" onClick={() => setMov(null)}>Cancelar</button><button className="btn" onClick={guardarMov}>Guardar</button></>}>
          <Campo t="Concepto"><input value={mov.concepto} onChange={e => setMov({ ...mov, concepto: e.target.value })} placeholder={mov.tipo === 'Egreso' ? 'Gas, transporte, sencillo…' : 'Aporte, sencillo recibido…'} /></Campo>
          <Campo t="Monto (Bs)"><input type="number" min="0" step="any" value={mov.monto} onChange={e => setMov({ ...mov, monto: e.target.value === '' ? '' : +e.target.value })} /></Campo>
        </Modal>
      )}
      {ver && (
        <Modal titulo={`Caja del ${fecha(ver.fecha)}`} onClose={() => setVer(null)}>
          <p className="fila"><span>Saldo inicial</span><b>{bs(ver.apertura)}</b></p>
          <p className="fila"><span>Efectivo esperado</span><b>{ver.esperado != null ? bs(ver.esperado) : '—'}</b></p>
          <p className="fila"><span>Efectivo contado</span><b>{ver.contado != null ? bs(ver.contado) : '—'}</b></p>
          <p className="fila"><span>Diferencia</span><b>{ver.diferencia != null ? bs(ver.diferencia) : '—'}</b></p>
          {ver.observacion && <p><b>Observación:</b> {ver.observacion}</p>}
          {(ver.movs || []).map(m => <p key={m.id} className="fila"><span>{m.hora} {m.concepto}</span><b>{m.tipo === 'Egreso' ? '−' : '+'}{bs(m.monto)}</b></p>)}
          {ver.estado === 'Abierta' && ver.fecha < hoy() && <button className="btn" onClick={() => { const e = esperadoEfectivo(ver, getT('ventas'), getT('pedidos'), getT('compras')); setT('cajas', l => l.map(c => (c.id === ver.id ? { ...c, estado: 'Cerrada', esperado: e, contado: e, diferencia: 0, horaCierre: ahoraHM(), observacion: 'Cierre tardío sin arqueo' } : c))); auditar(user?.email, 'Caja', 'Cierre tardío', ver.id); setVer(null) }}>Cerrar sin arqueo</button>}
        </Modal>
      )}
    </>
  )
}
