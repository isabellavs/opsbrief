import { describe, expect, it, vi } from "vitest";
import { runBrief } from "../src/brief.js";
import { demoSource } from "../src/sources/demo.js";
import type { Source } from "../src/types.js";

const NOW = new Date("2026-12-07T05:30:00Z");
const base = { now: NOW, timeZone: "Africa/Johannesburg", maxItems: 15 };

describe("runBrief", () => {
  it("sends one email with every demo item", async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const result = await runBrief({ ...base, sources: [demoSource], send, dryRun: false });

    expect(send).toHaveBeenCalledOnce();
    expect(result).toMatchObject({ itemCount: 4, failures: [], sent: true });
    expect(send.mock.calls[0]![0].text).toContain("payments-api#128");
  });

  it("does not send in dry-run mode", async () => {
    const send = vi.fn();
    const result = await runBrief({ ...base, sources: [demoSource], send, dryRun: true });

    expect(send).not.toHaveBeenCalled();
    expect(result.sent).toBe(false);
    expect(result.preview).toContain("payments-api#128");
  });

  it("still sends when a source fails", async () => {
    const broken: Source = {
      name: "github",
      collect: async () => {
        throw new Error("rate limited");
      },
    };
    const send = vi.fn().mockResolvedValue(undefined);
    const result = await runBrief({ ...base, sources: [broken, demoSource], send, dryRun: false });

    expect(send).toHaveBeenCalledOnce();
    expect(result.failures).toEqual([{ source: "github", error: "rate limited" }]);
  });
});
