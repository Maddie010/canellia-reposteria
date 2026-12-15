# Evidencias para la entrega (requerimientos 12, 16, 17, 18 y 19)

Guarda estas capturas/salidas; son la prueba de que cada punto funciona.

| # | Qué demostrar | Cómo / qué capturar |
|---|---|---|
| **12** | Recuperación de contraseña real | (1) pantalla «Olvidé mi contraseña»; (2) el **correo recibido** en tu bandeja; (3) el enlace abriendo «Nueva contraseña»; (4) login exitoso con la clave nueva. Extra: intentar reutilizar el mismo enlace → debe rechazarlo (token de un solo uso). |
| **16** | GitHub + Telegram | (1) el repositorio en GitHub con el código; (2) pestaña **Actions** con *Avisar por Telegram* en verde; (3) captura del **chat de Telegram** con el mensaje que trae la URL de GitHub **y** la del sitio. |
| **17** | Sitio gratuito | (1) la URL pública abierta en el navegador (y en el celular); (2) `/api/docs` (Swagger) público; (3) login funcionando; (4) panel de Render con los servicios en estado *Live* y el de Neon con la base. |
| **18** | Docker | (1) salida de `docker compose up --build` terminando bien; (2) `docker compose ps` mostrando `db`, `backend` y `frontend` como **healthy**; (3) el sistema en http://localhost:8080; (4) en GitHub → *Packages*, las 3 imágenes publicadas. |
| **19** | Kubernetes | (1) `kubectl -n canellia get pods,svc,pvc,ingress,hpa`; (2) el sistema abierto desde minikube; (3) borrar un pod del backend y mostrar que se recrea; (4) `kubectl get hpa` con las réplicas. Pasos en `k8s/LEEME_K8S.md`. |

**Consejo para presentar:** abre el sitio de Render 5 minutos antes (se duerme por inactividad) y ten las capturas listas por si falla internet.
