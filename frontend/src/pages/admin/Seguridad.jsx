import { useCallback, useEffect, useState } from 'react'
import { Stat, Tabs } from '../../components/Ui.jsx'
import { useT } from '../../lib/db.js'
import { api, descargar, verPdf } from '../../lib/api.js'
import { useUi } from '../../lib/ctx.js'
import Tit from '../../components/Tit.jsx'

const FILTROS = [['', 'Todos'], ['ingreso', 'Ingresos'], ['salida', 'Salidas']]
const POR_PAGINA = 10

// Log de accesos real: lo escribe el servidor (usuario, IP verdadera, navegador, fecha y hora) en PostgreSQL.
function RegistroAccesos() {
  const [ev, setEv] = useState('')
  const [q, setQ] = useState('')
  const [d, setD] = useState('')
  const [pag, setPag] = useState(1)
  const [datos, setDatos] = useState({ total: 0, items: [] })
  const [error, setError] = useState('')
  useEffect(() => {
    const qs = new URLSearchParams({ pagina: pag, limite: POR_PAGINA, ...(ev && { evento: ev }), ...(q && { usuario: q }), ...(d && { desde: d }) })
    const t = setTimeout(() => api('/logs?' + qs).then(r => { setDatos(r); setError('') }).catch(e => setError(e.message)), 250)
    return () => clearTimeout(t)
  }, [ev, q, d, pag])
  const pdfAccesos = '/reportes/accesos/pdf?' + new URLSearchParams({ ...(ev && { evento: ev }), desde: d || '2000-01-01' })
  const paginas = Math.max(1, Math.ceil(datos.total / POR_PAGINA))
  const p = Math.min(pag, paginas)
  return (
    <div className="crud">
      <div className="crud-cab">
        <input value={q} onChange={e => { setQ(e.target.value); setPag(1) }} placeholder="Filtrar por usuario…" aria-label="Usuario" />
        <div className="seg">{FILTROS.map(([v, t]) => <button type="button" key={t} className={ev === v ? 'on' : ''} onClick={() => { setEv(v); setPag(1) }}>{t}</button>)}</div>
        <label className="fecha-f">Desde<input type="date" value={d} onChange={e => { setD(e.target.value); setPag(1) }} /></label>
        <button type="button" className="btn btn-sec" onClick={() => verPdf(pdfAccesos).catch(e => setError(e.message))}>Ver PDF</button>
        <button type="button" className="btn" onClick={() => descargar(pdfAccesos, 'reporte-accesos.pdf').catch(e => setError(e.message))}>Descargar PDF</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Fecha y hora</th><th>Usuario</th><th>Evento</th><th>Dirección IP</th><th>Navegador</th></tr></thead>
        <tbody>{datos.items.map(l => <tr key={l.id}><td>{new Date(l.fecha).toLocaleString('es-BO')}</td><td>{l.usuario}</td><td><span className={'est ' + (l.evento === 'ingreso' ? 'est-entregado' : l.evento === 'salida' ? 'est-confirmado' : 'est-cancelado')}>{l.evento}</span></td><td>{l.ip || '—'}</td><td>{l.navegador || '—'}</td></tr>)}</tbody></table></div>
      <div className="crud-pie"><span>{datos.total} eventos</span><div className="paginacion"><button disabled={p === 1} onClick={() => setPag(p - 1)}>Anterior</button><span>{p} / {paginas}</span><button disabled={p === paginas} onClick={() => setPag(p + 1)}>Siguiente</button></div></div>
    </div>
  )
}

export default function Seguridad() {
  const { aviso } = useUi()
  const [tab, setTab] = useState('log')
  const [res, setRes] = useState({ ingresosHoy: 0, intentosFallidos: 0, bloqueos: 0 })
  const [bloqueados, setBloqueados] = useState([])
  const cargar = useCallback(() => {
    api('/logs/resumen').then(setRes).catch(() => {})
    api('/logs/bloqueos').then(setBloqueados).catch(() => {})
  }, [])
  useEffect(() => { cargar() }, [cargar, tab])
  async function desbloquear(email) {
    try { await api('/logs/bloqueos/' + encodeURIComponent(email), { method: 'DELETE' }); aviso('Cuenta desbloqueada'); cargar() } catch (e) { aviso(e.message, 'error') }
  }
  return (
    <>
      <div className="stats">
        <Stat t="Ingresos hoy" v={res.ingresosHoy} /><Stat t="Intentos fallidos" v={res.intentosFallidos} tono="rosa" /><Stat t="Bloqueos temporales" v={res.bloqueos} tono="dorado" />
      </div>
      <Tabs valor={tab} onChange={setTab} tabs={[['log', 'Registro de accesos'], ['pol', 'Políticas de seguridad']]} />
      {tab === 'log' ? <RegistroAccesos /> : (
        <div className="panel angosto">
          <Tit nivel={3}>Políticas vigentes</Tit>
          <ul className="permisos"><li>Verificación (CAPTCHA) generada y validada por el servidor en cada inicio de sesión.</li><li>Máximo 3 intentos fallidos; luego bloqueo temporal de 2 minutos (guardado en la base de datos).</li><li>Contraseñas evaluadas como débil, intermedia o fuerte; no se aceptan débiles y se guardan con bcrypt.</li><li>Enlace de recuperación de contraseña de un solo uso con vencimiento de 30 minutos.</li><li>Registro de usuario, dirección IP real, navegador, fecha y hora en cada ingreso y salida.</li></ul>
          <Tit nivel={3}>Cuentas bloqueadas ahora</Tit>
          {bloqueados.length === 0 ? <p className="muted">No hay cuentas bloqueadas.</p> : <ul className="lineas">{bloqueados.map(b => <li key={b.email}><span>{b.email} · {b.segundos} s</span><button className="btn btn-mini btn-sec" onClick={() => desbloquear(b.email)}>Desbloquear</button></li>)}</ul>}
        </div>
      )}
    </>
  )
}
