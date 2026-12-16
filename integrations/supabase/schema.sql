-- ХолодOS · Схема базы данных и аналитики ВКРС (Supabase PostgreSQL)
-- Соответствует docs/ARCHITECTURE.md, docs/HYPOTHESES.md, DEC-012, DEC-013, DEC-014
-- Как применить: вставь этот файл целиком в Supabase → SQL Editor → Run.

create extension if not exists "pgcrypto";

-- 1. Пользователи (анонимный профиль пилота + ?pid= для кроссоверного эксперимента)
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  device_id text unique not null,
  participant_code text, -- например P001..P040 из URL ?pid=
  subscription_status text not null default 'free'
    check (subscription_status in ('free', 'pilot_premium', 'premium')),
  free_scans_used integer not null default 0,
  allergens text[] not null default '{}',
  preferences jsonb not null default '{}'::jsonb,
  default_servings integer not null default 1 check (default_servings between 1 and 6),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_users_participant_code on public.users (participant_code);

-- 2. Сессии сканирования холодильника (VLM + HITL)
create table if not exists public.scan_sessions (
  id text primary key,
  user_id text not null,
  participant_code text,
  experiment_flags jsonb not null default '{}'::jsonb,
  capture_mode text not null default 'multi_shelf'
    check (capture_mode in ('single_frame', 'multi_shelf')),
  photos_count integer not null default 1,
  vlm_provider text,
  vlm_model text,
  vlm_prompt_version text,
  vlm_latency_ms integer,
  vlm_input_tokens integer,
  vlm_output_tokens integer,
  vlm_cost_rub numeric(10, 4),
  recognized_raw jsonb,
  confirmed_list jsonb,
  edit_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_scan_sessions_user on public.scan_sessions (user_id, created_at desc);
create index if not exists idx_scan_sessions_pid on public.scan_sessions (participant_code);

-- 3. Кэш сгенерированных РФ-рецептов (без 1-часового ограничения Spoonacular, DEC-012)
create table if not exists public.recipe_cache (
  cache_key text primary key,
  prompt_version text not null,
  recipe_mode text not null,
  model text not null,
  recipes_payload jsonb not null,
  hits integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Выдачи рекомендаций и оценки (метрики H1, H2, Максим H1)
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  user_id text not null,
  participant_code text,
  source text not null check (source in ('ru_structured', 'baseline_llm', 'cache', 'mock')),
  llm_provider text,
  llm_model text,
  llm_prompt_version text,
  llm_latency_ms integer,
  llm_input_tokens integer,
  llm_output_tokens integer,
  llm_cost_rub numeric(10, 4),
  shown_count integer not null default 5 check (shown_count in (3, 5)),
  show_coverage_indicator boolean not null default true,
  recipes_payload jsonb not null,
  selected_recipe_id text,
  selected_rank integer,
  cook_clicked_at timestamptz,
  rating_1_5 integer check (rating_1_5 between 1 and 5),
  wait_rating_1_5 integer check (wait_rating_1_5 between 1 and 5),
  low_rating_reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_recommendations_session on public.recommendations (session_id);
create index if not exists idx_recommendations_pid on public.recommendations (participant_code);

-- 5. Избранные рецепты и список покупок (Экран 7. Профиль, DEC-010)
create table if not exists public.user_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  recipe_id text not null,
  recipe_snapshot jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, recipe_id)
);

create table if not exists public.shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  item_key text not null,
  display_name text not null,
  amount_hint text,
  checked boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, item_key)
);

-- 6. Сквозной поток событий телеметрии (10+ обязательных событий, docs/HYPOTHESES.md)
create table if not exists public.events (
  event_id text primary key,
  event_name text not null,
  session_id text not null,
  user_id text not null,
  participant_code text,
  app_version text not null default '1.0.0-mvp',
  experiment_flags jsonb not null default '{}'::jsonb,
  props jsonb not null default '{}'::jsonb,
  ts_client timestamptz not null,
  ts_server timestamptz not null default now()
);

create index if not exists idx_events_name_ts on public.events (event_name, ts_server desc);
create index if not exists idx_events_session on public.events (session_id, ts_server asc);
create index if not exists idx_events_pid on public.events (participant_code, ts_server desc);

-- =============================================================================
-- АНАЛИТИЧЕСКИЕ SQL-ВЬЮХИ ДЛЯ ВКРС (МФТИ) — можно выгружать в CSV в 1 клик!
-- =============================================================================

-- Вьюха 1: Latency (p50 / p90) и AI COGS (₽/сессия) по провайдерам и моделям
create or replace view public.v_vkrs_latency_cogs as
select
  coalesce(s.vlm_provider, 'unknown') as vlm_provider,
  coalesce(s.vlm_model, 'unknown') as vlm_model,
  coalesce(r.llm_model, 'unknown') as llm_model,
  count(distinct s.id) as sessions_count,
  round(percentile_cont(0.5) within group (order by coalesce(s.vlm_latency_ms, 0) + coalesce(r.llm_latency_ms, 0))::numeric / 1000.0, 2) as total_wait_p50_sec,
  round(percentile_cont(0.9) within group (order by coalesce(s.vlm_latency_ms, 0) + coalesce(r.llm_latency_ms, 0))::numeric / 1000.0, 2) as total_wait_p90_sec,
  round(avg(coalesce(s.vlm_cost_rub, 0))::numeric, 4) as avg_vlm_cost_rub,
  round(avg(coalesce(r.llm_cost_rub, 0))::numeric, 4) as avg_llm_cost_rub,
  round(avg(coalesce(s.vlm_cost_rub, 0) + coalesce(r.llm_cost_rub, 0))::numeric, 4) as avg_total_cogs_rub
