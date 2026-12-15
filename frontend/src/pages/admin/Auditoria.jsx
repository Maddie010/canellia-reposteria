import { useState } from 'react'
import { Modal, Vacio } from '../../components/Ui.jsx'
import { useT } from '../../lib/db.js'

const TIPOS = [['', 'Todas las operaciones'], ['Cre', 'Creación'], ['Edit', 'Edición'], ['Elimin', 'Eliminación'], ['Anul', 'Anulación'], ['Cerr', 'Cierres'], ['Resolv', 'Resoluciones'], ['Confirm', 'Confirmaciones']]
const texto = v => (v == null ? '—' : typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${k}: ${typeof x === 'object' ? JSON.stringify(x) : x}`).join('\n') : String(v))
const POR = 12

// Auditoría: quién hizo qué, sobre qué registro, cuándo y con qué valores antes/después.
export default function Auditoria() {
  const aud = useT('auditoria')
  const [f, setF] = useState({ q: '', usuario: '', modulo: '', tipo: '', desde: '', hasta: '' })
  const [pag, setPag] = useState(1)
  const [det, setDet] = useState(null)
  const usuarios = [...new Set(aud.map(a => a.usuario))].filter(Boolean).sort()
  const modulos = [...new Set(aud.map(a => a.modulo))].sort()
  const vis = aud.filter(a => (!f.usuario || a.usuario === f.usuario) && (!f.modulo || a.modulo === f.modulo) && (!f.tipo || a.accion.includes(f.tipo)) && (!f.desde || a.fecha.slice(0, 10) >= f.desde) && (!f.hasta || a.fecha.slice(0, 10) <= f.hasta)
    && (!f.q || `${a.modulo} ${a.accion} ${a.registro} ${a.usuario}`.toLowerCase().includes(f.q.toLowerCase())))
  const paginas = Math.max(1, Math.ceil(vis.length / POR)), p = Math.min(pag, paginas)
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setPag(1) }
  const csv = () => {
    const filas = [['Fecha', 'Usuario', 'Módulo', 'Acción', 'Registro'], ...vis.map(a => [a.fecha, a.usuario, a.modulo, a.accion, a.registro])]
    const url = URL.createObjectURL(new Blob(['﻿' + filas.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' }))
    Object.assign(document.createElement('a'), { href: url, download: 'auditoria.csv' }).click(); URL.revokeObjectURL(url)
  }
  return (
    <div className="crud">
      <div className="crud-cab">
        <input value={f.q} onChange={e => set('q', e.target.value)} placeholder="Buscar registro, acción…" aria-label="Buscar" />
        <select value={f.usuario} onChange={e => set('usuario', e.target.value)} aria-label="Usuario"><option value="">Todos los usuarios</option>{usuarios.map(u => <option key={u}>{u}</option>)}</select>
        <select value={f.modulo} onChange={e => set('modulo', e.target.value)} aria-label="Módulo"><option value="">Todos los módulos</option>{modulos.map(u => <option key={u}>{u}</option>)}</select>
        <select value={f.tipo} onChange={e => set('tipo', e.target.value)} aria-label="Tipo de operación">{TIPOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        <label className="muted">Desde <input type="date" value={f.desde} onChange={e => set('desde', e.target.value)} /></label>
        <label className="muted">Hasta <input type="date" value={f.hasta} onChange={e => set('hasta', e.target.value)} /></label>
        <button className="btn btn-sec" onClick={csv}>Exportar CSV</button>
      </div>
      {vis.length === 0 ? <Vacio texto="No hay operaciones que coincidan con los filtros." /> : (
        <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Fecha y hora</th><th>Usuario</th><th>Módulo</th><th>Operación</th><th>Registro</th><th>Cambio</th></tr></thead>
          <tbody>{vis.slice((p - 1) * POR, p * POR).map(a => <tr key={a.id}><td>{new Date(a.fecha).toLocaleString('es-BO')}</td><td>{a.usuario}</td><td>{a.modulo}</td><td>{a.accion}</td><td>{a.registro || '—'}</td>
            <td>{a.antes != null || a.despues != null ? <button className="btn btn-mini btn-sec" onClick={() => setDet(a)}>Antes / después</button> : '—'}</td></tr>)}</tbody></table></div>
      )}
      <div className="crud-pie"><span>{vis.length} operaciones registradas</span><div className="paginacion"><button disabled={p === 1} onClick={() => setPag(p - 1)}>Anterior</button><span>{p} / {paginas}</span><button disabled={p === paginas} onClick={() => setPag(p + 1)}>Siguiente</button></div></div>
      {det && (
        <Modal titulo={`${det.accion} · ${det.registro}`} onClose={() => setDet(null)}>
          <p className="muted">{det.usuario} · {new Date(det.fecha).toLocaleString('es-BO')}</p>
          <div className="form-grid"><div><h4>Antes</h4><pre className="codigo">{texto(det.antes)}</pre></div><div><h4>Después</h4><pre className="codigo">{texto(det.despues)}</pre></div></div>
        </Modal>
      )}
    </div>
  )
}
