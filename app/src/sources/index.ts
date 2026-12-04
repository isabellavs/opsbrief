import type { Config } from "../config.js";
import type { Source } from "../types.js";
import { demoSource } from "./demo.js";

/**
 * The list of sources for a run. New sources are added here:
 *   - GitHub: review requests and assigned issues (roadmap session 3)
 *   - AWS hygiene: certificate expiry, access key age (session 4)
 *   - Budgets and Security Hub (session 5)
 *   - Quick-capture inbox in DynamoDB (session 6)
 */
export function buildSources(config: Config): Source[] {
  const sources: Source[] = [];
  if (config.enableDemoSource) sources.push(demoSource);
  return sources;
}
