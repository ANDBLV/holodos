# Синхронизация программной реализации с научными гипотезами НИР-3

Документ фиксирует связь между программными компонентами MVP **ХолодOS** и тремя исследовательскими гипотезами индивидуальной технической части Андрея Балаева. В документе строго разделены:
- **реализованная функциональность** (присутствует в текущем коде и на боевом стенде);
- **недостающие технические элементы** (нужны для проведения полноценных экспериментов);
- **результаты проверок** (на текущий момент проведены только технические тесты, симуляция и единичный полевой прогон; статистический пилот ещё не проводился).

---

## Гипотеза H1

> **H1. Влияние адаптации рецептов для российской кухни на конверсию из просмотра списка в приготовление блюда.**

### Связанные компоненты ПО
- [`integrations/prompts.ts`](../integrations/prompts.ts) — системный промпт `buildRecipesSystemPrompt()` с двумя режимами: `ru_structured` (версия `llm_recipes_ru_v3`: привычные блюда РФ-кухни, российские меры, приоритет максимального покрытия без экзотических ингредиентов) и контрольная ветка `baseline_llm` (`llm_recipes_baseline_v1`: базовый запрос к LLM в той же JSON-схеме без усиленных правил российской полки).
- [`integrations/prompts/llm_recipes_ru_v1.md`](../integrations/prompts/llm_recipes_ru_v1.md), [`integrations/prompts/llm_recipes_baseline_v1.md`](../integrations/prompts/llm_recipes_baseline_v1.md) — текстовое описание веток промптов.
- [`integrations/cache.ts`](../integrations/cache.ts) — ключ кэша включает `mode` и `promptVersion`, что исключает смешивание ответов двух веток.
- [`app/src/app/api/recipes/route.ts`](../app/src/app/api/recipes/route.ts) — проброс `experimentFlags.recipe_mode` в AI-адаптер и сохранение `source` / `llm_prompt_version` в `recommendations`.
- [`app/src/lib/telemetry.ts`](../app/src/lib/telemetry.ts), [`app/src/components/HolodosApp.tsx`](../app/src/components/HolodosApp.tsx), [`app/src/components/screens/RecipeDetailScreen.tsx`](../app/src/components/screens/RecipeDetailScreen.tsx) — переключение режима через URL-параметр (`?mode=ru_structured` / `?mode=baseline_llm`) или Профиль, кнопка «Готовлю это», шкала оценки 1–5★ и выбор причины низкой оценки (включая вариант «Это не наша еда»).
- [`integrations/supabase/schema.sql`](../integrations/supabase/schema.sql) — аналитическая вьюха `v_vkrs_h1_recipe_quality` (стартовые демо-карточки `starter-*` исключены из расчёта).

### Что уже реализовано
- Две независимые ветки генерации (`ru_structured` и `baseline_llm`) в едином JSON-контракте и едином интерфейсе (чтобы дизайн не искажал сравнение).
- Раздельное кэширование веток в Upstash Redis.
- Сбор событий `recipes_shown`, `recipe_opened`, `cook_started_clicked` и `session_rated` (с полем `low_rating_reason`).
- Предрасчитанная SQL-вьюха `v_vkrs_h1_recipe_quality` (расчёт `cr_cook_pct`, средней оценки, доли 4–5★ и доли «не наша еда»).

### Чего пока не хватает для проведения эксперимента
1. **Серверная A/B-рандомизация:** сейчас ветка `recipe_mode` переключается вручную через URL (`?mode=...`) или настройки в Профиле; нет автоматического закрепления пользователя за контрольной/тестовой группой.
2. **Фиксация фактического приготовления:** в MVP используется прокси-метрика — нажатие «Готовлю это» (`cook_started_clicked`). Отдельного события подтверждения завершения готовки («Блюдо готово») в интерфейсе пока нет.
3. **Набор экспериментальной выборки:** массовый эксперимент на целевой аудитории не проведён; статистических выводов по H1 пока нет.

### Какие данные можно собирать в текущей версии MVP
- По каждой сессии: `session_id`, `user_id`, `participant_code` (`?pid=`), `experiment_flags.recipe_mode`, `recipes_shown`, `recipe_opened`, `cook_started_clicked` (с `rank_position` и `time_from_shown_ms`), `session_rated` (`rating_1_5`, `low_rating_reason`), а также `llm_latency_ms` и `llm_cost_rub`.

