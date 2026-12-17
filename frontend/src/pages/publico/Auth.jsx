
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '../../components/Marca.jsx'
import { Campo } from '../../components/Ui.jsx'
import Captcha from '../../components/Captcha.jsx'
import { api } from '../../lib/api.js'
import { useAuth, useUi } from '../../lib/ctx.js'
import { edadDe, esEmail, fuerza, hoy } from '../../lib/util.js'
import Tit from '../../components/Tit.jsx'

function Marco({ titulo, sub, children, pie }) {
  return (
    <section className="auth">
      <div className="auth-caja">
        <Link to="/" className="auth-logo" aria-label="CANELLIA, inicio">
          <Logo size={96} />
        </Link>
        <Tit nivel={1}>{titulo}</Tit>
        {sub && <p className="muted">{sub}</p>}
        {children}
        <div className="auth-pie">{pie}</div>
      </div>
    </section>
  )
}

export const Medidor = ({ pass }) => {
  const f = fuerza(pass)
  return pass
    ? <div className={'medidor n' + f.pts}>
        <i /><i /><i /><i />
        <span>Contraseña {f.nivel}</span>
      </div>
    : null
}

export function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [cap, setCap] = useState(null)
  const [cargandoCap, setCargandoCap] = useState(true)
  const [resp, setResp] = useState('')
  const [msg, setMsg] = useState('')
  const [cargando, setCargando] = useState(false)
  const from = loc.state?.from

  const pedirCaptcha = useCallback(() => {
    setCargandoCap(true)
    setResp('')
    api('/auth/captcha')
      .then(setCap)
      .catch(() => setCap(null))
      .finally(() => setCargandoCap(false))
  }, [])

  useEffect(() => {
    pedirCaptcha()
  }, [pedirCaptcha])

  async function enviar(e) {
    e.preventDefault()
    if (!esEmail(email) || !pass)
      return setMsg('Escribe tu correo y tu contraseña.')
    if (!cap)
      return setMsg('No se pudo cargar el código de verificación. Genera otro.')
    if (!resp.trim())
      return setMsg('Escribe el código de la imagen.')

    setCargando(true)
    const r = await login(email, pass, cap.id, resp.trim())
    setCargando(false)

    if (!r.ok) {
      setMsg(r.msg)
      pedirCaptcha()
      return
    }

    nav(from || (r.user.rol === 'cliente' ? '/' : '/admin'), {
      replace: true
    })
  }

  return (
    <Marco
      titulo="Iniciar sesión"
      sub={loc.state?.motivo || 'Entra a tu cuenta CANELLIA.'}
      pie={
        <>
          <Link to="/recuperar">¿Olvidaste tu contraseña?</Link>
          <span>
            ¿Sin cuenta? <Link to="/registro" state={loc.state}>Crear cuenta</Link>
          </span>
        </>
      }
    >
      <form onSubmit={enviar} noValidate>
        <Campo t="Correo electrónico">
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            autoComplete="username"
          />
        </Campo>

        <Campo t="Contraseña">
          <input
            type="password"
            value={pass}
            onChange={e => setPass(e.target.value)}
            autoComplete="current-password"
          />
        </Campo>

        <Captcha
          cap={cap}
          cargando={cargandoCap}
          onRefresh={pedirCaptcha}
        />

        <Campo t="Verificación: escribe el código de la imagen">
          <input
            id="cap-resp"
            value={resp}
            maxLength={5}
            autoComplete="off"
            onChange={e => setResp(e.target.value)}
          />
        </Campo>

        {msg && <p className="error" role="alert">{msg}</p>}

        <button className="btn ancho" disabled={cargando}>
          {cargando ? 'Ingresando…' : 'Entrar'}
        </button>
      </form>
    </Marco>
  )
}

export function Registro() {
  const { registrar } = useAuth()
  const { aviso } = useUi()
  const nav = useNavigate()
  const loc = useLocation()

  const [f, setF] = useState({
    nombre: '',
    email: '',
    telefono: '',
    pass: '',
    pass2: '',
    fechaNacimiento: ''
  })

  const [err, setErr] = useState({})

  const set = (k, v) => setF(x => ({ ...x, [k]: v }))

  async function enviar(e) {
    e.preventDefault()

    const er = {}

    if (f.nombre.trim().length < 3)
      er.nombre = 'Escribe tu nombre completo.'

    if (!esEmail(f.email))
      er.email = 'Escribe un correo válido.'

    if (f.telefono.replace(/\D/g, '').length < 7)
      er.telefono = 'Escribe un teléfono válido.'

    if (fuerza(f.pass).pts < 3)
      er.pass = 'Usa 8+ caracteres con mayúsculas, minúsculas y números.'

    if (f.pass !== f.pass2)
      er.pass2 = 'Las contraseñas no coinciden.'

    if (!f.fechaNacimiento) {
      er.fechaNacimiento = 'Escribe tu fecha de nacimiento.'
    } else if (
      f.fechaNacimiento > hoy() ||
      edadDe(f.fechaNacimiento, hoy()) < 18 ||
      edadDe(f.fechaNacimiento, hoy()) > 110
    ) {
      er.fechaNacimiento = 'Debes tener al menos 18 años.'
    }

    setErr(er)

    if (Object.keys(er).length) return

    const r = await registrar(f)

    if (!r.ok) return setErr({ email: r.msg })

    aviso('¡Cuenta creada! Bienvenida a CANELLIA.')
    nav(loc.state?.from || '/', { replace: true })
  }

  return (
    <Marco
      titulo="Crear cuenta"
      sub={loc.state?.motivo || 'Crea tu cuenta CANELLIA.'}
      pie={
        <span>
          ¿Ya tienes cuenta? <Link to="/login" state={loc.state}>Iniciar sesión</Link>
        </span>
      }
    >
      <form onSubmit={enviar} noValidate>
        <Campo t="Nombre completo" error={err.nombre}>
          <input
            value={f.nombre}
            onChange={e => set('nombre', e.target.value)}
          />
        </Campo>

        <Campo t="Correo electrónico" error={err.email}>
          <input
            type="email"
            value={f.email}
            onChange={e => set('email', e.target.value)}
          />
        </Campo>

        <Campo t="Teléfono" error={err.telefono}>
          <input
            value={f.telefono}
            onChange={e => set('telefono', e.target.value)}
          />
        </Campo>

        <Campo
          t="Fecha de nacimiento"
          error={err.fechaNacimiento}
          ayuda="Debes ser mayor de 18 años."
        >
          <input
            type="date"
            min="1900-01-01"
            max={hoy()}
            value={f.fechaNacimiento}
            onChange={e => set('fechaNacimiento', e.target.value)}
          />
        </Campo>

        <Campo t="Contraseña" error={err.pass}>
          <input
            type="password"
            value={f.pass}
            onChange={e => set('pass', e.target.value)}
            autoComplete="new-password"
          />
        </Campo>

        <Medidor pass={f.pass} />

        <Campo t="Repite la contraseña" error={err.pass2}>
          <input
            type="password"
            value={f.pass2}
            onChange={e => set('pass2', e.target.value)}
            autoComplete="new-password"
          />
        </Campo>

        <button className="btn ancho">Crear cuenta</button>
      </form>
    </Marco>
  )
}

