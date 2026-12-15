import { useEffect, useMemo, useState } from 'react'
import { AuthCtx, I18nCtx, UiCtx } from '../lib/ctx.js'
import { getT, setT, useT } from '../lib/db.js'
import { api, guardarToken, hayToken } from '../lib/api.js'
import { cargarCatalogo, fijarAdmin } from '../lib/sync.js'
import { uid } from '../lib/util.js'
import { asegurarAvisos } from '../lib/avisos.js'
import { traducir, idxIdioma } from '../data/i18n.js'
import logoImg from '../assets/logo.png'

const leer = (k, d) => { try { return localStorage.getItem(k) || d } catch { return d } }
const escribir = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch { /* sin almacenamiento */ } }

// El usuario real vive en PostgreSQL (la API lo valida con JWT). Aquí se refleja en las tablas locales
// "usuarios" y "clientes" para que el resto de módulos de demostración (pedidos, perfil…) sigan funcionando.
function reflejarUsuario(u) {
  setT('usuarios', us => (us.some(x => x.id === u.id) ? us.map(x => (x.id === u.id ? { ...x, ...u } : x)) : [...us, { ...u, hash: '', activo: true, eliminado: false }]))
  if (u.clienteId && !getT('clientes').some(c => c.id === u.clienteId)) {
    setT('clientes', c => [{ id: u.clienteId, nombre: u.nombre, ci: '', telefono: u.telefono, email: u.email, direccion: '', fechaNacimiento: u.fechaNacimiento || '2000-01-01', esMadre: !!u.esMadre, observaciones: '', activo: true, eliminado: false, creado: new Date().toLocaleDateString('en-CA') }, ...c])
  }
  asegurarAvisos(u)
}

export default function Providers({ children }) {
  const usuarios = useT('usuarios')
  const cfg = useT('config')
  const [sesionId, setSesionId] = useState(() => (hayToken() ? leer('cnl_sesion', null) : null))
  const [lang, setLangE] = useState(() => leer('cnl_lang', 'es'))
  const [toasts, setToasts] = useState([])
  const user = useMemo(() => usuarios.find(u => u.id === sesionId && u.activo && !u.eliminado) || null, [usuarios, sesionId])
  const esAdmin = !!user && user.rol === 'administrador'

  const aviso = useMemo(() => (msg, tipo = 'ok') => {
    const id = uid('t')
    setToasts(t => [...t, { id, msg, tipo }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3400)
  }, [])

  useEffect(() => {
    document.title = 'CANELLIA · Pastelería artesanal'
    if (!document.querySelector("meta[name='color-scheme']")) { const m = document.createElement('meta'); m.name = 'color-scheme'; m.content = 'only light'; document.head.appendChild(m) }
    let l = document.querySelector("link[rel='icon']")
    if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l) }
    l.href = cfg.logoUrl || logoImg
  }, [cfg.logoUrl])
  useEffect(() => { document.documentElement.lang = lang }, [lang])

  // Catálogo desde la base de datos (el administrador también ve inactivos y papelera).
  useEffect(() => { fijarAdmin(esAdmin); cargarCatalogo(esAdmin) }, [esAdmin])

  // Al abrir la app valida el token guardado; si venció, cierra la sesión.
  useEffect(() => {
    if (!hayToken()) return
    api('/auth/me').then(reflejarUsuario).catch(e => { if (e.status === 401) { guardarToken(null); escribir('cnl_sesion', null); setSesionId(null) } })
  }, [])
  useEffect(() => {
    const salir = () => { guardarToken(null); escribir('cnl_sesion', null); setSesionId(null); aviso('Tu sesión venció. Inicia sesión de nuevo.', 'error') }
    const error = e => aviso(e.detail, 'error')
    window.addEventListener('cnl-expirada', salir)
    window.addEventListener('cnl-error', error)
    return () => { window.removeEventListener('cnl-expirada', salir); window.removeEventListener('cnl-error', error) }
  }, [aviso])

  const auth = useMemo(() => {
    const entrar = ({ token, user: u }) => { guardarToken(token); reflejarUsuario(u); escribir('cnl_sesion', u.id); setSesionId(u.id) }
    const intentar = async fn => { try { return { ok: true, ...(await fn()) } } catch (e) { return { ok: false, msg: e.message, segundos: e.datos?.segundos } } }
    return {
      user,
      esAdmin,
      puede: () => esAdmin,
      login: (email, password, captchaId, captchaTexto) => intentar(async () => {
        const r = await api('/auth/login', { method: 'POST', body: { email: email.trim(), password, captchaId, captchaTexto } })
        entrar(r)
        return { user: r.user }
      }),
      registrar: ({ nombre, email, telefono, pass, fechaNacimiento, esMadre }) => intentar(async () => {
        const r = await api('/auth/registro', { method: 'POST', body: { nombre, email: email.trim(), telefono, password: pass, fechaNacimiento, esMadre: !!esMadre } })
        entrar(r)
        return { user: r.user }
      }),
      async logout() {
        try { await api('/auth/logout', { method: 'POST' }) } catch { /* igual se cierra la sesión local */ }
        guardarToken(null); escribir('cnl_sesion', null); setSesionId(null)
      },
      // El enlace de recuperación llega únicamente por correo.
      recuperar: email => intentar(() => api('/auth/olvido', { method: 'POST', body: { email: email.trim() } })),
      restablecer: (token, password) => intentar(() => api('/auth/reset', { method: 'POST', body: { token, password } })),
      cambiarPassword: (actual, nueva) => intentar(async () => {
        const r = await api('/auth/cambiar-password', { method: 'POST', body: { actual, nueva } })
        guardarToken(r.token)
        return r
      }),
    }
  }, [user, esAdmin])

  const i18n = useMemo(() => ({ lang, t: k => traducir(k, idxIdioma(lang)), setLang: c => { escribir('cnl_lang', c); setLangE(c) } }), [lang])
  const ui = useMemo(() => ({ aviso }), [aviso])

  return (
    <AuthCtx.Provider value={auth}><I18nCtx.Provider value={i18n}><UiCtx.Provider value={ui}>
      {children}
      <div className="toasts" aria-live="polite">{toasts.map(t => <div key={t.id} className={'toast ' + t.tipo}>{t.msg}</div>)}</div>
    </UiCtx.Provider></I18nCtx.Provider></AuthCtx.Provider>
  )
}
