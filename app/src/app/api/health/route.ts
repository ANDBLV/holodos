import { NextResponse } from "next/server";
import { getAIProvidersStatus } from "@integrations/ai-adapter";
import { getCacheBackendStatus } from "@integrations/cache";
import { ensureRootEnvLoaded } from "@/lib/env";
import { getStorageBackendStatus } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET() {
  ensureRootEnvLoaded();
  return NextResponse.json({
    ok: true,
    product: "ХолодOS",
    version: "1.0.0-mvp",
    ai: getAIProvidersStatus(),
    cache: getCacheBackendStatus(),
    storage: getStorageBackendStatus(),
    pilotFakeDoorPaywall: process.env.PILOT_FAKE_DOOR_PAYWALL !== "false",
  });
}
