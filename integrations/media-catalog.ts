import type {
  AllergenId,
  DishArchetypeKey,
  DishBaseId,
  DishCategory,
  DishFallbackKey,
  DishFormId,
  DishImageKey,
  DishProteinId,
  DishStyleId,
  DishVisualTags,
} from "./schemas";

/**
 * Approved DEC-007 v3 sculptural 3D + glass dish imagery catalog (Variant B: Tag-based matcher).
 * 85 Russian home-cuisine archetypes + 6 honest neutral category fallbacks = 91 WebP assets (<=45 KB each).
 * Features:
 *  1) Scales to 200-500+ dishes without bloating LLM prompts (LLM emits 4 compact `visual_tags` instead of a flat enum).
 *  2) Weighted scoring combining title patterns, `visual_tags`, and optional legacy `image_key`.
 *  3) Strict Anti-Lie & Allergen visual guard (0 meat visuals for vegetarians; meat-free pairs win on meatless dishes).
 *  4) Anti-duplicate selection within a 5-recipe feed (run AFTER sorting so Top-1 Hero always gets the best cover).
 */
export const DISH_IMAGE_PATHS: Record<DishImageKey, string> = {
  // Original 13 DEC-007 references
  syrniki: "/dishes/syrniki.webp",
  oatmeal: "/dishes/oatmeal.webp",
  shakshuka: "/dishes/shakshuka.webp",
  bliny: "/dishes/bliny.webp",
  borscht: "/dishes/borscht.webp",
  chicken_soup: "/dishes/chicken_soup.webp",
  buckwheat: "/dishes/buckwheat.webp",
  pasta: "/dishes/pasta.webp",
  pelmeni: "/dishes/pelmeni.webp",
  avocado_toast: "/dishes/avocado_toast.webp",
  fresh_salad: "/dishes/fresh_salad.webp",
  omelette: "/dishes/omelette.webp",
  casserole: "/dishes/casserole.webp",
  // Wave 2: 33 RU archetypes
  fried_eggs: "/dishes/fried_eggs.webp",
  oladyi: "/dishes/oladyi.webp",
  french_toast: "/dishes/french_toast.webp",
  curd_bowl: "/dishes/curd_bowl.webp",
  fried_chicken: "/dishes/fried_chicken.webp",
  creamy_chicken: "/dishes/creamy_chicken.webp",
  meat_stew: "/dishes/meat_stew.webp",
  cutlets: "/dishes/cutlets.webp",
  sausages_pan: "/dishes/sausages_pan.webp",
  fish_salmon: "/dishes/fish_salmon.webp",
  fish_white: "/dishes/fish_white.webp",
  shrimp_pan: "/dishes/shrimp_pan.webp",
  fried_potatoes: "/dishes/fried_potatoes.webp",
  mashed_potatoes: "/dishes/mashed_potatoes.webp",
  rice_dish: "/dishes/rice_dish.webp",
  veg_ragout: "/dishes/veg_ragout.webp",
  draniki: "/dishes/draniki.webp",
  mushrooms_cream: "/dishes/mushrooms_cream.webp",
  baked_meat_cheese: "/dishes/baked_meat_cheese.webp",
  potato_gratin: "/dishes/potato_gratin.webp",
  apple_pie: "/dishes/apple_pie.webp",
  pasta_bolognese: "/dishes/pasta_bolognese.webp",
  pasta_cheese: "/dishes/pasta_cheese.webp",
  wok_noodles: "/dishes/wok_noodles.webp",
  cream_soup: "/dishes/cream_soup.webp",
  fish_soup: "/dishes/fish_soup.webp",
  veg_soup: "/dishes/veg_soup.webp",
  warm_salad: "/dishes/warm_salad.webp",
  mayo_salad: "/dishes/mayo_salad.webp",
  greek_salad: "/dishes/greek_salad.webp",
  hot_sandwich: "/dishes/hot_sandwich.webp",
  lavash_roll: "/dishes/lavash_roll.webp",
  salmon_toast: "/dishes/salmon_toast.webp",
  // Wave 3 (Variant B): 9 meat-free pairs + 22 RU hits + 8 anti-duplicate pairs
  fried_eggs_plain: "/dishes/fried_eggs_plain.webp",
  pasta_cheese_plain: "/dishes/pasta_cheese_plain.webp",
  cheese_sandwich: "/dishes/cheese_sandwich.webp",
  rice_veg: "/dishes/rice_veg.webp",
  buckwheat_mushrooms: "/dishes/buckwheat_mushrooms.webp",
  warm_salad_veg: "/dishes/warm_salad_veg.webp",
  lavash_cheese: "/dishes/lavash_cheese.webp",
  wok_veg: "/dishes/wok_veg.webp",
  veg_cutlets: "/dishes/veg_cutlets.webp",
  okroshka: "/dishes/okroshka.webp",
  solyanka: "/dishes/solyanka.webp",
  cheese_soup: "/dishes/cheese_soup.webp",
  mushroom_soup: "/dishes/mushroom_soup.webp",
  legume_soup: "/dishes/legume_soup.webp",
  pan_pizza: "/dishes/pan_pizza.webp",
  lazy_golubtsy: "/dishes/lazy_golubtsy.webp",
  stuffed_peppers: "/dishes/stuffed_peppers.webp",
  stewed_cabbage: "/dishes/stewed_cabbage.webp",
  liver_stew: "/dishes/liver_stew.webp",
  julienne: "/dishes/julienne.webp",
  savory_pie: "/dishes/savory_pie.webp",
  pasta_carbonara: "/dishes/pasta_carbonara.webp",
  pasta_seafood: "/dishes/pasta_seafood.webp",
  vinegret: "/dishes/vinegret.webp",
  caesar_salad: "/dishes/caesar_salad.webp",
  beetroot_salad: "/dishes/beetroot_salad.webp",
  cabbage_salad: "/dishes/cabbage_salad.webp",
  vareniki_dish: "/dishes/vareniki_dish.webp",
  fried_pelmeni: "/dishes/fried_pelmeni.webp",
  milk_porridge: "/dishes/milk_porridge.webp",
  baked_potatoes: "/dishes/baked_potatoes.webp",
  stewed_potatoes: "/dishes/stewed_potatoes.webp",
  pilaf_meat: "/dishes/pilaf_meat.webp",
  eggplant_skillet: "/dishes/eggplant_skillet.webp",
  veg_caviar: "/dishes/veg_caviar.webp",
  baked_fish: "/dishes/baked_fish.webp",
  chicken_veg_skillet: "/dishes/chicken_veg_skillet.webp",
  fruit_oladyi: "/dishes/fruit_oladyi.webp",
  bruschetta_tomato: "/dishes/bruschetta_tomato.webp",
  // 6 honest neutral category fallbacks (no false ingredients)
  fallback_hot: "/dishes/fallback_hot.webp",
  fallback_soup: "/dishes/fallback_soup.webp",
  fallback_bake: "/dishes/fallback_bake.webp",
  fallback_salad: "/dishes/fallback_salad.webp",
  fallback_breakfast: "/dishes/fallback_breakfast.webp",
  fallback_snack: "/dishes/fallback_snack.webp",
};

