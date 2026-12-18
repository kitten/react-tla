import type { CheckRow, Variant } from './allowed.js';

export interface QueueFixture {
  id: string;
  sourceTag: string;
  steps: readonly Record<string, unknown>[];
  expected: readonly string[];
  [key: string]: unknown;
}

export interface ReportEntry {
  build: Record<string, unknown>;
  grading: 'standard' | 'strict';
  projection?: 'drained';
  checks: CheckRow[];
}

export interface ReportSummary {
  verdict: 'checked at bounds' | 'FAIL' | 'no checks run';
  projection?: 'drained';
  checks: number;
  passed: number;
  failed: number;
  allowedFails: number;
  unexpectedFails: number;
  skipped: number;
  info: number;
  rulings: string[];
  rulingCounts: Record<string, number>;
  allowedFailureClasses: {
    ruling: string;
    name: string;
    byConfiguration: Record<string, number>;
    total: number;
  }[];
  allowedWitnesses: number;
  unexpected: number;
  unused: number;
  drift: number;
  clean: boolean;
}

export interface GradePairOptions {
  mode: 'development' | 'production';
  hostMode: 'mutation' | 'persistence';
  sources: readonly ('main' | 'release')[];
  strict?: boolean;
  generate?: boolean;
  scheduled?: boolean;
  leaves?: readonly string[] | null;
  pin: string;
  adapterHref?: string;
  expectedVersion?: string;
  projection?: 'drained';
}

export interface ReportOptions {
  fullDefault?: boolean;
  changed?: readonly string[];
  gate?: boolean;
  repoRoot?: string | URL;
}

export interface ReportResult {
  reports: ReportEntry[];
  checks: CheckRow[];
  variants: Variant[];
  scheduled?: boolean;
  writeReports?: boolean;
  reportPath: string | null;
  adapter: boolean;
  expectedVersion?: string;
  projection?: 'drained';
  scope: string[] | null;
}

export interface RunReportOptions {
  gate?: boolean;
  repoRoot?: string | URL;
}

export interface RunReportResult {
  reports: ReportEntry[];
  checks: CheckRow[];
  unexpected: string[];
  unused: string[];
  clean: boolean;
  drift: string[] | null;
  reportPath: string | null;
  summary: ReportSummary;
}

export const adjustmentCheck: string;
export const adapterAreas: readonly string[];
export const allAreas: readonly string[];

export function gradePair(options: GradePairOptions): Promise<CheckRow[][]>;
export function report(args: readonly string[], options?: ReportOptions): Promise<ReportResult>;
export function summarizeReport(options?: {
  checks?: readonly CheckRow[];
  unexpected?: readonly string[];
  unused?: readonly string[];
  drift?: readonly string[] | null;
  projection?: 'drained';
}): ReportSummary;
export function formatReportSummary(summary: ReportSummary, checks?: readonly CheckRow[]): string;
export function runReport(args: readonly string[], options?: RunReportOptions): Promise<RunReportResult>;
export function gradeFixture(
  variant: Variant,
  fixture: QueueFixture,
  strict?: boolean,
  adapter?: URL,
  expectedVersion?: string,
  projection?: 'drained',
): Promise<CheckRow[]>;
