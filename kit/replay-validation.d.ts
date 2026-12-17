import type { ReplayLibraryTraceResult, ReplayWordTraceResult, TraceOrigin } from './host-replay.js';
import type { CheckerRun, modelVerdict } from '../scripts/check-report.js';

export const releaseReactVersion: string;
export function recordReplay<T extends ReplayLibraryTraceResult | ReplayWordTraceResult>(result: T): T;
export function recordedTraceOrigin(result: unknown): TraceOrigin;
export function finalReplayCounts(output: string): { generated: number; distinct: number } | null;
export function rejectedTamperedWord(run: CheckerRun, verdict: typeof modelVerdict): boolean;
