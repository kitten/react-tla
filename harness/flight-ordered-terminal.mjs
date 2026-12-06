import assert from 'node:assert/strict';
import { fork, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const [target, scenario] = process.argv.slice(2);
const mode = process.env.NODE_ENV;
assert(['pin', 'release'].includes(target));
assert(['development', 'production'].includes(mode));
const pin = 'f732f2ad70f3334c7631b4cf7da413b0471521ea';
const source = new URL('../.react/source/', import.meta.url);
const load = createRequire(target === 'pin' ? new URL('build/node_modules/', source) : import.meta.url);
const packages = ['react', 'react-dom', 'react-server-dom-webpack'];
const versions = Object.fromEntries(packages.map(pkg => [pkg, load(pkg + '/package.json').version]));
const digest = 'ordered-terminal-application-error';
const message = 'Authored producer stopped';
const values = [{ part: 'first' }, { part: 'second' }];
const result = { part: 'returned' };
const timeout = setTimeout(() => {
  console.error('ordered-terminal deadline exceeded');
  process.exit(1);
}, 15_000);

function hashes() {
  const root = fileURLToPath(new URL('build/node_modules/', source));
  return Object.fromEntries(Object.keys(load.cache).filter(path =>
    /\/cjs\/(react|react-dom|react-server-dom-webpack)[^/]*\.(development|production)\.js$/.test(path)
  ).map(path => {
    if (target === 'pin') assert(path.startsWith(root), path);
    assert(path.endsWith('.' + mode + '.js'), path);
    return [path.split('/').at(-1), createHash('sha256').update(readFileSync(path)).digest('hex')];
  }));
}

if (scenario) {
  const steps = Array.from({ length: 4 }, () => Promise.withResolvers());
  let step = 0;
  process.on('message', command => {
    assert.equal(command, step);
    steps[step++].resolve();
  });
  const failing = scenario.endsWith('error');
  const applicationError = new Error(message);
  let sequence;
  if (scenario.startsWith('iterator')) {
    sequence = (async function* () {
      await steps[0].promise;
      yield values[0];
      await steps[1].promise;
      yield values[1];
      await steps[2].promise;
      if (failing) throw applicationError;
      return result;
    })();
  } else {
    sequence = new ReadableStream({
      async start(controller) {
        await steps[0].promise;
        controller.enqueue(values[0]);
        await steps[1].promise;
        controller.enqueue(values[1]);
        await steps[2].promise;
        if (failing) controller.error(applicationError);
        else controller.close();
      },
    });
  }
  const tail = steps[3].promise.then(() => 'independent tail');
  const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
  renderToPipeableStream({ sequence, tail }, {}, {
    onError(error) {
      assert.equal(error, applicationError);
      return digest;
    },
  }).pipe(process.stdout);
  process.stdout.on('finish', () => {
    process.send(hashes(), error => {
      if (error) throw error;
      clearTimeout(timeout);
      process.disconnect();
    });
  });
} else {
  if (target === 'pin') {
    for (const path of ['../react.sha', '../.react/built.sha', '../.react/flight.sha']) {
      assert.equal(readFileSync(new URL(path, import.meta.url), 'utf8').trim(), pin);
    }
    assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: source, encoding: 'utf8' }).trim(), pin);
  } else {
    assert.deepEqual(Object.values(versions), ['19.3.1', '19.3.1', '19.3.1']);
  }
  const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
  const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
  const done = { done: true, value: undefined };
  function rejected(read) {
    return assert.rejects(read, error => {
      assert(error instanceof Error);
      assert.equal(error.digest, digest);
      if (mode === 'development') assert.equal(error.message, message);
      else assert(!error.message.includes(message));
      return true;
    });
  }

  const scenarios = [
    'stream-close', 'stream-drain', 'stream-error', 'stream-queued-error', 'stream-cancel',
    'iterator-close', 'iterator-error', 'iterator-unreserved-error',
  ];
  for (const name of scenarios) {
    const child = fork(fileURLToPath(import.meta.url), [target, name], {
      execArgv: ['--conditions=react-server'],
      stdio: ['ignore', 'pipe', 'inherit', 'ipc'],
    });
    const closed = once(child, 'close');
    const ended = once(child.stdout, 'end');
    let serverHashes;
    child.once('message', data => { serverHashes = data; });
    try {
      const { sequence, tail } = await createFromNodeStream(child.stdout, manifest);
      const iterator = name.startsWith('iterator');
      const cancel = name.endsWith('cancel');
      const queuedError = name === 'stream-queued-error';
      const drain = name === 'stream-drain';
      const deferSecond = cancel || queuedError || drain;
      const unreserved = name === 'iterator-unreserved-error';
      const error = name.endsWith('error');
      if (iterator) {
        assert.equal(sequence[Symbol.asyncIterator](), sequence);
        assert.equal(typeof sequence.return, 'undefined');
        assert.equal(typeof sequence.throw, 'undefined');
      }
      const reader = iterator ? sequence : sequence.getReader();
      const next = () => Promise.resolve(iterator ? reader.next() : reader.read());
      const send = index => child.send(index);

      const first = next();
      send(0);
      assert.deepEqual(await first, { done: false, value: values[0] });
      const second = deferSecond ? null : next();
      send(1);
      if ((!iterator || unreserved) && second) assert.deepEqual(await second, { done: false, value: values[1] });

      if (deferSecond || unreserved) {
        send(2);
        send(3);
        assert.equal(await tail, 'independent tail');
        await ended;
        if (queuedError || unreserved) {
          await rejected(next());
          if (unreserved) assert.deepEqual(await next(), done);
        } else {
          if (cancel) await reader.cancel('local consumer stopped');
          else assert.deepEqual(await next(), { done: false, value: values[1] });
          assert.deepEqual(await next(), done);
        }
      } else {
        const terminal = error ? rejected(next()) : next();
        const extra = iterator ? (error ? rejected(next()) : next()) : null;
        send(2);
        if (iterator) assert.deepEqual(await second, { done: false, value: values[1] });
        if (error) await terminal;
        else {
          const delivered = await terminal;
          assert.equal(delivered.done, true);
          assert.deepEqual(delivered.value, iterator ? result : undefined);
        }
        if (extra) {
          if (error) await extra;
          else {
            const delivered = await extra;
            assert.equal(delivered.done, true);
            assert.equal(delivered.value, undefined);
          }
        }
        assert(!child.stdout.readableEnded, 'sequence terminal preceded independent tail and Node EOF');
        send(3);
        assert.equal(await tail, 'independent tail');
        await ended;
        if (error && !iterator) await rejected(next());
        else assert.deepEqual(await next(), done);
      }
      assert.deepEqual(await closed, [0, null]);
      assert(Object.hasOwn(serverHashes, 'react-server-dom-webpack-server.node.' + mode + '.js'));
      const clientHashes = hashes();
      assert(Object.hasOwn(clientHashes, 'react-server-dom-webpack-client.node.' + mode + '.js'));
      console.log(JSON.stringify({ target, pin: target === 'pin' ? pin : null, mode, versions,
        scenario: name, artifacts: { ...serverHashes, ...clientHashes } }));
    } finally {
      if (child.exitCode === null) child.kill();
    }
  }
  clearTimeout(timeout);
}
