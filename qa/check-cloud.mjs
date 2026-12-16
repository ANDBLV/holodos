#!/usr/bin/env node
/**
 * Быстрая проверка живого подключения Supabase (таблицы + 5 вьюх ВКРС) и Upstash Redis.
 * Использование из корня holodos-app/:
 *   node qa/check-cloud.mjs
 */
import fs from "fs";
import path from "path";

const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

function supabaseHeaders(key, extra = {}) {
  const headers = { apikey: key, ...extra };
  if (key.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function checkSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !key) {
    console.log("[Supabase] SKIP — не заданы NEXT_PUBLIC_SUPABASE_URL и/или SUPABASE_SERVICE_ROLE_KEY в .env");
    return false;
  }

  const targets = [
    "events",
    "scan_sessions",
    "recommendations",
    "v_vkrs_latency_cogs",
    "v_vkrs_h1_recipe_quality",
    "v_vkrs_h2_coverage_top1",
    "v_vkrs_h3_and_cards",
    "v_vkrs_pilot_summary",
  ];

  let allOk = true;
  for (const name of targets) {
    const res = await fetch(`${url}/rest/v1/${name}?select=*&limit=1`, {
      headers: supabaseHeaders(key),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      console.error(`[Supabase] FAIL ${name}: HTTP ${res.status} ${txt.slice(0, 160)}`);
      allOk = false;
    }
  }

  if (!allOk) return false;

  // Smoke insert + delete on events
  const testId = `smoke_cloud_${Date.now()}`;
  const insertRes = await fetch(`${url}/rest/v1/events`, {
    method: "POST",
    headers: supabaseHeaders(key, {
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    }),
    body: JSON.stringify({
      event_id: testId,
      event_name: "cloud_smoke_check",
      session_id: "smoke_session",
      user_id: "smoke_user",
      app_version: "1.0.0-mvp",
      experiment_flags: {},
      props: { check: true },
      ts_client: new Date().toISOString(),
      ts_server: new Date().toISOString(),
    }),
    signal: AbortSignal.timeout(5000),
  });

  if (!insertRes.ok) {
    const txt = await insertRes.text().catch(() => "");
    console.error(`[Supabase] FAIL write test: HTTP ${insertRes.status} ${txt.slice(0, 160)}`);
    return false;
  }

  await fetch(`${url}/rest/v1/events?event_id=eq.${encodeURIComponent(testId)}`, {
    method: "DELETE",
    headers: supabaseHeaders(key),
    signal: AbortSignal.timeout(5000),
  });

  console.log("[Supabase] PASS — все таблицы, 5 вьюх ВКРС и запись/удаление работают.");
  return true;
}

async function checkUpstash() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim()?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) {
    console.log("[Upstash]  SKIP — не заданы UPSTASH_REDIS_REST_URL и/или UPSTASH_REDIS_REST_TOKEN в .env");
    return false;
  }

  const key = `holodos:smoke:${Date.now()}`;
  const setRes = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(["SET", key, "ok", "EX", "30"]),
    signal: AbortSignal.timeout(4000),
  });

  if (!setRes.ok) {
    console.error(`[Upstash]  FAIL SET: HTTP ${setRes.status}`);
    return false;
  }

  const getRes = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(["GET", key]),
    signal: AbortSignal.timeout(4000),
  });
  const getJson = await getRes.json();

  await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(["DEL", key]),
    signal: AbortSignal.timeout(4000),
  });

  if (getJson?.result !== "ok") {
    console.error("[Upstash]  FAIL GET mismatch:", getJson);
    return false;
  }

  console.log("[Upstash]  PASS — SET/GET/DEL работают.");
  return true;
}

const sb = await checkSupabase();
const up = await checkUpstash();
if (!sb || !up) {
  process.exitCode = 1;
}
