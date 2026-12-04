import { describe, expect, it } from "vitest";
import { escapeHtml, formatBrief } from "../src/format.js";
import type { RankedItem } from "../src/types.js";

const NOW = new Date("2026-12-07T05:30:00Z"); // Monday 07:30 in Johannesburg
const TZ = "Africa/Johannesburg";

function ranked(overrides: Partial<RankedItem> = {}): RankedItem {
  return {
    id: "t:1",
    source: "test",
    title: "Review requested",
    severity: "high",
    since: NOW,
    score: 60,
    reasons: ["high (+60)"],
    ...overrides,
  };
}

describe("formatBrief", () => {
  it("puts the date, count and urgent count in the subject", () => {
    const { subject } = formatBrief(
      { generatedAt: NOW, items: [ranked(), ranked({ id: "t:2", score: 130 })], failures: [] },
      TZ,
    );
    expect(subject).toBe("opsbrief · Mon 7 Dec · 2 items, 1 urgent");
  });

  it("says so when there is nothing to do", () => {
    const brief = formatBrief({ generatedAt: NOW, items: [], failures: [] }, TZ);
    expect(brief.subject).toBe("opsbrief · Mon 7 Dec · 0 items");
    expect(brief.text).toContain("Nothing needs you this morning.");
  });

  it("lists failed sources so silence is never mistaken for nothing to do", () => {
    const brief = formatBrief(
      { generatedAt: NOW, items: [], failures: [{ source: "github", error: "timed out" }] },
      TZ,
    );
    expect(brief.text).toContain("- github: timed out");
    expect(brief.html).toContain("github: timed out");
  });

  it("escapes titles in the HTML version", () => {
    const brief = formatBrief(
      { generatedAt: NOW, items: [ranked({ title: "<script>alert(1)</script>" })], failures: [] },
      TZ,
    );
    expect(brief.html).not.toContain("<script>");
    expect(brief.html).toContain("&lt;script&gt;");
  });
});

describe("escapeHtml", () => {
  it("escapes the five special characters", () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;",
    );
  });
});
