// Elige el ícono de un título según su texto. Si no hay coincidencia usa una estrella.
const REGLAS = [
  [/destacad|valor|misi|visi/, 'star'], [/categor/, 'tag'], [/foto|imagen/, 'image'],
  [/contact|telefono|whatsapp/, 'phone'], [/correo|recuperar/, 'mail'],
  [/contrasena|seguridad|politica|privacidad|acceso|rol|permiso/, 'shield'],
  [/iniciar sesion|crear cuenta|cuenta|usuario|equipo|nosotros|quienes/, 'user'],
  [/fecha/, 'calendar'], [/hora|horario|historial/, 'clock'], [/detalle|resumen|reporte|registro/, 'file'],
  [/dashboard|estadist|grafic/, 'chart'], [/configuraci|ajuste/, 'settings'],
  [/catalog|producto|torta|pastel|especialidad|historia/, 'cake'],
]
export function iconoDe(texto = '') {
  const t = String(texto).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return (REGLAS.find(([r]) => r.test(t)) || [0, 'star'])[1]
}