from public.scan_sessions s
left join public.recommendations r on r.session_id = s.id
group by 1, 2, 3;

-- Вьюха 2: Гипотеза H1 (качество выдачи РФ-рецептов vs baseline_llm; демо starter-* исключены)
create or replace view public.v_vkrs_h1_recipe_quality as
with session_base as (
  select distinct
    e.session_id,
    coalesce(e.experiment_flags->>'recipe_mode', 'ru_structured') as recipe_mode
  from public.events e
  where e.event_name = 'recipes_shown'
),
cooks as (
  select distinct session_id
  from public.events
  where event_name = 'cook_started_clicked'
    and coalesce((props->>'is_starter_demo')::boolean, false) = false
    and coalesce(props->>'recipe_id', '') not like 'starter-%'
),
ratings as (
  select
    session_id,
    (props->>'rating_1_5')::int as rating,
    props->>'low_rating_reason' as low_reason
  from public.events
  where event_name = 'session_rated'
    and coalesce((props->>'is_starter_demo')::boolean, false) = false
    and coalesce(props->>'recipe_id', '') not like 'starter-%'
)
select
  b.recipe_mode,
  count(distinct b.session_id) as sessions_shown,
  count(distinct c.session_id) as sessions_cook_clicked,
  round(100.0 * count(distinct c.session_id) / nullif(count(distinct b.session_id), 0), 1) as cr_cook_pct,
  round(avg(rt.rating)::numeric, 2) as avg_rating_1_5,
  round(100.0 * count(*) filter (where rt.rating >= 4) / nullif(count(rt.rating), 0), 1) as share_4_5_stars_pct,
  round(100.0 * count(*) filter (where rt.low_reason ilike '%не наша еда%') / nullif(count(rt.rating), 0), 1) as not_our_food_pct
from session_base b
left join cooks c on c.session_id = b.session_id
left join ratings rt on rt.session_id = b.session_id
group by b.recipe_mode;

-- Вьюха 3: Гипотеза H2 (показ индикатора покрытия vs без него → доля выбора Top-1; демо starter-* исключены)
create or replace view public.v_vkrs_h2_coverage_top1 as
with shown as (
  select distinct
    session_id,
    coalesce((experiment_flags->>'show_coverage_indicator')::boolean, true) as show_coverage
  from public.events
  where event_name = 'recipes_shown'
),
clicked as (
  select
    session_id,
    min((props->>'rank_position')::int) as best_rank_clicked
  from public.events
  where event_name = 'cook_started_clicked'
    and coalesce((props->>'is_starter_demo')::boolean, false) = false
    and coalesce(props->>'recipe_id', '') not like 'starter-%'
  group by session_id
)
select
  s.show_coverage,
  count(distinct s.session_id) as sessions_shown,
  count(distinct c.session_id) as sessions_with_cook,
  round(100.0 * count(distinct c.session_id) / nullif(count(distinct s.session_id), 0), 1) as overall_cr_pct,
  round(100.0 * count(*) filter (where c.best_rank_clicked = 1) / nullif(count(distinct c.session_id), 0), 1) as top1_share_among_chosen_pct
from shown s
left join clicked c on c.session_id = s.session_id
group by s.show_coverage;

-- Вьюха 4: Гипотеза H3 (по полкам vs 1 кадр) и Максим H1 (3 vs 5 карточек; демо starter-* исключены)
create or replace view public.v_vkrs_h3_and_cards as
with scanned_sessions as (
  select distinct session_id from public.events where event_name = 'recipes_shown'
)
select
  coalesce(e.experiment_flags->>'capture_mode', 'multi_shelf') as capture_mode,
  coalesce((e.experiment_flags->>'recipes_shown_count')::int, 5) as shown_count,
  count(distinct e.session_id) filter (where e.event_name = 'camera_opened') as camera_opened_sessions,
  count(distinct e.session_id) filter (where e.event_name = 'recipes_shown') as recipes_shown_sessions,
  count(distinct e.session_id) filter (
    where e.event_name = 'cook_started_clicked'
      and e.session_id in (select session_id from scanned_sessions)
      and coalesce((e.props->>'is_starter_demo')::boolean, false) = false
      and coalesce(e.props->>'recipe_id', '') not like 'starter-%'
  ) as cook_started_sessions,
  round(
    100.0 * count(distinct e.session_id) filter (where e.event_name = 'recipes_shown') /
    nullif(count(distinct e.session_id) filter (where e.event_name = 'camera_opened'), 0),
    1
  ) as camera_to_recipes_pct
