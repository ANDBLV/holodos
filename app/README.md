# Приложение ХолодOS (`app/`)

Веб-приложение (Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, PWA), объединяющее клиентский интерфейс и серверные API-роуты. Общий AI-слой, валидатор, кэш и схема БД подключаются из соседнего каталога `../integrations/` через алиас `@integrations/*`.

## Структура

- `src/app/` — корневой layout, главная страница и серверные API-роуты (`/api/health`, `/api/recognize`, `/api/recipes`, `/api/telemetry`).
- `src/components/` — экраны MVP (`StartScreen`, `CameraCapture`, `AnimatedFridge`, `HitlScreen`, `RecipesScreen`, `RecipeDetailScreen`, `ProfileScreen`, `ServiceScreens`) и композитный SVG-конструктор шагов готовки (`StepVisualSVG`).
- `src/lib/` — клиентское сжатие фото (`compress-image.ts`), телеметрия и фича-флаги (`telemetry.ts`), хранилище Supabase / локальный JSONL (`storage.ts`), загрузка корневого `.env` (`env.ts`), стартовые демо-данные (`demo-data.ts`).
- `public/` — PWA-манифест (`manifest.json`), Service Worker (`sw.js`, `holodos-shell-v3`), офлайн-заглушка (`offline.html`), бренд-ассеты (`brand/`), 179 WebP-иконок продуктов (`products/`) и 91 WebP-обложка блюд (`dishes/`).
- `deploy/` — шаблоны развёртывания на Linux VPS (`holodos.service`, `nginx-holodos.conf`, `Caddyfile`, `setup-vps.sh`, `sync-to-vps.sh`).

## Команды

```bash
npm --prefix app ci        # установка зависимостей
npm --prefix app run dev   # локальный dev-сервер (http://localhost:3000)
npm --prefix app run typecheck
npm --prefix app run build
npm --prefix app run start
```
