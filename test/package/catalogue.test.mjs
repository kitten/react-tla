import { fileURLToPath } from 'node:url';
import { expect, test, vi } from 'vitest';
import { jointWitness } from '../../src/models/replay/joint.mjs';
import { verifyModelCensus } from '../../scripts/check/package/census.mjs';
import { findModels, gradeModel, modelCatalogue, modelFixture, resolveModel, runModel } from '../../src/models/catalogue.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));

test('matches tracked assets, aliases, dependencies and executable callers', () => {
  expect(verifyModelCensus(root)).toBeGreaterThanOrEqual(1490);
  const contents = new Set(modelCatalogue().map(row => 'package/' + row.path));
  contents.delete('package/conformance/runner-evaluation-everystate/InstanceInner.tla');
  expect(() => verifyModelCensus(root, contents)).toThrow();
  expect(resolveModel('model:LaneObservation.tla')).toBe(resolveModel('@0no-co/react-tla/tree/l0/lanes/LaneObservation.tla'));
  expect(resolveModel('tree/l4/flight-wire/FlightClientContract.tla')).toBe(resolveModel('FlightClientContract'));
  expect(findModels('FlightWireContract.tla')[0].admitted).toBe(false);
  expect(findModels('FlightWireContract.cfg')[0].properties).toContain('RoundTrip');
  for (const name of ['FlightCollectionRowBoundary.tla', 'actual.cfg']) {
    const current = 'conformance/flight/flight-collection-row-boundary/' + name;
    for (const prefix of ['docs/support/', 'conformance/']) {
      const old = prefix + 'flight-collection-row-boundary/' + name;
      expect(resolveModel('model:' + old)).toBe(resolveModel(current));
      expect(findModels(old)[0].aliases).not.toContain(old);
    }
  }
  for (const name of ['LinkedRuntimeTrace', 'QueueRuntimeTrace', 'RootRuntimeTrace']) {
    const legacy = 'scripts/joint-runtime/' + name + '.tla';
    const current = 'src/models/replay/joint-runtime/' + name + '.tla';
    expect(resolveModel('model:' + legacy)).toBe(resolveModel(current));
    expect(findModels(legacy)[0].aliases).not.toContain(legacy);
  }
  expect(findModels('FlightWireContract')).toHaveLength(2);
}, 20000);

test('keeps historical proof sources separate from their adjacent checks', async () => {
  const proofs = modelCatalogue().filter(row => row.proof);
  expect(proofs).toHaveLength(28);
  expect(findModels('RefsInduction')[0]).toMatchObject({
    llps: ['0017'], admitted: false, expected: 'inspect',
    proof: { adjacent: 'tree/l0/refs/RefsContract.tla', obligations: expect.arrayContaining(['StartOK', 'Preserve', 'AlwaysPaired']) },
  });
  expect(proofs.filter(row => row.proof.libraries.includes('TLAPS'))).toHaveLength(26);
  expect(proofs.filter(row => row.proof.libraries.includes('FiniteSetTheorems'))).toHaveLength(14);
  expect(findModels('FlightSurplusRecordJoinProof')[0].proof.obligations).toContain('RecordCore');
  await expect(runModel('FlightIteratorFlushCore')).rejects.toThrow('Proof source only');
});

test.each([
  ['DevToolsHookCaller.cfg', 'passed'], ['FlightRowCompletion.zero.cfg', 'passed'],
  ['FlightScalarIndependence.collapse.cfg', 'expected-violation'], ['FlightR088.swap.cfg', 'expected-violation'],
  ['FlightEntryTransportLive.handoff.cfg', 'expected-violation'], ['Spec.cfg', 'expected-violation'],
  ['link1.cfg', 'passed'], ['unready.cfg', 'expected-violation'], ['Fits.cfg', 'expected-violation'],
  ['TraceLanes.trace.cfg', 'witness'], ['TraceUpdateQueue', 'witness'], ['TraceDOMHost', 'witness'],
  ['TraceFlightWire', 'passed'], ['TraceFlightClient', 'passed'], ['TraceFlightServer', 'passed'],
  ['TraceOrdinarySource', 'passed'], ['DevToolsHookTrace', 'passed'], ['CacheRouterTrace', 'passed'],
  ['GeneratedRefsInput', 'passed'], ['HostRender', 'witness'], ['FlightErrorDataBound', 'passed'],
  ['QueueRuntimeTrace', 'witness'], ['RootRuntimeTrace', 'witness'], ['LinkedRuntimeTrace', 'witness'],
])('%s grades its fixed input', async (name, verdict) => {
  expect(await runModel(name)).toMatchObject({ matched: true, verdict });
}, 15000);

