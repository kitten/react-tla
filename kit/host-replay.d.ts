import type { CheckModuleResult } from '../src/checker/checker.js';
import type { CaptureRequirements } from './release-capture.js';
import type { TraceCodec, TraceValuesOptions } from './trace-tags.js';
import type { ConsumerClaim, ConsumerPropertySpec, ConsumerVerdictResult, StateCounts } from '../src/checker/check-report.js';

export type TraceOrigin = 'captured in this process' | 'supplied by caller';

export type ObservationRow = {
  kind: string;
  [key: string]: unknown;
};

export type CheckModuleFn = (
  tla: string,
  config: string,
  cwd: string,
  workers?: number,
  libraries?: readonly string[],
) => CheckModuleResult;

export interface ReplayLibraryTraceOptions extends CaptureRequirements, TraceValuesOptions {
  model: string;
  config: string;
  rows: readonly ObservationRow[];
  checkModule: CheckModuleFn;
  libraries?: readonly string[] | ((file: string) => readonly string[]);
  reactVersion: string;
  projection?: 'every frame' | 'drained';
  reactTlaRevision?: string;
  witnessName?: string;
  prefix?: string;
  workers?: number;
}

export interface ReplayLibraryTraceResult {
  acceptance?: CheckModuleResult;
  claim: { evidence?: 'real trace replay'; traceOrigin: TraceOrigin | 'none'; caveats: string[] };
  accepted: boolean;
  traceOrigin: TraceOrigin;
  reason?: string;
  rows: number;
  lastKind: string | null;
  drainedCount: number;
  reactVersion: string | null;
  expectedReactVersion: string;
  reactTlaRevision: string | null;
  states: { generated: number; distinct: number } | null;
  status: number | null;
  output: string | null;
}

export type WordFaultSpec =
  | string
  | ((goodWord: string, tamperedWord: string) => string)
  | {
      source: string | ((goodWord: string, tamperedWord: string) => string);
      config?: string;
      modules?: Record<string, string | Uint8Array>;
    };

export interface ReplayWordTraceOptions extends CaptureRequirements, TraceValuesOptions {
  model: string;
  renderModule: (word: string) => string;
  safetyConfig: string;
  acceptConfig: string;
  properties: readonly ConsumerPropertySpec[];
  faults: readonly WordFaultSpec[] | Record<string, WordFaultSpec>;
  rows: readonly ObservationRow[];
  tamperedRows: readonly ObservationRow[];
  /** Supply the negative word's own v1 tags when JSON erased the raw difference. */
  tamperedCodec?: TraceCodec;
  checkModule: CheckModuleFn;
  modules?: Record<string, string | Uint8Array>;
  libraries?: readonly string[] | ((file: string) => readonly string[]);
  reactVersion: string;
  projection?: 'every frame' | 'drained';
  reactTlaRevision?: string;
  acceptProperty?: string;
  /** Trace variable advancing once per row. Defaults to cursor starting at 1. */
  cursor?: string;
  cursorStart?: 0 | 1;
  minStates?: number;
  prefix?: string;
  workers?: number;
}

type WordTraceClaim = Omit<ConsumerClaim, 'evidence'> & {
  evidence: 'model only' | 'real trace replay';
};

export interface ReplayWordTraceResult {
  cursor?: string;
  cursorStart?: 0 | 1;
  accepted: boolean;
  traceOrigin: TraceOrigin;
  reason?: string;
  rows: number;
  lastKind: string | null;
  drainedCount: number;
  reactVersion: string | null;
  loadedReactVersion: string | null;
  expectedReactVersion: string;
  versionMatch: boolean;
  reactTlaRevision: string | null;
  states: StateCounts | null;
  verdict: (Omit<ConsumerVerdictResult, 'claim'> & { claim: WordTraceClaim }) | null;
  claim: WordTraceClaim | null;
  notices: ConsumerClaim['notices'];
  rejectedTampered: boolean;
  runs: {
    pristine: CheckModuleResult;
    faults: CheckModuleResult[] | Record<string, CheckModuleResult>;
    accepted: CheckModuleResult;
    rejected: CheckModuleResult;
  } | null;
}

export type ProcessEnv = Record<string, string | undefined>;
export type RequireFn = ((id: string) => unknown) & { resolve(id: string): string };

export const hostTraceConfig: string;

