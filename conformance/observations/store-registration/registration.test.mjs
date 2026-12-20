import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { tlaTraceValue as tla } from '../../../kit/host-replay.mjs';
import { replay } from './trace.mjs';

const entry = fileURLToPath(new URL('./capture.mjs', import.meta.url));

function capture(source, mode, control) {
  const args = control ? [entry, source, mode, control] : [entry, source, mode];
  return JSON.parse(execFileSync(process.execPath, args, {
    encoding: 'utf8', env: { ...process.env, NODE_ENV: mode },
  }));
}

const publications = events => events.filter(([kind, values]) => kind === 'publish' && values.length)
  .map(([, values]) => values);
const ofKind = (events, kind) => events.filter(([event]) => event === kind);
const readStep = ([, slot, value]) =>
  String.raw`Read /\ Len(samples') = ${slot + 1} /\ samples'[${slot + 1}].registered
    /\ samples'[${slot + 1}].value = ${tla(value)}`;

function cut(events, accepted) {
  const [left, right] = ofKind(events, 'read');
  const wrote = ofKind(events, 'write').length > 0;
  return replay('StoreCut', 'CONSTANTS LastVersion = 1 MaxCommits = 2', [
    'Submit', readStep(left), ...(wrote ? ['Write'] : []), readStep(right),
    String.raw`Review /\ review'.retry = ${tla(wrote)}`,
    'Seal',
    String.raw`Publish /\ screen'.values = ${tla(publications(events)[0])}`,
  ], accepted);
}

function resource(events, accepted) {
  const waiting = ofKind(events, 'waiting').length > 0;
  // Only the retried work after the wake is offered for completion.
  const start = waiting ? events.findIndex(([kind]) => kind === 'resolve') + 1 : 0;
  const end = events.findIndex(([kind, values]) => kind === 'publish' && /^v/.test(values[0]));
  const attempt = events.slice(start, end).filter(([kind]) => ['read', 'write', 'ready'].includes(kind));
  const [left, right, retryLeft, retryRight] = ofKind(attempt, 'read');
  const ready = ofKind(attempt, 'ready');
  expect(attempt.map(([kind]) => kind)).toEqual([
    'read', ...(waiting ? [] : ['write']), 'ready', 'read',
    ...(retryLeft ? ['read', 'ready', 'read'] : []),
  ]);
  expect(ready.every(([, value]) => value === 'ready')).toBe(true);
  const [, batch, payload] = events[end];
  return replay('CompositionResource', 'CONSTANTS Width = 1 RouteDepth = 1', [
    'Start("transition", FALSE, <<>>)',
    ...(waiting ? ['ShowWaiting', 'Write'] : []),
    'WakeCurrent(1)', readStep(left), ...(waiting ? [] : ['Write']),
    `Settle("fulfilled", ${tla(ready[0][1])})`, readStep(right),
    // A mixed attempt requests a retry. The adversarial publication bypasses it.
    ...(retryLeft && retryRight
      ? ['Retry', readStep(retryLeft), readStep(retryRight)] : []),
    String.raw`Commit /\ published'.values = ${tla(batch)}
      /\ visible'.value = ${tla(payload)}`,
  ], accepted);
}

function refresh(events) {
  const listener = events.findIndex(([kind]) => kind === 'subscribe');
  const [, , current] = events.slice(listener).find(([kind, slot]) => kind === 'get' && slot === 0);
  const [initial, repaired] = publications(events).map(([left]) => tla(left));
  return replay('ExternalStoreEnvironment',
    'CONSTANTS Snapshots = {"v0", "v1"} Subscriptions = {"left"} Project <- Identity', [
      `ReadSync(${initial}, ${initial})`,
      `Publish(${initial})`,
      'Listen("left", "none", "left")',
      `Refresh(${tla(current)}, TRUE)`,
      `ReadSync(${repaired}, ${repaired})`,
      `Publish(${repaired})`,
    ], true, 'Identity(token) == token');
}

function assertLifetime(events) {
  const firstValues = events.findIndex(([kind, values]) => kind === 'publish' && /^v/.test(values[0]));
  expect(events.slice(0, firstValues).some(([kind]) => kind === 'subscribe')).toBe(false);
  expect(ofKind(events, 'subscribe')).toEqual([['subscribe', 0], ['subscribe', 1]]);
  expect(events.slice(-3)).toEqual([['publish', []], ['unsubscribe', 0], ['unsubscribe', 1]]);
}

const builds = ['main', 'release'].flatMap(source =>
  ['development', 'production'].map(mode => ({ source, mode })));