// Recuperación en 3 pasos: correo -> código de 6 dígitos -> nueva contraseña.
export function Recuperar() {
  const { recuperar, verificarCodigo, restablecer } = useAuth()
  const { aviso } = useUi()
  const nav = useNavigate()

  const [paso, setPaso] = useState('correo')
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [info, setInfo] = useState({})
  const [msg, setMsg] = useState('')
  const [cargando, setCargando] = useState(false)

  async function correr(promesa, siSale) {
    setCargando(true)
    setMsg('')

    const r = await promesa

    setCargando(false)

    if (r.ok) {
      siSale(r)
    } else {
      setMsg(r.msg)
    }
  }

  function pedir(e) {
    e?.preventDefault()

    if (!esEmail(email))
      return setMsg('Escribe un correo válido.')

    correr(recuperar(email), r => {
      setInfo(r)
      setCodigo('')
      setPaso('codigo')
    })
  }

  function verificar(e) {
    e.preventDefault()
    correr(verificarCodigo(email, codigo), () => setPaso('clave'))
  }

  function guardar(e) {
    e.preventDefault()

    if (fuerza(p1).pts < 3)
      return setMsg('Usa 8+ caracteres con mayúsculas, minúsculas y números.')

    if (p1 !== p2)
      return setMsg('Las contraseñas no coinciden.')

    correr(restablecer(email, codigo, p1), () => {
      aviso('Contraseña actualizada. Ya puedes iniciar sesión.')
      nav('/login')
    })
  }

  const error = msg && <p className="error" role="alert">{msg}</p>

  const titulos = {
    correo: ['Recuperar contraseña', 'Te enviaremos un código de 6 dígitos.'],
    codigo: ['Verifica tu identidad', 'Ingresa el código de 6 dígitos. Vence en 10 minutos.'],
    clave: ['Nueva contraseña', 'Código verificado.']
  }

  return (
    <Marco
      titulo={titulos[paso][0]}
      sub={titulos[paso][1]}
      pie={<Link to="/login">Volver a iniciar sesión</Link>}
    >
      {paso === 'correo' && (
        <form onSubmit={pedir} noValidate>
          <Campo t="Correo electrónico">
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </Campo>

          {error}

          <button className="btn ancho" disabled={cargando}>
            {cargando ? 'Enviando…' : 'Enviar código'}
          </button>
        </form>
      )}

      {paso === 'codigo' && (
        <form onSubmit={verificar} noValidate>
          <div className="aviso-caja">
            <p>
              ✓ {info.mensaje || 'Hemos enviado un código de verificación. Revisa tu correo y la carpeta de spam.'}
            </p>
          </div>

          <Campo t="Código de 6 dígitos">
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              value={codigo}
              onChange={e => setCodigo(e.target.value.replace(/\D/g, ''))}
              style={{ letterSpacing: 6 }}
            />
          </Campo>

          {error}

          <button
            className="btn ancho"
            disabled={cargando || codigo.length !== 6}
          >
            Verificar código
          </button>

          <button
            type="button"
            className="btn btn-sec ancho"
            disabled={cargando}
            onClick={() => pedir()}
            style={{ marginTop: 10 }}
          >
            Solicitar nuevo código
          </button>
        </form>
      )}

      {paso === 'clave' && (
        <form onSubmit={guardar} noValidate>
          <Campo t="Nueva contraseña">
            <input
              type="password"
              value={p1}
              onChange={e => setP1(e.target.value)}
              autoComplete="new-password"
            />
          </Campo>

          <Medidor pass={p1} />

          <Campo t="Repite la contraseña">
            <input
              type="password"
              value={p2}
              onChange={e => setP2(e.target.value)}
              autoComplete="new-password"
            />
          </Campo>

          {error}

          <button className="btn ancho" disabled={cargando}>
            Guardar contraseña
          </button>
        </form>
      )}
    </Marco>
  )
}
