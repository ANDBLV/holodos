import { estimateCallCost } from "../pricing";
import { resolveProductVisual } from "../product-catalog";
import {
  buildRecipesSystemPrompt,
  buildRecipesUserPrompt,
  OPENAI_RECIPES_JSON_SCHEMA,
  OPENAI_VLM_JSON_SCHEMA,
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

interface OpenAIResponsesPayload {
  status?: string;
  incomplete_details?: { reason?: string };
  output_text?: string;
  output?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    input_tokens_details?: {
      cached_tokens?: number;
    };
  };
  error?: { message?: string; code?: string };
}

function extractOutputText(data: OpenAIResponsesPayload): string {
  if (data.status === "incomplete") {
    const reason = data.incomplete_details?.reason || "unknown";
    throw new Error(
      `OpenAI response incomplete (reason: ${reason}, output_tokens: ${data.usage?.output_tokens ?? "?"})`
    );
  }
  if (typeof data.output_text === "string" && data.output_text.trim().length > 0) {
    return data.output_text;
  }
  const msg = data.output?.find((o) => o.type === "message");
  const textPart = msg?.content?.find((c) => typeof c.text === "string");
  if (textPart?.text) return textPart.text;
  throw new Error("OpenAI response did not contain output text");
}

function getReasoningEffort(model: string, task: "vlm" | "recipes"): "none" | "low" {
  // Only *-luna models support reasoning.effort="none"; terra/sol/astra require at least "low".
  if (task === "recipes" && /luna/i.test(model)) {
    return "none";
  }
  return "low";
}

function normalizeId(text: string, idx: number): string {
  const slug = text
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9]+/gi, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 28);
  return `prod-${idx + 1}-${slug || "item"}`;
}

/**
 * Primary production adapter: OpenAI Responses API with strict Structured Outputs.
 * Default pairing (DEC-012):
 *  - VLM: gpt-6.1-terra (fast visual reasoning, $1/$5 per 1M)
 *  - Recipes LLM: gpt-6-luna (structured Russian recipes, $0.10/$0.50 per 1M)
 *  - Benchmark/Reserve: gpt-6.2-sol ($2/$10 per 1M)
 */
export class OpenAIAIAdapter implements AIProviderAdapter {
  readonly id = "openai" as const;

  isConfigured(): boolean {
    return Boolean(process.env.OPENAI_API_KEY?.trim());
  }

  private getApiKey(): string {
    const key = process.env.OPENAI_API_KEY?.trim();
    if (!key) throw new Error("OPENAI_API_KEY is not configured");
    return key;
  }

