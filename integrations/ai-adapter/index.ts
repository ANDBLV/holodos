import {
  buildRecipeCacheKey,
  getCachedRecipes,
  setCachedRecipes,
} from "../cache";
import { PROMPT_VERSIONS } from "../prompts";
import type {
  CompressedImage,
  ConfirmedIngredient,
  RecognitionResult,
  RecipeGenerationResult,
  UserRestrictions,
} from "../schemas";
import { detectAllergenViolation } from "../validator";
import { AnthropicAIAdapter } from "./anthropic";
import { GeminiAIAdapter } from "./gemini";
import { MockAIAdapter } from "./mock";
import { OpenAIAIAdapter } from "./openai";
import type {
  AIProviderAdapter,
  AIProviderId,
  GenerateRecipesOptions,
  RecognizeOptions,
} from "./types";

const ADAPTERS: Record<AIProviderId, AIProviderAdapter> = {
  openai: new OpenAIAIAdapter(),
  google: new GeminiAIAdapter(),
  anthropic: new AnthropicAIAdapter(),
  mock: new MockAIAdapter(),
};

function getProviderChain(explicitProvider?: AIProviderId): AIProviderId[] {
  if (explicitProvider) return [explicitProvider];
  const raw = [
    process.env.AI_PRIMARY_PROVIDER || "openai",
    process.env.AI_FALLBACK_PROVIDER || "google",
    process.env.AI_TERTIARY_PROVIDER || "anthropic",
  ];
  const unique: AIProviderId[] = [];
  for (const p of raw) {
    const clean = p.trim().toLowerCase() as AIProviderId;
    if (clean in ADAPTERS && !unique.includes(clean)) {
      unique.push(clean);
    }
  }
  return unique;
}

export function getAIProvidersStatus() {
  return {
    primary: process.env.AI_PRIMARY_PROVIDER || "openai",
    models: {
      vlm: process.env.OPENAI_VLM_MODEL || "gpt-6.1-terra",
      recipe: process.env.OPENAI_RECIPE_MODEL || "gpt-6-luna",
      benchmark: process.env.OPENAI_BENCHMARK_MODEL || "gpt-6.2-sol",
    },
    configured: {
      openai: ADAPTERS.openai.isConfigured(),
      google: ADAPTERS.google.isConfigured(),
      anthropic: ADAPTERS.anthropic.isConfigured(),
    },
  };
}

/**
 * Orchestrates VLM product recognition with automatic fallback across configured providers.
 * Falls back to OpenAI benchmark model (gpt-6.2-sol) if primary model fails and no other provider is configured.
 */
