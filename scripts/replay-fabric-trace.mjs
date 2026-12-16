import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {check} from './model/model-check.mjs';

const modelDirectory = new URL('../tree/l4/fabric/', import.meta.url);
function loadModule(name) {
  const file = new URL(name + '.tla', modelDirectory);
  return existsSync(file) ? readFileSync(file, 'utf8') : undefined;
}

function value(item) {
  if (Array.isArray(item)) return '<<' + item.map(value).join(', ') + '>>';
  assert.match(item, /^[a-z]+$/);
  return JSON.stringify(item);
}

async function replay(model, steps, accepted, configName = model) {
  const source = `---- MODULE FabricReplay ----
EXTENDS ${model}
VARIABLE cursor
TraceVars == <<vars, cursor>>
TraceInit == Init /\\ cursor = 0
TraceNext ==
  ${steps.map((step, index) => `\\/ /\\ cursor = ${index} /\\ cursor' = ${index + 1}\n     /\\ ${step}`).join('\n  ')}
TraceSpec == TraceInit /\\ [][TraceNext]_TraceVars
NeverAccepted == cursor < ${steps.length}
====
`;
  const config = readFileSync(new URL(configName + '.cfg', modelDirectory), 'utf8')
    .replace('SPECIFICATION Spec', 'SPECIFICATION TraceSpec')
    .replace(/^(?:INVARIANTS|PROPERTIES).*$/m, 'INVARIANT NeverAccepted');
  const result = await check({source, config, loadModule});
  if (accepted) {
    assert.equal(result.status, 'invariant-violation', JSON.stringify(result.failure));
    assert.equal(result.violation.name, 'NeverAccepted');
  } else {
    assert.equal(result.status, 'success', JSON.stringify(result.failure));
  }
}

export async function replayFabricTrace(log) {
  const observations = new Map();
  for (const line of log.split('\n')) {
    const match = line.match(/RTLA_FABRIC (\{.*\})/);
    if (!match) continue;
    const {name, data, fixed, flavor} = JSON.parse(match[1]);
    assert.ok(typeof fixed === 'boolean' && ['dev', 'prod'].includes(flavor));
    const profile = `${flavor}:${fixed}`;
    if (!observations.has(profile)) observations.set(profile, new Map());
    const cases = observations.get(profile);
    assert.ok(!cases.has(name), 'Duplicate Fabric observation ' + profile + '/' + name);
    cases.set(name, data);
  }
  assert.deepEqual([...observations.keys()].sort(), ['dev:false', 'dev:true', 'prod:false', 'prod:true']);
  for (const [profile, cases] of observations) {
    await replayProfile(cases, profile.endsWith(':true'));
  }
  console.log('PASS 24 Fabric traces and 24 negative replay controls');
}

async function replayProfile(observations, fixed) {
  assert.deepEqual([...observations.keys()].sort(), ['children', 'discard', 'events', 'props', 'queue']);

  const children = observations.get('children');
  const expectedPublications = [['a', 'b'], ['b', 'a'], []];
  assert.equal(children.length, expectedPublications.length);
  const surface = snapshots => expectedPublications.flatMap((draft, index) => [
    `Prepare /\\ draft'.children = ${value(draft)}`, 'Publish', 'Offer', 'Pull',
    `Mount /\\ host' = ${value(snapshots[index])}`,
  ]);
  await replay('FabricSurface', surface(children), true);
  await replay('FabricSurface', surface([children[1], children[0], children[2]]), false);

  const props = observations.get('props');
  assert.equal(props.length, 4);
  assert.equal(props[0], 'red');
  const property = final => [
    `Imperative("blue") /\\ committed' = ${value(props[1])}`,
    'Prepare(Omit)',
    `Publish /\\ committed' = ${value(props[2])}`,
    'Prepare([kind |-> "set", value |-> Reset])',
    `Publish /\\ committed' = ${value(final)}`,
  ];
  await replay('FabricProp', property(props[3]), true);
  await replay('FabricProp', property('blue'), false);

  const discard = observations.get('discard');
  assert.equal(discard.length, 3);
  const omittedAfterDiscard = final => [
    `Imperative("blue") /\\ committed' = ${value(discard[0])}`,
    'Prepare([kind |-> "set", value |-> Reset])',
    `Discard /\\ committed' = ${value(discard[1])}`,
    'Prepare(Omit)',
    `Publish /\\ committed' = ${value(final)}`,
  ];
  await replay('FabricProp', omittedAfterDiscard(discard[2]), true);
  await replay('FabricProp', omittedAfterDiscard(discard[1]), false);

  const events = observations.get('events');
  assert.deepEqual(events.map(([id]) => id), [1, 2]);
  const dispatch = priorities => [
    ...['start', 'unspecified'].map(category =>
      `Enqueue([category |-> "${category}", payload |-> "value", target |-> TRUE, override |-> "none"])`),
    ...priorities.map(priority => `Service /\\ update' = ${value(priority)}`),
  ];
  const priorities = events.map(([, , priority]) => priority);
  const config = fixed ? 'FabricEvents' : 'FabricEvents.alt';
  await replay('FabricEvents', dispatch(priorities), true, config);
  await replay('FabricEvents', dispatch(priorities.toReversed()), false, config);

  const queues = observations.get('queue');
  assert.equal(queues.length, 2);
  for (const [index, delivered] of queues.entries()) {
    assert.ok(delivered.every(id => [1, 2, 3].includes(id)));
    const steps = acceptance => [
      ...[['a', 'move'], [index === 0 ? 'b' : 'a', 'up'], ['a', 'move']].map(([target, kind]) =>
        `Accept([target |-> "${target}", kind |-> "${kind}", unique |-> TRUE])`),
      'Take',
      ...acceptance.map(id => `Deliver /\\ delivered'[Len(delivered')] = ${id}`),
      "Len(batch) = 0 /\\ UNCHANGED vars",
    ];
    await replay('FabricEventQueue', steps(delivered), true);
    await replay('FabricEventQueue', steps(delivered.toReversed()), false);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [log, extra] = process.argv.slice(2);
  if (!log || extra !== undefined) {
    throw new Error('Usage: node scripts/replay-fabric-trace.mjs <Fantom log>');
  }
  await replayFabricTrace(readFileSync(log, 'utf8'));
}
