/**
 * Smoke-test for live ХолодOS API pipeline (DEC-012):
 *  1) GET /api/health
 *  2) POST /api/recognize (OpenAI gpt-6.1-terra VLM)
 *  3) POST /api/recipes (OpenAI gpt-6-luna LLM + deterministic coverage & lactose allergen validator)
 *  4) Repeat POST /api/recipes (verifies cache hit: 0 RUB, <20 ms)
 */
import fs from "fs";
import path from "path";

const BASE = process.env.HOLODOS_BASE_URL || "http://localhost:3000";

async function main() {
  // 1. Health
  const healthRes = await fetch(`${BASE}/api/health`);
  const health = await healthRes.json();
  console.log("=== 1. /api/health ===");
  console.log(JSON.stringify(health, null, 2));

  // 2. VLM Recognition with a real compressed JPEG (~300KB food/ingredients photo)
  const sampleImgPath = path.resolve("app/public/dishes/10_fresh_salad.jpg");
  const base64 = fs.readFileSync(sampleImgPath).toString("base64");
  const dataUrl = `data:image/jpeg;base64,${base64}`;
  const sizeKb = Math.round(fs.statSync(sampleImgPath).size / 1024);

  console.log(`\n=== 2. /api/recognize (VLM gpt-6.1-terra, ${sizeKb} KB image) ===`);
  const recRes = await fetch(`${BASE}/api/recognize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: "ses_smoke_01",
      userId: "usr_smoke_01",
      participantCode: "SMOKE",
      experimentFlags: {
        recipe_mode: "ru_structured",
        show_coverage_indicator: true,
        capture_mode: "multi_shelf",
        recipes_shown_count: 5,
      },
      images: [
        {
          id: "shelf-1",
          dataUrl,
          mimeType: "image/jpeg",
          sizeKb,
          shelfIndex: 1,
        },
      ],
    }),
  });
  const rec = await recRes.json();
  if (!recRes.ok) {
    console.error("RECOGNIZE FAILED:", recRes.status, rec);
    process.exit(1);
  }
  console.log(
    `Provider: ${rec.meta.provider} / ${rec.meta.model} | Latency: ${rec.meta.latency_ms} ms | Tokens: ${rec.meta.input_tokens} in / ${rec.meta.output_tokens} out | Cost: ${rec.meta.estimated_cost_rub} RUB`
  );
  console.log(
    "Items:",
    rec.items.map((i) => `${i.display_name_ru} (${i.quantity_hint || "—"})`).join(", ")
  );

  // 3. LLM Russian Recipes (with lactose allergen stop-list!)
  const confirmed = [
    { id: "c1", canonical_name_ru: "куриное филе", display_name_ru: "Куриное филе", quantity_hint: "400 г" },
    { id: "c2", canonical_name_ru: "яйца", display_name_ru: "Яйца", quantity_hint: "6 шт." },
    { id: "c3", canonical_name_ru: "гречка", display_name_ru: "Гречка", quantity_hint: "300 г" },
    { id: "c4", canonical_name_ru: "помидоры черри", display_name_ru: "Помидоры черри", quantity_hint: "200 г" },
    { id: "c5", canonical_name_ru: "укроп", display_name_ru: "Укроп свежий", quantity_hint: "1 пучок" },
    { id: "c6", canonical_name_ru: "лук репчатый", display_name_ru: "Лук репчатый", quantity_hint: "2 шт." },
  ];

  const recipeBody = {
    sessionId: "ses_smoke_01",
    userId: "usr_smoke_01",
    participantCode: "SMOKE",
    experimentFlags: {
      recipe_mode: "ru_structured",
      show_coverage_indicator: true,
      capture_mode: "multi_shelf",
      recipes_shown_count: 5,
    },
    ingredients: confirmed,
    restrictions: {
      allergens: ["lactose"],
      portions: 2,
      tastePrefs: ["fast"],
    },
  };

  console.log("\n=== 3. /api/recipes (LLM gpt-6-luna, allergens=[lactose], cold cache) ===");
  const r1Res = await fetch(`${BASE}/api/recipes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(recipeBody),
  });
  const r1 = await r1Res.json();
  if (!r1Res.ok) {
    console.error("RECIPES FAILED:", r1Res.status, r1);
    process.exit(1);
  }
  console.log(
    `Source: ${r1.source} | Provider: ${r1.meta.provider} / ${r1.meta.model} | Latency: ${r1.meta.latency_ms} ms | Tokens: ${r1.meta.input_tokens} in / ${r1.meta.output_tokens} out | Cost: ${r1.meta.estimated_cost_rub} RUB`
  );
  for (const [idx, dish] of r1.recipes.entries()) {
    console.log(
      `  ${idx + 1}. ${dish.title} (${dish.cooking_time_min} мин, покрытие ${dish.available_ingredients.length}/${dish.ingredients.length}, steps=${dish.steps.length}, img=${dish.image_url})`
    );
  }
  if (r1.validation_notes?.length) {
    console.log("Validation notes:", r1.validation_notes);
  }

  // 4. Repeat call -> Cache hit check
  console.log("\n=== 4. /api/recipes (repeat call -> cache check) ===");
  const r2Res = await fetch(`${BASE}/api/recipes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(recipeBody),
  });
  const r2 = await r2Res.json();
  console.log(
    `Source: ${r2.source} | Cache hit: ${r2.meta.cache_hit} | Latency: ${r2.meta.latency_ms} ms | Cost: ${r2.meta.estimated_cost_rub} RUB`
  );

  const totalColdRub = Number(
    (rec.meta.estimated_cost_rub + r1.meta.estimated_cost_rub).toFixed(4)
  );
  const totalColdSec = Number(
    ((rec.meta.latency_ms + r1.meta.latency_ms) / 1000).toFixed(2)
  );
  console.log(
    `\n=== SUMMARY (1 photo + 5 RU recipes, cold cache) ===\nTotal AI latency: ${totalColdSec}s (target <= 30s median / 45s p90)\nTotal AI COGS: ${totalColdRub} RUB (target <= 1.50 RUB)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
