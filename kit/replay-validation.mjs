import { readFileSync } from 'node:fs';

export function stepWindows(inputs, events, endOp) {
  let cursor = 0;
  const windows = inputs.map(({ op }, index) => {
    const first = cursor;
    while (events[cursor]?.step === index + 1) cursor++;
    const batch = events.slice(first, cursor);
    if (batch[0]?.op !== 'start' || batch[0].data !== op || batch.at(-1)?.op !== endOp ||
        batch.slice(1, -1).some(e => e.op === 'start' || e.op === endOp)) {
      throw new Error(`Invalid observation window for step ${index + 1} (${op})`);
    }
    return batch;
  });
  if (cursor !== events.length) throw new Error('Unexpected trailing step observation');
  return windows;
}

export function validLaneMask(value) {
  return Number.isInteger(value) && value >= 0 && value < 2 ** 31;
}

export const releaseReactVersion = JSON.parse(
  readFileSync(new URL('../harness/package.json', import.meta.url), 'utf8'),
).peerDependencies.react;
const replayCountsPattern = /([\d,]+) states generated, ([\d,]+) distinct states found(?:, ([\d,]+) states left on queue\.)?/g;
const canonicalCount = /^(?:0|[1-9]\d{0,2}(?:,\d{3})*|[1-9]\d*)$/;

// A NeverAccepted violation is evidence only for the rows actually consumed.
// The goal comes from the caller's input, independently of the model.
export function checkTraceCursor(result, { rows, start = 1, cursor = 'cursor', hidden = false }) {
  const trace = result?.violation?.trace;
  if (result?.status !== 'invariant-violation' || result.violation?.name !== 'NeverAccepted' ||
      !Array.isArray(trace) || !trace.length || !Number.isSafeInteger(rows) || rows < 0 ||
      !Number.isSafeInteger(start) || !Number.isSafeInteger(start + rows)) {
    throw new Error('Invalid acceptance trace or cursor goal');
  }
  let previous = start;
  for (const [index, frame] of trace.entries()) {
    const value = frame?.state?.[cursor];
    if (index === 0 ? value !== start :
      previous === start + rows || (value !== previous + 1 && !(hidden && value === previous))) {
      throw new Error(`Invalid acceptance trace: ${cursor} at state ${index + 1}`);
    }
    previous = value;
  }
  if (previous !== start + rows) {
    throw new Error(`Incomplete acceptance trace: ${cursor} ended at ${previous}, expected ${start + rows}`);
  }
}

// Different probes can make the same observation. The one-step witness must
// select the requested case from the unselected initial state.
export function namedProbeAccepted(result, field, name) {
  if (result.status === 'success') return false;
  const trace = result.violation?.trace;
  if (result.status !== 'invariant-violation' || result.violation?.name !== 'NeverAccepted' ||
      !Array.isArray(trace) || trace.length !== 2 || trace[0]?.state?.[field] !== 'none' ||
      name === 'none' || trace[1]?.state?.[field] !== name) {
    throw new Error(result.failure?.message ?? 'Invalid one-step replay for ' + name);
  }
  return true;
}

const elapsed = /^(?:\d+(?:d|h|min) )*\d+(?:\.\d+)?m?s(?: at \S.*)?$/;

// Each liveness branch checks the same graph. A completed native run
// that announces liveness must include its final search and completion.
export function temporalPhaseMatches(before, after, distinct, queued, required, { requireComplete = false } = {}) {
  const phase = /(?:^|\n)Checking (?:([2-9]|[1-9]\d+) branches of )?temporal properties for the (current|complete) state space with ([1-9]\d*) total distinct states at \([^)]+\)$/.exec(before.trimEnd());
  const announced = [...before.matchAll(/^Implied-temporal checking--satisfiability problem has ([1-9]\d*) branches\.$/gm)];
  if (!phase) return !required && !queued && !announced.length &&
    !/^Checking .*temporal properties for the /m.test(before) && !/^Finished checking temporal properties/m.test(after);
  if ((queued && phase[2] !== 'current') || announced.length > 1) return false;
  if (requireComplete && phase[2] !== 'complete') return false;
  const branches = Number(phase[1] ?? 1);
  const total = Number(phase[3]);
  const finishes = [...after.matchAll(/^Finished checking temporal properties\b(.*)$/gm)];
  return (!announced.length || Number(announced[0][1]) === branches) &&
    Number.isSafeInteger(branches) && Number.isSafeInteger(total) &&
    total % branches === 0 && total / branches === distinct - queued &&
    finishes.length === 1 && finishes[0][1].startsWith(' in ') && elapsed.test(finishes[0][1].slice(4));
}

