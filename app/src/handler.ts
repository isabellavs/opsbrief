import { SESv2Client } from "@aws-sdk/client-sesv2";
import { runBrief, type RunBriefResult } from "./brief.js";
import { loadConfig } from "./config.js";
import { sesSender } from "./send.js";
import { buildSources } from "./sources/index.js";

const ses = new SESv2Client({});

export interface HandlerEvent {
  /** Build the brief and log it without sending email. */
  dryRun?: boolean;
}

export async function handler(event: HandlerEvent = {}): Promise<RunBriefResult> {
  const config = loadConfig();

  const result = await runBrief({
    sources: buildSources(config),
    send: sesSender(ses, config.fromAddress, config.toAddress),
    now: new Date(),
    timeZone: config.timeZone,
    maxItems: config.maxItems,
    dryRun: event.dryRun ?? config.dryRun,
  });

  console.log(JSON.stringify({ level: "info", message: "brief complete", ...result }));
  for (const failure of result.failures) {
    console.warn(JSON.stringify({ level: "warn", message: "source failed", ...failure }));
  }

  return result;
}
