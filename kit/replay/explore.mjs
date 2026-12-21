import { performance } from 'node:perf_hooks';
import { transitionPositions } from '../../harness/adapter/transition-counter.mjs';
import { makeTraceChecker } from '../../tree/l0/update-queue/checks.mjs';
import { run, runWorker } from './run.mjs';

export const bound = 4;
export const seed = 0;
export const alphabet = [
  'urgent', 'transition-a', 'transition-b', 'eager', 'value', 'adjust',
  'yield', 'restart', 'commit', 'flush',
  'deferred-identity', 'deferred-value', 'urgent-adjust', 'adjust-unless', 'repeat-adjust',
];
const deferred = new Set(['transition-a', 'transition-b', 'adjust', 'deferred-identity', 'deferred-value', 'repeat-adjust']);

export const repeatedPublicationFinding = 'React 19.3.1 repeats the final publication after a finished identity no-op';

export function queueCoverage(limit) {
  let words = 0;
  let runs = 0;
  for (let length = 0; length <= limit; length++) {
    const total = alphabet.length ** length;
    const ordinary = (alphabet.length - deferred.size) ** length;
    words += total;
    runs += ordinary + (total - ordinary) * transitionPositions;
  }
  return { words, runs };
}

function* wordsOfLength(symbols, length, prefix = []) {
  if (length === 0) {
    yield prefix;
    return;
  }
  for (const symbol of symbols) yield* wordsOfLength(symbols, length - 1, [...prefix, symbol]);
}

export function* sequences(limit = bound, symbols = alphabet) {
  for (let length = 0; length <= limit; length++) yield* wordsOfLength(symbols, length);
}

export function shrinkSequence(sequence, keeps) {
  let current = [...sequence];
  for (let index = 0; index < current.length;) {
    const shorter = current.filter((_, item) => item !== index);
    if (keeps(shorter)) {
      current = shorter;
      index = 0;
    } else index += 1;
  }
  return current;
}

export function stepsFor(sequence) {
  let lastAdjustment;
  let lastDeferred;
  return sequence.flatMap((operation, index) => {
    const id = index + 1;
    switch (operation) {
      case 'urgent': return { op: 'update', priority: 'sync', id };
      case 'transition-a':
      case 'transition-b':
      case 'deferred-identity':
      case 'deferred-value': {
        lastDeferred = id;
        const group = operation === 'transition-b' ? 'transition-b' : 'transition-a';
        const kind = operation === 'deferred-identity' ? 'identity' :
          operation === 'deferred-value' ? 'value' : 'append';
        return { op: 'update', priority: 'transition', id, group, kind };
      }
      case 'eager': return { op: 'update', priority: 'sync', id, kind: 'identity' };
      case 'value': return { op: 'update', priority: 'sync', id, kind: 'value' };
      case 'adjust':
      case 'urgent-adjust':
      case 'adjust-unless':
        lastAdjustment = id;
        return { op: 'adjust', priority: operation === 'adjust' ? 'transition' : 'sync', id,
          unless: operation === 'adjust-unless' && lastDeferred ? String(lastDeferred) : undefined };
      case 'repeat-adjust':
        lastAdjustment ??= id;
        return [{ op: 'drain' }, { op: 'adjust', id: lastAdjustment, priority: 'transition' }];
      case 'yield': return { op: 'yield', optional: true };
      case 'restart': return { op: 'clear-adjustment' };
      case 'commit': return { op: 'commit' };
      case 'flush': return { op: 'drain' };
    }
  });
}

export function* positionsFor(sequence) {
  if (!sequence.some((operation) => deferred.has(operation))) {
    yield { sequence, position: null };
    return;
  }
  for (let index = 0; index < transitionPositions; index++) {
    yield { sequence, position: (index * 3) % transitionPositions };
  }
}

function* replayBatches(inputs) {
  let batch = [];
  for (const input of inputs) {
    batch.push(input);
    if (batch.length === 1536) {
      yield batch;
      batch = [];
    }
  }
  if (batch.length) yield batch;
}

function splitQueueTrace(trace, batch) {
  const cases = [];
  for (const event of trace) {
    if (event.event === 'host:queue-case') {
      if (event.index !== cases.length) throw new Error('Generated case markers out of order');
      cases.push([]);
    } else {
      cases.at(-1).push(event);
    }
  }
  if (cases.length !== batch.length) throw new Error('Generated case count does not match replay');
  return cases.map((events, index) => ({ ...batch[index], events }));
}

function adapterTarget(options) {
  if (!options) return {};
  return options instanceof URL ? { adapter: options } : options;
}