const CATEGORY_FALLBACK_KEY: Record<DishCategory, DishFallbackKey> = {
  breakfast: "fallback_breakfast",
  soup: "fallback_soup",
  hot: "fallback_hot",
  pasta: "fallback_hot",
  salad: "fallback_salad",
  bake: "fallback_bake",
  snack: "fallback_snack",
};

interface DishArtworkMeta {
  hasMeat?: boolean;
  hasSeafood?: boolean;
  hasEggs?: boolean;
  isSweet?: boolean;
}

interface DishTagProfile {
  forms: DishFormId[];
  proteins?: DishProteinId[];
  bases?: DishBaseId[];
  styles?: DishStyleId[];
}

interface DishArchetypeRule {
  key: DishArchetypeKey;
  specificity: number;
  titlePatterns: RegExp[];
  requires?: RegExp[];
  forbids?: RegExp[];
  forbidsTitle?: RegExp[];
  allowedCategories?: DishCategory[];
  artwork?: DishArtworkMeta;
  tags: DishTagProfile;
}

const MEAT_INGREDIENT_RX =
  /куриц|курин(?!.*яйц)|индейк|индюш|говядин|свинин|баранин|телятин|утк|(?<![а-я])мяс|(?<!(?:овощн|соев|рыбн)[а-я]*\s+)фарш|колбас|сосиск|сардельк|ветчин|бекон|грудинк|карбонад|печен[ьи](?!.*треск)|тушенк|пельмен/i;

const SAVORY_INGREDIENT_RX =
  /куриц|курин(?!.*яйц)|индейк|говядин|свинин|фарш|колбас|сосиск|ветчин|бекон|печен[ьи]|рыб|лосос|семг|треск|минта|креветк|капуст|картоф|лук\s+репчат|чеснок|шампиньон|гриб|солен.*огур|томатн.*паст/i;

