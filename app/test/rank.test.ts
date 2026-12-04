import { describe, expect, it } from "vitest";
import { isUrgent, rank, scoreItem } from "../src/rank.js";
import type { BriefItem } from "../src/types.js";

const NOW = new Date("2026-12-07T05:30:00Z");
const DAY = 86_400_000;

function item(overrides: Partial<BriefItem> = {}): BriefItem {
  return {
    id: "test:1",
    source: "test",
    title: "Something",
    severity: "normal",
    since: NOW,
    ...overrides,
  };
}

describe("scoreItem", () => {
  it("starts from the severity", () => {
    expect(scoreItem(item({ severity: "critical" }), NOW).score).toBe(100);
    expect(scoreItem(item({ severity: "low" }), NOW).score).toBe(10);
  });

  it("adds points for each day an item has waited, capped", () => {
    const threeDays = scoreItem(item({ since: new Date(NOW.getTime() - 3 * DAY) }), NOW);
    expect(threeDays.score).toBe(30 + 15);
    expect(threeDays.reasons).toContain("waiting 3d (+15)");

    const ages = scoreItem(item({ since: new Date(NOW.getTime() - 90 * DAY) }), NOW);
    expect(ages.score).toBe(30 + 40);
  });

  it("adds more points the closer the deadline is", () => {
    const overdue = scoreItem(item({ dueAt: new Date(NOW.getTime() - 2 * DAY) }), NOW);
    const thisWeek = scoreItem(item({ dueAt: new Date(NOW.getTime() + 2 * DAY) }), NOW);
    const thisMonth = scoreItem(item({ dueAt: new Date(NOW.getTime() + 20 * DAY) }), NOW);
    const later = scoreItem(item({ dueAt: new Date(NOW.getTime() + 90 * DAY) }), NOW);

    expect(overdue.score).toBe(80);
    expect(overdue.reasons).toContain("overdue by 2d (+50)");
    expect(thisWeek.score).toBe(60);
    expect(thisMonth.score).toBe(40);
    expect(later.score).toBe(30);
  });
});

describe("rank", () => {
  it("orders by score, then by who has waited longest", () => {
    const ranked = rank(
      [
        item({ id: "low", severity: "low" }),
        item({ id: "high-new", severity: "high" }),
        item({ id: "high-old", severity: "high", since: new Date(NOW.getTime() - 12 * 3_600_000) }),
        item({ id: "critical", severity: "critical" }),
      ],
      NOW,
    );
    expect(ranked.map((r) => r.id)).toEqual(["critical", "high-old", "high-new", "low"]);
  });

  it("keeps only the top items", () => {
    const many = Array.from({ length: 30 }, (_, i) => item({ id: `i${i}` }));
    expect(rank(many, NOW, 15)).toHaveLength(15);
  });

  it("flags items at or above the urgent score", () => {
    const [critical, normal] = rank(
      [item({ id: "c", severity: "critical" }), item({ id: "n" })],
      NOW,
    );
    expect(isUrgent(critical!)).toBe(true);
    expect(isUrgent(normal!)).toBe(false);
  });
});
