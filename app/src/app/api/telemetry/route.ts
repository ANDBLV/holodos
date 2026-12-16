import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { TelemetryEventSchema } from "@integrations/schemas";
import { ensureRootEnvLoaded } from "@/lib/env";
import {
  eventsToCsv,
  persistTelemetryEvent,
  readTelemetryEvents,
} from "@/lib/storage";

export const runtime = "nodejs";

function isAuthorizedExportRequest(req: NextRequest): { ok: boolean; status: number; error?: string } {
  const expected = process.env.TELEMETRY_EXPORT_KEY?.trim();

  if (!expected) {
    if (process.env.NODE_ENV === "production") {
      return {
        ok: false,
        status: 403,
        error: "Telemetry export is disabled in production (TELEMETRY_EXPORT_KEY is not set)",
      };
    }
    return { ok: true, status: 200 };
  }

  const headerKey = req.headers.get("x-telemetry-key")?.trim();
  const authHeader = req.headers.get("authorization")?.trim();
  const bearerKey = authHeader?.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : undefined;
  const queryKey = req.nextUrl.searchParams.get("key")?.trim();

  const provided = headerKey || bearerKey || queryKey || "";
  if (!provided) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  return { ok: true, status: 200 };
}

export async function POST(req: NextRequest) {
  ensureRootEnvLoaded();
  try {
    const body = await req.json();
    const parsed = TelemetryEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid telemetry event", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const res = await persistTelemetryEvent(parsed.data);
    return NextResponse.json({ ok: true, stored: res.stored });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Telemetry error" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  ensureRootEnvLoaded();

  const auth = isAuthorizedExportRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const format = req.nextUrl.searchParams.get("format");
  const { source, rows } = await readTelemetryEvents(1000);

  if (format === "csv") {
    return new NextResponse(eventsToCsv(rows), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="holodos-telemetry.csv"',
      },
    });
  }

  return NextResponse.json({ source, count: rows.length, events: rows });
}
