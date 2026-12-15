import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Foto } from '../../components/Marca.jsx'
import { Vacio } from '../../components/Ui.jsx'
import Ic from '../../components/Icons.jsx'
import { setT, useT } from '../../lib/db.js'
import { useAuth, useI18n } from '../../lib/ctx.js'
import { bs } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'
import Sugeridos from '../../components/Sugeridos.jsx'

export default function Carrito() {
  const { t } = useI18n()
  const { user, esAdmin } = useAuth()
  const nav = useNavigate()
  const items = useT('carrito')
  const total = items.reduce((s, i) => s + i.precio * i.cant, 0)
  const cambiar = (i, d) => setT('carrito', c => c.map((x, k) => (k === i ? { ...x, cant: Math.max(1, x.cant + d) } : x)))
  // Aquí es el único punto donde se exige cuenta: al confirmar la compra.
  const confirmar = () => (user ? nav('/checkout') : nav('/login', { state: { from: '/checkout', motivo: 'Para confirmar tu pedido inicia sesión o crea tu cuenta. Tu carrito se mantiene.' } }))
  if (esAdmin) return <Navigate to="/admin" replace />
  return (
    <section className="sec sec-claro angosto">
      <Tit nivel={1} className="titulo" n="cart">{t('carrito')}</Tit>
      {items.length === 0 ? <Vacio texto="Tu carrito está vacío. Explora el catálogo y agrega algo dulce."><Link className="btn" to="/catalogo">{t('ver_catalogo')}</Link></Vacio> : (
        <>
          <ul className="cart-lista">
            {items.map((i, k) => (
              <li key={k}>
                <Foto src={i.img} alt={i.nombre} />
                <div><h3>{i.nombre}</h3><p className="muted">{i.pres}</p></div>
                <div className="cantidad"><button onClick={() => cambiar(k, -1)} aria-label="Menos">−</button><span>{i.cant}</span><button onClick={() => cambiar(k, 1)} aria-label="Más">+</button></div>
                <strong>{bs(i.precio * i.cant)}</strong>
                <button className="icono" onClick={() => setT('carrito', c => c.filter((_, x) => x !== k))} aria-label="Quitar"><Ic n="trash" /></button>
              </li>
            ))}
          </ul>
          <div className="cart-total"><span>{t('total')}</span><strong>{bs(total)}</strong></div>
          <div className="cart-acc"><button className="btn btn-sec" onClick={() => setT('carrito', [])}>Vaciar carrito</button><button className="btn" onClick={confirmar}>{t('confirmar')}</button></div>
        </>
      )}
      {items.length === 0 && <Sugeridos titulo="Algo dulce para empezar" />}
    </section>
  )
}