from public.events e
group by 1, 2;

-- Вьюха 5: Общая гипотеза пилота (<= 180 сек до начала готовки + fake-door Paywall intent; демо starter-* исключены)
create or replace view public.v_vkrs_pilot_summary as
with scanned_sessions as (
  select distinct session_id from public.events where event_name = 'recipes_shown'
)
select
  coalesce(e.participant_code, e.user_id) as participant,
  count(distinct e.session_id) filter (where e.event_name = 'recipes_shown') as completed_scans,
  count(distinct e.session_id) filter (
    where e.event_name = 'cook_started_clicked'
      and e.session_id in (select session_id from scanned_sessions)
      and coalesce((e.props->>'is_starter_demo')::boolean, false) = false
      and coalesce(e.props->>'recipe_id', '') not like 'starter-%'
  ) as dinners_started,
  round(
    avg((e.props->>'time_from_camera_ms')::numeric) filter (
      where e.event_name = 'cook_started_clicked'
        and e.session_id in (select session_id from scanned_sessions)
        and coalesce((e.props->>'is_starter_demo')::boolean, false) = false
        and coalesce(e.props->>'recipe_id', '') not like 'starter-%'
        and (e.props->>'time_from_camera_ms') is not null
        and (e.props->>'time_from_shown_ms') is not null
    ) / 1000.0,
    1
  ) as avg_sec_to_cook,
  round(
    avg((e.props->>'rating_1_5')::numeric) filter (
      where e.event_name = 'session_rated'
        and e.session_id in (select session_id from scanned_sessions)
        and coalesce((e.props->>'is_starter_demo')::boolean, false) = false
        and coalesce(e.props->>'recipe_id', '') not like 'starter-%'
    ),
    2
  ) as avg_csi,
  count(*) filter (where e.event_name = 'paywall_shown') as paywall_views,
  count(*) filter (where e.event_name = 'paywall_subscribe_clicked') as paywall_clicks
from public.events e
group by 1;

-- Вьюха 6: Промахи визуалов блюд (топ блюд, упавших в fallback_* — бэклог догенерации)
create or replace view public.v_visual_dish_misses as
select
  lower(trim(rec->>'title')) as dish_title,
  coalesce(rec->>'dish_category', 'hot') as dish_category,
  coalesce(rec->>'image_key', 'fallback_hot') as fallback_key,
  count(*) as occurrences,
  max(r.created_at) as last_seen_at
from public.recommendations r,
  lateral jsonb_array_elements(
    case when jsonb_typeof(r.recipes_payload) = 'array' then r.recipes_payload else '[]'::jsonb end
  ) as rec
where coalesce(rec->>'image_match_type', '') = 'fallback'
   or coalesce(rec->>'image_key', '') like 'fallback_%'
group by 1, 2, 3
order by occurrences desc, last_seen_at desc;

-- Вьюха 7: Промахи визуалов продуктов (топ продуктов, упавших в cat_* — бэклог догенерации)
create or replace view public.v_visual_product_misses as
with vlm_items as (
  select
    lower(trim(coalesce(it->>'canonical_name_ru', it->>'display_name_ru', ''))) as product_name,
    coalesce(it->>'category', 'grocery') as category,
    coalesce(it->>'visual_key', '') as visual_key,
    s.created_at
  from public.scan_sessions s,
    lateral jsonb_array_elements(
      case when jsonb_typeof(s.recognized_raw) = 'array' then s.recognized_raw else '[]'::jsonb end
    ) as it
),
recipe_ings as (
  select
    lower(trim(coalesce(ing->>'canonical_name_ru', ing->>'name', ''))) as product_name,
    coalesce(ing->>'category', 'grocery') as category,
    coalesce(ing->>'visual_key', '') as visual_key,
    r.created_at
  from public.recommendations r,
    lateral jsonb_array_elements(
      case when jsonb_typeof(r.recipes_payload) = 'array' then r.recipes_payload else '[]'::jsonb end
    ) as rec,
    lateral jsonb_array_elements(
      case when jsonb_typeof(rec->'ingredients') = 'array' then rec->'ingredients' else '[]'::jsonb end
    ) as ing
),
all_misses as (
  select * from vlm_items where visual_key like 'cat_%' and product_name <> ''
  union all
  select * from recipe_ings where visual_key like 'cat_%' and product_name <> ''
)
select
  product_name,
  category,
  visual_key,
  count(*) as occurrences,
  max(created_at) as last_seen_at
from all_misses
group by 1, 2, 3
order by occurrences desc, last_seen_at desc;

-- =============================================================================
-- БЕЗОПАСНОСТЬ (RLS): сервер Next.js пишет через SUPABASE_SERVICE_ROLE_KEY,
-- а прямой публичный доступ по anon key закрыт.
-- =============================================================================
alter table public.users enable row level security;
alter table public.scan_sessions enable row level security;
alter table public.recipe_cache enable row level security;
alter table public.recommendations enable row level security;
alter table public.user_favorites enable row level security;
alter table public.shopping_list_items enable row level security;
alter table public.events enable row level security;
