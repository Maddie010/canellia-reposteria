import { useState } from 'react'
import Ic from './Icons.jsx'
import { Campo, Confirmar, Modal, Tabs, Vacio } from './Ui.jsx'
import { Medidor } from '../pages/publico/Auth.jsx'
import { cambiarActivo, crear as crearEnApi, editar, eliminar, restaurar, useT } from '../lib/db.js'
import { useAuth, useUi } from '../lib/ctx.js'
import { esEmail, uid } from '../lib/util.js'

const lista = (c, d) => (typeof c.opts === 'function' ? c.opts(d) : c.opts || []).map(o => (typeof o === 'string' ? { v: o, t: o } : o))
const mostrar = (c, d) => {
  const v = d[c.k]
  if (c.ver) return c.ver(d)
  if (c.tipo === 'checkbox') return v ? 'Sí' : 'No'
  if (c.tipo === 'select') return lista(c, d).find(o => String(o.v) === String(v))?.t || v || '—'
  if (c.tipo === 'password') return '••••••••'
  return v === '' || v == null ? '—' : String(v)
}

function Entrada({ c, d, set }) {
  const v = d[c.k]
  if (c.render) return c.render(v, x => set(c.k, x), d)
  if (c.tipo === 'select') return <select value={v ?? ''} onChange={e => set(c.k, e.target.value)}><option value="">Selecciona…</option>{lista(c, d).map(o => <option key={o.v} value={o.v}>{o.t}</option>)}</select>
  if (c.tipo === 'textarea') return <textarea rows="3" value={v ?? ''} onChange={e => set(c.k, e.target.value)} />
  if (c.tipo === 'checkbox') return <input type="checkbox" checked={!!v} onChange={e => set(c.k, e.target.checked)} />
  if (c.tipo === 'number') return <input type="number" step="any" value={v ?? ''} onChange={e => set(c.k, e.target.value === '' ? '' : +e.target.value)} />
  return <input type={c.tipo || 'text'} value={v ?? ''} onChange={e => set(c.k, e.target.value)} autoComplete="off" />
}

function Formulario({ modo, fila, campos, detalle, onGuardar, onClose, titulo }) {
  const [d, setD] = useState(fila)
  const [err, setErr] = useState({})
  const [msg, setMsg] = useState('')
  const [enviando, setEnviando] = useState(false)
  const set = (k, v) => setD(x => ({ ...x, [k]: v }))
  const visibles = campos.filter(c => (!c.solo || c.solo === modo) && !(c.ocultar && c.ocultar(d)))
  async function guardar(e) {
    e.preventDefault()
    const er = {}
    visibles.forEach(c => {
      const v = d[c.k]
      if (c.req && (v === '' || v == null || (Array.isArray(v) && !v.length))) er[c.k] = 'Este campo es obligatorio.'
      else if (c.tipo === 'number' && v !== '' && v != null && c.min != null && v < c.min) er[c.k] = `Debe ser como mínimo ${c.min}.`
      else if (c.tipo === 'email' && v && !esEmail(v)) er[c.k] = 'Escribe un correo válido.'
      else if (c.val) { const m = c.val(v, d); if (m) er[c.k] = m }
    })
    setErr(er)
    if (Object.keys(er).length) return
    setEnviando(true)
    try { await onGuardar(d) } catch (x) { setMsg(x.message || 'No se pudo guardar.'); setEnviando(false) }
  }
  if (modo === 'ver') {
    return (
      <Modal titulo={titulo} onClose={onClose} ancho={720}>
        <dl className="ficha">{visibles.filter(c => c.tipo !== 'password').map(c => <div key={c.k}><dt>{c.t}</dt><dd>{mostrar(c, d)}</dd></div>)}</dl>
        {detalle?.(d)}
      </Modal>
    )
  }
  return (
    <Modal titulo={titulo} onClose={onClose} ancho={720} pie={<><button className="btn btn-sec" type="button" onClick={onClose}>Cancelar</button><button className="btn" form="crud-form" disabled={enviando}>Guardar</button></>}>
      <form id="crud-form" className="form-cols" onSubmit={guardar} noValidate>
        {visibles.map(c => (
          <div key={c.k} className={c.ancho ? 'ancho-total' : ''}>
            <Campo t={c.t + (c.req ? ' *' : '')} error={err[c.k]} ayuda={c.ayuda}>
              <Entrada c={c} d={d} set={set} />
              {c.medidor && <Medidor pass={d[c.k]} />}
            </Campo>
          </div>
        ))}
        {msg && <p className="error ancho-total" role="alert">{msg}</p>}
      </form>
    </Modal>
  )
}

