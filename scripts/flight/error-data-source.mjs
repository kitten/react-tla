import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { dropped, kept, pear, profiles } from '../flight-error-data-profiles.mjs';

requireFlightRunner(import.meta.url);

const [artifacts, capture] = process.argv.slice(2);
const mode = process.env.NODE_ENV;
assert(artifacts && ['development', 'production'].includes(mode));
const dev = mode === 'development';
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(resolve(artifacts, stamp), 'utf8').trim(), pin);
}
const source = resolve(artifacts, 'source');
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
const require = createRequire(resolve(source, 'build/node_modules/react/package.json'));

function bundleHash(role) {
  const name = `react-server-dom-webpack-${role}.node.${mode}.js`;
  const file = Object.keys(require.cache).find(path => path.endsWith('/' + name));
  assert(file, name);
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function fixed(error) {
  error.stack = `${error.name}: ${error.message}\n    at kept (${kept}:7:11)\n    at dropped (${dropped}:9:13)`;
  return error;
}

function authors() {
  const makePear = () => fixed(new Error(pear));
  const a = makePear();
  const b = makePear();
  const cause = { fruit: 'pear' };
  const inner = fixed(new Error('inner'));
  const aggregate = new AggregateError([inner, inner], '', { cause });
  aggregate.name = 'HarvestError';
  aggregate.environmentName = 'Orchard';
  fixed(aggregate);
  const unhomed = makePear();
  return {
    root: makePear(),
    homed: { a, b, sites: [b, a, a] },
    aggregate: { aggregate, again: aggregate, inner, cause },
    causeFirst: { cause, aggregate, again: aggregate, inner },
    unhomed: { 'a:b': unhomed, 'c:d': unhomed, home: unhomed, alias: unhomed },
  };
}

async function produce(late) {
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const words = {};
  for (const [name, root] of Object.entries(authors())) {
    const sink = new PassThrough();
    const chunks = [];
    sink.on('data', chunk => chunks.push(chunk));
    const end = finished(sink, { signal: AbortSignal.timeout(5000) });
    const errors = [];
    const request = renderToPipeableStream(root, {}, {
      environmentName: () => 'Fixture',
      filterStackFrame: url => url === kept,
      onError: error => { errors.push(String(error)); },
    });
    if (late) await setImmediate();
    request.pipe(sink);
    await end;
    assert.deepEqual(errors, []);
    words[name] = Buffer.concat(chunks).toString('base64');
  }
  return { words, server: bundleHash('server') };
}

function observe(name, root, partition) {
  const error = (value, message, aggregate = false) => {
    assert.equal(Object.getPrototypeOf(value), dev && aggregate ? AggregateError.prototype : Error.prototype);
    assert(!Object.hasOwn(value, 'digest'));
    if (dev) {
      assert.equal(value.name, aggregate ? 'HarvestError' : 'Error');
      assert.equal(value.message, message || 'An error occurred in the Server Components render but no message was provided');
      assert.equal(value.environmentName, aggregate ? 'Orchard' : 'Fixture');
      assert(value.stack.includes(`kept (${kept}:7:11)`), value.stack);
      assert(!value.stack.includes(dropped));
    } else {
      assert.equal(value.name, 'Error');
      assert.equal(value.message,
        'An error occurred in the Server Components render. The specific message is omitted in production' +
        ' builds to avoid leaking sensitive details. A digest property is included on this error instance which' +
        ' may provide additional details about the nature of the error.');
      assert.equal(value.stack, 'Error: ' + value.message);
      assert(!('environmentName' in value));
    }
    assert.equal(Object.hasOwn(value, 'cause'), dev && aggregate);
    assert.equal(Object.hasOwn(value, 'errors'), dev && aggregate);
    return value;
  };

  let sites;
  switch (name) {
    case 'root':
      sites = [error(root, pear)];
      break;
    case 'homed':
      assert.deepEqual(Object.keys(root), ['a', 'b', 'sites']);
      assert.deepEqual(Object.keys(root.sites), ['0', '1', '2']);
      sites = [root.a, root.b, ...root.sites].map(value => error(value, pear));
      break;
    case 'aggregate':
    case 'causeFirst': {
      assert.deepEqual(Object.keys(root), name === 'aggregate'
        ? ['aggregate', 'again', 'inner', 'cause'] : ['cause', 'aggregate', 'again', 'inner']);
      const { aggregate, again, inner, cause } = root;
      assert.deepEqual(cause, { fruit: 'pear' });
      sites = [error(aggregate, '', true), error(again, '', true), error(inner, 'inner')];
      if (dev) {
        assert.deepEqual(aggregate.cause, { fruit: 'pear' });
        assert.deepEqual(Object.keys(aggregate.errors), ['0', '1']);
        sites.push(...aggregate.errors.map(value => error(value, 'inner')), cause, aggregate.cause);
      } else {
        sites.push(cause);
      }
      break;
    }
    case 'unhomed':
      assert.deepEqual(Object.keys(root), ['a:b', 'c:d', 'home', 'alias']);
      sites = Object.values(root).map(value => error(value, pear));
      break;
  }
  const identities = [...new Set(sites)];
  assert.deepEqual(sites.map(site => identities.indexOf(site) + 1), partition);
}

if (capture) {
  process.stdout.write(JSON.stringify(await produce(capture === 'late')));
} else {
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
  const evidence = [];
  for (const pipe of ['early', 'late']) {
    const result = execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, pipe], { encoding: 'utf8', timeout: 15000 });
    const { words, server } = JSON.parse(result);
    for (const [name, { rows, partition }] of Object.entries(profiles(dev))) {
      const bytes = Buffer.from(words[name], 'base64');
      const clock = dev ? /^:N\d+(?:\.\d+)?\n/.exec(bytes.toString('utf8'))?.[0] : '';
      assert(clock !== undefined, 'development time origin');
      assert.deepEqual(bytes, Buffer.from(clock + rows.join('')), name + ' producer inventory');
      const partitions = [[bytes], Array.from(bytes, (_, i) => bytes.subarray(i, i + 1))];
      for (let cut = 1; cut < bytes.length; cut++) {
        partitions.push([bytes.subarray(0, cut), bytes.subarray(cut)]);
      }

      for (const chunks of partitions) {
        for (const timing of ['early', 'observeAfterEnd', 'demandAfterEnd']) {
          const input = new PassThrough();
          const end = finished(input, { signal: AbortSignal.timeout(5000) });
          const response = createFromNodeStream(input, manifest);
          let ready = false;
          let value;
          let failure;
          const demand = () => response.then(root => { ready = true; value = root; },
            error => { failure = error; });
          if (timing !== 'demandAfterEnd') demand();
          for (const [index, chunk] of chunks.entries()) {
            input.write(chunk);
            if (index < chunks.length - 1 && timing !== 'demandAfterEnd') {
              await setImmediate();
              assert.ifError(failure);
              assert(!ready, 'publication before root LF');
            }
          }
          if (timing !== 'demandAfterEnd') {            await setImmediate();
            assert.ifError(failure);
            assert(ready, 'publication before EOF');
            if (timing === 'early') observe(name, value, partition);
          }
          input.end();
          await end;
          if (timing === 'demandAfterEnd') demand();          await setImmediate();
          assert.ifError(failure);
          assert(ready, 'publication after EOF');
          observe(name, value, partition);
          assert.equal(await response, value, 'second demand retains the root destination');
        }
      }
      evidence.push({ name, pipe, server, normalizedWord: rows.join(''), partition,
        bytes: bytes.length, replays: partitions.length * 3 });
    }
  }
  console.log(JSON.stringify({ mode, pin, client: bundleHash('client'), evidence }, null, 2));
}
