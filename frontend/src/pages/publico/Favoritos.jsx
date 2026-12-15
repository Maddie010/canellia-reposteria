import { Link } from 'react-router-dom'
import ProductoCard from '../../components/ProductoCard.jsx'
import { Vacio } from '../../components/Ui.jsx'
import { useT } from '../../lib/db.js'
import { useI18n } from '../../lib/ctx.js'
import Tit from '../../components/Tit.jsx'
import Sugeridos from '../../components/Sugeridos.jsx'

export default function Favoritos() {
  const { t } = useI18n()
  const favs = useT('favoritos')
  const prods = useT('productos').filter(p => favs.includes(p.id) && !p.eliminado && p.activo !== false)
  return (
    <section className="sec sec-claro">
      <Tit nivel={1} className="titulo">{t('favoritos')}</Tit>
      {prods.length === 0 ? <Vacio texto="Aún no tienes favoritos. Toca el corazón de un producto para guardarlo aquí."><Link className="btn" to="/catalogo">{t('ver_catalogo')}</Link></Vacio> : <div className="grid-p">{prods.map(p => <ProductoCard key={p.id} p={p} />)}</div>}
      {prods.length === 0 && <Sugeridos titulo="Empieza por estos favoritos de nuestros clientes" />}
    </section>
  )
}
