/**
 * Visual Coverage Saturation Simulation (50 diverse Russian fridge baskets -> 250 live recipes via gpt-6-luna).
 * Produces:
 *  - qa/reports/visual-coverage-sim-raw.json (raw 250 recipes + cost/latency)
 *  - saturation stats for: (1) Ingredients, (2) Dish Archetypes, (3) Step Visuals (vessels/tools/actions)
 */
import fs from "fs";
import path from "path";

function loadEnv() {
  const envPath = path.resolve(".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnv();

const API_KEY = process.env.OPENAI_API_KEY?.trim();
const MODEL = process.env.OPENAI_RECIPE_MODEL?.trim() || "gpt-6-luna";
const USD_TO_RUB = Number(process.env.USD_TO_RUB_RATE || "83.3");

if (!API_KEY) {
  console.error("Missing OPENAI_API_KEY in .env");
  process.exit(1);
}

// 50 realistic, diverse Russian household fridge baskets (Moscow / SPb / millionniki)
const FRIDGE_BASKETS = [
  // 1-10: Young professionals (23-39) weekday evening
  { id: "B01", segment: "pro_weekday", allergens: [], items: ["куриное филе", "гречка", "помидоры черри", "сметана", "лук репчатый", "укроп"] },
  { id: "B02", segment: "pro_weekday", allergens: [], items: ["яйца", "молоко", "сыр российский", "помидоры", "ветчина", "зелёный лук"] },
  { id: "B03", segment: "pro_weekday", allergens: [], items: ["макароны", "фарш говяжий", "томатная паста", "лук репчатый", "чеснок", "сыр твёрдый"] },
  { id: "B04", segment: "pro_weekday", allergens: [], items: ["творог 5%", "яйца", "сметана", "банан", "ягоды замороженные", "мука пшеничная"] },
  { id: "B05", segment: "pro_weekday", allergens: [], items: ["сёмга слабосолёная", "авокадо", "творожный сыр", "хлеб цельнозерновой", "огурец", "лимон", "яйца"] },
  { id: "B06", segment: "pro_weekday", allergens: [], items: ["куриные бёдра", "картофель", "морковь", "лук репчатый", "чеснок", "майонез", "укроп"] },
  { id: "B07", segment: "pro_weekday", allergens: [], items: ["рис", "индейка филе", "брокколи", "сливки 20%", "сыр", "чеснок"] },
  { id: "B08", segment: "pro_weekday", allergens: [], items: ["шампиньоны", "картофель", "сливки 10%", "лук репчатый", "сливочное масло", "петрушка"] },
  { id: "B09", segment: "pro_weekday", allergens: [], items: ["свинина шея", "перец болгарский", "помидоры", "лук репчатый", "рис", "соевый соус"] },
  { id: "B10", segment: "pro_weekday", allergens: [], items: ["лаваш", "куриное филе", "огурец", "помидоры", "сыр моцарелла", "йогурт греческий", "листья салата"] },

  // 11-20: Students & budget / minimalist fridges
  { id: "B11", segment: "student", allergens: [], items: ["пельмени", "сметана", "сливочное масло", "укроп", "яйца"] },
  { id: "B12", segment: "student", allergens: [], items: ["сосиски", "макароны", "сыр", "кетчуп", "огурец"] },
  { id: "B13", segment: "student", allergens: [], items: ["картофель", "яйца", "лук репчатый", "солёные огурцы", "укроп"] },
  { id: "B14", segment: "student", allergens: [], items: ["овсянка", "молоко", "яблоко", "мёд", "творог", "грецкие орехи"] },
  { id: "B15", segment: "student", allergens: [], items: ["тунец консервированный", "рис", "кукуруза консервированная", "яйца", "огурец", "майонез"] },
  { id: "B16", segment: "student", allergens: [], items: ["колбаса варёная", "хлеб батон", "сыр плавленый", "яйца", "помидоры", "майонез"] },
  { id: "B17", segment: "student", allergens: [], items: ["гречка", "тушёнка говяжья", "лук репчатый", "морковь", "чеснок"] },
  { id: "B18", segment: "student", allergens: [], items: ["крабовые палочки", "яйца", "кукуруза консервированная", "огурец", "рис", "майонез"] },
  { id: "B19", segment: "student", allergens: [], items: ["фасоль консервированная красная", "помидоры", "лук репчатый", "чеснок", "яйца", "хлеб"] },
  { id: "B20", segment: "student", allergens: [], items: ["кефир", "яйца", "мука пшеничная", "яблоко", "сахар", "сметана"] },

  // 21-30: Classic Russian home cooking & soups & bakes
  { id: "B21", segment: "home_ru", allergens: [], items: ["свёкла", "капуста белокочанная", "картофель", "морковь", "лук репчатый", "говядина", "томатная паста", "сметана"] },
  { id: "B22", segment: "home_ru", allergens: [], items: ["куриная голень", "лапша", "картофель", "морковь", "лук репчатый", "укроп"] },
  { id: "B23", segment: "home_ru", allergens: [], items: ["кабачок", "яйца", "мука пшеничная", "чеснок", "укроп", "сметана", "сыр"] },
  { id: "B24", segment: "home_ru", allergens: [], items: ["фарш куриный", "рис", "морковь", "лук репчатый", "сметана", "томатная паста", "капуста белокочанная"] },
  { id: "B25", segment: "home_ru", allergens: [], items: ["печень куриная", "лук репчатый", "морковь", "сметана", "гречка", "сливочное масло"] },
  { id: "B26", segment: "home_ru", allergens: [], items: ["треска филе", "картофель", "морковь", "лук репчатый", "сливки 20%", "лимон", "укроп"] },
  { id: "B27", segment: "home_ru", allergens: [], items: ["тыква", "морковь", "картофель", "сливки 20%", "лук репчатый", "чеснок", "хлеб"] },
  { id: "B28", segment: "home_ru", allergens: [], items: ["капуста белокочанная", "сосиски", "морковь", "лук репчатый", "томатная паста", "сметана"] },
  { id: "B29", segment: "home_ru", allergens: [], items: ["баклажан", "помидоры", "перец болгарский", "кабачок", "чеснок", "сыр фета", "базилик"] },
  { id: "B30", segment: "home_ru", allergens: [], items: ["свинина вырезка", "шампиньоны", "картофель", "сыр российский", "лук репчатый", "майонез"] },

  // 31-38: Healthy / PP / Seafood / Asian-fusion home
  { id: "B31", segment: "pp_fitness", allergens: [], items: ["куриная грудка", "огурец", "помидоры черри", "листья салата", "яйца", "йогурт греческий", "горчица"] },
  { id: "B32", segment: "pp_fitness", allergens: [], items: ["креветки", "спагетти", "чеснок", "помидоры черри", "сливки 20%", "петрушка", "лимон"] },
  { id: "B33", segment: "pp_fitness", allergens: [], items: ["лосось стейк", "брокколи", "рис", "лимон", "сливочное масло", "чеснок"] },
  { id: "B34", segment: "pp_fitness", allergens: [], items: ["индейка фарш", "кабачок", "помидоры", "яйца", "овсянка", "зелёный лук"] },
  { id: "B35", segment: "pp_fitness", allergens: [], items: ["булгур", "куриное филе", "перец болгарский", "помидоры", "огурец", "петрушка", "оливковое масло"] },
  { id: "B36", segment: "pp_fitness", allergens: [], items: ["рисовая лапша", "куриное филе", "морковь", "перец болгарский", "соевый соус", "чеснок", "зелёный лук"] },
  { id: "B37", segment: "pp_fitness", allergens: [], items: ["цветная капуста", "яйца", "сыр", "сливки 10%", "куриное филе", "укроп"] },
  { id: "B38", segment: "pp_fitness", allergens: [], items: ["шпинат", "яйца", "сыр фета", "помидоры черри", "сливочное масло", "хлеб"] },

  // 39-44: Allergen & dietary restrictions
  { id: "B39", segment: "no_lactose", allergens: ["lactose"], items: ["куриное филе", "картофель", "шампиньоны", "лук репчатый", "помидоры", "укроп", "яйца"] },
  { id: "B40", segment: "no_gluten", allergens: ["gluten"], items: ["рис", "говядина", "морковь", "лук репчатый", "перец болгарский", "помидоры", "чеснок"] },
  { id: "B41", segment: "vegetarian", allergens: ["meat"], items: ["творог", "шпинат", "яйца", "сыр", "помидоры черри", "макароны", "сметана"] },
  { id: "B42", segment: "vegetarian", allergens: ["meat"], items: ["чечевица красная", "морковь", "лук репчатый", "помидоры", "чеснок", "картофель", "зелень"] },
  { id: "B43", segment: "no_eggs_lactose", allergens: ["eggs", "lactose"], items: ["гречка", "шампиньоны", "лук репчатый", "кабачок", "перец болгарский", "куриное филе"] },
  { id: "B44", segment: "vegetarian_no_dairy", allergens: ["meat", "lactose"], items: ["картофель", "шампиньоны", "лук репчатый", "горошек зелёный", "морковь", "укроп", "томатная паста"] },

  // 45-50: Sparse / Thursday-night leftovers / breakfast-heavy
  { id: "B45", segment: "sparse", allergens: [], items: ["яйца", "молоко", "хлеб батон", "сливочное масло"] },
  { id: "B46", segment: "sparse", allergens: [], items: ["бекон", "спагетти", "яйца", "сыр пармезан", "чеснок"] },
  { id: "B47", segment: "sparse", allergens: [], items: ["огурец", "помидоры", "сыр фета", "оливки", "лук красный", "оливковое масло"] },
  { id: "B48", segment: "sparse", allergens: [], items: ["селёдка филе", "картофель", "лук репчатый", "яйца", "свёкла", "укроп"] },
  { id: "B49", segment: "sparse", allergens: [], items: ["молоко", "яйца", "мука пшеничная", "творог", "сметана", "варёная сгущёнка"] },
  { id: "B50", segment: "sparse", allergens: [], items: ["минтай филе", "лук репчатый", "морковь", "сметана", "рис", "лимон"] },
];

const ALLERGEN_LABELS_RU = {
  nuts: "орехи",
  lactose: "молочные продукты и лактоза (молоко, сливки, сметана, творог, сыр, сливочное масло, йогурт, кефир)",
  gluten: "глютен (пшеничная мука, манка, макароны, хлеб, лаваш, сухари)",
  seafood: "рыба и морепродукты",
  eggs: "яйца",
  meat: "мясо и птица (курица, индейка, говядина, свинина, колбаса, сосиски, фарш, бекон)",
};

const SCHEMA = {
  name: "holodos_sim_v1",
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
          required: ["title", "dish_category", "dish_archetype_ru", "cooking_time_min", "ingredients", "steps"],
          properties: {
            title: { type: "string" },
            dish_category: { type: "string", enum: ["breakfast", "soup", "hot", "pasta", "salad", "bake", "snack"] },
            dish_archetype_ru: { type: "string" },
            cooking_time_min: { type: "integer" },
            ingredients: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["canonical_name_ru", "category", "in_fridge"],
                properties: {
                  canonical_name_ru: { type: "string" },
                  category: { type: "string" },
                  in_fridge: { type: "boolean" },
                },
              },
            },
            steps: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["title", "vessel", "tool", "action_type", "food_form", "heat_level", "uses_oven", "step_ingredients"],
                properties: {
                  title: { type: "string" },
                  vessel: { type: "string" },
                  tool: { type: "string" },
                  action_type: { type: "string" },
                  food_form: { type: "string" },
                  heat_level: { type: "integer" },
                  uses_oven: { type: "boolean" },
                  step_ingredients: { type: "array", items: { type: "string" } },
                },
              },
            },
          },
        },
      },
    },
  },
};

