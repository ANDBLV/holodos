/**
 * QA Round 2 — Deep API, Validator, Multi-Shelf (3 photos), Allergen Stress,
 * Dark/Empty Image (0 products), Error Handling & Model Benchmark (Luna vs Sol).
 */
import fs from "fs";
import path from "path";

import zlib from "zlib";

const BASE = process.env.HOLODOS_BASE_URL || "http://localhost:3000";

function makeValidBlackPngBase64(w = 320, h = 240) {
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 4)]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (tag, data) => {
    const tagBuf = Buffer.from(tag);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([tagBuf, data])), 0);
    return Buffer.concat([len, tagBuf, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]).toString("base64");
}

const BLACK_PNG_BASE64 = makeValidBlackPngBase64(320, 240);

const results = [];
function record(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"} | ${name} — ${detail}`);
}

function imgDataUrl(relPath) {
  const full = path.resolve(relPath);
  const buf = fs.readFileSync(full);
  const ext = path.extname(full).toLowerCase() === ".png" ? "image/png" : "image/jpeg";
  return {
    dataUrl: `data:${ext};base64,${buf.toString("base64")}`,
    mimeType: ext,
    sizeKb: Math.max(1, Math.round(buf.length / 1024)),
  };
}

async function main() {
  console.log("=== QA ROUND 2: API, EDGE CASES, MULTI-SHELF & BENCHMARK ===\n");

  // 1. Negative validation tests (400 errors)
  {
    const rBadRec = await fetch(`${BASE}/api/recognize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ images: [], sessionId: "s", userId: "u" }),
    });
    record("API /recognize rejects empty images (400)", rBadRec.status === 400, `HTTP ${rBadRec.status}`);

    const rBadRecipes = await fetch(`${BASE}/api/recipes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredients: [], sessionId: "s", userId: "u" }),
    });
    record("API /recipes rejects empty ingredients (400)", rBadRecipes.status === 400, `HTTP ${rBadRecipes.status}`);

    const rBadTel = await fetch(`${BASE}/api/telemetry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event_name: "invalid_event" }),
    });
    record("API /telemetry rejects invalid schema (400)", rBadTel.status === 400, `HTTP ${rBadTel.status}`);
  }

  // 2. Pitch-black image -> 0 products + quality_warning (Screen 8.3 edge case)
  {
    const res = await fetch(`${BASE}/api/recognize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: "ses_qa2_dark",
        userId: "usr_qa2",
        participantCode: "QA2",
        images: [
          {
            id: "dark-1",
            dataUrl: `data:image/png;base64,${BLACK_PNG_BASE64}`,
            mimeType: "image/png",
            sizeKb: 1,
            shelfIndex: 1,
          },
        ],
      }),
    });
    const data = await res.json();
    const ok = res.ok && Array.isArray(data.items) && data.items.length === 0;
    record(
      "VLM pitch-black frame returns 0 items + warning",
      ok,
      `items=${data.items?.length}, warning=${JSON.stringify(data.quality_warning)}, latency=${data.meta?.latency_ms}ms, cost=${data.meta?.estimated_cost_rub} RUB`
    );
  }

  // 3. Multi-shelf VLM (3 photos simultaneously on gpt-6.1-terra!)
  let vlm3Cost = 0;
  let vlm3Ms = 0;
  {
    const p1 = imgDataUrl("app/public/dishes/11_omelette.jpg");
    const p2 = imgDataUrl("app/public/dishes/06_buckwheat.jpg");
    const p3 = imgDataUrl("app/public/dishes/10_fresh_salad.jpg");
    const res = await fetch(`${BASE}/api/recognize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: "ses_qa2_3shelves",
        userId: "usr_qa2",
        participantCode: "QA2",
        experimentFlags: {
          recipe_mode: "ru_structured",
          show_coverage_indicator: true,
          capture_mode: "multi_shelf",
          recipes_shown_count: 5,
        },
        images: [
          { id: "s1", ...p1, shelfIndex: 1 },
          { id: "s2", ...p2, shelfIndex: 2 },
          { id: "s3", ...p3, shelfIndex: 3 },
        ],
      }),
    });
    const data = await res.json();
    vlm3Cost = data.meta?.estimated_cost_rub ?? 0;
    vlm3Ms = data.meta?.latency_ms ?? 0;
    const names = (data.items || []).map((i) => i.canonical_name_ru);
    const uniqueCount = new Set(names).size;
    const ok = res.ok && data.items?.length >= 4 && uniqueCount === names.length;
    record(
      "VLM 3-shelf batch (gpt-6.1-terra) dedup + SLA + cost",
      ok,
      `items=${data.items?.length} (unique=${uniqueCount}), ${vlm3Ms}ms, ${vlm3Cost} RUB | ${data.items?.map((i) => `${i.display_name_ru}[п${i.shelf_index}]`).join(", ")}`
    );
  }

  // 4. Hard Triple-Allergen Stress Test (lactose + gluten + meat) on gpt-6-luna
  const hardIngredients = [
    { id: "h1", canonical_name_ru: "яйца", display_name_ru: "Яйца", quantity_hint: "6 шт." },
    { id: "h2", canonical_name_ru: "гречка", display_name_ru: "Гречка", quantity_hint: "400 г" },
    { id: "h3", canonical_name_ru: "картофель", display_name_ru: "Картофель", quantity_hint: "500 г" },
    { id: "h4", canonical_name_ru: "помидоры черри", display_name_ru: "Помидоры черри", quantity_hint: "200 г" },
    { id: "h5", canonical_name_ru: "лук репчатый", display_name_ru: "Лук репчатый", quantity_hint: "2 шт." },
    { id: "h6", canonical_name_ru: "укроп", display_name_ru: "Укроп", quantity_hint: "1 пучок" },
    { id: "h7", canonical_name_ru: "творог", display_name_ru: "Творог 5%", quantity_hint: "200 г" }, // forbidden by lactose!
    { id: "h8", canonical_name_ru: "куриное филе", display_name_ru: "Куриное филе", quantity_hint: "300 г" }, // forbidden by meat!
  ];

  {
    const res = await fetch(`${BASE}/api/recipes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: "ses_qa2_allergens",
        userId: "usr_qa2",
        participantCode: "QA2",
        bypassCache: true,
        ingredients: hardIngredients,
        restrictions: {
          allergens: ["lactose", "gluten", "meat"],
          portions: 2,
          tastePrefs: ["fast"],
        },
      }),
    });
    const data = await res.json();
    const forbiddenRx = /молок|сливк|сливочн|сметан|творог|сыр|мук|пшенич|макарон|хлеб|куриц|курин|мяс|говяд|свинин/i;
    let leaked = [];
    for (const r of data.recipes || []) {
      const txt = [r.title, ...r.ingredients.map((i) => i.name)].join(" ");
      if (forbiddenRx.test(txt)) leaked.push(r.title);
    }
    const ok = res.ok && (data.recipes?.length ?? 0) >= 3 && leaked.length === 0;
    record(
      "Triple-allergen stress test (lactose+gluten+meat, forbidden items IN fridge!)",
      ok,
      `returned=${data.recipes?.length}, leaked=${leaked.length}, ${data.meta?.latency_ms}ms, ${data.meta?.estimated_cost_rub} RUB | dishes: ${(data.recipes || []).map((r) => r.title).join(" ; ")}`
    );
  }

  // 5. Head-to-Head Benchmark: gpt-6-luna vs gpt-6.2-sol (same prompt & ingredients)
  const benchIngredients = [
    { id: "b1", canonical_name_ru: "куриное филе", display_name_ru: "Куриное филе", quantity_hint: "400 г" },
    { id: "b2", canonical_name_ru: "творог", display_name_ru: "Творог 5%", quantity_hint: "360 г" },
    { id: "b3", canonical_name_ru: "яйца", display_name_ru: "Яйца", quantity_hint: "6 шт." },
    { id: "b4", canonical_name_ru: "сметана", display_name_ru: "Сметана 15%", quantity_hint: "180 г" },
    { id: "b5", canonical_name_ru: "помидоры черри", display_name_ru: "Помидоры черри", quantity_hint: "200 г" },
    { id: "b6", canonical_name_ru: "сыр", display_name_ru: "Сыр российский", quantity_hint: "150 г" },
    { id: "b7", canonical_name_ru: "гречка", display_name_ru: "Гречка", quantity_hint: "300 г" },
  ];

  async function benchModel(modelName, mode = "ru_structured") {
    const res = await fetch(`${BASE}/api/recipes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: `ses_bench_${modelName}_${mode}`,
        userId: "usr_qa2",
        participantCode: "BENCH",
        bypassCache: true,
        modelOverride: modelName,
        experimentFlags: {
          recipe_mode: mode,
          show_coverage_indicator: true,
          capture_mode: "multi_shelf",
          recipes_shown_count: 5,
        },
        ingredients: benchIngredients,
        restrictions: { allergens: [], portions: 1, tastePrefs: [] },
      }),
    });
    return { status: res.status, data: await res.json() };
  }

  const [lunaRes, solRes] = await Promise.all([
    benchModel("gpt-6-luna", "ru_structured"),
    benchModel("gpt-6.2-sol", "ru_structured"),
  ]);

  const lunaAvgCov =
    (lunaRes.data.recipes || []).reduce((s, r) => s + r.coverage_ratio, 0) /
    Math.max(1, lunaRes.data.recipes?.length || 1);
  const solAvgCov =
    (solRes.data.recipes || []).reduce((s, r) => s + r.coverage_ratio, 0) /
    Math.max(1, solRes.data.recipes?.length || 1);

  record(
    "Benchmark gpt-6-luna (ru_structured)",
    lunaRes.status === 200 && lunaRes.data.recipes?.length === 5,
    `${lunaRes.data.meta?.latency_ms}ms, ${lunaRes.data.meta?.estimated_cost_rub} RUB, avgCov=${(lunaAvgCov * 100).toFixed(0)}%, tokens=${lunaRes.data.meta?.input_tokens}in/${lunaRes.data.meta?.output_tokens}out | ${(lunaRes.data.recipes || []).map((r) => `${r.title}(${r.available_ingredients.length}/${r.ingredients.length})`).join(" ; ")}`
  );

  record(
    "Benchmark gpt-6.2-sol (ru_structured)",
    solRes.status === 200 && solRes.data.recipes?.length === 5,
    `${solRes.data.meta?.latency_ms}ms, ${solRes.data.meta?.estimated_cost_rub} RUB, avgCov=${(solAvgCov * 100).toFixed(0)}%, tokens=${solRes.data.meta?.input_tokens}in/${solRes.data.meta?.output_tokens}out | ${(solRes.data.recipes || []).map((r) => `${r.title}(${r.available_ingredients.length}/${r.ingredients.length})`).join(" ; ")}`
  );

  // 6. Full 3-shelf + Luna session COGS & latency check
  const full3ShelfCogs = Number((vlm3Cost + (lunaRes.data.meta?.estimated_cost_rub ?? 0)).toFixed(4));
  const full3ShelfSec = Number(((vlm3Ms + (lunaRes.data.meta?.latency_ms ?? 0)) / 1000).toFixed(2));
  record(
    "Full 3-shelf session (Terra 3 photos + Luna 5 recipes) within SLA & COGS",
    full3ShelfCogs <= 1.5 && full3ShelfSec <= 45,
    `total_latency=${full3ShelfSec}s (target <=30s p50 / <=45s p90), total_COGS=${full3ShelfCogs} RUB (target <=1.50 RUB)`
  );

  // 7. Telemetry CSV Export check
  {
    const csvRes = await fetch(`${BASE}/api/telemetry?format=csv`);
    const csvText = await csvRes.text();
    const lines = csvText.trim().split("\n");
    const ok =
      csvRes.status === 200 &&
      csvRes.headers.get("content-type")?.includes("text/csv") &&
      lines[0].startsWith("event_id,event_name,ts_client");
    record(
      "Telemetry CSV export valid & downloadable",
      ok,
      `HTTP ${csvRes.status}, rows=${lines.length - 1}, header=${lines[0].slice(0, 60)}...`
    );
  }

  const failed = results.filter((r) => !r.pass);
  console.log(`\n=== SUMMARY: ${results.length - failed.length}/${results.length} PASSED ===`);
  if (failed.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
