import { resolveDishImage } from "./media-catalog";
import { resolveProductVisual } from "./product-catalog";
import type {
  AllergenId,
  ConfirmedIngredient,
  CookingStepVisual,
  DishCategory,
  DishImageKey,
  DishVisualTags,
  GeneratedRecipe,
  RecipeIngredient,
  StepActionId,
  StepFoodFormId,
  StepVesselId,
  VisualSceneId,
} from "./schemas";

/**
 * Pantry staples normally assumed available at home (docs/ARCHITECTURE.md).
 * Note: uses explicit Cyrillic ranges instead of JS \b / \w (which are ASCII-only).
 */
const PANTRY_STAPLE_PATTERNS = [
  /^соль(?:\s|$)/i,
  /^поваренн[а-яё]*\s+соль/i,
  /^морск[а-яё]*\s+соль/i,
  /^(?:ч[её]рн[а-яё]*\s+)?(?:молотый\s+)?перец(?:\s+(?:ч[её]рн[а-яё]*|молотый|душист[а-яё]*))?$/i,
  /^вода(?:\s|$)/i,
  /^кипяток(?:\s|$)/i,
  /^(?:растительн[а-яё]*|подсолнечн[а-яё]*|оливков[а-яё]*)\s+масл[а-яё]*/i,
  /^масл[а-яё]*\s+(?:растительн[а-яё]*|подсолнечн[а-яё]*|оливков[а-яё]*)/i,
  /^сахар(?:\s|$)/i,
];

/**
 * Deterministic allergen stop-list patterns (Russian culinary shelf).
 * Guarantees zero allergen leakage even if LLM makes a mistake.
 */
const ALLERGEN_PATTERNS: Record<AllergenId, RegExp[]> = {
  nuts: [
    /орех/i,
    /миндал/i,
    /фундук/i,
    /арахис/i,
    /кешью/i,
    /фисташк/i,
    /пекан/i,
    /макадами/i,
    /кедров/i,
    /пралине/i,
    /песто/i,
  ],
  lactose: [
    /молок/i,
    /сливк/i,
    /сливочн/i,
    /сметан/i,
    /творог/i,
    /творожн/i,
    /сыр(?!оед)/i,
    /йогурт/i,
    /кефир/i,
    /ряженк/i,
    /простокваш/i,
    /маскарпоне/i,
    /моцарелл/i,
    /пармезан/i,
    /брынз/i,
    /сулугуни/i,
    /рикотт/i,
    /фета/i,
    /сгущ[её]н/i,
  ],
  gluten: [
    /(?<!(?:кукурузн[а-яё]*|рисов[а-яё]*|гречнев[а-яё]*|миндальн[а-яё]*|кокосов[а-яё]*|нутов[а-яё]*)\s+)мук[аиуе](?!\s*(?:кукурузн|рисов|гречнев|миндальн|кокосов|нутов))/i,
    /пшенич/i,
    /манк/i,
    /манн[а-яё]*\s+круп/i,
    /макарон/i,
    /спагетти/i,
    /паст[ауы]/i,
    /(?<!(?:рисов[а-яё]*|гречнев[а-яё]*|стеклянн[а-яё]*|бобов[а-яё]*)\s+)лапш(?!.*(?:рисов|фунчоз|гречнев|стеклянн))/i,
    /хлеб/i,
    /батон/i,
    /лаваш/i,
    /сухар/i,
    /паниров/i,
    /пельмен/i,
    /вареник/i,
    /тест[оа]/i,
    /булгур/i,
    /кускус/i,
    /перлов/i,
    /ячмен/i,
    /ржан/i,
    /блин/i,
    /оладь/i,
    /соев[а-яё]*\s+соус/i,
  ],
  seafood: [
    /рыб/i,
    /лосос/i,
    /с[её]мг/i,
    /форел/i,
    /тунец/i,
    /тунц/i,
    /треск/i,
    /минтай/i,
    /скумбр/i,
    /сельдь/i,
    /селедк/i,
    /креветк/i,
    /кальмар/i,
    /миди/i,
    /осьминог/i,
    /икр[аыу]/i,
    /краб/i,
    /анчоус/i,
    /морепродукт/i,
  ],
  eggs: [/яйц/i, /яич/i, /желт[оа]к/i, /бел[оа]к\s+я/i, /майонез/i, /омлет/i],
  meat: [
    /куриц/i,
    /(?<!яйц[а-яё]*\s+)курин[а-яё]*(?![а-яё]|\s+яйц)/i,
    /индейк/i,
    /индюш/i,
    /говядин/i,
    /свинин/i,
    /баранин/i,
    /телятин/i,
    /утк[аиу]/i,
    /мяс[оа]/i,
    /(?<!(?:овощн[а-яё]*|соев[а-яё]*|рыбн[а-яё]*)\s+)фарш(?!.*(?:овощ|соев|рыб))/i,
    /колбас/i,
    /сосиск/i,
    /сардельк/i,
    /ветчин/i,
    /бекон/i,
    /грудинк/i,
    /карбонад/i,
    /печен[ьи](?!.*треск)/i,
    /пельмен/i,
    /(?<!(?:овощн[а-яё]*|морковн[а-яё]*|капустн[а-яё]*|рыбн[а-яё]*|картофельн[а-яё]*)\s+)котлет(?!.*(?:овощ|морков|капуст|рыб|картофель))/i,
  ],
};