const SYSTEM_PROMPT = `Ты — шеф-повар российского приложения ХолодOS.
По списку продуктов в холодильнике предложи ровно 5 привычных, разнообразных российских домашних блюд на ужин/завтрак/обед (10–40 минут), максимум из имеющихся продуктов (+ базовые соль, перец, вода, растительное масло).
Соблюдай строгий стоп-лист аллергенов, если он задан.

Для каждого рецепта укажи:
- title: естественное русское название блюда
- dish_category: breakfast | soup | hot | pasta | salad | bake | snack
- dish_archetype_ru: короткий визуальный архетип блюда (2–3 слова, например: «жареная курица», «гречка с курицей», «омлет», «яичница», «жареный картофель», «куриный суп», «сливочная паста», «курица под сыром», «свежий салат», «сырники», «рыба на сковороде», «ролл в лаваше» и т.д.)
- ingredients: канонический список (canonical_name_ru в нижнем регистре, короткая category)
- steps: 3–4 реальных шага готовки:
  - vessel: реальная посуда (Доска, Миска, Сковорода, Кастрюля, Форма для запекания, Духовка, Дуршлаг, Тарелка, Салатник, Тёрка и т.д.)
  - tool: реальный инструмент (Нож, Лопатка, Венчик, Вилка, Ложка, Тёрка, Крышка, Руками, Половник, Щипцы, Скалка, Блендер и т.д.)
  - action_type: 1 короткое слово действия на русском (нарезка, натирание, взбивание, замес, формовка, обжарка, переворачивание, тушение, варка, слив, запекание, сборка, подача, промывка, намазывание, измельчение)
  - food_form: форма содержимого на этом шаге (кусочки, ломтики, стружка, жидкость_соус, котлеты_блины, крупа_паста, зелень, целое)
  - heat_level: 0..3
  - uses_oven: true если используется духовка
  - step_ingredients: какие 1–3 главных продукта участвуют в этом шаге (канонически).

Отвечай строго валидным JSON по схеме.`;