test.each(builds)('$source $mode separates consistency checks, subscription and refresh', async ({ source, mode }) => {
  const cases = capture(source, mode);
  const { stable, stale, gap, resource: suspended, 'gap-without-refresh': unrefreshed,
    'resource-stale': staleResource } = cases;
  for (const events of Object.values(cases)) assertLifetime(events);
  expect(publications(stable)).toEqual([['v0', 'v0']]);
  expect(publications(stale)).toEqual([['v1', 'v1']]);
  expect(publications(gap)).toEqual([['v0', 'v0'], ['v1', 'v1']]);
  expect(publications(unrefreshed)).toEqual([['v0', 'v0']]);
  expect(publications(suspended)).toEqual([['previous'], ['v1', 'v1']]);
  expect(publications(staleResource)).toEqual([['previous'], ['v1', 'v1']]);
  expect(ofKind(suspended, 'read')).toEqual([
    ['read', 0, 'v0'], ['read', 1, 'v0'], ['read', 0, 'v1'], ['read', 1, 'v1'],
  ]);
  expect(ofKind(stale, 'read')).toEqual([
    ['read', 0, 'v0'], ['read', 1, 'v1'], ['read', 0, 'v1'], ['read', 1, 'v1'],
  ]);
  for (const events of [gap, unrefreshed]) {
    const i = events.findIndex(([kind]) => kind === 'write');
    expect(events[i - 1]).toEqual(['publish', ['v0', 'v0']]);
    expect(events[i]).toEqual(['write', 'v1', 0]);
    expect(events[i + 1]).toEqual(['subscribe', 0]);
  }
  for (const events of [stable, suspended]) {
    const i = events.findLastIndex(([kind, slot]) => kind === 'read' && slot === 1);
    const end = events.findIndex(([kind], j) => j > i && kind === 'publish');
    const [values] = publications(events).slice(-1);
    expect(ofKind(events.slice(i + 1, end), 'get'))
      .toEqual([['get', 0, values[0]], ['get', 1, values[1]]]);
  }
  expect(ofKind(suspended, 'write')).toEqual([['write', 'v1', 0]]);
  if (source === 'main') {
    for (const events of [stable, stale, suspended, staleResource]) {
      expect(ofKind(events, 'register').map(([, ...fields]) => fields))
        .toEqual(ofKind(events, 'read').map(([, ...fields]) => fields));
      for (const [i, [kind, ...fields]] of events.entries()) {
        if (kind === 'register') expect(events[i + 1]).toEqual(['read', ...fields]);
      }
    }
    expect(ofKind(stable, 'compare')).toEqual([['compare', 'v0', 'v0'], ['compare', 'v0', 'v0']]);
    for (const events of [stale, staleResource]) {
      expect(ofKind(events, 'compare')).toEqual([['compare', 'v0', 'v1']]);
    }
    expect(ofKind(suspended, 'compare')).toEqual([['compare', 'v1', 'v1'], ['compare', 'v1', 'v1']]);
    expect(ofKind(gap, 'register')).toEqual([]);
    expect(ofKind(gap, 'compare')).toEqual([]);
    expect(gap.filter(([kind]) => kind !== 'get').slice(4, 8)).toEqual([
      ['subscribe', 0], ['check-installed', 'v0'], ['subscribe', 1], ['check-installed', 'v0'],
    ]);
  }
  const firstSubscribe = gap.findIndex(([kind]) => kind === 'subscribe');
  const firstRetry = gap.findIndex(([kind, , value]) => kind === 'read' && value === 'v1');
  expect(ofKind(gap.slice(firstSubscribe, firstRetry), 'get').slice(0, 2))
    .toEqual([['get', 0, 'v1'], ['get', 1, 'v1']]);
  await refresh(gap);
  await cut(stable, true);
  await cut(stale, true);
  await resource(suspended, true);
  await resource(staleResource, true);
  const altered = structuredClone(staleResource);
  altered.find(([kind, values]) => kind === 'publish' && values[0] === 'v1')[2] = 'previous';
  await resource(altered, false);
});

test.each(['development', 'production'])('main %s ignoring a failed review violates both publication joins', async mode => {
  const { stale, 'resource-stale': staleResource } = capture('main', mode, 'ignore-review');
  for (const events of [stale, staleResource]) {
    expect(ofKind(events, 'compare')).toEqual([['compare', 'v0', 'v1']]);
    expect(publications(events).slice(-2)).toEqual([['v0', 'v1'], ['v1', 'v1']]);
  }
  await cut(stale, false);
  await resource(staleResource, false);
});

test.each(builds)('$source $mode distinguishes first layout from missed-write repair', ({ source, mode }) => {
  const log = execFileSync(process.execPath, [fileURLToPath(new URL('../../../examples/store-registration.mjs', import.meta.url)), source], {
    encoding: 'utf8', env: { ...process.env, NODE_ENV: mode },
  });
  const rows = log.trim().split('\n').map(line => JSON.parse(line));
  expect(rows.map(row => row.schedule)).toEqual(['cooperative', 'unfenced', 'passive-only']);
  const projected = rows.map(row => row.events.filter(([event]) => event !== 'get'));
  const first = ['layout', '00', 0], stale = ['layout', '00', 1], repaired = ['layout', '11', 1];
  const listen = [['listen', 0], ['listen', 1]], remove = [['remove', 0], ['remove', 1]];
  expect(projected).toEqual([
    [first, ...listen, ['write', 1, 2], repaired, ...remove],
    [['write', 1, 0], stale, ...listen, repaired, ...remove],
    [['write', 1, 0], stale, ...listen, ...remove],
  ]);
});
