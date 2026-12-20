import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { adapterAreas, allAreas } from '../../kit/reporting/report.mjs';
import { releaseWireLeaves } from '../../kit/adapter-protocol.mjs';
import { contracts } from '../../src/contracts/public-contracts.mjs';
import { modelCatalogue, resolveModel } from '@0no-co/react-tla/models';
import { apiSurface } from '../../tree/l5/api-coverage/surface.mjs';
import { proofLookup } from '../../src/reference/lookup/explain.mjs';
import { navigationFor } from '../../src/reference/lookup/navigation.mjs';
import { discover, render } from '../../src/reference/lookup/browse.mjs';
import { prefixMap, shellCommand } from '../../src/reference/lookup/discovery.mjs';

const lookup = await proofLookup();
const index = navigationFor(lookup);
const walk = (key, reverse = false) => discover(index, { key, walk: true, reverse });
test('historic collection paths are accepted but never advertised', () => {
  for (const name of ['FlightCollectionRowBoundary.tla', 'actual.cfg']) {
    const legacy = 'docs/support/flight-collection-row-boundary/' + name;
    const current = 'conformance/flight/flight-collection-row-boundary/' + name;
    expect(index.aliases.has(legacy)).toBe(false);
    expect(index.exact(legacy)).toEqual(index.exact(current));
    expect(walk(legacy)).toEqual(walk(current));
    expect(walk(legacy).status).toBe('match');
    expect(JSON.stringify(walk(legacy))).not.toContain('docs/support/');
  }
});

const bin = fileURLToPath(new URL('../../src/cli/react-tla.mjs', import.meta.url));
const cli = (...argv) =>
  spawnSync(process.execPath, [bin, ...argv], { encoding: 'utf8', maxBuffer: 4e6 });
const ids = result => result.nodes.map(n => n.id);

test('models lists each usable catalogue name once, including helpers', () => {
  const names = [...new Set(modelCatalogue().map(row => row.name))].sort();
  const all = cli('models');
  expect(all.status, all.stderr).toBe(0);
  expect(all.stdout.trim().split('\n')).toEqual(names);
  for (const name of names) resolveModel(name);
  expect(names).toContain('CacheObservationEnvironment');
  const refs = cli('models', 'rEfS');
  expect(refs.status, refs.stderr).toBe(0);
  expect(refs.stdout.trim().split('\n')).toEqual(names.filter(name => /refs/i.test(name)));
  expect(refs.stdout).toMatch(/^RefsContract$/m);
});

test('models distinguishes missing names from invalid discovery options', () => {
  const missing = cli('models', 'UseRef');
  expect(missing.status).toBe(1);
  expect(missing.stdout).toBe('');
  expect(missing.stderr).toContain('react-tla find');
  for (const args of [['--area', 'flight'], ['refs', 'extra'], ['--json']]) {
    const invalid = cli('models', '--json', ...args);
    expect(invalid.status).toBe(2);
    expect(JSON.parse(invalid.stdout)).toMatchObject({ status: 'invalid', matches: [] });
  }
});

test('useRef distinguishes a retained hook cell from host attachment', () => {
  const summary = lookup('useRef').join('\n');
  expect(summary).toContain('react-tla explain CacheObservationEnvironment#RefCell');
  expect(summary).toContain('react-tla explain RefsContract');
  const text = render(walk('useRef'));
  expect(text).toContain('react-tla check --only l0/hook-dispatch/CacheObservations.alt.cfg');
  expect(text).toContain('react-tla check --only l0/refs/RefsContract.cfg');
});

test('action and transition lookups lead to the async capture entry point', () => {
  for (const api of ['useActionState', 'useTransition', 'startTransition', 'useOptimistic']) {
    for (const text of [lookup(api).join('\n'), render(walk(api))]) {
      expect(text).toContain('react-tla explain captureReleaseTraceAsync');
      expect(text).toContain('react-tla check --only');
    }
  }
  const guide = lookup('captureReleaseTraceAsync').join('\n');
  expect(guide).toContain('import from @0no-co/react-tla');
  expect(guide).toContain('await s.checkpoint');
});

