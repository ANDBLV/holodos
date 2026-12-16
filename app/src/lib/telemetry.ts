import type {
  ExperimentFlags,
  TelemetryEvent,
  TelemetryEventName,
} from "@integrations/schemas";

const USER_ID_KEY = "holodos_user_id_v1";
const PID_KEY = "holodos_participant_code_v1";
const FLAGS_KEY = "holodos_experiment_flags_v1";

function randomId(prefix: string): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 12)}`;
}

export function getOrCreateUserId(): string {
  if (typeof window === "undefined") return "usr_ssr";
  let id = localStorage.getItem(USER_ID_KEY);
  if (!id) {
    id = randomId("usr");
    localStorage.setItem(USER_ID_KEY, id);
  }
  return id;
}

export function getParticipantCode(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const pid = params.get("pid")?.trim();
  if (pid) {
    localStorage.setItem(PID_KEY, pid);
    return pid;
  }
  return localStorage.getItem(PID_KEY);
}

export function resolveExperimentFlags(): ExperimentFlags {
  const defaults: ExperimentFlags = {
    recipe_mode: "ru_structured",
    show_coverage_indicator: true,
    capture_mode: "multi_shelf",
    recipes_shown_count: 5,
  };
  if (typeof window === "undefined") return defaults;

  let saved: Partial<ExperimentFlags> = {};
  try {
    const raw = localStorage.getItem(FLAGS_KEY);
    if (raw) saved = JSON.parse(raw) as Partial<ExperimentFlags>;
  } catch {
    saved = {};
  }

  const params = new URLSearchParams(window.location.search);
  const modeParam = params.get("mode");
  const limitParam = params.get("limit");
  const h2Param = params.get("h2");
  const captureParam = params.get("capture");

  const resolved: ExperimentFlags = {
    recipe_mode:
      modeParam === "baseline_llm" || modeParam === "ru_structured"
        ? modeParam
        : saved.recipe_mode ?? defaults.recipe_mode,
    recipes_shown_count:
      limitParam === "3"
        ? 3
        : limitParam === "5"
          ? 5
          : saved.recipes_shown_count ?? defaults.recipes_shown_count,
    show_coverage_indicator:
      h2Param === "0" || h2Param === "false"
        ? false
        : h2Param === "1" || h2Param === "true"
          ? true
          : saved.show_coverage_indicator ?? defaults.show_coverage_indicator,
    capture_mode:
      captureParam === "single" || captureParam === "single_frame"
        ? "single_frame"
        : captureParam === "multi" || captureParam === "multi_shelf"
          ? "multi_shelf"
          : saved.capture_mode ?? defaults.capture_mode,
  };

  try {
    localStorage.setItem(FLAGS_KEY, JSON.stringify(resolved));
  } catch {
    // ignore storage errors
  }

  return resolved;
}

export function saveExperimentFlags(flags: ExperimentFlags): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(FLAGS_KEY, JSON.stringify(flags));
  } catch {
    // ignore
  }
}

export function createSessionId(): string {
  return randomId("ses");
}

export async function trackEvent(
  eventName: TelemetryEventName,
  context: {
    userId: string;
    participantCode: string | null;
    sessionId: string;
    experimentFlags: ExperimentFlags;
  },
  props: Record<string, unknown> = {}
): Promise<void> {
  const payload: TelemetryEvent = {
    event_id: randomId("evt"),
    event_name: eventName,
    ts_client: new Date().toISOString(),
    user_id: context.userId,
    participant_code: context.participantCode,
    session_id: context.sessionId,
    app_version: "1.0.0-mvp",
    experiment_flags: context.experimentFlags,
    props,
  };

  try {
    await fetch("/api/telemetry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Telemetry is best-effort and never blocks UX
  }
}
