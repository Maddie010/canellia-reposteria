import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api.js'
import './agente.css'

const BIENVENIDA = '¡Hola! Soy Cani, el asistente de CANELLIA 🍰. Pregúntame por tortas, precios, alérgenos o promociones.'

// Agente inteligente: consulta POST /api/agente/chat, que responde con el catálogo real (y con IA si el servidor tiene clave).
export default function AgenteChat() {
  const [abierto, setAbierto] = useState(false)
  const [msgs, setMsgs] = useState([{ rol: 'assistant', texto: BIENVENIDA }])
  const [txt, setTxt] = useState('')
  const [espera, setEspera] = useState(false)
  const fin = useRef(null)
  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, abierto])

  async function enviar(e) {
    e.preventDefault()
    const mensaje = txt.trim()
    if (!mensaje || espera) return
    const historial = msgs.slice(1).slice(-8)
    setMsgs(m => [...m, { rol: 'user', texto: mensaje }]); setTxt(''); setEspera(true)
    try {
      const r = await api('/agente/chat', { method: 'POST', body: { mensaje, historial } })
      setMsgs(m => [...m, { rol: 'assistant', texto: r.respuesta }])
    } catch (x) {
      setMsgs(m => [...m, { rol: 'assistant', texto: x.status === 0 ? 'No puedo conectarme con el servidor ahora. Inténtalo en un momento.' : x.message }])
    }
    setEspera(false)
  }
  return (
    <>
      {abierto && (
        <section className="agente" aria-label="Asistente virtual">
          <div className="agente-cab"><div><strong>Cani · asistente</strong><small>Preguntas sobre el catálogo</small></div><button onClick={() => setAbierto(false)} aria-label="Cerrar">×</button></div>
          <div className="agente-msgs">
            {msgs.map((m, i) => <div key={i} className={'agente-msg ' + (m.rol === 'user' ? 'yo' : 'bot')}>{m.texto}</div>)}
            {espera && <div className="agente-msg bot">Escribiendo…</div>}
            <div ref={fin} />
          </div>
          <form className="agente-form" onSubmit={enviar}>
            <input value={txt} onChange={e => setTxt(e.target.value)} maxLength={500} placeholder="Escribe tu pregunta…" aria-label="Pregunta" />
            <button disabled={espera || !txt.trim()}>Enviar</button>
          </form>
        </section>
      )}
      <button className="agente-btn" onClick={() => setAbierto(v => !v)} aria-label="Abrir asistente virtual" title="Asistente virtual">{abierto ? '×' : '💬'}</button>
    </>
  )
}
