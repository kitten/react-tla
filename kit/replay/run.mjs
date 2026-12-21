import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { driveFixture, queueStep } from '../../harness/adapter/drive.mjs';
import { transitionPositions } from '../../harness/adapter/transition-counter.mjs';
import { captureEvents } from '2g/api';
import { adapterSpawnTarget, parseNdjsonEvent, validateReadyShape } from '../adapter-protocol.mjs';

const adapter = fileURLToPath(new URL('../../harness/adapter.mjs', import.meta.url));
export const releaseAdapterLeaves = Object.freeze([
  'reconciler', 'lanes-scheduler-work-loop', 'child-reconcile', 'root-schedule',
  'context', 'context-propagation', 'render-phase', 'render-commit',
  'concurrent-updates', 'commit-phase', 'effects', 'effects-refs', 'refs',
  'external-store', 'suspense', 'suspense-transitions', 'transitions',
  'activity', 'strict-mode', 'error-boundaries',
]);
const releaseLeafSet = new Set(releaseAdapterLeaves);

// NDJSON provides a command boundary in addition to the trace's own markers.
function checkQueueReply(op, events) {
  const queue = events.filter(e => e.event.startsWith('host:queue-'));
  const invalid = () => { throw new Error(`Unexpected queue observations for ${op} reply`); };
  if (op === 'update') {
    if (queue.pop()?.event !== 'host:queue-request') invalid();
    // Changing transition groups can first run work to a yield.
    if (!queue.length) return;
  } else if (!['drain', 'yield', 'commit'].includes(op)) {
    if (queue.length) invalid();
    return;
  }
  const end = op === 'drain' ? 'host:queue-drain' : 'host:queue-yield';
  if (queue.pop()?.event !== end) invalid();
  if (queue.shift()?.event !== 'host:queue-run') invalid();
  if (queue.some(e => e.event !== 'host:queue-adjustment' && e.event !== 'host:queue-publication')) invalid();
}

function checkObservations(trace, leaf, fixture, leafCases, cases, localAdapter) {
  let index = 0, open = false, views = [];
  const drain = { op: 'drain' };
  const adjustments = new Map();
  function queueInputs(steps) {
    adjustments.clear();
    const expected = [drain];
    let group;
    for (const step of steps) {
      // A pending lane may replay an earlier adjustment, but cannot
      // dispatch a label that has not yet been submitted in this case.
      if (step.op === 'adjust' && !adjustments.has(step.id)) adjustments.set(step.id, expected.length);
      if (step.op === 'yield' || step.op === 'commit') expected.push({ op: 'yield' });
      if (step.op === 'drain') expected.push(step);
      if (step.op === 'update') {
        if (step.priority === 'transition') {
          // The React driver breaks groups with a microtask flush. Other
          // adapters may implement the group change without yielding.
          if (group && step.group && group !== step.group) expected.push({ op: localAdapter ? 'group-cut' : 'yield' });
          group = step.group;
        }
        expected.push(step);
      }
    }
    return expected;
  }
  let inputs = fixture && !leaf ? queueInputs(fixture.steps) : [];
  let cursor = 0;
  function checkViews({ steps }) {
    let next = 0, ordinary = false;
    for (const { op, root = 'r1', lane } of steps) {
      if (op === 'update' && (lane === 'blocking' || lane === 'default')) ordinary = true;
      if (op === 'update' || op === 'drain') continue;
      const view = views[next++];
      if (view?.op !== op || view.root !== (op === 'preempt' ? 'r1' : root) ||
          ![0, 1].includes(view.pending) || typeof view.log !== 'string' ||
          (ordinary && !(typeof view.task1 === 'boolean' && typeof view.task2 === 'boolean' &&
            Number.isInteger(view.lanes1) && Number.isInteger(view.lanes2)))) {
        throw new Error(`Invalid schedule observation for ${op}`);
      }
    }
    if (next !== views.length) throw new Error('Extra schedule observation');
  }
  for (const entry of trace) {
    if (leafCases && !open && entry.event !== 'host:leaf-case') {
      throw new Error('Observation outside a leaf case');
    }
    switch (entry.event) {
      case 'host:queue-case':
        if (!cases || entry.index !== index || index >= cases.length) throw new Error('Invalid queue case index');
        if (cursor !== inputs.length) throw new Error('Incomplete queue observations');
        inputs = queueInputs(cases[index++].steps);
        inputs.push(drain);
        cursor = 0;
        break;
      case 'host:queue-drain':
        if (inputs[cursor++]?.op !== 'drain') throw new Error('Unexpected queue drain');
        break;
      case 'host:queue-yield':
        if (!['yield', 'group-cut'].includes(inputs[cursor++]?.op)) throw new Error('Unexpected queue yield');
        break;
      case 'host:queue-adjustment':
        if (!adjustments.has(entry.label) || cursor < adjustments.get(entry.label)) {
          throw new Error('Unsubmitted queue adjustment');
        }
        break;
      case 'host:queue-request': {
        if (inputs[cursor]?.op === 'group-cut') cursor++;
        const step = inputs[cursor++];
        if (step?.op !== 'update' || step.id !== entry.label || step.priority !== entry.priority ||
            (step.kind ?? 'append') !== entry.kind) throw new Error('Invalid queue request observation');
        break;
      }
      case 'host:leaf-case':
        if (!leafCases || open || entry.index !== index || index >= leafCases.length) {
          throw new Error('Invalid leaf case index');
        }
        open = true;
        views = [];
        break;
      case 'host:schedule-view':
        if (leaf !== 'root-schedule') throw new Error('Unexpected schedule observation');
        views.push(entry);
        break;
      case 'host:leaf-case-status':
        if (!open || entry.index !== index || ![0, 1].includes(entry.ok)) throw new Error('Invalid leaf case status');
        if (leaf === 'root-schedule' && entry.ok) checkViews(leafCases[index]);
        open = false;
        index++;
        break;
    }
  }
  if (cursor !== inputs.length) throw new Error('Incomplete queue observations');
  if (open || index !== (leafCases ?? cases ?? []).length) throw new Error('Incomplete adapter batch');
  if (leaf === 'root-schedule' && !leafCases) checkViews(fixture);
}