test('the engine diagnostic identifies the actual engine response', async () => {
  const result = await runModel('InstanceInner.tla');
  expect(result.profile).toContain('InstancePrime.cfg');
  expect(result.verdict).not.toBe('passed');
  if (result.matched) expect(result.output).toContain('identifier microtasks');
});

test.each(['default', 'wasm'])('InstancePrime requires exactly its initial frame on %s', async engine => {
  if (engine === 'wasm') vi.stubEnv('TLA_CHECKER', '"' + root + 'src/models/engine/wasm-cli.mjs"');
  try {
    const { status, output, expected, matched } = await runModel('InstancePrime.cfg');
    expect(matched, output).toBe(true);
    const zero = '/\\ microtasks = 0';
    const mint = '/\\ mint = 0';
    const reordered = output.replace(zero, 'TEMP').replace(mint, zero).replace('TEMP', mint);
    expect(gradeModel({ status, output: reordered }, expected).matched).toBe(true);
    for (const altered of [
      output.replace(mint, ''),
      output.replace(mint, '/\\ mint = 1'),
      output.replace(mint, '/\\ spare = 0'),
      output.replace(zero, zero + '\n/\\ microtasks = 1'),
      output.replace(zero, zero + '\n' + zero),
      output.replace(zero, 'Back to state 1\n' + zero),
      output.replace('State 1:', mint + '\nState 1:'),
      output.replace('Finished in ', 'Stuttering\nFinished in '),
      output.replace('Finished in ', 'The depth of the complete state graph search is 2.\nFinished in '),
    ]) {
      expect(altered).not.toBe(output);
      expect(gradeModel({ status, output: altered }, expected).matched, altered).toBe(false);
    }
  } finally {
    if (engine === 'wasm') vi.unstubAllEnvs();
  }
});

test('keeps both collection transformations independent of actual.cfg', async () => {
  for (const [collection, verdict] of [['actual', 'passed'], ['identity', 'expected-violation'], ['registered', 'passed']]) {
    const result = await runModel('actual.cfg', { collection });
    expect(result.verdict).toBe(verdict);
    expect(result.properties.includes('Identity')).toBe(collection !== 'actual');
  }
});

test('rejects empty, malformed and altered observations without changing the fixed input', async () => {
  const key = 'TraceOrdinarySource';
  for (const observations of [[], {}, [{}], modelFixture('QueueRuntimeTrace').observations]) {
    await expect(runModel(key, { observations })).rejects.toThrow();
  }
  const { observations } = modelFixture(key);
  observations[0].aliases[2] = false;
  expect(await runModel(key, { observations })).toMatchObject({
    matched: false, verdict: 'unexpected', violation: 'OrdinaryService', origin: 'supplied',
  });
  expect(modelFixture(key).observations[0].aliases[2]).toBe(true);
});

test('catalogue input policy matches observation replay', async () => {
  for (const key of ['TraceAttachment', 'QueueRuntimeTrace']) {
    const { observations } = modelFixture(key);
    for (const row of findModels(key)) {
      expect(row.exclusions.join(' ')).toContain('Same-shape observations accepted');
      expect(row.exclusions.join(' ')).not.toContain('Fixed input only');
    }
    await expect(runModel(key, { observations })).resolves.toMatchObject({ origin: 'supplied', matched: true });
    await expect(runModel(key, { observations: observations.slice(1) })).rejects.toThrow(/shape/);
    const sparse = observations.slice();
    delete sparse[0];
    await expect(runModel(key, { observations: sparse })).rejects.toThrow(/shape/);
  }
  const fixed = 'TraceFlightWire';
  expect(findModels(fixed)[0].exclusions.join(' ')).toContain('Fixed input only');
  await expect(runModel(fixed, { observations: modelFixture(fixed).observations })).rejects.toThrow(/fixed/);
});