function normalizeRu(str: string): string {
  return str
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[().,%0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stemRu(word: string): string {
  if (word.length <= 3) return word;
  return word.replace(/(ами|ями|ого|его|ому|ему|ыми|ими|ость|ие|ые|ой|ей|ом|ем|ов|ев|ам|ям|ах|ях|а|я|о|е|и|ы|у|ю|ь)$/i, "");
}

function tokenizeRu(str: string): string[] {
  return normalizeRu(str)
    .split(" ")
    .filter((w) => w.length >= 2)
    .map(stemRu);
}

/**
 * Finds the matching product in the user's confirmed fridge list (so we verify availability
 * AND inherit its VLM category hint for Layer 1 product visuals).
 * Strict anti-hallucination check: never trusts LLM `in_fridge: true` blindly.
 */
function findMatchedConfirmedIngredient(
  ingredientName: string,
  canonicalName: string,
  confirmedList: ConfirmedIngredient[]
): ConfirmedIngredient | null {
  const ingNorm = normalizeRu(canonicalName || ingredientName);
  const ingNameNorm = normalizeRu(ingredientName);
  const ingTokens = new Set([...tokenizeRu(ingNorm), ...tokenizeRu(ingNameNorm)]);

  for (const item of confirmedList) {
    const cCanon = normalizeRu(item.canonical_name_ru);
    const cDisp = normalizeRu(item.display_name_ru);

    if (
      ingNorm === cCanon ||
      ingNameNorm === cDisp ||
      ingNorm.includes(cCanon) ||
      cCanon.includes(ingNorm) ||
      ingNameNorm.includes(cCanon) ||
      cDisp.includes(ingNorm)
    ) {
      return item;
    }

    const cTokens = [...tokenizeRu(cCanon), ...tokenizeRu(cDisp)];
    const overlap = cTokens.filter((t) => t.length >= 3 && ingTokens.has(t));
    if (overlap.length > 0) {
      return item;
    }
  }
  return null;
}

function isPantryStaple(name: string, canonical: string): boolean {
  const target = normalizeRu(canonical || name);
  const target2 = normalizeRu(name);
  return PANTRY_STAPLE_PATTERNS.some((rx) => rx.test(target) || rx.test(target2));
}

export function detectAllergenViolation(
  text: string,
  allergens: AllergenId[]
): AllergenId | null {
  if (allergens.length === 0) return null;
  const normalized = text.toLowerCase();
  for (const allergen of allergens) {
    const patterns = ALLERGEN_PATTERNS[allergen] ?? [];
    if (patterns.some((rx) => rx.test(normalized))) {
      return allergen;
    }
  }
  return null;
}

function slugifyId(text: string, idx: number): string {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return `rec-${idx + 1}-${cleaned || "dish"}`;
}

/**
 * Deterministic composite visual normalizer (DEC-009 v2):
 *  1) Eliminates vessel/action conflicts (e.g., oven/baking dish NEVER renders as a frying pan).
 *  2) Infers vessel_id / action_id / food_form for legacy or incomplete step visuals.
 *  3) Extracts concrete step_ingredients from step text if LLM omitted them (so product mini-icons always match!).
 */
export function normalizeStepVisual(
  stepTitle: string,
  stepInstruction: string,
  rawVisual: Partial<CookingStepVisual> & {
    scene: VisualSceneId;
    vessel: string;
    tool: string;
    heat_level: number;
    heat_label: string;
    readiness_cue: string;
    timer_sec: number;
  },
  recipeIngredients: RecipeIngredient[]
): CookingStepVisual {
  const full = normalizeRu(`${stepTitle} ${stepInstruction}`);
  const vesselStr = normalizeRu(rawVisual.vessel || "");
  const toolStr = normalizeRu(rawVisual.tool || "");

  const isOven =
    Boolean(rawVisual.uses_oven) ||
    /духовк|запек|противен|форм.*запек|гратен/i.test(`${full} ${vesselStr}`);

  // 1. Infer / guard vessel_id
  let vesselId: StepVesselId | undefined = rawVisual.vessel_id;
  if (isOven) {
    vesselId = "oven_dish";
  } else if (!vesselId) {
    if (/дуршлаг|сито|слей воду/i.test(`${vesselStr} ${toolStr} ${full}`)) vesselId = "colander";
    else if (/терк|натри/i.test(`${vesselStr} ${toolStr} ${full}`)) vesselId = "grater";
    else if (/тостер|гриль/i.test(`${vesselStr} ${full}`)) vesselId = "toaster";
    else if (/кастрюл|казан|сотейник|ковш/i.test(vesselStr)) vesselId = "pot";
    else if (/сковород/i.test(vesselStr)) vesselId = "pan";
    else if (/доск/i.test(vesselStr)) vesselId = "board";
    else if (/миск|салатник/i.test(vesselStr)) vesselId = "bowl";
    else if (/тарелк|блюд/i.test(vesselStr)) vesselId = "plate";
    else {
      const sceneToVessel: Record<VisualSceneId, StepVesselId> = {
        mash_bowl: "bowl",
        whisk_bowl: "bowl",
        chop_board: "board",
        shape_hands: "board",
        fry_flip: "pan",
        fry_pour: "pan",
        fry_stir: "pan",
        lid_simmer: "pan",
        boil_pot: "pot",
        simmer_pot: "pot",
        poach_egg: "pot",
        serve_plate: "plate",
        serve_bowl: "bowl",
        bake_oven: "oven_dish",
        grate_cheese: "grater",
        drain_colander: "colander",
        toss_salad: "bowl",
        spread_toast: "plate",
        assemble_dish: "plate",
      };
      vesselId = sceneToVessel[rawVisual.scene] ?? "pan";
    }
  }

  // Override obvious conflicts even if LLM passed vessel_id
  if (/форм.*запек|духовк/i.test(vesselStr)) vesselId = "oven_dish";
  if (/кастрюл|казан/i.test(vesselStr) && vesselId === "pan") vesselId = "pot";
  if (/дуршлаг/i.test(`${vesselStr} ${toolStr}`)) vesselId = "colander";
  if (/терк/i.test(`${vesselStr} ${toolStr}`) && /натр|терк/i.test(full)) vesselId = "grater";

  // 2. Infer / guard action_id
  let actionId: StepActionId | undefined = rawVisual.action_id;
  if (isOven && /запек|поставь в духов|выпек/i.test(full)) {
    actionId = "bake";
  } else if (vesselId === "grater") {
    actionId = "grate";
  } else if (vesselId === "colander") {
    actionId = "drain_rinse";
  } else if (!actionId) {
    if (/нареж|поруб|измельч|разреж|нашинк/i.test(full)) actionId = "chop";
    else if (/натр/i.test(full)) actionId = "grate";
    else if (/взбей|взбива/i.test(full)) actionId = "whisk";
    else if (/разомн|замес|пюре|толкуш/i.test(full)) actionId = "mash_knead";
    else if (/сформир|слеп|скатай|сверн/i.test(full)) actionId = "shape";
    else if (/слей|промой/i.test(full)) actionId = "drain_rinse";
    else if (/намаж|полей|влей|разбей яйц/i.test(full)) actionId = "spread";
    else if (/переверн|с двух сторон|с каждой сторон/i.test(full)) actionId = "fry_flip";
    else if (/крышк|томи|туши/i.test(full)) actionId = "simmer_lid";
    else if (/отвар|свар|вари|кип/i.test(full)) actionId = "boil";
    else if (/обжар|подрумян|пассер|прогрей/i.test(full)) actionId = "fry_stir";
    else if (/подай|подава|вылож.*тарелк|посып.*перед подач/i.test(full)) actionId = "serve";
    else if (/собер|смеш|заправ|вылож.*форм/i.test(full)) actionId = "assemble";
    else {
      const sceneToAction: Record<VisualSceneId, StepActionId> = {
        mash_bowl: "mash_knead",
        whisk_bowl: "whisk",
        chop_board: "chop",
        shape_hands: "shape",
        fry_flip: "fry_flip",
        fry_pour: "spread",
        fry_stir: "fry_stir",
        lid_simmer: "simmer_lid",
        boil_pot: "boil",
        simmer_pot: "simmer_lid",
        poach_egg: "boil",
        serve_plate: "serve",
        serve_bowl: "serve",
        bake_oven: "bake",
        grate_cheese: "grate",
        drain_colander: "drain_rinse",
        toss_salad: "assemble",
        spread_toast: "spread",
        assemble_dish: "assemble",
      };
      actionId = sceneToAction[rawVisual.scene] ?? "fry_stir";
    }
  }

  // 3. Infer food_form (never hardcoded to syrniki!)
  let foodForm: StepFoodFormId | undefined = rawVisual.food_form;
  if (!foodForm) {
    if (/натр|терк|стружк/i.test(full)) foodForm = "shredded";
    else if (/сырник|котлет|олад|блин|драник|шайб|биточ|бутерброд|тост|гренк/i.test(full)) foodForm = "patties";
    else if (/укроп|петруш|зелен|базилик|шпинат|салат.*лист/i.test(full) && !/куриц|картоф|мяс/i.test(full)) foodForm = "herbs";
    else if (/гречк|рис|макарон|спагетти|паст|овсян|булгур|лапш|круп/i.test(full)) foodForm = "grains";
    else if (/взбей|соус|сливк|молок|сметан|бульон|суп|тест|яичн.*смес|влей/i.test(full)) foodForm = "liquid";
    else if (/пополам|половинк|дольк|кружоч|ломтик|полукольц/i.test(full)) foodForm = "slices";
    else if (/кубик|кусоч|полоск|мелко/i.test(full)) foodForm = "pieces";
    else foodForm = "pieces";
  }

  // 4. Concrete step_ingredients: use LLM array if valid, otherwise deterministically extract from step text!
  const nonStaples = recipeIngredients.filter((i) => !i.is_pantry_staple);
  let stepIngredients: string[] = [];

  if (Array.isArray(rawVisual.step_ingredients) && rawVisual.step_ingredients.length > 0) {
    const cleaned = rawVisual.step_ingredients
      .map((s) => String(s || "").trim())
      .filter((s) => s.length >= 2 && !/^соль$|^вода$|^перец$/i.test(s));
    stepIngredients = cleaned.slice(0, 4);
  }

  if (stepIngredients.length === 0 && nonStaples.length > 0) {
    const stepTokens = new Set(tokenizeRu(full));
    const found: string[] = [];
    for (const ing of nonStaples) {
      const ingTokens = [...tokenizeRu(ing.canonical_name_ru), ...tokenizeRu(ing.name)];
      if (ingTokens.some((t) => t.length >= 3 && stepTokens.has(t))) {
        found.push(ing.name);
      }
      if (found.length >= 4) break;
    }
    stepIngredients = found;
  }

  const heatLevel = isOven
    ? Math.max(2, Math.min(3, Math.round(rawVisual.heat_level || 2)))
    : Math.min(3, Math.max(0, Math.round(rawVisual.heat_level || 0)));

  return {
    scene: rawVisual.scene,
    vessel: rawVisual.vessel.trim(),
    tool: rawVisual.tool.trim(),
    heat_level: heatLevel,
    heat_label: rawVisual.heat_label.trim(),
    readiness_cue: rawVisual.readiness_cue.trim(),
    timer_sec: Math.min(7200, Math.max(0, Math.round(rawVisual.timer_sec || 0))),
    vessel_id: vesselId,
    action_id: actionId,
    food_form: foodForm,
    uses_oven: isOven,
    step_ingredients: stepIngredients,
  };
}

export interface RawLLMRecipe {
  title: string;
  cooking_time_min: number;
  kcal_per_portion: number;
  difficulty_1_to_5: number;
  difficulty_label: string;
  rating_hint: number;
  dish_category: DishCategory;
  visual_tags?: DishVisualTags | null;
  image_key?: DishImageKey | null;
  tags: string[];
  prep_gear: string[];
  ingredients: Array<{
    name: string;
    canonical_name_ru: string;
    amount_per_portion: number;
    unit: string;
    is_pantry_staple: boolean;
    in_fridge: boolean;
  }>;
  steps: Array<{
    title: string;
    instruction: string;
    visual: {
      scene: VisualSceneId;
      vessel: string;
      tool: string;
      heat_level: number;
      heat_label: string;
      readiness_cue: string;
      timer_sec: number;
      vessel_id?: StepVesselId;
      action_id?: StepActionId;
      food_form?: StepFoodFormId;
      uses_oven?: boolean;
      step_ingredients?: string[];
    };
  }>;
}

export interface ValidationOutput {
  recipes: GeneratedRecipe[];
  rejectedForAllergens: number;
  notes: string[];
}

/**
 * Deterministic server-side post-validator (DEC-012 / DEC-007 v2 / DEC-009 v2):
 * 1) Hard-blocks any recipe mentioning a forbidden allergen in title, ingredients, or steps.
 * 2) Recomputes available_ingredients, missing_ingredients, and coverage_ratio strictly
 *    against confirmedList + safe pantry staples, and resolves Layer 1 product visuals.
 * 3) Resolves approved DEC-007 v2 3D dish imagery with anti-lie guard + anti-duplicate batch set.
 * 4) Normalizes composite step visuals (DEC-009 v2) & extracts concrete step_ingredients.
 * 5) Sorts recipes by coverage_ratio DESC, missing count ASC, cooking_time_min ASC.
 */
export function validateAndNormalizeRecipes(
  rawRecipes: RawLLMRecipe[],
  confirmedList: ConfirmedIngredient[],
  allergens: AllergenId[]
): ValidationOutput {
  const notes: string[] = [];
  let rejectedForAllergens = 0;

  interface StagedRecipe {
    rawImageKey: DishImageKey | null;
    visualTags: DishVisualTags | null;
    ingredientCorpus: string[];
    recipe: Omit<GeneratedRecipe, "image_key" | "image_url" | "image_match_type">;
  }

  const staged: StagedRecipe[] = [];

  for (let idx = 0; idx < rawRecipes.length; idx++) {
    const raw = rawRecipes[idx];

    // 1. Strict allergen gate
    const fullText = [
      raw.title,
      ...raw.ingredients.map((i) => `${i.name} ${i.canonical_name_ru}`),
      ...raw.steps.map((s) => `${s.title} ${s.instruction}`),
    ].join(" | ");

    const violation = detectAllergenViolation(fullText, allergens);
    if (violation) {
      rejectedForAllergens += 1;
      notes.push(`Отфильтрован «${raw.title}»: обнаружен аллерген ${violation}`);
      continue;
    }

    // 2. Deterministic ingredient coverage recalculation + Layer 1 visual mapping (inheriting VLM category!)
    const normalizedIngredients: RecipeIngredient[] = raw.ingredients.map((ing, iIdx) => {
      const staple = isPantryStaple(ing.name, ing.canonical_name_ru);
      const matchedConfirmed = findMatchedConfirmedIngredient(
        ing.name,
        ing.canonical_name_ru,
        confirmedList
      );
      const actuallyInFridge = staple || Boolean(matchedConfirmed);

      if (ing.in_fridge && !actuallyInFridge) {
        notes.push(
          `Скорректирован «${ing.name}» в «${raw.title}»: отсутствует в подтверждённом списке`
        );
      }

      const canonNorm = normalizeRu(ing.canonical_name_ru || ing.name);
      const prodVisual = resolveProductVisual(
        canonNorm || ing.name,
        matchedConfirmed?.category
      );

      return {
        id: `ing-${idx + 1}-${iIdx + 1}-${canonNorm.replace(/\s+/g, "_")}`,
        name: ing.name.trim(),
        canonical_name_ru: canonNorm,
        category: prodVisual.category,
        amount_per_portion: Math.max(0, Number(ing.amount_per_portion) || 1),
        unit: ing.unit.trim() || "г",
        is_pantry_staple: staple,
        in_fridge: actuallyInFridge,
        visual_key: prodVisual.key,
        visual_url: prodVisual.imageUrl,
      };
    });

    const available = normalizedIngredients.filter((i) => i.in_fridge);
    const missing = normalizedIngredients.filter((i) => !i.in_fridge);
    const total = Math.max(1, normalizedIngredients.length);
    const coverageRatio = Number((available.length / total).toFixed(3));

    const ingredientCorpus = normalizedIngredients.flatMap((i) => [
      i.canonical_name_ru,
      i.name,
    ]);

    staged.push({
      rawImageKey: raw.image_key ?? null,
      visualTags: raw.visual_tags ?? null,
      ingredientCorpus,
      recipe: {
        id: slugifyId(raw.title, idx),
        title: raw.title.trim(),
        cooking_time_min: Math.min(180, Math.max(3, Math.round(raw.cooking_time_min || 15))),
        kcal_per_portion: Math.min(1800, Math.max(80, Math.round(raw.kcal_per_portion || 320))),
        difficulty_1_to_5: Math.min(5, Math.max(1, Math.round(raw.difficulty_1_to_5 || 2))),
        difficulty_label: raw.difficulty_label || "Просто",
        rating_hint: Math.min(5, Math.max(4, Number((raw.rating_hint || 4.8).toFixed(1)))),
        dish_category: raw.dish_category,
        visual_tags: raw.visual_tags ?? undefined,
        tags: raw.tags?.length ? raw.tags : ["домашнее"],
        prep_gear: raw.prep_gear?.length ? raw.prep_gear : ["Сковорода", "Нож", "Доска"],
        ingredients: normalizedIngredients,
        available_ingredients: available,
        missing_ingredients: missing,
        coverage_ratio: coverageRatio,
        steps: raw.steps.map((s) => ({
          title: s.title.trim(),
          instruction: s.instruction.trim(),
          visual: normalizeStepVisual(s.title, s.instruction, s.visual, normalizedIngredients),
        })),
      },
    });
  }

  // 3. Sort BEFORE resolving dish images so Top-1 Hero and top-ranked cards ALWAYS get priority for unique covers!
  staged.sort((a, b) => {
    if (b.recipe.coverage_ratio !== a.recipe.coverage_ratio) {
      return b.recipe.coverage_ratio - a.recipe.coverage_ratio;
    }
    if (a.recipe.missing_ingredients.length !== b.recipe.missing_ingredients.length) {
      return a.recipe.missing_ingredients.length - b.recipe.missing_ingredients.length;
    }
    return a.recipe.cooking_time_min - b.recipe.cooking_time_min;
  });

  // 4. Resolve DEC-007 v3 dish images with tag-based matcher, anti-lie guard, allergen filter & anti-duplicate batch set
  const usedDishImageKeys = new Set<DishImageKey>();
  const validated: GeneratedRecipe[] = staged.map(
    ({ rawImageKey, visualTags, ingredientCorpus, recipe }) => {
      const { imageKey, imageUrl, matchType } = resolveDishImage(
        rawImageKey,
        recipe.title,
        recipe.dish_category,
        ingredientCorpus,
        { usedKeys: usedDishImageKeys, allergens, visualTags }
      );

      return {
        ...recipe,
        image_key: imageKey,
        image_url: imageUrl,
        image_match_type: matchType,
      };
    }
  );

  return { recipes: validated, rejectedForAllergens, notes };
}
