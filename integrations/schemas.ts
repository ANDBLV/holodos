import { z } from "zod";

export const ALLERGEN_IDS = [
  "nuts",
  "lactose",
  "gluten",
  "seafood",
  "eggs",
  "meat",
] as const;

export type AllergenId = (typeof ALLERGEN_IDS)[number];

export const TASTE_PREF_IDS = [
  "fast",
  "hearty",
  "light",
  "simple",
  "pantry",
] as const;

export type TastePrefId = (typeof TASTE_PREF_IDS)[number];

/**
 * 16 strict Russian fridge product categories (Layer 1 fallback taxonomy).
 */
export const PRODUCT_CATEGORY_IDS = [
  "dairy",
  "fermented",
  "cheese",
  "eggs",
  "poultry",
  "meat",
  "sausages",
  "seafood",
  "vegetables",
  "roots",
  "greens",
  "mushrooms",
  "fruits",
  "grocery",
  "bakery",
  "sauces_jars",
] as const;

export type ProductCategoryId = (typeof PRODUCT_CATEGORY_IDS)[number];

/**
 * Legacy + extended cooking step scene IDs (kept for backward compatibility with cached recipes).
 */
export const VISUAL_SCENE_IDS = [
  "mash_bowl",
  "whisk_bowl",
  "chop_board",
  "shape_hands",
  "fry_flip",
  "fry_pour",
  "lid_simmer",
  "boil_pot",
  "poach_egg",
  "serve_plate",
  "serve_bowl",
  "bake_oven",
  "grate_cheese",
  "drain_colander",
  "toss_salad",
  "spread_toast",
  "fry_stir",
  "assemble_dish",
  "simmer_pot",
] as const;

export type VisualSceneId = (typeof VISUAL_SCENE_IDS)[number];

/**
 * Composite cooking step axes (DEC-009 v2):
 * 9 vessels x 14 actions x 8 abstract food forms -> 250+ accurate, conflict-free combinations.
 */
export const STEP_VESSEL_IDS = [
  "pan",
  "board",
  "pot",
  "plate",
  "bowl",
  "oven_dish",
  "grater",
  "colander",
  "toaster",
] as const;

export type StepVesselId = (typeof STEP_VESSEL_IDS)[number];

export const STEP_ACTION_IDS = [
  "chop",
  "grate",
  "whisk",
  "mash_knead",
  "shape",
  "fry_stir",
  "fry_flip",
  "simmer_lid",
  "boil",
  "bake",
  "drain_rinse",
  "spread",
  "assemble",
  "serve",
] as const;

export type StepActionId = (typeof STEP_ACTION_IDS)[number];

export const STEP_FOOD_FORM_IDS = [
  "pieces",
  "slices",
  "shredded",
  "liquid",
  "patties",
  "grains",
  "herbs",
  "whole",
] as const;

export type StepFoodFormId = (typeof STEP_FOOD_FORM_IDS)[number];

export const DISH_CATEGORIES = [
  "breakfast",
  "soup",
  "hot",
  "pasta",
  "salad",
  "bake",
  "snack",
] as const;

export type DishCategory = (typeof DISH_CATEGORIES)[number];

export const DISH_FORM_IDS = [
  "soup",
  "salad",
  "pasta_noodles",
  "porridge_grain",
  "eggs_dish",
  "pancake_fritter",
  "dumplings",
  "toast_wrap",
  "cutlets_balls",
  "skillet_stew",
  "bake_pie",
  "bowl_spread",
] as const;

export type DishFormId = (typeof DISH_FORM_IDS)[number];

export const DISH_PROTEIN_IDS = [
  "none",
  "chicken",
  "red_meat",
  "sausage_ham",
  "liver",
  "fish_red",
  "fish_white",
  "seafood",
  "eggs",
  "cottage_cheese",
] as const;

export type DishProteinId = (typeof DISH_PROTEIN_IDS)[number];

