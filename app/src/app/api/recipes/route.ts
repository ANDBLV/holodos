import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateRecipesWithFallback } from "@integrations/ai-adapter";
import {
  ConfirmedIngredientSchema,
  ExperimentFlagsSchema,
  UserRestrictionsSchema,
} from "@integrations/schemas";
import { ensureRootEnvLoaded } from "@/lib/env";
import { persistRecommendation } from "@/lib/storage";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestBodySchema = z.object({
  ingredients: z.array(ConfirmedIngredientSchema).min(1).max(40),
  restrictions: UserRestrictionsSchema.default({
    allergens: [],
    portions: 1,
    tastePrefs: [],
  }),
  sessionId: z.string().min(1),
  userId: z.string().min(1),
  participantCode: z.string().nullable().optional(),
  experimentFlags: ExperimentFlagsSchema.optional(),
  modelOverride: z.string().optional(),
  bypassCache: z.boolean().optional(),
  useMock: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  ensureRootEnvLoaded();

  try {
    const body = await req.json();
    const parsed = RequestBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некорректный список продуктов", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      ingredients,
      restrictions,
      sessionId,
      userId,
      participantCode,
      experimentFlags,
      modelOverride,
      bypassCache,
      useMock,
    } = parsed.data;

    const mode = experimentFlags?.recipe_mode ?? "ru_structured";
    const shownCount = experimentFlags?.recipes_shown_count ?? 5;
    const showCoverage = experimentFlags?.show_coverage_indicator ?? true;

    const result = await generateRecipesWithFallback(ingredients, restrictions, {
      mode,
      count: 5,
      modelOverride,
      bypassCache,
      providerOverride: useMock ? "mock" : undefined,
      allowMockFallback: false,
    });

    await persistRecommendation({
      session_id: sessionId,
      user_id: userId,
      participant_code: participantCode ?? null,
      source: result.source,
      llm_provider: result.meta.provider,
      llm_model: result.meta.model,
      llm_prompt_version: result.meta.prompt_version,
      llm_latency_ms: result.meta.latency_ms,
      llm_input_tokens: result.meta.input_tokens,
      llm_output_tokens: result.meta.output_tokens,
      llm_cost_rub: result.meta.estimated_cost_rub,
      shown_count: shownCount,
      show_coverage_indicator: showCoverage,
      recipes_payload: result.recipes,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ошибка подбора рецептов";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
