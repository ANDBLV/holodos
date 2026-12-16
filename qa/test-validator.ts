/**
 * Deterministic unit tests for integrations/validator.ts (DEC-012 safety gate).
 * Run with: node qa/test-validator.ts
 */
import assert from "node:assert/strict";
import { resolveDishImage } from "../integrations/media-catalog";
import { resolveProductVisual } from "../integrations/product-catalog";
import { detectAllergenViolation, normalizeStepVisual, validateAndNormalizeRecipes } from "../integrations/validator";

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS | ${name}`);
}

// 1. Allergen detection — positive catches (inflected Russian words)
test("Detects lactose in hidden Russian forms (моцарелла, сметана, сливочное масло, творог)", () => {
  assert.equal(detectAllergenViolation("Салат с моцареллой и черри", ["lactose"]), "lactose");
  assert.equal(detectAllergenViolation("Подавать со сметаной", ["lactose"]), "lactose");
  assert.equal(detectAllergenViolation("Сливочное масло 20 г", ["lactose"]), "lactose");
  assert.equal(detectAllergenViolation("Творожная запеканка", ["lactose"]), "lactose");
});

test("Detects gluten in Russian forms (пшеничная мука, манка, соевый соус, макароны)", () => {
  assert.equal(detectAllergenViolation("Мука пшеничная 50 г", ["gluten"]), "gluten");
  assert.equal(detectAllergenViolation("Манная крупа 2 ст.л.", ["gluten"]), "gluten");
  assert.equal(detectAllergenViolation("Соевый соус 1 ст.л.", ["gluten"]), "gluten");
  assert.equal(detectAllergenViolation("Спагетти с томатами", ["gluten"]), "gluten");
});

test("Does NOT false-positive gluten on rice/corn/buckwheat flour or rice noodles (both word orders)", () => {
  assert.equal(detectAllergenViolation("Мука рисовая 40 г", ["gluten"]), null);
  assert.equal(detectAllergenViolation("Рисовая мука 40 г", ["gluten"]), null);
  assert.equal(detectAllergenViolation("Мука кукурузная 30 г", ["gluten"]), null);
  assert.equal(detectAllergenViolation("Кукурузная мука 30 г", ["gluten"]), null);
  assert.equal(detectAllergenViolation("Рисовая лапша с овощами", ["gluten"]), null);
  assert.equal(detectAllergenViolation("Гречневая лапша с черри", ["gluten"]), null);
});

test("Detects nuts, seafood, eggs, meat accurately", () => {
  assert.equal(detectAllergenViolation("Соус песто", ["nuts"]), "nuts");
  assert.equal(detectAllergenViolation("Креветки тигровые", ["seafood"]), "seafood");
  assert.equal(detectAllergenViolation("Заправить майонезом", ["eggs"]), "eggs");
  assert.equal(detectAllergenViolation("Куриное филе на сковороде", ["meat"]), "meat");
  assert.equal(detectAllergenViolation("Яйца куриные 2 шт.", ["meat"]), null);
  assert.equal(detectAllergenViolation("Куриное яйцо 1 шт.", ["meat"]), null);
  assert.equal(detectAllergenViolation("Морковные котлеты на пару", ["meat"]), null);
});

// 2. Anti-hallucination coverage recalculation + Cyrillic pantry staples
test("Recomputes coverage strictly, blocks LLM hallucinating in_fridge=true, matches Cyrillic pantry staples", () => {
  const confirmed = [
    { id: "1", canonical_name_ru: "яйца", display_name_ru: "Яйца" },
    { id: "2", canonical_name_ru: "помидоры черри", display_name_ru: "Помидоры черри" },
  ];

  const out = validateAndNormalizeRecipes(
    [
      {
        title: "Омлет с черри",
        cooking_time_min: 10,
        kcal_per_portion: 260,
        difficulty_1_to_5: 1,
        difficulty_label: "Просто",
        rating_hint: 4.9,
        dish_category: "breakfast",
        image_key: "omelette",
        tags: ["быстро"],
        prep_gear: ["Сковорода", "Вилка"],
        ingredients: [
          { name: "Яйца куриные", canonical_name_ru: "яйца", amount_per_portion: 2, unit: "шт.", is_pantry_staple: false, in_fridge: true },
          { name: "Помидоры черри", canonical_name_ru: "помидоры черри", amount_per_portion: 80, unit: "г", is_pantry_staple: false, in_fridge: true },
          { name: "Авокадо спелое", canonical_name_ru: "авокадо", amount_per_portion: 50, unit: "г", is_pantry_staple: false, in_fridge: true }, // LLM hallucination!
          { name: "Соль", canonical_name_ru: "соль", amount_per_portion: 2, unit: "г", is_pantry_staple: false, in_fridge: false },
          { name: "Чёрный молотый перец", canonical_name_ru: "чёрный перец", amount_per_portion: 1, unit: "г", is_pantry_staple: false, in_fridge: false },
          { name: "Масло подсолнечное", canonical_name_ru: "масло подсолнечное", amount_per_portion: 1, unit: "ст.л.", is_pantry_staple: false, in_fridge: false },
        ],
        steps: [
          {
            title: "Взбей и пожарь",
            instruction: "Взбей яйца с солью и обжарь с черри.",
            visual: { scene: "fry_pour", vessel: "Сковорода", tool: "Лопатка", heat_level: 2, heat_label: "Средний огонь", readiness_cue: "Схватились", timer_sec: 180 },
          },
          {
            title: "Подай",
            instruction: "Выложи на тарелку.",
            visual: { scene: "serve_plate", vessel: "Тарелка", tool: "Лопатка", heat_level: 0, heat_label: "Подача", readiness_cue: "Горячий", timer_sec: 0 },
          },
        ],
      },
      {
        title: "Сырный суп с молоком",
        cooking_time_min: 15,
        kcal_per_portion: 300,
        difficulty_1_to_5: 2,
        difficulty_label: "Просто",
        rating_hint: 4.8,
        dish_category: "soup",
        image_key: "chicken_soup",
        tags: ["суп"],
        prep_gear: ["Кастрюля"],
        ingredients: [
          { name: "Сыр плавленый", canonical_name_ru: "сыр", amount_per_portion: 80, unit: "г", is_pantry_staple: false, in_fridge: false },
          { name: "Вода", canonical_name_ru: "вода", amount_per_portion: 300, unit: "мл", is_pantry_staple: true, in_fridge: true },
        ],
        steps: [
          {
            title: "Свари",
            instruction: "Растопи сыр в воде.",
            visual: { scene: "boil_pot", vessel: "Кастрюля", tool: "Ложка", heat_level: 2, heat_label: "Средний огонь", readiness_cue: "Кипит", timer_sec: 300 },
          },
          {
            title: "Подай",
            instruction: "Разлей по тарелкам.",
            visual: { scene: "serve_bowl", vessel: "Тарелка", tool: "Половник", heat_level: 0, heat_label: "Подача", readiness_cue: "Готово", timer_sec: 0 },
          },
        ],
      },
    ],
    confirmed,
    ["lactose"]
  );

  assert.equal(out.rejectedForAllergens, 1, "Cheese soup must be rejected for lactose");
  assert.equal(out.recipes.length, 1);
  const om = out.recipes[0];
  assert.equal(om.missing_ingredients.length, 1, "Only hallucinated avocado should be missing");
  assert.equal(om.missing_ingredients[0].canonical_name_ru, "авокадо");
  assert.equal(om.available_ingredients.length, 5, "Eggs + cherry + salt + pepper + oil = 5 available");
  assert.ok(out.notes.some((n) => n.includes("Авокадо")));
});

// 3. Anti-lie guard on dish imagery + anti-duplicate batch selection
test("Blocks lying dish cover (never buckwheat on chicken, never sweet cottage casserole on pork) & deduplicates 5-card batch", () => {
  const used = new Set<any>();
  const r1 = resolveDishImage("buckwheat", "Курица с луком и черри на сковороде", "hot", ["куриное филе", "лук репчатый", "помидоры черри"], used);
  assert.equal(r1.imageKey, "fried_chicken", "Must reject buckwheat when buckwheat is absent");

  const r2 = resolveDishImage("casserole", "Свинина с грибами и сыром в духовке", "bake", ["свинина", "шампиньоны", "сыр"], used);
  assert.equal(r2.imageKey, "baked_meat_cheese", "Must reject sweet cottage casserole on savory pork bake");

  const r3 = resolveDishImage("fried_chicken", "Куриное филе с перцем на сковороде", "hot", ["куриное филе", "перец болгарский"], used);
  assert.notEqual(r3.imageKey, r1.imageKey, "Must deduplicate dish cover within the same 5-card batch");
});

// 4. Composite step visual normalization (oven/grater conflict guard + step_ingredients extraction)
test("Normalizes oven/grater step conflicts and extracts concrete step_ingredients from text", () => {
  const ings = [
    { id: "1", name: "Куриное филе", canonical_name_ru: "куриное филе", amount_per_portion: 150, unit: "г", is_pantry_staple: false, in_fridge: true },
    { id: "2", name: "Сыр российский", canonical_name_ru: "сыр", amount_per_portion: 50, unit: "г", is_pantry_staple: false, in_fridge: true },
    { id: "3", name: "Помидоры черри", canonical_name_ru: "помидоры черри", amount_per_portion: 80, unit: "г", is_pantry_staple: false, in_fridge: true },
  ];

  const ovenStep = normalizeStepVisual(
    "Запеки под сыром",
    "Выложи курицу и черри в форму, посыпь сыром и запекай в духовке 20 минут.",
    { scene: "lid_simmer", vessel: "Форма для запекания", tool: "Прихватка", heat_level: 2, heat_label: "Духовка 180°C", readiness_cue: "Румяная корочка", timer_sec: 1200 },
    ings
  );
  assert.equal(ovenStep.vessel_id, "oven_dish");
  assert.equal(ovenStep.action_id, "bake");
  assert.equal(ovenStep.uses_oven, true);
  assert.ok((ovenStep.step_ingredients ?? []).length >= 2, "Must auto-extract concrete products for step");

  const grateStep = normalizeStepVisual(
    "Натри сыр",
    "Натри сыр российский на крупной тёрке.",
    { scene: "serve_plate", vessel: "Тёрка", tool: "Тёрка", heat_level: 0, heat_label: "Без огня", readiness_cue: "Крупная стружка", timer_sec: 0 },
    ings
  );
  assert.equal(grateStep.vessel_id, "grater");
  assert.equal(grateStep.action_id, "grate");
  assert.equal(grateStep.food_form, "shredded");
});

// 5. Product visual taxonomy (163 exact products + 16 categories, word-order independence, anti-false-positives)
test("Resolves 163 Russian products cleanly without false-positive substrings or word-order bugs", () => {
  assert.equal(resolveProductVisual("Помидоры черри").key, "cherry_tomato");
  assert.equal(resolveProductVisual("Солёные огурцы").key, "pickles");
  assert.equal(resolveProductVisual("Огурцы солёные").key, "pickles");
  assert.equal(resolveProductVisual("Огурцы маринованные").key, "pickles");
  assert.equal(resolveProductVisual("Огурец свежий").key, "cucumber");
  assert.equal(resolveProductVisual("Капуста цветная").key, "cauliflower");
  assert.equal(resolveProductVisual("Капуста пекинская").key, "napa_cabbage");
  assert.equal(resolveProductVisual("Квашеная капуста").key, "sauerkraut");
  assert.equal(resolveProductVisual("Соус томатный").key, "tomato_paste");
  assert.equal(resolveProductVisual("Кетчуп томатный").key, "ketchup");
  // Unbundled cheeses
  assert.equal(resolveProductVisual("Сыр фета").key, "feta");
  assert.equal(resolveProductVisual("Сыр моцарелла").key, "mozzarella");
  assert.equal(resolveProductVisual("Сыр плавленый").key, "processed_cheese");
  assert.equal(resolveProductVisual("Сыр творожный").key, "cream_cheese");
  assert.equal(resolveProductVisual("Сыр сливочный").key, "cream_cheese");
  assert.equal(resolveProductVisual("Сыр пармезан").key, "parmesan");
  assert.equal(resolveProductVisual("Сыр сулугуни").key, "soft_cheese");
  assert.equal(resolveProductVisual("Сыр российский 45%").key, "hard_cheese");
  assert.equal(resolveProductVisual("Творожный сырок").key, "curd_bar");
  assert.equal(resolveProductVisual("Мука пшеничная").key, "flour");
  // Former false-positive traps & unbundled Wave 3 items
  assert.equal(resolveProductVisual("Горошек зелёный").key, "green_peas");
  assert.equal(resolveProductVisual("Кукуруза сладкая").key, "corn");
  assert.equal(resolveProductVisual("Зелёное яблоко").key, "apple");
  assert.equal(resolveProductVisual("Груша конференц").key, "pear");
  assert.equal(resolveProductVisual("Апельсин").key, "orange");
  assert.equal(resolveProductVisual("Мандарин").key, "mandarin");
  assert.equal(resolveProductVisual("Фарш куриный").key, "minced_meat");
  assert.equal(resolveProductVisual("Фарш из индейки").key, "minced_meat");
  assert.equal(resolveProductVisual("Печенье овсяное").key, "cookies");
  assert.equal(resolveProductVisual("Печень трески").key, "cat_seafood");
  assert.equal(resolveProductVisual("Печень говяжья").key, "beef_liver");
  assert.equal(resolveProductVisual("Шоколадная паста").key, "chocolate");
  assert.equal(resolveProductVisual("Паста тахини").key, "hummus");
  assert.equal(resolveProductVisual("Варенье малиновое").key, "jam");
  assert.equal(resolveProductVisual("Сгущённое молоко").key, "condensed_milk");
  assert.equal(resolveProductVisual("Яблочный уксус").key, "vinegar");
  assert.equal(resolveProductVisual("Хлопья кукурузные").key, "granola_flakes");
  assert.equal(resolveProductVisual("Соус сырный").key, "cheese_sauce");
  assert.equal(resolveProductVisual("Соус песто").key, "pesto");
  assert.equal(resolveProductVisual("Куриный бульон").key, "broth");
  assert.equal(resolveProductVisual("Барбарис").key, "berries");
  assert.equal(resolveProductVisual("Манго").key, "mango");
  assert.equal(resolveProductVisual("Икра красная").key, "red_caviar");
  assert.equal(resolveProductVisual("Редис").key, "radish");
  assert.equal(resolveProductVisual("Артишок маринованный", "vegetables").key, "cat_vegetables");
  assert.equal(resolveProductVisual("Фейхоа").key, "cat_fruits");
});

// 6. Dish visual Variant B tag-based matcher, meat-free pairs, allergen guard, and RU classics
test("Matches Variant B visual_tags, picks clean meat-free pairs, blocks meat artwork for vegetarians", () => {
  assert.equal(
    resolveDishImage(null, "Пирог с капустой и яйцом", "bake", ["капуста", "яйца", "мука"]).imageKey,
    "savory_pie",
    "Savory cabbage pie must get savory_pie, NOT apple_pie"
  );
  assert.equal(
    resolveDishImage("casserole", "Нежная запеканка с бананом и ягодами", "breakfast", ["творог", "банан", "ягоды", "яйца"]).imageKey,
    "casserole",
    "Sweet cottage bake with tvorog must NOT get savory potato_gratin"
  );
  assert.equal(
    resolveDishImage("avocado_toast", "Тост с авокадо и яйцом пашот", "breakfast", ["хлеб", "авокадо", "яйца"]).imageKey,
    "avocado_toast",
    "Avocado toast with egg must NOT get sweet french_toast"
  );
  assert.equal(
    resolveDishImage(null, "Жульен с курицей и грибами", "bake", ["куриное филе", "шампиньоны", "сливки", "сыр"]).imageKey,
    "julienne",
    "Julienne gets dedicated julienne cover"
  );
  assert.equal(
    resolveDishImage(null, "Тушёная капуста с сосисками", "hot", ["капуста", "сосиски", "морковь"]).imageKey,
    "stewed_cabbage",
    "Stewed cabbage with sausages gets dedicated stewed_cabbage cover"
  );
  assert.equal(
    resolveDishImage(null, "Макароны с сыром и черри", "pasta", ["макароны", "сыр", "помидоры черри"]).imageKey,
    "pasta_cheese_plain",
    "Meatless cheesy pasta must get meat-free pasta_cheese_plain (no sausages)"
  );
  assert.equal(
    resolveDishImage(null, "Яичница с зеленью и черри", "breakfast", ["яйца", "помидоры черри", "укроп"]).imageKey,
    "fried_eggs_plain",
    "Meatless fried eggs must get meat-free fried_eggs_plain (no ham)"
  );
  assert.equal(
    resolveDishImage(null, "Тёплый салат со шпинатом", "salad", ["шпинат", "помидоры черри", "сыр"], { allergens: ["meat"] }).imageKey,
    "warm_salad_veg",
    "Vegetarian warm salad gets dedicated meat-free warm_salad_veg"
  );
  assert.equal(
    resolveDishImage(null, "Грибные котлеты с картофелем", "hot", ["шампиньоны", "картофель", "лук"], { allergens: ["meat"] }).imageKey,
    "veg_cutlets",
    "Vegetarian mushroom cutlets get dedicated meat-free veg_cutlets"
  );
  assert.equal(
    resolveDishImage(null, "Гречка с шампиньонами и укропом", "hot", ["гречка", "шампиньоны", "укроп"], { allergens: ["meat"] }).imageKey,
    "buckwheat_mushrooms",
    "Vegetarian buckwheat gets meat-free buckwheat_mushrooms"
  );
  // Pure Variant B tag-based resolution (creative title without keyword triggers!)
  assert.equal(
    resolveDishImage(
      null,
      "Сытный ужин по-домашнему на сковороде",
      "hot",
      ["печень куриная", "лук репчатый", "сметана"],
      {
        visualTags: {
          form: "skillet_stew",
          main_protein: "liver",
          main_base: "none",
          style: "creamy_cheesy",
        },
      }
    ).imageKey,
    "liver_stew",
    "Tag-based matcher must resolve liver_stew from visual_tags even when title has no keyword"
  );
  assert.equal(
    resolveDishImage(
      null,
      "Летняя свежесть в тарелке",
      "soup",
      ["кефир", "огурец", "редис", "укроп"],
      {
        visualTags: {
          form: "soup",
          main_protein: "none",
          main_base: "vegetables",
          style: "cold_fresh",
        },
      }
    ).imageKey,
    "okroshka",
    "Tag-based matcher must resolve okroshka from cold_fresh + soup visual_tags"
  );
});

// 7. Validator sorts BEFORE assigning unique dish covers & inherits VLM product categories
test("Assigns unique dish cover to highest-coverage Hero recipe first & preserves VLM product category", () => {
  const confirmed = [
    { id: "1", canonical_name_ru: "куриное филе", display_name_ru: "Куриное филе", category: "poultry" },
    { id: "2", canonical_name_ru: "питахайя", display_name_ru: "Питахайя", category: "fruits" },
  ];

  const baseStep = {
    title: "Обжарь",
    instruction: "Обжарь на сковороде.",
    visual: { scene: "fry_stir" as const, vessel: "Сковорода", tool: "Лопатка", heat_level: 2, heat_label: "Средний огонь", readiness_cue: "Румяная", timer_sec: 180 },
  };
  const serveStep = {
    title: "Подай",
    instruction: "Выложи на тарелку.",
    visual: { scene: "serve_plate" as const, vessel: "Тарелка", tool: "Лопатка", heat_level: 0, heat_label: "Подача", readiness_cue: "Готово", timer_sec: 0 },
  };

  const out = validateAndNormalizeRecipes(
    [
      // Worse coverage comes FIRST in raw LLM output
      {
        title: "Курица с перцем и ананасом",
        cooking_time_min: 25,
        kcal_per_portion: 410,
        difficulty_1_to_5: 2,
        difficulty_label: "Просто",
        rating_hint: 4.7,
        dish_category: "hot",
        image_key: "fried_chicken",
        tags: ["ужин"],
        prep_gear: ["Сковорода"],
        ingredients: [
          { name: "Куриное филе", canonical_name_ru: "куриное филе", amount_per_portion: 150, unit: "г", is_pantry_staple: false, in_fridge: true },
          { name: "Перец болгарский", canonical_name_ru: "перец болгарский", amount_per_portion: 80, unit: "г", is_pantry_staple: false, in_fridge: false },
          { name: "Ананас", canonical_name_ru: "ананас", amount_per_portion: 60, unit: "г", is_pantry_staple: false, in_fridge: false },
        ],
        steps: [baseStep, serveStep],
      },
      // 100% coverage comes SECOND in raw LLM output -> must become Hero and win `fried_chicken`!
      {
        title: "Курица с питахайей на сковороде",
        cooking_time_min: 15,
        kcal_per_portion: 360,
        difficulty_1_to_5: 1,
        difficulty_label: "Очень просто",
        rating_hint: 4.9,
        dish_category: "hot",
        image_key: "fried_chicken",
        tags: ["быстро"],
        prep_gear: ["Сковорода"],
        ingredients: [
          { name: "Куриное филе", canonical_name_ru: "куриное филе", amount_per_portion: 150, unit: "г", is_pantry_staple: false, in_fridge: true },
          { name: "Питахайя", canonical_name_ru: "питахайя", amount_per_portion: 80, unit: "г", is_pantry_staple: false, in_fridge: true },
        ],
        steps: [baseStep, serveStep],
      },
    ],
    confirmed,
    []
  );

  assert.equal(out.recipes.length, 2);
  assert.equal(out.recipes[0].title, "Курица с питахайей на сковороде");
  assert.equal(out.recipes[0].image_key, "fried_chicken", "Hero recipe (100% coverage) must keep fried_chicken");
  assert.equal(out.recipes[1].image_key, "fallback_hot", "Lower-ranked duplicate gets fallback_hot, NOT Hero");

  const exotic = out.recipes[0].ingredients.find((i) => i.canonical_name_ru === "питахайя");
  assert.equal(exotic?.visual_key, "cat_fruits", "Must inherit VLM category 'fruits' instead of collapsing to cat_grocery");
});

console.log(`\nALL ${passed} VALIDATOR UNIT TESTS PASSED!`);