async function callOne(basket) {
  const allergensText = basket.allergens.length
    ? basket.allergens.map((a) => `${a}: ${ALLERGEN_LABELS_RU[a]}`).join("; ")
    : "нет";
  const userPrompt = `Продукты в холодильнике: ${basket.items.join(", ")}.\nАллергены (строгий запрет): ${allergensText}.\nСгенерируй ровно 5 разных привычных РФ-рецептов.`;

  const t0 = Date.now();
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      instructions: SYSTEM_PROMPT,
      reasoning: { effort: "none" },
      input: [{ role: "user", content: [{ type: "input_text", text: userPrompt }] }],
      text: {
        format: {
          type: "json_schema",
          name: SCHEMA.name,
          strict: SCHEMA.strict,
          schema: SCHEMA.schema,
        },
      },
      max_output_tokens: 3200,
    }),
    signal: AbortSignal.timeout(45000),
  });

  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(`${basket.id}: HTTP ${res.status} ${data.error?.message || ""}`);
  }
  const text =
    data.output_text ||
    data.output?.find((o) => o.type === "message")?.content?.find((c) => typeof c.text === "string")?.text;
  const parsed = JSON.parse(text);
  const inTok = data.usage?.input_tokens || 0;
  const outTok = data.usage?.output_tokens || 0;
  const costUsd = (inTok * 0.1 + outTok * 0.5) / 1_000_000;
  return {
    basket,
    latency_ms: Date.now() - t0,
    input_tokens: inTok,
    output_tokens: outTok,
    cost_rub: Number((costUsd * USD_TO_RUB).toFixed(4)),
    recipes: parsed.recipes || [],
  };
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let next = 0;
  let done = 0;
  async function worker() {
    while (next < items.length) {
      const idx = next++;
      try {
        results[idx] = await fn(items[idx]);
      } catch (err) {
        // single retry
        try {
          results[idx] = await fn(items[idx]);
        } catch (err2) {
          results[idx] = { basket: items[idx], error: String(err2), recipes: [], cost_rub: 0, latency_ms: 0 };
        }
      }
      done++;
      if (done % 10 === 0 || done === items.length) {
        console.log(`Progress: ${done}/${items.length}`);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return results;
}

async function main() {
  console.log(`Starting simulation of ${FRIDGE_BASKETS.length} Russian fridge baskets on ${MODEL}...`);
  const tStart = Date.now();
  const results = await runPool(FRIDGE_BASKETS, 10, callOne);
  const totalSec = ((Date.now() - tStart) / 1000).toFixed(1);
  const totalCostRub = results.reduce((s, r) => s + (r.cost_rub || 0), 0);
  const okCount = results.filter((r) => r.recipes.length > 0).length;
  const totalRecipes = results.reduce((s, r) => s + r.recipes.length, 0);
  const totalSteps = results.reduce(
    (s, r) => s + r.recipes.reduce((sr, rec) => sr + (rec.steps?.length || 0), 0),
    0
  );

  const outPath = path.resolve("qa/reports/visual-coverage-sim-raw.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        created_at: new Date().toISOString(),
        model: MODEL,
        baskets_total: FRIDGE_BASKETS.length,
        baskets_ok: okCount,
        total_recipes: totalRecipes,
        total_steps: totalSteps,
        total_wall_sec: Number(totalSec),
        total_cost_rub: Number(totalCostRub.toFixed(4)),
        results,
      },
      null,
      2
    )
  );

  console.log(
    `\nDONE in ${totalSec}s | OK: ${okCount}/${FRIDGE_BASKETS.length} | Recipes: ${totalRecipes} | Steps: ${totalSteps} | Total cost: ${totalCostRub.toFixed(2)} RUB`
  );
  console.log(`Saved raw dataset -> ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