test('all generated keys, aliases and inverse edge records are closed over the same index', () => {
  for (const [id] of index.nodes) assert.equal(index.exact(id)[0], id);
  for (const [key, targets] of index.aliases) {
    assert.deepEqual(new Set(index.exact(key)), targets, key);
    for (const id of targets) assert.ok(index.nodes.has(id), key + ' → ' + id);
  }
  for (const edges of index.outgoing.values())
    for (const edge of edges.values()) {
      assert.ok(edge.reason && index.nodes.has(edge.from) && index.nodes.has(edge.to));
      assert.equal(index.incoming.get(edge.to)?.get(edge.kind + ':' + edge.from), edge);
    }
  for (const edges of index.incoming.values())
    for (const edge of edges.values()) {
      assert.equal(index.outgoing.get(edge.from)?.get(edge.kind + ':' + edge.to), edge);
    }
  for (const [module, [, relations]] of Object.entries(contracts)) {
    for (const op of relations) {
      assert.equal(
        index.nodes.get('relation:' + module + '#' + op)?.admission,
        'admitted relation',
      );
    }
  }
  for (const node of index.nodes.values()) {
    if (node.kind === 'config') assert.ok(index.actions.has('action:' + node.id), node.path);
    if (node.role === 'proof') assert.ok(!index.actions.has('action:' + node.id));
    assert.doesNotMatch(JSON.stringify(node), /pnpm (check|flight|build) /);
  }
});

test('qualified API rows, source forks and field declarations preserve collisions and parent scope', () => {
  for (const api of apiSurface().values()) {
    for (const key of api.aliases) assert.ok(index.exact(key).includes('api:' + api.key), key);
    for (const { members } of api.fields)
      for (const member of members) {
        const found = index.exact(api.key + '.' + member);
        assert.ok(found.some(id => index.outgoing.get(id)?.has('declared-on:api:' + api.key)));
      }
  }
  expect(index.exact('renderToPipeableStream')).toEqual([
    'api:react-dom/server.renderToPipeableStream',
    'api:react-server-dom-webpack/server.node.renderToPipeableStream',
  ]);
  expect(index.exact('Flight.renderToPipeableStream')).toEqual([
    'api:react-server-dom-webpack/server.node.renderToPipeableStream',
  ]);
  expect(index.exact('ReactDOMServer.renderToPipeableStream')).toEqual([
    'api:react-dom/server.renderToPipeableStream',
  ]);
  expect(index.exact('ReactDOMStatic.prerender')[0]).toBe('api:react-dom/static.prerender');
  expect(index.exact('ReactDOM.createRoot')[0]).toBe('api:react-dom.createRoot');
  expect(index.exact('createRoot')[0]).toBe('api:react-dom/client.createRoot');
  expect(walk('ReactDOMClient.hydrateRoot.identifierPrefix').nodes[0].disposition).toBe(
    'declaration',
  );
  expect(walk('Children.map').nodes[0].scope).toContain('Parent evidence');
  expect(index.exact('useId')).toEqual(index.exact('React.useId'));
  expect(index.exact('react/index.experimental.useId')).toEqual(index.exact('useId'));
  expect(index.exact('useid')).toEqual([]);
  expect(index.exact('UpdateQueueContract#Through')).toEqual([]);
  expect(walk('R-371').nodes[0].disposition).toBe('retired');
  expect(lookup('R-371')).toBeUndefined();
  expect(lookup('useState')[0]).toMatch(/^Summary /);
  expect(index.exact('scheduler')[0]).toBe('package:scheduler');
  expect(index.exact('pin-refresh')[0]).toBe('guide:pin-refresh');
  expect(index.exact('flight/pin-refresh')[0]).toBe('flight:pin-refresh');
});

