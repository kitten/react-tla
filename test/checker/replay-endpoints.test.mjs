import {spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {expect, test} from 'vitest';
import {withScratch} from '../../kit/host-replay.mjs';

// Keep real host observations and vary one expression in the replay module.
function alterReplay(file, before, after, entry) {
  const url = new URL('../../tree/' + file + '.mjs', import.meta.url);
  const source = readFileSync(url, 'utf8');
  expect(source.split(before)).toHaveLength(2);
  const altered = source.replace(before, after)
    .replaceAll('import.meta.url', JSON.stringify(url.href))
    .replace(/from '(\.\.?\/[^']+)'/g, (_, path) => "from '" + new URL(path, url).href + "'");
  return withScratch('early-endpoint-', scratch => {
    const script = join(scratch, 'probe.mjs');
    writeFileSync(script, altered + '\n' + entry);
    return spawnSync(process.execPath, [script, 'release', 'development'], {
      encoding: 'utf8', env: {...process.env, NODE_ENV: 'development'},
    });
  });
}

const variant = "{source:'release', mode:'development', hostMode:'mutation'}";
test.each([
  ['missing', 'null', 'Expected a callable updated Effect Event'],
  ['stale', '() => 1', 'Updated Effect Event must call the published body'],
])('a %s updated Effect Event fails even when the retained wrapper works', (_, replacement, message) => {
  const run = alterReplay('l1/effect-event/conformance', 'latest = event;',
    `latest = value === 2 ? ${replacement} : event;`, 'await observeEffectEvent(' + variant + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain(message);
});

test('Effect Event rejects a missing render guard on the updated wrapper', () => {
  const run = alterReplay('l1/effect-event/conformance', 'const event = useEffectEvent(body);',
    'const real = useEffectEvent(body); const event = original ? () => value : real;',
    'await observeEffectEvent(' + variant + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain("useEffectEvent can't be called during rendering");
});

test('Effect Event must reject before calling the body during render', () => {
  const run = alterReplay('l1/effect-event/conformance', 'invoke();', 'body(); invoke();',
    'await observeEffectEvent(' + variant + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Effect Event body ran during render');
});

test.each([
  ['snapshot copy', 'snapshot = snapshot?.slice();', 'Expected the original snapshot'],
  ['current inputs', 'props = this.props; state = this.state;', 'Expected prior props and state'],
])('componentDidUpdate rejects %s even when the projected values match', (_, change, message) => {
  const signature = 'componentDidUpdate(props, state, snapshot) {';
  const run = alterReplay('l1/class-lifecycle/conformance', signature, signature + change,
    'await observeLifecycle(' + variant + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain(message);
});

test('an Effect Event update wrapper cannot freeze its own callback', () => {
  const run = alterReplay('l1/effect-event/conformance', 'latest = event;',
    'latest = value === 2 ? () => {event(); return value;} : event;',
    'await observeEffectEvent(' + variant + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('The retained update wrapper must follow the next publication');
});

test('useState rejects one initializer per Strict Mode body even when totals match', () => {
  const call = "assert.deepEqual(edges.strict, variant.mode === 'development'";
  const run = alterReplay('l0/hook-dispatch/conformance', call,
    "edges.strict = ['body', 'init', 'return', 'body', 'init', 'return'];" + call,
    'await observeUseStateBailout(' + variant + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Unexpected Strict Mode initializer order');
});

test.each([
  ['callback invocation', 'note.callbacks++;', 'Unexpected useState callback invocation'],
  ['unrelated warning', "box.warnings[warnFrom] = 'unrelated';", 'second callback argument'],
])('useState rejects %s with the correct second-argument result', (_, change, message) => {
  const call = 'note.secondState = note.second;';
  const run = alterReplay('l0/hook-dispatch/conformance', call, change + call,
    'await observeUseStateBailout(' + variant + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain(message);
});

test.each([
  ['conformance', 'observeUseStateBailout', "edges.nestedErrors.push('Error: unrelated')", 'Expected one nested Hook failure'],
  ['equality-conformance', 'observeUseReducerBailout', 'edges.nestedStates.push(3)', 'Unexpected publication'],
  ['conformance', 'observeUseStateBailout', "edges.nestedErrors = ['Error: ticket 311']", 'Should have a queue'],
])('%s rejects false evidence for a nested Hook failure (%s, %s)', (file, method, change, message) => {
  const check = 'checkNestedHook(edges, variant.mode);';
  const run = alterReplay('l0/hook-dispatch/' + file, check, change + ';' + check,
    'await ' + method + '(' + variant + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain(message);
});

test('a failing useState probe cleans its instrumented bundle and restores the caller', () => {
  const run = alterReplay('l0/hook-dispatch/conformance', 'const errors = [];', `
    globalThis.probeFile = process.env.RTLA_MUTATED_BUNDLE;
    globalThis.__rtlaEagerBailout = 7;
    console.error = () => {};
    throw Error('probe interrupted');`, `
    const error = console.error;
    process.env.RTLA_MUTATED_BUNDLE = 'previous';
    await assert.rejects(observeUseStateBailout({source:'main', mode:'development', hostMode:'mutation'}),
      /probe interrupted/);
    assert.equal(process.env.RTLA_MUTATED_BUNDLE, 'previous');
    assert.equal(console.error, error);
    assert.equal(Object.hasOwn(globalThis, '__rtlaEagerBailout'), false);
    assert.throws(() => readFileSync(globalThis.probeFile), {code:'ENOENT'});`);
  expect(run.status, run.stderr).toBe(0);
});

test('Effect Event rejects duplicate update insertions', () => {
  const call = 'insertions.push([value, original()]);';
  const run = alterReplay('l1/effect-event/conformance', call, call + ' if (value === 2) ' + call,
    'await observeEffectEvent(' + variant + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Expected one Effect Event insertion per commit');
});

test.each([
  ['render', 'timing[1] = 0'],
  ['commit', 'timing.length = 0'],
  ['post', 'timing[1] = 999'],
])('Profiler rejects incorrect %s timing even with intact callback order', (kind, change) => {
  const call = "assert.equal(id, 'profile');";
  const run = alterReplay('l1/profiler/conformance', call, `${call} if (kind === '${kind}') ${change};`,
    'await observeProfiler(' + variant + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Unexpected ' + kind + ' timing for Profiler revision 1');
});

test.each([
  ['copied local host', 'input === result || result.type !== "local" ? result : {...result}', 'local'],
  ['stale Fragment', 'input.type === null ? input : result', 'Fragment'],
])('reflection rejects a %s handle at revision two', (_, change, kind) => {
  const run = alterReplay('l3/hydration-entry/observe', 'reflectionTrace(reflect, source, mode)',
    `reflectionTrace({...reflect, findCurrentFiberUsingSlowPath(input) {
      const result = reflect.findCurrentFiberUsingSlowPath(input);
      return ${change};
    }}, source, mode)`, '');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Expected the committed ' + kind + ' Fiber');
});

test.each([
  'findCurrentHostFiber',
  'findCurrentHostFiberWithNoPortals',
  'getFragmentParentInstanceOrContainerFiber',
  'getNextSiblingInstanceOrTextInstanceFiber',
])('%s rejects a copied handle even when the host is correct', method => {
  const run = alterReplay('l3/hydration-entry/observe', 'reflectionTrace(reflect, source, mode)',
    `reflectionTrace({...reflect, ${method}(input) {
      const result = reflect.${method}(input);
      return result === null || ('${method}'.startsWith('findCurrent') && !input.alternate)
        ? result : {...result};
    }}, source, mode)`, '');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Expected a Fiber on the committed branch');
});

test('a Fragment listener failure after the final count invalidates the replay', () => {
  const run = alterReplay('l3/fragment-refs/conformance', 'calls++;', 'calls++; throw Error("after delivery");',
    'await observeFragmentListeners(' + variant + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Error: after delivery');
});

test.each([
  ['l1/class-lifecycle', 'observeLifecycle'],
  ['l1/effect-event', 'observeEffectEvent'],
  ['l1/profiler', 'observeProfiler'],
  ['l1/act-queue', 'observeAct'],
  ['l3/fragment-refs', 'observeFragmentListeners'],
  ['l3/view-transition', 'observeViewTransition'],
])('%s requires the last replay action', (area, method) => {
  const run = alterReplay(area + '/conformance', 'NeverAccepted == pos <', 'NeverAccepted == pos + 1 <',
    'await ' + method + '(' + variant + ');');
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain('Incomplete acceptance trace:');
}, 20000);

test.each([
  ['l1/class-lifecycle', 'NeverAccepted == tested = "none"', 'observePure'],
  ['l4/use-id', 'NeverAccepted == prefix = "none"', 'observeUseId'],
  ['l4/use-id', 'NeverAccepted == phase # "update"', 'observeUseId'],
])('%s cannot witness %s at initialization', (area, predicate, method) => {
  const run = alterReplay(area + '/conformance', predicate, 'NeverAccepted == ~(' + predicate.split(' == ')[1] + ')',
    'await ' + method + '(' + variant + ');');
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain('Incomplete acceptance trace: unexpected replay phases');
}, 20000);

test.each([
  ['lifetime-replay', 'NeverAccepted == cursor <', 'NeverAccepted == cursor + 1 <',
    "await checkLifetimes({example:[{groups:[group('root', row('a'))],tokens:[1],duplicate:false,warned:false,dev:true}]});"],
  ['observe-history', 'NeverAccepted == ~(Len(Word) = End', 'NeverAccepted == step < End - 1 /\\ ~(Len(Word) = End', ''],
])('%s rejects a premature lifetime endpoint', (file, before, after, entry) => {
  const run = alterReplay('l2/reconciler/' + file, before, after, entry);
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain('Incomplete acceptance trace:');
}, 20000);

test.each([
  ['listener', 'cursor < 4', 'cursor < 3'],
  ['priority', 'cursor < 2', 'cursor < 1'],
  ['hydration-events', '~(cursor =', 'cursor # 1 /\\\\ ~(cursor ='],
  ['plugin', '~done', 'done'],
  ['dispatch', '~(Done', 'index # 1 /\\\\ ~(Done'],
])('DOM %s cannot stop at an earlier state', (area, before, after) => {
  const run = alterReplay('l3/dom/events/' + area + '-conformance', 'NeverAccepted == ' + before,
    'NeverAccepted == ' + after, '');
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain('Incomplete acceptance trace:');
}, 20000);

test.each([
  ['<<"left", 1>>', '<<"right", 0>>', 'ids'],
  ['<<"right", 0>>', '<<"left", 1>>', 'ids'],
  ['<<"left", 1>>', '<<"left", 2>>', 'ids'],
  ['client = ${tla(client)}', "client = ${tla(client.prefix === 'other' ? input(siblings) : client)}", 'client'],
])('useId rejects a different input with the same equality flags: %s', (before, after, field) => {
  const run = alterReplay('l4/use-id/conformance', before, after, 'await observeUseId(' + variant + ');');
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain('Wrong useId replay field: ' + field);
}, 20000);

test.each([
  ['dispatch', 'stop = "${stop}"', 'stop = "${topology === "sibling" && stop === "native" ? "synthetic" : stop}"', 'dispatch input'],
  ['dispatch', 'topology = "${topology}"', 'topology = "${topology === "scroll" && stop === "native" ? "plain" : topology}"', 'dispatch input'],
  ['plugin', 'Deliver(${tla(input)})',
    'Deliver(${tla(input.button === 2 ? {...input, kind: "unknown", button: 0} : input)})', 'plugin input'],
  ['plugin', 'Deliver(${tla(input)})',
    'Deliver(${tla(input.kind === "input" && !input.changed ? {...input, phase: "capture"} : input)})', 'plugin input'],
  ['priority', 'Admit(${tla(kind)},', 'Admit(${tla(kind === "click" ? "keydown" : kind)},', 'priority admission'],
  ['priority', "? 'Checkpoint' :", "? 'ControlledExit' :", 'priority flush'],
])('DOM %s binds the observed case to %s', (area, before, after, message) => {
  const run = alterReplay('l3/dom/events/' + area + '-conformance', before, after, '');
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain('Wrong ' + message);
}, 20000);

test.each([
  ['listener', 'Mount("root", "doc")', 'Mount("root", "other-doc")', 'listener document'],
  ['listener', 'Mount("portal", "doc")', 'Mount("portal", "other-doc")', 'listener document'],
  ['hydration-events', 'Receive(${tla(kind)},', 'Receive(${tla(kind === "mousemove" ? "mouseout" : kind)},', 'hydration input'],
  ['hydration-events', 'Receive(${tla(kind)},',
    'Receive(${tla(kind === "click" && !syncSucceeds && id === 1 ? "mousemove" : kind)},', 'hydration input'],
  ['hydration-events', "operations.push('Hydrate', 'Notify')",
    "operations.push('Hydrate', kinds[0] === 'click' ? 'UNCHANGED vars' : 'Notify')", 'hydration closed'],
])('DOM %s checks inputs absent from the final observations: %s', (area, before, after, message) => {
  const run = alterReplay('l3/dom/events/' + area + '-conformance', before, after, '');
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain('Wrong ' + message);
}, 20000);

test.each([
  ['dispatch', 'await accepts(trace)', 'await accepts(observe(topology, stop === "native" ? "none" : stop))', 'Unexpected dispatch case'],
  ['plugin', 'await accepts(trace)', 'await accepts(trace.input.button === 2 ? traces[0] : trace)', 'Wrong plugin cases'],
  ['dispatch', 'await accepts(trace)', 'true', 'Missing dispatch case'],
  ['plugin', 'for (const trace of traces)', 'for (const trace of traces.slice(1))', 'Wrong plugin cases'],
  ['priority', 'for (const observation of observations)', 'for (const observation of observations.slice(1))', 'Wrong priority cases'],
  ['hydration-events', 'for (const trace of traces)', 'for (const trace of traces.slice(1))', 'Wrong hydration cases'],
  ['dispatch', "'sibling', 'scroll'", "'sibling', 'plain'", 'Unexpected dispatch case'],
  ['dispatch', "'none', 'native', 'synthetic'", "'none', 'native', 'native'", 'Unexpected dispatch case'],
  ['plugin', "fire('click', 'bubble', {button: 2})", "fire('unknown', 'bubble')", 'Wrong plugin native event'],
  ['plugin', "observe(new window.Event('scroll'), [fire('scroll', 'bubble')]);", '', 'Wrong plugin cases'],
  ['priority', "'mousemove', 'load', 'input'", "'mousemove', 'click', 'input'", 'Wrong priority cases'],
  ['hydration-events', "await observe(['click', 'mousemove'])", "await observe(['mouseover', 'mouseout'])", 'Wrong hydration cases'],
  ['hydration-events', "await observe(['click'], true)", "await observe(['click', 'mousemove'])", 'Wrong hydration cases'],
])('DOM %s cannot substitute another fixture for %s', (area, before, after, message) => {
  const run = alterReplay('l3/dom/events/' + area + '-conformance', before, after, '');
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain(message);
}, 20000);

test('mutation replay distinguishes replacing the child from deleting the owner', () => {
  const run = alterReplay('l1/effects-refs/conformance', 'function project(input, log, hostMode)',
    'export function project(input, log, hostMode)', `
    for (const hostMode of ['mutation', 'persistence']) {
      const fixture = fixtures.find(f => f.id === 'replace-callback');
      const rows = await gradeEffectsRefs({source:'release', mode:'development', hostMode});
      const row = rows.find(r => r.id.includes('/replace-callback/'));
      assert.equal(row.status, 'PASS', row.finding);
      for (const i of [1, 2]) {
        const {log} = row.observed[i];
        const check = events => project(fixture.steps[i], events, hostMode);
        const wrongOrder = [...log];
        [wrongOrder[1], wrongOrder[2]] = [wrongOrder[2], wrongOrder[1]];
        assert.throws(() => check(wrongOrder), /Wrong ref detach order/);
        for (const op of ['layout-clean', 'detach']) {
          for (const field of ['live', 'held']) {
            const changed = log.map(e => e.op === op ? {...e, [field]: 'stale'} : e);
            assert.throws(() => check(changed), /Wrong .* snapshot/);
          }
        }
      }
    }`);
  expect(run.status, run.stderr).toBe(0);
});
