// Generador determinista de la base de datos de CANELLIA (misma fuente para la app y para el SQL).
import { mejorPromo } from '../lib/promos.js'

const NOM_F = ['María', 'Lucía', 'Valeria', 'Camila', 'Sofía', 'Daniela', 'Andrea', 'Carla', 'Paola', 'Fernanda', 'Gabriela', 'Mariana', 'Natalia', 'Patricia', 'Rosario', 'Verónica', 'Alejandra', 'Claudia', 'Karen', 'Jimena', 'Silvia', 'Rocío', 'Ximena', 'Noelia', 'Lourdes', 'Elizabeth', 'Mónica', 'Pamela', 'Adriana', 'Carolina', 'Beatriz', 'Cecilia', 'Dayana', 'Estefanía', 'Flavia', 'Griselda', 'Ingrid', 'Johana', 'Katherine', 'Leticia']
const NOM_M = ['Carlos', 'Andrés', 'Diego', 'Rodrigo', 'Marco', 'Luis', 'Jorge', 'Miguel', 'Fernando', 'Javier', 'Ricardo', 'Daniel', 'Pablo', 'Sergio', 'Gustavo', 'Álvaro', 'Héctor', 'Iván', 'Juan', 'José', 'Mauricio', 'Nelson', 'Óscar', 'Raúl', 'Roberto', 'Santiago', 'Tomás', 'Víctor', 'Walter', 'Alejandro', 'Bruno', 'Cristian', 'David', 'Eduardo', 'Franz', 'Gonzalo', 'Hugo', 'Jaime', 'Kevin', 'Limbert']
const APE = ['Quispe', 'Mamani', 'Condori', 'Flores', 'Rojas', 'Vargas', 'Choque', 'Gutiérrez', 'Villarroel', 'Salazar', 'Aliaga', 'Lima', 'Huanca', 'Copa', 'Apaza', 'Ticona', 'Callisaya', 'Calle', 'Chambi', 'Fernández', 'Gómez', 'López', 'Pérez', 'Rodríguez', 'Torrez', 'Mendoza', 'Cruz', 'Rivera', 'Morales', 'Castro', 'Ortuño', 'Zambrana', 'Arce', 'Montaño', 'Suárez', 'Camacho', 'Terrazas', 'Peñaranda', 'Crespo', 'Velasco', 'Ibáñez', 'Paz', 'Soria', 'Sejas', 'Claros', 'Rocha', 'Medina', 'Vega', 'Ramos', 'Guzmán', 'Cáceres', 'Luna', 'Burgos', 'Antezana', 'Nina', 'Colque', 'Yujra', 'Limachi', 'Layme', 'Poma', 'Challco', 'Siñani', 'Laura', 'Cussi', 'Tarqui', 'Mollo', 'Alanoca']
const BARRIOS = ['Calacoto', 'Achumani', 'Obrajes', 'Sopocachi', 'Miraflores', 'San Miguel', 'Irpavi', 'Cota Cota', 'Villa Fátima', 'Los Pinos', 'Centro', 'San Pedro', 'Seguencoma', 'Auquisamaña', 'Alto Obrajes', 'Villa Adela', 'Ciudad Satélite']
const CALLES = ['Calle 3', 'Calle 8', 'Calle 12', 'Calle 15', 'Calle 21', 'Av. Busch', 'Av. Arce', 'Av. 6 de Agosto', 'Calle Jaén', 'Av. Costanera', 'Av. Ballivián', 'Calle Montenegro', 'Av. Las Américas', 'Calle Rosendo Gutiérrez']
const DEPTOS = ['LP', 'LP', 'LP', 'LP', 'LP', 'LP', 'CB', 'SC', 'OR', 'PT', 'CH', 'TJ']
const DOMINIOS = ['correo.com', 'mail.bo', 'ejemplo.com.bo']
const EVENTOS = ['Cumpleaños', 'Boda', 'Bautizo', 'Aniversario', 'Quince años', 'Baby shower', 'Graduación', 'Día de la Madre']
const HORAS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00']
const METODOS = ['Efectivo', 'Efectivo', 'QR', 'QR', 'Transferencia']
const NAV = ['Chrome', 'Chrome', 'Edge', 'Firefox', 'Safari']
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '')
const f2 = n => Math.round(n * 100) / 100

