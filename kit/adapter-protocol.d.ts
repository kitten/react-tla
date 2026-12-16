export interface AreaWireEntry {
  readonly route: 'empty-root' | 'update-queue' | 'leaf';
  readonly wireLeaf: string | null;
}

export interface SpawnTarget {
  command: string;
  argsPrefix: string[];
}

export const sequentialQueueAdapterPath: string;
export const protocolSchemaPath: string;
export const protocolSchema: Readonly<Record<string, unknown>>;
export const releaseWireLeaves: readonly string[];
export const areaWireMap: Readonly<Record<string, AreaWireEntry>>;

export function adapterSpawnTarget(entry: string): SpawnTarget;
export function validateReadyShape(message: unknown, allowNdjson: boolean): { ndjson: boolean } | null;
export function parseNdjsonEvent(
  message: unknown,
  expectedSeq: number,
): { event: string; seq: number; [key: string]: unknown };