  private async callResponses(
    body: Record<string, unknown>,
    timeoutMs: number
  ): Promise<OpenAIResponsesPayload> {
    const res = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.getApiKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });

    const json = (await res.json()) as OpenAIResponsesPayload;
    if (!res.ok || json.error) {
      throw new Error(
        `OpenAI API HTTP ${res.status}: ${json.error?.message || JSON.stringify(json)}`
      );
    }
    return json;
  }

  async recognizeProducts(
    images: CompressedImage[],
    options?: RecognizeOptions
  ): Promise<RecognitionResult> {
    const t0 = Date.now();
    const model =
      options?.modelOverride ||
      process.env.OPENAI_VLM_MODEL?.trim() ||
      "gpt-6.1-terra";

    const content: Array<Record<string, unknown>> = [
      {
        type: "input_text",
        text: `Проанализируй ${images.length} фото полок холодильника (нумерация полок от 1 до ${images.length}). Верни дедуплицированный список продуктов строго в JSON-схеме.`,
      },
      ...images.map((img) => ({
        type: "input_image",
        image_url: img.dataUrl,
        detail: "auto",
      })),
    ];

    const data = await this.callResponses(
      {
        model,
        instructions: VLM_RECOGNIZE_SYSTEM_PROMPT,
        reasoning: { effort: getReasoningEffort(model, "vlm") },
        input: [{ role: "user", content }],
        text: {
          format: {
            type: "json_schema",
            name: OPENAI_VLM_JSON_SCHEMA.name,
            strict: OPENAI_VLM_JSON_SCHEMA.strict,
            schema: OPENAI_VLM_JSON_SCHEMA.schema,
          },
        },
        max_output_tokens: 2500,
      },
      options?.timeoutMs ?? 30000
    );

    const rawText = extractOutputText(data);
    const parsed = JSON.parse(rawText) as {
      quality_warning: string | null;
      items: Array<{
        canonical_name_ru: string;
        display_name_ru: string;
        category: string;
        quantity_hint: string | null;
        confidence: number;
        shelf_index: number;
        urgent_hint: boolean;
        brand_hint: string | null;
      }>;
    };

    // Deduplicate defensively by normalized canonical name + attach Layer 1 visual
    const seen = new Set<string>();
    const items = [];
    for (let i = 0; i < (parsed.items ?? []).length; i++) {
      const it = parsed.items[i];
      const norm = it.canonical_name_ru.toLowerCase().replace(/ё/g, "е").trim();
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      const vis = resolveProductVisual(norm, it.category);
      items.push({
        id: normalizeId(norm, items.length),
        canonical_name_ru: norm,
        display_name_ru: it.display_name_ru.trim() || norm,
        category: vis.category,
        quantity_hint: it.quantity_hint?.trim() || null,
        confidence: Math.min(1, Math.max(0, Number(it.confidence ?? 0.85))),
        shelf_index: Math.min(
          Math.max(1, images.length),
          Math.max(1, Math.round(it.shelf_index || 1))
        ),
        urgent_hint: Boolean(it.urgent_hint),
        brand_hint: it.brand_hint?.trim() || null,
        visual_key: vis.key,
        visual_url: vis.imageUrl,
      });
    }

    const inputTokens = data.usage?.input_tokens ?? 0;
    const cachedTokens = data.usage?.input_tokens_details?.cached_tokens ?? 0;
    const outputTokens = data.usage?.output_tokens ?? 0;
    const cost = estimateCallCost(model, inputTokens, outputTokens, cachedTokens);

    return {
      items,
      quality_warning: parsed.quality_warning ?? null,
      meta: {
        provider: "openai",
        model,
        prompt_version: PROMPT_VERSIONS.vlm,
        latency_ms: Date.now() - t0,
        input_tokens: inputTokens,
        cached_input_tokens: cachedTokens,
        output_tokens: outputTokens,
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
      process.env.OPENAI_RECIPE_MODEL?.trim() ||
      "gpt-6-luna";

    const instructions = buildRecipesSystemPrompt(options.mode);
    const userText =
      buildRecipesUserPrompt(ingredients, restrictions) +
      (options.repairHint
        ? `\n\nВАЖНО (повторный запрос — исправь ошибку): ${options.repairHint}`
        : "");

    const data = await this.callResponses(
      {
        model,
        instructions,
        reasoning: { effort: getReasoningEffort(model, "recipes") },
        input: [
          {
            role: "user",
            content: [{ type: "input_text", text: userText }],
          },
        ],
        text: {
          format: {
            type: "json_schema",
            name: OPENAI_RECIPES_JSON_SCHEMA.name,
            strict: OPENAI_RECIPES_JSON_SCHEMA.strict,
            schema: OPENAI_RECIPES_JSON_SCHEMA.schema,
          },
        },
        max_output_tokens: 8000,
      },
      options.timeoutMs ?? (options.modelOverride ? 60000 : 45000)
    );

    const rawText = extractOutputText(data);
    const parsed = JSON.parse(rawText) as { recipes: RawLLMRecipe[] };

    const validated = validateAndNormalizeRecipes(
      parsed.recipes ?? [],
      ingredients,
      restrictions.allergens
    );

    const inputTokens = data.usage?.input_tokens ?? 0;
    const cachedTokens = data.usage?.input_tokens_details?.cached_tokens ?? 0;
    const outputTokens = data.usage?.output_tokens ?? 0;
    const cost = estimateCallCost(model, inputTokens, outputTokens, cachedTokens);

    return {
      recipes: validated.recipes,
      source: options.mode,
      meta: {
        provider: "openai",
        model,
        prompt_version:
          options.mode === "baseline_llm"
            ? PROMPT_VERSIONS.recipesBaseline
            : PROMPT_VERSIONS.recipesRu,
        latency_ms: Date.now() - t0,
        input_tokens: inputTokens,
        cached_input_tokens: cachedTokens,
        output_tokens: outputTokens,
        estimated_cost_usd: cost.usd,
        estimated_cost_rub: cost.rub,
        fallback_used: false,
        cache_hit: false,
      },
      validation_notes: validated.notes,
    };
  }
}
