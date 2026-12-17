import Ic from './Icons.jsx'

// CAPTCHA generado y verificado por el servidor (GET /api/auth/captcha): muestra la imagen (data URL) que envíe el servidor, PNG o SVG.
export default function Captcha({ cap, cargando, onRefresh }) {
  return (
    <div className="captcha">
      {cap?.imagen
        ? <img src={cap.imagen} width="190" height="64" alt="Código de verificación" />
        : cargando
          ? <span className="muted" style={{ width: 160, height: 52, display: 'grid', placeItems: 'center' }}>Cargando…</span>
          : <span className="sin-conexion" role="alert">Sin conexión con el servidor. Enciende el backend y pulsa ↻</span>}
      <button type="button" className="icono" onClick={onRefresh} aria-label="Generar otro código" title="Generar otro código"><Ic n="restore" /></button>
    </div>
  )
}
