import { CATEGORIAS, generarProductos, imgUrl } from './catalogo.js'
import { crearDatos } from './generador.js'
import { hoy, mas } from '../lib/util.js'

const INS = [
  ['Harina de trigo', 'Secos', 'kg', 38, 20, 7.5, 160], ['Azúcar blanca', 'Secos', 'kg', 25, 15, 6.8, 300], ['Mantequilla', 'Lácteos', 'kg', 6, 8, 52, 25], ['Huevos', 'Frescos', 'unid', 120, 60, 1.2, 12],
  ['Leche entera', 'Lácteos', 'l', 18, 10, 8.5, 6], ['Crema de leche', 'Lácteos', 'l', 5, 6, 28, 10], ['Chocolate cobertura', 'Chocolates', 'kg', 9, 5, 78, 240], ['Cacao en polvo', 'Chocolates', 'kg', 3, 2, 65, 300],
  ['Esencia de vainilla', 'Aromas', 'l', 1.5, 1, 90, 400], ['Frutillas', 'Frescos', 'kg', 4, 5, 24, 4], ['Queso crema', 'Lácteos', 'kg', 7, 4, 48, 20], ['Levadura', 'Secos', 'kg', 1.2, 1, 40, 90],
  ['Dulce de leche', 'Dulces', 'kg', 10, 5, 22, 120], ['Colorante rosa', 'Aromas', 'unid', 6, 3, 15, 365],
]
const insumos = () => INS.map((x, i) => ({ id: 'i' + (i + 1), nombre: x[0], categoria: x[1], unidad: x[2], stock: x[3], stockMin: x[4], precioCompra: x[5], vencimiento: mas(x[6]), foto: '', activo: true, eliminado: false }))
const recetas = () => [
  { id: 'r1', nombre: 'Torta Red Velvet (base)', productoId: 'p001', rendimiento: 12, tiempo: 90, temperatura: 175, procedimiento: '1. Mezclar secos.\n2. Batir mantequilla y azúcar.\n3. Integrar huevos, leche y colorante.\n4. Hornear 35 min.\n5. Rellenar con queso crema.', ingredientes: [{ insumoId: 'i1', cant: 0.5 }, { insumoId: 'i2', cant: 0.4 }, { insumoId: 'i3', cant: 0.25 }, { insumoId: 'i4', cant: 4 }, { insumoId: 'i11', cant: 0.3 }, { insumoId: 'i14', cant: 1 }], activo: true, eliminado: false },
  { id: 'r2', nombre: 'Torta de chocolate (base)', productoId: 'p002', rendimiento: 12, tiempo: 80, temperatura: 180, procedimiento: '1. Fundir chocolate.\n2. Batir huevos con azúcar.\n3. Incorporar harina y cacao.\n4. Hornear 40 min.\n5. Cubrir con ganache.', ingredientes: [{ insumoId: 'i1', cant: 0.4 }, { insumoId: 'i2', cant: 0.4 }, { insumoId: 'i7', cant: 0.3 }, { insumoId: 'i8', cant: 0.1 }, { insumoId: 'i4', cant: 4 }], activo: true, eliminado: false },
  { id: 'r3', nombre: 'Cupcakes de vainilla (docena)', productoId: 'p013', rendimiento: 12, tiempo: 50, temperatura: 170, procedimiento: '1. Cremar mantequilla y azúcar.\n2. Añadir huevos y vainilla.\n3. Alternar harina y leche.\n4. Hornear 20 min.', ingredientes: [{ insumoId: 'i1', cant: 0.3 }, { insumoId: 'i2', cant: 0.25 }, { insumoId: 'i3', cant: 0.15 }, { insumoId: 'i4', cant: 3 }, { insumoId: 'i9', cant: 0.02 }], activo: true, eliminado: false },
  { id: 'r4', nombre: 'Cookies de avena (30 u.)', productoId: 'p022', rendimiento: 30, tiempo: 40, temperatura: 170, procedimiento: '1. Mezclar mantequilla y azúcar.\n2. Añadir huevos.\n3. Integrar avena y harina.\n4. Hornear 12 min.', ingredientes: [{ insumoId: 'i1', cant: 0.4 }, { insumoId: 'i2', cant: 0.2 }, { insumoId: 'i3', cant: 0.2 }, { insumoId: 'i4', cant: 2 }], activo: true, eliminado: false },
]
const ordenes = () => [
  { id: 'o1', recetaId: 'r1', cantidad: 2, fecha: mas(1), estado: 'Planificada', notas: 'Pedidos del fin de semana', activo: true, eliminado: false },
  { id: 'o2', recetaId: 'r3', cantidad: 3, fecha: hoy(), estado: 'En proceso', notas: '', activo: true, eliminado: false },
  { id: 'o3', recetaId: 'r4', cantidad: 1, fecha: mas(-2), estado: 'Terminada', notas: '', activo: true, eliminado: false },
]
const proveedores = () => [
  ['Molinos del Altiplano', 'Molinos del Altiplano S.R.L.', '1023456017', '2-2456789', 'ventas@molinosaltiplano.bo', 'Av. Perú #450, El Alto', 'Harina, levadura'],
  ['Lácteos Illimani', 'Lácteos Illimani Ltda.', '1034567026', '2-2789012', 'pedidos@lacteosillimani.bo', 'Zona Villa Adela, El Alto', 'Leche, crema, mantequilla, queso crema'],
  ['Dulce Cacao Bolivia', 'Dulce Cacao Bolivia S.A.', '1045678035', '2-2234567', 'info@dulcecacao.bo', 'Calle Comercio #812, La Paz', 'Chocolate, cacao'],
  ['Granja Santa Rita', 'Granja Santa Rita', '', '71122334', 'granjasantarita@correo.com', 'Achocalla', 'Huevos'],
  ['Frutas del Valle', 'Frutas del Valle', '', '72233445', 'frutasdelvalle@correo.com', 'Mercado Rodríguez, La Paz', 'Frutillas, frutas frescas'],
].map((x, i) => ({ id: 'pv' + (i + 1), nombre: x[0], razon: x[1], nit: x[2], telefono: x[3], email: x[4], direccion: x[5], suministra: x[6], activo: true, eliminado: false }))
const galeria = () => ['1578985545062-69928b1d9587', '1464349095431-e9a21285b5f3', '1587668178277-295251f900ce', '1499636136210-6f4ee915583e', '1555507036-ab1f4038808a', '1511381939415-e44015466834', '1551024506-0bccd828d307', '1486427944299-d1955d23e34d'].map((x, i) => ({ id: 'ga' + i, titulo: 'Creación CANELLIA ' + (i + 1), img: imgUrl(x), activo: true, eliminado: false }))
const testimonios = () => [
  ['Valeria C.', 'La torta de mi boda fue la protagonista. Hermosa y deliciosa, todos pidieron la receta.'], ['Rodrigo A.', 'Los cupcakes llegaron perfectos a la oficina. Atención impecable y puntualidad.'],
  ['Camila F.', 'Mis macarons favoritos de La Paz. Se nota el cariño en cada detalle.'], ['Sofía G.', 'Pedí una torta personalizada para mi hija y superó lo que imaginé.'],
].map((x, i) => ({ id: 't' + i, nombre: x[0], texto: x[1], estrellas: 5, activo: true, eliminado: false }))
const faq = () => [
  ['¿Con cuánta anticipación debo pedir una torta?', 'Las tortas personalizadas se reservan con al menos 3 días de anticipación; en temporada alta recomendamos 7 días.'],
  ['¿Hacen entregas a domicilio?', 'Sí, en La Paz y zona sur. El costo depende de la distancia y se confirma al aceptar tu pedido.'],
  ['¿Cómo se paga el pedido?', 'Se solicita un anticipo y el saldo se paga al retirar o recibir. Aceptamos efectivo, transferencia y QR.'],
  ['¿Pueden preparar productos sin gluten o sin lácteos?', 'Consúltanos con anticipación: preparamos opciones especiales según disponibilidad.'],
  ['¿Puedo cancelar mi pedido?', 'Puedes solicitar la cancelación desde Mis pedidos. Aplican las políticas de cancelación vigentes.'],
].map((x, i) => ({ id: 'f' + i, pregunta: x[0], respuesta: x[1], activo: true, eliminado: false }))
const config = () => ({
  nombre: 'CANELLIA', eslogan: 'Pastelería artesanal · Est. 1996', direccion: 'Av. 6 de Agosto #2170, Sopocachi, La Paz', telefono: '+591 2 244 0000', whatsapp: '59170000000', correo: 'hola@canellia.bo', nit: '1020304050', lat: -16.5113, lng: -68.1260,
  moneda: 'Bs', redes: { instagram: 'https://instagram.com/', facebook: 'https://facebook.com/', tiktok: 'https://tiktok.com/' }, horarios: 'Lun–Sáb 08:00 a 20:00 · Dom 09:00 a 14:00', logoUrl: '',
  anticipacionDias: 3, anticipoPct: 50, capacidadDia: 4, metodosPago: ['Efectivo', 'Transferencia', 'QR'],
  politicaCancelacion: 'Cancelaciones con más de 72 horas de anticipación: devolución del 100% del anticipo. Entre 72 y 24 horas: 50%. Con menos de 24 horas no hay devolución.',
  notif: { pedidos: true, stock: true, correo: false }, fechasBloqueadas: [mas(9), mas(10)],
  banco: 'Banco Nacional de Bolivia', cuenta: '1000-123456-7', titular: 'CANELLIA Pastelería', qrUrl: '', envioGratisDesde: 400,
})
const repartidores = () => [['Luis Pérez', '71110001', 'Moto', 'Zona Sur'], ['Marcela Ortuño', '71110002', 'Bicicleta', 'Centro'], ['Jhonny Choque', '71110003', 'Auto', 'El Alto']].map((x, i) => ({ id: 'rp' + (i + 1), nombre: x[0], telefono: x[1], vehiculo: x[2], zona: x[3], activo: true, eliminado: false }))
const zonas = () => [['Centro', 10, 30], ['Sopocachi y Miraflores', 12, 35], ['Zona Sur', 20, 50], ['El Alto', 30, 70]].map((x, i) => ({ id: 'zn' + (i + 1), nombre: x[0], costo: x[1], minutos: x[2], activo: true, eliminado: false }))

