# CANELLIA en Kubernetes (requerimiento 19)

Contenido: namespace, ConfigMap + Secret, **PostgreSQL** (StatefulSet con volumen), **backend ×2** y **frontend ×2** (con sondas y límites de recursos), **Ingress** y **autoescalado (HPA)**.

## 1 · Preparar minikube (PowerShell, con Docker Desktop abierto)
```powershell
minikube start --driver=docker
minikube addons enable ingress
minikube addons enable metrics-server
minikube docker-env | Invoke-Expression      # las imágenes se construyen dentro de minikube
```

## 2 · Construir las imágenes (desde la carpeta del proyecto)
```powershell
docker build -t reposteria-db:latest ./database
docker build -t reposteria-backend:latest ./backend
docker build -t reposteria-frontend:latest --build-arg VITE_API_URL=/api ./frontend
```
(Alternativa: usar las imágenes que publica el workflow «Publicar imágenes Docker»; mira el bloque `images:` comentado en `kustomization.yaml`.)

## 3 · Secretos y despliegue
Copia `k8s/secreto.ejemplo.yaml` como `k8s/secreto.yaml` y complétalo. Si ya tenías el volumen de PostgreSQL, usa la misma `DB_PASSWORD` de antes (cambiar el Secret no cambia la contraseña de la base).
```powershell
kubectl apply -f k8s/00-namespace.yaml -f k8s/secreto.yaml
kubectl apply -k k8s/
kubectl -n canellia get pods -w          # espera a que todos estén Running y 1/1 (la base tarda ~1 min)
```

## 4 · Abrir el sistema
- Rápido: `minikube service frontend -n canellia --url` → abre esa dirección.
- Con dominio (Ingress): ejecuta `minikube tunnel` (déjalo abierto), agrega `127.0.0.1  canellia.local` al archivo `C:\Windows\System32\drivers\etc\hosts` (editor como administrador), cambia `FRONTEND_URL` en `01-config.yaml` a `http://canellia.local`, vuelve a aplicar (`kubectl apply -k k8s/`), reinicia (`kubectl -n canellia rollout restart deploy/backend`) y entra a http://canellia.local.

## 5 · Demostración (con estos comandos tienes tu evidencia)
```powershell
kubectl -n canellia get pods,svc,pvc,ingress,hpa          # todo el sistema en una pantalla

# Auto-recuperación: borra un pod del backend y mira cómo Kubernetes crea otro solo
kubectl -n canellia delete pod -l app=backend --wait=false ; kubectl -n canellia get pods -w

# Escalado manual (el HPA lo reajustará solo pasados unos minutos)
kubectl -n canellia scale deploy/backend --replicas=3
kubectl -n canellia get pods -l app=backend

# Autoescalado: genera carga y observa cómo suben las réplicas (en otra terminal: kubectl -n canellia get hpa -w)
kubectl -n canellia run carga --rm -it --image=busybox --restart=Never -- /bin/sh -c "while true; do wget -q -O- http://backend:3000/api/productos > /dev/null; done"
```
> `kubectl get hpa` muestra `<unknown>` los primeros ~minuto: metrics-server aún está tomando datos.

## 6 · Datos persistentes
El volumen de PostgreSQL sobrevive a que se borre el pod de la base: `kubectl -n canellia delete pod postgres-0` y al volver a estar Ready los datos siguen ahí.

## 7 · Limpiar
```powershell
kubectl delete -k k8s/ ; kubectl delete pvc -n canellia --all ; minikube stop
```

## 8 · Base que ya existía
```powershell
kubectl -n canellia cp database/migracion.sql postgres-0:/tmp/migracion.sql
kubectl -n canellia exec postgres-0 -- psql -U postgres -d canellia -v ON_ERROR_STOP=1 -f /tmp/migracion.sql
```
