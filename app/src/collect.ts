import type { BriefItem, Source, SourceFailure } from "./types.js";

export interface CollectResult {
  items: BriefItem[];
  failures: SourceFailure[];
}

/**
 * Runs every source in parallel. A failing or slow source is reported in
 * `failures` and never stops the brief from going out.
 */
export async function collectAll(
  sources: readonly Source[],
  now: Date,
  timeoutMs = 20_000,
): Promise<CollectResult> {
  const settled = await Promise.allSettled(
    sources.map((source) => withTimeout(source.collect(now), timeoutMs, source.name)),
  );

  const items: BriefItem[] = [];
  const failures: SourceFailure[] = [];

  settled.forEach((result, i) => {
    const name = sources[i]!.name;
    if (result.status === "fulfilled") {
      items.push(...result.value);
    } else {
      failures.push({ source: name, error: errorMessage(result.reason) });
    }
  });

  return { items, failures };
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function errorMessage(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason);
}
