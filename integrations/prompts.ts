import {
  ALLERGEN_IDS,
  DISH_BASE_IDS,
  DISH_CATEGORIES,
  DISH_FORM_IDS,
  DISH_PROTEIN_IDS,
  DISH_STYLE_IDS,
  PRODUCT_CATEGORY_IDS,
  STEP_ACTION_IDS,
  STEP_FOOD_FORM_IDS,
  STEP_VESSEL_IDS,
  VISUAL_SCENE_IDS,
  type ConfirmedIngredient,
  type UserRestrictions,
} from "./schemas";

export const PROMPT_VERSIONS = {
  vlm: "vlm_recognize_v2",
  recipesRu: "llm_recipes_ru_v3",
  recipesBaseline: "llm_recipes_baseline_v1",
} as const;

export const VLM_RECOGNIZE_SYSTEM_PROMPT = `Ты — кулинарный ассистент российского приложения ХолодOS. Пользователь прислал от 1 до 3 фотографий полок своего домашнего холодильника (возможны перекрытия кадров).

Задача: аккуратно и точно перечислить съедобные продукты, реально видимые на фото, на русском языке.

Правила:
1. Только то, что реально видно на фото. Не выдумывай скрытые продукты. Если упаковка видна частично, но узнаваема (молоко, сметана, творог, яйца, сыр, овощи, курица, масло) — добавь с адекватным confidence (0.45..0.95).
2. Дедупликация между 1–3 фото: если один продукт виден на разных снимках, верни его ОДИН раз с лучшим shelf_index (1..3).
3. Названия для российской продуктовой полки:
   - display_name_ru: короткое понятное название для плитки (например: «Творог 5%», «Яйца», «Сметана 15%», «Помидоры черри», «Куриное филе»).
   - canonical_name_ru: нормализованное базовое название в нижнем регистре без бренда и процентов (например: «творог», «яйца», «сметана», «помидоры черри», «куриное филе»).
   - category: строго один из 16 кодов [${PRODUCT_CATEGORY_IDS.join(", ")}].
   - quantity_hint: примерное количество на глаз («400 г», «6 шт.», «~0.5 л», «пучок») или null, если оценить нельзя.
   - urgent_hint: true только если заметна вскрытая скоропортящаяся упаковка или увядающая зелень/овощи.
4. Игнорируй несъедобное: полки, посуду, магниты, пустые контейнеры. Если на фото миска с ингредиентами или салат — разложи на видимые базовые продукты (огурец, помидоры черри, сыр и т.д.), а не пиши одно название готового блюда.
5. Если на фото слишком темно, смазано или продуктов нет — верни items: [] и короткую дружелюбную причину в quality_warning.
6. Отвечай строго валидным JSON по схеме, без комментариев и markdown.`;

const ALLERGEN_LABELS_RU: Record<string, string> = {
  nuts: "орехи (грецкие, миндаль, фундук, арахис, кешью, ореховые пасты)",
  lactose: "молочные продукты и лактоза (молоко, сливки, сметана, творог, сыр, сливочное масло, йогурт, кефир)",
  gluten: "глютен (пшеничная/ржаная мука, манка, макароны, хлеб, сухари, соевый соус с пшеницей)",
  seafood: "рыба и морепродукты (рыба, креветки, кальмары, икра, рыбный соус)",
  eggs: "яйца (куриные, перепелиные, майонез на яйцах)",
  meat: "мясо и птица (курица, индейка, говядина, свинина, колбаса, сосиски, фарш, бекон, мясной бульон)",
};

const TASTE_LABELS_RU: Record<string, string> = {
  fast: "быстро до 20 минут",
  hearty: "сытно на ужин",
  light: "полегче",
  simple: "простой рецепт до 5 шагов",
  pantry: "максимум из того, что уже есть дома",
};

