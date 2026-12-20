import assert from 'node:assert/strict';
import { cpSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { fixtures } from './drive.mjs';
import { completedModelCheck, withScratch } from '../../../kit/host-replay.mjs';

const empty = { view: 'empty', identity: 0 };
const content = identity => ({ view: 'content', identity });
const fallback = identity => ({ view: 'fallback', identity });
const tla = v => typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE')
  : typeof v === 'object' ? '[' + Object.entries(v).map(([k, x]) => `${k} |-> ${tla(x)}`).join(', ') + ']'
  : JSON.stringify(v);

export function checkObservations(observations) {
  return withScratch('rtla-suspense-', scratch => {
    cpSync(new URL('../../../public/contracts/SuspenseContract.tla', import.meta.url), join(scratch, 'SuspenseContract.tla'));
    writeFileSync(join(scratch, 'Replay.tla'), [
      '---- MODULE Replay ----', 'EXTENDS SuspenseContract',
      "ReplayNext == UNCHANGED observation",
      `Agrees == observation.kind = "idle" => \\A e \\in {${observations.map(tla).join(',\n')}} : Allows(e)`,
      '====', '',
    ].join('\n'));
    writeFileSync(join(scratch, 'Replay.cfg'),
      'CONSTANTS Identities = {}\nINIT Init\nNEXT ReplayNext\nINVARIANT Agrees\nCHECK_DEADLOCK FALSE\n');
    const { status, output } = checkModule('Replay.tla', 'Replay.cfg', scratch);
    if (!completedModelCheck({ status, output })) throw new Error(`Suspense replay failed:\n${output}`);
  });
}

function screen(nodes) {
  const primary = nodes.find(([type]) => type === 'primary');
  const loading = nodes.find(([type]) => type === 'fallback');
  if (loading) {
    assert.ok(!loading[2] && (!primary || primary[2]), 'Fallback published alongside visible primary');
    assert.equal(nodes.length, primary ? 2 : 1);
    return fallback(primary?.[1] ?? 0);
  }
  if (primary) {
    assert.ok(!primary[2] && nodes.length === 1, 'Primary did not become visible');
    return content(primary[1]);
  }
  assert.equal(nodes.length, 0);
  return empty;
}

function project(fixture, trace, grey) {
  const host = trace.filter(e => e.event === 'host:suspense')
    .map(({ seq, op, step, payload }) => ({ seq, op, step, value: JSON.parse(payload) }));
  const of = op => host.filter(e => e.op === op);
  const attempts = of('attempt');
  const publications = of('publish');
  const settling = of('settle');
  const first = publications[0];
  const last = publications.at(-1);
  const retained = fixture.id === 'hide-and-reveal';
  const multiple = fixture.id === 'retry-suspends-again';
  const blocked = retained ? publications[1] : first;
  const identity = retained ? screen(first.value).identity : 0;
  const hidden = fallback(identity);
  assert.deepEqual(screen(blocked.value), hidden);
  assert.ok(attempts.some(e => e.value.waiting === 'a' && e.seq < blocked.seq) &&
    blocked.seq < settling[0].seq, 'Fallback did not follow suspension while the input was pending');
  assert.ok(last.seq > settling.at(-1).seq, 'No publication after the last dependency settled');
  const final = screen(last.value);
  assert.equal(final.view, 'content', 'Retry did not reveal primary');
  assert.deepEqual(publications.filter(e => screen(e.value).view === 'content'),
    retained ? [first, last] : [last], 'Unexpected primary publication before the last dependency settled');
  if (multiple) assert.ok(attempts.some(e => e.value.waiting === 'b' &&
    e.seq > settling[0].seq && e.seq < settling[1].seq), 'The first retry did not encounter the second dependency');
  if (retained) assert.deepEqual(final, content(identity), 'Revealed content lost mounted state');
  else assert.ok(attempts.filter(e => e.value.waiting !== null).every(e => e.value.identity !== final.identity),
    'An unmounted attempt leaked its state into the first reveal');

  const views = of('view').map(({ step, value }) => [step, screen(value)]);
  assert.deepEqual(views, fixture.steps.map(({ op }, index) =>
    [op, op === 'show' ? content(identity) : index === fixture.steps.length - 1 ? final : hidden]));
  const layouts = host.filter(e => e.op === 'setup' || e.op === 'cleanup')
    .map(({ step, op, value }) => [step, op, value.identity]);
  assert.deepEqual(layouts, [
    ...(retained ? [['show', 'setup', identity], ['wait-a', 'cleanup', identity]] : []),
    [multiple ? 'settle-b' : 'settle-a', 'setup', final.identity],
  ]);

  const observations = [];
  let before = empty;
  let attempt;
  const record = (kind, after, ready = false, identity = 0) => {
    observations.push({ kind, before, after, ready, identity });
  };
  for (const { op, value } of host) {
    if (op === 'attempt') {
      attempt = value;
      record(attempt.waiting === null ? 'try' : 'suspend', before);
    } else if (op === 'after-notify') {
      record('settle', screen(value));
    } else if (op === 'publish') {
      const after = screen(value);
      if (after.view === 'content') record('content', after, attempt?.waiting === null, attempt?.identity ?? 0);
      else record('fallback', after);
      before = after;
    }
  }

  const internal = trace.filter(e => e.event.startsWith('react:suspense-'));
  const signals = [];
  if (grey) {
    for (const {seq, value: {id}} of settling) {
      const all = event => internal.filter(e => e.id === id && e.event === `react:suspense-${event}`);
      const thrown = all('throw');
      const listeners = all('listen');
      const pings = all('ping');
      const retries = all('retry');
      assert.ok(thrown.length && listeners.length && thrown[0].seq < listeners[0].seq &&
        listeners[0].seq < seq && listeners[0].lanes !== 0, `Missing capture or ping registration for ${id}`);
      assert.ok(pings.length && pings.every(e => e.seq > seq), `Missing or early root ping for ${id}`);
      assert.ok(retries.length && retries.every(e => e.seq > seq), `Missing or early boundary retry for ${id}`);
      const nextAttempt = attempts.find(e => e.seq > seq);
      assert.ok(nextAttempt && nextAttempt.seq > retries[0].seq, `No fresh attempt after boundary retry for ${id}`);
      signals.push({ id, capture: thrown[0].step, registrationLanes: listeners[0].lanes,
        ping: pings[0].step, retry: retries[0].step, nextAttempt: nextAttempt.step });
    }
  } else {
    assert.ok(!trace.some(e => e.event.startsWith('react:')), 'Release must use public observations only');
  }
  checkObservations(observations);

  // Identical fallback reparks and duplicate deliveries are not new visible states.
  const changes = [];
  let prior;
  for (const { step, value } of publications) {
    const next = screen(value);
    if (next.view !== prior?.view || next.identity !== prior?.identity) changes.push([step, next]);
    prior = next;
  }
  return { views, layouts, publications: changes,
    ...(grey ? { signals } : {}) };
}

export async function gradeSuspense(variant, fixture, mutatedBundle, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  const row = { id: `suspense/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`,
    ...variant, sourceTag: 'DERIVED', level: 'MUST' };
  try {
    const { trace, version } = await run({
      ...variant, leaf: 'suspense', fixture, mutatedBundle,
      ...(expectedVersion !== undefined ? { expectedVersion } : {}),
    }, adapter);
    if (variant.source === 'release') assert.equal(version, expectedVersion ?? release.react);
    return { ...row, status: 'PASS', observed: project(fixture, trace, variant.source === 'main') };
  } catch (error) {
    return { ...row, status: 'FAIL', finding: error.message };
  }
}

export async function gradeSuspenseFixtures(variant, target) {
  const rows = [];
  for (const fixture of fixtures) rows.push(await gradeSuspense(variant, fixture, undefined, target));
  return rows;
}
