// Elige el ícono de un título según su texto. Si no hay coincidencia usa una estrella.
const REGLAS = [
  [/destacad|vendid|valor|misi|visi|resena|opini|calific/, 'star'], [/categor|promoc|cupon|oferta/, 'tag'],
  [/galer|foto|imagen/, 'image'], [/testimon|comentari|mensaje|escribenos/, 'chat'], [/sugerenc|pregunta|ayuda/, 'bulb'],
  [/contact|telefono|whatsapp/, 'phone'], [/correo|suscri|comunidad|recuperar/, 'mail'],
  [/contrasena|seguridad|politica|privacidad|acceso|rol|permiso|servicio/, 'shield'],
  [/iniciar sesion|crear cuenta|cuenta|perfil|usuario|datos personales|cliente|equipo|nosotros|quienes/, 'user'],
  [/calendario|fecha|reserva|recordatorio|produccion/, 'calendar'], [/hora|horario|actividad|historial|seguimiento/, 'clock'],
  [/entrega|zona|domicilio|proveedor|compra/, 'truck'], [/carrito|checkout|confirmar|pago|anticipo|venta|caja|dinero|gasto|ingreso/, 'cart'],
  [/pedido|orden|comprobante|detalle|resumen|reporte|registro|factura/, 'file'], [/inventario|insumo|stock|mermas|alerta/, 'box'],
  [/dashboard|estadist|grafic|ganancia|analisis/, 'chart'], [/receta|ingrediente|procedimiento/, 'flask'],
  [/notific|aviso/, 'bell'], [/configuraci|negocio|ajuste|datos de ejemplo/, 'settings'], [/favorit/, 'heart'],
  [/catalog|producto|torta|pastel|especialidad|historia|sabor|cobertura|decoracion|evento|tamano|estimacion|personaliz/, 'cake'],
]
export function iconoDe(texto = '') {
  const t = String(texto).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return (REGLAS.find(([r]) => r.test(t)) || [0, 'star'])[1]
}
