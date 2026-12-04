import { describe, expect, it } from "vitest";
import { collectAll } from "../src/collect.js";
import type { Source } from "../src/types.js";

const NOW = new Date("2026-12-07T05:30:00Z");

const working: Source = {
  name: "working",
  async collect(now) {
    return [{ id: "w:1", source: "working", title: "OK", severity: "normal", since: now }];
  },
};

const broken: Source = {
  name: "broken",
  async collect() {
    throw new Error("401 Bad credentials");
  },
};

const hanging: Source = {
  name: "hanging",
  collect: () => new Promise(() => {}),
};

describe("collectAll", () => {
  it("keeps items from working sources when another source fails", async () => {
    const result = await collectAll([working, broken], NOW);
    expect(result.items.map((i) => i.id)).toEqual(["w:1"]);
    expect(result.failures).toEqual([{ source: "broken", error: "401 Bad credentials" }]);
  });

  it("reports a source that takes too long", async () => {
    const result = await collectAll([hanging, working], NOW, 50);
    expect(result.items).toHaveLength(1);
    expect(result.failures[0]?.source).toBe("hanging");
    expect(result.failures[0]?.error).toMatch(/timed out/);
  });

  it("handles no sources", async () => {
    expect(await collectAll([], NOW)).toEqual({ items: [], failures: [] });
  });
});