export async function recognizeProductsWithFallback(
  images: CompressedImage[],
  options?: RecognizeOptions & {
    providerOverride?: AIProviderId;
    allowMockFallback?: boolean;
  }
): Promise<RecognitionResult> {
  const chain = getProviderChain(options?.providerOverride).filter((id) =>
    ADAPTERS[id].isConfigured()
  );

  if (chain.length === 0) {
    if (options?.allowMockFallback) {
      return ADAPTERS.mock.recognizeProducts(images, options);
    }
    throw new Error("Ни один AI-провайдер не настроен в .env");
  }

  const errors: string[] = [];
  for (let i = 0; i < chain.length; i++) {
    const providerId = chain[i];
    try {
      const result = await ADAPTERS[providerId].recognizeProducts(images, options);
      result.meta.fallback_used = i > 0;
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`${providerId}: ${message}`);
    }
  }

  // Secondary in-provider fallback: try OpenAI benchmark model (gpt-6.2-sol) if primary OpenAI model failed
  if (
    chain.includes("openai") &&
    !options?.modelOverride &&
    process.env.OPENAI_BENCHMARK_MODEL
  ) {
    try {
      const backup = await ADAPTERS.openai.recognizeProducts(images, {
        ...options,
        modelOverride: process.env.OPENAI_BENCHMARK_MODEL,
      });
      backup.meta.fallback_used = true;
      return backup;
    } catch (err) {
      errors.push(
        `openai(${process.env.OPENAI_BENCHMARK_MODEL}): ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  throw new Error(`Все VLM-провайдеры завершились ошибкой: ${errors.join(" | ")}`);
}

/**
 * Orchestrates Russian recipe generation:
 *  1) Checks Upstash Redis / in-memory cache (0 ms, 0 RUB on hit).
 *  2) Calls primary LLM (gpt-6-luna) with strict Zod/JSON schema + deterministic validator.
 *  3) Retries once with a repair hint if allergen filter dropped too many recipes (< 3 left).
 *  4) Automatically falls back across providers (and gpt-6.1-terra / gpt-6.2-sol inside OpenAI).
 */
export async function generateRecipesWithFallback(
  ingredients: ConfirmedIngredient[],
  restrictions: UserRestrictions,
  options: GenerateRecipesOptions & {
    providerOverride?: AIProviderId;
    bypassCache?: boolean;
    allowMockFallback?: boolean;
  }
): Promise<RecipeGenerationResult> {
  const promptVersion =
    options.mode === "baseline_llm"
      ? PROMPT_VERSIONS.recipesBaseline
      : PROMPT_VERSIONS.recipesRu;

  const cacheKey = buildRecipeCacheKey(
    ingredients,
    restrictions,
    options.mode,
    promptVersion
  );

  if (!options.bypassCache && !options.modelOverride && !options.providerOverride) {
    const cached = await getCachedRecipes(cacheKey);
    if (cached && cached.length >= 3) {
      return {
        recipes: cached,
        source: "cache",
        meta: {
          provider: "openai",
          model: process.env.OPENAI_RECIPE_MODEL || "gpt-6-luna",
          prompt_version: promptVersion,
          latency_ms: 4,
          input_tokens: 0,
          cached_input_tokens: 0,
          output_tokens: 0,
          estimated_cost_usd: 0,
          estimated_cost_rub: 0,
          fallback_used: false,
          cache_hit: true,
        },
        validation_notes: ["Отдано из кэша"],
      };
    }
  }

  const chain = getProviderChain(options.providerOverride).filter((id) =>
    ADAPTERS[id].isConfigured()
  );

  if (chain.length === 0) {
    if (options.allowMockFallback) {
      return ADAPTERS.mock.generateRecipes(ingredients, restrictions, options);
    }
    throw new Error("Ни один AI-провайдер не настроен в .env");
  }

  // Pre-filter ingredients matching user's allergen stop-list BEFORE sending to LLM
  // (e.g. roommate's dairy or meat in the fridge shouldn't bait the LLM into invalid recipes).
  const safeIngredients =
    restrictions.allergens.length > 0
      ? ingredients.filter(
          (i) =>
            !detectAllergenViolation(
              `${i.display_name_ru} ${i.canonical_name_ru}`,
              restrictions.allergens
            )
        )
      : ingredients;
  const promptIngredients = safeIngredients.length > 0 ? safeIngredients : ingredients;

  const errors: string[] = [];
  for (let i = 0; i < chain.length; i++) {
    const providerId = chain[i];
    try {
      let res = await ADAPTERS[providerId].generateRecipes(
        promptIngredients,
        restrictions,
        options
      );

      // Single repair retry if deterministic allergen validator filtered recipes down below 3
      if (res.recipes.length < 3) {
        const repairHint =
          restrictions.allergens.length > 0
            ? `После проверки аллергенов (${restrictions.allergens.join(", ")}) осталось меньше 3 блюд. Сгенерируй ровно 5 блюд строго БЕЗ этих аллергенов.`
            : "Верни ровно 5 полноценных рецептов.";
        res = await ADAPTERS[providerId].generateRecipes(
          promptIngredients,
          restrictions,
          { ...options, repairHint }
        );
      }

      if (res.recipes.length > 0) {
        res.meta.fallback_used = i > 0;
        if (!options.bypassCache && res.recipes.length >= 3) {
          await setCachedRecipes(cacheKey, res.recipes);
        }
        return res;
      }
      errors.push(`${providerId}: 0 valid recipes after allergen validation`);
    } catch (err) {
      errors.push(`${providerId}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // In-provider backup on gpt-6.1-terra if gpt-6-luna failed
  if (chain.includes("openai") && !options.modelOverride) {
    const fallbackModel = process.env.OPENAI_VLM_MODEL || "gpt-6.1-terra";
    try {
      const backup = await ADAPTERS.openai.generateRecipes(
        promptIngredients,
        restrictions,
        { ...options, modelOverride: fallbackModel }
      );
      if (backup.recipes.length > 0) {
        backup.meta.fallback_used = true;
        return backup;
      }
    } catch (err) {
      errors.push(
        `openai(${fallbackModel}): ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  throw new Error(`Все LLM-провайдеры завершились ошибкой: ${errors.join(" | ")}`);
}
