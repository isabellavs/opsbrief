import type { BriefItem, Source } from "../types.js";

const DAY_MS = 86_400_000;

/**
 * Fake items so the very first deployment sends a realistic-looking brief.
 * Everything here is made up. Turn it off with enable_demo_source = false
 * once real sources are connected.
 */
export const demoSource: Source = {
  name: "demo",
  async collect(now: Date): Promise<BriefItem[]> {
    const daysAgo = (n: number) => new Date(now.getTime() - n * DAY_MS);
    const daysAhead = (n: number) => new Date(now.getTime() + n * DAY_MS);

    return [
      {
        id: "demo:pr:example-org/payments-api#128",
        source: "demo",
        title: "Review requested: example-org/payments-api#128 Add retry to webhook consumer",
        url: "https://github.com/example-org/payments-api/pull/128",
        severity: "high",
        since: daysAgo(3),
      },
      {
        id: "demo:acm:api.example.com",
        source: "demo",
        title: "TLS certificate for api.example.com expires soon",
        severity: "normal",
        since: daysAgo(0),
        dueAt: daysAhead(12),
      },
      {
        id: "demo:iam:ci-deployer",
        source: "demo",
        title: "IAM access key for user ci-deployer is 120 days old",
        severity: "high",
        since: daysAgo(30),
      },
      {
        id: "demo:note:1",
        source: "demo",
        title: "Note to self: chase the vendor about the SLA renewal",
        severity: "normal",
        since: daysAgo(1),
        dueAt: daysAhead(1),
      },
    ];
  },
};