export const DISH_BASE_IDS = [
  "none",
  "potato",
  "buckwheat",
  "rice_grain",
  "pasta",
  "noodles",
  "vegetables",
  "mushrooms",
  "cabbage",
  "legumes",
  "bread_lavash",
  "oatmeal_flour",
  "berries_fruit",
] as const;

export type DishBaseId = (typeof DISH_BASE_IDS)[number];

export const DISH_STYLE_IDS = [
  "classic",
  "creamy_cheesy",
  "tomato_red",
  "baked_crust",
  "sweet",
  "cold_fresh",
] as const;

export type DishStyleId = (typeof DISH_STYLE_IDS)[number];

export const DishVisualTagsSchema = z.object({
  form: z.enum(DISH_FORM_IDS),
  main_protein: z.enum(DISH_PROTEIN_IDS),
  main_base: z.enum(DISH_BASE_IDS),
  style: z.enum(DISH_STYLE_IDS),
});

export type DishVisualTags = z.infer<typeof DishVisualTagsSchema>;

/**
 * 85 Russian home-cuisine dish archetypes + 6 honest neutral category fallbacks (91 total, DEC-007 v3).
 */
export const DISH_ARCHETYPE_KEYS = [
  // Original 13 DEC-007 references
  "syrniki",
  "oatmeal",
  "shakshuka",
  "bliny",
  "borscht",
  "chicken_soup",
  "buckwheat",
  "pasta",
  "pelmeni",
  "avocado_toast",
  "fresh_salad",
  "omelette",
  "casserole",
  // Wave 2: 33 empirically validated RU archetypes
  "fried_eggs",
  "oladyi",
  "french_toast",
  "curd_bowl",
  "fried_chicken",
  "creamy_chicken",
  "meat_stew",
  "cutlets",
  "sausages_pan",
  "fish_salmon",
  "fish_white",
  "shrimp_pan",
  "fried_potatoes",
  "mashed_potatoes",
  "rice_dish",
  "veg_ragout",
  "draniki",
  "mushrooms_cream",
  "baked_meat_cheese",
  "potato_gratin",
  "apple_pie",
  "pasta_bolognese",
  "pasta_cheese",
  "wok_noodles",
  "cream_soup",
  "fish_soup",
  "veg_soup",
  "warm_salad",
  "mayo_salad",
  "greek_salad",
  "hot_sandwich",
  "lavash_roll",
  "salmon_toast",
  // Wave 3 (Variant B): 9 meat-free pairs + 22 RU hits + 8 anti-duplicate pairs = 39 new archetypes
  "fried_eggs_plain",
  "pasta_cheese_plain",
  "cheese_sandwich",
  "rice_veg",
  "buckwheat_mushrooms",
  "warm_salad_veg",
  "lavash_cheese",
  "wok_veg",
  "veg_cutlets",
  "okroshka",
  "solyanka",
  "cheese_soup",
  "mushroom_soup",
  "legume_soup",
  "pan_pizza",
  "lazy_golubtsy",
  "stuffed_peppers",
  "stewed_cabbage",
  "liver_stew",
  "julienne",
  "savory_pie",
  "pasta_carbonara",
  "pasta_seafood",
  "vinegret",
  "caesar_salad",
  "beetroot_salad",
  "cabbage_salad",
  "vareniki_dish",
  "fried_pelmeni",
  "milk_porridge",
  "baked_potatoes",
  "stewed_potatoes",
  "pilaf_meat",
  "eggplant_skillet",
  "veg_caviar",
  "baked_fish",
  "chicken_veg_skillet",
  "fruit_oladyi",
  "bruschetta_tomato",
] as const;

export const DISH_FALLBACK_KEYS = [
  "fallback_hot",
  "fallback_soup",
  "fallback_bake",
  "fallback_salad",
  "fallback_breakfast",
  "fallback_snack",
] as const;

export const DISH_IMAGE_KEYS = [
  ...DISH_ARCHETYPE_KEYS,
  ...DISH_FALLBACK_KEYS,
] as const;