// Las únicas dos promociones del sistema (ver lib/promos.js).
const promociones = () => [
  { id: 'pr1', codigo: 'DIA_MADRE', titulo: 'Día de la Madre', img: imgUrl('1464349095431-e9a21285b5f3'), descuentoPct: 50, condicion: 'madre', vigencia: 'fechas', desde: '05-20', hasta: '05-31', ventanaDias: 0, activo: true, eliminado: false },
  { id: 'pr2', codigo: 'CUMPLEANOS', titulo: 'Cumpleañeros', img: imgUrl('1558961363-fa8fdf82db35'), descuentoPct: 50, condicion: 'cumple', vigencia: 'fechas', desde: '', hasta: '', ventanaDias: 3, activo: true, eliminado: false },
]
const ADMIN = { id: 'u1', nombre: 'Elena Canelli', email: 'admin@canellia.com', hash: '6bed87c39009f20405c9e2e7faa3454e2e2021869495808d7d07cd0194e08c47', rol: 'administrador', activo: true, eliminado: false, telefono: '70000001', foto: '', creado: mas(-640) }

// Foto completa de la base de datos. La app usa un tamaño moderado (cabe en localStorage); el SQL usa uno mayor.
export function snapshot({ nClientes = 400, nPedidos = 900, nVentas = 700, semilla = 2026 } = {}) {
  const productos = generarProductos()
  const maestros = { zonas: zonas(), repartidores: repartidores(), insumos: insumos(), proveedores: proveedores(), productos }
  const promos = promociones()
  const g = crearDatos({ hoyISO: hoy(), nClientes, nPedidos, nVentas, semilla, maestros, promos })
  return {
    productos, categorias: CATEGORIAS.map(c => ({ id: c.id, nombre: c.nombre, icono: c.icono, activo: true, eliminado: false })), promociones: promos,
    zonas: maestros.zonas, repartidores: maestros.repartidores, insumos: maestros.insumos, recetas: recetas(), ordenes: ordenes(), proveedores: maestros.proveedores,
    galeria: galeria(), testimonios: testimonios(), faq: faq(), config: config(),
    usuarios: [ADMIN, ...g.usuarios.slice().reverse()], clientes: g.clientes.slice().reverse(), pedidos: g.pedidos, ventas: g.ventas.slice().reverse(),
    cajas: [{ id: 'cj0', fecha: hoy(), apertura: 200, horaApertura: '08:00', estado: 'Abierta', cierre: null, contado: null }, ...g.cajas.slice().reverse()],
    logs: g.logs, auditoria: g.auditoria, resenas: g.resenas, comentarios: g.comentarios, sugerencias: g.sugerencias, newsletter: g.newsletter,
    compras: g.compras.slice().reverse(), movimientos: g.movimientos, gastos: g.gastos, reclamos: g.reclamos, mensajes: g.mensajes, devoluciones: g.devoluciones, pagosCliente: g.pagosCliente,
    recordatorios: [{ id: 'rc1', texto: 'Comprar colorantes y cajas para macarons', fecha: mas(2) }],
    notificaciones: [], carrito: [], favoritos: [], intentos: {}, tokens: {}, borrador: null, sesion: null,
  }
}
let memo
const foto = () => (memo ??= snapshot())
const CLAVES = ['productos', 'categorias', 'promociones', 'zonas', 'repartidores', 'insumos', 'recetas', 'ordenes', 'proveedores', 'galeria', 'testimonios', 'faq', 'config', 'usuarios', 'clientes', 'pedidos', 'ventas', 'cajas', 'logs', 'auditoria', 'resenas', 'comentarios', 'sugerencias', 'newsletter', 'compras', 'movimientos', 'gastos', 'reclamos', 'mensajes', 'devoluciones', 'pagosCliente', 'recordatorios', 'notificaciones', 'carrito', 'favoritos', 'intentos', 'tokens', 'borrador', 'sesion']
export const SEED = Object.fromEntries(CLAVES.map(k => [k, () => structuredClone(foto()[k])]))
