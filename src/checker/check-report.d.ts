import type { ReplayLibraryTraceResult, ReplayWordTraceResult, TraceOrigin } from '../../kit/host-replay.js';
import type { AuditPublicBoundaryOptions, BoundaryNotice } from '../contracts/public-contracts.js';
import type { ParsedConfig, PropertySection } from './specs.js';

export interface SpawnSyncOptions {
  cwd?: string | URL;
  env?: Record<string, string | undefined>;
  timeout?: number;
  [key: string]: unknown;
}

export interface SpawnSyncResult {
  status: number | null;
  signal: string | null;
  stdout: string;
  stderr: string;
  error?: Error;
}

export interface CheckerRun {
  status: number | null;
  output: string;
  error?: Error;
  signal?: string | null;
  seconds?: number;
  config?: string | ParsedConfig;
}

export interface StateCounts {
  generated?: number;
  distinct?: number;
}

export interface VerdictResult {
  pass: boolean;
  expected?: string;
}

export type ConsumerPropertySpec =
  | string
  | {
      name: string;
      section?: PropertySection;
      statement?: string;
    };

export type ConsumerWitnessSpec =
  | CheckerRun
  | {
      name?: string;
      property?: string;
      run: CheckerRun;
    };

export interface CheckedPropertySummary {
  name: string;
  kind: string;
  status: number;
  states: number;
}

export interface CheckedWitnessSummary {
  property: string;
  status: number;
  states: number;
}

interface EvidenceFiles {
  joint?: {group: import('../contracts/public-contracts.js').JointGroupName; bound: string; observations: string};
  properties: Record<string, 'INVARIANT' | 'PROPERTY'>;
  model: string;
  sources: Record<string, string>;
  config: string;
  bounds: string;
}
export interface ConsumerClaim {
  joint?: import('../contracts/public-contracts.js').AuditBoundaryResult['joint'];
  correspondence?: {
    files: (EvidenceFiles | null)[];
    distinctBounds: number;
    warnings: string[];
    mappings: {property: string; replayProperty: string | null; status: 'unmatched' | 'caller mapping'}[];
    replay: null | {model: string; projection: string; properties: string[]; inputs: string[];
      artifact: string | null; word: string; files: EvidenceFiles | null;
      revision: string; reactVersion: string; distinctTamper: boolean | null};
  };
  verdict: 'checked at bounds' | 'failed';
  kind: 'safety' | 'progress' | 'safety + progress';
  states: StateCounts;
  assumptions?: string[];
  premises: string[];
  notices: BoundaryNotice[];
  evidence: 'model only' | 'model + real trace replay';
  traceOrigin: TraceOrigin | 'none';
  profiles: number;
  nonGuarantees: Partial<Record<string, string[]>>;
  reactPin: string;
  reactTlaRevision: string | null;
  statements: Partial<Record<string, string>>;
  caveats: string[];
  projection: 'every frame' | 'drained' | 'not stated';
}

export type ConsumerVerdictOptions = AuditPublicBoundaryOptions & {
  pristine: CheckerRun;
  alternates?: readonly CheckerRun[];
  replayMapping?: Record<string, {model: string; observer: string; property: string;
    inputs: readonly string[]; artifact: string}>;
  replay?: ReplayLibraryTraceResult | ReplayWordTraceResult;
  properties: readonly ConsumerPropertySpec[];
  faults: readonly (CheckerRun | { run: CheckerRun })[] | Record<string, CheckerRun>;
  witnesses?: readonly ConsumerWitnessSpec[];
  minStates?: number;
  pristineConfig?: string | ParsedConfig;
  projection?: 'every frame' | 'drained';
} & (
  | { modelFiles: string | readonly string[]; skipBoundaryAudit?: false }
  | { modelFiles?: never; skipBoundaryAudit: true }
);

export interface ConsumerVerdictResult {
  pass: boolean;
  verdict: 'checked at bounds' | 'failed';
  expected?: string;
  reasons: string[];
  states: StateCounts;
  minStates: number;
  properties: CheckedPropertySummary[];
  witnesses: CheckedWitnessSummary[];
  claim: ConsumerClaim;
}

