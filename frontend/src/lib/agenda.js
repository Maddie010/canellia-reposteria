import { hoy, mas } from './util.js'
const FUERA = ['Cancelado', 'Rechazado']
export const HORAS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00']
export function estadoDia(f, cfg, pedidos, dias = cfg.anticipacionDias) {
  if (f < hoy()) return 'pasado'
  if (cfg.fechasBloqueadas.includes(f)) return 'bloqueado'
  const n = pedidos.filter(p => p.entrega.fecha === f && !FUERA.includes(p.estado)).length
  if (n >= cfg.capacidadDia) return 'ocupado'
  if (f < mas(dias)) return 'antelacion'
  return 'libre'
}
export const horasLibres = (f, pedidos) => HORAS.filter(h => !pedidos.some(p => p.entrega.fecha === f && p.entrega.hora === h && !FUERA.includes(p.estado)))
export function fechasLibres(cfg, pedidos, n = 8, dias = cfg.anticipacionDias) {
  const out = []
  for (let i = 0; out.length < n && i < 90; i++) { const f = mas(i); if (estadoDia(f, cfg, pedidos, dias) === 'libre') out.push(f) }
  return out
}