const ARCHETYPE_RULES: DishArchetypeRule[] = [
  // ======================== SOUPS (9) ========================
  {
    key: "borscht",
    specificity: 38,
    titlePatterns: [/борщ/i, /свекольн/i],
    requires: [/свекл/i],
    allowedCategories: ["soup"],
    tags: { forms: ["soup"], proteins: ["none", "red_meat", "chicken"], bases: ["cabbage", "vegetables", "potato"], styles: ["tomato_red", "classic"] },
  },
  {
    key: "okroshka",
    specificity: 38,
    titlePatterns: [/окрошк/i, /холодн.*суп/i, /свекольник/i],
    allowedCategories: ["soup"],
    tags: { forms: ["soup"], proteins: ["none", "sausage_ham", "eggs"], bases: ["vegetables", "potato"], styles: ["cold_fresh"] },
  },
  {
    key: "solyanka",
    specificity: 36,
    titlePatterns: [/солянк/i, /рассольник/i],
    allowedCategories: ["soup"],
    artwork: { hasMeat: true },
    tags: { forms: ["soup"], proteins: ["sausage_ham", "red_meat"], styles: ["tomato_red", "classic"] },
  },
  {
    key: "cheese_soup",
    specificity: 36,
    titlePatterns: [/сырн.*суп/i, /суп.*сыр/i, /суп.*плавлен/i],
    requires: [/сыр|сливк/i],
    allowedCategories: ["soup"],
    tags: { forms: ["soup"], proteins: ["none", "chicken"], bases: ["potato", "vegetables"], styles: ["creamy_cheesy"] },
  },
  {
    key: "mushroom_soup",
    specificity: 36,
    titlePatterns: [/грибн.*суп/i, /суп.*(гриб|шампиньон)/i],
    requires: [/шампиньон|гриб/i],
    allowedCategories: ["soup"],
    tags: { forms: ["soup"], proteins: ["none"], bases: ["mushrooms", "potato"], styles: ["classic", "creamy_cheesy"] },
  },
  {
    key: "legume_soup",
    specificity: 36,
    titlePatterns: [/(чечевичн|горохов|фасолев).*суп/i, /суп.*(чечевиц|горох|фасол|нут)/i],
    requires: [/чечевиц|горох|фасол|нут/i],
    allowedCategories: ["soup"],
    tags: { forms: ["soup"], proteins: ["none"], bases: ["legumes"], styles: ["classic", "tomato_red"] },
  },
  {
    key: "cream_soup",
    specificity: 34,
    titlePatterns: [/крем-суп/i, /крем\s+суп/i, /суп-пюре/i, /суп\s+пюре/i, /пюре.*суп/i, /тыквенн.*суп/i],
    allowedCategories: ["soup"],
    tags: { forms: ["soup"], proteins: ["none"], bases: ["vegetables", "mushrooms", "potato"], styles: ["creamy_cheesy"] },
  },
  {
    key: "fish_soup",
    specificity: 36,
    titlePatterns: [/(?<![а-я])уха(?![а-я])/i, /рыбн.*суп/i, /суп.*(рыб|треск|минта|лосос|семг|форел)/i],
    requires: [/рыб|треск|минта|лосос|семг|форел/i],
    allowedCategories: ["soup"],
    artwork: { hasSeafood: true },
    tags: { forms: ["soup"], proteins: ["fish_white", "fish_red", "seafood"], bases: ["potato"], styles: ["classic"] },
  },
  {
    key: "chicken_soup",
    specificity: 32,
    titlePatterns: [/курин.*суп/i, /суп.*кури/i, /суп.*лапш/i, /бульон.*кури/i, /суп.*индей/i],
    requires: [/кури|индей/i],
    allowedCategories: ["soup"],
    artwork: { hasMeat: true },
    tags: { forms: ["soup"], proteins: ["chicken"], bases: ["noodles", "potato", "vegetables"], styles: ["classic"] },
  },
  {
    key: "veg_soup",
    specificity: 16,
    titlePatterns: [/(?<![а-я])суп/i, /(?<![а-я])щи(?![а-я])/i, /похлебк/i],
    forbidsTitle: [/окрошк/i],
    allowedCategories: ["soup"],
    tags: { forms: ["soup"], proteins: ["none"], bases: ["cabbage", "vegetables", "potato"], styles: ["classic"] },
  },

  // ======================== BAKES, PIES & PIZZA (7) ========================
  {
    key: "pan_pizza",
    specificity: 38,
    titlePatterns: [/пицц/i, /мини-пицц/i],
    tags: { forms: ["bake_pie", "skillet_stew"], proteins: ["none", "sausage_ham", "chicken"], bases: ["bread_lavash", "oatmeal_flour"], styles: ["baked_crust", "tomato_red", "creamy_cheesy"] },
  },
  {
    key: "julienne",
    specificity: 38,
    titlePatterns: [/жульен/i, /жюльен/i],
    requires: [/шампиньон|гриб/i],
    tags: { forms: ["bake_pie", "skillet_stew"], proteins: ["chicken", "none"], bases: ["mushrooms"], styles: ["creamy_cheesy", "baked_crust"] },
  },
  {
    key: "casserole",
    specificity: 36,
    titlePatterns: [/творожн.*запекан/i, /запекан.*творог/i, /запеканк/i],
    requires: [/творог/i],
    forbids: [/картоф|куриц|курин(?!.*яйц)|свинин|говядин|фарш|рыб|колбас|сосиск|макарон|капуст|кабач/i],
    artwork: { isSweet: true },
    tags: { forms: ["bake_pie"], proteins: ["cottage_cheese"], bases: ["berries_fruit", "none"], styles: ["sweet", "baked_crust"] },
  },
  {
    key: "apple_pie",
    specificity: 36,
    titlePatterns: [/шарлотк/i, /яблочн.*пирог/i, /пирог.*яблок/i, /запечен.*яблок/i, /фарширов.*яблок/i],
    requires: [/яблок/i],
    forbids: [/капуст|куриц|курин(?!.*яйц)|мяс|фарш|рыб|гриб|картоф|колбас|сосиск|лук/i],
    artwork: { isSweet: true },
    tags: { forms: ["bake_pie"], proteins: ["none"], bases: ["berries_fruit", "oatmeal_flour"], styles: ["sweet", "baked_crust"] },
  },
  {
    key: "savory_pie",
    specificity: 34,
    titlePatterns: [/пирог/i, /киш(?![а-я])/i, /галет/i, /заливн.*пирог/i],
    forbids: [/яблок|ягод|вишн|клубник|банан|шарлотк/i],
    tags: { forms: ["bake_pie"], proteins: ["none", "chicken", "red_meat", "fish_white", "eggs"], bases: ["cabbage", "oatmeal_flour", "potato", "mushrooms"], styles: ["baked_crust", "classic"] },
  },
  {
    key: "baked_meat_cheese",
    specificity: 34,
    titlePatterns: [
      /(куриц|курин|индейк|свинин|говядин|филе|мяс|бедр|голен).*(под сыром|в духовке|запеч)/i,
      /запечен.*(куриц|курин|индейк|свинин|мяс|бедр|голен)/i,
    ],
    requires: [/кури|индей|свинин|говядин|фарш/i],
    artwork: { hasMeat: true },
    tags: { forms: ["bake_pie"], proteins: ["chicken", "red_meat"], bases: ["potato", "vegetables", "none"], styles: ["baked_crust", "creamy_cheesy"] },
  },
  {
    key: "potato_gratin",
    specificity: 28,
    titlePatterns: [/гратен/i, /запечен.*(картоф|макарон|рис|овощ|капуст|кабач|цветн|брокколи)/i, /запеканк/i],
    forbids: [/творог/i, /творожн/i, /банан/i, /ягод/i, /яблок/i],
    tags: { forms: ["bake_pie"], proteins: ["none", "eggs"], bases: ["potato", "vegetables", "pasta", "cabbage"], styles: ["baked_crust", "creamy_cheesy"] },
  },

  // ======================== BREAKFASTS & EGGS (13) ========================
  {
    key: "syrniki",
    specificity: 38,
    titlePatterns: [/сырник/i, /творожник/i],
    requires: [/творог/i],
    forbids: [/куриц|свинин|говядин|фарш|рыб|колбас|сосиск/i],
    artwork: { isSweet: true },
    tags: { forms: ["pancake_fritter"], proteins: ["cottage_cheese"], bases: ["oatmeal_flour", "none"], styles: ["sweet", "classic"] },
  },
  {
    key: "shakshuka",
    specificity: 36,
    titlePatterns: [/шакшук/i, /яичниц.*томат/i, /яичниц.*помидор/i, /яйц.*томатн.*соус/i],
    requires: [/яйц/i],
    artwork: { hasEggs: true },
    tags: { forms: ["eggs_dish"], proteins: ["eggs"], bases: ["vegetables"], styles: ["tomato_red"] },
  },
  {
    key: "fried_eggs",
    specificity: 28,
    titlePatterns: [/яичниц.*(ветчин|бекон|колбас|сосис)/i, /глазунь.*(ветчин|бекон|колбас|сосис)/i, /яичниц/i, /глазунь/i],
    requires: [/яйц/i],
    artwork: { hasEggs: true, hasMeat: true },
    tags: { forms: ["eggs_dish"], proteins: ["sausage_ham", "eggs"], bases: ["none"], styles: ["classic"] },
  },
  {
    key: "fried_eggs_plain",
    specificity: 30,
    titlePatterns: [/яичниц/i, /глазунь/i, /яйц.*сковород/i],
    requires: [/яйц/i],
    forbids: [/ветчин|бекон|колбас|сосис/i],
    artwork: { hasEggs: true },
    tags: { forms: ["eggs_dish"], proteins: ["eggs", "none"], bases: ["none", "vegetables"], styles: ["classic"] },
  },
  {
    key: "omelette",
    specificity: 34,
    titlePatterns: [/омлет/i, /скрэмбл/i, /фриттат/i, /яичн.*болтунь/i],
    requires: [/яйц/i],
    artwork: { hasEggs: true },
    tags: { forms: ["eggs_dish"], proteins: ["eggs"], bases: ["none", "vegetables"], styles: ["creamy_cheesy", "classic"] },
  },
  {
    key: "oatmeal",
    specificity: 34,
    titlePatterns: [/овсян/i, /геркулес/i],
    requires: [/овсян|геркулес/i],
    forbids: [/мяс|куриц|тушенк|фарш/i],
    artwork: { isSweet: true },
    tags: { forms: ["porridge_grain"], proteins: ["none"], bases: ["oatmeal_flour", "berries_fruit"], styles: ["sweet", "creamy_cheesy"] },
  },
  {
    key: "milk_porridge",
    specificity: 34,
    titlePatterns: [/(рисов|пшенн|манн|кукурузн|молочн).*каш/i, /каш.*(молок|яблок|тыкв|масл)/i, /(?<![а-я])каш[аеиу]/i],
    requires: [/рис|пшен|манк|круп|молок|тыкв/i],
    forbids: [/греч/i, /мяс|куриц|тушенк|фарш/i],
    artwork: { isSweet: true },
    tags: { forms: ["porridge_grain"], proteins: ["none"], bases: ["rice_grain", "oatmeal_flour"], styles: ["sweet", "creamy_cheesy"] },
  },
  {
    key: "draniki",
    specificity: 36,
    titlePatterns: [/драник/i, /кабачков.*олад/i, /олад.*кабач/i, /овощн.*олад/i, /картофельн.*олад/i, /тыквенн.*олад/i, /морковн.*олад/i],
    requires: [/картоф|кабач|тыкв|морков/i],
    tags: { forms: ["pancake_fritter"], proteins: ["none"], bases: ["potato", "vegetables"], styles: ["classic"] },
  },
  {
    key: "fruit_oladyi",
    specificity: 34,
    titlePatterns: [/(банан|яблочн|ягодн|творожн).*олад/i, /олад.*(банан|яблок|ягод|творог)/i, /панкейк/i],
    requires: [/банан|яблок|ягод|творог|кефир|мук/i],
    forbids: [/кабач|картоф|печен|куриц|мяс|фарш|рыб|капуст|лук/i],
    artwork: { isSweet: true },
    tags: { forms: ["pancake_fritter"], proteins: ["cottage_cheese", "none"], bases: ["berries_fruit", "oatmeal_flour"], styles: ["sweet"] },
  },
  {
    key: "oladyi",
    specificity: 28,
    titlePatterns: [/олад/i, /панкейк/i],
    forbids: [/кабач|картоф|печен|куриц|курин(?!.*яйц)|мяс|фарш|рыб|капуст|тыкв|морков|лук/i],
    artwork: { isSweet: true },
    tags: { forms: ["pancake_fritter"], proteins: ["none"], bases: ["oatmeal_flour"], styles: ["sweet", "classic"] },
  },
  {
    key: "bliny",
    specificity: 34,
    titlePatterns: [/блин/i],
    forbids: [/печен|кабач|картоф/i],
    artwork: { isSweet: true },
    tags: { forms: ["pancake_fritter"], proteins: ["none"], bases: ["oatmeal_flour"], styles: ["sweet", "classic"] },
  },
  {
    key: "french_toast",
    specificity: 28,
    titlePatterns: [/гренк/i, /французск.*тост/i, /тост.*яйц/i, /яйц.*тост/i],
    forbidsTitle: [/авокадо|лосос|семг|форел|рыб/i],
    forbids: [/авокадо|лосос|семг|форел/i],
    artwork: { isSweet: true },
    tags: { forms: ["toast_wrap"], proteins: ["eggs"], bases: ["bread_lavash"], styles: ["sweet", "classic"] },
  },
  {
    key: "curd_bowl",
    specificity: 32,
    titlePatterns: [/творог.*ягод/i, /творожн.*десерт/i, /творог.*яблок/i, /творог.*банан/i, /творог.*мед/i, /ягодн.*творог/i, /творог/i],
    requires: [/творог/i],
    forbids: [/лук|чеснок|куриц|мяс|рыб|колбас/i],
    allowedCategories: ["breakfast", "snack"],
    artwork: { isSweet: true },
    tags: { forms: ["bowl_spread"], proteins: ["cottage_cheese"], bases: ["berries_fruit", "none"], styles: ["sweet", "cold_fresh"] },
  },

  // ======================== PASTA, NOODLES & DUMPLINGS (10) ========================
  {
    key: "fried_pelmeni",
    specificity: 38,
    titlePatterns: [/жарен.*пельмен/i, /пельмен.*сковород/i, /пельмен.*яйц/i, /пельмен.*сыр/i],
    requires: [/пельмен/i],
    artwork: { hasMeat: true },
    tags: { forms: ["dumplings", "skillet_stew"], proteins: ["red_meat"], bases: ["none"], styles: ["classic", "baked_crust"] },
  },
  {
    key: "vareniki_dish",
    specificity: 38,
    titlePatterns: [/вареник/i],
    requires: [/вареник/i],
    tags: { forms: ["dumplings"], proteins: ["cottage_cheese", "none"], bases: ["potato", "berries_fruit"], styles: ["classic", "sweet"] },
  },
  {
    key: "pelmeni",
    specificity: 34,
    titlePatterns: [/пельмен/i, /мант/i, /хинкал/i],
    requires: [/пельмен|мант|хинкал/i],
    artwork: { hasMeat: true },
    tags: { forms: ["dumplings"], proteins: ["red_meat", "chicken"], bases: ["none"], styles: ["classic"] },
  },
  {
    key: "wok_noodles",
    specificity: 34,
    titlePatterns: [/вок/i, /лапш.*(куриц|индейк|свинин|говядин|соев)/i, /рисов.*лапш/i, /фунчоз/i],
    requires: [/лапш|фунчоз/i],
    artwork: { hasMeat: true },
    tags: { forms: ["pasta_noodles"], proteins: ["chicken", "red_meat"], bases: ["noodles"], styles: ["classic"] },
  },
  {
    key: "wok_veg",
    specificity: 34,
    titlePatterns: [/вок.*овощ/i, /лапш.*овощ/i, /рисов.*лапш/i, /фунчоз/i, /вок/i],
    requires: [/лапш|фунчоз/i],
    forbids: [/куриц|курин|индейк|свинин|говядин|фарш|бекон|креветк/i],
    tags: { forms: ["pasta_noodles"], proteins: ["none"], bases: ["noodles", "vegetables"], styles: ["classic"] },
  },
  {
    key: "pasta_carbonara",
    specificity: 38,
    titlePatterns: [/карбонар/i, /(паст|спагетти|макарон).*бекон/i],
    requires: [/макарон|спагетти|паст/i],
    artwork: { hasMeat: true, hasEggs: true },
    tags: { forms: ["pasta_noodles"], proteins: ["sausage_ham"], bases: ["pasta"], styles: ["creamy_cheesy"] },
  },
  {
    key: "pasta_seafood",
    specificity: 38,
    titlePatterns: [/(паст|спагетти|макарон|фетучин).*(креветк|морепродукт|лосос|семг|тунц|миди|кальмар)/i],
    requires: [/креветк|морепродукт|лосос|семг|тунц|миди|кальмар/i],
    artwork: { hasSeafood: true },
    tags: { forms: ["pasta_noodles"], proteins: ["seafood", "fish_red"], bases: ["pasta"], styles: ["creamy_cheesy", "classic"] },
  },
  {
    key: "pasta_bolognese",
    specificity: 36,
    titlePatterns: [/(паст|макарон|спагетти).*(фарш|болоньез|флотск)/i, /по-флотски/i],
    requires: [/макарон|спагетти|паст/i],
    artwork: { hasMeat: true },
    tags: { forms: ["pasta_noodles"], proteins: ["red_meat"], bases: ["pasta"], styles: ["tomato_red"] },
  },
  {
    key: "pasta_cheese",
    specificity: 32,
    titlePatterns: [/(макарон|паст).*(сосис|колбас|ветчин)/i],
    requires: [/макарон|спагетти|паст/i],
    artwork: { hasMeat: true },
    tags: { forms: ["pasta_noodles"], proteins: ["sausage_ham"], bases: ["pasta"], styles: ["creamy_cheesy"] },
  },
  {
    key: "pasta_cheese_plain",
    specificity: 32,
    titlePatterns: [/(макарон|паст|спагетти).*(сыр|сливочн|сметан|яйц)/i, /запеч.*макарон/i],
    requires: [/макарон|спагетти|паст/i],
    forbids: [/сосис|колбас|ветчин|бекон|фарш|куриц|курин|мяс|креветк/i],
    tags: { forms: ["pasta_noodles"], proteins: ["none", "eggs"], bases: ["pasta"], styles: ["creamy_cheesy"] },
  },
  {
    key: "pasta",
    specificity: 22,
    titlePatterns: [/паст/i, /спагетти/i, /макарон/i, /фетучин/i],
    requires: [/макарон|спагетти|паст/i],
    tags: { forms: ["pasta_noodles"], proteins: ["none"], bases: ["pasta"], styles: ["tomato_red", "classic"] },
  },

  // ======================== SANDWICHES, LAVASH & TOASTS (7) ========================
  {
    key: "lavash_cheese",
    specificity: 34,
    titlePatterns: [/лаваш.*(сыр|творог|яйц|овощ|зелен|помидор|моцарелл)/i, /конвертик.*лаваш/i, /лаваш/i],
    requires: [/лаваш|тортиль/i],
    forbids: [/куриц|курин|индейк|мяс|фарш|ветчин|колбас|сосис|шаурм/i],
    tags: { forms: ["toast_wrap"], proteins: ["none", "eggs"], bases: ["bread_lavash"], styles: ["creamy_cheesy", "classic"] },
  },
  {
    key: "lavash_roll",
    specificity: 32,
    titlePatterns: [/лаваш/i, /шаурм/i, /ролл/i, /кесадиль/i],
    requires: [/лаваш|тортиль/i],
    artwork: { hasMeat: true },
    tags: { forms: ["toast_wrap"], proteins: ["chicken", "red_meat", "sausage_ham"], bases: ["bread_lavash"], styles: ["classic"] },
  },
  {
    key: "salmon_toast",
    specificity: 38,
    titlePatterns: [/(тост|бутерброд|брускет).*(семг|лосос|форел|рыб)/i, /(семг|лосос|форел).*(тост|бутерброд|брускет)/i],
    requires: [/семг|лосос|форел|рыб/i],
    artwork: { hasSeafood: true },
    tags: { forms: ["toast_wrap"], proteins: ["fish_red", "fish_white"], bases: ["bread_lavash"], styles: ["cold_fresh"] },
  },
  {
    key: "avocado_toast",
    specificity: 38,
    titlePatterns: [/авокадо.*(тост|хлеб|бутерброд|брускет)/i, /(тост|бутерброд|брускет).*авокадо/i],
    requires: [/авокадо/i],
    tags: { forms: ["toast_wrap"], proteins: ["none", "eggs"], bases: ["bread_lavash", "vegetables"], styles: ["cold_fresh"] },
  },
  {
    key: "bruschetta_tomato",
    specificity: 36,
    titlePatterns: [/брускет/i, /(тост|бутерброд).*(помидор|черри|томат|моцарел|фет)/i],
    requires: [/помидор|черри|томат/i],
    forbids: [/ветчин|колбас|сосис|бекон|куриц|мяс|семг|лосос/i],
    tags: { forms: ["toast_wrap"], proteins: ["none"], bases: ["bread_lavash", "vegetables"], styles: ["cold_fresh", "tomato_red"] },
  },
  {
    key: "cheese_sandwich",
    specificity: 26,
    titlePatterns: [/(горяч.*)?(бутерброд|сэндвич|тост).*сыр/i, /сырн.*(бутерброд|сэндвич|тост)/i, /бутерброд/i, /сэндвич/i, /тост/i],
    forbids: [/ветчин|колбас|сосис|бекон|куриц|мяс|авокадо|семг|лосос/i],
    tags: { forms: ["toast_wrap"], proteins: ["none"], bases: ["bread_lavash"], styles: ["creamy_cheesy", "classic"] },
  },
  {
    key: "hot_sandwich",
    specificity: 20,
    titlePatterns: [/бутерброд/i, /сэндвич/i, /тост/i],
    artwork: { hasMeat: true },
    tags: { forms: ["toast_wrap"], proteins: ["sausage_ham", "chicken"], bases: ["bread_lavash"], styles: ["creamy_cheesy", "classic"] },
  },

  // ======================== SALADS (9) ========================
  {
    key: "vinegret",
    specificity: 38,
    titlePatterns: [/винегрет/i],
    requires: [/свекл/i],
    allowedCategories: ["salad", "snack"],
    tags: { forms: ["salad"], proteins: ["none"], bases: ["vegetables", "potato"], styles: ["cold_fresh", "classic"] },
  },
  {
    key: "beetroot_salad",
    specificity: 36,
    titlePatterns: [/селедк.*под\s+шуб/i, /под\s+шуб/i, /свекольн.*салат/i, /салат.*свекл/i],
    requires: [/свекл/i],
    allowedCategories: ["salad", "snack"],
    tags: { forms: ["salad"], proteins: ["fish_white", "none"], bases: ["vegetables"], styles: ["creamy_cheesy", "cold_fresh"] },
  },
  {
    key: "caesar_salad",
    specificity: 38,
    titlePatterns: [/цезарь/i, /салат.*сухарик/i],
    allowedCategories: ["salad"],
    artwork: { hasMeat: true },
    tags: { forms: ["salad"], proteins: ["chicken"], bases: ["vegetables", "bread_lavash"], styles: ["creamy_cheesy", "cold_fresh"] },
  },
  {
    key: "greek_salad",
    specificity: 36,
    titlePatterns: [/греческ/i, /салат.*фет/i, /(огурц|помидор).*фет.*оливк/i, /фет.*оливк/i],
    requires: [/фет|брынз/i],
    tags: { forms: ["salad"], proteins: ["none"], bases: ["vegetables"], styles: ["cold_fresh"] },
  },
  {
    key: "cabbage_salad",
    specificity: 34,
    titlePatterns: [/витаминн.*салат/i, /салат.*капуст/i, /капустн.*салат/i, /коулслоу/i],
    requires: [/капуст/i],
    allowedCategories: ["salad", "snack"],
    tags: { forms: ["salad"], proteins: ["none"], bases: ["cabbage", "vegetables"], styles: ["cold_fresh"] },
  },
  {
    key: "warm_salad_veg",
    specificity: 30,
    titlePatterns: [/тепл.*салат/i, /салат.*(картоф|гриб|баклажан|кабач|шпинат|фасол|тыкв|гречк)/i],
    forbids: [/куриц|курин|индейк|мяс|ветчин|бекон|креветк|лосос|семг/i],
    allowedCategories: ["salad", "hot"],
    tags: { forms: ["salad"], proteins: ["none"], bases: ["vegetables", "potato", "mushrooms"], styles: ["classic"] },
  },
  {
    key: "warm_salad",
    specificity: 28,
    titlePatterns: [/тепл.*салат/i, /салат.*(куриц|индейк|тепл|лосос|креветк)/i],
    allowedCategories: ["salad", "hot"],
    artwork: { hasMeat: true, hasEggs: true },
    tags: { forms: ["salad"], proteins: ["chicken", "seafood", "fish_red"], bases: ["vegetables"], styles: ["classic"] },
  },
  {
    key: "mayo_salad",
    specificity: 28,
    titlePatterns: [/салат.*(майонез|крабов|тунец|тунц|ветчин|колбас|сельдь|селед|оливье|яйц|кукуруз|сметан)/i, /оливье/i],
    allowedCategories: ["salad"],
    tags: { forms: ["salad"], proteins: ["sausage_ham", "eggs", "fish_white", "seafood"], bases: ["potato", "vegetables"], styles: ["creamy_cheesy"] },
  },
  {
    key: "fresh_salad",
    specificity: 16,
    titlePatterns: [/салат/i, /боул/i, /овощн.*закуск/i],
    allowedCategories: ["salad", "snack"],
    tags: { forms: ["salad"], proteins: ["none"], bases: ["vegetables"], styles: ["cold_fresh"] },
  },

  // ======================== HOT MAINS, SIDES & SPREADS (27) ========================
  {
    key: "veg_cutlets",
    specificity: 36,
    titlePatterns: [/(овощн|грибн|морковн|капустн|картофельн|свекольн|чечевичн|кабачков).*котлет/i, /котлет.*(гриб|овощ|морков|капуст|картоф|чечевиц)/i],
    forbids: [/куриц|курин|индейк|свинин|говядин|фарш(?![а-я]*\s+(?:овощ|гриб))/i],
    tags: { forms: ["cutlets_balls"], proteins: ["none"], bases: ["mushrooms", "vegetables", "potato", "legumes"], styles: ["classic"] },
  },
  {
    key: "cutlets",
    specificity: 32,
    titlePatterns: [/котлет/i, /тефтел/i, /фрикадель/i, /биточк/i, /ежик/i],
    artwork: { hasMeat: true },
    tags: { forms: ["cutlets_balls"], proteins: ["red_meat", "chicken"], bases: ["none"], styles: ["classic"] },
  },
  {
    key: "lazy_golubtsy",
    specificity: 38,
    titlePatterns: [/голубц/i],
    requires: [/капуст/i],
    artwork: { hasMeat: true },
    tags: { forms: ["cutlets_balls", "skillet_stew"], proteins: ["red_meat", "chicken"], bases: ["cabbage", "rice_grain"], styles: ["tomato_red"] },
  },
  {
    key: "stuffed_peppers",
    specificity: 38,
    titlePatterns: [/фарширов.*перц/i, /перц.*фарширов/i, /фарширов.*(кабач|баклаж|помидор)/i],
    requires: [/перец|болгарск|кабач|баклаж/i],
    artwork: { hasMeat: true },
    tags: { forms: ["cutlets_balls", "bake_pie"], proteins: ["red_meat", "chicken"], bases: ["vegetables", "rice_grain"], styles: ["tomato_red", "baked_crust"] },
  },
  {
    key: "liver_stew",
    specificity: 38,
    titlePatterns: [/печен/i],
    requires: [/печен/i],
    artwork: { hasMeat: true },
    tags: { forms: ["skillet_stew"], proteins: ["liver"], bases: ["none", "vegetables"], styles: ["creamy_cheesy", "classic"] },
  },
  {
    key: "stewed_cabbage",
    specificity: 36,
    titlePatterns: [/тушен.*капуст/i, /капуст.*(тушен|сосис|сковород|томат|гриб|морков)/i, /бигус/i],
    requires: [/капуст/i],
    forbidsTitle: [/пирог|салат|суп|щи|борщ|голубц/i],
    tags: { forms: ["skillet_stew"], proteins: ["sausage_ham", "none"], bases: ["cabbage"], styles: ["tomato_red", "classic"] },
  },
  {
    key: "shrimp_pan",
    specificity: 36,
    titlePatterns: [/креветк/i, /кальмар/i, /миди/i],
    requires: [/креветк|кальмар|миди|морепродукт/i],
    artwork: { hasSeafood: true },
    tags: { forms: ["skillet_stew"], proteins: ["seafood"], bases: ["none"], styles: ["creamy_cheesy", "classic"] },
  },
  {
    key: "fish_salmon",
    specificity: 36,
    titlePatterns: [/лосос/i, /семг/i, /форел/i, /горбуш/i],
    requires: [/лосос|семг|форел|горбуш/i],
    artwork: { hasSeafood: true },
    tags: { forms: ["skillet_stew", "bake_pie"], proteins: ["fish_red"], bases: ["none", "vegetables"], styles: ["classic", "baked_crust"] },
  },
  {
    key: "baked_fish",
    specificity: 34,
    titlePatterns: [/(рыб|треск|минта|хек|судак).*(шуб|духовк|запеч|овощ|морков.*лук|сыр)/i, /запечен.*(рыб|треск|минта)/i],
    requires: [/треск|минта|рыб|хек|судак|скумбр/i],
    artwork: { hasSeafood: true },
    tags: { forms: ["bake_pie", "skillet_stew"], proteins: ["fish_white"], bases: ["vegetables", "potato"], styles: ["baked_crust", "creamy_cheesy"] },
  },
  {
    key: "fish_white",
    specificity: 28,
    titlePatterns: [/треск/i, /минтай/i, /(?<![а-я])рыб/i, /селедк/i, /хек/i, /судак/i],
    requires: [/треск|минта|рыб|селед|тунец|хек|судак|скумбр/i],
    artwork: { hasSeafood: true },
    tags: { forms: ["skillet_stew"], proteins: ["fish_white"], bases: ["none"], styles: ["creamy_cheesy", "classic"] },
  },
  {
    key: "sausages_pan",
    specificity: 22,
    titlePatterns: [/сосиск/i, /колбаск/i, /сардельк/i],
    requires: [/сосиск|колбас|сардельк/i],
    artwork: { hasMeat: true },
    tags: { forms: ["skillet_stew"], proteins: ["sausage_ham"], bases: ["none"], styles: ["classic"] },
  },
  {
    key: "mashed_potatoes",
    specificity: 36,
    titlePatterns: [/пюре/i],
    requires: [/картоф/i],
    forbidsTitle: [/суп/i],
    tags: { forms: ["porridge_grain", "skillet_stew"], proteins: ["none"], bases: ["potato"], styles: ["creamy_cheesy", "classic"] },
  },
  {
    key: "baked_potatoes",
    specificity: 34,
    titlePatterns: [/картоф.*по-деревенски/i, /запечен.*картоф/i, /картоф.*духовк/i, /картофельн.*дольк/i],
    requires: [/картоф/i],
    forbidsTitle: [/запеканк|гратен/i],
    tags: { forms: ["bake_pie"], proteins: ["none"], bases: ["potato"], styles: ["baked_crust"] },
  },
  {
    key: "stewed_potatoes",
    specificity: 32,
    titlePatterns: [/тушен.*карто/i, /картоф.*(тушен|сливк|сметан|соус|куриц|мяс|гриб.*слив)/i, /жаркое.*карто/i],
    requires: [/картоф/i],
    tags: { forms: ["skillet_stew"], proteins: ["chicken", "red_meat", "none"], bases: ["potato", "mushrooms"], styles: ["creamy_cheesy", "classic"] },
  },
  {
    key: "fried_potatoes",
    specificity: 28,
    titlePatterns: [/жарен.*карто/i, /картоф.*(сковород|лук|шампиньон|гриб|укроп|яйц|солен|зелен|селед)/i, /^картофель/i],
    requires: [/картоф/i],
    tags: { forms: ["skillet_stew"], proteins: ["none"], bases: ["potato", "mushrooms"], styles: ["classic"] },
  },
  {
    key: "buckwheat_mushrooms",
    specificity: 34,
    titlePatterns: [/гречк.*(гриб|шампиньон|овощ|черри|лук|морков|укроп|зелен)/i, /гречнев.*(каш|гарнир|овощ|гриб)/i, /гречк/i],
    requires: [/греч/i],
    forbids: [/куриц|курин|индейк|мяс|говядин|свинин|фарш|тушенк|сосис|печен/i],
    tags: { forms: ["porridge_grain"], proteins: ["none"], bases: ["buckwheat", "mushrooms", "vegetables"], styles: ["classic"] },
  },
  {
    key: "buckwheat",
    specificity: 32,
    titlePatterns: [/гречк/i, /гречнев/i],
    requires: [/греч/i],
    artwork: { hasMeat: true },
    tags: { forms: ["porridge_grain", "skillet_stew"], proteins: ["chicken", "red_meat"], bases: ["buckwheat"], styles: ["classic"] },
  },
  {
    key: "pilaf_meat",
    specificity: 36,
    titlePatterns: [/плов/i, /рис.*(говядин|свинин|баранин|фарш|тушенк)/i],
    requires: [/рис|булгур|перлов/i],
    artwork: { hasMeat: true },
    tags: { forms: ["porridge_grain", "skillet_stew"], proteins: ["red_meat"], bases: ["rice_grain"], styles: ["classic"] },
  },
  {
    key: "rice_veg",
    specificity: 32,
    titlePatterns: [/(?<![а-я])рис.*(овощ|брокколи|гриб|горош|кукуруз|перец|чеснок|лимон)/i, /булгур.*овощ/i, /ризотто/i, /булгур/i, /кускус/i, /(?<![а-я])рис(?:а|у|ом|е)?(?![а-я])/i],
    requires: [/рис|булгур|кускус|перлов|киноа/i],
    forbids: [/куриц|курин|индейк|говядин|свинин|фарш|мяс|тушенк|сосис|креветк/i],
    tags: { forms: ["porridge_grain"], proteins: ["none"], bases: ["rice_grain", "vegetables"], styles: ["classic", "creamy_cheesy"] },
  },
  {
    key: "rice_dish",
    specificity: 28,
    titlePatterns: [/(?<![а-я])рис(?:а|у|ом|е)?(?![а-я])/i, /ризотто/i, /булгур/i, /кускус/i],
    requires: [/рис|булгур|кускус|перлов/i],
    artwork: { hasMeat: true },
    tags: { forms: ["porridge_grain", "skillet_stew"], proteins: ["chicken", "red_meat"], bases: ["rice_grain"], styles: ["classic"] },
  },
  {
    key: "mushrooms_cream",
    specificity: 34,
    titlePatterns: [/(шампиньон|гриб).*(слив|сметан|соус|сковород|сыр)/i, /(слив|сметан).*(шампиньон|гриб)/i],
    requires: [/шампиньон|гриб/i],
    tags: { forms: ["skillet_stew"], proteins: ["none"], bases: ["mushrooms"], styles: ["creamy_cheesy"] },
  },
  {
    key: "creamy_chicken",
    specificity: 32,
    titlePatterns: [/(куриц|курин|индейк).*(слив|сметан|молочн|соус|сыр)/i, /(слив|сметан).*(куриц|курин|индейк)/i],
    requires: [/кури|индей/i],
    forbidsTitle: [/печен/i],
    artwork: { hasMeat: true },
    tags: { forms: ["skillet_stew"], proteins: ["chicken"], bases: ["none"], styles: ["creamy_cheesy"] },
  },
  {
    key: "chicken_veg_skillet",
    specificity: 28,
    titlePatterns: [/(куриц|курин|индейк).*(овощ|брокколи|кабач|перец|помидор|моцарел|сыр)/i, /тепл.*куриц/i],
    requires: [/кури|индей/i],
    forbidsTitle: [/печен|пирог|суп|^салат|тепл.*салат/i],
    artwork: { hasMeat: true },
    tags: { forms: ["skillet_stew"], proteins: ["chicken"], bases: ["vegetables"], styles: ["classic", "creamy_cheesy"] },
  },
  {
    key: "fried_chicken",
    specificity: 20,
    titlePatterns: [/куриц/i, /курин/i, /индейк/i],
    requires: [/кури|индей/i],
    forbidsTitle: [/печен|пирог|суп|^салат|тепл.*салат/i],
    artwork: { hasMeat: true },
    tags: { forms: ["skillet_stew"], proteins: ["chicken"], bases: ["none"], styles: ["classic"] },
  },
  {
    key: "meat_stew",
    specificity: 26,
    titlePatterns: [/говядин/i, /свинин/i, /фарш/i, /жаркое/i, /гуляш/i, /тушенк/i, /бекон/i, /поджарк/i],
    requires: [/говядин|свинин|фарш|тушенк|бекон|баранин/i],
    artwork: { hasMeat: true },
    tags: { forms: ["skillet_stew"], proteins: ["red_meat"], bases: ["none", "potato", "vegetables"], styles: ["tomato_red", "classic"] },
  },
  {
    key: "veg_caviar",
    specificity: 36,
    titlePatterns: [/овощн.*икр/i, /(кабачков|баклажанн).*икр/i, /икр.*(баклажан|кабач)/i, /намазк/i, /хумус/i],
    requires: [/баклажан|кабач|нут|помидор|перец/i],
    tags: { forms: ["bowl_spread"], proteins: ["none"], bases: ["vegetables", "legumes"], styles: ["cold_fresh", "tomato_red"] },
  },
  {
    key: "eggplant_skillet",
    specificity: 32,
    titlePatterns: [/баклажан.*(сковород|сыр|фет|помидор|чеснок)/i, /кабач.*(сковород|сыр|чеснок|помидор)/i, /овощ.*(фет|оливк|сковород)/i],
    requires: [/баклажан|кабач|помидор|оливк/i],
    forbidsTitle: [/икр|пирог|салат|суп/i],
    tags: { forms: ["skillet_stew"], proteins: ["none"], bases: ["vegetables"], styles: ["classic", "tomato_red"] },
  },
  {
    key: "veg_ragout",
    specificity: 24,
    titlePatterns: [
      /рагу/i,
      /тушен.*(овощ|кабач|баклаж|фасол|чечевиц|тыкв)/i,
      /баклажан/i,
      /кабач/i,
      /фасол/i,
      /чечевиц/i,
      /овощ.*сковород/i,
      /тепл.*помидор/i,
      /цветн.*капуст/i,
    ],
    forbidsTitle: [/пирог|салат|суп/i],
    tags: { forms: ["skillet_stew"], proteins: ["none"], bases: ["vegetables", "legumes"], styles: ["classic", "tomato_red"] },
  },
];

