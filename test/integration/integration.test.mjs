import '../../scripts/integration/benchmarks/engines.mjs';
import { expect, test, vi } from 'vitest';
import {
  buildIntegration,
  checkIntegration,
  integrationExamples,
  integrationProfiles,
} from '@0no-co/react-tla/integration';
import { modelCatalogue } from '@0no-co/react-tla/models';
import * as specs from '../../src/checker/specs.mjs';
import { resolveModel } from '../../src/models/assets.mjs';

test('every catalogue configuration is accounted for, including unsupported ones', () => {
  const all = integrationProfiles();
  expect(all.map(row => row.profile)).toEqual(
    modelCatalogue()
      .filter(row => row.path.endsWith('.cfg'))
      .map(row => row.path),
  );
  const candidates = all.filter(row => !row.unsupported);
  expect(new Set(candidates.map(row => row.profile.split('/')[1]))).toEqual(
    new Set(['addons', 'l0', 'l1', 'l2', 'l3', 'l4', 'l5']),
  );
  expect(candidates.length).toBeGreaterThan(600);
  const hits = integrationProfiles(['RootScheduleContract', 'LaneSelection', 'SchedulerContract']);
  expect(hits[0].touches).toHaveLength(3);
  expect(hits[0].module).toMatch(/RootScheduleWorkLoopComposition.tla$/);
  expect(hits.at(-1).touches).toHaveLength(1);
  expect(() => integrationProfiles(['UseRef'])).toThrow(/Unknown model UseRef.*react-tla models.*modelCatalogue\(\).*@0no-co\/react-tla\/models/);
});

test('ref cell samples and commit attachments have separate configured callers', () => {
  const hits = integrationProfiles(['CacheObservationEnvironment', 'RefsContract']);
  const supported = hits.filter(row => !row.unsupported);
  expect(supported.find(row => row.profile.endsWith('/CacheObservations.alt.cfg'))).toMatchObject({
    touches: ['public/environments/CacheObservationEnvironment.tla'],
    variables: ['scenario', 'sample'],
    properties: expect.arrayContaining(['CommittedCell']),
  });
  expect(supported.find(row => row.profile.endsWith('/RefsContract.cfg'))?.touches)
    .toEqual(['tree/l0/refs/RefsContract.tla']);
});

test('product retains every selected property, dependency, configuration and projection', () => {
  const { gestureFlight } = integrationExamples();
  const { modules, profiles, config, bridges, pairs } = buildIntegration(gestureFlight);
  expect(bridges.map(x => x.profile.split('/').at(-1))).toEqual([
    'RootScheduleWorkLoopComposition.alt.cfg',
    'RootScheduleWorkLoopComposition.cfg',
  ]);
  expect(pairs.find(p => p.id === 'DD+DP').method).toBe('unresolved');
  expect(pairs.find(p => p.id === 'SV').properties.length).toBeGreaterThan(0);
  const configured = specs.readConfig(config).properties;
  for (const [id, p] of Object.entries(profiles)) {
    for (const [prop, kind] of specs.readConfig(specs.read(resolveModel(p.profile))).properties)
      expect(configured.get(id + '_' + prop)).toBe(kind);
    expect(configured.get(id + '_' + p.specification)).toBe('PROPERTY');
    for (const path of [p.module, ...p.dependencies]) {
      expect(modules[path.split('/').at(-1).slice(0, -4)]).toBe(specs.read(resolveModel(path)));
    }
  }
  expect(configured.get('R_LocalEnabled')).toBe('INVARIANT');
  expect(config).toContain('CONSTANT R_ExperimentalCutoff = TRUE');
  expect(config).not.toContain('SYMMETRY');
  expect(modules.Integration).toContain('R!CheckNext');
  expect(modules.Integration).toContain('F!RefinesFlightAndSuspenseContracts');
});

test.each([
  ['gestureFlight', 480],
  ['preemption', 151],
  ['streamTasks', 136],
])('%s reaches every joint witness in the same exploration', async (name, distinct) => {
  const run = await checkIntegration(integrationExamples()[name]);
  expect(run).toMatchObject({
    pass: true,
    missing: [],
    result: { status: 'ok', queue: 0, distinct },
  });
});

test.each([
  ['gestureFlight', 'Priority', s => (s.Click.advance.R = 'R!Update(R_order[1],"ordinary",FALSE)')],
  ['gestureFlight', 'Demand', s => (s.Arrive.advance.F = 'F!ReadRoot')],
  [
    'gestureFlight',
    'GestureOwner',
    s => (s.Gesture.advance.R = 'R!Update(R_order[2],"gesture",FALSE)'),
  ],
  [
    'preemption',
    'Enabled_Click',
    s => (s.Click.enabledWhen = s.Click.when = 'W_yielded /\\ P_observations = <<>>'),
  ],
  ['streamTasks', 'Bound', s => delete s.Flush.where],
  ['streamTasks', 'Owned', s => (s.Flush.advance.S = 'S!Continue')],
])('locally legal steps in %s violate %s after a binding fault', async (key, name, change) => {
  const request = integrationExamples()[key];
  change(request.steps);
  const { pass, result, variables } = await checkIntegration(request);
  expect(pass).toBe(false);
  expect(result).toMatchObject({ status: 'invariant', name });
  expect(result.trace.length).toBeGreaterThan(1);
  expect(result.trace.at(-1).state).toHaveLength(variables.length);
});

test('adding a third region with the same input budget can block the host', async () => {
  const { streamTasks } = integrationExamples();
  streamTasks.models.F = 'FizzStreamContract.alt.cfg';
  const { pass, result } = await checkIntegration(streamTasks);
  expect(pass).toBe(false);
  expect(result.status).toBe('deadlock');
}, 30000);