export type DishArchetypeKey = (typeof DISH_ARCHETYPE_KEYS)[number];
export type DishFallbackKey = (typeof DISH_FALLBACK_KEYS)[number];
export type DishImageKey = (typeof DISH_IMAGE_KEYS)[number];

export const CompressedImageSchema = z.object({
  id: z.string().min(1),
  dataUrl: z.string().min(20),
  mimeType: z.enum(["image/jpeg", "image/webp", "image/png"]).default("image/jpeg"),
  sizeKb: z.number().nonnegative(),
  shelfIndex: z.number().int().min(1).max(3).default(1),
});

export type CompressedImage = z.infer<typeof CompressedImageSchema>;

export const RecognizedProductSchema = z.object({
  id: z.string().min(1),
  canonical_name_ru: z.string().min(1),
  display_name_ru: z.string().min(1),
  category: z.string().default("grocery"),
  quantity_hint: z.string().nullable().default(null),
  confidence: z.number().min(0).max(1).default(0.85),
  shelf_index: z.number().int().min(1).max(3).default(1),
  urgent_hint: z.boolean().default(false),
  brand_hint: z.string().nullable().default(null),
  visual_key: z.string().optional(),
  visual_url: z.string().optional(),
});

export type RecognizedProduct = z.infer<typeof RecognizedProductSchema>;

export const AIUsageMetaSchema = z.object({
  provider: z.enum(["openai", "google", "anthropic", "mock"]),
  model: z.string(),
  prompt_version: z.string(),
  latency_ms: z.number().nonnegative(),
  input_tokens: z.number().int().nonnegative(),
  cached_input_tokens: z.number().int().nonnegative().default(0),
  output_tokens: z.number().int().nonnegative(),
  estimated_cost_usd: z.number().nonnegative(),
  estimated_cost_rub: z.number().nonnegative(),
  fallback_used: z.boolean().default(false),
  cache_hit: z.boolean().default(false),
});

export type AIUsageMeta = z.infer<typeof AIUsageMetaSchema>;

export const RecognitionResultSchema = z.object({
  items: z.array(RecognizedProductSchema),
  quality_warning: z.string().nullable().default(null),
  meta: AIUsageMetaSchema,
});

export type RecognitionResult = z.infer<typeof RecognitionResultSchema>;

export const ConfirmedIngredientSchema = z.object({
  id: z.string().min(1),
  canonical_name_ru: z.string().min(1),
  display_name_ru: z.string().min(1),
  category: z.string().optional(),
  quantity_hint: z.string().nullable().optional(),
  shelf_index: z.number().int().min(1).max(3).optional(),
  urgent_hint: z.boolean().optional(),
  visual_key: z.string().optional(),
  visual_url: z.string().optional(),
});

export type ConfirmedIngredient = z.infer<typeof ConfirmedIngredientSchema>;

export const UserRestrictionsSchema = z.object({
  allergens: z.array(z.enum(ALLERGEN_IDS)).default([]),
  portions: z.number().int().min(1).max(6).default(1),
  tastePrefs: z.array(z.string()).default([]),
});

export type UserRestrictions = z.infer<typeof UserRestrictionsSchema>;

export const RecipeIngredientSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  canonical_name_ru: z.string().min(1),
  category: z.string().optional(),
  amount_per_portion: z.number().nonnegative(),
  unit: z.string().min(1),
  is_pantry_staple: z.boolean().default(false),
  in_fridge: z.boolean().default(false),
  visual_key: z.string().optional(),
  visual_url: z.string().optional(),
});

export type RecipeIngredient = z.infer<typeof RecipeIngredientSchema>;