export async function run({
  source, mode, hostMode, fixture, cases, mutatedBundle, leaf, leafCases,
  timeout: timeoutMs, expectedVersion,
}, script) {
  let entry = adapter;
  if (script !== undefined) {
    if (!(script instanceof URL) || script.protocol !== 'file:' || script.host || script.search || script.hash) {
      throw new Error('Expected a local adapter file URL');
    }
    if (source !== 'release' || !['development', 'production'].includes(mode) ||
        !['mutation', 'persistence'].includes(hostMode) || mutatedBundle) {
      throw new Error('Local adapter requires a release build without a mutated bundle');
    }
    if (leaf !== undefined && !releaseLeafSet.has(leaf)) {
      throw new Error(`Local adapter does not support leaf: ${leaf}`);
    }
    if (leafCases !== undefined && !leaf) {
      throw new Error('Local adapter leafCases requires a release leaf');
    }
    if (expectedVersion !== undefined && (typeof expectedVersion !== 'string' || !expectedVersion.trim())) {
      throw new Error('Expected a non-empty adapter version string');
    }
    // A custom adapter may silently reinterpret an invalid command.
    // Enforce the built-in adapter's queue grammar before sending it.
    if (!leaf && (fixture !== undefined || cases !== undefined)) {
      if (fixture !== undefined && (cases !== undefined || typeof fixture?.id !== 'string' ||
          !fixture.id.length || fixture.id === 'empty')) throw new Error('Invalid queue fixture mount');
      if (cases !== undefined && !Array.isArray(cases)) throw new Error('Invalid queue batch');
      for (const item of cases ?? [fixture]) {
        if (!Array.isArray(item?.steps)) throw new Error('Invalid queue steps');
        if (cases && (Object.keys(item).some(key => key !== 'steps' && key !== 'position') ||
            (item.position !== null && (!Number.isInteger(item.position) ||
              item.position < 0 || item.position >= transitionPositions)))) {
          throw new Error('Invalid queue case or transition counter position');
        }
        for (const step of item.steps) queueStep(step);
      }
    }
    entry = fileURLToPath(script);
  } else if (expectedVersion !== undefined) {
    throw new Error('expectedVersion requires a local adapter');
  }
  const target = script !== undefined ? adapterSpawnTarget(entry) : { command: process.execPath, argsPrefix: [entry] };
  const capture = captureEvents({ filter: ['react:*', 'host:*'] });
  const child = spawn(target.command, [...target.argsPrefix, source, mode, hostMode], capture.spawnOptions({
    env: { ...process.env, NODE_ENV: mode, RTLA_MUTATED_BUNDLE: mutatedBundle ?? '' },
    stdio: ['pipe', 'pipe', 'pipe'],
  }));
  const exit = once(child, 'close');
  const output = createInterface({ input: child.stdout });
  const lines = output[Symbol.asyncIterator]();
  const captured = capture.attach(child).collect();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    child.kill('SIGKILL');
  }, timeoutMs ?? (leafCases ? Math.max(15000, leafCases.length * 250) : 15000));
  let stderr = '';
  child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk; });
  child.stdin.on('error', () => {});

  let ndjsonMode = false;
  const ndjsonEvents = [];

  async function exchange(request, expected) {
    const firstEvent = ndjsonEvents.length;
    child.stdin.write(JSON.stringify(request) + '\n');
    while (true) {
      const response = await lines.next();
      if (response.done) throw new Error(`Adapter closed before ${expected}`);
      const message = JSON.parse(response.value);
      if (ndjsonMode && message?.op === 'event') {
        ndjsonEvents.push(parseNdjsonEvent(message, ndjsonEvents.length));
        continue;
      }
      if (expected === 'ready') {
        const shape = validateReadyShape(message, script !== undefined);
        if (!shape) throw new Error(`Expected ${expected}, received ${response.value}`);
        ndjsonMode = shape.ndjson;
        return message;
      }
      const size = expected === 'idle' ? 2 : 1;
      if (message?.op !== expected || Object.keys(message).length !== size ||
          (expected === 'idle' && !Number.isSafeInteger(message.childCount))) {
        throw new Error(`Expected ${expected}, received ${response.value}`);
      }
      if (ndjsonMode && fixture && !leaf) checkQueueReply(request.op, ndjsonEvents.slice(firstEvent));
      return message;
    }
  }

  try {
    const keyed = ['child-reconcile', 'reconciler'].includes(leaf) ? { leaf } : {};
    const ready = await exchange({ op: 'hello', protocol: 1, ...keyed }, 'ready');
    let version = expectedVersion;
    if (version === undefined) {
      const manifest = new URL(source === 'main' ? '../../.react/source/build/node_modules/react/package.json'
        : '../../harness/package.json', import.meta.url);
      const metadata = JSON.parse(readFileSync(manifest, 'utf8'));
      version = source === 'main' ? metadata.version : metadata.peerDependencies.react;
    }
    if (ready.protocol !== 1 || ready.source !== source ||
        ready.mode !== mode || ready.hostMode !== hostMode || !ready.version || ready.version !== version) {
      throw new Error('Adapter handshake did not identify the requested build');
    }
    let idle;
    if (leafCases) {
      await exchange({ op: 'leaf-explore', leaf, cases: leafCases }, 'explored');
    } else if (leaf) {
      await driveFixture(exchange, fixture, { leaf, drain: leaf === 'lanes' || leaf === 'root-schedule' });
    } else if (cases) {
      await exchange({ op: 'explore', cases }, 'explored');
    } else if (fixture) {
      await driveFixture(exchange, fixture, { drain: true });
    } else {
      await exchange({ op: 'mount', fixture: 'empty' }, 'mounted');
      idle = await exchange({ op: 'flush' }, 'idle');
    }
    child.stdin.end();
    const [[code], events] = await Promise.all([exit, captured]);
    if (code !== 0) throw new Error(`Adapter exited with status ${code}`);
    if (!(await lines.next()).done) throw new Error('Unexpected trailing adapter reply');

    if (ndjsonMode && events.length > 0) {
      throw new Error('Adapter cannot mix ndjson and 2g event channels');
    }
    const trace = ndjsonMode ? ndjsonEvents : events.map(({ _e, _t, _d, _l, _w, ...fields }, index) => {
      if (fields.seq !== index) throw new Error('Invalid trace sequence');
      if (typeof _e !== 'string' || !/^(host|react):.+/.test(_e) || Object.hasOwn(fields, 'event')) {
        throw new Error('Invalid adapter observation');
      }
      if (source === 'release' && _e.startsWith('react:')) throw new Error('Unexpected internal events in release trace');
      return { event: _e, ...fields };
    });
    checkObservations(trace, leaf, fixture, leafCases, cases, script !== undefined);
    if (fixture || cases || leaf || leafCases) return { version: ready.version, trace };
    const hostTrace = trace.filter(({ event }) => event.startsWith('host:'));
    const reactTrace = trace.filter(({ event }) => event.startsWith('react:'));
    const [start, prepare, reset, end] = hostTrace;
    if (idle.childCount !== 0 || hostTrace.length !== 4 || start.event !== 'host:commit-start' ||
        prepare.event !== 'host:commit-phase' || prepare.phase !== 'prepare' ||
        reset.event !== 'host:commit-phase' || reset.phase !== 'reset' ||
        end.event !== 'host:commit-end' || end.childCount !== 0) {
      throw new Error('Expected one empty host commit');
    }
    if (source === 'main') {
      for (const event of ['react:render-start', 'react:commit', 'react:root']) {
        if (!reactTrace.some((entry) => entry.event === event)) throw new Error(`Missing ${event}`);
      }
      if (mode === 'development' && !reactTrace.some(
        ({ event, marker }) => event === 'react:profile' && marker === 'commit-started',
      )) throw new Error('Missing scheduling profiler commit marker');
    }
    return { version: ready.version, trace };
  } catch (error) {
    child.kill();
    await Promise.allSettled([exit, captured]);
    const limit = timeoutMs ?? (leafCases ? Math.max(15000, leafCases.length * 250) : 15000);
    throw new Error([timedOut ? `Adapter batch timed out after ${limit} milliseconds` : error.message, stderr.trim()].filter(Boolean).join('\n'), { cause: error });
  } finally {
    clearTimeout(timeout);
    output.close();
  }
}

export function runWorker(script, label, workerData) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(script, import.meta.url), { workerData, execArgv: [] });
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', code => {
      if (code !== 0) reject(new Error(`${label} exited with status ${code}`));
      else reject(new Error(`${label} exited without a result`));
    });
  });
}
