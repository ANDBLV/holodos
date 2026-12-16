import { estimateCallCost } from "../pricing";
import { resolveProductVisual } from "../product-catalog";
import {
  buildRecipesSystemPrompt,
  buildRecipesUserPrompt,
  PROMPT_VERSIONS,
  VLM_RECOGNIZE_SYSTEM_PROMPT,
} from "../prompts";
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

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    return { mimeType: "image/jpeg", base64: dataUrl };
  }
  return { mimeType: match[1], base64: match[2] };
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

/**
 * Fallback #2 adapter: Google Gemini REST API (DEC-002 / DEC-012).
 * Activated automatically by router when GOOGLE_AI_API_KEY is present in .env.
 */
export class GeminiAIAdapter implements AIProviderAdapter {
  readonly id = "google" as const;

  isConfigured(): boolean {
    return Boolean(process.env.GOOGLE_AI_API_KEY?.trim());
  }

  private getApiKey(): string {
    const key = process.env.GOOGLE_AI_API_KEY?.trim();
    if (!key) throw new Error("GOOGLE_AI_API_KEY is not configured");
    return key;
  }

  async recognizeProducts(
    images: CompressedImage[],
    options?: RecognizeOptions
  ): Promise<RecognitionResult> {
    const t0 = Date.now();
    const model =
      options?.modelOverride ||
      process.env.GOOGLE_VLM_MODEL?.trim() ||
      "gemini-2.5-flash";
    const key = this.getApiKey();

    const parts = [
      {
        text: `${VLM_RECOGNIZE_SYSTEM_PROMPT}\n\nВерни строго JSON объект вида {"quality_warning": string|null, "items": [{"canonical_name_ru": string, "display_name_ru": string, "category": string, "quantity_hint": string|null, "confidence": number, "shelf_index": number, "urgent_hint": boolean, "brand_hint": string|null}]}.`,
      },
      ...images.map((img) => {
        const { mimeType, base64 } = parseDataUrl(img.dataUrl);
        return { inlineData: { mimeType, data: base64 } };
      }),
    ];

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: { responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(options?.timeoutMs ?? 25000),
      }
    );

    if (!res.ok) {
      throw new Error(`Gemini VLM HTTP ${res.status}: ${await res.text()}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const parsed = JSON.parse(extractJsonText(text)) as {
      quality_warning?: string | null;
      items?: Array<Record<string, unknown>>;
    };

    const inTok = data.usageMetadata?.promptTokenCount ?? 0;
    const outTok = data.usageMetadata?.candidatesTokenCount ?? 0;
    const cost = estimateCallCost(model, inTok, outTok, 0);

    return {
      quality_warning: parsed.quality_warning ?? null,
      items: (parsed.items ?? []).map((it, idx) => {
        const canon = String(it.canonical_name_ru ?? it.display_name_ru ?? "продукт");
        const vis = resolveProductVisual(canon, it.category ? String(it.category) : null);
        return {
          id: `prod-${idx + 1}-${canon.toLowerCase().replace(/\s+/g, "_")}`,
          canonical_name_ru: canon,
          display_name_ru: String(it.display_name_ru ?? it.canonical_name_ru ?? "Продукт"),
          category: vis.category,
          quantity_hint: it.quantity_hint ? String(it.quantity_hint) : null,
          confidence: Number(it.confidence ?? 0.8),
          shelf_index: Math.min(3, Math.max(1, Number(it.shelf_index ?? 1))),
          urgent_hint: Boolean(it.urgent_hint),
          brand_hint: it.brand_hint ? String(it.brand_hint) : null,
          visual_key: vis.key,
          visual_url: vis.imageUrl,
        };
      }),
      meta: {
        provider: "google",
        model,
        prompt_version: PROMPT_VERSIONS.vlm,
        latency_ms: Date.now() - t0,
        input_tokens: inTok,
        cached_input_tokens: 0,
        output_tokens: outTok,
        estimated_cost_usd: cost.usd,
        estimated_cost_rub: cost.rub,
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
    const model =
      options.modelOverride ||
      process.env.GOOGLE_RECIPE_MODEL?.trim() ||
      "gemini-2.5-flash";
    const key = this.getApiKey();

    const sys = buildRecipesSystemPrompt(options.mode);
    const usr = buildRecipesUserPrompt(ingredients, restrictions);
    const repair = options.repairHint ? `\nИсправь: ${options.repairHint}` : "";

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sys }] },
          contents: [{ role: "user", parts: [{ text: usr + repair }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(options.timeoutMs ?? 28000),
      }
    );

    if (!res.ok) {
      throw new Error(`Gemini LLM HTTP ${res.status}: ${await res.text()}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{"recipes":[]}';
    const parsed = JSON.parse(extractJsonText(text)) as { recipes?: RawLLMRecipe[] };

    const inTok = data.usageMetadata?.promptTokenCount ?? 0;
    const outTok = data.usageMetadata?.candidatesTokenCount ?? 0;
    const cost = estimateCallCost(model, inTok, outTok, 0);
    const validated = validateAndNormalizeRecipes(
      parsed.recipes ?? [],
      ingredients,
      restrictions.allergens
    );

    return {
      recipes: validated.recipes,
      source: options.mode,
      meta: {
        provider: "google",
        model,
        prompt_version:
          options.mode === "baseline_llm"
            ? PROMPT_VERSIONS.recipesBaseline
            : PROMPT_VERSIONS.recipesRu,
        latency_ms: Date.now() - t0,
        input_tokens: inTok,
        cached_input_tokens: 0,
        output_tokens: outTok,
        estimated_cost_usd: cost.usd,
        estimated_cost_rub: cost.rub,
        fallback_used: false,
        cache_hit: false,
      },
      validation_notes: validated.notes,
    };
  }
}
