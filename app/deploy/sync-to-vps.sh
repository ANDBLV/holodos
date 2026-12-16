#!/usr/bin/env bash
# Заливка только нужного кода (app/ + integrations/ + .env.example) на VPS через rsync.
# Не отправляет node_modules, .next, .local-data, design/ и локальный .env.
# Использование с Mac:
#   bash app/deploy/sync-to-vps.sh root@<VPS_IP>
set -euo pipefail

TARGET="${1:-}"
if [[ -z "$TARGET" ]]; then
  echo "Использование: bash $0 user@vps-ip"
  echo "Пример:        bash $0 root@203.0.113.10"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

echo "==> Создаём каталог /opt/holodos-app на $TARGET..."
ssh "$TARGET" "mkdir -p /opt/holodos-app"

echo "==> Синхронизируем app/, integrations/ и .env.example..."
rsync -avz --delete \
  --exclude "node_modules" \
  --exclude ".next" \
  --exclude ".local-data" \
  --exclude ".DS_Store" \
  --exclude "tsconfig.tsbuildinfo" \
  "$ROOT_DIR/app/" "$TARGET:/opt/holodos-app/app/"

rsync -avz --delete \
  --exclude ".DS_Store" \
  "$ROOT_DIR/integrations/" "$TARGET:/opt/holodos-app/integrations/"

rsync -avz "$ROOT_DIR/.env.example" "$TARGET:/opt/holodos-app/.env.example"

echo ""
echo "Код залит в /opt/holodos-app на $TARGET."
echo "Локальный .env намеренно не копировался — создай /opt/holodos-app/.env на сервере с перевыпущенным OPENAI_API_KEY."