const RULES_BY_KEY = new Map<DishArchetypeKey, DishArchetypeRule>(
  ARCHETYPE_RULES.map((r) => [r.key, r])
);

const INCOMPATIBLE_FORM_GROUPS: ReadonlyArray<ReadonlySet<DishFormId>> = [
  new Set(["soup"]),
  new Set(["salad"]),
  new Set(["dumplings"]),
  new Set(["pancake_fritter"]),
  new Set(["toast_wrap"]),
];

function formsConflict(llmForm: DishFormId, ruleForms: DishFormId[]): boolean {
  if (ruleForms.includes(llmForm)) return false;
  for (const grp of INCOMPATIBLE_FORM_GROUPS) {
    const llmIn = grp.has(llmForm);
    const ruleIn = ruleForms.some((f) => grp.has(f));
    if (llmIn !== ruleIn) return true;
  }
  return false;
}

function normRu(s: string): string {
  return (s || "").toLowerCase().replace(/ё/g, "е").trim();
}

function passesAntiLieGuard(
  rule: DishArchetypeRule,
  ingList: string[],
  ingText: string,
  titleNorm: string,
  category: DishCategory,
  allergens: AllergenId[]
): boolean {
  if (rule.allowedCategories && !rule.allowedCategories.includes(category)) {
    return false;
  }

  // Strict allergen visual guard: NEVER depict meat on vegetarian dishes, fish on seafood-free dishes, etc.
  if (allergens.includes("meat") && rule.artwork?.hasMeat) {
    return false;
  }
  if (allergens.includes("seafood") && rule.artwork?.hasSeafood) {
    return false;
  }
  if (allergens.includes("eggs") && rule.artwork?.hasEggs) {
    return false;
  }

  const checkCorpus = ingText || titleNorm;
  if (rule.requires && !rule.requires.some((rx) => rx.test(checkCorpus))) {
    return false;
  }

  if (rule.forbidsTitle && rule.forbidsTitle.some((rx) => rx.test(titleNorm))) {
    return false;
  }

  if (rule.forbids) {
    for (const rx of rule.forbids) {
      if (rx.test(titleNorm)) return false;
      if (ingList.some((ing) => rx.test(ing))) return false;
    }
  }

  return true;
}