---

## Гипотеза H2

> **H2. Влияние ранжирования рецептов по доле продуктов, которые уже есть дома, на конверсию в приготовление блюда.**

### Связанные компоненты ПО
- [`integrations/validator.ts`](../integrations/validator.ts) — детерминированный пересчёт `available_ingredients`, `missing_ingredients` и `coverage_ratio = available / total` на сервере (строки 503–541), а также сортировка выдачи по убыванию `coverage_ratio` → возрастанию `missing_ingredients.length` → возрастанию `cooking_time_min` (строки 578–586).
- [`app/src/components/screens/RecipesScreen.tsx`](../app/src/components/screens/RecipesScreen.tsx) — отображение карточек в полученном порядке, выделение Top-1 Hero-карточки, бейдж покрытия («X из Y · Всё дома») и список недостающих продуктов (управляются флагом `show_coverage_indicator`).
- [`app/src/lib/telemetry.ts`](../app/src/lib/telemetry.ts) — флаг `show_coverage_indicator` (`?h2=0` / `?h2=1`).
- [`integrations/supabase/schema.sql`](../integrations/supabase/schema.sql) — вьюха `v_vkrs_h2_coverage_top1`.

### Что уже реализовано
- Точный детерминированный расчёт доли имеющихся продуктов `coverage_ratio` (с защитой от галлюцинаций LLM поля `in_fridge`).
- Безусловное ранжирование выдачи по доле имеющихся продуктов дома (`coverage_ratio`).
- Переключатель видимости индикатора покрытия в UI (`show_coverage_indicator`, `?h2=0|1`) при неизменном порядке карточек.
- Логирование массива `coverage_ratios` в событии `recipes_shown`, позиции выбранной карточки `rank_position` в `recipe_opened` и `cook_started_clicked`, а также SQL-вьюха `v_vkrs_h2_coverage_top1`.

### Чего пока не хватает для проведения эксперимента
1. **Флаг управления самим ранжированием (ключевой технический пробел для H2):** в текущей версии `integrations/validator.ts` сортировка по `coverage_ratio` **включена жёстко и не отключается**. Существующий флаг `show_coverage_indicator` тестирует только *визуальное отображение* индикатора покрытия при неизменном ранжировании. Для прямой проверки влияния *ранжирования по покрытию* необходимо добавить фича-флаг (например, `ranking_mode: "by_coverage" | "default_llm_order"`), управляющий сортировкой на сервере до выдачи.
2. **Автоматическое сплитование пользователей** по группам эксперимента и фиксация `ranking_mode` в ключе кэша и `experiment_flags`.
3. **Проведение эксперимента и сбор выборки:** на текущем этапе статистических результатов по H2 нет.

### Какие данные можно собирать в текущей версии MVP
- `recipes_shown` (включая `coverage_ratios` по каждой карточке), `recipe_opened` (`rank_position`), `cook_started_clicked` (`rank_position`, `time_from_shown_ms`), `experiment_flags.show_coverage_indicator` и метрики `overall_cr_pct` / `top1_share_among_chosen_pct` через `v_vkrs_h2_coverage_top1`.

---

## Гипотеза H3

> **H3. Влияние качества распознавания продуктов по фотографиям полок холодильника на удовлетворённость пользователей.**

### Связанные компоненты ПО
- [`app/src/components/CameraCapture.tsx`](../app/src/components/CameraCapture.tsx) и [`app/src/lib/compress-image.ts`](../app/src/lib/compress-image.ts) — съёмка 1–3 полок (`multi_shelf`) или 1 общего кадра (`single_frame`), клиентское сжатие до ≤ 380 КБ.
- [`app/src/app/api/recognize/route.ts`](../app/src/app/api/recognize/route.ts) и [`integrations/ai-adapter/openai.ts`](../integrations/ai-adapter/openai.ts) — вызов VLM (`gpt-6.1-terra`, промпт `vlm_recognize_v2`) с дедупликацией между полками и сохранением `recognized_raw`, задержки и стоимости в `scan_sessions`.
- [`app/src/components/screens/HitlScreen.tsx`](../app/src/components/screens/HitlScreen.tsx) — экран ручной правки распознанного списка (удаление ошибок распознавания, добавление пропущенных продуктов).
- [`app/src/components/HolodosApp.tsx`](../app/src/components/HolodosApp.tsx) и [`app/src/components/screens/RecipeDetailScreen.tsx`](../app/src/components/screens/RecipeDetailScreen.tsx) — логирование `photo_captured`, `recognition_completed`, `ingredient_list_edited` (`added_count`, `removed_count`, `edit_duration_ms`) и итоговой оценки `session_rated` (`rating_1_5`).
- [`integrations/supabase/schema.sql`](../integrations/supabase/schema.sql) — таблица `scan_sessions` и вьюхи `v_vkrs_h3_and_cards`, `v_vkrs_pilot_summary`.