test('scoped discovery includes removals, ambiguity, bounded spelling suggestions and the ID handoff', () => {
  for (const key of [
    'RSC',
    'server components',
    'client references',
    'server actions',
    'reply',
    'use client',
    'use server',
    'SSR',
    'Fizz',
    'streaming SSR',
    'SSG',
    'portals',
    'Object.is',
    'bailout',
    'keys',
    'SuspenseList',
    'Offscreen',
    'effects',
    'priorities',
    'RN',
    'Fabric',
    'test selectors',
    'reflection',
    'root constants',
    'scheduler controls',
    'Children.map',
  ]) {
    assert.ok(index.exact(key).length, key);
  }
  expect(ids(walk('hydrate'))).toEqual(
    expect.arrayContaining([
      'ruling:R-138',
      'api:react-dom/client.hydrateRoot',
      'module:HydrationEntry',
      'module:TraceDOMHydration',
      'module:HydrationCaller',
      'module:DOMHydrationEvents',
    ]),
  );
  expect(ids(walk('ID hydration'))).toEqual(
    expect.arrayContaining([
      'gap:G39',
      'rule:0319#b1',
      'rule:0319#b5',
      'rule:0433#b1',
      'rule:0407#b4',
      'rule:0024#b1',
    ]),
  );
  expect(walk('Object.is').edges.filter(e => e.kind === 'choose')).toHaveLength(6);
  expect(discover(index, { key: 'renderToPipeableStream', area: 'flight' }).canonicalId).toContain(
    'webpack',
  );
  expect(discover(index, { key: 'useStat' }).matches[0].id).toBe('api:react.useState');
  expect(walk('useStat').suggestions[0].id).toBe('api:react.useState');
  expect(walk('useStat').suggestions.length).toBeLessThanOrEqual(5);
  expect(walk('useStat').actions).toEqual([]);
  expect(discover(index, { key: 'xyz-not-real-xxxxx' }).status).toBe('no-match');
  expect(discover(index, { area: 'fliht' }).suggestions[0].id).toBe('flight');
  for (const { id, count, argv } of discover(index, {}).matches) {
    assert.deepEqual(argv, ['react-tla', 'find', '--area', id]);
    assert.ok(count > 0 && discover(index, { area: id }).matches.length);
  }
});

test('installed walks preserve evidence, ownership, control outcomes and honest stops', () => {
  for (const [start, via, owner, action] of [
    ['useSyncExternalStore', '0329#b1', 'api:react.useSyncExternalStore', 'SelectorStore.alt.cfg'],
    [
      'Flight byte stream',
      '0259#b1',
      'api:react-server-dom-webpack/client.node.createFromNodeStream',
      'FlightPairedDelivery.cfg',
    ],
    [
      'R-100',
      '0259#b2',
      'api:react-server-dom-webpack/client.node.createFromNodeStream',
      'FlightPairedStream.cfg',
    ],
    ['ErrorBoundary', 'CommitErrors#Capture', 'api:react.Component', 'CommitErrors.cfg'],
    ['React.useId', '0319#b1', 'api:react.useId', 'UseId.cfg'],
    ['Suspense', 'SuspenseContract#ShowContent', 'api:react.Suspense'],
  ]) {
    const result = walk(start);
    assert.ok(ids(result).includes(index.exact(via)[0]), via);
    assert.ok(ids(walk(via, true)).includes(owner), via);
    if (action)
      assert.ok(
        result.actions.some(a => a.target.endsWith(action)),
        action,
      );
    assert.equal(new Set(ids(result)).size, result.nodes.length);
    assert.match(render(result), /No action was run/);
  }
  const result = walk('SelectorStore.alt.cfg');
  expect(result.nodes.find(n => n.kind === 'receipt')).toMatchObject({
    outcome: 'pass',
    distinct: 24,
  });
  for (const { id } of result.nodes)
    expect(ids(walk(id, true))).toContain('api:react.useSyncExternalStore');
  expect(render(walk('useSyncExternalStore'))).toContain('SelectorStore.alt.cfg');
  expect(render(walk('0329#b1', true))).toContain('Caller supplies equality');
  expect(ids(walk('R-002', true))).toEqual(
    expect.arrayContaining(['api:react.useState', 'api:react.useReducer']),
  );
  expect(ids(walk('ErrorBoundary'))).toEqual(
    expect.arrayContaining(['ruling:R-411', 'ruling:R-412']),
  );
  expect(walk('R-100').actions.find(a => a.target === 'R-100')).toMatchObject({
    env: { NODE_ENV: 'production' },
  });
  const queue = walk('update-queue/eager-after-yield/release/production/mutation');
  expect(ids(queue)).toContain('rule:0010#b4');
  expect(queue.actions.filter(a => a.argv.includes('--adapter'))).toHaveLength(2);
  expect(queue.actions.find(a => a.target === 'update-queue').argv.slice(-8)).toEqual([
    '--source',
    'release',
    '--mode',
    'production',
    '--host',
    'mutation',
    '--leaf',
    'update-queue',
  ]);
  expect(render(walk('SuspenseContract#ShowContent'))).toContain('Guard the reveal');
});

