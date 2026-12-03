import { describe, expect, it } from "vitest";
import { cleanEvents, earlyAccessClicks, funnelCounts, uniqueSessions } from "./funnel";

const ev = (s: string, n: string) => ({ session_id: s, event_name: n });

describe("funnel", () => {
  it("counts a refreshing session once", () => {
    expect(uniqueSessions([ev("a", "next_view"), ev("a", "next_view")], "next_view").size).toBe(1);
  });
  it("later steps never exceed earlier ones", () => {
    const c = funnelCounts([ev("a", "start_click"), ev("b", "next_view"), ev("b", "next_view")]);
    expect(c[0]).toBe(2);
    for (let i = 1; i < c.length; i++) expect(c[i]).toBeLessThanOrEqual(c[i - 1]!);
  });
  it("click rate uses unique clickers over unique next viewers", () => {
    const r = earlyAccessClicks([
      ev("a", "next_view"), ev("a", "next_view"), ev("a", "early_access_click"), ev("a", "early_access_click"),
      ev("b", "next_view"),
    ]);
    expect(r).toEqual({ clicks: 1, views: 2 });
  });
  it("excludes test sessions", () => {
    expect(cleanEvents([ev("a", "x"), ev("t", "x")], new Set(["t"]))).toHaveLength(1);
  });
});

describe("price experiment", () => {
  it("counts each person once per arm and channel, with reservation rate", async () => {
    const { priceExperiment } = await import("./funnel");
    const e = (s: string, n: string, arm: string | null, ch = "instagram") => ({ session_id: s, event_name: n, price_arm: arm, channel: ch });
    const rows = priceExperiment([
      e("1", "start_click", null), e("1", "pricing_view", "A"), e("1", "pricing_view", "A"), e("1", "reserve_submit", "A"),
      e("2", "pricing_view", "A"),
      e("3", "pricing_view", "B", "direct"),
    ]);
    expect(rows).toEqual([
      expect.objectContaining({ arm: "A", channel: "instagram", viewed: 2, submitted: 1, rate: "50%" }),
      expect.objectContaining({ arm: "B", channel: "direct", viewed: 1, submitted: 0, rate: "0%" }),
    ]);
  });
});

import { fairPriceUsd, priceTable } from "./funnel";
import { pickArm, priceFor } from "./flow";
describe("price table", () => {
  const s = (id: string, p: number | null, t = false) => ({ id, price_shown_usd: p, is_test: t, created_at: `2026-01-0${id.length}` });
  it("rate is reserved over viewed, counts once, skips tests and missing price", () => {
    const r = priceTable(
      [s("a", 199), s("b", 199), s("c", 99), s("d", 99, true), s("e", null)],
      [
        { session_id: "a", event_name: "price_view" }, { session_id: "a", event_name: "price_view" },
        { session_id: "a", event_name: "reserve_submit" }, { session_id: "a", event_name: "reserve_submit" },
        { session_id: "b", event_name: "price_view" },
        { session_id: "d", event_name: "price_view" }, { session_id: "e", event_name: "price_view" },
      ],
    );
    expect(r.rows.map((x) => [x.price, x.viewed, x.reserved, x.rate])).toEqual([[199, 2, 1, "50%"], [99, 0, 0, "—"]]);
    expect(r.rows[0]!.counts["reserve_submit"]).toBe(1);
  });
  it("arm A is $199, arm B is $99, and both arms get picked", () => {
    expect(priceFor("A")).toBe(199);
    expect(priceFor("B")).toBe(99);
    expect(pickArm(() => 0.1)).toBe("A");
    expect(pickArm(() => 0.9)).toBe("B");
    const seen = new Set(Array.from({ length: 200 }, () => pickArm()));
    expect(seen.size).toBe(2);
  });
  it("fair price uses the range middle", () => {
    expect(fairPriceUsd("$50-$99")).toBe(74.5);
    expect(fairPriceUsd("Not sure")).toBeNull();
  });
});
