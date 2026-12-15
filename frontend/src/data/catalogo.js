// Catálogo de CANELLIA: 11 categorías y 98 productos. Las fotos son enlaces (Unsplash);
// si alguno no carga, la tarjeta muestra un respaldo con el logo.
const U = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=70`

export const CATEGORIAS = [
  { id: 'tortas', nombre: 'Tortas y pasteles', icono: '🎂', base: 180, pres: [['Pequeña · 8 porciones', 1], ['Mediana · 15 porciones', 1.7], ['Grande · 25 porciones', 2.5], ['Porción', 0.16]],
    alerg: ['Gluten', 'Lácteos', 'Huevo'], pool: ['1578985545062-69928b1d9587', '1464349095431-e9a21285b5f3', '1565958011703-44f9829ba187', '1621303837174-89787a7d4729', '1535141192574-5d4897c12636'],
    items: ['Torta Red Velvet', 'Torta de chocolate', 'Torta de vainilla', 'Torta Tres Leches', 'Torta de zanahoria', 'Torta Selva Negra', 'Torta de limón', 'Torta de frutilla', 'Torta Tiramisú', 'Torta de coco', 'Torta de piña', 'Torta de dulce de leche'] },
  { id: 'cupcakes', nombre: 'Cupcakes y muffins', icono: '🧁', base: 12, pres: [['Unidad', 1], ['Caja x6', 5.4], ['Caja x12', 10]],
    alerg: ['Gluten', 'Lácteos', 'Huevo'], pool: ['1587668178277-295251f900ce', '1558961363-fa8fdf82db35', '1426869884541-df7117556757', '1519869325930-281384150729'],
    items: ['Cupcake de vainilla', 'Cupcake de chocolate', 'Cupcake Red Velvet', 'Cupcake de Oreo', 'Cupcake de frutilla', 'Muffin de arándanos', 'Muffin de chocolate', 'Muffin de banana'] },
  { id: 'galletas', nombre: 'Galletas y cookies', icono: '🍪', base: 8, pres: [['Unidad', 1], ['Bolsa x6', 5], ['Caja x12', 9]],
    alerg: ['Gluten', 'Lácteos', 'Huevo'], pool: ['1499636136210-6f4ee915583e', '1558961363-fa8fdf82db35', '1590080875515-8a3a8dc5735e', '1612203985729-70726954388c'],
    items: ['Cookies con chispas de chocolate', 'Cookies de avena', 'Cookies Red Velvet', 'Cookies de chocolate', 'Galletas de mantequilla', 'Galletas de jengibre', 'Alfajores', 'Galletas decoradas', 'Macarons'] },
  { id: 'postres', nombre: 'Postres individuales', icono: '🍮', base: 22, pres: [['Individual', 1], ['Pack x4', 3.7]],
    alerg: ['Lácteos', 'Huevo'], pool: ['1488477181946-6428a0291777', '1551024506-0bccd828d307', '1470124182917-cc6e71b22ecc', '1565958011703-44f9829ba187'],
    items: ['Cheesecake de frutilla', 'Cheesecake de maracuyá', 'Tiramisú', 'Tres leches en vaso', 'Mousse de chocolate', 'Flan de vainilla', 'Panna cotta', 'Brownie', 'Arroz con leche', 'Suspiro limeño'] },
  { id: 'fina', nombre: 'Pastelería fina', icono: '🥐', base: 18, pres: [['Unidad', 1], ['Caja x6', 5.5]],
    alerg: ['Gluten', 'Lácteos', 'Huevo'], pool: ['1486427944299-d1955d23e34d', '1519915028121-7d3463d20b13', '1612203985729-70726954388c', '1551024506-0bccd828d307'],
    items: ['Éclairs', 'Profiteroles', 'Milhojas', 'Tartaletas de frutas', 'Tarta de limón', 'Ópera', 'Paris-Brest', 'Saint Honoré'] },
  { id: 'bolleria', nombre: 'Bollería y masas dulces', icono: '🥖', base: 9, pres: [['Unidad', 1], ['Bolsa x6', 5.2]],
    alerg: ['Gluten', 'Lácteos', 'Huevo'], pool: ['1555507036-ab1f4038808a', '1509440159596-0249088772ff', '1517433670267-08bbd4be890f', '1551024601-bec78aea704b'],
    items: ['Croissant', 'Pain au chocolat', 'Rollos de canela', 'Donas glaseadas', 'Medialunas', 'Brioche', 'Trenzas dulces', 'Pan de leche', 'Roscas dulces'] },
  { id: 'chocolateria', nombre: 'Chocolatería y confitería', icono: '🍫', base: 25, pres: [['Porción', 1], ['Caja mediana', 2.6], ['Caja grande', 4.5]],
    alerg: ['Lácteos', 'Soya', 'Frutos secos'], pool: ['1511381939415-e44015466834', '1481391319762-47dff72954d9', '1549007994-cb92caebd54b', '1578985545062-69928b1d9587'],
    items: ['Bombones de chocolate', 'Trufas de chocolate', 'Fresas cubiertas de chocolate', 'Tabletas de chocolate', 'Cake pops', 'Paletas de chocolate', 'Frutos secos con chocolate'] },
  { id: 'tradicionales', nombre: 'Postres tradicionales', icono: '🍯', base: 6, pres: [['Unidad', 1], ['Docena', 10.5]],
    alerg: ['Gluten', 'Huevo'], pool: ['1495147466023-ac5c588e2e94', '1551024601-bec78aea704b', '1509440159596-0249088772ff', '1517433670267-08bbd4be890f'],
    items: ['Buñuelos', 'Cocadas', 'Tawa tawas', 'Rosquetes', 'Empanadas dulces', 'Cuñapés', 'Queques tradicionales', 'Pasteles de hojaldre'] },
  { id: 'salados', nombre: 'Productos salados', icono: '🥧', base: 10, pres: [['Unidad', 1], ['Bandeja x6', 5.5], ['Bandeja x12', 10]],
    alerg: ['Gluten', 'Lácteos', 'Huevo'], pool: ['1565299624946-b28f40a0ae38', '1540189549336-e6e99c3679fe', '1555507036-ab1f4038808a', '1509440159596-0249088772ff'],
    items: ['Empanadas de queso', 'Empanadas de pollo', 'Mini sándwiches', 'Quiches', 'Croissants de jamón y queso', 'Mini pizzas', 'Bocaditos salados', 'Tartas saladas'] },
  { id: 'bebidas', nombre: 'Bebidas', icono: '☕', base: 14, pres: [['Pequeño', 1], ['Grande', 1.4]],
    alerg: ['Lácteos'], pool: ['1509042239860-f550ce710b93', '1495474472287-4d71bcdd2085', '1572490122747-3968b75cc699', '1514432324607-a09d9b4aefdd'],
    items: ['Café americano', 'Capuchino', 'Mocaccino', 'Chocolate caliente', 'Frappuccino', 'Milkshake de frutilla', 'Milkshake de chocolate', 'Jugo de naranja', 'Limonada', 'Té e infusiones', 'Matcha latte'] },
  { id: 'combos', nombre: 'Combos y cajas especiales', icono: '🎁', base: 95, pres: [['Estándar', 1], ['Grande', 1.6]],
    alerg: ['Gluten', 'Lácteos', 'Huevo', 'Frutos secos'], pool: ['1558326567-98ae2405596b', '1607920591413-4ec007e70023', '1587668178277-295251f900ce', '1519869325930-281384150729'],
    items: ['Caja de mini cupcakes', 'Caja de macarons', 'Caja de galletas surtidas', 'Caja de bombones', 'Combo de café y croissant', 'Combo de torta y bebidas', 'Desayuno dulce', 'Caja de postres variados'] },
]

export const imgCat = (catId, n = 0) => {
  const c = CATEGORIAS.find(x => x.id === catId) || CATEGORIAS[0]
  return U(c.pool[n % c.pool.length])
}
export const imgUrl = U

export function generarProductos() {
  const out = []
  let n = 0
  CATEGORIAS.forEach(c => {
    c.items.forEach((nombre, i) => {
      n++
      const precio = Math.round(c.base * (1 + ((i * 7) % 5) * 0.06))
      const pres = c.pres.map(([t, f]) => ({ n: t, p: Math.round(precio * f) }))
      const frutos = /nuez|almendra|bomb|trufa|macaron|alfajor|surtid|combo|caja/i.test(nombre)
      out.push({
        id: 'p' + String(n).padStart(3, '0'), nombre, categoria: c.id, precio, pres,
        desc: `${nombre}: elaborado a diario en CANELLIA con ingredientes seleccionados, receta artesanal y el cuidado de una casa con tradición desde 1996.`,
        alergenos: frutos ? [...new Set([...c.alerg, 'Frutos secos'])] : c.alerg,
        img: U(c.pool[i % c.pool.length]), galeria: [U(c.pool[(i + 1) % c.pool.length]), U(c.pool[(i + 2) % c.pool.length])],
        stock: n % 17 === 0 ? 0 : 6 + ((n * 5) % 30), activo: true, eliminado: false,
        destacado: n % 5 === 0, masVendido: n % 7 === 0, nuevo: n % 11 === 0, descuento: 0, ventas: 4 + ((n * 13) % 60),
      })
    })
  })
  return out
}
