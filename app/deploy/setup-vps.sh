#!/usr/bin/env bash
# Первичная настройка и деплой ХолодOS на Ubuntu 22.04/24.04 VPS с авто-HTTPS (Caddy).
# Использование на VPS (под root или sudo):
#   sudo bash /opt/holodos-app/app/deploy/setup-vps.sh holodos.yourdomain.com
set -euo pipefail

DOMAIN="${1:-}"
APP_ROOT="/opt/holodos-app"

if [[ -z "$DOMAIN" ]]; then
  echo "Использование: sudo bash $0 <твой-домен>"
  echo "Пример:        sudo bash $0 holodos.example.com"
  exit 1
fi

if [[ ! -d "$APP_ROOT/app" || ! -d "$APP_ROOT/integrations" ]]; then
  echo "Ошибка: ожидаются папки $APP_ROOT/app и $APP_ROOT/integrations"
  exit 1
fi

if [[ ! -f "$APP_ROOT/.env" ]]; then
  echo "Внимание: $APP_ROOT/.env не найден. Создай его из .env.example и добавь OPENAI_API_KEY."
  exit 1
fi

echo "==> 1/5 Проверяем Node.js 22 LTS..."
if ! command -v node >/dev/null 2>&1 || [[ "$(node -v | sed 's/v//' | cut -d. -f1)" -lt 20 ]]; then
  apt-get update -y
  apt-get install -y ca-certificates curl gnupg
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
node -v

echo "==> 2/5 Проверяем swap (защита next build от OOM на VPS 1-2 ГБ RAM)..."
if [[ "$(free -m | awk '/Swap:/ {print $2}')" -lt 1024 && ! -f /swapfile ]]; then
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> 3/5 Устанавливаем зависимости и собираем production build..."
cd "$APP_ROOT/app"
npm ci --no-audit --no-fund
NODE_OPTIONS="--max-old-space-size=1536" npm run build

echo "==> 4/5 Настраиваем systemd-сервис holodos..."
cp "$APP_ROOT/app/deploy/holodos.service" /etc/systemd/system/holodos.service
systemctl daemon-reload
systemctl enable holodos
systemctl restart holodos

sleep 2
curl -fsS http://127.0.0.1:3000/api/health && echo ""

echo "==> 5/5 Настраиваем авто-HTTPS через Caddy для $DOMAIN..."
if systemctl is-active --quiet nginx 2>/dev/null; then
  echo "Внимание: на сервере уже запущен nginx (порты 80/443 заняты)."
  echo "Приложение уже запущено на 127.0.0.1:3000. Настрой прокси через $APP_ROOT/app/deploy/nginx-holodos.conf + certbot."
  exit 0
fi
if ! command -v caddy >/dev/null 2>&1; then
  apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  apt-get update -y
  apt-get install -y caddy
fi

sed "s/holodos\.example\.com/$DOMAIN/g" "$APP_ROOT/app/deploy/Caddyfile" > /etc/caddy/Caddyfile
systemctl enable caddy
systemctl reload caddy || systemctl restart caddy

echo ""
echo "Готово! Проверь в браузере или curl:"
echo "  https://$DOMAIN/api/health"
echo "  https://$DOMAIN/manifest.json"
echo "  https://$DOMAIN/sw.js"
echo "Логи приложения: journalctl -u holodos -f"
