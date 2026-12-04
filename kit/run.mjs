import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { drive } from '../tree/l0/update-queue/drive.mjs';
import { captureEvents } from '2g/api';

const adapter = fileURLToPath(new URL('../harness/adapter.mjs', import.meta.url));

export async function run({ source, mode, hostMode, fixture, cases, mutatedBundle, leaf, leafCases, timeout: timeoutMs }) {
  const capture = captureEvents({ filter: ['react:*', 'host:*'] });
  const child = spawn(process.execPath, [adapter, source, mode, hostMode], capture.spawnOptions({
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

  async function exchange(request, expected) {
    child.stdin.write(JSON.stringify(request) + '\n');
    const response = await lines.next();
    if (response.done) throw new Error(`Adapter closed before ${expected}`);
    const message = JSON.parse(response.value);
    if (message.op !== expected) throw new Error(`Expected ${expected}, received ${response.value}`);
    return message;
  }

  try {
    const keyed = ['child-reconcile', 'reconciler'].includes(leaf) ? { leaf } : {};
    const ready = await exchange({ op: 'hello', protocol: 1, ...keyed }, 'ready');
    if (ready.protocol !== 1 || ready.source !== source ||
        ready.mode !== mode || ready.hostMode !== hostMode || !ready.version) {
      throw new Error('Adapter handshake did not identify the requested build');
    }
    let idle;
    if (leafCases) {
      await exchange({ op: 'leaf-explore', leaf, cases: leafCases }, 'explored');
    } else if (leaf) {
      await exchange({ op: 'leaf-mount', leaf }, 'mounted');
      if (leaf === 'lanes' || leaf === 'root-schedule') {
        await exchange({ op: 'leaf-step', step: { op: 'drain' } }, 'stepped');
      }
      for (const step of fixture.steps) await exchange({ op: 'leaf-step', step }, 'stepped');
    } else if (cases) {
      await exchange({ op: 'explore', cases }, 'explored');
    } else if (fixture) {
      await drive(exchange, fixture);
    } else {
      await exchange({ op: 'mount', fixture: 'empty' }, 'mounted');
      idle = await exchange({ op: 'flush' }, 'idle');
    }
    child.stdin.end();
    const [[code], events] = await Promise.all([exit, captured]);
    if (code !== 0) throw new Error(`Adapter exited with status ${code}`);

    const trace = events.map(({ _e, _t, _d, _l, _w, ...fields }) => ({ event: _e, ...fields }));
    if (!trace.every(({ seq }, index) => seq === index)) throw new Error('Invalid trace sequence');
    if (fixture || cases || leaf || leafCases) return { version: ready.version, trace };
    const hostTrace = trace.filter(({ event }) => event.startsWith('host:'));
    const reactTrace = trace.filter(({ event }) => event.startsWith('react:'));
    const phases = hostTrace.filter(({ event }) => event === 'host:commit-phase').map(({ phase }) => phase);
    const starts = hostTrace.filter(({ event }) => event === 'host:commit-start');
    const ends = hostTrace.filter(({ event }) => event === 'host:commit-end');
    if (idle.childCount !== 0 || starts.length !== 1 || ends.length !== 1 || ends[0].childCount !== 0 ||
        phases.join(',') !== 'prepare,reset') {
      throw new Error('Expected one empty host commit');
    }
    if (source === 'main') {
      for (const event of ['react:render-start', 'react:commit', 'react:root']) {
        if (!reactTrace.some((entry) => entry.event === event)) throw new Error(`Missing ${event}`);
      }
      if (mode === 'development' && !reactTrace.some(
        ({ event, marker }) => event === 'react:profile' && marker === 'commit-started',
      )) throw new Error('Missing scheduling profiler commit marker');
    } else if (reactTrace.length) {
      throw new Error('Unexpected internal events in release trace');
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
