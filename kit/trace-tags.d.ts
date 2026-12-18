export const traceCodecVersion: 1;
export interface TraceCodec {
  readonly version: typeof traceCodecVersion;
  readonly rows: readonly Readonly<Record<string, string | readonly string[]>>[];
}
export interface TraceValuesOptions {
  codec?: TraceCodec;
  valueFields?: readonly string[];
}
export function tagWord(): (value: unknown, path?: string) => string;
export function traceValues(
  capture: { rows: readonly {kind: string}[]; codec?: TraceCodec },
  valueFields: readonly string[],
): {kind: string; [field: string]: unknown}[];