export interface DishImageResolution {
  imageKey: DishImageKey;
  imageUrl: string;
  matchType: "exact" | "archetype" | "fallback";
}

export interface DishImageResolveOptions {
  usedKeys?: Set<DishImageKey>;
  allergens?: AllergenId[];
  visualTags?: DishVisualTags | null;
}

/**
 * Resolves a DEC-007 v3 dish image (Variant B tag-based matcher):
 *  1) Weighted scoring combining title patterns, LLM `visual_tags` (form/protein/base/style), and optional legacy `image_key`
 *  2) Anti-lie guard on ingredients, title, and user allergen stop-list (0 meat visuals for vegetarians)
 *  3) Anti-duplicate selection within a single 5-recipe response (call AFTER sorting by coverage!)
 *  4) Honest neutral category fallback if no valid unique archetype fits
 */
export function resolveDishImage(
  imageKey: DishImageKey | null | undefined,
  title: string,
  category: DishCategory,
  ingredientNames: string[] = [],
  usedKeysOrOptions?: Set<DishImageKey> | DishImageResolveOptions
): DishImageResolution {
  const usedKeys =
    usedKeysOrOptions instanceof Set
      ? usedKeysOrOptions
      : usedKeysOrOptions?.usedKeys;
  const allergens =
    usedKeysOrOptions instanceof Set
      ? []
      : usedKeysOrOptions?.allergens ?? [];
  const visualTags =
    usedKeysOrOptions instanceof Set
      ? null
      : usedKeysOrOptions?.visualTags ?? null;

  const titleNorm = normRu(title);
  const ingList = ingredientNames.map(normRu).filter(Boolean);
  const ingText = ingList.join(" | ");

  const recipeHasMeat =
    ingList.length > 0
      ? ingList.some((i) => MEAT_INGREDIENT_RX.test(i))
      : MEAT_INGREDIENT_RX.test(titleNorm);

  const recipeLooksSavory =
    ingList.length > 0
      ? ingList.some((i) => SAVORY_INGREDIENT_RX.test(i))
      : SAVORY_INGREDIENT_RX.test(titleNorm);

  const validLlmKey =
    imageKey && imageKey in DISH_IMAGE_PATHS && !imageKey.startsWith("fallback_")
      ? (imageKey as DishArchetypeKey)
      : null;

  const scored: Array<{
    key: DishArchetypeKey;
    matchType: "exact" | "archetype";
    score: number;
  }> = [];

  for (const rule of ARCHETYPE_RULES) {
    if (!passesAntiLieGuard(rule, ingList, ingText, titleNorm, category, allergens)) {
      continue;
    }

    const titleHit = rule.titlePatterns.some((rx) => rx.test(titleNorm));
    const llmKeyHit = validLlmKey === rule.key;

    let tagScore = 0;
    let formMatched = false;
    if (visualTags) {
      if (rule.tags.forms.includes(visualTags.form)) {
        tagScore += 20;
        formMatched = true;
      } else if (formsConflict(visualTags.form, rule.tags.forms)) {
        tagScore -= 24;
      }

      if (rule.tags.proteins?.includes(visualTags.main_protein)) {
        tagScore += 16;
      } else if (visualTags.main_protein === "none" && rule.artwork?.hasMeat) {
        tagScore -= 16;
      }

      if (visualTags.main_base !== "none" && rule.tags.bases?.includes(visualTags.main_base)) {
        tagScore += 12;
      }

      if (rule.tags.styles?.includes(visualTags.style)) {
        tagScore += visualTags.style === "classic" ? 6 : 12;
      }
    }

    // Require either a title match, a legacy LLM key match, or a strong tag match (form + protein/base)
    const strongTagHit = Boolean(visualTags && formMatched && tagScore >= 32);
    if (!titleHit && !llmKeyHit && !strongTagHit) {
      continue;
    }

    const meatMismatch = Boolean(rule.artwork?.hasMeat && ingList.length > 0 && !recipeHasMeat);
    const sweetMismatch = Boolean(rule.artwork?.isSweet && recipeLooksSavory);

    let score = 0;
    if (titleHit) score += rule.specificity;
    if (visualTags) score += tagScore;
    if (llmKeyHit) score += meatMismatch ? 10 : 26;
    if (meatMismatch) score -= 34;
    if (sweetMismatch) score -= 28;

    // Guard against weak negative tag-only scores slipping in
    if (!titleHit && !llmKeyHit && score < 16) continue;

    const matchType: "exact" | "archetype" =
      llmKeyHit || (titleHit && formMatched) || tagScore >= 36 ? "exact" : "archetype";

    scored.push({ key: rule.key, matchType, score });
  }

  if (validLlmKey && !RULES_BY_KEY.has(validLlmKey)) {
    scored.push({ key: validLlmKey, matchType: "exact", score: 26 });
  }

  scored.sort((a, b) => b.score - a.score);

  for (const cand of scored) {
    if (!usedKeys || !usedKeys.has(cand.key)) {
      usedKeys?.add(cand.key);
      return {
        imageKey: cand.key,
        imageUrl: DISH_IMAGE_PATHS[cand.key],
        matchType: cand.matchType,
      };
    }
  }

  const fallbackKey = CATEGORY_FALLBACK_KEY[category] ?? "fallback_hot";
  if (!usedKeys || !usedKeys.has(fallbackKey)) {
    usedKeys?.add(fallbackKey);
    return {
      imageKey: fallbackKey,
      imageUrl: DISH_IMAGE_PATHS[fallbackKey],
      matchType: "fallback",
    };
  }

  if (scored[0]) {
    return {
      imageKey: scored[0].key,
      imageUrl: DISH_IMAGE_PATHS[scored[0].key],
      matchType: scored[0].matchType,
    };
  }

  return {
    imageKey: fallbackKey,
    imageUrl: DISH_IMAGE_PATHS[fallbackKey],
    matchType: "fallback",
  };
}