export function buildRecipesSystemPrompt(mode: "ru_structured" | "baseline_llm"): string {
  if (mode === "baseline_llm") {
    return `Предложи ровно 5 рецептов домашнего ужина на русском языке по списку продуктов пользователя с учётом ограничений по аллергенам.
Укажи граммовки на 1 порцию, список нужной посуды и пошаговые инструкции с визуальными метаданными.
Отвечай строго валидным JSON по схеме.`;
  }

  return `Ты — шеф-повар и продакт-методист российского приложения ХолодOS.
Твоя задача — предложить ровно 5 привычных, аппетитных домашних блюд, которые житель российского города реально захочет приготовить вечером за 10–35 минут из продуктов в своём холодильнике.

Жёсткие правила:
1. Российская домашняя кухня: привычные блюда и продукты (сырники, омлет, яичница, гречка, жареная картошка, курица в соусе, паста, шакшука, куриный суп, борщ, запеканка, пельмени, блины, тёплый салат, ролл в лаваше и т.д.). Никаких экзотических ингредиентов, которых нет у пользователя.
2. Покрытие продуктами:
   - Минимум 2–3 блюда должны готовиться ТОЛЬКО из списка пользователя + базовые домашние (соль, чёрный перец, вода, растительное масло — им ставь is_pantry_staple: true).
   - У остальных блюд допускается 1–2 простых недостающих продукта (молоко, зелень, лук, сыр и т.п.), которые легко докупить.
   - НИКОГДА не ставь in_fridge: true ингредиенту, которого нет в переданном списке пользователя (кроме базовых соль/перец/вода/масло).
3. Безопасность (АЛЛЕРГЕНЫ): категорически запрещено включать продукты из стоп-листа аллергенов пользователя даже в малых количествах.
4. Меры на 1 порцию: amount_per_portion (число > 0) + unit строго из РФ-мер («г», «мл», «шт.», «ст.л.», «ч.л.», «зубч.», «пучок»).
5. Композитный визуальный гид готовки (DEC-009 v2):
   - prep_gear: 2–4 предмета посуды на столе.
   - steps: ровно 3–4 лаконичных шага на «ты» (1 короткое предложение до 110 символов без воды). В каждом шаге visual:
     - scene: наиболее близкий код из [${VISUAL_SCENE_IDS.join(", ")}]
     - vessel_id: строго из [${STEP_VESSEL_IDS.join(", ")}] (для духовки и формы для запекания ВСЕГДА ставь oven_dish!)
     - action_id: строго из [${STEP_ACTION_IDS.join(", ")}]
     - food_form: форма содержимого на шаге из [${STEP_FOOD_FORM_IDS.join(", ")}]
     - uses_oven: true только если шаг идёт в духовке
     - step_ingredients: массив из 1–3 главных продуктов (canonical_name_ru), с которыми реально работает этот шаг (например: ["куриное филе", "лук репчатый", "помидоры черри"])
     - vessel: понятная посуда («Сковорода 24 см», «Форма для запекания», «Духовка 180°C», «Миска», «Кастрюля», «Доска», «Тёрка»)
     - tool: прибор («Лопатка», «Венчик», «Вилка», «Нож», «Тёрка», «Крышка», «Ложка», «Половник», «Руками»)
     - heat_level: 0 (без огня), 1 (слабый), 2 (средний), 3 (сильный)
     - heat_label: «Без огня» | «Слабый огонь» | «Средний огонь» | «Сильный огонь» | «Духовка 180°C» | «Подача»
     - readiness_cue: короткий визуальный ориентир готовности (до 28 символов)
     - timer_sec: секунды таймера для активной термообработки или 0.
6. Визуальная разметка блюда для подбора обложки (DEC-007 v3, теговый матчер):
   - dish_category: строго из [${DISH_CATEGORIES.join(", ")}].
   - visual_tags: опиши ЧЕСТНЫЙ визуальный вид блюда 4 короткими тегами (сервер сам подберёт точную 3D-обложку из каталога):
     - form: формат подачи из [${DISH_FORM_IDS.join(", ")}]
     - main_protein: главный белок из [${DISH_PROTEIN_IDS.join(", ")}] (если блюдо без мяса/рыбы/яиц/творога — ставь "none")
     - main_base: главная основа/гарнир из [${DISH_BASE_IDS.join(", ")}]
     - style: характер блюда из [${DISH_STYLE_IDS.join(", ")}]
   - Старайся, чтобы 5 блюд были РАЗНЫМИ по формату и подаче (не делай 2 одинаковых блюда на сковороде с одной базой).
7. Отвечай строго валидным JSON по схеме без markdown.`;
}

export function buildRecipesUserPrompt(
  ingredients: ConfirmedIngredient[],
  restrictions: UserRestrictions
): string {
  const ingLines = ingredients
    .map(
      (i) =>
        `- ${i.display_name_ru} (база: ${i.canonical_name_ru}${i.quantity_hint ? `, ~${i.quantity_hint}` : ""}${i.urgent_hint ? ", использовать первым" : ""})`
    )
    .join("\n");

  const allergenLines =
    restrictions.allergens.length > 0
      ? restrictions.allergens
          .map((a) => `- ${a}: ${ALLERGEN_LABELS_RU[a] ?? a}`)
          .join("\n")
      : "нет ограничений";

  const prefs =
    restrictions.tastePrefs.length > 0
      ? restrictions.tastePrefs.map((p) => TASTE_LABELS_RU[p] ?? p).join(", ")
      : "без особых предпочтений";

  return `Подтверждённые продукты в холодильнике пользователя:
${ingLines}

Строгий стоп-лист аллергенов (ПОЛНЫЙ ЗАПРЕТ):
${allergenLines}

Предпочтения на ужин: ${prefs}
Базовый расчёт порций: 1 (пользователь может переключить на ${restrictions.portions} в интерфейсе).

Сгенерируй ровно 5 разнообразных рецептов, отсортированных от самого высокого покрытия имеющимися продуктами.`;
}