test('empty domains, impossible steps and unobserved outcomes cannot pass', async () => {
  const { preemption, gestureFlight } = integrationExamples();
  expect(await checkIntegration({ ...preemption, initial: 'FALSE' })).toMatchObject({
    pass: false,
    result: { distinct: 0 },
  });
  gestureFlight.steps.Arrive.advance.F = 'F!DeliverRootModel("ok1")';
  expect(await checkIntegration(gestureFlight)).toMatchObject({
    pass: false,
    missing: ['cover:Error', 'branch:Arrive:Error'],
    result: { status: 'ok' },
  });
  preemption.steps.Blocked = { advance: { P: 'FALSE' } };
  expect(await checkIntegration(preemption)).toMatchObject({
    pass: false,
    missing: ['step:Blocked'],
    result: { status: 'ok' },
  });
});

test('independent copies retain separate constants and must earn their original service', async () => {
  const request = {
    models: { A: 'HiddenBatchComposition', B: 'HiddenBatchComposition.alt.cfg' },
    steps: { Pair: { advance: { A: true, B: true }, fair: 'WF' } },
    terminal: 'A_h.pc = "done"',
    invariants: { Aligned: 'A_h.pc = B_h.pc /\\ A_Depth = 2 /\\ B_Depth = 3' },
  };
  expect(await checkIntegration(request)).toMatchObject({ pass: true, result: { distinct: 240 } });
  delete request.steps.Pair.fair;
  expect(await checkIntegration(request)).toMatchObject({
    pass: false,
    result: { status: 'liveness', name: 'A_Serviced' },
  });
});

test('INIT/NEXT, caller-only steps and an independent temporal assertion', async () => {
  const request = {
    models: { A: 'LaneSelection', B: 'LaneSelection.alt.cfg' },
    state: { phase: '0' },
    steps: {
      Open: { when: 'phase=0', set: { phase: '1' }, fair: 'WF' },
      Admit: {
        when: 'phase=1',
        advance: { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' },
        set: { phase: '2' },
        fair: 'WF',
      },
    },
    terminal: 'phase=2',
    properties: { Together: '<>(A_pending = {A_Sync} /\\ B_pending = {B_Sync})' },
  };
  expect(await checkIntegration(request)).toMatchObject({ pass: true, result: { distinct: 3 } });
  delete request.steps.Open.fair;
  expect(await checkIntegration(request)).toMatchObject({
    pass: false,
    result: { status: 'liveness', name: 'Together' },
  });
});

test('unknown or unsupported inputs fail before exploration', () => {
  const { preemption } = integrationExamples();
  for (const [key, reason] of [
    ['RootComposition', /substitutions/],
    ['CommitPhase', /constraints/],
    ['TraceFlightClient.trace.cfg', /separate trace/],
    ['DOMDispatchContract', /no primary/],
  ])
    expect(() =>
      buildIntegration({ ...preemption, models: { ...preemption.models, W: key } }),
    ).toThrow(reason);
  expect(() =>
    buildIntegration({ ...preemption, models: { ...preemption.models, C: 'DOMDispatch' } }),
  ).toThrow(/No step advances C/);
  expect(() =>
    buildIntegration({ ...preemption, steps: { Extra: { advance: { X: true } } } }),
  ).toThrow(/unknown model X/);
  expect(() =>
    buildIntegration({ ...preemption, steps: { Extra: { set: { W_phase: '0' } } } }),
  ).toThrow(/identifier/);
  expect(() => buildIntegration({ ...preemption, property: { Lost: 'FALSE' } })).toThrow(
    /Unknown integration field/,
  );
  expect(() => buildIntegration({ ...preemption, invariants: {} })).toThrow(/joint invariant/);
});

test('a false configured assumption fails even when the checker skips it through INSTANCE', () => {
  const readFile = specs.read;
  const source = vi.spyOn(specs, 'read').mockImplementation(path => {
    const text = readFile(path);
    return path.endsWith('/SchedulerContract.tla')
      ? text.replace('ASSUME /\\ MaxDelay', 'ASSUME /\\ FALSE /\\ MaxDelay')
      : text;
  });
  try {
    expect(() => buildIntegration(integrationExamples().streamTasks)).toThrow(
      /Assumption .*SchedulerContract is false/,
    );
  } finally {
    source.mockRestore();
  }
});

test('a single portal execution admits the gesture, falls back and retries after demand', async () => {
  const { gestureFlight } = integrationExamples();
  gestureFlight.invariants.NoPortalRetry = '~(' + gestureFlight.covers.PortalRetry + ')';
  const { result } = await checkIntegration(gestureFlight);
  expect(result).toMatchObject({ status: 'invariant', name: 'NoPortalRetry' });
  expect(result.trace.map(t => t.action?.name).filter(a => a && a !== 'Step_Dispatch')).toEqual([
    'Step_Click',
    'Step_Gesture',
    'Step_Checkpoint',
    'Step_Paint',
    'Step_Arrive',
    'Step_Paint',
  ]);
});

test('the imported action property detects a bad checkpoint even with correct joint assertions', async () => {
  const readFile = specs.read;
  const source = vi.spyOn(specs, 'read').mockImplementation(path => {
    const text = readFile(path);
    return path.endsWith('/DOMEventPriority.tla')
      ? text.replace('entry.class = Sync)', 'entry.class # Sync)')
      : text;
  });
  try {
    const { pass, result } = await checkIntegration(integrationExamples().preemption);
    expect(pass).toBe(false);
    expect(result).toMatchObject({ status: 'action-property', name: 'P!FlushBoundary' });
  } finally {
    source.mockRestore();
  }
});
