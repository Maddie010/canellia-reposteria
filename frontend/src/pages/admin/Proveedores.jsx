import CrudTable from '../../components/CrudTable.jsx'
import { uid } from '../../lib/util.js'

export default function Proveedores() {
  return (
    <CrudTable tabla="proveedores" titulo="Proveedores" singular="proveedor" nuevo={() => ({ id: uid('pv'), nombre: '', razon: '', nit: '', telefono: '', email: '', direccion: '', suministra: '' })}
          columnas={[{ k: 'nombre', t: 'Nombre comercial' }, { k: 'nit', t: 'NIT' }, { k: 'telefono', t: 'Teléfono' }, { k: 'email', t: 'Correo' }, { k: 'suministra', t: 'Suministra' }]}
          campos={[
            { k: 'nombre', t: 'Nombre comercial', req: true }, { k: 'razon', t: 'Razón social' }, { k: 'nit', t: 'NIT (si corresponde)' }, { k: 'telefono', t: 'Teléfono', req: true },
            { k: 'email', t: 'Correo', tipo: 'email' }, { k: 'direccion', t: 'Dirección', ancho: true }, { k: 'suministra', t: 'Productos suministrados', tipo: 'textarea', ancho: true },
          ]} />
  )
}
