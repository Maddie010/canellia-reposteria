import { useState } from 'react'
import CrudTable from '../../components/CrudTable.jsx'
import { Modal, Tabs } from '../../components/Ui.jsx'
import { addLog, getT, setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { MODULOS, fuerza, hoy, sha, uid } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

function Reset({ u }) {
  const { aviso } = useUi()
  const [temp, setTemp] = useState(null)
  async function generar() {
    const t = 'Cnl#' + Math.random().toString(36).slice(2, 8) + '9A'
    const hash = await sha(t)
    setT('usuarios', l => l.map(x => (x.id === u.id ? { ...x, hash } : x)))
    addLog(u.email, 'contraseña restablecida por administración')
    setTemp(t); aviso('Contraseña restablecida')
  }
  return (
    <>
      <button className="btn btn-mini btn-sec" onClick={generar}>Restablecer clave</button>
      {temp && <Modal titulo="Contraseña temporal" onClose={() => setTemp(null)} ancho={420}><p>Entrega esta contraseña a {u.nombre}. Solo se muestra ahora:</p><p className="clave"><code>{temp}</code></p></Modal>}
    </>
  )
}
function Actividad({ u }) {
  const logs = useT('logs').filter(l => l.usuario === u.email).slice(0, 8)
  return <><Tit nivel={4}>Actividad reciente</Tit>{logs.length === 0 ? <p className="muted">Sin actividad registrada.</p> : <ul className="hist">{logs.map(l => <li key={l.id}>{new Date(l.fecha).toLocaleString('es-BO')} · {l.evento} · {l.navegador}</li>)}</ul>}</>
}
export default function Usuarios() {
  const { user } = useAuth()
  const [tab, setTab] = useState('usuarios')
  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['usuarios', 'Usuarios'], ['permisos', 'Roles y permisos']]} />
      {tab === 'usuarios' ? (
        <CrudTable tabla="usuarios" titulo="Usuarios" singular="usuario" protegido={r => r.id === user.id}
          filtros={[{ k: 'rol', t: 'Rol', opts: ['administrador', 'cliente'] }]}
          nuevo={() => ({ id: uid('u'), nombre: '', email: '', telefono: '', rol: 'administrador', pass: '', foto: '' })}
          antes={async (d, modo) => {
            const { pass, ...resto } = d
            const email = d.email.trim().toLowerCase()
            if (getT('usuarios').some(u => u.id !== d.id && u.email === email && !u.eliminado)) throw new Error('Ese correo ya está registrado.')
            if (modo !== 'nuevo') return { ...resto, email }
            if (fuerza(pass).pts < 3) throw new Error('La contraseña es débil. Usa 8+ caracteres con mayúsculas, minúsculas, números o símbolos.')
            let clienteId
            if (d.rol === 'cliente') {
              clienteId = uid('c')
              setT('clientes', c => [{ id: clienteId, nombre: d.nombre, ci: '', telefono: d.telefono, email, direccion: '', observaciones: '', activo: true, eliminado: false, creado: hoy() }, ...c])
            }
            return { ...resto, email, hash: await sha(pass), ...(clienteId ? { clienteId } : {}) }
          }}
          detalle={u => <Actividad u={u} />} extra={r => <Reset u={r} />}
          columnas={[{ k: 'nombre', t: 'Nombre' }, { k: 'email', t: 'Correo' }, { k: 'rol', t: 'Rol' }, { k: 'telefono', t: 'Teléfono' }]}
          campos={[
            { k: 'nombre', t: 'Nombre completo', req: true }, { k: 'email', t: 'Correo', tipo: 'email', req: true }, { k: 'telefono', t: 'Teléfono' },
            { k: 'rol', t: 'Rol', tipo: 'select', opts: ['administrador', 'cliente'], req: true, val: (v, d) => (d.id === user.id && v !== 'administrador' ? 'No puedes quitarte tu propio rol de administrador.' : '') },
            { k: 'pass', t: 'Contraseña inicial', tipo: 'password', req: true, solo: 'nuevo', medidor: true, ayuda: 'Débil, intermedia o fuerte: no se admiten contraseñas débiles.' },
          ]} />
      ) : (
        <div className="panel angosto">
          <Tit nivel={3}>Qué puede hacer cada rol</Tit>
          <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Acción</th><th>Administrador</th><th>Cliente</th></tr></thead><tbody>
            {[['Ver el sitio público', true, true], ['Agregar al carrito, comprar y pedir tortas personalizadas', false, true], ['Mis pedidos, favoritos, reseñas y perfil', false, true], ['Entrar al panel administrativo', true, false], ['Gestionar pedidos, ventas, inventario y reportes', true, false], ['Gestionar usuarios, seguridad y configuración', true, false]].map(([a, ad, cl]) => <tr key={a}><td>{a}</td><td>{ad ? 'Sí' : '—'}</td><td>{cl ? 'Sí' : '—'}</td></tr>)}
          </tbody></table></div>
          <Tit nivel={4}>Módulos del administrador</Tit>
          <ul className="permisos">{MODULOS.map(m => <li key={m.k}>{m.t}</li>)}</ul>
        </div>
      )}
    </>
  )
}
