# CANELLIA · Sistema web de repostería

**Objetivo:** que una pastelería artesanal gestione su catálogo, pedidos, ventas, clientes e inventario desde un panel de administración, y que sus clientes compren y sigan sus pedidos desde cualquier dispositivo (web y móvil), con acceso seguro y reportes.

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + Vite + Recharts (responsive, funciona en móvil) |
| Backend | NestJS 11 + **PostgreSQL 16** (`pg`), JWT, bcrypt, pdfkit, Swagger |
| Despliegue | PostgreSQL local, Docker, Docker Compose, Kubernetes, Render |

## Estructura
```
reposteria/
├─ frontend/    React (+ Dockerfile y nginx)
├─ backend/     NestJS (+ Dockerfile)
├─ database/    canellia_postgres.sql (esquema + datos + casos de prueba), consultas, LEEME y Dockerfile de PostgreSQL
├─ k8s/         manifiestos de Kubernetes
├─ scripts/     enviar_telegram.sh
└─ docker-compose.yml, render.yaml, .github/workflows/ci.yml
```
> Si venías de la versión con MySQL, borra de `database/` los archivos `canellia_mysql.sql`, `consultas_casos_mysql.sql` y `LEEME_MYSQL.md`, y de `k8s/` el archivo `02-mysql.yaml`. Si aún quedan restos de la primera versión PostgreSQL (`esquema_postgresql.sql`, `datos.sql`, `ajustar_secuencias_postgresql.sql`, `rehash_bcrypt_postgresql.sql`), bórralos también: la base actual es solo `canellia_postgres.sql`.

---

## Opción 1 · PostgreSQL instalado en tu PC