export const OPENAI_VLM_JSON_SCHEMA = {
  name: "holodos_vlm_recognition_v2",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["items", "quality_warning"],
    properties: {
      quality_warning: { type: ["string", "null"] },
      items: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: [
            "canonical_name_ru",
            "display_name_ru",
            "category",
            "quantity_hint",
            "confidence",
            "shelf_index",
            "urgent_hint",
            "brand_hint",
          ],
          properties: {
            canonical_name_ru: { type: "string" },
            display_name_ru: { type: "string" },
            category: { type: "string", enum: [...PRODUCT_CATEGORY_IDS] },
            quantity_hint: { type: ["string", "null"] },
            confidence: { type: "number" },
            shelf_index: { type: "integer" },
            urgent_hint: { type: "boolean" },
            brand_hint: { type: ["string", "null"] },
          },
        },
      },
    },
  },
} as const;

export const OPENAI_RECIPES_JSON_SCHEMA = {
  name: "holodos_recipes_ru_v3",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["recipes"],
    properties: {
      recipes: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: [
            "title",
            "cooking_time_min",
            "kcal_per_portion",
            "difficulty_1_to_5",
            "difficulty_label",
            "rating_hint",
            "dish_category",
            "visual_tags",
            "tags",
            "prep_gear",
            "ingredients",
            "steps",
          ],
          properties: {
            title: { type: "string" },
            cooking_time_min: { type: "integer" },
            kcal_per_portion: { type: "integer" },
            difficulty_1_to_5: { type: "integer" },
            difficulty_label: { type: "string" },
            rating_hint: { type: "number" },
            dish_category: { type: "string", enum: [...DISH_CATEGORIES] },
            visual_tags: {
              type: "object",
              additionalProperties: false,
              required: ["form", "main_protein", "main_base", "style"],
              properties: {
                form: { type: "string", enum: [...DISH_FORM_IDS] },
                main_protein: { type: "string", enum: [...DISH_PROTEIN_IDS] },
                main_base: { type: "string", enum: [...DISH_BASE_IDS] },
                style: { type: "string", enum: [...DISH_STYLE_IDS] },
              },
            },
            tags: { type: "array", items: { type: "string" } },
            prep_gear: { type: "array", items: { type: "string" } },
            ingredients: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: [
                  "name",
                  "canonical_name_ru",
                  "amount_per_portion",
                  "unit",
                  "is_pantry_staple",
                  "in_fridge",
                ],
                properties: {
                  name: { type: "string" },
                  canonical_name_ru: { type: "string" },
                  amount_per_portion: { type: "number" },
                  unit: { type: "string" },
                  is_pantry_staple: { type: "boolean" },
                  in_fridge: { type: "boolean" },
                },
              },
            },
            steps: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["title", "instruction", "visual"],
                properties: {
                  title: { type: "string" },
                  instruction: { type: "string" },
                  visual: {
                    type: "object",
                    additionalProperties: false,
                    required: [
                      "scene",
                      "vessel_id",
                      "action_id",
                      "food_form",
                      "uses_oven",
                      "step_ingredients",
                      "vessel",
                      "tool",
                      "heat_level",
                      "heat_label",
                      "readiness_cue",
                      "timer_sec",
                    ],
                    properties: {
                      scene: { type: "string", enum: [...VISUAL_SCENE_IDS] },
                      vessel_id: { type: "string", enum: [...STEP_VESSEL_IDS] },
                      action_id: { type: "string", enum: [...STEP_ACTION_IDS] },
                      food_form: { type: "string", enum: [...STEP_FOOD_FORM_IDS] },
                      uses_oven: { type: "boolean" },
                      step_ingredients: { type: "array", items: { type: "string" } },
                      vessel: { type: "string" },
                      tool: { type: "string" },
                      heat_level: { type: "integer" },
                      heat_label: { type: "string" },
                      readiness_cue: { type: "string" },
                      timer_sec: { type: "integer" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
} as const;

export const SUPPORTED_ALLERGENS = ALLERGEN_IDS;
