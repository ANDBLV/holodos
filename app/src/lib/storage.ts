import fs from "fs";
import path from "path";
import type { TelemetryEvent } from "@integrations/schemas";
import { ensureRootEnvLoaded } from "./env";

ensureRootEnvLoaded();

const LOCAL_DATA_DIR = path.resolve(process.cwd(), ".local-data");
const LOCAL_EVENTS_FILE = path.join(LOCAL_DATA_DIR, "events.jsonl");

function getSupabaseConfig() {
  ensureRootEnvLoaded();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

export function getStorageBackendStatus(): "supabase" | "local-jsonl" {
  return getSupabaseConfig() ? "supabase" : "local-jsonl";
}

function appendLocalLine(filename: string, row: Record<string, unknown>) {
  try {
    fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    fs.appendFileSync(
      path.join(LOCAL_DATA_DIR, filename),
      JSON.stringify(row) + "\n",
      "utf8"
    );
  } catch {
    // Non-fatal in read-only serverless fs
  }
}

function buildSupabaseHeaders(
  key: string,
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: key,
    ...(extra ?? {}),
  };
  // Legacy JWT keys (eyJ...) require Authorization: Bearer;
  // modern Supabase opaque keys (sb_secret_... / sb_publishable_...) MUST use apikey only.
  if (key.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function insertSupabase(
  table: string,
  row: Record<string, unknown>,
  upsert = false
): Promise<boolean> {
  const cfg = getSupabaseConfig();
  if (!cfg) return false;
  try {
    const prefer = upsert
      ? "resolution=merge-duplicates,return=minimal"
      : "return=minimal";
    const res = await fetch(`${cfg.url}/rest/v1/${table}`, {
      method: "POST",
      headers: buildSupabaseHeaders(cfg.key, {
        "Content-Type": "application/json",
        Prefer: prefer,
      }),
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.warn(`[HolodOS] Supabase insert ${table} HTTP ${res.status}: ${body.slice(0, 200)}`);
    }
    return res.ok;
  } catch (err) {
    console.warn(
      `[HolodOS] Supabase insert ${table} failed:`,
      err instanceof Error ? err.message : String(err)
    );
    return false;
  }
}

export async function persistTelemetryEvent(event: TelemetryEvent): Promise<{
  stored: "supabase" | "local-jsonl";
}> {
  const row = {
    event_id: event.event_id,
    event_name: event.event_name,
    session_id: event.session_id,
    user_id: event.user_id,
    participant_code: event.participant_code ?? null,
    app_version: event.app_version,
    experiment_flags: event.experiment_flags,
    props: event.props,
    ts_client: event.ts_client,
    ts_server: new Date().toISOString(),
  };

  const ok = await insertSupabase("events", row, true);
  if (ok) return { stored: "supabase" };

  appendLocalLine("events.jsonl", row);
  return { stored: "local-jsonl" };
}

export async function persistScanSession(row: Record<string, unknown>): Promise<void> {
  const ok = await insertSupabase("scan_sessions", row, true);
  if (!ok) {
    appendLocalLine("scan_sessions.jsonl", {
      ...row,
      created_at: new Date().toISOString(),
    });
  }
}

export async function persistRecommendation(row: Record<string, unknown>): Promise<void> {
  const ok = await insertSupabase("recommendations", row, false);
  if (!ok) {
    appendLocalLine("recommendations.jsonl", {
      ...row,
      created_at: new Date().toISOString(),
    });
  }
}

export async function readTelemetryEvents(
  limit = 1000
): Promise<{ source: "supabase" | "local-jsonl"; rows: Array<Record<string, unknown>> }> {
  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      const res = await fetch(
        `${cfg.url}/rest/v1/events?select=*&order=ts_server.desc&limit=${Math.min(limit, 5000)}`,
        {
          headers: buildSupabaseHeaders(cfg.key),
          signal: AbortSignal.timeout(5000),
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<Record<string, unknown>>;
        return { source: "supabase", rows: rows.reverse() };
      }
    } catch {
      // Fallback to local file
    }
  }
  return { source: "local-jsonl", rows: readLocalEvents(limit) };
}

export function readLocalEvents(limit = 500): Array<Record<string, unknown>> {
  if (!fs.existsSync(LOCAL_EVENTS_FILE)) return [];
  try {
    const lines = fs
      .readFileSync(LOCAL_EVENTS_FILE, "utf8")
      .split(/\r?\n/)
      .filter(Boolean);
    return lines
      .slice(-limit)
      .map((line) => JSON.parse(line) as Record<string, unknown>);
  } catch {
    return [];
  }
}

export function eventsToCsv(rows: Array<Record<string, unknown>>): string {
  const headers = [
    "event_id",
    "event_name",
    "ts_client",
    "ts_server",
    "user_id",
    "participant_code",
    "session_id",
    "app_version",
    "recipe_mode",
    "show_coverage_indicator",
    "capture_mode",
    "recipes_shown_count",
    "props_json",
  ];

  const escapeCsv = (val: unknown): string => {
    const str = val == null ? "" : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.join(",")];
  for (const r of rows) {
    const flags = (r.experiment_flags ?? {}) as Record<string, unknown>;
    lines.push(
      [
        r.event_id,
        r.event_name,
        r.ts_client,
        r.ts_server,
        r.user_id,
        r.participant_code ?? "",
        r.session_id,
        r.app_version ?? "",
        flags.recipe_mode ?? "",
        flags.show_coverage_indicator ?? "",
        flags.capture_mode ?? "",
        flags.recipes_shown_count ?? "",
        JSON.stringify(r.props ?? {}),
      ]
        .map(escapeCsv)
        .join(",")
    );
  }
  return lines.join("\n");
}
