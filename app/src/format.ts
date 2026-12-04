import { isUrgent } from "./rank.js";
import type { Brief, RankedItem } from "./types.js";

export interface FormattedBrief {
  subject: string;
  text: string;
  html: string;
}

export function formatBrief(brief: Brief, timeZone: string): FormattedBrief {
  const day = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone,
  }).format(brief.generatedAt);

  const count = brief.items.length;
  const urgent = brief.items.filter(isUrgent).length;
  const subject =
    `opsbrief · ${day} · ${count} ${count === 1 ? "item" : "items"}` +
    (urgent > 0 ? `, ${urgent} urgent` : "");

  return {
    subject,
    text: toText(brief, day),
    html: toHtml(brief, day),
  };
}

function toText(brief: Brief, day: string): string {
  const lines = [`opsbrief for ${day}`, ""];

  if (brief.items.length === 0) {
    lines.push("Nothing needs you this morning.");
  }
  brief.items.forEach((item, i) => {
    lines.push(`${i + 1}. [${item.severity}] ${item.title}`);
    lines.push(`   ${item.source} · ${item.reasons.join(" · ")}`);
    if (item.url) lines.push(`   ${item.url}`);
  });

  if (brief.failures.length > 0) {
    lines.push("", "Sources that failed this run:");
    for (const f of brief.failures) lines.push(`- ${f.source}: ${f.error}`);
  }

  return lines.join("\n");
}

function toHtml(brief: Brief, day: string): string {
  const items =
    brief.items.length === 0
      ? "<p>Nothing needs you this morning.</p>"
      : `<ol>${brief.items.map(itemHtml).join("")}</ol>`;

  const failures =
    brief.failures.length === 0
      ? ""
      : `<p><strong>Sources that failed this run:</strong></p><ul>${brief.failures
          .map((f) => `<li>${escapeHtml(f.source)}: ${escapeHtml(f.error)}</li>`)
          .join("")}</ul>`;

  return [
    `<div style="font-family:system-ui,sans-serif;max-width:640px">`,
    `<h2 style="font-weight:500">opsbrief for ${escapeHtml(day)}</h2>`,
    items,
    failures,
    `</div>`,
  ].join("");
}

function itemHtml(item: RankedItem): string {
  const title = item.url
    ? `<a href="${escapeHtml(item.url)}">${escapeHtml(item.title)}</a>`
    : escapeHtml(item.title);
  const meta = `${escapeHtml(item.source)} · ${item.reasons.map(escapeHtml).join(" · ")}`;
  return `<li style="margin-bottom:10px"><strong>[${item.severity}]</strong> ${title}<br><small style="color:#666">${meta}</small></li>`;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
