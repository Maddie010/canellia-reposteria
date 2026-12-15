# CANELLIA · Publicar el sistema (requerimientos 12, 16 y 17)

Orden: **Neon (base de datos) → Brevo (correo) → GitHub → Render (sitio) → Telegram**.
Todo es gratuito y no pide tarjeta. Guarda las URLs y claves en un bloc de notas mientras avanzas.

---
## 1 · Base de datos en Neon (no caduca como la de Render)
1. Crea una cuenta en https://neon.com → **Create project** (nombre `canellia`, versión de PostgreSQL 16 y la región más cercana, por ejemplo São Paulo).
2. En el panel pulsa **Connect** y copia la **connection string**. Se ve así:
   `postgresql://usuario:clave@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require`
3. Carga los datos, **una sola vez**, desde la carpeta del proyecto (PowerShell):
   ```powershell
   docker run --rm -v "${PWD}/database:/d" postgres:16 psql "PEGA_AQUI_TU_CADENA" -f /d/canellia_postgres.sql
   ```
   Debe terminar mostrando `Base de datos CANELLIA cargada | 2017 | 1821 | 5014 | 3500 | 483`.
   > Si da error de permisos en `DROP SCHEMA`/`CREATE SCHEMA`, borra esas dos líneas del inicio de `canellia_postgres.sql` (la base está vacía y no hacen falta) y repite.
4. Neon duerme la base tras unos minutos sin uso: la primera consulta después tarda un par de segundos. Es normal.

## 2 · Correo real en Brevo (requerimiento 12)
Se usa la **API HTTPS** de Brevo porque Render (plan gratuito) bloquea los puertos SMTP 25, 465 y 587. Brevo gratis permite 300 correos al día.
1. Crea una cuenta en https://www.brevo.com.
2. **Remitente:** menú *Senders, domains & dedicated IPs* → *Senders* → **Add a sender** → escribe tu correo y confirma el código que te llega. Ese correo será `BREVO_SENDER_EMAIL`.
3. **Clave API:** menú *SMTP & API* → pestaña *API keys* → **Generate a new API key** → cópiala (empieza con `xkeysib-`). Será `BREVO_API_KEY`.
4. Prueba local (opcional): pon ambos valores en `backend/.env`, arranca el backend, usa «Olvidé mi contraseña» con un cliente cuyo correo sea real y revisa tu bandeja. **La primera vez revisa también la carpeta Spam.**

## 3 · Subir a GitHub (requerimiento 16)
1. Crea un repositorio vacío en https://github.com/new (nombre `reposteria`).
2. Antes de subir, comprueba que **no** se suban secretos: el `.gitignore` debe incluir `.env` y `node_modules`. Verifícalo con `git status` (no debe aparecer ningún `.env`).
3. Desde la carpeta del proyecto:
   ```bash
   git init
   git add .
   git commit -m "CANELLIA: NestJS + React + PostgreSQL"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/reposteria.git
   git push -u origin main
   ```
4. En la pestaña **Actions** del repositorio verás correr: *CI*, *Publicar imágenes Docker* y *Avisar por Telegram*. (Telegram avisará que faltan los secrets hasta el paso 5: es normal.)

## 4 · Publicar en Render (requerimiento 17)
1. https://render.com → **New → Blueprint** → conecta tu repositorio. Render lee `render.yaml` y crea `canellia-api` y `canellia-web`.
2. Te pedirá los valores marcados como secretos. Para `canellia-api`:
   | Variable | Valor |
   |---|---|
   | `DATABASE_URL` | la cadena de Neon (paso 1) |
   | `FRONTEND_URL` | `https://canellia-web.onrender.com` (o la URL real que Render dé a tu sitio) |
   | `BREVO_API_KEY` | la clave de Brevo (paso 2) |
   | `BREVO_SENDER_EMAIL` | tu correo verificado en Brevo |
   | `ANTHROPIC_API_KEY` | opcional, para el agente inteligente |

   Para `canellia-web`: `VITE_API_URL` = `https://canellia-api.onrender.com/api` (con la URL real de tu API).
3. Si Render te asignó nombres distintos a los supuestos, corrige `FRONTEND_URL` y `VITE_API_URL` con las URLs reales y pulsa **Manual Deploy → Deploy latest commit** en ambos servicios.
4. **Comprueba:** `https://TU-API.onrender.com/api/health` responde `{"ok":true,…}`, `https://TU-API.onrender.com/api/docs` muestra Swagger, y el sitio permite iniciar sesión con `admin@canellia.com` / `Canellia123!`.
5. Aviso: el servicio gratuito se duerme tras ~15 minutos sin visitas y tarda cerca de un minuto en despertar. **Ábrelo unos minutos antes de presentar.**
6. Si el login da error de certificado con tu base, agrega al final de `DATABASE_URL` `&sslmode=no-verify`.

## 5 · Aviso a Telegram (requerimientos 16 y 17)
1. En Telegram habla con **@BotFather** → `/newbot` → te da el **token**.
2. Escríbele cualquier mensaje a tu bot nuevo y abre en el navegador `https://api.telegram.org/botTU_TOKEN/getUpdates`. Busca `"chat":{"id":123456789` → ese número es tu **chat_id**.
3. En GitHub → tu repositorio → **Settings → Secrets and variables → Actions**:
   - pestaña **Secrets** → *New repository secret*: `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID`.
   - pestaña **Variables** → *New repository variable*: `SITIO_URL` (URL del sitio) y `API_URL` (URL de la API).
4. Pruébalo: pestaña **Actions → Avisar por Telegram → Run workflow**. Te llegará un mensaje con la dirección de GitHub, la del sitio y la de Swagger **en el mismo mensaje**. Desde ahora llega uno en cada `git push` a `main`.

## 6 · Prueba final de recuperación de contraseña (requerimiento 12)
En el sitio publicado: «Olvidé mi contraseña» → escribe el correo de una cuenta real tuya → te llega el correo → abre el enlace → define una contraseña nueva → inicia sesión con ella. Ese recorrido, con capturas, es tu evidencia.
> Para crear esa cuenta real: regístrate en el sitio con tu correo (el registro valida la fuerza de la contraseña) y luego pruébalo con ese usuario.
