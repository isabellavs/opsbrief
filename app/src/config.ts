export interface Config {
  fromAddress: string;
  toAddress: string;
  timeZone: string;
  maxItems: number;
  enableDemoSource: boolean;
  dryRun: boolean;
}

/** Reads configuration from environment variables set by Terraform. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    fromAddress: required(env, "FROM_ADDRESS"),
    toAddress: required(env, "TO_ADDRESS"),
    timeZone: env.TIME_ZONE ?? "Africa/Johannesburg",
    maxItems: positiveInt(env.MAX_ITEMS, 15),
    enableDemoSource: env.ENABLE_DEMO_SOURCE === "true",
    dryRun: env.DRY_RUN === "true",
  };
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

function positiveInt(value: string | undefined, fallback: number): number {
  if (value === undefined || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Expected a positive integer, got "${value}"`);
  }
  return parsed;
}