export async function* replay(variant, inputs, width = 4, options) {
  const { adapter, expectedVersion } = adapterTarget(options);
  if (!Number.isSafeInteger(width) || width < 1) throw new RangeError('width must be a positive integer');
  const all = Array.isArray(inputs) ? inputs : [...inputs];
  const groups = [...replayBatches(all)];
  const done = new Array(groups.length);
  const waiters = [];
  const signal = () => {
    for (const resolve of waiters.splice(0)) resolve();
  };
  let cursor = 0;
  let finished = 0;
  let failure;
  async function worker() {
    while (cursor < groups.length && !failure) {
      if (cursor - finished >= width * 4) {
        await new Promise((resolve) => { waiters.push(resolve); });
        continue;
      }
      const index = cursor;
      cursor += 1;
      const batch = groups[index];
      const { trace } = await run({
        ...variant,
        ...(expectedVersion !== undefined ? { expectedVersion } : {}),
        cases: batch.map(({ sequence, position }) => ({ steps: stepsFor(sequence), position })),
        timeout: 120_000,
      }, adapter);
      done[index] = splitQueueTrace(trace, batch);
      signal();
    }
  }
  const workers = Array.from({ length: Math.min(width, groups.length) }, () => worker().catch((error) => {
    failure = error;
    signal();
  }));
  for (let index = 0; index < groups.length; index += 1) {
    while (!done[index]) {
      if (failure) throw failure;
      await new Promise((resolve) => {
        waiters.push(resolve);
        if (done[index] || failure) resolve();
      });
    }
    yield* done[index];
    done[index] = undefined;
    finished = index + 1;
    signal();
  }
  await Promise.all(workers);
  if (failure) throw failure;
}

export function wordKey({ sequence, position }) {
  return `${position ?? '-'}:${sequence.join('/')}`;
}

// LLP 0010 R-407 and R-423. Keep the original observations before
// differential grading marks them as failures or minimizes their words.
export const scheduledExamples = [
  ['0:transition-a/value/repeat-adjust/deferred-identity/transition-b', ['', '2', '253'], ['', '2', '23', '253'], 4, 2],
  ['7:eager/transition-b/repeat-adjust/deferred-identity/transition-b', ['', '2', '25', '253'], ['', '2', '23', '253'], 4, 2],
  ['9:urgent-adjust/deferred-identity/adjust/yield/deferred-identity', ['', '1', '1', '13'], ['', '1', '1', '3'], 7, 4],
];

export function scheduledSample(result) {
  if (result.sequence.length !== 5 || ![0, 7, 9].includes(result.position)) return;
  const key = wordKey(result);
  if (scheduledExamples.some(([id]) => key === id)) {
    const { publications, accepted, observedCalculations } = result;
    return { key, publications, accepted, observedCalculations };
  }
}

function minimize({ sequence, position }, failures) {
  let current = { sequence, position };
  for (let i = 0; i < current.sequence.length;) {
    const shorter = current.sequence.filter((_, index) => index !== i);
    const next = { sequence: shorter, position: shorter.some((symbol) => deferred.has(symbol)) ? position : null };
    const original = failures.get(wordKey(current));
    const candidate = failures.get(wordKey(next));
    if (candidate && candidate.finding === original.finding && candidate.ruling === original.ruling) {
      current = next;
      i = 0;
    } else i++;
  }
  return current;
}

export async function exploreShard({ variant, inputs, checkSeed, adapterHref, expectedVersion }) {
  const adapter = adapterHref ? new URL(adapterHref) : undefined;
  return gradeCases(variant, inputs, makeTraceChecker({ seed: checkSeed }), 1, { adapter, expectedVersion });
}

async function gradeCases(variant, inputs, checker, width, options) {
  const cases = [];
  for await (const { sequence, position, events } of replay(variant, inputs, width, options)) {
    const result = await checker(events, variant);
    cases.push({
      sequence, position, accepted: result.accepted, publications: result.publications,
      observedCalculations: result.observedCalculations ?? 0, finding: result.finding,
    });
  }
  return cases;
}

export function queuePublications(values) {
  if (!Array.isArray(values) || values[0] !== '') return false;
  // Structured cloning keeps sparse arrays. Array.every skips their holes.
  for (let i = 0; i < values.length; i++) {
    if (!Object.hasOwn(values, i) || typeof values[i] !== 'string') return false;
  }
  return true;
}