### Что уже реализовано
- Поддержка двух режимов съёмки (`?capture=multi` для 1–3 полок и `?capture=single` для 1 общего кадра) с переключением через URL и Профиль.
- Сохранение исходного ответа VLM (`recognized_raw`), количества фото, задержки и стоимости в `scan_sessions`.
- Обязательный шаг HITL с логированием числа добавленных/удалённых позиций и длительности редактирования в событии `ingredient_list_edited`.
- Сбор оценки удовлетворённости сессией `session_rated` (`rating_1_5`, `low_rating_reason`) и расчёт доходимости от камеры до выдачи рецептов (`v_vkrs_h3_and_cards`).

### Чего пока не хватает для проведения эксперимента
1. **Запись подтверждённого списка в `scan_sessions`:** в таблице `scan_sessions` предусмотрены колонки `confirmed_list` и `edit_count`, но текущий код сохраняет только `recognized_raw` на шаге `/api/recognize` — итоговые правки HITL фиксируются только как счётчики в таблице `events` (`ingredient_list_edited`), а не обновляют строку `scan_sessions` (для расчёта точного Precision/Recall по каждой живой сессии нужен `PATCH`/обновление `confirmed_list`).
2. **Отдельная оценка качества распознавания и ожидания:** сейчас пользователь ставит одну общую оценку `rating_1_5` в конце (на экране рецепта). Поле `wait_rating_1_5` есть в схеме БД, но в интерфейсе пока не выведено; отдельного микро-опроса удовлетворённости именно распознаванием после экрана HITL нет.
3. **Размеченный эталонный датасет (ground truth):** офлайн-стенд на 50 фотографиях реальных холодильников для объективного замера Recall и Precision (1 кадр vs 2–3 полки) ещё не собран и не прогнан.

### Какие данные можно собирать в текущей версии MVP
- По каждой сессии: `capture_mode`, `photos_count`, размер каждого сжатого фото (`original_kb`, `compressed_kb`), `vlm_provider`, `vlm_model`, `vlm_latency_ms`, `vlm_cost_rub`, `recognized_raw`, число ручных правок (`added_count`, `removed_count`, `edit_duration_ms`), прохождение воронки `camera_opened` → `recognition_completed` → `recipes_shown` → `cook_started_clicked` и итоговая оценка `session_rated` (`rating_1_5`).

---

## Сводка фича-флагов и трекинга в текущей сборке

| Параметр URL | Флаг в `experiment_flags` | Значения | Связь с исследованиями |
| --- | --- | --- | --- |
| `?pid=P001` | `participant_code` | Строка | Идентификатор участника пилота без сбора ПДн |
| `?mode=ru_structured` | `recipe_mode` | `ru_structured` \| `baseline_llm` | H1 (адаптация рецептов для российской кухни) |
| `?h2=1` / `?h2=0` | `show_coverage_indicator` | `true` \| `false` | H2 (показ индикатора покрытия; для ранжирования нужен отдельный флаг) |
| `?capture=multi` / `single` | `capture_mode` | `multi_shelf` \| `single_frame` | H3 (режим съёмки полок) |
| `?limit=5` / `?limit=3` | `recipes_shown_count` | `5` \| `3` | Смежная продуктовая гипотеза числа карточек |

### Логируемые события телеметрии (`app/src/lib/telemetry.ts`)
1. `app_opened`
2. `camera_opened`
3. `photo_captured`
4. `recognition_started`
5. `recognition_completed`
6. `ingredient_list_edited`
7. `recipes_requested`
8. `recipes_shown`
9. `recipe_opened`
10. `cook_started_clicked`
11. `session_rated`
12. `error_occurred`
13. `paywall_shown` / `paywall_subscribe_clicked` (fake-door замер спроса на подписку)