test('selector capabilities separate release, adapter wires, report prefixes and checkout-only work', () => {
  expect(index.areas).toEqual(allAreas);
  expect(Object.keys(prefixMap)).toHaveLength(37);
  const selectors = allAreas.map(key => index.nodes.get('area:' + key));
  expect(selectors.filter(n => n.adapter).map(n => n.selector)).toEqual(adapterAreas);
  expect(new Set(selectors.map(n => n.wire?.wireLeaf).filter(Boolean))).toEqual(
    new Set(releaseWireLeaves),
  );
  expect(index.nodes.get('area:dom-events').selector).toBe('dom-host');
  expect(index.nodes.get('area:external-stores').wire.wireLeaf).toBe('external-store');
  for (const key of ['flight-wire', 'noop', 'test-renderer', 'lanes'])
    expect(walk('area:' + key).actions).toEqual([]);
  expect(render(walk('flight-wire'))).toContain('R-157');
  const lanes = walk('lanes/unknown/release/production/mutation');
  expect(lanes.actions.some(a => a.argv.includes('conformance'))).toBe(false);
  expect(lanes.actions.find(a => a.observation === 'fixed fixture').outcome).toBe('witness');
});

test(
  'every installed action selects a listed check or a catalogued resource',
  { timeout: 30000 },
  () => {
    const models = new Map(modelCatalogue().map(m => [m.path, m]));
    const listed = new Map();
    for (const action of index.actions.values()) {
      const { argv, inputs, expected, selector } = action;
      assert.ok(inputs.length && expected);
      assert.equal(action.availability, 'installed');
      assert.ok(['node', 'react-tla'].includes(argv[0]));
      const tokens = shellCommand(argv)
        .match(/(?:[^' ]+|'[^']*')+/g)
        .map(token => token.replace(/^'|'$/g, ''));
      assert.deepEqual(tokens, argv);
      if (argv[0] === 'node') {
        if (argv[1] === '--input-type=module') {
          assert.ok(models.has(selector) && argv[3].includes(JSON.stringify(selector)), selector);
          assert.ok(expected.includes('matched=true'));
        } else
          assert.ok(
            existsSync(
              new URL('../../' + argv[1].slice('node_modules/@0no-co/react-tla/'.length), import.meta.url),
            ),
          );
      } else if (argv[1] === 'check') {
        const addon = argv.includes('--addon') ? argv[argv.indexOf('--addon') + 1] : '';
        if (!listed.has(addon)) {
          const list = cli('check', ...(addon ? ['--addon', addon] : []), '--list');
          assert.equal(list.status, 0, list.stderr);
          listed.set(
            addon,
            new Set(
              list.stdout
                .split('\n')
                .filter(line => line.startsWith('model\trun\t'))
                .map(line => line.split('\t')[3]),
            ),
          );
        }
        assert.ok(listed.get(addon).has(selector), selector);
        assert.equal(argv.at(-1), selector);
      } else {
        assert.equal(argv[1], 'conformance');
        const leaf = argv[argv.indexOf('--leaf') + 1];
        assert.ok((argv.includes('--adapter') ? adapterAreas : allAreas).includes(leaf));
        assert.equal(argv[argv.indexOf('--source') + 1], 'release');
      }
    }
  },
);

test(
  'new CLI modes separate invalid input, misses and structured successes from legacy output',
  { timeout: 30000 },
  () => {
    for (const [args, status] of [
      [['find', '--area'], 2],
      [['find', '--area', 'api', '--area', 'api'], 2],
      [['find', '--reverse'], 2],
      [['explain', '--walk'], 2],
      [['explain', 'ZZZxxx', '--walk'], 1],
      [['explain', '0329#b1', '--walk', '--reverse'], 0],
    ]) {
      const result = cli(...args, '--json');
      expect(result.status).toBe(status);
      expect(result.stderr).toBe('');
      const parsed = JSON.parse(result.stdout);
      expect(parsed.schemaVersion).toBe(1);
      if (status === 0) expect(render(parsed)).toBe(cli(...args).stdout.trimEnd());
    }
    expect(cli('explain', '--json', 'useState').status).toBe(1);
    for (const [guess, actual] of [
      ['DOMHydration.cfg', 'HydrationEntry'],
      [
        'l0/context-propagation/ContextPropagation.cfg',
        'l1/context-propagation/ContextPropagation.cfg',
      ],
    ]) {
      const result = cli('check', '--only', guess);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(actual);
      expect(result.stderr).not.toMatch(/\n +at |Error:/);
    }
  },
);
