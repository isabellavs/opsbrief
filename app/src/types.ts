export type Severity = "critical" | "high" | "normal" | "low";

/** One thing that needs attention, as reported by a source. */
export interface BriefItem {
  /** Stable id, unique within its source, e.g. "github:pr:owner/repo#42". */
  id: string;
  /** Name of the source that reported it, e.g. "github". */
  source: string;
  title: string;
  url?: string;
  severity: Severity;
  /** When the item started waiting for attention. */
  since: Date;
  /** Optional deadline: certificate expiry, a due date, etc. */
  dueAt?: Date;
}

/** A source of items. Each source owns its own API calls and credentials. */
export interface Source {
  readonly name: string;
  collect(now: Date): Promise<BriefItem[]>;
}

export interface SourceFailure {
  source: string;
  error: string;
}

export interface RankedItem extends BriefItem {
  score: number;
  /** Human-readable explanation of the score, e.g. "waiting 3d (+15)". */
  reasons: string[];
}

export interface Brief {
  generatedAt: Date;
  items: RankedItem[];
  failures: SourceFailure[];
}
