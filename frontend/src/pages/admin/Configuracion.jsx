import { useState } from 'react'
import CrudTable from '../../components/CrudTable.jsx'
import { Campo, Confirmar, Tabs } from '../../components/Ui.jsx'
import { reiniciarDatos, setT, useT } from '../../lib/db.js'
import { useUi } from '../../lib/ctx.js'
import { uid } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

const METODOS = ['Efectivo', 'Transferencia', 'QR', 'Tarjeta']
function Negocio() {
  const { aviso } = useUi()
  const cfg = useT('config')
  const [f, setF] = useState(cfg)
  const [err, setErr] = useState({})
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))
  const red = (k, v) => setF(x => ({ ...x, redes: { ...x.redes, [k]: v } }))
  const nt = (k, v) => setF(x => ({ ...x, notif: { ...x.notif, [k]: v } }))
  function guardar(e) {
    e.preventDefault()
    const er = {}
    if (f.nombre.trim().length < 2) er.nombre = 'Escribe el nombre.'
    if (!f.metodosPago.length) er.metodosPago = 'Elige al menos un método de pago.'
    if (f.anticipoPct < 0 || f.anticipoPct > 100) er.anticipoPct = 'Entre 0 y 100.'
    if (f.anticipacionDias < 0) er.anticipacionDias = 'No puede ser negativa.'
    setErr(er)
    if (Object.keys(er).length) return
    setT('config', f); aviso('Configuración guardada')
  }
  return (
    <form className="form-cols panel" onSubmit={guardar} noValidate>
      <Campo t="Nombre de la pastelería" error={err.nombre}><input value={f.nombre} onChange={e => set('nombre', e.target.value)} /></Campo>
      <Campo t="Eslogan"><input value={f.eslogan} onChange={e => set('eslogan', e.target.value)} /></Campo>
      <Campo t="Logo (enlace, opcional)" ayuda="Vacío = logo CANELLIA por defecto."><input type="url" value={f.logoUrl} onChange={e => set('logoUrl', e.target.value)} /></Campo>
      <Campo t="Moneda"><input value="Bolivianos (Bs)" readOnly /></Campo>
      <div className="ancho-total"><Campo t="Dirección"><input value={f.direccion} onChange={e => set('direccion', e.target.value)} /></Campo></div>
      <Campo t="Latitud del mapa"><input type="number" step="any" value={f.lat} onChange={e => set('lat', +e.target.value)} /></Campo>
      <Campo t="Longitud del mapa"><input type="number" step="any" value={f.lng} onChange={e => set('lng', +e.target.value)} /></Campo>
      <Campo t="Teléfono"><input value={f.telefono} onChange={e => set('telefono', e.target.value)} /></Campo>
      <Campo t="WhatsApp (con código de país)"><input value={f.whatsapp} onChange={e => set('whatsapp', e.target.value)} /></Campo>
      <Campo t="Correo"><input type="email" value={f.correo} onChange={e => set('correo', e.target.value)} /></Campo>
      <Campo t="NIT"><input value={f.nit} onChange={e => set('nit', e.target.value)} /></Campo>
      {['instagram', 'facebook', 'tiktok'].map(k => <Campo key={k} t={`Enlace de ${k}`}><input type="url" value={f.redes[k]} onChange={e => red(k, e.target.value)} /></Campo>)}
      <div className="ancho-total"><Campo t="Horarios de atención"><input value={f.horarios} onChange={e => set('horarios', e.target.value)} /></Campo></div>
      <Campo t="Anticipación mínima para pedidos personalizados (días)" error={err.anticipacionDias}><input type="number" min="0" value={f.anticipacionDias} onChange={e => set('anticipacionDias', +e.target.value)} /></Campo>
      <Campo t="Anticipo requerido (%)" error={err.anticipoPct}><input type="number" value={f.anticipoPct} onChange={e => set('anticipoPct', +e.target.value)} /></Campo>
      <Campo t="Banco para pagos"><input value={f.banco} onChange={e => set('banco', e.target.value)} /></Campo>
      <Campo t="Número de cuenta"><input value={f.cuenta} onChange={e => set('cuenta', e.target.value)} /></Campo>
      <Campo t="Titular de la cuenta"><input value={f.titular} onChange={e => set('titular', e.target.value)} /></Campo>
      <Campo t="Imagen del QR de pago (enlace)"><input type="url" value={f.qrUrl} onChange={e => set('qrUrl', e.target.value)} /></Campo>
      <Campo t="Envío gratis desde (Bs)"><input type="number" min="0" value={f.envioGratisDesde} onChange={e => set('envioGratisDesde', +e.target.value)} /></Campo>
      <Campo t="Pedidos máximos por día"><input type="number" min="1" value={f.capacidadDia} onChange={e => set('capacidadDia', +e.target.value)} /></Campo>
      <div className="ancho-total campo"><span>Métodos de pago</span><div className="chips">{METODOS.map(m => <button type="button" key={m} className={f.metodosPago.includes(m) ? 'on' : ''} onClick={() => set('metodosPago', f.metodosPago.includes(m) ? f.metodosPago.filter(x => x !== m) : [...f.metodosPago, m])}>{m}</button>)}</div>{err.metodosPago && <small className="error">{err.metodosPago}</small>}</div>
      <div className="ancho-total"><Campo t="Políticas de cancelación"><textarea rows="3" value={f.politicaCancelacion} onChange={e => set('politicaCancelacion', e.target.value)} /></Campo></div>
      <div className="ancho-total campo"><span>Notificaciones</span>
        {[['pedidos', 'Avisarme de nuevos pedidos'], ['stock', 'Avisarme de stock bajo'], ['correo', 'Enviar copia por correo (requiere backend)']].map(([k, l]) => <label key={k} className="check"><input type="checkbox" checked={!!f.notif[k]} onChange={e => nt(k, e.target.checked)} /> {l}</label>)}</div>
      <div className="ancho-total"><button className="btn">Guardar configuración</button></div>
    </form>
  )
}
export default function Configuracion() {
  const [tab, setTab] = useState('negocio')
  const [sub, setSub] = useState('galeria')
  const [conf, setConf] = useState(false)
  return (
    <>
      <Tabs valor={tab} onChange={setTab} tabs={[['negocio', 'Negocio y pedidos'], ['sitio', 'Contenido del sitio'], ['datos', 'Datos']]} />
      {tab === 'negocio' && <Negocio />}
      {tab === 'sitio' && (
        <>
          <Tabs valor={sub} onChange={setSub} tabs={[['galeria', 'Galería'], ['testimonios', 'Testimonios'], ['faq', 'Preguntas frecuentes']]} />
          {sub === 'galeria' && <CrudTable key="g" tabla="galeria" titulo="Galería" singular="fotografía" nuevo={() => ({ id: uid('ga'), titulo: '', img: '' })} columnas={[{ k: 'titulo', t: 'Título' }, { k: 'img', t: 'Enlace' }]} campos={[{ k: 'titulo', t: 'Título', req: true }, { k: 'img', t: 'Imagen (enlace)', tipo: 'url', ancho: true, req: true }]} />}
          {sub === 'testimonios' && <CrudTable key="t" tabla="testimonios" titulo="Testimonios" singular="testimonio" nuevo={() => ({ id: uid('t'), nombre: '', texto: '', estrellas: 5 })} columnas={[{ k: 'nombre', t: 'Cliente' }, { k: 'texto', t: 'Testimonio' }]} campos={[{ k: 'nombre', t: 'Cliente', req: true }, { k: 'texto', t: 'Testimonio', tipo: 'textarea', ancho: true, req: true }, { k: 'estrellas', t: 'Estrellas (1 a 5)', tipo: 'number', min: 1, req: true }]} />}
          {sub === 'faq' && <CrudTable key="f" tabla="faq" titulo="Preguntas" singular="pregunta" nuevo={() => ({ id: uid('f'), pregunta: '', respuesta: '' })} columnas={[{ k: 'pregunta', t: 'Pregunta' }]} campos={[{ k: 'pregunta', t: 'Pregunta', req: true, ancho: true }, { k: 'respuesta', t: 'Respuesta', tipo: 'textarea', ancho: true, req: true }]} />}
        </>
      )}
      {tab === 'datos' && (
        <div className="panel angosto"><Tit nivel={3}>Datos de ejemplo</Tit><p className="muted">Toda la información se guarda en este navegador. Puedes restaurar los datos de ejemplo originales; se perderán los cambios.</p>
          <button className="btn btn-sec" onClick={() => setConf(true)}>Restaurar datos de ejemplo</button>
          {conf && <Confirmar titulo="Restaurar datos" texto="Se borrarán los datos guardados en este navegador y volverán los de ejemplo. ¿Continuar?" ok="Restaurar" onOk={reiniciarDatos} onClose={() => setConf(false)} />}</div>
      )}
    </>
  )
}
