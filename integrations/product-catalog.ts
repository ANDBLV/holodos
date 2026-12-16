import type { ProductCategoryId } from "./schemas";

/**
 * Layer 1 Visual Taxonomy: 163 canonical Russian fridge/pantry products + 16 strict category fallbacks (179 WebP total).
 * Uses priority-tiered scoring + order-independent compound matching (`allOf`) + anti-false-positive guards (`forbids`)
 * and automatic category inference for long-tail items when no VLM category hint is present.
 * Served statically from /products/*.webp (160x160 px, ~2-4 KB each, 0 ms / 0 RUB runtime).
 */
export interface ProductVisualMatch {
  key: string;
  category: ProductCategoryId;
  categoryLabelRu: string;
  imageUrl: string;
  matchType: "exact" | "category";
}

export const PRODUCT_CATEGORY_LABELS_RU: Record<ProductCategoryId, string> = {
  dairy: "Молочное",
  fermented: "Кисломолочное",
  cheese: "Сыры",
  eggs: "Яйца",
  poultry: "Птица",
  meat: "Мясо",
  sausages: "Колбасы и сосиски",
  seafood: "Рыба и морепродукты",
  vegetables: "Овощи",
  roots: "Корнеплоды и лук",
  greens: "Зелень",
  mushrooms: "Грибы",
  fruits: "Фрукты и ягоды",
  grocery: "Крупы и бакалея",
  bakery: "Хлеб и выпечка",
  sauces_jars: "Соусы, масла и банки",
};

interface ProductRule {
  key: string;
  category: ProductCategoryId;
  /**
   * Priority tier:
   *  40-42 = processed/form overrides that change the visual completely (minced_meat, pickles, ketchup, jam, condensed_milk, sauerkraut, cookies, broth, ...)
   *  35-38 = specific single products & variants (mozzarella, feta, ham, salami, pear, orange, corn, green_peas, ...)
   *  25-30 = broader standard products (hard_cheese, chicken_fillet, tomato, cucumber, white_fish, ...)
   */
  priority?: number;
  /** Specific patterns (full rule priority). */
  patterns?: RegExp[];
  /** Order-independent compound rules: every regex in an inner array must match (+15 specificity bonus). */
  allOf?: RegExp[][];
  /** Broad catch-all patterns (evaluated at low priority=10 so any specific rule wins). */
  broadPatterns?: RegExp[];
  /** Anti-false-positive guards: if any matches normalized text, this rule cannot match. */
  forbids?: RegExp[];
}

