import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { emptyAnswers, hasWarningSign, normalizeAnswers, suspectedFoodsText, type Answers } from "./questions";

const KEY = "sibo-compass-v1";
type State = { sessionId: string | null; answers: Answers; saveError?: boolean };
let state: State = { sessionId: null, answers: emptyAnswers };
let hydrated = false;
const listeners = new Set<() => void>();

function load() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { answers?: Partial<Answers> | null };
      state = { ...state, ...parsed, answers: normalizeAnswers(parsed?.answers) };
    }
  } catch {}
  listeners.forEach((l) => l());
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((l) => l());
}

const serverState: State = { sessionId: null, answers: emptyAnswers };
export function useFlow() {
  const s = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      queueMicrotask(load);
      return () => listeners.delete(cb);
    },
    () => state,
    () => serverState,
  );
  return s;
}

export function setAnswers(patch: Partial<Answers>) {
  state = { ...state, answers: { ...state.answers, ...patch } };
  save();
}

const SKEY = "sibo-compass-session";
type Sess = { sessionId: string; priceArm: "A" | "B"; priceShownUsd: 199 | 99 };
function readSess(): Sess | null {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(sessionStorage.getItem(SKEY) || "null") as Sess | null; } catch { return null; }
}

/** Picks A/B 50/50 once per session. A = $199, B = $99. */
export function pickArm(rand: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32): "A" | "B" {
  return rand() < 0.5 ? "A" : "B";
}
export function priceFor(arm: "A" | "B"): 199 | 99 {
  return arm === "A" ? 199 : 99;
}

/** Creates the session row on Start, with its price picked once. */
export function startSession() {
  const arm = pickArm();
  const sess: Sess = { sessionId: crypto.randomUUID(), priceArm: arm, priceShownUsd: priceFor(arm) };
  try { sessionStorage.setItem(SKEY, JSON.stringify(sess)); } catch {}
  state = { sessionId: sess.sessionId, answers: emptyAnswers };
  save();
  supabase
    .rpc("start_session", { p_id: sess.sessionId, p_price_arm: arm, p_channel: getChannel(), p_is_test: isTestBrowser() } as never)
    .then(({ error }) => error && console.warn("session start failed", error.message));
  return sess.sessionId;
}

/** The session's saved price; starts a session only if none exists yet. Never re-picks. */
export function getSessionPrice(): Sess {
  return readSess() ?? (startSession(), readSess()!);
}

export function resetFlow() {
  state = { sessionId: null, answers: emptyAnswers };
  try { sessionStorage.removeItem(SKEY); } catch {}
  save();
}

export function getSessionId() {
  return readSess()?.sessionId ?? null;
}

/* ---- Channel and test flag (per browser) ---- */
const META_KEY = "sibo-compass-meta";
const TEST_KEY = "sibo-compass-test";
type Meta = { channel?: string };
function readMeta(): Meta {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(META_KEY) || "{}") as Meta; } catch { return {}; }
}
function writeMeta(m: Meta) {
  try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch {}
}
/** Reads ?src= on the first page load only, and ?test=1 to mark this browser as a team test browser. */
export function initChannel(search: string) {
  const q = new URLSearchParams(search);
  if (q.get("test") === "1") try { localStorage.setItem(TEST_KEY, "1"); } catch {}
  const m = readMeta();
  if (m.channel) return;
  const src = q.get("src")?.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
  writeMeta({ ...m, channel: src || "direct" });
}
export function getChannel() {
  return readMeta().channel ?? "direct";
}
export function isTestBrowser() {
  try { return localStorage.getItem(TEST_KEY) === "1"; } catch { return false; }
}

/** Logs each event name at most once per session (or once per tab before Start). Never throws. */
export function track(event: string, valueUsd?: number | null) {
  const sess = readSess();
  const key = `sibo-ev:${sess?.sessionId ?? "none"}:${event}`;
  try { if (sessionStorage.getItem(key)) return; } catch {}
  if (pending.has(key)) return;
  pending.add(key);
  supabase
    .from("events")
    .insert({
      event_name: event,
      session_id: sess?.sessionId ?? null,
      price_arm: sess?.priceArm ?? null,
      price_shown_usd: sess?.priceShownUsd ?? null,
      channel: getChannel(),
      is_test: isTestBrowser(),
      value_usd: valueUsd ?? null,
    })
    .then(({ error }) => {
      pending.delete(key);
      if (error) return console.warn("track failed", error.message);
      try { sessionStorage.setItem(key, "1"); } catch {}
    });
}
const pending = new Set<string>();

/** Saves current answers. Returns false on failure (caller may show a notice). */
export async function persistSession(step: string): Promise<boolean> {
  load();
  const sid = getSessionId() ?? startSession();
  const a = state.answers;
  try {
    const { error } = await supabase.rpc("save_session", {
      p_id: sid,
      p_symptoms: a.symptoms,
      p_frequency: a.frequency ?? undefined,
      p_duration: a.duration ?? undefined,
      p_meal_pattern: a.mealPattern ?? undefined,
      p_suspected_foods: suspectedFoodsText(a) || undefined,
      p_tried: a.tried,
      p_diagnosis_status: a.diagnosisStatus ?? undefined,
      p_alarm_triggered: hasWarningSign(a.safety),
      p_reached_step: step,
    } as never);
    if (error) throw error;
    if (state.saveError) { state = { ...state, saveError: false }; save(); }
    return true;
  } catch (e) {
    console.warn("save failed", e);
    state = { ...state, saveError: true };
    save();
    return false;
  }
}
