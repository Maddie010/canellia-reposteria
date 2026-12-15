import { useState } from 'react'
import { Campo, Confirmar, Modal, Stat, Vacio } from '../../components/Ui.jsx'
import { auditar, getT, setT, useT } from '../../lib/db.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { costoReceta } from '../../lib/finanzas.js'
import { ahoraHM, bs, clase, fecha, hoy, mas, uid } from '../../lib/util.js'

const r3 = n => Math.round(n * 1000) / 1000
// Producción: órdenes ligadas a recetas, verificación de existencias y descuento del consumo REAL.
export default function Produccion() {
  const { user } = useAuth()
  const { aviso } = useUi()
  const ordenes = useT('ordenes').filter(o => !o.eliminado)
  const recetas = useT('recetas').filter(r => !r.eliminado)
  const insumos = useT('insumos')
  const usuarios = useT('usuarios').filter(u => u.rol === 'administrador' && u.activo)
  const [filtro, setFiltro] = useState('')
  const [form, setForm] = useState(null)
  const [cierre, setCierre] = useState(null)
  const [conf, setConf] = useState(null)
  const rec = id => recetas.find(r => r.id === id) || getT('recetas').find(r => r.id === id)
  const ins = id => insumos.find(i => i.id === id)
  const nec = (r, tandas) => (r ? r.ingredientes.map(i => ({ insumoId: i.insumoId, necesario: r3(i.cant * tandas), disponible: ins(i.insumoId)?.stock ?? 0 })) : [])
  const faltantes = (r, t) => nec(r, t).filter(x => x.disponible < x.necesario)
  const vis = ordenes.filter(o => !filtro || o.estado === filtro)
  const pend = ordenes.filter(o => o.estado === 'Planificada' || o.estado === 'En proceso')

  function guardar() {
    if (!form.recetaId) return aviso('Elige la receta.', 'error')
    if (!(form.cantidad >= 1)) return aviso('La cantidad de tandas debe ser al menos 1.', 'error')
    const nuevo = !getT('ordenes').some(o => o.id === form.id)
    setT('ordenes', l => (nuevo ? [form, ...l] : l.map(o => (o.id === form.id ? form : o))))
    auditar(user?.email, 'Producción', nuevo ? 'Creó orden de producción' : 'Editó orden de producción', form.id, null, { receta: rec(form.recetaId)?.nombre, tandas: form.cantidad, responsable: form.responsable })
    aviso(nuevo ? 'Orden creada' : 'Orden actualizada'); setForm(null)
  }
  function iniciar(o) {
    const r = rec(o.recetaId), f = faltantes(r, o.cantidad)
    if (f.length) return aviso(`No se puede iniciar: faltan ${f.map(x => `${r3(x.necesario - x.disponible)} ${ins(x.insumoId)?.unidad || ''} de ${ins(x.insumoId)?.nombre}`).join(', ')}.`, 'error')
    setT('ordenes', l => l.map(x => (x.id === o.id ? { ...x, estado: 'En proceso', inicio: hoy() + 'T' + ahoraHM() } : x)))
    auditar(user?.email, 'Producción', 'Inició producción', o.id, { estado: 'Planificada' }, { estado: 'En proceso' }); aviso('Producción iniciada')
  }
  function abrirCierre(o) {
    const r = rec(o.recetaId)
    setCierre({ o, real: Object.fromEntries(nec(r, o.cantidad).map(x => [x.insumoId, x.necesario])), unidades: r.rendimiento * o.cantidad })
  }
  function terminar() {
    const { o, real, unidades } = cierre, r = rec(o.recetaId)
    const sin = Object.entries(real).find(([id, v]) => !(v >= 0) || v === '' || (ins(id)?.stock ?? 0) < v)
    if (sin) return aviso(`El consumo de ${ins(sin[0])?.nombre} no es válido o supera el stock disponible.`, 'error')
    if (!(unidades >= 0) || unidades === '') return aviso('Escribe las unidades producidas.', 'error')
    const ingr = Object.entries(real).map(([insumoId, v]) => ({ insumoId, planificado: r3(r.ingredientes.find(i => i.insumoId === insumoId).cant * o.cantidad), real: +v }))
    setT('insumos', l => l.map(x => { const g = ingr.find(i => i.insumoId === x.id); return g ? { ...x, stock: r3(x.stock - g.real) } : x }))
    setT('movimientos', l => [...ingr.filter(g => g.real > 0).map(g => ({ id: uid('m'), insumoId: g.insumoId, tipo: 'Salida', cantidad: g.real, fecha: hoy(), motivo: `Producción ${r.nombre} (${o.id})` })), ...l])
    if (r.productoId) setT('productos', ps => ps.map(p => (p.id === r.productoId ? { ...p, stock: p.stock + (+unidades) } : p)))
    const costoReal = Math.round(ingr.reduce((s, g) => s + g.real * (ins(g.insumoId)?.precioCompra || 0), 0) * 100) / 100
    setT('ordenes', l => l.map(x => (x.id === o.id ? { ...x, estado: 'Terminada', fin: hoy() + 'T' + ahoraHM(), consumo: ingr, unidadesProducidas: +unidades, costoReal } : x)))
    auditar(user?.email, 'Producción', 'Terminó producción y descontó insumos', o.id, { estado: 'En proceso' }, { estado: 'Terminada', consumo: ingr.map(g => `${ins(g.insumoId)?.nombre}: ${g.real}`).join(', '), unidades: +unidades })
    aviso('Producción terminada: insumos descontados y producto sumado al stock.'); setCierre(null)
  }
  const cancelar = o => { setT('ordenes', l => l.map(x => (x.id === o.id ? { ...x, estado: 'Cancelada' } : x))); auditar(user?.email, 'Producción', 'Canceló orden', o.id, { estado: o.estado }, { estado: 'Cancelada' }); setConf(null); aviso('Orden cancelada') }

  const rForm = form && rec(form.recetaId)
  return (
    <>
      <div className="stats">
        <Stat t="Órdenes activas" v={pend.length} tono="dorado" sub="Planificadas o en proceso" />
        <Stat t="Terminadas este mes" v={ordenes.filter(o => o.estado === 'Terminada' && (o.fin || o.fecha || '').startsWith(hoy().slice(0, 7))).length} />
        <Stat t="Insumos bajo el mínimo" v={insumos.filter(i => i.stock <= (i.minimo ?? 0) && !i.eliminado).length} tono="rosa" />
      </div>
      <div className="crud-cab">
        <select value={filtro} onChange={e => setFiltro(e.target.value)} aria-label="Estado"><option value="">Todos los estados</option>{['Planificada', 'En proceso', 'Terminada', 'Cancelada'].map(x => <option key={x}>{x}</option>)}</select>
        <button className="btn" onClick={() => setForm({ id: uid('o'), recetaId: '', cantidad: 1, fecha: mas(1), estado: 'Planificada', responsable: user?.nombre || '', notas: '', activo: true, eliminado: false })}>Nueva orden de producción</button>
      </div>
      {vis.length === 0 ? <Vacio texto="Sin órdenes de producción. Crea una a partir de una receta." /> : (
        <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Orden</th><th>Receta</th><th>Tandas</th><th>Fecha</th><th>Responsable</th><th>Estado</th><th>Insumos</th><th>Acciones</th></tr></thead>
          <tbody>{vis.slice(0, 50).map(o => { const r = rec(o.recetaId), f = r ? faltantes(r, o.cantidad) : []; const act = o.estado === 'Planificada' || o.estado === 'En proceso'
            return (<tr key={o.id}><td>{o.id}</td><td>{r?.nombre || '—'}</td><td>{o.cantidad}</td><td>{fecha(o.fecha)}</td><td>{o.responsable || '—'}</td><td><span className={clase(o.estado)}>{o.estado}</span></td>
              <td>{o.estado === 'Terminada' ? `Costo real ${bs(o.costoReal || 0)}` : act ? (f.length ? <span className="alerta">Faltan {f.length}</span> : 'Suficientes') : '—'}</td>
              <td className="acciones">{o.estado === 'Planificada' && <><button className="btn btn-mini" onClick={() => iniciar(o)}>Iniciar</button><button className="btn btn-mini btn-sec" onClick={() => setForm(o)}>Editar</button></>}
                {o.estado === 'En proceso' && <button className="btn btn-mini" onClick={() => abrirCierre(o)}>Registrar consumo y terminar</button>}
                {act && <button className="btn btn-mini btn-sec" onClick={() => setConf(o)}>Cancelar</button>}</td></tr>) })}</tbody></table></div>
      )}
      {form && (
        <Modal titulo={getT('ordenes').some(o => o.id === form.id) ? 'Editar orden' : 'Nueva orden de producción'} ancho={720} onClose={() => setForm(null)} pie={<><button className="btn btn-sec" onClick={() => setForm(null)}>Cancelar</button><button className="btn" onClick={guardar}>Guardar orden</button></>}>
          <div className="form-grid">
            <Campo t="Receta"><select value={form.recetaId} onChange={e => setForm({ ...form, recetaId: e.target.value })}><option value="">Selecciona…</option>{recetas.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select></Campo>
            <Campo t="Cantidad de tandas"><input type="number" min="1" value={form.cantidad} onChange={e => setForm({ ...form, cantidad: e.target.value === '' ? '' : +e.target.value })} /></Campo>
            <Campo t="Fecha de producción"><input type="date" value={form.fecha} onChange={e => setForm({ ...form, fecha: e.target.value })} /></Campo>
            <Campo t="Responsable"><input list="resp" value={form.responsable} onChange={e => setForm({ ...form, responsable: e.target.value })} /><datalist id="resp">{usuarios.map(u => <option key={u.id} value={u.nombre} />)}</datalist></Campo>
          </div>
          <Campo t="Notas"><textarea rows="2" value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} /></Campo>
          {rForm && <>
            <p className="fila"><span>Rinde</span><b>{rForm.rendimiento * (form.cantidad || 0)} unidades · costo estimado {bs(costoReceta(rForm, insumos) * (form.cantidad || 0))}</b></p>
            <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Insumo</th><th>Necesario</th><th>Disponible</th><th>Estado</th></tr></thead>
              <tbody>{nec(rForm, form.cantidad || 0).map(x => <tr key={x.insumoId}><td>{ins(x.insumoId)?.nombre}</td><td>{x.necesario} {ins(x.insumoId)?.unidad}</td><td>{x.disponible}</td><td className={x.disponible < x.necesario ? 'alerta' : ''}>{x.disponible < x.necesario ? `Faltan ${r3(x.necesario - x.disponible)}` : 'OK'}</td></tr>)}</tbody></table></div></>}
        </Modal>
      )}
      {cierre && (
        <Modal titulo={`Terminar ${cierre.o.id}: consumo real`} ancho={680} onClose={() => setCierre(null)} pie={<><button className="btn btn-sec" onClick={() => setCierre(null)}>Volver</button><button className="btn" onClick={terminar}>Descontar insumos y terminar</button></>}>
          <p className="muted">Ajusta lo realmente usado. Eso es lo que se descuenta del inventario.</p>
          <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Insumo</th><th>Planificado</th><th>Consumo real</th><th>Disponible</th></tr></thead>
            <tbody>{Object.entries(cierre.real).map(([id, v]) => <tr key={id}><td>{ins(id)?.nombre}</td><td>{nec(rec(cierre.o.recetaId), cierre.o.cantidad).find(x => x.insumoId === id)?.necesario} {ins(id)?.unidad}</td>
              <td><input type="number" min="0" step="any" value={v} onChange={e => setCierre({ ...cierre, real: { ...cierre.real, [id]: e.target.value === '' ? '' : +e.target.value } })} /></td><td>{ins(id)?.stock}</td></tr>)}</tbody></table></div>
          <Campo t="Unidades producidas"><input type="number" min="0" value={cierre.unidades} onChange={e => setCierre({ ...cierre, unidades: e.target.value === '' ? '' : +e.target.value })} /></Campo>
        </Modal>
      )}
      {conf && <Confirmar titulo="Cancelar orden" texto={`La orden ${conf.id} se cancelará. No se descuenta ningún insumo.`} ok="Cancelar orden" onClose={() => setConf(null)} onOk={() => cancelar(conf)} />}
    </>
  )
}