**Requisitos:** **PostgreSQL 14 o superior** (https://www.postgresql.org/download/windows/ — durante la instalación anota la contraseña del usuario `postgres`) y **Node.js 20 o 22**.

**1. Comprueba que PostgreSQL está activo** (servicio `postgresql-x64-16` en Servicios de Windows, puerto 5432). Si `psql` no se reconoce en la terminal, agrega `C:\Program Files\PostgreSQL\16\bin` a la variable PATH o usa la terminal **SQL Shell (psql)**.

**2. Crea e importa la base de datos,** desde la carpeta del proyecto:
```bat
psql -U postgres -c "CREATE DATABASE canellia"
psql -U postgres -d canellia -f database\canellia_postgres.sql
```
Verifica con `psql -U postgres -d canellia -c "SELECT COUNT(*) FROM clientes;"` (debe dar 2017). El script **borra y recrea** el esquema `public` de la base en la que lo ejecutes: úsalo solo en la base `canellia`.

**3. Backend (NestJS):**
```bat
cd backend
copy .env.example .env
npm install
npm run start:dev
```
Abre `backend\.env` y escribe en `DB_PASSWORD` la contraseña de tu usuario `postgres` (los demás valores ya son correctos: `DB_HOST=localhost`, `DB_PORT=5432`, `DB_USER=postgres`, `DB_NAME=canellia`).
Comprueba: http://localhost:3000/api/health → `{"ok":true,...}` y **Swagger** en http://localhost:3000/api/docs

**4. Frontend (React),** en otra terminal:
```bat
cd frontend
npm install
npm run dev
```
Abre http://localhost:5173 (Vite reenvía `/api` al backend en el puerto 3000).

**Cuentas:** `admin@canellia.com` / `Canellia123!` (administrador) · `cliente@canellia.com` / `Cliente123!` · y los 17 casos `caso01@canellia.test` … `caso17@canellia.test` / `Cliente123!` (ver `database/LEEME_POSTGRES.md`).

**Alternativa sin instalar PostgreSQL:** levanta solo la base con Docker y apunta el backend al puerto 5433:
```bash
docker compose up -d db
```
y en `backend/.env` pon `DB_PORT=5433` y `DB_PASSWORD=canellia`.

**Problemas frecuentes**
| Mensaje | Solución |
|---|---|
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL no está iniciado, o usa otro puerto (cámbialo en `DB_PORT`). |
| `password authentication failed for user "postgres"` | La contraseña de `DB_PASSWORD` no es la de tu `postgres`. |
| `database "canellia" does not exist` | Falta crear la base: `psql -U postgres -c "CREATE DATABASE canellia"` y el paso 2. |
| `relation "usuarios" does not exist` | La base existe pero está vacía: importa `canellia_postgres.sql` (paso 2). |
| `'psql' no se reconoce como un comando` | Agrega la carpeta `bin` de PostgreSQL al PATH, o usa SQL Shell (psql). |
| El login dice «No se pudo conectar con el servidor» | El backend no está corriendo, o el frontend no es el de `npm run dev`. |

## Opción 2 · Docker Compose (todo en un comando)
```bash
docker compose up --build
```
- Aplicación: http://localhost:8080 · API: http://localhost:3000/api · Swagger: http://localhost:3000/api/docs
- PostgreSQL del contenedor: `localhost:5433` (usuario `postgres` / contraseña `canellia`, base `canellia`). Usa el puerto 5433 para no chocar con un PostgreSQL instalado en tu PC (5432).
- La primera vez tarda ~1 minuto en cargar la base. Para reiniciarla desde cero: `docker compose down -v`.

---

## Cumplimiento de los requerimientos

| # | Requerimiento | Dónde está |
|---|---|---|
| 1 | Objetivo definido | Este README |
| 2 | Menú | `frontend/src/components/Sidebar.jsx`, `AdminLayout.jsx`, `PublicLayout.jsx` |
| 3 | CRUD con eliminación lógica y modificar | Productos y Categorías: `backend/src/catalogo/*` (`DELETE` = papelera, `POST /:id/restaurar`, `PUT` modifica). Pantalla: Admin → Productos |
| 4 | Frontend React | `frontend/` |
| 5 | Backend NestJS | `backend/` |
| 6 | Validaciones | DTO con class-validator en el backend (`*.dto.ts`) y validación en los formularios del frontend |
| 7 | Reporte PDF | `GET /api/reportes/:tipo/pdf` (pdfkit, con gráfico y paginación). Admin → Reportes → «Descargar PDF» |
| 8 | Gráfico estadístico | Admin → Reportes y Dashboard (Recharts); el mismo gráfico va dentro del PDF |
| 9 | Contraseña débil/intermedia/fuerte, encriptada | `fuerza()` en `backend/src/common/utils.ts`; se rechazan las débiles; hash **bcrypt** |
| 10 | Login, permisos y CAPTCHA | JWT + roles (`@Auth('administrador')`); CAPTCHA SVG firmado con HMAC generado por el servidor (`/api/auth/captcha`) |
| 11 | 3 intentos y bloqueo temporal | `auth.service.ts` + tabla `intentos_login`; responde **423** con los segundos restantes (`MAX_INTENTOS`, `BLOQUEO_MINUTOS`) |
| 12 | Olvidé mi contraseña | `POST /api/auth/olvido` crea un token aleatorio de un solo uso (se guarda su SHA-256, vence en 30 min) y lo envía por correo (SMTP). `POST /api/auth/reset` fija la nueva contraseña |
| 13 | Log de accesos | Tabla `accesos_log`: usuario, IP real, evento (ingreso, salida, intento fallido, bloqueo…), navegador, fecha y hora. Admin → Seguridad → Registro de accesos |
| 14 | Móvil | Diseño responsive (`viewport` + media queries); el chat y el panel se adaptan |
| 15 | Swagger | `/api/docs` (con botón *Authorize* para el token JWT) |
| 16 | GitHub + Telegram | Ver abajo |
| 17 | Sitio gratuito | Ver abajo |
| 18 | Docker | `docker-compose.yml` y un `Dockerfile` por servicio |
| 19 | Kubernetes | `k8s/` (namespace, config/secret, PostgreSQL StatefulSet, backend ×2, frontend ×2) |
| 20 | Agente inteligente | Chat «Cani» (botón 💬 en el sitio público) → `POST /api/agente/chat`. Responde con el catálogo real; con `ANTHROPIC_API_KEY` usa un modelo de Claude, sin clave funciona en modo básico |

## Recuperar contraseña por correo
Define en `backend/.env` `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` y `FRONTEND_URL`. Sin correo configurado, el enlace solo se escribe en la consola del backend (nunca se muestra en la web).

## Subir a GitHub y avisar por Telegram
```bash
git add . && git commit -m "CANELLIA completo: NestJS + PostgreSQL, Docker, Kubernetes"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/reposteria.git
git push -u origin main
```
Crea un bot con **@BotFather** (te da el token), escríbele un mensaje y obtén tu `chat_id` en `https://api.telegram.org/bot<TOKEN>/getUpdates`. Con el sitio ya publicado:
```bash
TELEGRAM_BOT_TOKEN=<token> TELEGRAM_CHAT_ID=<chat_id> \
  ./scripts/enviar_telegram.sh https://github.com/TU_USUARIO/reposteria https://tu-sitio.onrender.com
```
(En Windows usa Git Bash o WSL para ejecutar el script.)

## Publicar gratis
`render.yaml` crea en Render la **base PostgreSQL**, la **API** y el **sitio estático**. Pasos:

1. En https://render.com → **New → Blueprint** → tu repositorio. Render crea `canellia-db`, `canellia-api` y `canellia-web`.
2. **Carga los datos (una sola vez).** La base nace vacía. En Render abre `canellia-db` → **Connect** → copia la **External Database URL** y, desde la carpeta del proyecto, ejecuta:
   ```bash
   docker run --rm -v "%cd%\database:/d" postgres:16 psql "EXTERNAL_DATABASE_URL" -f /d/canellia_postgres.sql
   ```
   (`%cd%` es para CMD; en PowerShell usa `${PWD}` en su lugar, y en Git Bash/Linux/macOS usa `$(pwd)`; si tienes `psql` instalado basta `psql "EXTERNAL_DATABASE_URL" -f database/canellia_postgres.sql`). Si el servidor se queja de permisos al ejecutar `DROP SCHEMA`/`CREATE SCHEMA`, borra esas dos líneas del inicio del archivo (la base está vacía y no hacen falta).
3. En `canellia-api` define `FRONTEND_URL=https://<tu-sitio>.onrender.com`; en `canellia-web` define `VITE_API_URL=https://<tu-api>.onrender.com/api`. Vuelve a desplegar ambos.

**Límites del plan gratuito de Render:** la base PostgreSQL tiene 1 GB, **no tiene copias de seguridad y caduca a los 30 días de creada** (después hay 14 días de gracia para pasarla a un plan de pago antes de que se borre). Solo se permite una base gratuita por cuenta. Para algo más duradero usa **Neon** o **Supabase**: crea la base allí, carga `canellia_postgres.sql` igual que en el paso 2, y en `canellia-api` pon `DATABASE_URL` con su cadena de conexión y `DB_SSL=true`. El servicio web gratuito también duerme tras un rato sin uso. Alternativa para el frontend: Vercel o Netlify.

## Kubernetes (minikube o kind)
```bash
minikube start
eval $(minikube docker-env)          # (kind: usa "kind load docker-image ..." después de construir)
docker build -t reposteria-db:latest ./database
docker build -t reposteria-backend:latest ./backend
docker build -t reposteria-frontend:latest ./frontend

kubectl apply -k k8s/
kubectl -n canellia get pods -w      # espera a que todo esté Running/Ready (PostgreSQL tarda ~1 min en cargar la base)
minikube service frontend -n canellia --url
```
Si usas la URL de minikube, actualiza `FRONTEND_URL` en `k8s/01-config.yaml` y reinicia: `kubectl -n canellia rollout restart deploy/backend`.

## Alcance y notas
- **Conectados a PostgreSQL por el backend:** autenticación completa, CRUD de productos y categorías (con papelera), reportes PDF y gráficos, log de accesos y bloqueos, recuperación de contraseña, catálogo público y agente.
- Los demás módulos del panel (pedidos, ventas, inventario, recetas, proveedores, finanzas, clientes, usuarios, auditoría) conservan la lógica de demostración del frontend (datos en `localStorage`). Se pueden pasar al backend con el mismo patrón de `backend/src/catalogo/` y `frontend/src/lib/sync.js`.
- Cambia `JWT_SECRET` y las contraseñas antes de publicar.