export const PRODUCT_VISUAL_RULES: ProductRule[] = [
  // ======================== DAIRY, FERMENTED, CHEESE & EGGS (19) ========================
  {
    key: "quail_eggs",
    category: "eggs",
    priority: 40,
    allOf: [[/яйц|яич/i, /перепел/i]],
    patterns: [/перепелин/i],
  },
  {
    key: "eggs",
    category: "eggs",
    priority: 35,
    patterns: [/яйц/i, /яич/i, /желт[оа]к/i, /бел[оа]к\s+я/i],
    forbids: [/перепел/i, /баклажан/i, /лапш/i],
  },
  {
    key: "plant_milk",
    category: "dairy",
    priority: 38,
    allOf: [[/молок/i, /(кокосов|овсян|миндальн|соев|рисов|фундучн|растительн|гречнев)/i]],
    patterns: [/немолок/i],
    forbids: [/сгущен/i],
  },
  {
    key: "ryazhenka",
    category: "fermented",
    priority: 36,
    allOf: [[/молок/i, /топлен/i]],
    patterns: [/ряженк/i, /варенец/i],
  },
  {
    key: "milk",
    category: "dairy",
    priority: 30,
    patterns: [/молок/i],
    forbids: [/сгущен/i, /шоколад/i, /сосис/i, /колбас/i, /кокосов/i, /овсян/i, /миндальн/i, /соев/i, /рисов/i, /фундучн/i, /растительн/i, /топлен/i],
  },
  {
    key: "cream",
    category: "dairy",
    priority: 30,
    patterns: [/сливк/i],
    forbids: [/сыр/i, /масл/i],
  },
  {
    key: "butter",
    category: "dairy",
    priority: 40,
    allOf: [[/масл/i, /(сливочн|топлен|гхи)/i]],
    patterns: [/(?<![а-я])гхи(?![а-я])/i],
  },
  {
    key: "sour_cream",
    category: "fermented",
    priority: 30,
    patterns: [/сметан/i],
  },
  {
    key: "curd_bar",
    category: "fermented",
    priority: 42,
    patterns: [/сырок/i, /сырк[аиоу]/i],
  },
  {
    key: "cottage_cheese",
    category: "fermented",
    priority: 30,
    patterns: [/творог/i, /творожн/i],
    forbids: [/(?<![а-я])сыр(?![а-я]|ник)/i, /сырок/i, /сырк[аиоу]/i],
  },
  {
    key: "yogurt",
    category: "fermented",
    priority: 30,
    patterns: [/йогурт/i],
  },
  {
    key: "kefir",
    category: "fermented",
    priority: 30,
    patterns: [/кефир/i, /простокваш/i, /айран/i, /бифидок/i, /(?<![а-я])тан(?![а-я])/i, /мацони/i],
  },
  {
    key: "mozzarella",
    category: "cheese",
    priority: 38,
    patterns: [/моцарел/i, /страчател/i, /буррат/i],
  },
  {
    key: "feta",
    category: "cheese",
    priority: 38,
    patterns: [/(?<![а-я])фет[ауые](?![а-я])/i, /брынз/i, /сиртак/i],
  },
  {
    key: "cream_cheese",
    category: "cheese",
    priority: 38,
    allOf: [[/(?<![а-я])сыр(?![а-я]|ок|ник)/i, /(творожн|сливочн|крем)/i]],
    patterns: [/филадельф/i, /маскарпоне/i, /рикотт/i, /альметт/i],
    forbids: [/сырок/i, /сырк[аиоу]/i, /сырник/i, /соус/i],
  },
  {
    key: "processed_cheese",
    category: "cheese",
    priority: 38,
    allOf: [[/(?<![а-я])сыр(?![а-я]|ок|ник)/i, /плавлен/i]],
    forbids: [/сырок/i, /сырк[аиоу]/i, /сырник/i, /соус/i],
  },
  {
    key: "parmesan",
    category: "cheese",
    priority: 38,
    patterns: [/пармезан/i, /пармиджан/i, /грана\s+падан/i],
  },
  {
    key: "soft_cheese",
    category: "cheese",
    priority: 32,
    allOf: [[/(?<![а-я])сыр(?![а-я]|ок|ник)/i, /(рассольн|мягк|плесен)/i]],
    patterns: [/сулугуни/i, /адыгейск/i, /камамбер/i, /(?<![а-я])бри(?![а-я])/i, /дорблю/i, /горгонзол/i, /чечил/i],
    forbids: [/сырок/i, /сырк[аиоу]/i, /сырник/i, /соус/i],
  },
  {
    key: "hard_cheese",
    category: "cheese",
    priority: 25,
    patterns: [/чеддер/i, /гауд/i, /маасдам/i, /эмментал/i, /российск.*сыр/i, /сыр.*российск/i, /голландск.*сыр/i, /сыр.*голландск/i, /тверд.*сыр/i, /сыр.*тверд/i],
    broadPatterns: [/(?<![а-я])сыр(?:а|у|ом|е|ы)?(?![а-я])/i],
    forbids: [
      /соус/i,
      /сырок/i,
      /сырк[аиоу]/i,
      /сырник/i,
      /творожн/i,
      /сливочн/i,
      /плавлен/i,
      /рассольн/i,
      /крем/i,
      /мягк/i,
      /(?<![а-я])фет[ауые](?![а-я])/i,
      /моцарел/i,
      /брынз/i,
      /рикотт/i,
      /сулугуни/i,
      /маскарпоне/i,
      /пармезан/i,
    ],
  },

  // ======================== POULTRY, MEAT & SAUSAGES (15) ========================
  {
    key: "minced_meat",
    category: "meat",
    priority: 42,
    patterns: [/(?<![а-я])фарш/i],
  },
  {
    key: "beef_liver",
    category: "meat",
    priority: 38,
    allOf: [[/(?<![а-я])печен[ьиюя](?![а-я])/i, /(говяж|говядин|свин|теляч)/i]],
  },
  {
    key: "chicken_liver",
    category: "poultry",
    priority: 35,
    patterns: [/(?<![а-я])печен[ьиюя](?![а-я])/i, /(?<![а-я])печенк/i],
    forbids: [/печень[еяюи]/i, /печен[оаы]/i, /треск/i, /минта/i, /говяж/i, /говядин/i, /свин/i],
  },
  {
    key: "chicken_legs",
    category: "poultry",
    priority: 36,
    allOf: [[/(кури|цыпл)/i, /(бедр|голен|ножк|крыл|окороч)/i]],
    patterns: [/(?<![а-я])(голен|бедр|окороч|крылыш)/i],
    forbids: [/фарш/i, /индей/i, /утк/i, /бульон/i],
  },
  {
    key: "duck",
    category: "poultry",
    priority: 36,
    patterns: [/утк[аиуеой]/i, /утин/i, /гус[ья]/i],
    forbids: [/фарш/i, /бульон/i],
  },
  {
    key: "chicken_fillet",
    category: "poultry",
    priority: 25,
    allOf: [[/(кури|цыпл)/i, /(филе|грудк|мяс)/i]],
    broadPatterns: [/курин/i, /куриц/i, /цыплен/i],
    forbids: [/яйц/i, /яич/i, /бульон/i, /фарш/i, /печен/i, /бедр/i, /голен/i, /крыл/i, /окороч/i, /ножк/i, /колбас/i, /сосис/i, /ветчин/i, /рулет/i],
  },
  {
    key: "turkey",
    category: "poultry",
    priority: 30,
    patterns: [/индейк/i, /индюш/i],
    forbids: [/фарш/i, /колбас/i, /сосис/i, /ветчин/i, /бульон/i],
  },
  {
    key: "lamb",
    category: "meat",
    priority: 35,
    patterns: [/баранин/i, /барань/i, /ягнятин/i],
    forbids: [/фарш/i, /бульон/i],
  },
  {
    key: "beef",
    category: "meat",
    priority: 30,
    patterns: [/говядин/i, /говяж/i, /телятин/i, /тушенк/i],
    forbids: [/фарш/i, /бульон/i, /печен/i, /колбас/i],
  },
  {
    key: "pork",
    category: "meat",
    priority: 30,
    patterns: [/свинин/i, /свин[оаы]/i, /вырезк/i],
    forbids: [/фарш/i, /бульон/i, /печен/i, /колбас/i, /сало/i, /бекон/i],
  },
  {
    key: "sausages",
    category: "sausages",
    priority: 36,
    patterns: [/сосиск/i, /сардельк/i, /купат/i, /колбаск/i, /шпикачк/i],
  },
  {
    key: "ham",
    category: "sausages",
    priority: 38,
    patterns: [/ветчин/i, /карбонад/i, /буженин/i, /прошутто/i, /хамон/i, /пастром/i],
  },
  {
    key: "salami",
    category: "sausages",
    priority: 38,
    allOf: [[/колбас/i, /(копчен|сырокопч|полукопч|сыровял)/i]],
    patterns: [/салями/i, /сервелат/i, /чоризо/i, /пепперони/i, /бастурм/i],
  },
  {
    key: "sausage_boiled",
    category: "sausages",
    priority: 30,
    patterns: [/колбас/i],
    forbids: [/копчен/i, /сырокопч/i, /полукопч/i, /сыровял/i, /салями/i, /сервелат/i],
  },
  {
    key: "bacon",
    category: "sausages",
    priority: 36,
    patterns: [/бекон/i, /грудинк/i, /(?<![а-я])сал[оауе](?![а-я])/i, /шпик/i],
  },

  // ======================== FISH & SEAFOOD (9) ========================
  {
    key: "red_caviar",
    category: "seafood",
    priority: 42,
    patterns: [/(?<![а-я])икр[аыуеой]/i],
    forbids: [/кабач/i, /баклаж/i, /овощ/i, /гриб/i, /свекол/i],
  },
  {
    key: "salmon",
    category: "seafood",
    priority: 36,
    patterns: [/лосос/i, /семг/i, /форел/i, /горбуш/i, /(?<![а-я])кет[аыуе](?![а-я])/i, /нерк/i, /кижуч/i],
    forbids: [/икр/i],
  },
  {
    key: "herring",
    category: "seafood",
    priority: 38,
    patterns: [/селед/i, /сельдь/i, /скумбр/i, /кильк/i, /шпрот/i, /анчоус/i],
  },
  {
    key: "canned_tuna",
    category: "seafood",
    priority: 36,
    patterns: [/тунец/i, /тунц/i],
  },
  {
    key: "crab_sticks",
    category: "seafood",
    priority: 36,
    patterns: [/крабов/i, /сурими/i],
  },
  {
    key: "shrimp",
    category: "seafood",
    priority: 36,
    patterns: [/креветк/i],
  },
  {
    key: "squid",
    category: "seafood",
    priority: 38,
    patterns: [/кальмар/i, /осьминог/i],
  },
  {
    key: "mussels",
    category: "seafood",
    priority: 38,
    patterns: [/миди/i, /устриц/i, /гребеш/i, /морск.*коктейл/i],
  },
  {
    key: "white_fish",
    category: "seafood",
    priority: 25,
    patterns: [/треск/i, /минта/i, /(?<![а-я])хек/i, /судак/i, /камбал/i, /палтус/i, /дорадо/i, /сибас/i, /тилапи/i],
    broadPatterns: [/(?<![а-я])рыб[аыуеой]?/i],
    forbids: [/печен/i, /икр/i, /соус/i, /бульон/i, /селед/i, /сельдь/i, /скумбр/i],
  },

  // ======================== VEGETABLES, ROOTS & MUSHROOMS (32) ========================
  {
    key: "cherry_tomato",
    category: "vegetables",
    priority: 36,
    patterns: [/черри/i],
  },
  {
    key: "capers_sundried",
    category: "sauces_jars",
    priority: 42,
    allOf: [[/(томат|помидор)/i, /вялен/i]],
    patterns: [/каперс/i],
  },
  {
    key: "ketchup",
    category: "sauces_jars",
    priority: 42,
    patterns: [/кетчуп/i],
  },
  {
    key: "tomato_paste",
    category: "sauces_jars",
    priority: 40,
    allOf: [[/томат/i, /(паст|соус|пюре|протерт|собственн)/i]],
    patterns: [/пассат/i],
    forbids: [/кетчуп/i],
  },
  {
    key: "tomato",
    category: "vegetables",
    priority: 25,
    patterns: [/помидор/i, /томат/i],
    forbids: [/черри/i, /паст/i, /соус/i, /пюре/i, /кетчуп/i, /сок/i, /вялен/i],
  },
  {
    key: "pickles",
    category: "sauces_jars",
    priority: 40,
    allOf: [[/огур/i, /(солен|маринов|малосол|бочков|квашен)/i]],
    patterns: [/корнишон/i, /пикул/i],
  },
  {
    key: "cucumber",
    category: "vegetables",
    priority: 25,
    patterns: [/огурец/i, /огурц/i],
    forbids: [/солен/i, /маринов/i, /малосол/i, /бочков/i, /квашен/i],
  },
  {
    key: "chili_pepper",
    category: "vegetables",
    priority: 38,
    allOf: [[/(?<![а-я])перец/i, /(остр|жгуч|кайен|красн.*остр)/i]],
    patterns: [/(?<![а-я])чили(?![а-я])/i, /халапень/i],
    forbids: [/молот/i, /соус/i],
  },
  {
    key: "bell_pepper",
    category: "vegetables",
    priority: 36,
    allOf: [[/(?<![а-я])перец/i, /(болгарск|сладк|свеж)/i]],
    patterns: [/болгарск/i],
    forbids: [/молот/i, /горош/i, /черн/i, /остр/i, /чили/i, /кайен/i, /душист/i],
  },
  {
    key: "zucchini",
    category: "vegetables",
    priority: 30,
    patterns: [/кабач/i, /цук?кини/i, /патиссон/i],
  },
  {
    key: "eggplant",
    category: "vegetables",
    priority: 30,
    patterns: [/баклажан/i],
  },
  {
    key: "sauerkraut",
    category: "sauces_jars",
    priority: 42,
    allOf: [[/капуст/i, /квашен/i]],
  },
  {
    key: "cauliflower",
    category: "vegetables",
    priority: 36,
    allOf: [[/капуст/i, /цветн/i]],
  },
  {
    key: "napa_cabbage",
    category: "vegetables",
    priority: 38,
    allOf: [[/капуст/i, /(пекинск|китайск)/i]],
  },
  {
    key: "cabbage",
    category: "vegetables",
    priority: 25,
    patterns: [/капуст/i],
    forbids: [/цветн/i, /морск/i, /брокколи/i, /пекинск/i, /китайск/i, /квашен/i],
  },
  {
    key: "broccoli",
    category: "vegetables",
    priority: 30,
    patterns: [/брокколи/i],
  },
  {
    key: "pumpkin",
    category: "vegetables",
    priority: 30,
    patterns: [/тыкв/i],
    forbids: [/семечк/i, /семен/i, /масл/i],
  },
  {
    key: "radish",
    category: "vegetables",
    priority: 35,
    patterns: [/редис/i, /редьк/i, /дайкон/i],
  },
  {
    key: "celery",
    category: "vegetables",
    priority: 35,
    patterns: [/сельдере/i],
  },
  {
    key: "asparagus",
    category: "vegetables",
    priority: 36,
    patterns: [/спарж/i],
    forbids: [/фасол/i],
  },
  {
    key: "green_beans",
    category: "vegetables",
    priority: 38,
    allOf: [[/фасол/i, /(стручков|зелен|спаржев)/i]],
  },
  {
    key: "canned_corn_peas",
    category: "sauces_jars",
    priority: 40,
    allOf: [[/кукуруз/i, /горош/i]],
    patterns: [/мексиканск.*смес/i, /овощн.*смес/i],
  },
  {
    key: "corn",
    category: "vegetables",
    priority: 36,
    patterns: [/кукуруз/i],
    forbids: [/хлопья/i, /мук/i, /масл/i, /круп/i, /палочк/i, /крахмал/i, /горош/i],
  },
  {
    key: "green_peas",
    category: "vegetables",
    priority: 36,
    allOf: [[/горох/i, /(зелен|свеж|заморож|консерв)/i]],
    patterns: [/горошек/i],
    forbids: [/кукуруз/i],
  },
  {
    key: "sweet_potato",
    category: "roots",
    priority: 38,
    patterns: [/батат/i],
  },
  {
    key: "potato",
    category: "roots",
    priority: 30,
    patterns: [/картоф/i, /картош/i],
    forbids: [/крахмал/i, /чипс/i],
  },
  {
    key: "carrot",
    category: "roots",
    priority: 30,
    patterns: [/морков/i],
    forbids: [/сок/i],
  },
  {
    key: "green_onion",
    category: "greens",
    priority: 38,
    allOf: [[/(?<![а-я])лук/i, /(зелен|перо|перь|порей|шнитт)/i]],
  },
  {
    key: "red_onion",
    category: "roots",
    priority: 38,
    allOf: [[/(?<![а-я])лук/i, /(красн|фиолет|крымск|ялт)/i]],
  },
  {
    key: "onion",
    category: "roots",
    priority: 25,
    patterns: [/(?<![а-я])лук(?:а|у|ом|е)?(?![а-я])/i, /репчат/i, /шалот/i],
    forbids: [/зелен/i, /перо/i, /перь/i, /порей/i, /шнитт/i, /красн/i, /фиолет/i, /крымск/i],
  },
  {
    key: "garlic",
    category: "roots",
    priority: 30,
    patterns: [/чеснок/i, /чесноч/i],
    forbids: [/соус/i],
  },
  {
    key: "ginger",
    category: "roots",
    priority: 36,
    patterns: [/имбир/i],
  },
  {
    key: "beetroot",
    category: "roots",
    priority: 30,
    patterns: [/свекл/i],
  },
  {
    key: "forest_mushrooms",
    category: "mushrooms",
    priority: 38,
    allOf: [[/гриб/i, /(бел|лесн|сушен)/i]],
    patterns: [/лисичк/i, /подосинов/i, /подберезов/i, /опят/i, /груздь|грузди/i, /шиитаке/i],
    forbids: [/соус/i, /бульон/i],
  },
  {
    key: "mushrooms",
    category: "mushrooms",
    priority: 30,
    patterns: [/шампиньон/i, /вешенк/i],
    broadPatterns: [/гриб/i],
    forbids: [/соус/i, /бульон/i],
  },
  {
    key: "olives",
    category: "sauces_jars",
    priority: 36,
    patterns: [/оливк/i, /маслин/i],
    forbids: [/масл/i],
  },

  // ======================== GREENS & HERBS (10) ========================
  {
    key: "dill",
    category: "greens",
    priority: 36,
    patterns: [/укроп/i],
  },
  {
    key: "basil",
    category: "greens",
    priority: 38,
    patterns: [/базилик/i],
  },
  {
    key: "cilantro",
    category: "greens",
    priority: 38,
    patterns: [/кинз/i],
  },
  {
    key: "arugula",
    category: "greens",
    priority: 38,
    patterns: [/руккол/i, /рукол/i],
  },
  {
    key: "mint",
    category: "greens",
    priority: 38,
    patterns: [/мят[аыуе]/i, /мелисс/i],
  },
  {
    key: "rosemary_thyme",
    category: "greens",
    priority: 38,
    patterns: [/розмарин/i, /тимьян/i, /чабрец/i, /орегано/i, /тархун/i, /эстрагон/i, /шалфей/i],
  },
  {
    key: "sorrel",
    category: "greens",
    priority: 38,
    patterns: [/щавел/i, /мангольд/i],
  },
  {
    key: "lettuce",
    category: "greens",
    priority: 35,
    allOf: [[/салат/i, /(лист|микс|корн|свеж)/i]],
    patterns: [/айсберг/i, /романо/i, /фриллис/i, /латук/i],
  },
  {
    key: "spinach",
    category: "greens",
    priority: 35,
    patterns: [/шпинат/i],
  },
  {
    key: "parsley",
    category: "greens",
    priority: 30,
    patterns: [/петрушк/i],
    // Strict noun forms only: matches "зелень / зелени / зеленью", NEVER adjectives like "зелёный горошек"
    broadPatterns: [/(?<![а-я])зелен[ьию](?![а-я])/i],
  },

  // ======================== FRUITS, BERRIES, DRIED FRUITS & NUTS (26) ========================
  {
    key: "juice",
    category: "fruits",
    priority: 42,
    patterns: [/(?<![а-я])сок(?:а|у|ом|е)?(?![а-я])/i, /морс/i, /компот/i],
  },
  {
    key: "dried_fruits",
    category: "fruits",
    priority: 38,
    patterns: [/изюм/i, /кураг/i, /чернослив/i, /финик/i, /инжир/i, /сухофрукт/i, /цукат/i],
  },
  {
    key: "apple",
    category: "fruits",
    priority: 32,
    patterns: [/яблок/i],
    forbids: [/уксус/i, /сок/i, /сидр/i, /повидл/i, /варень/i, /джем/i, /пюре/i],
  },
  {
    key: "pear",
    category: "fruits",
    priority: 35,
    patterns: [/груш/i],
    forbids: [/сок/i, /варень/i, /джем/i],
  },
  {
    key: "orange",
    category: "fruits",
    priority: 35,
    patterns: [/апельсин/i, /грейпфрут/i, /помело/i],
    forbids: [/сок/i, /варень/i, /джем/i],
  },
  {
    key: "mandarin",
    category: "fruits",
    priority: 35,
    patterns: [/мандарин/i, /клементин/i],
    forbids: [/сок/i],
  },
  {
    key: "lime",
    category: "fruits",
    priority: 35,
    patterns: [/(?<![а-я])лайм/i],
    forbids: [/сок/i],
  },
  {
    key: "lemon",
    category: "fruits",
    priority: 35,
    patterns: [/лимон/i],
    forbids: [/сок/i, /кислот/i, /лимонад/i],
  },
  {
    key: "banana",
    category: "fruits",
    priority: 35,
    patterns: [/банан/i],
  },
  {
    key: "avocado",
    category: "fruits",
    priority: 35,
    patterns: [/авокадо/i],
    forbids: [/масл/i],
  },
  {
    key: "grapes",
    category: "fruits",
    priority: 35,
    patterns: [/виноград/i],
    forbids: [/масл/i, /уксус/i, /сок/i],
  },
  {
    key: "kiwi",
    category: "fruits",
    priority: 35,
    patterns: [/(?<![а-я])киви(?![а-я])/i],
  },
  {
    key: "pomegranate",
    category: "fruits",
    priority: 35,
    patterns: [/гранат/i],
    forbids: [/сок/i, /соус/i],
  },
  {
    key: "peach",
    category: "fruits",
    priority: 35,
    patterns: [/персик/i, /нектарин/i, /абрикос/i],
    forbids: [/сок/i, /варень/i, /джем/i],
  },
  {
    key: "mango",
    category: "fruits",
    priority: 35,
    patterns: [/манго(?![а-я])/i],
    forbids: [/сок/i, /соус/i],
  },
  {
    key: "plum",
    category: "fruits",
    priority: 35,
    patterns: [/(?<![а-я])слив[аыуе](?![а-я]|к|оч)/i],
    forbids: [/варень/i, /джем/i, /соус/i, /чернослив/i],
  },
  {
    key: "persimmon",
    category: "fruits",
    priority: 35,
    patterns: [/хурм/i],
  },
  {
    key: "watermelon",
    category: "fruits",
    priority: 35,
    patterns: [/арбуз/i, /дын[яиюе]/i],
  },
  {
    key: "pineapple",
    category: "fruits",
    priority: 35,
    patterns: [/ананас/i],
    forbids: [/сок/i],
  },
  {
    key: "strawberry",
    category: "fruits",
    priority: 36,
    patterns: [/клубник/i, /земляник/i],
    forbids: [/варень/i, /джем/i, /повидл/i, /сироп/i, /сок/i, /йогурт/i, /компот/i],
  },
  {
    key: "cherry",
    category: "fruits",
    priority: 36,
    patterns: [/вишн/i, /черешн/i],
    forbids: [/варень/i, /джем/i, /повидл/i, /сироп/i, /сок/i, /йогурт/i, /компот/i],
  },
  {
    key: "blueberry",
    category: "fruits",
    priority: 36,
    patterns: [/голубик/i, /черник/i, /ежевик/i],
    forbids: [/варень/i, /джем/i, /повидл/i, /сироп/i, /сок/i, /йогурт/i, /компот/i],
  },
  {
    key: "raspberry",
    category: "fruits",
    priority: 36,
    patterns: [/малин/i],
    forbids: [/варень/i, /джем/i, /повидл/i, /сироп/i, /сок/i, /йогурт/i, /компот/i],
  },
  {
    key: "berries",
    category: "fruits",
    priority: 28,
    patterns: [/ягод/i, /смородин/i, /брусник/i, /клюкв/i, /облепих/i, /крыжовник/i, /барбарис/i],
    forbids: [/варень/i, /джем/i, /повидл/i, /конфитюр/i, /сироп/i, /сок/i, /йогурт/i, /компот/i],
  },
  {
    key: "seeds_sesame",
    category: "grocery",
    priority: 38,
    patterns: [/семечк/i, /кунжут/i, /(?<![а-я])чиа(?![а-я])/i, /семен/i, /льн[ая]/i],
    forbids: [/масл/i, /паст/i],
  },
  {
    key: "nuts",
    category: "grocery",
    priority: 32,
    patterns: [/орех/i, /миндал/i, /грецк/i, /фундук/i, /кешью/i, /арахис/i, /фисташк/i, /пекан/i, /кедров/i],
    forbids: [/молок/i, /мук/i, /масл/i, /мускатн/i],
  },

  // ======================== GROCERY, GRAINS, PASTA & BAKERY (29) ========================
  {
    key: "flour",
    category: "grocery",
    priority: 36,
    patterns: [/(?<![а-я])мук[аиуеой]/i, /крахмал/i, /разрыхлит/i],
  },
  {
    key: "buckwheat",
    category: "grocery",
    priority: 32,
    patterns: [/гречк/i, /гречнев/i],
    forbids: [/лапш/i, /мук/i, /хлеб/i, /молок/i],
  },
  {
    key: "rice_noodles",
    category: "grocery",
    priority: 40,
    allOf: [[/лапш/i, /(рисов|стеклянн|гречнев|соба|удон|яичн)/i]],
    patterns: [/фунчоз/i, /(?<![а-я])соба(?![а-я])/i, /удон/i],
  },
  {
    key: "pasta_dry",
    category: "grocery",
    priority: 35,
    patterns: [
      /макарон/i,
      /спагетти/i,
      /лапш/i,
      /вермишел/i,
      /фетучин/i,
      /пенне/i,
      /фузилли/i,
      /тальятел/i,
      /каннеллон/i,
      /рожк[иа]/i,
    ],
    broadPatterns: [/(?<![а-я])паст[ауые](?![а-я])/i],
    forbids: [/томат/i, /шоколад/i, /орех/i, /арахис/i, /кунжут/i, /тахини/i, /мисо/i, /карри/i, /имбир/i, /рыбн/i, /кревет/i, /чесноч/i, /рисов/i, /фунчоз/i],
  },
  {
    key: "bulgur",
    category: "grocery",
    priority: 36,
    patterns: [/булгур/i, /кускус/i, /киноа/i],
  },
  {
    key: "pearl_barley",
    category: "grocery",
    priority: 36,
    patterns: [/перлов/i, /ячнев/i, /ячк/i, /полб/i],
  },
  {
    key: "millet",
    category: "grocery",
    priority: 36,
    allOf: [[/круп/i, /кукурузн/i]],
    patterns: [/пшен(?:о|а|у|ом|н)/i, /полент/i],
  },
  {
    key: "semolina",
    category: "grocery",
    priority: 36,
    allOf: [[/манн/i, /круп/i]],
    patterns: [/манк/i],
  },
  {
    key: "rice",
    category: "grocery",
    priority: 28,
    allOf: [[/рисов/i, /круп/i]],
    patterns: [/(?<![а-я])рис(?:а|у|ом|е)?(?![а-я])/i],
    forbids: [/лапш/i, /мук/i, /молок/i, /бумаг/i, /уксус/i, /хлебц/i, /хлопья/i],
  },
  {
    key: "oatmeal",
    category: "grocery",
    priority: 35,
    patterns: [/овсян/i, /геркулес/i],
    forbids: [/печень/i, /молок/i, /мук/i],
  },
  {
    key: "granola_flakes",
    category: "grocery",
    priority: 38,
    patterns: [/гранол/i, /мюсл/i, /хлопья/i],
    forbids: [/овсян/i],
  },
  {
    key: "lentils",
    category: "grocery",
    priority: 36,
    patterns: [/чечевиц/i],
  },
  {
    key: "chickpeas",
    category: "grocery",
    priority: 36,
    patterns: [/(?<![а-я])нут(?:а|у|ом|е)?(?![а-я])/i, /(?<![а-я])горох(?:а|у|ом|е)?(?![а-я])/i],
    forbids: [/зелен/i, /свеж/i, /консерв/i],
  },
  {
    key: "kidney_beans",
    category: "grocery",
    priority: 35,
    patterns: [/фасол/i],
    forbids: [/стручков/i, /зелен/i, /спаржев/i],
  },
  {
    key: "beans_lentils",
    category: "grocery",
    priority: 25,
    patterns: [/бобов/i, /(?<![а-я])маш(?![а-я])/i],
  },
  {
    key: "vareniki",
    category: "grocery",
    priority: 42,
    patterns: [/вареник/i],
  },
  {
    key: "pelmeni_frozen",
    category: "grocery",
    priority: 40,
    patterns: [/пельмен/i, /мант[ыа]/i, /хинкал/i],
  },
  {
    key: "tofu",
    category: "grocery",
    priority: 38,
    patterns: [/тофу/i],
  },
  {
    key: "chocolate",
    category: "grocery",
    priority: 38,
    patterns: [/шоколад/i, /нутелл/i],
  },
  {
    key: "cocoa_coffee",
    category: "grocery",
    priority: 38,
    patterns: [/кофе/i, /какао/i],
  },
  {
    key: "tea",
    category: "grocery",
    priority: 38,
    patterns: [/(?<![а-я])ча[йяюе](?![а-я])/i],
  },
  {
    key: "rye_bread",
    category: "bakery",
    priority: 38,
    allOf: [[/хлеб/i, /(ржан|черн|бородин|дарниц)/i]],
    patterns: [/бородинск/i],
  },
  {
    key: "breadcrumbs",
    category: "bakery",
    priority: 38,
    patterns: [/сухар/i, /паниров/i, /гренк/i, /крутон/i],
  },
  {
    key: "crispbread",
    category: "bakery",
    priority: 38,
    patterns: [/хлебц/i, /галет/i, /крекер/i],
  },
  {
    key: "cookies",
    category: "bakery",
    priority: 40,
    patterns: [/печень[еяюи]/i, /пряник/i, /вафл/i, /сушк/i, /баранк/i, /бисквит/i],
  },
  {
    key: "puff_pastry",
    category: "bakery",
    priority: 38,
    patterns: [/(?<![а-я])тест[оауе](?![а-я])/i],
  },
  {
    key: "tortilla",
    category: "bakery",
    priority: 38,
    patterns: [/тортиль/i, /(?<![а-я])пит[ауые](?![а-я])/i, /лепешк/i],
  },
  {
    key: "lavash",
    category: "bakery",
    priority: 35,
    patterns: [/лаваш/i],
  },
  {
    key: "bread",
    category: "bakery",
    priority: 30,
    patterns: [/хлеб/i, /батон/i, /булк/i, /булочк/i, /багет/i, /чиабатт/i, /тостов/i],
    forbids: [/ржан/i, /черн/i, /бородин/i, /хлебц/i],
  },

  // ======================== SAUCES, OILS, JARS & STAPLES (19) ========================
  {
    key: "jam",
    category: "sauces_jars",
    priority: 42,
    patterns: [/варень/i, /джем/i, /повидл/i, /конфитюр/i],
  },
  {
    key: "condensed_milk",
    category: "sauces_jars",
    priority: 42,
    patterns: [/сгущен/i],
  },
  {
    key: "honey_jam",
    category: "sauces_jars",
    priority: 40,
    patterns: [/(?<![а-я])мед(?:а|у|ом|е)?(?![а-я])/i, /сироп/i],
  },
  {
    key: "hummus",
    category: "sauces_jars",
    priority: 42,
    patterns: [/хумус/i, /тахини/i],
  },
  {
    key: "pesto",
    category: "sauces_jars",
    priority: 42,
    patterns: [/песто/i],
  },
  {
    key: "adjika",
    category: "sauces_jars",
    priority: 42,
    allOf: [[/соус/i, /(чили|остр|тобаск)/i]],
    patterns: [/аджик/i, /шрирач/i, /табаск/i, /лечо/i],
  },
  {
    key: "cheese_sauce",
    category: "sauces_jars",
    priority: 42,
    allOf: [[/соус/i, /(сырн|сливочн|чесночн|тар|цезарь|бешамел)/i]],
  },
  {
    key: "bbq_sauce",
    category: "sauces_jars",
    priority: 42,
    patterns: [/барбекю/i, /терияки/i, /наршараб/i, /устричн/i, /ворчест/i, /ткемал/i],
  },
  {
    key: "vinegar",
    category: "sauces_jars",
    priority: 42,
    patterns: [/(?<![а-я])уксус/i, /бальзамич/i],
  },
  {
    key: "soy_sauce",
    category: "sauces_jars",
    priority: 40,
    allOf: [[/соус/i, /(соев|рыбн)/i]],
    patterns: [/соев.*соус/i],
  },
  {
    key: "broth",
    category: "sauces_jars",
    priority: 42,
    patterns: [/бульон/i],
  },
  {
    key: "mayo",
    category: "sauces_jars",
    priority: 40,
    patterns: [/майонез/i],
  },
  {
    key: "mustard",
    category: "sauces_jars",
    priority: 40,
    patterns: [/горчиц/i, /(?<![а-я])хрен/i],
  },
  {
    key: "olive_oil",
    category: "sauces_jars",
    priority: 42,
    allOf: [[/масл/i, /оливков/i]],
  },
  {
    key: "veg_oil",
    category: "sauces_jars",
    priority: 40,
    allOf: [[/масл/i, /(растительн|подсолнечн|кукурузн|рапсов|кунжутн|льнян|кокосов|горчичн)/i]],
    forbids: [/оливков/i, /сливочн/i],
  },
  {
    key: "spices_paprika",
    category: "sauces_jars",
    priority: 38,
    patterns: [/паприк/i, /куркум/i, /карри/i, /кориц/i, /зира/i, /хмели/i, /специ/i, /приправ/i, /кориандр/i, /мускатн/i, /прованск/i],
    forbids: [/паст/i, /свеж/i],
  },
  {
    key: "salt_pepper",
    category: "sauces_jars",
    priority: 35,
    allOf: [[/(?<![а-я])перец/i, /(черн|душ|молот|горош)/i]],
    patterns: [/(?<![а-я])сол[ьию](?![а-я])/i, /^перец$/i],
    forbids: [/болгарск/i, /сладк/i, /огур/i, /рыб/i, /семг/i, /лосос/i, /масл/i, /паст/i],
  },
  {
    key: "sugar",
    category: "grocery",
    priority: 32,
    patterns: [/сахар/i, /ваниль/i, /ванили/i, /пудр.*сахар/i],
    forbids: [/горош/i],
  },
  {
    key: "water",
    category: "grocery",
    priority: 30,
    patterns: [/^(?:питьев[а-я]*\s+)?вода(?:\s|$)/i, /^кипяток(?:\s|$)/i],
  },
];