function rng(semilla) {
  let a = semilla >>> 0
  const next = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const int = (x, y) => x + Math.floor(next() * (y - x + 1))
  return { next, int, pick: arr => arr[Math.floor(next() * arr.length)], chance: p => next() < p, pad: (n, l = 2) => String(n).padStart(l, '0'), int2: int }
}
const addDias = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const dow = iso => new Date(iso + 'T12:00:00Z').getUTCDay()

export function crearDatos({ hoyISO: H, nClientes = 400, nPedidos = 900, nVentas = 700, semilla = 2026, maestros, promos }) {
  const R = rng(semilla)
  const { zonas, repartidores, insumos, proveedores, productos } = maestros
  const prom = promos
  const iso = n => addDias(H, n)
  const hora = () => `${R.pad(R.int(8, 19))}:${R.pad(R.int(0, 59))}`
  const metodo = () => R.pick(METODOS)

  // ---------- Clientes ----------
  const BASE = [
    ['María Fernanda Quispe', '6543210 LP', '71234567', 'cliente@canellia.com', 'Calle 21 de Calacoto #345', true, true], ['Carlos Mamani Choque', '4321098 LP', '72345678', 'carlos.mamani@correo.com', 'Av. Busch #1020, Miraflores', false, false],
    ['Lucía Rojas Vargas', '7654321 LP', '73456789', 'lucia.rojas@correo.com', 'Calle Jaén #54, Casco Viejo', true, true], ['Andrés Salazar', '5432109 LP', '74567890', 'andres.salazar@correo.com', 'Zona Sur, Achumani, Calle 5', false, false],
    ['Valeria Condori', '8765432 LP', '75678901', 'valeria.condori@correo.com', 'Av. Arce #2500, Sopocachi', true, false], ['Diego Villarroel', '3210987 LP', '76789012', 'diego.villarroel@correo.com', 'Obrajes, Calle 3 #120', false, false],
    ['Camila Flores', '9876543 LP', '77890123', 'camila.flores@correo.com', 'San Miguel, Calle Montenegro', true, true], ['Rodrigo Aliaga', '2109876 LP', '78901234', 'rodrigo.aliaga@correo.com', 'Irpavi, Av. Costanera', false, false],
    ['Sofía Gutiérrez', '1098765 LP', '79012345', 'sofia.gutierrez@correo.com', 'Calacoto, Calle 15', true, false], ['Marco Antonio Lima', '6789012 LP', '70123456', 'marco.lima@correo.com', 'Villa Fátima, Av. Las Américas', false, false],
  ]
  const nacAleatorio = (minEdad, maxEdad) => `${+H.slice(0, 4) - R.int(minEdad, maxEdad)}-${R.pad(R.int(1, 12))}-${R.pad(R.int(1, 28))}`
  const cumpleEn = (offset, edad) => { const d = iso(offset); return `${+H.slice(0, 4) - edad}-${d.slice(5)}` }
  const clientes = [], mujeres = new Set()
  for (let i = 0; i < nClientes; i++) {
    const creado = iso(-Math.floor(620 * (1 - i / nClientes)) - R.int(0, 2))
    let c
    if (i < BASE.length) {
      const b = BASE[i]
      const nac = i === 0 ? cumpleEn(0, 31) : i === 2 ? cumpleEn(2, 38) : i === 8 ? cumpleEn(-3, 27) : nacAleatorio(22, 60)
      c = { nombre: b[0], ci: b[1], telefono: b[2], email: b[3], direccion: b[4], fechaNacimiento: nac, esMadre: b[5] && i !== 4 && i !== 8 ? true : false }
      if (b[5] || ['María', 'Lucía', 'Valeria', 'Camila', 'Sofía'].includes(b[0].split(' ')[0])) mujeres.add(i)
    } else {
      const mujer = R.chance(0.54), nombre = R.pick(mujer ? NOM_F : NOM_M), a1 = R.pick(APE), a2 = R.pick(APE)
      const edad = R.int(18, 68)
      c = {
        nombre: `${nombre} ${a1} ${a2}`, ci: `${R.int(3000000, 9999999)} ${R.pick(DEPTOS)}`, telefono: `7${R.int(1000000, 9999999)}`,
        email: `${slug(nombre)}.${slug(a1)}${i + 1}@${R.pick(DOMINIOS)}`, direccion: `${R.pick(CALLES)} #${R.int(10, 2900)}, ${R.pick(BARRIOS)}`,
        fechaNacimiento: nacAleatorio(edad, edad), esMadre: mujer && edad >= 24 && R.chance(0.55),
      }
      if (mujer) mujeres.add(i)
    }
    clientes.push({
      id: 'c' + (i + 1), ...c, observaciones: R.chance(0.12) ? R.pick(['Prefiere entrega por la tarde.', 'Alergia a las nueces.', 'Cliente frecuente.', 'Pide factura.', 'Sin gluten.']) : '',
      activo: !R.chance(0.03), eliminado: i > 20 && R.chance(0.01), creado,
    })
  }
  // asegura cumpleañeros cercanos a hoy (para probar la promoción)
  for (let k = 0; k < 6 && 12 + k * 7 < nClientes; k++) clientes[12 + k * 7].fechaNacimiento = cumpleEn(R.int(-2, 2), R.int(20, 50))

  // ---------- Usuarios (rol cliente) ----------
  const HASH_CLI = '519f24a823b10612516c33f438f12967a179ab77d6e7d2af68f3b9f2631345a7' // Cliente123!
  const usuariosCli = []
  clientes.forEach((c, i) => {
    if (i > 9 && !R.chance(0.9)) return
    usuariosCli.push({ id: i === 0 ? 'u3' : 'u' + (100 + i), nombre: c.nombre, email: c.email, hash: HASH_CLI, rol: 'cliente', clienteId: c.id, activo: c.activo, eliminado: c.eliminado, telefono: c.telefono, foto: '', creado: c.creado })
  })

  // ---------- Pedidos ----------
  const porDiaCumple = {}
  clientes.forEach((c, i) => { (porDiaCumple[c.fechaNacimiento.slice(5)] ||= []).push(i) })
  const madres = clientes.map((c, i) => (c.esMadre ? i : -1)).filter(i => i >= 0)
  const creadoOrden = clientes.map(c => c.creado)
  const hasta = d => { let lo = 0, hi = creadoOrden.length; while (lo < hi) { const m = (lo + hi) >> 1; if (creadoOrden[m] < d) lo = m + 1; else hi = m } return lo }
  const peso = off => { const d = iso(off), md = d.slice(5), w = dow(d); return 1 + (w === 5 || w === 6 ? 0.7 : 0) + (md >= '05-18' && md <= '05-27' ? 3.2 : 0) + (md >= '12-15' && md <= '12-24' ? 2 : 0) + (md >= '10-30' && md <= '11-02' ? 0.8 : 0) + (off > -10 ? 1.6 : 0) }
  const pesos = Array.from({ length: 366 }, (_, k) => peso(-365 + k))
  const totalPeso = pesos.reduce((s, x) => s + x, 0)
  const sorteaDia = () => { let t = R.next() * totalPeso; for (let k = 0; k < 366; k++) { t -= pesos[k]; if (t <= 0) return -365 + k } return 0 }
  const popular = productos.filter(p => p.activo !== false)
  const sumaVentas = popular.reduce((s, p) => s + p.ventas, 0)
  const prodPopular = () => { let t = R.next() * sumaVentas; for (const p of popular) { t -= p.ventas; if (t <= 0) return p } return popular[0] }
  const ocupado = {}
  const crudos = []
  for (let n = 0; n < nPedidos; n++) {
    const pers = R.chance(0.14)
    const dc = sorteaDia(), Dc = iso(dc)
    const nDisp = hasta(Dc)
    if (nDisp < 1) continue
    let ci
    if (madres.length && Dc.slice(5) >= '05-20' && Dc.slice(5) <= '05-31' && R.chance(0.7)) {
      const cand = madres.filter(i => clientes[i].creado < Dc); ci = cand.length ? R.pick(cand) : -1
    } else if (R.chance(0.1)) {
      const cand = []; for (let k = -3; k <= 3; k++) (porDiaCumple[addDias(Dc, k).slice(5)] || []).forEach(i => { if (clientes[i].creado < Dc) cand.push(i) })
      ci = cand.length ? R.pick(cand) : -1
    } else ci = -1
    if (ci < 0) ci = Math.min(nDisp - 1, Math.floor(Math.pow(R.next(), 1.4) * nDisp))
    const cli = clientes[ci]
    let d = addDias(Dc, pers ? R.int(5, 14) : R.int(1, 7))
    if (d >= H) { let g = 0; while ((ocupado[d] || 0) >= 3 && g++ < 20) d = addDias(d, 1); ocupado[d] = (ocupado[d] || 0) + 1 }
    let items, personalizado = null
    if (pers) {
      const porciones = R.pick([12, 15, 20, 25, 30, 40]), pisos = porciones > 25 ? R.int(2, 3) : R.int(1, 2), evento = R.pick(EVENTOS)
      personalizado = { evento, porciones, pisos, forma: R.pick(['Redonda', 'Cuadrada', 'Corazón']), sabor: R.pick(['Vainilla', 'Chocolate', 'Red Velvet', 'Tres leches']), relleno: R.pick(['Dulce de leche', 'Crema pastelera', 'Frutillas con crema']), cobertura: R.pick(['Crema de mantequilla', 'Ganache de chocolate', 'Fondant blanco', 'Fondant rosa']), decoracion: R.pick(['Sencilla', 'Flores de azúcar', 'Figuras modeladas', 'Temática completa']), dedicatoria: R.pick(['Felicidades', 'Feliz día', 'Con cariño', '']) }
      items = [{ pid: 'custom', nombre: `Torta de ${evento.toLowerCase()}`, pres: `${porciones} porciones · ${pisos} ${pisos === 1 ? 'piso' : 'pisos'}`, precio: porciones * 9 + (pisos - 1) * 60 + R.pick([0, 20, 40, 80, 120]) + R.pick([0, 60, 120]), cant: 1 }]
    } else {
      items = []
      const usados = new Set()
      for (let k = R.int(1, 4); k > 0; k--) {
        const p = prodPopular(); if (usados.has(p.id)) continue; usados.add(p.id)
        const pr = p.pres[R.chance(0.6) ? 0 : R.int(0, p.pres.length - 1)]
        items.push({ pid: p.id, nombre: p.nombre, pres: pr.n, precio: pr.p, cant: R.chance(0.7) ? R.int(1, 2) : R.int(3, 6) })
      }
    }
    crudos.push({ Dc, d, cli, ci, pers, items, personalizado, h: Dc === H ? `${R.pad(R.int(6, 8))}:${R.pad(R.int(0, 59))}` : hora(), dom: R.chance(0.4) })
  }
  crudos.sort((a, b) => (a.Dc + a.h).localeCompare(b.Dc + b.h))
  const pedidos = [], pagosCliente = [], devoluciones = []
  const usados = []
  crudos.forEach((x, k) => {
    const id = 'CNL-' + (1001 + k), c = x.cli
    const subtotal = x.items.reduce((s, i) => s + i.precio * i.cant, 0)
    const previos = pedidos.filter(p => p.clienteId === c.id)
    const mp = mejorPromo(c, prom, previos, subtotal, x.Dc)
    const aplicar = c.id !== 'c1' && mp && R.chance(0.78) ? mp : null // c1 es la cliente de demostración: su promoción queda disponible
    const descuento = aplicar ? aplicar.descuento : 0
    const zona = x.dom ? R.pick(zonas) : null
    const envio = zona ? (subtotal - descuento >= 400 ? 0 : zona.costo) : 0
    const total = f2(subtotal - descuento + envio)
    const dd = x.d
    let estado
    if (dd < H) estado = R.chance(0.9) ? 'Entregado' : R.chance(0.7) ? 'Cancelado' : 'Rechazado'
    else if (x.Dc === H) estado = R.chance(0.7) ? 'Pendiente' : 'Confirmado'
    else if (dd === H) estado = R.chance(0.8) ? 'Por entregar' : 'En preparación'
    else if (dd === addDias(H, 1)) estado = R.chance(0.5) ? 'En preparación' : 'Confirmado'
    else estado = R.chance(0.55) ? 'Confirmado' : 'Pendiente'
    const hist = [{ estado: 'Pendiente', fecha: x.Dc, hora: x.h }]
    const pasos = { Confirmado: 1, 'En preparación': 2, 'Por entregar': 3, Entregado: 4 }
    const orden = ['Confirmado', 'En preparación', 'Por entregar', 'Entregado']
    const hastaPaso = pasos[estado] || 0
    for (let s = 0; s < hastaPaso; s++) hist.push({ estado: orden[s], fecha: s === 3 ? dd : s === 2 ? addDias(dd, -1 + (dd > x.Dc ? 0 : 1)) : addDias(x.Dc, Math.min(s + 1, Math.max(0, (dd > x.Dc ? 1 : 0)))), hora: `${R.pad(R.int(8, 18))}:${R.pad(R.int(0, 59))}` })
    if (estado === 'Cancelado' || estado === 'Rechazado') hist.push({ estado, fecha: addDias(x.Dc, R.int(0, 2)), hora: hora() })
    const pagos = []
    if (estado === 'Entregado') {
      if (R.chance(0.6)) { const a = f2(total * 0.5); pagos.push({ id: `g${k}-1`, fecha: addDias(x.Dc, 0), monto: a, metodo: metodo() }, { id: `g${k}-2`, fecha: dd, monto: f2(total - a), metodo: metodo() }) } else pagos.push({ id: `g${k}-1`, fecha: dd, monto: total, metodo: metodo() })
    } else if (['Confirmado', 'En preparación', 'Por entregar'].includes(estado)) pagos.push({ id: `g${k}-1`, fecha: addDias(x.Dc, 0), monto: f2(total * 0.5), metodo: metodo() })
    else if (estado === 'Cancelado' && R.chance(0.5)) pagos.push({ id: `g${k}-1`, fecha: x.Dc, monto: f2(total * 0.5), metodo: metodo() })
    const ped = {
      id, clienteId: c.id, clienteNombre: c.nombre, telefono: c.telefono, tipo: x.pers ? 'Personalizado' : 'Catálogo', items: x.items, descuento, envio, promocion: aplicar ? aplicar.registro : null,
      pagos, estado, repartidor: zona && estado === 'Entregado' ? R.pick(repartidores).nombre : '',
      entrega: { tipo: zona ? 'Domicilio' : 'Recojo', direccion: zona ? c.direccion : '', zonaId: zona ? zona.id : '', fecha: dd, hora: R.pick(HORAS), estadoEntrega: estado === 'Entregado' ? 'Entregado' : zona ? (estado === 'Por entregar' ? 'Asignado' : 'Sin asignar') : 'Pendiente' },
      personalizado: x.personalizado, metodoAnticipo: pagos[0]?.metodo || metodo(), creado: `${x.Dc}T${x.h}`, historial: hist,
      cancelacionSolicitada: ['Confirmado', 'Pendiente'].includes(estado) && R.chance(0.04), notas: R.chance(0.1) ? R.pick(['Sin nueces, por favor.', 'Entregar en recepción.', 'Es sorpresa.', 'Llamar al llegar.']) : '', ingredientesDescontados: estado === 'Entregado',
    }
    pedidos.push(ped)
    if (estado === 'Pendiente' && R.chance(0.4)) pagosCliente.push({ id: 'pc' + (pagosCliente.length + 1), pedidoId: id, clienteNombre: c.nombre, monto: f2(total * 0.5), metodo: 'QR', referencia: `OP-${R.int(10000, 99999)}`, url: 'https://ejemplo.com/comprobante-qr.jpg', fecha: x.Dc, estado: 'Por verificar', motivo: '' })
    if (estado === 'Cancelado' && pagos.length) devoluciones.push({ id: 'dv' + (devoluciones.length + 1), pedidoId: id, clienteNombre: c.nombre, tipo: 'Cancelación', motivo: R.pick(['Cambió la fecha del evento.', 'Ya no lo necesita.', 'Problema personal.']), pagado: pagos[0].monto, monto: R.chance(0.5) ? pagos[0].monto : f2(pagos[0].monto * 0.5), estado: R.pick(['Solicitada', 'Aprobada', 'Devuelta']), respuesta: '', fecha: addDias(x.Dc, 1) })
    usados.push(0)
  })
  // pedidos del cliente de demostración (c1) para probar "Mis pedidos"
  const c1 = clientes[0]
  ;[['Confirmado', 3], ['Pendiente', 6], ['Entregado', -20], ['Entregado', -75]].forEach(([estado, off], j) => {
    const p = productos[(j * 7 + 2) % productos.length], pr = p.pres[0], id = 'CNL-' + (1001 + pedidos.length)
    const total = pr.p * 2
    pedidos.push({
      id, clienteId: c1.id, clienteNombre: c1.nombre, telefono: c1.telefono, tipo: 'Catálogo', items: [{ pid: p.id, nombre: p.nombre, pres: pr.n, precio: pr.p, cant: 2 }], descuento: 0, envio: 0, promocion: null,
      pagos: estado === 'Entregado' ? [{ id: `gd${j}`, fecha: iso(off), monto: total, metodo: 'QR' }] : estado === 'Confirmado' ? [{ id: `gd${j}`, fecha: iso(-1), monto: f2(total / 2), metodo: 'Transferencia' }] : [], estado, repartidor: '',
      entrega: { tipo: 'Recojo', direccion: '', zonaId: '', fecha: iso(off), hora: '12:00', estadoEntrega: estado === 'Entregado' ? 'Entregado' : 'Pendiente' }, personalizado: null, metodoAnticipo: 'QR',
      creado: `${iso(off - 5)}T10:00`, historial: [{ estado: 'Pendiente', fecha: iso(off - 5), hora: '10:00' }], cancelacionSolicitada: false, notas: '', ingredientesDescontados: estado === 'Entregado',
    })
  })

  // ---------- Ventas de mostrador ----------
  const ventas = []
  const vd = Array.from({ length: nVentas }, () => ({ dc: sorteaDia(), h: hora() })).sort((a, b) => (a.dc - b.dc) || a.h.localeCompare(b.h))
  vd.forEach((v, k) => {
    const items = []
    for (let q = R.int(1, 3); q > 0; q--) { const p = prodPopular(); items.push({ pid: p.id, nombre: p.nombre, precio: p.pres[0].p, cant: R.int(1, 3) }) }
    const sub = items.reduce((s, i) => s + i.precio * i.cant, 0)
    const cl = R.chance(0.2) ? clientes[R.int(0, Math.min(clientes.length - 1, 120))] : null
    ventas.push({ id: 'V-' + (1001 + k), fecha: iso(v.dc), hora: v.h, items, subtotal: sub, descuento: 0, total: sub, metodo: metodo(), cliente: cl ? cl.nombre : 'Mostrador', clienteId: cl ? cl.id : '', promocion: null, estado: R.chance(0.03) ? 'Anulada' : 'Completada', usuario: 'Elena Canelli' })
  })

  // ---------- Cajas diarias (últimos 90 días) ----------
  const cajas = []
  for (let off = -90; off < 0; off++) {
    const f = iso(off); if (dow(f) === 0 && R.chance(0.5)) continue
    const efectivo = ventas.filter(v => v.fecha === f && v.estado === 'Completada' && v.metodo === 'Efectivo').reduce((s, v) => s + v.total, 0) + pedidos.flatMap(p => p.pagos).filter(g => g.fecha === f && g.metodo === 'Efectivo').reduce((s, g) => s + g.monto, 0)
    const esperado = f2(200 + efectivo), dif = R.chance(0.75) ? 0 : R.pick([-5, -2, 3, 10, -10])
    cajas.push({ id: 'cj' + (cajas.length + 1), fecha: f, apertura: 200, horaApertura: '08:00', estado: 'Cerrada', horaCierre: '20:00', esperado, contado: f2(esperado + dif), diferencia: dif, cierre: null })
  }

  // ---------- Accesos (log), auditoría, reseñas, opiniones ----------
  const logs = []
  for (let k = 0; k < Math.max(60, Math.round(nClientes * 0.9)); k++) {
    const off = -R.int(0, 60), admin = R.chance(0.3), u = admin ? 'admin@canellia.com' : R.pick(usuariosCli).email, t0 = new Date(iso(off) + `T${R.pad(R.int(7, 21))}:${R.pad(R.int(0, 59))}:00Z`)
    const nav = R.pick(NAV), ip = `${R.pick([190, 181, 200])}.${R.int(100, 190)}.${R.int(1, 250)}.${R.int(1, 250)}`
    if (R.chance(0.06)) logs.push({ id: 'l' + logs.length, usuario: u, evento: 'intento fallido', ip, navegador: nav, fecha: t0.toISOString() })
    logs.push({ id: 'l' + logs.length, usuario: u, evento: 'ingreso', ip, navegador: nav, fecha: t0.toISOString() }, { id: 'l' + logs.length, usuario: u, evento: 'salida', ip, navegador: nav, fecha: new Date(t0.getTime() + R.int(5, 90) * 60000).toISOString() })
  }
  logs.sort((a, b) => b.fecha.localeCompare(a.fecha))
  const MODS = [['Pedidos', 'Cambió el estado del pedido'], ['Productos', 'Editó el producto'], ['Clientes', 'Editó al cliente'], ['Inventario', 'Registró movimiento de'], ['Promociones', 'Editó la promoción'], ['Ventas', 'Anuló la venta']]
  const auditoria = Array.from({ length: Math.min(300, Math.round(nPedidos / 3)) }, (_, k) => { const [m, a] = R.pick(MODS); return { id: 'au' + k, fecha: new Date(iso(-R.int(0, 45)) + `T${R.pad(R.int(8, 19))}:00:00Z`).toISOString(), usuario: 'admin@canellia.com', modulo: m, accion: a, registro: m === 'Pedidos' ? pedidos[R.int(0, pedidos.length - 1)].id : m === 'Ventas' ? ventas[R.int(0, ventas.length - 1)].id : '' } }).sort((a, b) => b.fecha.localeCompare(a.fecha))
  const TXT = { 5: ['Delicioso, volveré a pedir.', 'Perfecta para el cumpleaños de mi hija.', 'La mejor de La Paz.', 'Llegó puntual y bellísima.'], 4: ['Muy rica, un poco dulce.', 'Buena presentación.', 'Cumplió lo que prometían.'], 3: ['Estaba bien, esperaba más sabor.'], 2: ['Llegó tarde.'] }
  const resenas = Array.from({ length: Math.round(nClientes * 0.4) }, (_, k) => { const e = R.pick([5, 5, 5, 4, 4, 4, 3, 2]), c = clientes[R.int(0, clientes.length - 1)]; return { id: 'rs' + (k + 1), productoId: prodPopular().id, nombre: `${c.nombre.split(' ')[0]} ${c.nombre.split(' ')[1][0]}.`, estrellas: e, texto: R.pick(TXT[e]), estado: R.chance(0.9) ? 'Publicada' : 'Pendiente', fecha: iso(-R.int(1, 200)) } })
  const comentarios = Array.from({ length: 24 }, (_, k) => { const c = clientes[R.int(0, clientes.length - 1)]; return { id: 'co' + (k + 1), nombre: c.nombre.split(' ')[0], texto: R.pick(['El mejor red velvet que he probado en La Paz.', 'Excelente atención y la entrega llegó a tiempo.', 'Los cupcakes fueron un éxito en la oficina.', 'Muy lindos los detalles de la torta.', 'Gracias por la promoción de cumpleaños, ¡estaba deliciosa!', 'Feliz Día de la Madre con CANELLIA, gracias.']), fecha: iso(-R.int(1, 90)), aprobado: true, eliminado: false, activo: true } })
  const sugerencias = Array.from({ length: 10 }, (_, k) => ({ id: 'su' + (k + 1), nombre: clientes[R.int(0, 60)].nombre.split(' ')[0], texto: R.pick(['Sería lindo tener tortas veganas.', 'Agreguen más opciones sin gluten.', 'Quisiera cupcakes de maracuyá.', 'Podrían abrir los domingos por la tarde.', 'Cajas de regalo para San Valentín.']), fecha: iso(-R.int(1, 90)), aprobado: true, eliminado: false, activo: true }))
  const newsletter = clientes.filter((_, i) => i % 3 === 0).map(c => ({ nombre: c.nombre.split(' ')[0], email: c.email }))

  // ---------- Compras, movimientos, gastos, reclamos ----------
  const compras = Array.from({ length: Math.max(20, Math.round(nPedidos / 20)) }, (_, k) => { const ins = R.pick(insumos), cant = R.int(2, 60), costo = f2(ins.precioCompra * (0.92 + R.next() * 0.16)); return { id: 'cp' + (k + 1), proveedorId: R.pick(proveedores).id, insumoId: ins.id, cantidad: cant, costo, total: f2(cant * costo), estadoPago: R.chance(0.85) ? 'Pagado' : 'Pendiente', comprobante: 'F-' + (2201 + k), fecha: iso(-R.int(1, 360)), activo: true, eliminado: false } }).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const movimientos = [...compras.map((c, k) => ({ id: 'm' + k, insumoId: c.insumoId, tipo: 'Entrada', cantidad: c.cantidad, fecha: c.fecha, motivo: `Compra ${c.comprobante}` })),
    ...Array.from({ length: Math.round(nPedidos / 5) }, (_, k) => { const ins = R.pick(insumos), mer = R.chance(0.12); return { id: 'mv' + k, insumoId: ins.id, tipo: mer ? 'Merma' : 'Salida', cantidad: f2(R.int(1, 40) / 4), fecha: iso(-R.int(0, 360)), motivo: mer ? R.pick(['Producto vencido', 'Se cayó en producción', 'Mal almacenado']) : 'Producción' } })].sort((a, b) => b.fecha.localeCompare(a.fecha))
  const GAS = [['Alquiler', 'Alquiler del local', 3500], ['Servicios básicos', 'Luz y agua', 640], ['Sueldos', 'Planilla de personal', 5200], ['Transporte', 'Combustible de reparto', 320], ['Marketing', 'Publicidad en redes', 450], ['Mantenimiento', 'Mantenimiento de hornos', 380], ['Servicios básicos', 'Gas', 210], ['Otros', 'Material de limpieza', 150]]
  const gastos = []
  for (let m = 0; m < 12; m++) GAS.forEach((g, k) => gastos.push({ id: 'gs' + (gastos.length + 1), fecha: iso(-m * 30 - 2 - k), categoria: g[0], concepto: g[1], monto: f2(g[2] * (0.9 + R.next() * 0.25)), metodo: k % 2 ? 'Transferencia' : 'Efectivo', comprobante: 'G-' + (301 + gastos.length), activo: true, eliminado: false }))
  const entregados = pedidos.filter(p => p.estado === 'Entregado')
  const ASU = [['Reclamo', 'Entrega con retraso', 'El pedido llegó tarde.'], ['Reclamo', 'Producto diferente', 'La decoración no era la acordada.'], ['Consulta', 'Opciones sin gluten', '¿Tienen tortas sin gluten?'], ['Sugerencia', 'Más horarios', '¿Podrían atender más tarde?'], ['Reclamo', 'Producto aplastado', 'La caja llegó golpeada.']]
  const reclamos = Array.from({ length: Math.round(nPedidos / 25) + 6 }, (_, k) => { const p = R.pick(entregados), a = R.pick(ASU), est = R.pick(['Abierto', 'En proceso', 'Resuelto', 'Resuelto']); return { id: 'rc' + (k + 1), clienteNombre: p.clienteNombre, pedidoId: p.id, tipo: a[0], asunto: a[1], mensaje: a[2], estado: est, respuesta: est === 'Abierto' ? '' : 'Gracias por avisarnos, lo estamos revisando.', fecha: iso(-R.int(0, 120)) } })
  const mensajes = Array.from({ length: 20 }, (_, k) => ({ id: 'ms' + (k + 1), nombre: `${R.pick(NOM_F)} ${R.pick(APE)}`, email: `contacto${k + 1}@${R.pick(DOMINIOS)}`, mensaje: R.pick(['Quisiera cotizar 60 cupcakes para una boda.', '¿Hacen entregas los domingos?', '¿Tienen cajas para regalo?', 'Necesito una torta para 80 personas.']), fecha: iso(-R.int(0, 60)), estado: R.pick(['Nuevo', 'Respondido', 'Respondido']), respuesta: '' }))

  return { clientes, usuarios: usuariosCli, pedidos, ventas, cajas, logs, auditoria, resenas, comentarios, sugerencias, newsletter, compras, movimientos, gastos, reclamos, mensajes, devoluciones, pagosCliente }
}