test('requires actual evidence and the specified failing property', () => {
  const qualified = { status: 13, output: 'Error: Action property S!Inner!Drains is violated.\nState 1: <Init>' };
  const contradictory = 'Error: check interrupted\nModel checking completed. No error has been found.\n' +
    '1 states generated, 1 distinct states found, 0 states left on queue.';
  expect(gradeModel({ status: 0, output: contradictory }, 'pass').matched).toBe(false);
  expect(gradeModel(qualified, 'Drains')).toMatchObject({ matched: false, violation: 'S!Inner!Drains' });
  const output = 'No error has been found.\n0 states generated, 0 distinct states found, 0 states left on queue.';
  expect(gradeModel({ status: 0, output }, 'pass').matched).toBe(false);
  expect(gradeModel({ status: 12, output: 'Error: Invariant Fits is violated.\nState 1: <Init>' }, 'Roles').matched).toBe(false);
  expect(gradeModel({ status: 12, output: 'Error: Invariant Fits is violated.' }, 'Fits').matched).toBe(false);
});

test.each(['TraceHookSteps', 'TraceDateKeys', 'TraceSyncDrains', 'TraceHostTargets', 'RootRuntimeTrace'])(
  '%s cannot mistake a backspace for the observed letter b', async key => {
    const json = JSON.stringify(modelFixture(key).observations);
    expect(json).toContain('"b"');
    const observations = JSON.parse(json.replace('"b"', '"\\b"'));
    await expect(runModel(key, { observations })).rejects.toThrow('Unsupported character');
  });

test('catalogue violations must match the first diagnostic, kind and checker exit', () => {
  const output = 'Error: Invariant Fits is violated.\nState 1: <Init>';
  expect(gradeModel({ status: 12, output }, 'Fits').matched).toBe(true);
  for (const run of [
    { status: 12, output: 'Error: unrelated\n' + output },
    { status: 12, output: output + '\nError: unrelated' },
    { status: 12, output: output.replace('State 1: <Init>', 'text: 4 distinct states found, 0 states left on queue') },
    { status: 12, output: output.replace('Invariant', 'Temporal property') },
    { status: 12, output, signal: 'SIGTERM' },
    { status: 12, output, error: new Error('partial output') },
    { status: 13, output },
  ]) expect(gradeModel(run, 'Fits').matched).toBe(false);
  expect(gradeModel({ status: 75, output: 'Error: unrelated\nx = "identifier microtasks is either undefined or not an operator"' },
    'diagnostic').matched).toBe(false);
});

test('catalogue replay checks the entire recorded search for every passing trace shape', async () => {
  const entries = modelCatalogue().filter(row => row.expected === 'pass' && row.fixture && row.fixture.kind !== 'bounded');
  for (const row of entries) {
    const { generated, distinct } = row.fixture.search;
    expect(generated).toBeGreaterThanOrEqual(distinct);
    expect(distinct).toBeGreaterThan(0);
  }
  const result = await runModel('TraceFlightServer');
  const { search } = modelFixture('TraceFlightServer');
  // Four indexed words, including two equal words, plus 23 events.
  expect(search).toEqual({ generated: 27, distinct: 27 });
  expect(gradeModel(result, 'pass', search).matched).toBe(true);
  for (const shortened of [{ generated: 26, distinct: 26 }, { generated: 28, distinct: 27 }])
    expect(gradeModel(result, 'pass', shortened).matched).toBe(false);
});

