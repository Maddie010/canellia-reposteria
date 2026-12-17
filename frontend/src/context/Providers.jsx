import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthCtx, UiCtx } from '../lib/ctx.js'
import { cargarCatalogo } from '../lib/db.js'
import { api, guardarToken, hayToken } from '../lib/api.js'
import { uid } from '../lib/util.js'
import logoImg from '../assets/logo.png'

// Restos de versiones anteriores (usuarios y datos simulados): solo se conserva el token.
try { Object.keys(localStorage).filter(k => k.startsWith('cnl_') && k !== 'cnl_token').forEach(k => localStorage.removeItem(k)) } catch { /* sin almacenamiento */ }

export default function Providers({ children }) {
  // El usuario solo existe si el backend lo confirma.
  const [user, setUser] = useState(null)
  const [cargando, setCargando] = useState(hayToken)
  const [toasts, setToasts] = useState([])
  const esAdmin = user?.rol === 'administrador'

  const aviso = useCallback((msg, tipo = 'ok') => {
    const id = uid('t')
    setToasts(t => [...t, { id, msg, tipo }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3400)
  }, [])

  useEffect(() => {
    document.title = 'CANELLIA · Pastelería artesanal'
    if (!document.querySelector("meta[name='color-scheme']")) { const m = document.createElement('meta'); m.name = 'color-scheme'; m.content = 'only light'; document.head.appendChild(m) }
    let l = document.querySelector("link[rel='icon']")
    if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l) }
    l.href = logoImg
  }, [])

  // El administrador también ve inactivos y papelera.
  useEffect(() => { if (!cargando) cargarCatalogo(esAdmin) }, [esAdmin, cargando])

  useEffect(() => {
    const salir = () => { guardarToken(null); setUser(null); aviso('Tu sesión venció. Inicia sesión de nuevo.', 'error') }
    const error = e => aviso(e.detail, 'error')
    // Valida la sesión al abrir y al volver a la pestaña (rol cambiado, usuario desactivado, etc.).
    const validar = () => {
      if (!hayToken()) return setCargando(false)
      api('/auth/me').then(setUser).catch(e => { if (e.status === 401) setUser(null) }).finally(() => setCargando(false))
    }
    window.addEventListener('cnl-expirada', salir)
    window.addEventListener('cnl-error', error)
    window.addEventListener('focus', validar)
    validar()
    return () => { window.removeEventListener('cnl-expirada', salir); window.removeEventListener('cnl-error', error); window.removeEventListener('focus', validar) }
  }, [aviso])

  const auth = useMemo(() => {
    const entrar = ({ token, user: u }) => { guardarToken(token); setUser(u) }
    const intentar = async fn => { try { return { ok: true, ...(await fn()) } } catch (e) { return { ok: false, msg: e.message, segundos: e.datos?.segundos } } }
    return {
      user,
      esAdmin,
      cargando,
      puede: () => esAdmin,
      login: (email, password, captchaId, captchaTexto) => intentar(async () => {
        const r = await api('/auth/login', { method: 'POST', body: { email: email.trim(), password, captchaId, captchaTexto } })
        entrar(r)
        return { user: r.user }
      }),
      registrar: ({ nombre, email, telefono, pass, fechaNacimiento }) => intentar(async () => {
        const r = await api('/auth/registro', { method: 'POST', body: { nombre, email: email.trim(), telefono, password: pass, fechaNacimiento } })
        entrar(r)
        return { user: r.user }
      }),
      actualizarPerfil: datos => intentar(async () => {
        entrar(await api('/auth/perfil', { method: 'PUT', body: datos }))
      }),
      async logout() {
        try { await api('/auth/logout', { method: 'POST' }) } catch { /* igual se cierra la sesión local */ }
        guardarToken(null); setUser(null)
      },
      // Recuperación con código de 6 dígitos.
      recuperar: email => intentar(() => api('/auth/olvido', { method: 'POST', body: { email: email.trim() } })),
      verificarCodigo: (email, codigo) => intentar(() => api('/auth/verificar-codigo', { method: 'POST', body: { email: email.trim(), codigo } })),
      restablecer: (email, codigo, password) => intentar(() => api('/auth/reset', { method: 'POST', body: { email: email.trim(), codigo, password } })),
      cambiarPassword: (actual, nueva) => intentar(async () => {
        const r = await api('/auth/cambiar-password', { method: 'POST', body: { actual, nueva } })
        guardarToken(r.token)
        return r
      }),
    }
  }, [user, esAdmin, cargando])

  const ui = useMemo(() => ({ aviso }), [aviso])

  return (
    <AuthCtx.Provider value={auth}><UiCtx.Provider value={ui}>
      {children}
      <div className="toasts" aria-live="polite">{toasts.map(t => <div key={t.id} className={'toast ' + t.tipo}>{t.msg}</div>)}</div>
    </UiCtx.Provider></AuthCtx.Provider>
  )
}
