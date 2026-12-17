import { useCallback, useEffect, useState } from 'react'
import Ic from '../../components/Icons.jsx'
import { Campo, Confirmar, Modal, Tabs, Vacio } from '../../components/Ui.jsx'
import { api } from '../../lib/api.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { Medidor } from '../publico/Auth.jsx'

const VACIO = { nombre: '', email: '', rol: 'cliente', telefono: '', fechaNacimiento: '', password: '' }

function Formulario({ inicial, onClose, onGuardado }) {
  const nuevo = !inicial.id
  const [f, setF] = useState(inicial)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const campo = k => ({ value: f[k] || '', onChange: e => setF(x => ({ ...x, [k]: e.target.value })) })

  async function guardar(e) {
    e.preventDefault()
    setEnviando(true)
    const body = { nombre: f.nombre, email: f.email.trim(), rol: f.rol, telefono: f.telefono || '' }
    if (f.password) body.password = f.password
    if (f.rol === 'cliente' && f.fechaNacimiento) body.fechaNacimiento = f.fechaNacimiento
    try {
      await api(nuevo ? '/usuarios' : `/usuarios/${f.id}`, { method: nuevo ? 'POST' : 'PUT', body })
      onGuardado(nuevo)
    } catch (x) { setError(x.message); setEnviando(false) }
  }

  return (
    <Modal titulo={nuevo ? 'Agregar usuario' : 'Editar usuario'} onClose={onClose} ancho={720}
      pie={<><button type="button" className="btn btn-sec" onClick={onClose}>Cancelar</button><button className="btn" form="usuario-form" disabled={enviando}>Guardar</button></>}>
      <form id="usuario-form" className="form-cols" onSubmit={guardar} noValidate>
        <div><Campo t="Nombre completo *"><input {...campo('nombre')} /></Campo></div>
        <div><Campo t="Correo *"><input type="email" {...campo('email')} autoComplete="off" /></Campo></div>
        <div><Campo t="Rol *"><select {...campo('rol')}><option value="cliente">cliente</option><option value="administrador">administrador</option></select></Campo></div>
        <div><Campo t={f.rol === 'cliente' ? 'Teléfono *' : 'Teléfono'}><input {...campo('telefono')} /></Campo></div>
        {f.rol === 'cliente' && <div><Campo t="Fecha de nacimiento *"><input type="date" {...campo('fechaNacimiento')} /></Campo></div>}
        <div>
          <Campo t={nuevo ? 'Contraseña *' : 'Nueva contraseña (opcional)'}><input type="password" {...campo('password')} autoComplete="new-password" /></Campo>
          <Medidor pass={f.password} />
        </div>
        {error && <p className="error ancho-total" role="alert">{error}</p>}
      </form>
    </Modal>
  )
}

export default function Usuarios() {
  const { user } = useAuth()
  const { aviso } = useUi()
  const [lista, setLista] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [vista, setVista] = useState('activos')
  const [form, setForm] = useState(null)
  const [borrar, setBorrar] = useState(null)
  const cargar = useCallback(() => api('/usuarios').then(l => { setLista(l); setError('') }).catch(e => setError(e.message)), [])
  useEffect(() => { cargar() }, [cargar])

  async function ejecutar(ruta, opciones, mensaje) {
    try { await api(ruta, opciones); aviso(mensaje); await cargar() } catch (e) { aviso(e.message, 'error') }
  }

  if (error) return <p className="error" role="alert">No se pudieron cargar los usuarios: {error}</p>
  if (!lista) return <p className="muted">Cargando usuarios…</p>
  const grupos = {
    activos: lista.filter(u => !u.eliminado && u.activo),
    inactivos: lista.filter(u => !u.eliminado && !u.activo),
    papelera: lista.filter(u => u.eliminado),
  }
  const vis = grupos[vista].filter(u => `${u.nombre} ${u.email} ${u.rol}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="crud">
      <div className="crud-cab">
        <label className="crud-bus"><Ic n="search" s={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar usuarios…" aria-label="Buscar" /></label>
        <button className="btn" onClick={() => setForm(VACIO)}><Ic n="plus" s={16} /> Agregar</button>
      </div>
      <Tabs valor={vista} onChange={setVista} tabs={[['activos', `Activos (${grupos.activos.length})`], ['inactivos', `Inactivos (${grupos.inactivos.length})`], ['papelera', `Papelera (${grupos.papelera.length})`]]} />
      {vis.length === 0 ? <Vacio texto="No hay usuarios en esta lista." /> : (
        <div className="tabla-wrap"><table className="tabla tabla-usuarios">
          <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th className="acc">Acciones</th></tr></thead>
          <tbody>{vis.map(u => (
            <tr key={u.id}>
              <td data-t="Nombre">{u.nombre}</td><td data-t="Correo">{u.email}</td><td data-t="Rol">{u.rol}</td>
              <td className="acc">
                {u.eliminado
                  ? <button className="icono ok" title="Restaurar" aria-label="Restaurar" onClick={() => ejecutar(`/usuarios/${u.id}/restaurar`, { method: 'POST' }, 'Usuario restaurado')}><Ic n="restore" s={16} /></button>
                  : <>
                    <button className="icono" title="Editar" aria-label="Editar" onClick={() => setForm({ ...VACIO, ...u })}><Ic n="edit" s={16} /></button>
                    {u.id !== user.id && <>
                      <button className={'switch' + (u.activo ? ' on' : '')} aria-label={u.activo ? 'Desactivar' : 'Activar'} onClick={() => ejecutar(`/usuarios/${u.id}/activo`, { method: 'PATCH', body: { activo: !u.activo } }, 'Estado actualizado')}><i /></button>
                      <button className="icono peligro" title="Eliminar" aria-label="Eliminar" onClick={() => setBorrar(u)}><Ic n="trash" s={16} /></button>
                    </>}
                  </>}
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {form && <Formulario inicial={form} onClose={() => setForm(null)} onGuardado={nuevo => { setForm(null); aviso(nuevo ? 'Usuario creado' : 'Usuario actualizado'); cargar() }} />}
      {borrar && <Confirmar titulo="Eliminar usuario" texto={`“${borrar.nombre}” pasará a la papelera y podrás restaurarlo.`} ok="Enviar a la papelera" onOk={() => ejecutar(`/usuarios/${borrar.id}`, { method: 'DELETE' }, 'Usuario enviado a la papelera')} onClose={() => setBorrar(null)} />}
    </div>
  )
}
