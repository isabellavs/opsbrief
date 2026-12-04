import type { BriefItem, RankedItem, Severity } from "./types.js";

/**
 * Scoring is deliberately simple and explainable: every point added to an
 * item comes with a reason that is shown in the brief.
 */
export const SEVERITY_POINTS: Record<Severity, number> = {
  critical: 100,
  high: 60,
  normal: 30,
  low: 10,
};

/** Items at or above this score are counted as urgent in the subject line. */
export const URGENT_SCORE = 100;

const DAY_MS = 86_400_000;
const POINTS_PER_WAITING_DAY = 5;
const MAX_WAITING_POINTS = 40;

export function scoreItem(item: BriefItem, now: Date): { score: number; reasons: string[] } {
  let score = SEVERITY_POINTS[item.severity];
  const reasons = [`${item.severity} (+${score})`];

  const waitingDays = Math.floor((now.getTime() - item.since.getTime()) / DAY_MS);
  if (waitingDays >= 1) {
    const points = Math.min(waitingDays * POINTS_PER_WAITING_DAY, MAX_WAITING_POINTS);
    score += points;
    reasons.push(`waiting ${waitingDays}d (+${points})`);
  }

  if (item.dueAt) {
    const daysLeft = Math.ceil((item.dueAt.getTime() - now.getTime()) / DAY_MS);
    if (daysLeft < 0) {
      score += 50;
      reasons.push(`overdue by ${-daysLeft}d (+50)`);
    } else if (daysLeft <= 7) {
      score += 30;
      reasons.push(`due in ${daysLeft}d (+30)`);
    } else if (daysLeft <= 30) {
      score += 10;
      reasons.push(`due in ${daysLeft}d (+10)`);
    }
  }

  return { score, reasons };
}

/** Highest score first; ties go to whatever has waited longest. */
export function rank(items: readonly BriefItem[], now: Date, limit = 15): RankedItem[] {
  return items
    .map((item) => ({ ...item, ...scoreItem(item, now) }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.since.getTime() - b.since.getTime() ||
        a.id.localeCompare(b.id),
    )
    .slice(0, limit);
}

export function isUrgent(item: RankedItem): boolean {
  return item.score >= URGENT_SCORE;
}
