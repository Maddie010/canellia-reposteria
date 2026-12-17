import { useState } from 'react'
import CrudTable from '../../components/CrudTable.jsx'
import { Foto } from '../../components/Marca.jsx'
import { Tabs } from '../../components/Ui.jsx'
import { useT } from '../../lib/db.js'
import { bs, uid } from '../../lib/util.js'
import { imgCat } from '../../lib/imagenes.js'

export default function Productos() {
  const [tab, setTab] = useState('productos')
  const cats = useT('categorias').filter(c => !c.eliminado)
  const catNombre = id => cats.find(c => c.id === id)?.nombre || id
  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['productos', 'Productos'], ['categorias', 'Categorías']]} />
      {tab === 'productos' ? (
        <CrudTable tabla="productos" titulo="Productos" singular="producto"
          nuevo={() => ({ id: uid('p'), nombre: '', categoria: '', precio: '', pres: [], desc: '', alergenos: [], imgPropia: '' })}
          filtros={[{ k: 'categoria', t: 'Categoría', opts: cats.map(c => ({ v: c.id, t: c.nombre })) }]}
          // Se conservan las demás presentaciones que ya existan; solo cambia el precio principal.
          antes={d => { const [primera = { n: 'Unidad' }, ...resto] = d.pres; return { ...d, pres: [{ ...primera, p: +d.precio }, ...resto], img: d.imgPropia ?? d.img ?? '' } }}
          columnas={[
            { k: 'nombre', t: 'Producto', render: r => <span className="celda-prod"><Foto src={r.img} alt={r.nombre} />{r.nombre}</span> },
            { k: 'categoria', t: 'Categoría', txt: r => catNombre(r.categoria), render: r => catNombre(r.categoria) },
            { k: 'precio', t: 'Precio', render: r => bs(r.precio) },
            { k: 'activo', t: 'Estado', render: r => (r.activo === false ? 'Inactivo' : 'Activo') },
          ]}
          campos={[
            { k: 'nombre', t: 'Nombre', req: true },
            { k: 'categoria', t: 'Categoría', tipo: 'select', opts: () => cats.map(c => ({ v: c.id, t: c.nombre })), req: true },
            { k: 'precio', t: 'Precio (Bs)', tipo: 'number', min: 0, req: true },
            { k: 'imgPropia', t: 'Fotografía (enlace)', tipo: 'url', ancho: true },
            { k: 'desc', t: 'Descripción', tipo: 'textarea', ancho: true },
          ]} />
      ) : (
        <CrudTable tabla="categorias" titulo="Categorías" singular="categoría" nuevo={() => ({ id: uid('cat'), nombre: '', icono: '🍰' })}
          columnas={[{ k: 'icono', t: 'Ícono' }, { k: 'nombre', t: 'Nombre' }]}
          campos={[{ k: 'nombre', t: 'Nombre de la categoría', req: true }, { k: 'icono', t: 'Ícono (emoji)', req: true }]} />
      )}
    </>
  )
}