export const ALL_PRODUCT_KEYS = PRODUCT_VISUAL_RULES.map((r) => r.key);

const CATEGORY_HINT_PATTERNS: Array<{ cat: ProductCategoryId; rx: RegExp }> = [
  { cat: "eggs", rx: /яйц|eggs/i },
  { cat: "cheese", rx: /сыр|cheese/i },
  { cat: "fermented", rx: /кисломолоч|творог|сметан|кефир|йогурт|fermented/i },
  { cat: "dairy", rx: /молоч|dairy/i },
  { cat: "poultry", rx: /птиц|куриц|индейк|poultry/i },
  { cat: "sausages", rx: /колбас|сосис|деликатес|sausag/i },
  { cat: "meat", rx: /мяс|фарш|meat/i },
  { cat: "seafood", rx: /рыб|морепродукт|seafood/i },
  { cat: "mushrooms", rx: /гриб|mushroom/i },
  { cat: "greens", rx: /зелен|трав|greens/i },
  { cat: "roots", rx: /корнеплод|картоф|лук|roots/i },
  { cat: "vegetables", rx: /овощ|veg/i },
  { cat: "fruits", rx: /фрукт|ягод|fruit/i },
  { cat: "bakery", rx: /хлеб|выпеч|bakery/i },
  { cat: "sauces_jars", rx: /соус|масл|консерв|спец|банк|sauces/i },
  { cat: "grocery", rx: /круп|бакале|макарон|мук|grocery/i },
];

