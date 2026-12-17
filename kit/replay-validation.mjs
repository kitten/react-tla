import { readFileSync } from 'node:fs';

// Only the original accepted result carries the kit's record of its origin.
// Ignore caller-supplied fields, including those on a copy of a genuine result.
const replayOrigins = new WeakMap();

export function recordReplay(result) {
  replayOrigins.set(result, result.traceOrigin);
  result.claim.traceOrigin = result.traceOrigin;
  if (result.traceOrigin === 'supplied by caller') result.claim.caveats.push('trace origin not verified');
  return result;
}

export function recordedTraceOrigin(result) {
  return replayOrigins.get(result) ?? 'supplied by caller';
}

export const releaseReactVersion = JSON.parse(
  readFileSync(new URL('../harness/package.json', import.meta.url), 'utf8'),
).dependencies.react;
const replayCountsPattern = /([\d,]+) states generated, ([\d,]+) distinct states found(?:, ([\d,]+) states left on queue\.)?/g;
const canonicalCount = /^(?:0|[1-9]\d{0,2}(?:,\d{3})*|[1-9]\d*)$/;

export function finalReplayCounts(output) {
  const last = [...output.matchAll(replayCountsPattern)].at(-1);
  if (!last || last[3] !== '0') return null;
  if (output.lastIndexOf('\n', last.index) + 1 !== last.index) return null;
  const end = last.index + last[0].length;
  if (end < output.length && output[end] !== '\n' && output[end] !== '\r') return null;
  if (!canonicalCount.test(last[1]) || !canonicalCount.test(last[2])) return null;
  const generated = Number(last[1].replaceAll(',', ''));
  const distinct = Number(last[2].replaceAll(',', ''));
  if (!Number.isSafeInteger(generated) || !Number.isSafeInteger(distinct)) return null;
  return { generated, distinct };
}

export function rejectedTamperedWord(run, modelVerdict) {
  return Boolean(
    run && typeof run === 'object' && !run.error && !run.signal && typeof run.output === 'string' &&
    modelVerdict(run).pass && !/^\s*Error:/m.test(run.output) &&
    /^Finished in /m.test(run.output) && finalReplayCounts(run.output),
  );
}
