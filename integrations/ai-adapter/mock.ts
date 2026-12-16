import { resolveProductVisual } from "../product-catalog";
import { PROMPT_VERSIONS } from "../prompts";
import type {
  CompressedImage,
  ConfirmedIngredient,
  RecognitionResult,
  RecipeGenerationResult,
  UserRestrictions,
} from "../schemas";
import { validateAndNormalizeRecipes, type RawLLMRecipe } from "../validator";
import type {
  AIProviderAdapter,
  GenerateRecipesOptions,
  RecognizeOptions,
} from "./types";

const MOCK_RECOGNIZED_ITEMS = [
  {
    id: "prod-eggs",
    canonical_name_ru: "яйца",
    display_name_ru: "Яйца",
    category: "яйца и молочное",
    quantity_hint: "6 шт.",
    confidence: 0.96,
    shelf_index: 1,
    urgent_hint: false,
    brand_hint: null,
  },
  {
    id: "prod-tvorog",
    canonical_name_ru: "творог",
    display_name_ru: "Творог 5%",
    category: "яйца и молочное",
    quantity_hint: "360 г",
    confidence: 0.94,
    shelf_index: 2,
    urgent_hint: true,
    brand_hint: null,
  },
  {
    id: "prod-smetana",
    canonical_name_ru: "сметана",
    display_name_ru: "Сметана 15%",
    category: "яйца и молочное",
    quantity_hint: "180 г",
    confidence: 0.92,
    shelf_index: 2,
    urgent_hint: false,
    brand_hint: null,
  },
  {
    id: "prod-cherry",
    canonical_name_ru: "помидоры черри",
    display_name_ru: "Помидоры черри",
    category: "овощи и зелень",
    quantity_hint: "200 г",
    confidence: 0.95,
    shelf_index: 3,
    urgent_hint: false,
    brand_hint: null,
  },
  {
    id: "prod-cheese",
    canonical_name_ru: "сыр",
    display_name_ru: "Сыр российский",
    category: "яйца и молочное",
    quantity_hint: "150 г",
    confidence: 0.91,
    shelf_index: 3,
    urgent_hint: false,
    brand_hint: null,
  },
  {
    id: "prod-dill",
    canonical_name_ru: "укроп",
    display_name_ru: "Укроп свежий",
    category: "овощи и зелень",
    quantity_hint: "1 пучок",
    confidence: 0.89,
    shelf_index: 3,
    urgent_hint: true,
    brand_hint: null,
  },
  {
    id: "prod-chicken",
    canonical_name_ru: "куриное филе",
    display_name_ru: "Куриное филе",
    category: "мясо и птица",
    quantity_hint: "400 г",
    confidence: 0.93,
    shelf_index: 1,
    urgent_hint: false,
    brand_hint: null,
  },
  {
    id: "prod-buckwheat",
    canonical_name_ru: "гречка",
    display_name_ru: "Гречка",
    category: "крупы",
    quantity_hint: "300 г",
    confidence: 0.88,
    shelf_index: 2,
    urgent_hint: false,
    brand_hint: null,
  },
];

