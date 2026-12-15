import { useState } from 'react'
import CrudTable from '../../components/CrudTable.jsx'
import { Tabs } from '../../components/Ui.jsx'
import { getT, setT, useT } from '../../lib/db.js'
import { useUi } from '../../lib/ctx.js'
import { costoReceta } from '../../lib/finanzas.js'
import { bs, fecha, hoy, mas, uid } from '../../lib/util.js'

function EditorIng({ v = [], set }) {
  const insumos = useT('insumos').filter(i => !i.eliminado)
  return (
    <div className="editor-lista">
      {v.map((x, k) => {
        const ins = insumos.find(i => i.id === x.insumoId)
        return (
          <div key={k} className="linea-add">
            <select value={x.insumoId} onChange={e => set(v.map((y, j) => (j === k ? { ...y, insumoId: e.target.value } : y)))} aria-label="Insumo"><option value="">Insumo…</option>{insumos.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}</select>
            <input type="number" min="0" step="any" value={x.cant} onChange={e => set(v.map((y, j) => (j === k ? { ...y, cant: +e.target.value } : y)))} aria-label="Cantidad" />
            <span className="muted">{ins?.unidad || ''}</span>
            <button type="button" className="icono" onClick={() => set(v.filter((_, j) => j !== k))} aria-label="Quitar">×</button>
          </div>
        )
      })}
      <button type="button" className="btn btn-sec btn-mini" onClick={() => set([...v, { insumoId: '', cant: 1 }])}>+ Ingrediente</button>
    </div>
  )
}
export default function Recetas() {
  const { aviso } = useUi()
  const [tab, setTab] = useState('recetas')
  const recetas = useT('recetas').filter(r => !r.eliminado)
  const insumos = useT('insumos')
  const productos = useT('productos').filter(p => !p.eliminado)
  const rec = id => recetas.find(r => r.id === id)

  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['recetas', 'Recetas'], ['terminados', 'Productos terminados']]} />
      {tab === 'recetas' && (
        <CrudTable tabla="recetas" titulo="Recetas" singular="receta" nuevo={() => ({ id: uid('r'), nombre: '', productoId: '', rendimiento: 12, tiempo: 60, temperatura: 180, procedimiento: '', ingredientes: [{ insumoId: '', cant: 1 }] })}
          antes={d => { if (d.ingredientes.some(i => !i.insumoId || !(i.cant > 0))) throw new Error('Completa insumo y cantidad en cada ingrediente.'); return d }}
          columnas={[{ k: 'nombre', t: 'Receta' }, { k: 'rendimiento', t: 'Rinde', render: r => `${r.rendimiento} porciones` }, { k: 'tiempo', t: 'Tiempo', render: r => `${r.tiempo} min` }, { k: 'temperatura', t: 'Temp.', render: r => `${r.temperatura} °C` }, { k: 'costo', t: 'Costo', txt: () => '', render: r => bs(costoReceta(r, insumos)) }, { k: 'unit', t: 'Costo por porción', txt: () => '', render: r => bs(costoReceta(r, insumos) / (r.rendimiento || 1)) }]}
          campos={[
            { k: 'nombre', t: 'Nombre de la receta', req: true }, { k: 'productoId', t: 'Producto que elabora', tipo: 'select', opts: () => productos.map(p => ({ v: p.id, t: p.nombre })) },
            { k: 'rendimiento', t: 'Rendimiento (porciones/unidades)', tipo: 'number', min: 1, req: true }, { k: 'tiempo', t: 'Tiempo (minutos)', tipo: 'number', min: 1, req: true }, { k: 'temperatura', t: 'Temperatura (°C)', tipo: 'number', min: 0 },
            { k: 'ingredientes', t: 'Ingredientes, cantidades y unidades', ancho: true, render: (v, set) => <EditorIng v={v} set={set} />, ver: r => r.ingredientes.map(i => `${insumos.find(x => x.id === i.insumoId)?.nombre || '?'}: ${i.cant} ${insumos.find(x => x.id === i.insumoId)?.unidad || ''}`).join(' · ') },
            { k: 'procedimiento', t: 'Procedimiento de elaboración', tipo: 'textarea', ancho: true },
          ]} />
      )}
      {tab === 'terminados' && (
        <div className="tabla-wrap"><table className="tabla"><thead><tr><th>Producto</th><th>Stock terminado</th><th>Estado</th></tr></thead>
          <tbody>{productos.map(p => <tr key={p.id}><td>{p.nombre}</td><td>{p.stock}</td><td>{p.stock <= 0 ? <span className="alerta">Agotado</span> : p.stock < 8 ? 'Stock bajo' : 'Disponible'}</td></tr>)}</tbody></table></div>
      )}
    </>
  )
}
