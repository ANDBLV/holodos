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
 * Fallback #3 adapter: Anthropic Claude Messages API (DEC-002 / DEC-012).
 * Activated automatically by router when ANTHROPIC_API_KEY is configured in .env.
 */
export class AnthropicAIAdapter implements AIProviderAdapter {
  readonly id = "anthropic" as const;

  isConfigured(): boolean {
    return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
  }

  private getApiKey(): string {
    const key = process.env.ANTHROPIC_API_KEY?.trim();
    if (!key) throw new Error("ANTHROPIC_API_KEY is not configured");
    return key;
  }

  async recognizeProducts(
    images: CompressedImage[],
    options?: RecognizeOptions
  ): Promise<RecognitionResult> {
    const t0 = Date.now();
    const model =
      options?.modelOverride ||
      process.env.ANTHROPIC_VLM_MODEL?.trim() ||
      "claude-sonnet-4-5";

    const content = [
      ...images.map((img) => {
        const { mimeType, base64 } = parseDataUrl(img.dataUrl);
        return {
          type: "image" as const,
          source: { type: "base64" as const, media_type: mimeType, data: base64 },
        };
      }),
      {
        type: "text" as const,
        text: "Распознай все продукты на этих фото полок и верни строго JSON объект {quality_warning, items[]}.",
      },
    ];

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": this.getApiKey(),
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 1800,
        system: VLM_RECOGNIZE_SYSTEM_PROMPT,
        messages: [{ role: "user", content }],
      }),
      signal: AbortSignal.timeout(options?.timeoutMs ?? 25000),
    });

    if (!res.ok) {
      throw new Error(`Anthropic VLM HTTP ${res.status}: ${await res.text()}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    const text = data.content?.find((c) => c.type === "text")?.text ?? "{}";
    const parsed = JSON.parse(extractJsonText(text)) as {
      quality_warning?: string | null;
      items?: Array<Record<string, unknown>>;
    };

    const inTok = data.usage?.input_tokens ?? 0;
    const outTok = data.usage?.output_tokens ?? 0;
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
        provider: "anthropic",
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
      process.env.ANTHROPIC_RECIPE_MODEL?.trim() ||
      "claude-sonnet-4-5";

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": this.getApiKey(),
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        system: buildRecipesSystemPrompt(options.mode),
        messages: [
          {
            role: "user",
            content:
              buildRecipesUserPrompt(ingredients, restrictions) +
              (options.repairHint ? `\nИсправь: ${options.repairHint}` : ""),
          },
        ],
      }),
      signal: AbortSignal.timeout(options.timeoutMs ?? 28000),
    });

    if (!res.ok) {
      throw new Error(`Anthropic LLM HTTP ${res.status}: ${await res.text()}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    const text = data.content?.find((c) => c.type === "text")?.text ?? '{"recipes":[]}';
    const parsed = JSON.parse(extractJsonText(text)) as { recipes?: RawLLMRecipe[] };

    const inTok = data.usage?.input_tokens ?? 0;
    const outTok = data.usage?.output_tokens ?? 0;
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
        provider: "anthropic",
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
