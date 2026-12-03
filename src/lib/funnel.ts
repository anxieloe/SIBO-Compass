export type Ev = { session_id: string | null; event_name: string; is_test?: boolean | null; price_arm?: string | null; channel?: string | null };

/** Linear funnel order. A session counts at a step if it reached that step or any later one. */
export const FUNNEL: [string, string][] = [
  ["Started", "start_click"],
  ["Symptoms done", "symptoms_done"],
  ["Meals done", "meals_done"],
  ["Tried done", "tried_done"],
  ["Safety done", "safety_done"],
  ["Viewed summary", "summary_view"],
  ["Viewed next steps", "next_view"],
  ["Viewed early access", "early_access_view"],
];

/** Drops events without a session and events from excluded (test) sessions. */
export function cleanEvents(events: Ev[], excluded: Set<string>): Ev[] {
  return events.filter((e) => e.session_id && !excluded.has(e.session_id));
}

/** Unique sessions that fired an event at least once. */
export function uniqueSessions(events: Ev[], name: string): Set<string> {
  return new Set(events.filter((e) => e.event_name === name).map((e) => e.session_id!));
}

/** Unique sessions per funnel step; never increases from one step to the next. */
export function funnelCounts(events: Ev[]): number[] {
  const furthest = new Map<string, number>();
  for (const e of events) {
    const i = FUNNEL.findIndex(([, n]) => n === e.event_name);
    if (i < 0 || !e.session_id) continue;
    furthest.set(e.session_id, Math.max(furthest.get(e.session_id) ?? -1, i));
  }
  return FUNNEL.map((_, i) => [...furthest.values()].filter((f) => f >= i).length);
}

/** Unique sessions that clicked early access, among those that viewed /next, and the viewer count. */
export function earlyAccessClicks(events: Ev[]): { clicks: number; views: number } {
  const viewed = uniqueSessions(events, "next_view");
  const clicked = new Set([...uniqueSessions(events, "early_access_click"), ...uniqueSessions(events, "reserve_click")]);
  return { clicks: [...clicked].filter((s) => viewed.has(s)).length, views: viewed.size };
}

export type PriceRow = {
  arm: "A" | "B";
  channel: string;
  viewed: number;
  clicked: number;
  submitted: number;
  fairPrice: number;
  callOptIn: number;
  rate: string;
};

/** Per arm and channel, unique people at each experiment step. Arm/channel come from the person's own events. */
export function priceExperiment(events: Ev[]): PriceRow[] {
  const person = new Map<string, { arm?: "A" | "B"; channel?: string; did: Set<string> }>();
  for (const e of events) {
    if (!e.session_id) continue;
    const p = person.get(e.session_id) ?? { did: new Set<string>() };
    if (!p.arm && (e.price_arm === "A" || e.price_arm === "B")) p.arm = e.price_arm;
    if (!p.channel && e.channel) p.channel = e.channel;
    p.did.add(e.event_name);
    person.set(e.session_id, p);
  }
  const rows = new Map<string, PriceRow>();
  for (const p of person.values()) {
    if (!p.arm) continue;
    const channel = p.channel ?? "direct";
    const key = `${p.arm}|${channel}`;
    const r = rows.get(key) ?? { arm: p.arm, channel, viewed: 0, clicked: 0, submitted: 0, fairPrice: 0, callOptIn: 0, rate: "" };
    if (p.did.has("pricing_view") || p.did.has("price_view")) r.viewed++;
    if (p.did.has("reserve_click")) r.clicked++;
    if (p.did.has("reserve_submit")) r.submitted++;
    if (p.did.has("fair_price_answered") || p.did.has("fair_price_submit")) r.fairPrice++;
    if (p.did.has("call_opt_in")) r.callOptIn++;
    rows.set(key, r);
  }
  return [...rows.values()]
    .map((r) => ({ ...r, rate: r.viewed ? `${Math.round((r.submitted / r.viewed) * 1000) / 10}%` : "—" }))
    .sort((a, b) => a.arm.localeCompare(b.arm) || a.channel.localeCompare(b.channel));
}

export const OTHER_BEHAVIOR: [string, string][] = [
  ["Viewed recipes", "recipe_view"],
  ["Clicked a support group", "support_group_click"],
  ["Started a booking", "booking_start"],
  ["Sent a booking request (preview)", "booking_request"],
];

/** Dollar value for a fair-price answer: the middle of the range, null for "Not sure". */
export function fairPriceUsd(label: string | null): number | null {
  const map: Record<string, number> = {
    "Under $25": 12.5, "$25-$49": 37, "$50-$99": 74.5, "$100-$149": 124.5,
    "$150-$199": 174.5, "$200-$300": 250,
  };
  return label && label in map ? map[label]! : null;
}

export type PriceSession = { id: string; price_shown_usd: number | null; is_test: boolean; created_at: string };
export type PriceEv = { session_id: string | null; event_name: string; is_test?: boolean | null };
export const PRICE_EVENTS = ["start_click", "summary_view", "price_view", "reserve_click", "reserve_submit", "fair_price_submit", "call_opt_in"] as const;
export type PriceTableRow = { price: number; viewed: number; reserved: number; rate: string; counts: Record<string, number> };

/** One row per price. Only non-test sessions with a saved price; each session counted once per event. */
export function priceTable(sessions: PriceSession[], events: PriceEv[], excluded: Set<string> = new Set()) {
  const ok = sessions.filter((s) => !s.is_test && s.price_shown_usd != null && !excluded.has(s.id));
  const priceOf = new Map(ok.map((s) => [s.id, s.price_shown_usd!]));
  const did = new Map<string, Set<string>>();
  for (const e of events) {
    if (!e.session_id || e.is_test || !priceOf.has(e.session_id)) continue;
    (did.get(e.session_id) ?? did.set(e.session_id, new Set()).get(e.session_id)!).add(e.event_name);
  }
  const prices = [...new Set(priceOf.values())].sort((a, b) => b - a);
  const rows: PriceTableRow[] = prices.map((price) => {
    const ids = [...priceOf].filter(([, p]) => p === price).map(([id]) => id);
    const has = (id: string, n: string) => did.get(id)?.has(n) ?? false;
    const viewedIds = ids.filter((id) => has(id, "price_view"));
    const reserved = viewedIds.filter((id) => has(id, "reserve_submit")).length;
    const counts = Object.fromEntries(PRICE_EVENTS.map((n) => [n, ids.filter((id) => has(id, n)).length]));
    return { price, viewed: viewedIds.length, reserved, rate: viewedIds.length ? `${Math.round((reserved / viewedIds.length) * 1000) / 10}%` : "—", counts };
  });
  const dates = ok.map((s) => s.created_at).sort();
  return { rows, from: dates[0] ?? null, to: dates[dates.length - 1] ?? null };
}
