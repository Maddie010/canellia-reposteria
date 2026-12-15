import { setT } from './db.js'
export const precioPres = (p, k = 0) => (p.descuento ? Math.round(p.pres[k].p * (1 - p.descuento / 100)) : p.pres[k].p)
export function agregar(p, k = 0, cant = 1) {
  const pr = p.pres[k]
  setT('carrito', c => {
    const ex = c.find(x => x.pid === p.id && x.pres === pr.n)
    if (ex) return c.map(x => (x === ex ? { ...x, cant: x.cant + cant } : x))
    return [...c, { pid: p.id, nombre: p.nombre, pres: pr.n, precio: precioPres(p, k), cant, img: p.img }]
  })
}