export const CookingStepVisualSchema = z.object({
  scene: z.enum(VISUAL_SCENE_IDS),
  vessel: z.string().min(1),
  tool: z.string().min(1),
  heat_level: z.number().int().min(0).max(3),
  heat_label: z.string().min(1),
  readiness_cue: z.string().min(1),
  timer_sec: z.number().int().min(0).max(7200).default(0),
  // Composite DEC-009 v2 axes (optional for seamless backward compat with older cache entries)
  vessel_id: z.enum(STEP_VESSEL_IDS).optional(),
  action_id: z.enum(STEP_ACTION_IDS).optional(),
  food_form: z.enum(STEP_FOOD_FORM_IDS).optional(),
  uses_oven: z.boolean().optional(),
  step_ingredients: z.array(z.string()).optional(),
});

export type CookingStepVisual = z.infer<typeof CookingStepVisualSchema>;

export const CookingStepSchema = z.object({
  title: z.string().min(1),
  instruction: z.string().min(1),
  visual: CookingStepVisualSchema,
});

export type CookingStep = z.infer<typeof CookingStepSchema>;

export const GeneratedRecipeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  cooking_time_min: z.number().int().min(3).max(180),
  kcal_per_portion: z.number().int().min(50).max(1800),
  difficulty_1_to_5: z.number().int().min(1).max(5),
  difficulty_label: z.string().min(1),
  rating_hint: z.number().min(4).max(5).default(4.8),
  dish_category: z.enum(DISH_CATEGORIES),
  visual_tags: DishVisualTagsSchema.optional(),
  image_key: z.enum(DISH_IMAGE_KEYS).nullable().default(null),
  image_url: z.string().min(1),
  image_match_type: z.enum(["exact", "archetype", "fallback"]).optional(),
  tags: z.array(z.string()).default([]),
  prep_gear: z.array(z.string()).min(1),
  ingredients: z.array(RecipeIngredientSchema).min(2),
  available_ingredients: z.array(RecipeIngredientSchema),
  missing_ingredients: z.array(RecipeIngredientSchema),
  coverage_ratio: z.number().min(0).max(1),
  steps: z.array(CookingStepSchema).min(2),
});

export type GeneratedRecipe = z.infer<typeof GeneratedRecipeSchema>;

export const RecipeGenerationResultSchema = z.object({
  recipes: z.array(GeneratedRecipeSchema),
  source: z.enum(["ru_structured", "baseline_llm", "cache", "mock"]),
  meta: AIUsageMetaSchema,
  validation_notes: z.array(z.string()).default([]),
});

export type RecipeGenerationResult = z.infer<typeof RecipeGenerationResultSchema>;

export const ExperimentFlagsSchema = z.object({
  recipe_mode: z.enum(["ru_structured", "baseline_llm"]).default("ru_structured"),
  show_coverage_indicator: z.boolean().default(true),
  capture_mode: z.enum(["multi_shelf", "single_frame"]).default("multi_shelf"),
  recipes_shown_count: z.union([z.literal(3), z.literal(5)]).default(5),
});

export type ExperimentFlags = z.infer<typeof ExperimentFlagsSchema>;

export const TELEMETRY_EVENT_NAMES = [
  "app_opened",
  "demo_opened",
  "camera_opened",
  "photo_captured",
  "recognition_started",
  "recognition_completed",
  "ingredient_list_edited",
  "recipes_requested",
  "recipes_shown",
  "recipe_opened",
  "cook_started_clicked",
  "session_rated",
  "paywall_shown",
  "paywall_subscribe_clicked",
  "error_occurred",
] as const;

export type TelemetryEventName = (typeof TELEMETRY_EVENT_NAMES)[number];

export const TelemetryEventSchema = z.object({
  event_id: z.string().min(1),
  event_name: z.enum(TELEMETRY_EVENT_NAMES),
  ts_client: z.string().min(1),
  user_id: z.string().min(1),
  participant_code: z.string().nullable().optional(),
  session_id: z.string().min(1),
  app_version: z.string().default("1.0.0-mvp"),
  experiment_flags: ExperimentFlagsSchema,
  props: z.record(z.string(), z.unknown()).default({}),
});

export type TelemetryEvent = z.infer<typeof TelemetryEventSchema>;