export const offlineEverystate: readonly string[];
export const drained: RegExp;
export const temporalCheck: RegExp;
export const completed: RegExp;

export function namedViolation(property: string, kinds?: string): RegExp;
/** Reuse identical files and create missing ones. A conflicting target raises EEXIST. */
export function stageProfile(
  dir: string,
  name: string,
  source: string,
  config: string,
  helpers?: Record<string, string | Uint8Array>,
): string;
export function stateCounts(output: string): StateCounts;
export function parseViolation(run: CheckerRun): {
  kind: 'Invariant' | 'Action property' | 'Temporal property';
  property: string;
  section: PropertySection;
  status: 12 | 13;
  states: number;
} | null;
export function completeLibraryAcceptance(run: CheckerRun, rows: number): boolean;
export function headline(output: string): string;
export function modelVerdict(result: CheckerRun): VerdictResult;
export function mutantVerdict(
  result: CheckerRun | readonly [CheckerRun, CheckerRun, CheckerRun],
  property: string,
  section?: PropertySection,
): VerdictResult;
export function consumerVerdict(options: ConsumerVerdictOptions): ConsumerVerdictResult;
export function pool<T, R>(
  items: readonly T[],
  width: number,
  task: (item: T, index: number) => Promise<R>,
): Promise<R[]>;
export function pool<T, R>(
  items: readonly T[],
  width: number,
  task: (item: T, index: number) => Promise<R>,
  done: (item: T, result: R | { error: unknown }, index: number) => void,
): Promise<undefined>;
export function detail(result: CheckerRun): string;
export function failureReport(
  item: { label: string; key: string; expected: string },
  result: CheckerRun,
): string;
export function captureReplay(
  report: string,
  name: string,
  args: readonly string[],
  options: { mode?: string; timeout?: number; format: 'json' | 'ndjson'; saveOnError?: boolean },
): unknown;
export function checkReplayLog(
  report: string,
  name: string,
  result: CheckerRun,
  reject: boolean,
  lengths: readonly number[],
): void;
export function writeTrace(file: string, trace: readonly unknown[]): void;
export function execConformance(
  command: string | readonly string[],
  args: readonly string[],
  options?: Record<string, unknown>,
): string;
export function spawnConformance(
  command: string | readonly string[],
  args: readonly string[],
  options?: SpawnSyncOptions,
): SpawnSyncResult;
export function checkConformance(
  command: string | readonly string[],
  args: readonly string[],
  options: SpawnSyncOptions | undefined,
  expected: number,
  extra?: { logFile?: string; trace?: unknown },
): void;
export function checkDemandTrace(
  checker: string | readonly string[],
  file: string,
  trace: readonly unknown[],
  args: readonly string[],
  spec: string,
  timeout: number,
  describe: () => string,
): void;
export function checkedTraceOutput(
  file: string,
  result: SpawnSyncResult,
  expected: number,
  diagnostic: (log: string) => string,
): string;
export function checkVersion(bin: string, options?: SpawnSyncOptions): void;
export function everystateArgs(
  file: string,
  options: { workers: number; coverage?: boolean; config?: string },
): string[];
export function runEverystate(
  command: string | readonly string[],
  file: string,
  options: { workers: number; coverage?: boolean; config?: string } & SpawnSyncOptions,
): SpawnSyncResult;
export function writeCheckLog(dir: string, result: SpawnSyncResult): string;
export function checkedLog(dir: string, result: SpawnSyncResult): string;
export function assertListedViolation(
  status: number | null,
  log: string,
  expected: string,
  dir: string,
): void;
export function reportProfile(
  dir: string,
  result: SpawnSyncResult,
  label: string,
  status: number,
  property?: string,
  options?: { temporal?: RegExp; kinds?: string; actions?: readonly string[]; rejection?: string },
): void;
export function stageBound(
  dir: string,
  name: string,
  source: string,
  fault: string,
  property: string | undefined,
  witness: string | undefined,
  invariants: string,
): string;
export function checkBound(
  dir: string,
  result: SpawnSyncResult,
  property: string | undefined,
  options: { initial?: number; rejection?: string; iterable?: boolean },
): void;
