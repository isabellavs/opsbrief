import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";

const minimal = { FROM_ADDRESS: "brief@example.com", TO_ADDRESS: "me@example.com" };

describe("loadConfig", () => {
  it("applies defaults", () => {
    expect(loadConfig(minimal)).toEqual({
      fromAddress: "brief@example.com",
      toAddress: "me@example.com",
      timeZone: "Africa/Johannesburg",
      maxItems: 15,
      enableDemoSource: false,
      dryRun: false,
    });
  });

  it("fails fast when an address is missing", () => {
    expect(() => loadConfig({ TO_ADDRESS: "me@example.com" })).toThrow(/FROM_ADDRESS/);
  });

  it("rejects a bad MAX_ITEMS", () => {
    expect(() => loadConfig({ ...minimal, MAX_ITEMS: "ten" })).toThrow(/positive integer/);
  });
});
