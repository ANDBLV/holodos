import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recognizeProductsWithFallback } from "@integrations/ai-adapter";
import { CompressedImageSchema, ExperimentFlagsSchema } from "@integrations/schemas";
import { ensureRootEnvLoaded } from "@/lib/env";
import { persistScanSession } from "@/lib/storage";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestBodySchema = z.object({
  images: z.array(CompressedImageSchema).min(1).max(3),
  sessionId: z.string().min(1),
  userId: z.string().min(1),
  participantCode: z.string().nullable().optional(),
  experimentFlags: ExperimentFlagsSchema.optional(),
  modelOverride: z.string().optional(),
  useMock: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  ensureRootEnvLoaded();

  try {
    const body = await req.json();
    const parsed = RequestBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некорректные данные снимков", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { images, sessionId, userId, participantCode, experimentFlags, modelOverride, useMock } =
      parsed.data;

    const result = await recognizeProductsWithFallback(images, {
      locale: "ru",
      modelOverride,
      providerOverride: useMock ? "mock" : undefined,
      allowMockFallback: false,
    });

    await persistScanSession({
      id: sessionId,
      user_id: userId,
      participant_code: participantCode ?? null,
      experiment_flags: experimentFlags ?? {},
      capture_mode: experimentFlags?.capture_mode ?? "multi_shelf",
      photos_count: images.length,
      vlm_provider: result.meta.provider,
      vlm_model: result.meta.model,
      vlm_prompt_version: result.meta.prompt_version,
      vlm_latency_ms: result.meta.latency_ms,
      vlm_input_tokens: result.meta.input_tokens,
      vlm_output_tokens: result.meta.output_tokens,
      vlm_cost_rub: result.meta.estimated_cost_rub,
      recognized_raw: result.items,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ошибка распознавания";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
