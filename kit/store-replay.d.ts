import type { CaptureRequirements, CaptureResult } from './release-capture.js';
import type { TraceValuesOptions } from './trace-tags.js';
import type { ReplayWordTraceResult } from './host-replay.js';
export function replayStoreTrace(options: Omit<CaptureResult, 'codec'> & CaptureRequirements & TraceValuesOptions & {
  project?: (token: unknown) => string;
  reactTlaRevision?: string;
}): ReplayWordTraceResult;
