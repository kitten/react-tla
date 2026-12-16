export interface TraceEvent {
  event: string;
  seq: number;
  [key: string]: unknown;
}

export interface RunOptions {
  source: 'main' | 'release';
  mode: 'development' | 'production';
  hostMode: 'mutation' | 'persistence';
  fixture?: Record<string, unknown>;
  cases?: readonly Record<string, unknown>[];
  mutatedBundle?: string;
  leaf?: string;
  leafCases?: readonly Record<string, unknown>[];
  timeout?: number;
  expectedVersion?: string;
}

export interface RunResult {
  version: string;
  trace: TraceEvent[];
}

export const releaseAdapterLeaves: readonly string[];

export function run(options: RunOptions, script?: URL): Promise<RunResult>;
export function runWorker<T = unknown>(
  script: string | URL,
  label: string,
  workerData: unknown,
): Promise<T>;
