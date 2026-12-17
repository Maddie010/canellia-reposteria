import Ic from '../../components/Icons.jsx'
import { SITIO } from '../../lib/sitio.js'
import { imgUrl } from '../../lib/imagenes.js'
import Tit from '../../components/Tit.jsx'

const EQUIPO = [['Elena Canelli', 'Fundadora y maestra pastelera'], ['Paola Rivero', 'Atención y pedidos'], ['Mateo Quiroga', 'Chef de producción'], ['Daniela Arce', 'Decoración y diseño']]
const ESPEC = ['Tortas de boda y celebración', 'Macarons y pastelería fina', 'Red velvet y tres leches', 'Chocolatería artesanal', 'Postres tradicionales bolivianos', 'Cafetería y desayunos dulces']
export default function Nosotros() {
  return (
    <>
      <section className="banner" style={{ '--foto': `url(${imgUrl('1464349095431-e9a21285b5f3')})` }}><Tit nivel={1} className="script">Nosotros</Tit><p>Una casa de dulces con historia desde 1996.</p></section>
      <section className="sec sec-claro dos-col">
        <div><Tit nivel={2} className="titulo">Nuestra historia</Tit><p>CANELLIA nació en 1996 en una cocina familiar de La Paz, con una sola torta y muchas ganas. Hoy seguimos amasando a mano, con las recetas de casa y el cuidado de siempre, para acompañar tus cumpleaños, bodas y tardes de café.</p></div>
        <div><Tit nivel={2} className="titulo">Quiénes somos</Tit><p>Un equipo pequeño de pasteleros, decoradores y atención al cliente que cree que un postre bien hecho cambia el día de alguien.</p></div>
      </section>
      <section className="sec sec-oscuro mvv">
        <article><Tit nivel={3}>Misión</Tit><p>Crear productos de pastelería artesanal que conviertan cada celebración en un recuerdo dulce.</p></article>
        <article><Tit nivel={3}>Visión</Tit><p>Ser la pastelería de referencia de La Paz por calidad, creatividad y cercanía.</p></article>
        <article><Tit nivel={3}>Valores</Tit><p>Ingredientes reales, puntualidad, cariño por el detalle y respeto por cada cliente.</p></article>
      </section>
      <section className="sec sec-claro"><Tit nivel={2} className="titulo">Equipo de trabajo</Tit>
        <div className="equipo">{EQUIPO.map(([n, r]) => <div key={n}><span className="avatar grande">{n[0]}</span><b>{n}</b><small>{r}</small></div>)}</div>
      </section>
      <section className="sec sec-rosa"><Tit nivel={2} className="titulo">Especialidades</Tit><ul className="espec">{ESPEC.map(e => <li key={e}>{e}</li>)}</ul></section>
      <section className="sec sec-oscuro">
        <Tit nivel={2} className="titulo">Visítanos</Tit>
        <p>{SITIO.direccion}</p><p>{SITIO.telefono}</p><p>{SITIO.correo}</p><p>{SITIO.horarios}</p>
        <p>{Object.entries(SITIO.redes).map(([n, h]) => <a key={n} href={h} target="_blank" rel="noreferrer" aria-label={n} style={{ marginRight: 16 }}><Ic n={n} /></a>)}<a href={`https://wa.me/${SITIO.whatsapp}`} target="_blank" rel="noreferrer" aria-label="WhatsApp"><Ic n="whatsapp" /></a></p>
      </section>
    </>
  )
}
