import { collectAll } from "./collect.js";
import { formatBrief } from "./format.js";
import { rank } from "./rank.js";
import type { Sender } from "./send.js";
import type { Source, SourceFailure } from "./types.js";

export interface RunBriefInput {
  sources: readonly Source[];
  send: Sender;
  now: Date;
  timeZone: string;
  maxItems: number;
  dryRun: boolean;
}

export interface RunBriefResult {
  subject: string;
  itemCount: number;
  failures: SourceFailure[];
  sent: boolean;
  /** The plain-text brief, returned only in dry-run mode. */
  preview?: string;
}

/** Collect, rank, format and send. Kept free of AWS wiring so it is easy to test. */
export async function runBrief(input: RunBriefInput): Promise<RunBriefResult> {
  const { items, failures } = await collectAll(input.sources, input.now);
  const ranked = rank(items, input.now, input.maxItems);
  const message = formatBrief(
    { generatedAt: input.now, items: ranked, failures },
    input.timeZone,
  );

  if (!input.dryRun) {
    await input.send(message);
  }

  return {
    subject: message.subject,
    itemCount: ranked.length,
    failures,
    sent: !input.dryRun,
    ...(input.dryRun ? { preview: message.text } : {}),
  };
}
