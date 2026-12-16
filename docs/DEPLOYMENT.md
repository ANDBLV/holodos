# Инструкция по развёртыванию (локально, облако и VPS)

Документ описывает развёртывание MVP **ХолодOS** в локальном окружении разработки и на выделенном Linux-сервере (VPS) с HTTPS, Supabase и Upstash Redis.

---

## 1. Требования к окружению

- **Node.js:** `>= 20 LTS` (рекомендуется `22 LTS` или `24 LTS`) и `npm`.
- **AI API:** ключ **OpenAI API** (`OPENAI_API_KEY`) — основной провайдер; ключи Google Gemini и Anthropic опциональны (резервная цепочка).
- **Облачные сервисы (опционально для локального старта, рекомендуются для продакшна):**
  - **Supabase (PostgreSQL):** для хранения сессий, рекомендаций, событий телеметрии и аналитических SQL-вьюх; при отсутствии переменных сервер автоматически сохраняет события в локальный `.local-data/*.jsonl`.
  - **Upstash Redis:** для распределённого кэша рецептов (TTL 24 ч); при отсутствии переменных используется локальный in-memory кэш процесса.

---

## 2. Локальный запуск из чистой копии репозитория

```bash
# 1. Клонировать репозиторий и перейти в корень проекта
git clone https://github.com/ANDBLV/holodos.git
cd holodos

# 2. Создать файл окружения из шаблона и заполнить переменные
cp .env.example .env
# Обязательно для живого AI: OPENAI_API_KEY
# Для защиты выгрузки телеметрии в production: TELEMETRY_EXPORT_KEY

# 3. Установить зависимости Next.js-приложения
npm --prefix app ci

# 4. Проверить типы TypeScript
npm --prefix app run typecheck

# 5. Запустить в режиме разработки (http://localhost:3000)
npm --prefix app run dev
```

Для production-сборки локально:

```bash
npm --prefix app run build
npm --prefix app run start
```

Проверка состояния сервиса:

```bash
curl -s http://localhost:3000/api/health
```

---

## 3. Настройка Supabase и Upstash Redis

1. **Supabase:** создайте проект PostgreSQL, откройте `SQL Editor` и выполните целиком файл [`integrations/supabase/schema.sql`](../integrations/supabase/schema.sql). Скрипт создаст 7 таблиц с включённым RLS и 7 аналитических вьюх. Добавьте `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` и `SUPABASE_SERVICE_ROLE_KEY` в `.env`.
2. **Upstash Redis:** создайте базу Redis с включённой политикой eviction и добавьте `UPSTASH_REDIS_REST_URL` и `UPSTASH_REDIS_REST_TOKEN` в `.env`.
3. **Проверка облачного подключения:**

```bash
node qa/check-cloud.mjs
```

---

## 4. Развёртывание на Linux VPS (Ubuntu 22.04 / 24.04 + HTTPS)

В каталоге `app/deploy/` подготовлены шаблоны для развёртывания:
- `sync-to-vps.sh` — синхронизация `app/`, `integrations/` и `.env.example` на сервер по `rsync` (без `node_modules`, `.next`, `.local-data` и локального `.env`).
- `setup-vps.sh` — установка Node.js 22 LTS, настройка 2 ГБ swap (для VPS с 1–2 ГБ RAM), сборка `next build`, регистрация systemd-юнита и авто-HTTPS через Caddy.
- `holodos.service` — шаблон systemd-сервиса (`EnvironmentFile=-/opt/holodos-app/.env`).
- `Caddyfile` и `nginx-holodos.conf` — конфигурации обратного прокси с лимитом тела запроса `15M` (под 3 сжатых фото в base64) и таймаутом проксирования `90s` (с запасом под цепочку VLM + LLM).

> Примечание по портам: в шаблоне `holodos.service` указан порт `3010`, в `nginx-holodos.conf` / `Caddyfile` — `3000`. При развёртывании убедитесь, что порт в `holodos.service` совпадает с `proxy_pass` / `reverse_proxy` вашего веб-сервера.

### Базовый сценарий выкатки

```bash
# 1. Залить код на сервер (локальный .env не копируется)
bash app/deploy/sync-to-vps.sh <user>@<vps-host>

# 2. На сервере создать /opt/holodos-app/.env с правами 600
ssh <user>@<vps-host>
cp /opt/holodos-app/.env.example /opt/holodos-app/.env
chmod 600 /opt/holodos-app/.env
nano /opt/holodos-app/.env

# 3. Собрать и запустить сервис (с Caddy или вручную через Nginx + Certbot)
sudo bash /opt/holodos-app/app/deploy/setup-vps.sh <your-domain>
```

### Выгрузка телеметрии в production

Эндпоинт `GET /api/telemetry` в режиме `NODE_ENV=production` закрыт по умолчанию и требует настроенной переменной `TELEMETRY_EXPORT_KEY`:

```bash
curl -s -H "x-telemetry-key: <TELEMETRY_EXPORT_KEY>" \
  "https://<your-domain>/api/telemetry?format=csv" -o holodos-telemetry.csv
```
