import { readFileSync } from 'node:fs';

export const releaseReactVersion = JSON.parse(
  readFileSync(new URL('../harness/package.json', import.meta.url), 'utf8'),
).peerDependencies.react;
const replayCountsPattern = /([\d,]+) states generated, ([\d,]+) distinct states found(?:, ([\d,]+) states left on queue\.)?/g;
const canonicalCount = /^(?:0|[1-9]\d{0,2}(?:,\d{3})*|[1-9]\d*)$/;

export function finalReplayCounts(output) {
  const last = [...output.matchAll(replayCountsPattern)].at(-1);
  if (!last || last[3] !== '0') return null;
  // Progress reports can precede the verdict. A second standalone summary
  // may belong to a different search, even when both queues drained.
  const summaries = [...output.matchAll(/^[ \t]*[\d,]+ states generated, /gm)];
  const completed = [...output.matchAll(/^Model checking completed\./gm)];
  const finished = [...output.matchAll(/^Finished in /gm)];
  if (summaries.length !== 1 || summaries[0].index !== last.index ||
      completed.length !== 1 || completed[0].index > last.index ||
      finished.length > 1 || (finished.length && finished[0].index < last.index)) return null;
  const headers = [...output.matchAll(/^(?:TLC2 Version .*everystate |everystate \S+ \(WebAssembly,)/gm)];
  if (headers.length && (headers.length !== 1 || headers[0].index > completed[0].index ||
      finished.length !== 1)) return null;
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

export function completeWordCursor(output, states, rows, cursor = 'cursor', cursorStart = 1) {
  if (typeof cursor !== 'string' || !/^[A-Za-z_]\w*$/.test(cursor) ||
      (cursorStart !== 0 && cursorStart !== 1)) return false;
  const trace = output.split('Error: The behavior up to this point is:')[1];
  if (!trace) return false;
  const frames = trace.split(/^State \d+: .+$/m).slice(1);
  if (!frames.length || frames.length !== states) return false;
  let previous = cursorStart;
  for (const [index, frame] of frames.entries()) {
    const bindings = [...frame.matchAll(/^(?:\/\\ )?(\w+) = (.*)$/gm)]
      .filter(match => match[1] === cursor);
    if (bindings.length !== 1 || !/^(0|[1-9]\d*)$/.test(bindings[0][2])) return false;
    const current = Number(bindings[0][2]);
    if (current !== previous && (index === 0 || current !== previous + 1)) return false;
    previous = current;
  }
  return previous === cursorStart + rows;
}