/**
 * Long-tail category inference for Russian fridge/pantry items that don't yet have a dedicated icon.
 */
const LONG_TAIL_CATEGORY_PATTERNS: Array<{ cat: ProductCategoryId; rx: RegExp }> = [
  { cat: "sauces_jars", rx: /соус|васаби|маринад|паста\s+мисо|мисо\s+паст|паста\s+карри|уксус|масл/i },
  { cat: "bakery", rx: /круассан|пирог|торт|кекс|слойк|блин|оладь|корж/i },
  { cat: "fermented", rx: /каймак|бифид|закваск/i },
  { cat: "cheese", rx: /грюйер|сыр(?![а-я])/i },
  { cat: "seafood", rx: /краб|омар|лангуст|мойв|корюшк|печень\s+треск|морск.*капуст|нори/i },
  { cat: "sausages", rx: /деликатес|копчен/i },
  { cat: "poultry", rx: /перепел|куриц|курин|индейк/i },
  { cat: "meat", rx: /кролик|конин|стейк|ребр|рульк|язык\s+говяж|субпродукт/i },
  { cat: "greens", rx: /микрозелен/i },
  { cat: "roots", rx: /реп[аыу]|пастернак|топинамбур/i },
  { cat: "vegetables", rx: /артишок|фенхел|брюссельск|кольраби|ревень/i },
  { cat: "fruits", rx: /маракуй|папай|лимонграсс|помело|фейхоа|айв[аыу]|питахай/i },
  { cat: "mushrooms", rx: /трюфел|эноки|сморчк|рыжик|маслят/i },
  { cat: "dairy", rx: /морожен|сливочн/i },
  { cat: "grocery", rx: /желатин|дрожж|сода/i },
];

