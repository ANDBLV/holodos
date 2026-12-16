import crypto from "crypto";
import type { ConfirmedIngredient, GeneratedRecipe, UserRestrictions } from "./schemas";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const DEFAULT_TTL_SEC = 60 * 60 * 24; // 24 hours (no Spoonacular 1h restriction per DEC-012!)

function getUpstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

export function buildRecipeCacheKey(
  ingredients: ConfirmedIngredient[],
  restrictions: UserRestrictions,
  mode: "ru_structured" | "baseline_llm",
  promptVersion: string
): string {
  const normIngs = ingredients
    .map((i) => i.canonical_name_ru.toLowerCase().replace(/ё/g, "е").trim())
    .sort()
    .join("|");
  const normAllergens = [...restrictions.allergens].sort().join(",");
  const normPrefs = [...restrictions.tastePrefs].sort().join(",");
  const raw = `${promptVersion}::${mode}::${normIngs}::a=${normAllergens}::p=${normPrefs}`;
  const hash = crypto.createHash("sha256").update(raw).digest("hex").slice(0, 24);
  return `holodos:recipes:${hash}`;
}

export async function getCachedRecipes(
  key: string
): Promise<GeneratedRecipe[] | null> {
  const upstash = getUpstashConfig();
  if (upstash) {
    try {
      const res = await fetch(upstash.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${upstash.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["GET", key]),
        signal: AbortSignal.timeout(2000),
      });
      if (res.ok) {
        const json = (await res.json()) as { result?: string | null };
        if (json.result) {
          return JSON.parse(json.result) as GeneratedRecipe[];
        }
      }
    } catch {
      // Fallback to in-memory cache silently
    }
  }

  const local = memoryCache.get(key) as CacheEntry<GeneratedRecipe[]> | undefined;
  if (!local) return null;
  if (Date.now() > local.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return local.value;
}

export async function setCachedRecipes(
  key: string,
  recipes: GeneratedRecipe[],
  ttlSec = DEFAULT_TTL_SEC
): Promise<void> {
  memoryCache.set(key, {
    value: recipes,
    expiresAt: Date.now() + ttlSec * 1000,
  });

  const upstash = getUpstashConfig();
  if (upstash) {
    try {
      await fetch(upstash.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${upstash.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["SET", key, JSON.stringify(recipes), "EX", String(ttlSec)]),
        signal: AbortSignal.timeout(2500),
      });
    } catch {
      // Non-fatal cache write error
    }
  }
}

export function getCacheBackendStatus(): "upstash-redis" | "in-memory" {
  return getUpstashConfig() ? "upstash-redis" : "in-memory";
}
