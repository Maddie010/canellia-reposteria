import { Link, Route, Routes } from 'react-router-dom'
import Providers from './context/Providers.jsx'
import PublicLayout from './components/PublicLayout.jsx'
import AdminLayout, { AdminGuard } from './components/AdminLayout.jsx'
import { Vacio } from './components/Ui.jsx'
import { useAuth } from './lib/ctx.js'
import Inicio from './pages/publico/Inicio.jsx'
import Catalogo from './pages/publico/Catalogo.jsx'
import ProductoDetalle from './pages/publico/ProductoDetalle.jsx'
import Personalizados from './pages/publico/Personalizados.jsx'
import CalendarioPublico from './pages/publico/CalendarioPublico.jsx'
import MisPedidos from './pages/publico/MisPedidos.jsx'
import PedidoDetalle from './pages/publico/PedidoDetalle.jsx'
import Nosotros from './pages/publico/Nosotros.jsx'
import Contacto from './pages/publico/Contacto.jsx'
import Carrito from './pages/publico/Carrito.jsx'
import Checkout from './pages/publico/Checkout.jsx'
import { Login, Registro, Recuperar, Reset } from './pages/publico/Auth.jsx'
import Perfil from './pages/publico/Perfil.jsx'
import { Comentarios, Sugerencias } from './pages/publico/Opiniones.jsx'
import Notificaciones from './pages/publico/Notificaciones.jsx'
import Favoritos from './pages/publico/Favoritos.jsx'
import Dashboard from './pages/admin/Dashboard.jsx'
import Pedidos from './pages/admin/Pedidos.jsx'
import CalendarioAdmin from './pages/admin/CalendarioAdmin.jsx'
import Productos from './pages/admin/Productos.jsx'
import Clientes from './pages/admin/Clientes.jsx'
import Ventas from './pages/admin/Ventas.jsx'
import Inventario from './pages/admin/Inventario.jsx'
import Recetas from './pages/admin/Recetas.jsx'
import Proveedores from './pages/admin/Proveedores.jsx'
import Reportes from './pages/admin/Reportes.jsx'
import Usuarios from './pages/admin/Usuarios.jsx'
import Seguridad from './pages/admin/Seguridad.jsx'
import Configuracion from './pages/admin/Configuracion.jsx'
import Promociones from './pages/admin/Promociones.jsx'
import Entregas from './pages/admin/Entregas.jsx'
import Atencion from './pages/admin/Atencion.jsx'
import Finanzas from './pages/admin/Finanzas.jsx'
import Compras from './pages/admin/Compras.jsx'
import Caja from './pages/admin/Caja.jsx'
import Produccion from './pages/admin/Produccion.jsx'
import Devoluciones from './pages/admin/Devoluciones.jsx'
import Auditoria from './pages/admin/Auditoria.jsx'

function Modulo({ k, children }) {
  const { puede } = useAuth()
  return puede(k) ? children : <Vacio texto="Tu usuario no tiene permiso para este módulo." />
}
const M = (k, el) => <Modulo k={k}>{el}</Modulo>
const NoEncontrado = () => <section className="sec sec-claro angosto"><Vacio texto="Esta página no existe."><Link className="btn" to="/">Volver al inicio</Link></Vacio></section>

export default function App() {
  return (
    <Providers>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Inicio />} />
          <Route path="catalogo" element={<Catalogo />} />
          <Route path="producto/:id" element={<ProductoDetalle />} />
          <Route path="personalizados" element={<Personalizados />} />
          <Route path="calendario" element={<CalendarioPublico />} />
          <Route path="mis-pedidos" element={<MisPedidos />} />
          <Route path="pedido/:id" element={<PedidoDetalle />} />
          <Route path="nosotros" element={<Nosotros />} />
          <Route path="contacto" element={<Contacto />} />
          <Route path="carrito" element={<Carrito />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="login" element={<Login />} />
          <Route path="registro" element={<Registro />} />
          <Route path="recuperar" element={<Recuperar />} />
          <Route path="reset/:token" element={<Reset />} />
          <Route path="perfil" element={<Perfil />} />
          <Route path="comentarios" element={<Comentarios />} />
          <Route path="sugerencias" element={<Sugerencias />} />
          <Route path="notificaciones" element={<Notificaciones />} />
          <Route path="favoritos" element={<Favoritos />} />
          <Route path="*" element={<NoEncontrado />} />
        </Route>
        <Route path="admin" element={<AdminGuard />}>
          <Route element={<AdminLayout />}>
            <Route index element={M('dashboard', <Dashboard />)} />
            <Route path="pedidos" element={M('pedidos', <Pedidos />)} />
            <Route path="calendario" element={M('calendario', <CalendarioAdmin />)} />
            <Route path="productos" element={M('productos', <Productos />)} />
            <Route path="clientes" element={M('clientes', <Clientes />)} />
            <Route path="ventas" element={M('ventas', <Ventas />)} />
            <Route path="inventario" element={M('inventario', <Inventario />)} />
            <Route path="recetas" element={M('recetas', <Recetas />)} />
            <Route path="proveedores" element={M('proveedores', <Proveedores />)} />
            <Route path="reportes" element={M('reportes', <Reportes />)} />
            <Route path="usuarios" element={M('usuarios', <Usuarios />)} />
            <Route path="seguridad" element={M('seguridad', <Seguridad />)} />
            <Route path="config" element={M('config', <Configuracion />)} />
            <Route path="promociones" element={M('promociones', <Promociones />)} />
            <Route path="entregas" element={M('entregas', <Entregas />)} />
            <Route path="atencion" element={M('atencion', <Atencion />)} />
            <Route path="finanzas" element={M('finanzas', <Finanzas />)} />
            <Route path="compras" element={M('compras', <Compras />)} />
            <Route path="caja" element={M('caja', <Caja />)} />
            <Route path="produccion" element={M('produccion', <Produccion />)} />
            <Route path="devoluciones" element={M('devoluciones', <Devoluciones />)} />
            <Route path="auditoria" element={M('auditoria', <Auditoria />)} />
          </Route>
        </Route>
      </Routes>
    </Providers>
  )
}
