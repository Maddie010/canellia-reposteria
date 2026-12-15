import ProductoCard from './ProductoCard.jsx'
import { useT } from '../lib/db.js'
import Tit from './Tit.jsx'

// Para que ninguna pantalla vacía quede sin nada que hacer: muestra los más vendidos.
export default function Sugeridos({ titulo = 'Te puede gustar', n = 4, excluir = [] }) {
  const lista = useT('productos').filter(p => p.activo !== false && !p.eliminado && p.stock > 0 && !excluir.includes(p.id)).sort((a, b) => b.ventas - a.ventas).slice(0, n)
  if (!lista.length) return null
  return (
    <div className="sugeridos">
      <Tit nivel={3}>{titulo}</Tit>
      <div className="grid-p">{lista.map(p => <ProductoCard key={p.id} p={p} />)}</div>
    </div>
  )
}
