# CANELLIA · Administración de una pastelería artesanal
**Objetivo:** administrar el catálogo de una pastelería y controlar el acceso de sus usuarios, con reportes y estadísticas.
React + NestJS + PostgreSQL. API documentada en `/api/docs` (Swagger).

## Ejecutar con Docker
1. `cp .env.example .env` y completa `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` y el correo.
2. `docker compose up --build`
3. Web: http://localhost:8080 · Swagger: http://localhost:3000/api/docs

La base se crea desde `database/schema.sql` solo si el volumen está vacío. **Si ya tenías datos, respáldalos antes**; `docker compose down -v` los borra.

## Base que ya existía (no se borra nada)
```
docker compose up -d db
docker compose exec db pg_dump -U postgres -d canellia -Fc -f /tmp/respaldo.dump
docker compose cp db:/tmp/respaldo.dump ./respaldo.dump
docker compose cp database/migracion.sql db:/tmp/migracion.sql
docker compose exec db psql -U postgres -d canellia -v ON_ERROR_STOP=1 -f /tmp/migracion.sql
docker compose up --build -d
```
En una base nueva el catálogo empieza vacío. El catálogo anterior está en `database/catalogo-opcional.sql` (carga opcional).

## Sin Docker
Crea una base vacía `canellia` y carga `psql -d canellia -f database/schema.sql`. Luego, en `backend/`: copia `.env.example` a `.env`, `npm install`, `npm run start:dev`. En `frontend/`: `npm install`, `npm run dev`.

## Correo de recuperación (Gmail en local y Docker)
`SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=tu correo`, `SMTP_PASS=contraseña de aplicación` (requiere verificación en dos pasos). En Render usa `BREVO_API_KEY` y `BREVO_SENDER_EMAIL`.

## Kubernetes (Docker Desktop o minikube)
Construye `reposteria-db`, `reposteria-backend` y `reposteria-frontend` (`docker build -t NOMBRE ./carpeta`), crea el Secret a partir de `k8s/secreto.ejemplo.yaml` y ejecuta `kubectl apply -k k8s`. Ver `k8s/LEEME_K8S.md`.

## Publicar
1. Sube el proyecto a GitHub (sin archivos `.env`).
2. Crea una base PostgreSQL gratuita en Neon y carga `database/schema.sql`.
3. En Render: New → Blueprint → tu repositorio, y completa las variables de `render.yaml`.
4. Envía por Telegram el enlace de GitHub y el del sitio.