// Tabla CRUD estándar: agregar, buscar, filtrar por estado, ver, editar, eliminar (a papelera) y restaurar.
export default function CrudTable({ tabla, titulo, singular = 'registro', columnas, campos, nuevo, filtros = [], extra, detalle, antes, despues, filas, sinActivar = false, vacio, protegido, sinAgregar = false, sinEliminar = false }) {
  const { aviso } = useUi()
  const { user } = useAuth()
  const todas = useT(tabla)
  const rows = filas ? filas(todas) : todas
  const [vista, setVista] = useState('activos')
  const [q, setQ] = useState('')
  const [fv, setFv] = useState({})
  const [pag, setPag] = useState(1)
  const [por, setPor] = useState(8)
  const [modal, setModal] = useState(null)
  const [conf, setConf] = useState(null)
  const txt = (r, c) => String(c.txt ? c.txt(r) : r[c.k] ?? '').toLowerCase()
  const cuenta = {
    activos: rows.filter(r => !r.eliminado && r.activo !== false).length, inactivos: rows.filter(r => !r.eliminado && r.activo === false).length,
    todos: rows.filter(r => !r.eliminado).length, papelera: rows.filter(r => r.eliminado).length,
  }
  const vis = rows.filter(r => {
    if (vista === 'papelera' ? !r.eliminado : r.eliminado) return false
    if (vista === 'activos' && r.activo === false) return false
    if (vista === 'inactivos' && r.activo !== false) return false
    if (q && !columnas.some(c => txt(r, c).includes(q.toLowerCase()))) return false
    return filtros.every(f => !fv[f.k] || String(r[f.k]) === fv[f.k])
  })
  const paginas = Math.max(1, Math.ceil(vis.length / por))
  const p = Math.min(pag, paginas)
  const pagina = vis.slice((p - 1) * por, p * por)
  const crear = () => ({ id: uid('r'), activo: true, eliminado: false, ...(nuevo ? nuevo() : {}) })
  // Cada operación va a la API; la tabla se recarga con lo que quedó en PostgreSQL.
  const ejecutar = async (operacion, mensaje) => {
    try { await operacion(); aviso(mensaje) } catch (e) { aviso(e.message, 'error') }
  }
  async function guardar(d) {
    const modo = modal.modo
    const fila = antes ? await antes(d, modo) : d
    await (modo === 'nuevo' ? crearEnApi(tabla, fila) : editar(tabla, fila))
    aviso(modo === 'nuevo' ? `${singular} creado` : `${singular} actualizado`)
    setModal(null)
  }
  return (
    <div className="crud">
      <div className="crud-cab">
        <label className="crud-bus"><Ic n="search" s={16} /><input value={q} onChange={e => { setQ(e.target.value); setPag(1) }} placeholder={`Buscar ${titulo.toLowerCase()}…`} aria-label="Buscar" /></label>
        {filtros.map(f => <select key={f.k} value={fv[f.k] || ''} onChange={e => { setFv({ ...fv, [f.k]: e.target.value }); setPag(1) }} aria-label={f.t}><option value="">{f.t}: todos</option>{f.opts.map(o => (typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.v} value={o.v}>{o.t}</option>))}</select>)}
        {!sinAgregar && <button className="btn" onClick={() => setModal({ modo: 'nuevo', fila: crear() })}><Ic n="plus" s={16} /> Agregar</button>}
      </div>
      <Tabs valor={vista} onChange={v => { setVista(v); setPag(1) }} tabs={[['activos', `Activos (${cuenta.activos})`], ['inactivos', `Inactivos (${cuenta.inactivos})`], ['todos', `Todos (${cuenta.todos})`], ['papelera', `Papelera (${cuenta.papelera})`]]} />
      {vis.length === 0 ? <Vacio texto={vista === 'papelera' ? 'La papelera está vacía.' : q ? 'No hay resultados para tu búsqueda.' : vacio || `Aún no hay ${titulo.toLowerCase()}. Usa “Agregar” para crear el primero.`} /> : (
        <div className="tabla-wrap"><table className="tabla">
          <thead><tr>{columnas.map(c => <th key={c.k}>{c.t}</th>)}<th className="acc">Acciones</th></tr></thead>
          <tbody>{pagina.map(r => (
            <tr key={r.id} className={r.eliminado ? 'borrado' : ''}>
              {columnas.map(c => <td key={c.k} data-t={c.t}>{c.render ? c.render(r) : String(r[c.k] ?? '—')}</td>)}
              <td className="acc">
                <button className="icono" title="Ver" aria-label="Ver" onClick={() => setModal({ modo: 'ver', fila: r })}><Ic n="eye" s={16} /></button>
                {!r.eliminado && <button className="icono" title="Editar" aria-label="Editar" onClick={() => setModal({ modo: 'editar', fila: r })}><Ic n="edit" s={16} /></button>}
                {!r.eliminado && !sinActivar && !protegido?.(r) && <button className={'switch' + (r.activo === false ? '' : ' on')} title={r.activo === false ? 'Activar' : 'Desactivar'} aria-label="Activar o desactivar" onClick={() => ejecutar(() => cambiarActivo(tabla, r.id, r.activo === false), `${singular} actualizado`)}><i /></button>}
                {!r.eliminado && extra?.(r)}
                {r.eliminado
                  ? <button className="icono ok" title="Restaurar" aria-label="Restaurar" onClick={() => ejecutar(() => restaurar(tabla, r.id), `${singular} restaurado`)}><Ic n="restore" s={16} /></button>
                  : protegido?.(r) || sinEliminar ? null : <button className="icono peligro" title="Eliminar" aria-label="Eliminar" onClick={() => setConf(r)}><Ic n="trash" s={16} /></button>}
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <div className="crud-pie">
        <span>Mostrando {vis.length ? (p - 1) * por + 1 : 0}–{Math.min(p * por, vis.length)} de {vis.length}</span>
        <select value={por} onChange={e => { setPor(+e.target.value); setPag(1) }} aria-label="Filas por página">{[8, 15, 30].map(n => <option key={n} value={n}>{n} por página</option>)}</select>
        <div className="paginacion"><button disabled={p === 1} onClick={() => setPag(p - 1)}>Anterior</button><span>{p} / {paginas}</span><button disabled={p === paginas} onClick={() => setPag(p + 1)}>Siguiente</button></div>
      </div>
      {modal && <Formulario key={modal.fila.id + modal.modo} modo={modal.modo} fila={modal.fila} campos={campos} detalle={detalle} onGuardar={guardar} onClose={() => setModal(null)} titulo={`${modal.modo === 'nuevo' ? 'Agregar' : modal.modo === 'editar' ? 'Editar' : 'Detalle de'} ${singular}`} />}
      {conf && <Confirmar titulo={`Eliminar ${singular}`} texto={`“${columnas[0].txt ? columnas[0].txt(conf) : conf[columnas[0].k]}” pasará a la papelera. No se borra definitivamente: puedes restaurarlo cuando quieras.`} ok="Enviar a la papelera" onOk={() => ejecutar(() => eliminar(tabla, conf.id), `${singular} enviado a la papelera`)} onClose={() => setConf(null)} />}
    </div>
  )
}