export function checkQueueCases(inputs, results) {
  if (inputs.length !== results.length) throw new Error('Incomplete generated queue execution');
  for (const [i, { sequence, position }] of inputs.entries()) {
    const result = results[i];
    if (result?.position !== position || !Array.isArray(result.sequence) ||
        result.sequence.length !== sequence.length || sequence.some((op, j) => result.sequence[j] !== op) ||
        typeof result.accepted !== 'boolean' || (result.accepted && result.finding !== undefined) ||
        !queuePublications(result.publications) ||
        !Number.isSafeInteger(result.observedCalculations) || result.observedCalculations < 0) {
      throw new Error('Invalid generated queue execution at index ' + i);
    }
  }
}

// Keep adapter batch boundaries and enumeration order stable without
// cloning the entire scheduled population into workers at once.
export function* replayWindows(inputs) {
  const batches = replayBatches(inputs);
  for (;;) {
    const groups = [];
    while (groups.length < 128) {
      const next = batches.next();
      if (next.done) break;
      groups.push(next.value);
    }
    if (!groups.length) return;
    yield groups;
  }
}

async function* gradedInputs(variant, inputs, checker, { adapter, expectedVersion }) {
  for (const groups of replayWindows(inputs)) {
    const all = groups.flat();
    let cases;
    if (checker) {
      cases = await gradeCases(variant, all, checker, 4, { adapter, expectedVersion });
    } else {
      const shardCount = Math.min(4, Math.max(1, groups.length));
      const size = Math.ceil(groups.length / shardCount);
      const slices = [];
      for (let index = 0; index < shardCount; index += 1) {
        const slice = groups.slice(index * size, (index + 1) * size).flat();
        if (slice.length) slices.push(slice);
      }
      cases = (await Promise.all(slices.map(inputs =>
        runWorker('./explore-shard.mjs', 'Explore shard', {
          variant, inputs, checkSeed: seed,
          ...(adapter ? { adapterHref: adapter.href } : {}),
          ...(expectedVersion !== undefined ? { expectedVersion } : {}),
        })))).flat();
    }
    checkQueueCases(all, cases);
    yield* cases;
  }
}

export async function explore(variant, checker, limit = bound, baseline, options) {
  const { adapter, expectedVersion } = adapterTarget(options);
  const started = performance.now();
  let words = 0;
  function* inputs() {
    for (const word of sequences(limit)) {
      words++;
      yield* positionsFor(word);
    }
  }
  const failures = new Map();
  const publications = [];
  const outcomes = new Map();
  const samples = [];
  let different = 0;
  let observedCalculations = 0;
  let runs = 0;
  for await (const result of gradedInputs(variant, inputs(), checker, { adapter, expectedVersion })) {
    const { sequence, position } = result;
    if (limit === 5) {
      const sample = scheduledSample(result);
      if (sample) samples.push(sample);
    }
    observedCalculations += result.observedCalculations ?? 0;
    const observed = JSON.stringify(result.publications);
    if (!baseline) {
      if (!outcomes.has(observed)) outcomes.set(observed, observed);
      publications.push(outcomes.get(observed));
    }
    const expected = baseline?.[runs];
    runs++;
    if (baseline && expected === undefined) throw new Error(`Missing pinned main publications for ${wordKey({ sequence, position })}`);
    if (baseline && expected !== observed) {
      different++;
      const modelAccepted = result.accepted && !result.finding;
      result.accepted = false;
      result.finding = result.finding ?? 'Publications differ from pinned main';
      result.pinned = JSON.parse(expected);
      const pinned = result.pinned;
      const pubs = result.publications;
      if (modelAccepted && pubs.length === pinned.length + 1 &&
          pubs.slice(0, -1).every((value, index) => value === pinned[index]) &&
          pubs.at(-1) === pinned.at(-1)) {
        result.ruling = 'R-158';
        result.finding = repeatedPublicationFinding;
      }
    }
    if (!result.accepted) failures.set(wordKey({ sequence, position }), { sequence, position, ...result });
  }
  if (baseline && baseline.length !== runs) throw new Error('Generated differential run count differs from pinned main');
  const minimized = new Map();
  for (const failure of failures.values()) {
    const id = wordKey(minimize(failure, failures));
    minimized.set(id, failures.get(id));
  }
  return {
    publications,
    evidence: {
      bound: limit, seed, words, runs, matched: runs - failures.size,
      observedCalculations, mismatches: failures.size, wallMs: Math.round(performance.now() - started),
      ...(baseline ? { differential: { compared: runs, different } } : {}),
      ...(limit === 5 ? { samples } : {}),
      counterexamples: [...minimized.values()],
    },
  };
}
