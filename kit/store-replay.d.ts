import type { CaptureResult } from './release-capture.js';
import type { ReplayWordTraceResult } from './host-replay.js';
export function replayStoreTrace(options: CaptureResult & {
  project?: (token: unknown) => string;
  reactTlaRevision?: string;
}): ReplayWordTraceResult;
