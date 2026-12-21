export interface Variant {
  source: 'main' | 'release';
  mode: 'development' | 'production';
  hostMode: 'mutation' | 'persistence';
}

export interface CheckRow {
  id: string;
  source?: 'main' | 'release';
  mode?: 'development' | 'production';
  hostMode?: 'mutation' | 'persistence';
  level?: 'MUST' | 'INFO';
  sourceTag?: string;
  status: 'PASS' | 'FAIL' | 'SKIP' | 'INFO';
  ruling?: string;
  proof?: { llp: string; key: string };
  failedRule?: string;
  finding?: string;
  counterexamples?: readonly Record<string, unknown>[];
  [key: string]: unknown;
}

export interface AllowListEntry {
  id: string;
  reason: string;
  citation: string;
  finding?: string;
  scope?: readonly {
    source: 'main' | 'release';
    mode: 'development' | 'production';
    hostMode: 'mutation' | 'persistence';
    witnesses: readonly { position: number | null; sequence: readonly string[] }[];
  }[];
}

export interface GateEvaluationOptions {
  variants?: readonly Variant[];
  complete?: boolean;
  scheduled?: boolean;
  hasEntry?: (capability: string) => boolean;
  reports?: readonly Record<string, unknown>[];
  ignoreUnused?: boolean;
}

export interface GateEvaluationResult {
  unexpected: string[];
  unused: string[];
}

export interface FailAdjudication {
  allowedFailIndices: Set<number>;
  unexpectedFailIndices: Set<number>;
}

export function evaluateGate(
  checks: readonly CheckRow[],
  options?: GateEvaluationOptions,
  expected?: readonly Record<string, unknown>[],
): Promise<GateEvaluationResult>;

export function evaluateAllowList(
  checks: readonly CheckRow[],
  allowed: readonly AllowListEntry[],
  citations: ReadonlySet<string>,
  options?: GateEvaluationOptions,
): GateEvaluationResult;

export function failAdjudicationFor(
  unexpected: readonly string[],
  checks: readonly CheckRow[],
  unused?: readonly string[],
): FailAdjudication | null;