// Count all finish lines, including incomplete ones. A truncated copy
// must not look like an abbreviated diagnostic with no finish marker.
export function checkerFinishes(output) {
  const lines = [...output.matchAll(/^Finished in\b.*$/gm)];
  if (lines.length && output.slice(lines[0].index + lines[0][0].length).trim()) return null;
  return lines.every(([line]) => line.startsWith('Finished in ') && elapsed.test(line.slice('Finished in '.length)))
    ? lines : null;
}

// Progress is legal during the search. Once the checker has issued a
// verdict, a second phase or count cannot supersede its final summary.
export function searchResumed(output, verdict) {
  return /^(?:Progress\(|Checking .*temporal properties|Implied-temporal |Starting\.\.\.|(?:Finished computing|Computing) initial states)/m.test(output.slice(verdict));
}

// Init can generate duplicates and states filtered out by a constraint.
// The two cumulative counters bound their respective final totals. The
// frontier, in contrast, can both grow and shrink during the search.
export function searchCountsAgree(output, generated, distinct, finalQueued = 0, minimumDepth = 1) {
  const reports = /^(?:Finished computing initial states:|Progress\()[^\r\n]*/gm;
  let previousGenerated = 0;
  let previousDistinct = 0;
  let previousLevel = 0;
  let expanded = 0;
  const native = /^TLC2 Version .*everystate /m.test(output);
  let started = false;
  let initial;
  const depth = /^The depth of the complete state graph search is (\d+)\.$/m.exec(output);
  const level = depth && Number(depth[1]);
  for (const report of output.matchAll(reports)) {
    const [line] = report;
    const init = line.startsWith('Finished');
    if (init && started) return false;
    const counts = init
      ? /^Finished computing initial states: ([\d,]+) (?:distinct states? generated|states? generated, with ([\d,]+) of them distinct)\b/.exec(line)
      : /^Progress\(\d+\)(?: at .+)?: ([\d,]+) states generated(?: \([^)]*\))?, ([\d,]+) distinct states found(?: \([^)]*\))?(?:, ([\d,]+) states left on queue\.)?$/.exec(line);
    if (!counts || !canonicalCount.test(counts[1]) || !canonicalCount.test(counts[2] ?? counts[1])) return false;
    const seen = Number(counts[1].replaceAll(',', ''));
    const unique = Number((counts[2] ?? counts[1]).replaceAll(',', ''));
    if (counts[3] !== undefined && !canonicalCount.test(counts[3])) return false;
    if (seen < previousGenerated || unique < previousDistinct || unique > seen ||
        seen > generated || unique > distinct) return false;
    // Every newly distinct state needs a generation. Duplicate and
    // filtered generations already counted cannot become distinct later.
    const discarded = seen - unique;
    if (discarded < previousGenerated - previousDistinct || discarded > generated - distinct) return false;
    // A path starts at one initial state. Each later level needs a
    // different state outside the entire initial set, even with many roots.
    if (init) {
      initial = unique;
      if (!initial || (depth && (level - 1 > distinct - initial ||
          (level === 1 && distinct > initial)))) return false;
    } else {
      const progress = Number(/^Progress\((\d+)\)/.exec(line)[1]);
      if (progress < 1 || progress < previousLevel || progress > (level ?? distinct) ||
          progress - 1 > unique - (initial ?? 1)) return false;
      previousLevel = progress;
      // Each edge on a path requires removing its predecessor from the
      // queue. A state cannot return to that queue on a duplicate visit.
      const queued = counts[3] === undefined ? undefined : Number(counts[3].replaceAll(',', ''));
      if (queued !== undefined) {
        const minimum = Math.max(expanded, progress - 1, unique > initial ? 1 : 0);
        expanded = unique - queued;
        if (expanded < minimum) return false;
      }
      // Everystate snapshots the drained graph immediately before its
      // complete liveness pass. Partial liveness checks can still grow.
      if (native && /^\s*Checking .*temporal properties for the complete state space /.test(
        output.slice(report.index + line.length)) &&
        (queued !== 0 || seen !== generated || unique !== distinct || (depth && progress !== level) ||
          (progress === 1 && initial !== undefined && unique !== initial))) return false;
    }
    previousGenerated = seen;
    previousDistinct = unique;
    started = true;
  }
  const required = Math.max(minimumDepth, level ?? 1, previousLevel);
  return required - 1 <= distinct - (initial ?? 1) &&
    distinct - finalQueued >= Math.max(expanded, required - 1);
}