const MOCK_RAW_RECIPES: RawLLMRecipe[] = [
  {
    title: "Сырники на сковороде с тёплой сметаной",
    cooking_time_min: 18,
    kcal_per_portion: 390,
    difficulty_1_to_5: 2,
    difficulty_label: "Просто",
    rating_hint: 4.9,
    dish_category: "breakfast",
    image_key: "syrniki",
    tags: ["быстро", "домашнее", "завтрак"],
    prep_gear: ["Миска", "Вилка", "Доска", "Сковорода 24 см", "Лопатка"],
    ingredients: [
      { name: "Творог 5%", canonical_name_ru: "творог", amount_per_portion: 200, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Яйцо куриное", canonical_name_ru: "яйца", amount_per_portion: 1, unit: "шт.", is_pantry_staple: false, in_fridge: true },
      { name: "Сметана 15%", canonical_name_ru: "сметана", amount_per_portion: 40, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Мука пшеничная", canonical_name_ru: "мука", amount_per_portion: 2, unit: "ст.л.", is_pantry_staple: false, in_fridge: false },
      { name: "Растительное масло", canonical_name_ru: "растительное масло", amount_per_portion: 1, unit: "ст.л.", is_pantry_staple: true, in_fridge: true },
    ],
    steps: [
      {
        title: "Разомни творог с яйцом",
        instruction: "Переложи творог в миску, разомни вилкой без комочков и вмешай яйцо со щепоткой соли.",
        visual: { scene: "mash_bowl", vessel: "Миска", tool: "Вилка", heat_level: 0, heat_label: "Без огня", readiness_cue: "Однородная масса", timer_sec: 0 },
      },
      {
        title: "Сформируй шайбочки",
        instruction: "Вмешай муку и скатай влажными руками аккуратные сырники толщиной около 1,5 см.",
        visual: { scene: "shape_hands", vessel: "Доска", tool: "Руками", heat_level: 0, heat_label: "Без огня", readiness_cue: "Ровные края", timer_sec: 0 },
      },
      {
        title: "Обжарь до румяной корочки",
        instruction: "Выложи на разогретую сковороду с маслом и обжарь по 3 минуты с каждой стороны.",
        visual: { scene: "fry_flip", vessel: "Сковорода 24 см", tool: "Широкая лопатка", heat_level: 2, heat_label: "Средний огонь", readiness_cue: "Золотистая корочка", timer_sec: 180 },
      },
      {
        title: "Подай со сметаной",
        instruction: "Переложи горячие сырники на тёплую тарелку и добавь ложку сметаны.",
        visual: { scene: "serve_plate", vessel: "Тарелка", tool: "Ложка", heat_level: 0, heat_label: "Подача", readiness_cue: "Горячие и пышные", timer_sec: 0 },
      },
    ],
  },
  {
    title: "Пышный омлет с черри, сыром и укропом",
    cooking_time_min: 12,
    kcal_per_portion: 340,
    difficulty_1_to_5: 1,
    difficulty_label: "Очень просто",
    rating_hint: 4.9,
    dish_category: "breakfast",
    image_key: "omelette",
    tags: ["быстро", "полегче", "сытно"],
    prep_gear: ["Миска", "Венчик", "Доска и нож", "Сковорода с крышкой"],
    ingredients: [
      { name: "Яйца куриные", canonical_name_ru: "яйца", amount_per_portion: 3, unit: "шт.", is_pantry_staple: false, in_fridge: true },
      { name: "Помидоры черри", canonical_name_ru: "помидоры черри", amount_per_portion: 80, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Сыр российский", canonical_name_ru: "сыр", amount_per_portion: 40, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Укроп свежий", canonical_name_ru: "укроп", amount_per_portion: 10, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Растительное масло", canonical_name_ru: "растительное масло", amount_per_portion: 1, unit: "ч.л.", is_pantry_staple: true, in_fridge: true },
    ],
    steps: [
      {
        title: "Нарежь черри и зелень",
        instruction: "Разрежь помидоры черри пополам, мелко поруби укроп и натри сыр.",
        visual: { scene: "chop_board", vessel: "Доска", tool: "Нож", heat_level: 0, heat_label: "Без огня", readiness_cue: "Половинки черри", timer_sec: 0 },
      },
      {
        title: "Взбей яйца со щепоткой соли",
        instruction: "Взбей яйца венчиком или вилкой до лёгкой пены — так омлет поднимется лучше.",
        visual: { scene: "whisk_bowl", vessel: "Миска", tool: "Венчик", heat_level: 0, heat_label: "Без огня", readiness_cue: "Лёгкая пена", timer_sec: 0 },
      },
      {
        title: "Обжарь черри и залей омлет",
        instruction: "Быстро прогрей черри на сковороде, влей яйца и посыпь сыром с укропом.",
        visual: { scene: "fry_pour", vessel: "Сковорода 24 см", tool: "Лопатка", heat_level: 2, heat_label: "Средний огонь", readiness_cue: "Края схватились", timer_sec: 120 },
      },
      {
        title: "Доведи под крышкой",
        instruction: "Накрой крышкой на слабом огне на 4 минуты, пока верх не станет нежным и упругим.",
        visual: { scene: "lid_simmer", vessel: "Сковорода с крышкой", tool: "Крышка", heat_level: 1, heat_label: "Слабый огонь", readiness_cue: "Сыр расплавился", timer_sec: 240 },
      },
    ],
  },
  {
    title: "Гречка по-купечески с курицей и зеленью",
    cooking_time_min: 25,
    kcal_per_portion: 470,
    difficulty_1_to_5: 2,
    difficulty_label: "Просто",
    rating_hint: 4.8,
    dish_category: "hot",
    image_key: "buckwheat",
    tags: ["сытно", "ужин", "домашнее"],
    prep_gear: ["Доска и нож", "Глубокая сковорода", "Лопатка"],
    ingredients: [
      { name: "Гречка", canonical_name_ru: "гречка", amount_per_portion: 80, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Куриное филе", canonical_name_ru: "куриное филе", amount_per_portion: 160, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Укроп свежий", canonical_name_ru: "укроп", amount_per_portion: 10, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Вода", canonical_name_ru: "вода", amount_per_portion: 180, unit: "мл", is_pantry_staple: true, in_fridge: true },
      { name: "Растительное масло", canonical_name_ru: "растительное масло", amount_per_portion: 1, unit: "ст.л.", is_pantry_staple: true, in_fridge: true },
    ],
    steps: [
      {
        title: "Нарежь филе кубиками",
        instruction: "Нарежь куриное филе небольшими кусочками по 2 см и промой гречку.",
        visual: { scene: "chop_board", vessel: "Доска", tool: "Нож", heat_level: 0, heat_label: "Без огня", readiness_cue: "Кусочки по 2 см", timer_sec: 0 },
      },
      {
        title: "Обжарь курицу до румянца",
        instruction: "Обжарь филе на сковороде с маслом 5 минут, помешивая, посоли и поперчи.",
        visual: { scene: "fry_flip", vessel: "Глубокая сковорода", tool: "Лопатка", heat_level: 3, heat_label: "Сильный огонь", readiness_cue: "Лёгкий румянец", timer_sec: 300 },
      },
      {
        title: "Томи гречку под крышкой",
        instruction: "Всыпь гречку, влей горячую воду в пропорции 1:2 и туши под крышкой 15 минут.",
        visual: { scene: "lid_simmer", vessel: "Сковорода с крышкой", tool: "Крышка", heat_level: 1, heat_label: "Слабый огонь", readiness_cue: "Вода впиталась", timer_sec: 900 },
      },
      {
        title: "Посыпь свежим укропом",
        instruction: "Выложи в миску, посыпь рубленым укропом и подавай сразу горячей.",
        visual: { scene: "serve_bowl", vessel: "Глубокая тарелка", tool: "Ложка", heat_level: 0, heat_label: "Подача", readiness_cue: "Рассыпчатая крупа", timer_sec: 0 },
      },
    ],
  },
  {
    title: "Шакшука с черри и тягучим сыром",
    cooking_time_min: 16,
    kcal_per_portion: 360,
    difficulty_1_to_5: 2,
    difficulty_label: "Просто",
    rating_hint: 4.8,
    dish_category: "breakfast",
    image_key: "shakshuka",
    tags: ["быстро", "сытно"],
    prep_gear: ["Доска и нож", "Сковорода с крышкой", "Лопатка"],
    ingredients: [
      { name: "Яйца куриные", canonical_name_ru: "яйца", amount_per_portion: 2, unit: "шт.", is_pantry_staple: false, in_fridge: true },
      { name: "Помидоры черри", canonical_name_ru: "помидоры черри", amount_per_portion: 150, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Сыр российский", canonical_name_ru: "сыр", amount_per_portion: 35, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Укроп свежий", canonical_name_ru: "укроп", amount_per_portion: 8, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Чеснок", canonical_name_ru: "чеснок", amount_per_portion: 1, unit: "зубч.", is_pantry_staple: false, in_fridge: false },
    ],
    steps: [
      {
        title: "Подготовь томаты",
        instruction: "Разрежь черри на половинки и мелко нарежь чеснок.",
        visual: { scene: "chop_board", vessel: "Доска", tool: "Нож", heat_level: 0, heat_label: "Без огня", readiness_cue: "Половинки черри", timer_sec: 0 },
      },
      {
        title: "Припусти томаты на сковороде",
        instruction: "Потуши черри с маслом 4 минуты, слегка разминая лопаткой до соуса.",
        visual: { scene: "fry_pour", vessel: "Сковорода 24 см", tool: "Лопатка", heat_level: 2, heat_label: "Средний огонь", readiness_cue: "Ароматный соус", timer_sec: 240 },
      },
      {
        title: "Вбей яйца и накрой крышкой",
        instruction: "Сделай углубления, вбей яйца, посыпь сыром и держи под крышкой 5 минут.",
        visual: { scene: "lid_simmer", vessel: "Сковорода с крышкой", tool: "Крышка", heat_level: 1, heat_label: "Слабый огонь", readiness_cue: "Жидкий желток", timer_sec: 300 },
      },
    ],
  },
  {
    title: "Тёплый салат с курицей, черри и укропом",
    cooking_time_min: 15,
    kcal_per_portion: 310,
    difficulty_1_to_5: 1,
    difficulty_label: "Очень просто",
    rating_hint: 4.7,
    dish_category: "salad",
    image_key: "fresh_salad",
    tags: ["быстро", "полегче"],
    prep_gear: ["Доска и нож", "Сковорода", "Салатник"],
    ingredients: [
      { name: "Куриное филе", canonical_name_ru: "куриное филе", amount_per_portion: 150, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Помидоры черри", canonical_name_ru: "помидоры черри", amount_per_portion: 100, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Укроп свежий", canonical_name_ru: "укроп", amount_per_portion: 15, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Сметана 15%", canonical_name_ru: "сметана", amount_per_portion: 30, unit: "г", is_pantry_staple: false, in_fridge: true },
      { name: "Огурец свежий", canonical_name_ru: "огурец", amount_per_portion: 80, unit: "г", is_pantry_staple: false, in_fridge: false },
    ],
    steps: [
      {
        title: "Нарежь филе и овощи",
        instruction: "Нарежь филе полосками, черри половинками, а огурец дольками.",
        visual: { scene: "chop_board", vessel: "Доска", tool: "Нож", heat_level: 0, heat_label: "Без огня", readiness_cue: "Ровные ломтики", timer_sec: 0 },
      },
      {
        title: "Быстро обжарь курицу",
        instruction: "Обжарь полоски филе на среднем огне по 3 минуты с каждой стороны до готовности.",
        visual: { scene: "fry_flip", vessel: "Сковорода 24 см", tool: "Лопатка", heat_level: 2, heat_label: "Средний огонь", readiness_cue: "Белая внутри", timer_sec: 180 },
      },
      {
        title: "Собери салат и заправь",
        instruction: "Соедини тёплую курицу с овощами, зеленью и заправь сметаной со щепоткой соли.",
        visual: { scene: "serve_bowl", vessel: "Салатник", tool: "Ложка", heat_level: 0, heat_label: "Подача", readiness_cue: "Тёплый и сочный", timer_sec: 0 },
      },
    ],
  },
];

export class MockAIAdapter implements AIProviderAdapter {
  readonly id = "mock" as const;

  isConfigured(): boolean {
    return true;
  }

  async recognizeProducts(
    images: CompressedImage[],
    _options?: RecognizeOptions
  ): Promise<RecognitionResult> {
    const t0 = Date.now();
    await new Promise((r) => setTimeout(r, 350));
    const maxShelf = Math.max(1, images.length);
    return {
      items: MOCK_RECOGNIZED_ITEMS.map((item) => {
        const vis = resolveProductVisual(item.canonical_name_ru, item.category);
        return {
          ...item,
          category: vis.category,
          visual_key: vis.key,
          visual_url: vis.imageUrl,
          shelf_index: Math.min(item.shelf_index, maxShelf),
        };
      }),
      quality_warning: null,
      meta: {
        provider: "mock",
        model: "mock-vlm",
        prompt_version: PROMPT_VERSIONS.vlm,
        latency_ms: Date.now() - t0,
        input_tokens: 0,
        cached_input_tokens: 0,
        output_tokens: 0,
        estimated_cost_usd: 0,
        estimated_cost_rub: 0,
        fallback_used: false,
        cache_hit: false,
      },
    };
  }

  async generateRecipes(
    ingredients: ConfirmedIngredient[],
    restrictions: UserRestrictions,
    options: GenerateRecipesOptions
  ): Promise<RecipeGenerationResult> {
    const t0 = Date.now();
    await new Promise((r) => setTimeout(r, 350));
    const validated = validateAndNormalizeRecipes(
      MOCK_RAW_RECIPES,
      ingredients,
      restrictions.allergens
    );
    return {
      recipes: validated.recipes,
      source: "mock",
      meta: {
        provider: "mock",
        model: "mock-llm",
        prompt_version:
          options.mode === "baseline_llm"
            ? PROMPT_VERSIONS.recipesBaseline
            : PROMPT_VERSIONS.recipesRu,
        latency_ms: Date.now() - t0,
        input_tokens: 0,
        cached_input_tokens: 0,
        output_tokens: 0,
        estimated_cost_usd: 0,
        estimated_cost_rub: 0,
        fallback_used: false,
        cache_hit: false,
      },
      validation_notes: validated.notes,
    };
  }
}
