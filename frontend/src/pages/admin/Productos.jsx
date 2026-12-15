import { useState } from 'react'
import CrudTable from '../../components/CrudTable.jsx'
import { Foto } from '../../components/Marca.jsx'
import { Tabs } from '../../components/Ui.jsx'
import { useT } from '../../lib/db.js'
import { bs, uid } from '../../lib/util.js'
import { imgCat } from '../../data/catalogo.js'

const EditorPres = (v = [], set) => (
  <div className="editor-lista">
    {v.map((x, k) => (
      <div key={k} className="linea-add">
        <input value={x.n} onChange={e => set(v.map((y, j) => (j === k ? { ...y, n: e.target.value } : y)))} placeholder="Presentación" aria-label="Presentación" />
        <input type="number" min="0" value={x.p} onChange={e => set(v.map((y, j) => (j === k ? { ...y, p: +e.target.value } : y)))} aria-label="Precio" />
        <button type="button" className="icono" onClick={() => set(v.filter((_, j) => j !== k))} aria-label="Quitar">×</button>
      </div>
    ))}
    <button type="button" className="btn btn-sec btn-mini" onClick={() => set([...v, { n: '', p: 0 }])}>+ Presentación</button>
  </div>
)
export default function Productos() {
  const [tab, setTab] = useState('productos')
  const cats = useT('categorias').filter(c => !c.eliminado)
  const catNombre = id => cats.find(c => c.id === id)?.nombre || id
  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['productos', 'Productos'], ['categorias', 'Categorías']]} />
      {tab === 'productos' ? (
        <CrudTable tabla="productos" titulo="Productos" singular="producto"
          nuevo={() => ({ id: uid('p'), nombre: '', categoria: '', precio: 0, pres: [{ n: 'Unidad', p: 0 }], desc: '', alergenos: [], img: '', galeria: [], stock: 0, destacado: false, masVendido: false, nuevo: true, descuento: 0, ventas: 0 })}
          filtros={[{ k: 'categoria', t: 'Categoría', opts: cats.map(c => ({ v: c.id, t: c.nombre })) }]}
          antes={d => { if (!d.pres.length || d.pres.some(x => !x.n.trim())) throw new Error('Completa el nombre de cada presentación.'); const g = d.galeria?.length ? d.galeria : [imgCat(d.categoria, 1), imgCat(d.categoria, 2)]; return { ...d, precio: d.pres[0].p, img: d.img || imgCat(d.categoria), galeria: g } }}
          columnas={[
            { k: 'nombre', t: 'Producto', render: r => <span className="celda-prod"><Foto src={r.img} alt={r.nombre} />{r.nombre}</span> },
            { k: 'categoria', t: 'Categoría', txt: r => catNombre(r.categoria), render: r => catNombre(r.categoria) },
            { k: 'precio', t: 'Precio', render: r => bs(r.pres[0]?.p || r.precio) },
            { k: 'stock', t: 'Stock', render: r => <span className={r.stock <= 0 ? 'alerta' : ''}>{r.stock <= 0 ? 'Agotado' : r.stock}</span> },
          ]}
          campos={[
            { k: 'nombre', t: 'Nombre', req: true }, { k: 'categoria', t: 'Categoría', tipo: 'select', opts: () => cats.map(c => ({ v: c.id, t: c.nombre })), req: true },
            { k: 'stock', t: 'Stock disponible', tipo: 'number', min: 0, req: true },
            { k: 'pres', t: 'Presentaciones y precios (Bs)', ancho: true, render: EditorPres, ver: r => r.pres.map(x => `${x.n}: ${bs(x.p)}`).join(' · ') },
            { k: 'desc', t: 'Descripción', tipo: 'textarea', ancho: true }, 
            { k: 'alergenos', t: 'Alérgenos (separados por coma)', ancho: true, render: (v, set) => <input value={(v || []).join(', ')} onChange={e => set(e.target.value.split(',').map(x => x.trim()).filter(Boolean))} />, ver: r => (r.alergenos || []).join(', ') || '—' },
            { k: 'img', t: 'Fotografía (enlace)', tipo: 'url', ancho: true, ayuda: 'Si lo dejas vacío se usa una foto de la categoría.' },
            { k: 'destacado', t: 'Destacado en inicio', tipo: 'checkbox' }, { k: 'masVendido', t: 'Marcar como más vendido', tipo: 'checkbox' },
          ]} />
      ) : (
        <CrudTable tabla="categorias" titulo="Categorías" singular="categoría" nuevo={() => ({ id: uid('cat'), nombre: '', icono: '🍰' })}
          columnas={[{ k: 'icono', t: 'Ícono' }, { k: 'nombre', t: 'Nombre' }]}
          campos={[{ k: 'nombre', t: 'Nombre de la categoría', req: true }, { k: 'icono', t: 'Ícono (emoji)', req: true }]} />
      )}
    </>
  )
}