export function finalReplayCounts(output) {
  const last = [...output.matchAll(replayCountsPattern)].at(-1);
  if (!last || last[3] !== '0') return null;
  // Progress reports can precede the verdict. A second standalone summary
  // may belong to a different search, even when both queues drained.
  const summaries = [...output.matchAll(/^[ \t]*[\d,]+ states generated, /gm)];
  const completed = [...output.matchAll(/^Model checking completed\./gm)];
  const finished = checkerFinishes(output);
  if (summaries.length !== 1 || summaries[0].index !== last.index ||
      completed.length !== 1 || completed[0].index > last.index || searchResumed(output, completed[0].index) ||
      !finished || finished.length > 1 || (finished.length && finished[0].index < last.index)) return null;
  const headers = [...output.matchAll(/^(?:TLC2 Version .*everystate |everystate \S+ \(WebAssembly,)/gm)];
  if (headers.length && (headers.length !== 1 || headers[0].index > completed[0].index ||
      finished.length !== 1)) return null;
  const end = last.index + last[0].length;
  if (end < output.length && output[end] !== '\n' && output[end] !== '\r') return null;
  if (!canonicalCount.test(last[1]) || !canonicalCount.test(last[2])) return null;
  const generated = Number(last[1].replaceAll(',', ''));
  const distinct = Number(last[2].replaceAll(',', ''));
  if (!Number.isSafeInteger(generated) || !Number.isSafeInteger(distinct)) return null;
  if (!searchCountsAgree(output, generated, distinct)) return null;
  if (/^(?:State\b|Back to state\b|Stuttering\b|(?:\/\\ )?\w+ = )/m.test(output)) return null;
  const native = /^TLC2 Version .*everystate /m.test(output);
  const depths = [...output.matchAll(/^The depth of the complete state graph search is (.+)$/gm)];
  if (depths.length > 1 || (native && !depths.length)) return null;
  if (depths.length) {
    const [depth] = depths;
    if (depth.index < end || (finished.length && depth.index > finished[0].index) ||
        !/^[1-9]\d*\.$/.test(depth[1]) || Number(depth[1].slice(0, -1)) > distinct) return null;
  }
  if (native && /^Implied-temporal |^Checking .*temporal properties|^Finished checking temporal properties/m.test(output)) {
    const stop = output.lastIndexOf('\nFinished checking temporal properties in ', completed[0].index);
    if (stop < 0 || !temporalPhaseMatches(output.slice(0, stop), output.slice(stop, completed[0].index),
      distinct, 0, true, { requireComplete: true }) ||
      /^Implied-temporal |^Checking .*temporal properties|^Finished checking temporal properties/m.test(output.slice(completed[0].index))) return null;
  }
  return { generated, distinct };
}

export function rejectedTamperedWord(run, modelVerdict) {
  return Boolean(
    run && typeof run === 'object' && !run.error && !run.signal && typeof run.output === 'string' &&
    modelVerdict(run).pass && !/^\s*Error:/m.test(run.output) &&
    /^Finished in /m.test(run.output) && finalReplayCounts(run.output),
  );
}

export function completeWordCursor(output, states, rows, cursor = 'cursor', cursorStart = 1, { stopAtGoal = false } = {}) {
  if (typeof cursor !== 'string' || !/^[A-Za-z_]\w*$/.test(cursor) ||
      (cursorStart !== 0 && cursorStart !== 1)) return false;
  const trace = output.split('Error: The behavior up to this point is:')[1];
  if (!trace) return false;
  const headers = [...trace.matchAll(/^State (.*)$/gm)];
  if (headers.length !== states || headers.some(([_, label], index) => !label.startsWith((index + 1) + ': '))) return false;
  const frames = trace.split(/^State \d+: .+$/m).slice(1);
  if (!frames.length || frames.length !== states) return false;
  let previous = cursorStart;
  for (const [index, frame] of frames.entries()) {
    const bindings = [...frame.matchAll(/^(?:\/\\ )?(\w+) = (.*)$/gm)]
      .filter(match => match[1] === cursor);
    if (bindings.length !== 1 || !/^(0|[1-9]\d*)$/.test(bindings[0][2])) return false;
    if (stopAtGoal && index > 0 && previous === cursorStart + rows) return false;
    const current = Number(bindings[0][2]);
    if (current !== previous && (index === 0 || current !== previous + 1)) return false;
    previous = current;
  }
  return previous === cursorStart + rows;
}
