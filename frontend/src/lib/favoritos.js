import { setT, useT } from './db.js'
export function useFavoritos() {
  const favs = useT('favoritos')
  return [favs, id => setT('favoritos', f => (f.includes(id) ? f.filter(x => x !== id) : [...f, id]))]
}
