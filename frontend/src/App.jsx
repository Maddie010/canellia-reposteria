import { Link, Route, Routes } from 'react-router-dom'
import Providers from './context/Providers.jsx'
import PublicLayout from './components/PublicLayout.jsx'
import AdminLayout, { AdminGuard } from './components/AdminLayout.jsx'
import { Vacio } from './components/Ui.jsx'
import { useAuth } from './lib/ctx.js'
import Inicio from './pages/publico/Inicio.jsx'
import Catalogo from './pages/publico/Catalogo.jsx'
import ProductoDetalle from './pages/publico/ProductoDetalle.jsx'
import Nosotros from './pages/publico/Nosotros.jsx'
import Dashboard from './pages/admin/Dashboard.jsx'
import Productos from './pages/admin/Productos.jsx'
import Usuarios from './pages/admin/Usuarios.jsx'
import Reportes from './pages/admin/Reportes.jsx'
import Seguridad from './pages/admin/Seguridad.jsx'
import { Login, Registro, Recuperar } from './pages/publico/Auth.jsx'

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
          <Route path="nosotros" element={<Nosotros />} />
          <Route path="login" element={<Login />} />
          <Route path="registro" element={<Registro />} />
          <Route path="recuperar" element={<Recuperar />} />
          <Route path="*" element={<NoEncontrado />} />
        </Route>
        <Route path="admin" element={<AdminGuard />}>
          <Route element={<AdminLayout />}>
            <Route index element={M('dashboard', <Dashboard />)} />
            <Route path="productos" element={M('productos', <Productos />)} />
            <Route path="usuarios" element={M('usuarios', <Usuarios />)} />
            <Route path="reportes" element={M('reportes', <Reportes />)} />
            <Route path="seguridad" element={M('seguridad', <Seguridad />)} />
          </Route>
        </Route>
      </Routes>
    </Providers>
  )
}