export function runInherited(
  spec: { executable: string; argv: readonly string[]; cwd?: string | URL; env?: ProcessEnv },
  options?: { unknownSignal?: number },
): { error?: Error; status: number };
export function modelEngine(
  value: string | undefined,
  invalidMessage: (engine: string) => string,
): 'everystate';
export function observeText(
  script: string,
  args: readonly string[],
  mode: string,
  options?: { timeout?: number; env?: ProcessEnv },
): Promise<string>;
export function observeJson(
  script: string,
  args: readonly string[],
  mode: string,
  options?: { timeout?: number; env?: ProcessEnv },
): Promise<unknown>;
export function observeTextSync(
  script: string,
  args: readonly string[],
  mode: string,
  timeout?: number,
): string;
export function replayJsonSync(script: string, args: readonly string[]): unknown;
export function replayDOMVariants(url: string | URL): void;
export function domHostRequires(source: 'main' | 'release'): {
  published: RequireFn;
  require: RequireFn;
};
export function assertDOMStamps(options?: { readPinOnce?: boolean }): void;
export function installHostDOM(published: RequireFn, ...args: unknown[]): unknown;
export function compileHostBundle(filename: string, source: string): unknown;
export function latch<T = void>(): { promise: Promise<T>; resolve: (value: T) => void };
export function withScratch<T>(prefix: string, run: (scratch: string) => T): T;
export function stageModelFiles(scratch: string, base: string | URL, files: readonly string[]): void;
export function checkHostObservation<T>(
  base: string | URL,
  checkModuleAsync: (
    tla: string,
    config: string,
    cwd: string,
  ) => Promise<CheckModuleResult>,
  options: {
    prefix: string;
    model: string;
    definitions: () => string;
    verdict: (result: CheckModuleResult) => T;
  },
): Promise<T>;
export function mapHostTraceWindows<T>(
  trace: readonly Record<string, unknown>[],
  options: {
    event: string;
    expectedSteps: () => readonly unknown[];
    startOp: string;
    endOp: string;
    grey?: boolean;
    outside?: string;
  },
  sample: (
    begin: Record<string, unknown>,
    end: Record<string, unknown>,
    entries: Record<string, unknown>[],
    index: number,
    within: (entry: Record<string, unknown>) => boolean,
  ) => T,
): T[];
export function checkHostOfferReplay(
  prefix: string,
  base: string | URL,
  files: readonly string[],
  replay: () => { source: string; config: string },
  checkModule: CheckModuleFn,
  failure: string,
): void;
export function completedModelCheck(result: CheckModuleResult): boolean;
interface ReplayWord {
  rows: number;
  cursor?: string;
  cursorStart?: 0 | 1;
  hidden?: boolean;
}
export function reachedTraceAcceptance(result: CheckModuleResult, word?: ReplayWord): boolean;
export function firstCheckerError(output: string): string | undefined;
export function traceAccepted(result: CheckModuleResult, options?: { firstError?: boolean } & (ReplayWord | { rows?: never })): boolean;
export function hostTraceAccepted(result: Record<string, unknown>, label: string): boolean;
export function modelTraceAccepted(result: Record<string, unknown>): boolean;
export function tlaHostValue(value: unknown): string;
export function tlaHostTuple(value: unknown): string;
export function tlaTraceValue(value: unknown): string;
export function fixtureTraceChecks(
  base: string | URL,
  model: string,
  blank: Record<string, unknown>,
  checker: { checkModule: CheckModuleFn },
): {
  normalize: (step: Record<string, unknown>) => Record<string, unknown>;
  observation: (steps: readonly Record<string, unknown>[]) => string;
  checkFixture: (steps: readonly Record<string, unknown>[]) => { accepted: boolean; output: string };
};
export function runFixtureChecks(
  fixtures: readonly { id: string; steps: readonly Record<string, unknown>[] }[],
  checkFixture: (steps: readonly Record<string, unknown>[]) => { accepted: boolean; output: string },
): void;
export function reactTlaRevision(): string | null;
/** @internal Read the recorded origin without trusting fields on the supplied result. */
export function recordedTraceOrigin(result: unknown): TraceOrigin;
export function replayLibraryTrace(options?: ReplayLibraryTraceOptions): ReplayLibraryTraceResult;
export function replayWordTrace(options?: ReplayWordTraceOptions): ReplayWordTraceResult;
