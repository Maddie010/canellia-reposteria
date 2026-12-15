#!/usr/bin/env bash
# Envía al Telegram la dirección de GitHub y la del sitio publicado.
# Uso:  TELEGRAM_BOT_TOKEN=123:ABC TELEGRAM_CHAT_ID=987654 ./scripts/enviar_telegram.sh \
#         https://github.com/USUARIO/reposteria  https://canellia-web.onrender.com
set -euo pipefail
GITHUB_URL="${1:?Falta la URL de GitHub}"
SITIO_URL="${2:?Falta la URL del sitio publicado}"
: "${TELEGRAM_BOT_TOKEN:?Define TELEGRAM_BOT_TOKEN (se obtiene con @BotFather)}"
: "${TELEGRAM_CHAT_ID:?Define TELEGRAM_CHAT_ID (tu id o el del chat de destino)}"

TEXTO="CANELLIA – Repostería
GitHub: ${GITHUB_URL}
Sitio: ${SITIO_URL}
API (Swagger): ${SITIO_URL%/}/api/docs"

curl -fsS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
  --data-urlencode "chat_id=${TELEGRAM_CHAT_ID}" \
  --data-urlencode "text=${TEXTO}"
echo
echo "Mensaje enviado."
