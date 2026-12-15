const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const COL = ['#3b2418', '#7a5240', '#b3263e', '#8a6d1f', '#4a6a8a']
const az = n => Math.floor(Math.random() * n)
export function nuevoCaptcha() {
  const glifos = Array.from({ length: 5 }, (_, i) => ({ c: ABC[az(ABC.length)], x: 18 + i * 28, rot: az(41) - 20, dy: az(10) - 5, col: COL[az(COL.length)] }))
  const lineas = Array.from({ length: 5 }, () => ({ x1: az(160), y1: az(52), x2: az(160), y2: az(52), col: COL[az(COL.length)] }))
  return { codigo: glifos.map(g => g.c).join(''), glifos, lineas }
}