test.each(['TraceLanes.trace.cfg', 'Spec.cfg', 'Fits.cfg', 'FlightR088.swap.cfg', 'QueueRuntimeTrace', 'InstancePrime.cfg'])(
  '%s requires a complete diagnostic when grading a checker log', async key => {
    const { status, output, expected, matched } = await runModel(key);
    expect(matched, output).toBe(true);
    expect(gradeModel({ status, output }, expected).matched).toBe(true);
    const edits = [
      output.slice(0, output.indexOf('Finished in ')),
      output + '\nError: checker failed\n',
      output.replace('Finished in ', 'Error: checker failed\nFinished in '),
      output.replace('Finished in ', '1 states generated, 1 distinct states found, 0 states left on queue.\nFinished in '),
      output.replace('State 1:', 'State 19:'),
      output.replace('Error:', 'Progress(1): 999999 states generated, 999999 distinct states found, 0 states left on queue.\nError:'),
      output + '\nProgress(1): 42 states generated, 33 distinct states found, 9 states left on queue.\n',
    ];
    if (key === 'Spec.cfg' && /^TLC2 Version .*everystate /m.test(output)) {
      edits.push(output.replace(/^Progress\(\d+\)/m, 'Progress(1)'));
    }
    for (const altered of edits) {
      expect(altered).not.toBe(output);
      expect(gradeModel({ status, output: altered }, expected).matched).toBe(false);
    }
  });

test('an invoked checker cannot return only the abbreviated diagnostic', async () => {
  const script = "console.log('Error: Invariant Fits is violated.');console.log('State 1: <Init>');process.exitCode=12";
  vi.stubEnv('TLA_CHECKER', `"${process.execPath}" -e "${script}" --`);
  try {
    expect(await runModel('Fits.cfg')).toMatchObject({ status: 12, violation: 'Fits', matched: false });
  } finally {
    vi.unstubAllEnvs();
  }
});

test.each([
  ['TraceLanes', 'cursor', 1],
  ['TraceUpdates', 'position', 14],
  ['TraceUpdateQueue', 'cursor', 8],
  ['HostSchedule', 'cursor', 2],
])('%s rejects a complete diagnostic that never consumes the last observation', async (key, cursor, goal) => {
  const witness = await runModel(key);
  expect(witness.matched).toBe(true);
  const altered = witness.output.replace(new RegExp('^(/\\\\ )?' + cursor + ' = ' + goal + '$', 'gm'),
    '$1' + cursor + ' = ' + (goal - 1));
  expect(altered).not.toBe(witness.output);
  expect(gradeModel({ status: 12, output: altered }, 'NeverAccepted').matched).toBe(true);
  const script = 'process.stdout.write(process.env.CATALOGUE_WITNESS);process.exitCode=12';
  vi.stubEnv('CATALOGUE_WITNESS', altered);
  vi.stubEnv('TLA_CHECKER', `"${process.execPath}" -e "${script}" --`);
  try {
    expect(await runModel(key)).toMatchObject({ status: 12, matched: false, verdict: 'unexpected' });
  } finally {
    vi.unstubAllEnvs();
  }
});

test.each(['RootRuntimeTrace', 'QueueRuntimeTrace'])('%s consumes cleanup pairs atomically', async key => {
  const { observations } = modelFixture(key);
  const { status, output } = await runModel(key);
  const clean = observations.findIndex(([op]) => op === 'layout-clean');
  expect(clean).toBeGreaterThan(0);
  expect(jointWitness({ status, output }, key, observations, true)).toBe(true);
  const split = output.replace('observed = ' + (clean + 2), 'observed = ' + (clean + 1));
  expect(split).not.toBe(output);
  expect(jointWitness({ status, output: split }, key, observations, true)).toBe(false);
  expect(jointWitness({ status, output }, key, observations.slice(0, -1), true)).toBe(false);
});

test('linked replay checks both terminal projections without assuming an observation cursor', async () => {
  const key = 'LinkedRuntimeTrace';
  const { observations: [turns, words] } = modelFixture(key);
  const run = await runModel(key);
  expect(jointWitness(run, key, [turns, words], true)).toBe(true);
  expect(jointWitness(run, key, [turns.slice(1), words], true)).toBe(false);
  expect(jointWitness(run, key, [turns, words.slice(1)], true)).toBe(false);
});