export function normalizeProductText(raw: string): string {
  return (raw || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[().,%0-9/\\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeProductCategory(rawCategory?: string | null): ProductCategoryId {
  if (!rawCategory) return "grocery";
  const clean = rawCategory.toLowerCase().replace(/ё/g, "е").trim();
  if (clean in PRODUCT_CATEGORY_LABELS_RU) {
    return clean as ProductCategoryId;
  }
  for (const entry of CATEGORY_HINT_PATTERNS) {
    if (entry.rx.test(clean)) return entry.cat;
  }
  return "grocery";
}

export function inferProductCategoryFromName(nameOrCanonical: string): ProductCategoryId | null {
  const clean = normalizeProductText(nameOrCanonical);
  if (!clean) return null;
  for (const entry of LONG_TAIL_CATEGORY_PATTERNS) {
    if (entry.rx.test(clean)) return entry.cat;
  }
  return null;
}

function scoreProductRule(rule: ProductRule, clean: string): number {
  if (rule.forbids?.some((rx) => rx.test(clean))) {
    return 0;
  }

  const basePriority = rule.priority ?? 30;
  let best = 0;

  if (rule.allOf) {
    for (const group of rule.allOf) {
      if (group.every((rx) => rx.test(clean))) {
        best = Math.max(best, basePriority + 15);
      }
    }
  }

  if (rule.patterns?.some((rx) => rx.test(clean))) {
    best = Math.max(best, basePriority);
  }

  if (best === 0 && rule.broadPatterns?.some((rx) => rx.test(clean))) {
    best = 10;
  }

  return best;
}

export function resolveProductVisual(
  nameOrCanonical: string,
  categoryHint?: string | null
): ProductVisualMatch {
  const clean = normalizeProductText(nameOrCanonical);

  let bestRule: ProductRule | null = null;
  let bestScore = 0;

  if (clean) {
    for (const rule of PRODUCT_VISUAL_RULES) {
      const score = scoreProductRule(rule, clean);
      if (score > bestScore) {
        bestScore = score;
        bestRule = rule;
      }
    }
  }

  if (bestRule) {
    return {
      key: bestRule.key,
      category: bestRule.category,
      categoryLabelRu: PRODUCT_CATEGORY_LABELS_RU[bestRule.category],
      imageUrl: `/products/${bestRule.key}.webp`,
      matchType: "exact",
    };
  }

  const inferred = inferProductCategoryFromName(clean);
  const hintedRaw = categoryHint ? normalizeProductCategory(categoryHint) : null;
  const cat: ProductCategoryId =
    hintedRaw && hintedRaw !== "grocery"
      ? hintedRaw
      : inferred ?? hintedRaw ?? "grocery";

  return {
    key: `cat_${cat}`,
    category: cat,
    categoryLabelRu: PRODUCT_CATEGORY_LABELS_RU[cat],
    imageUrl: `/products/cat_${cat}.webp`,
    matchType: "category",
  };
}
