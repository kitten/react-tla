import { queueSeam } from '../../scripts/integration/benchmarks/engines.mjs';
import { createHash } from 'node:crypto';
import { check } from 'everystate';
import { expect, test } from 'vitest';
import { buildIntegration, checkIntegration } from '@0no-co/react-tla/integration';
import { checkCombined, checkProduct } from '../../src/integration/integration-obligations.mjs';
import { evidence } from '../../src/integration/integration-evidence.mjs';

function delivery() {
  return {
    models: { A: 'LaneSelection', B: 'LaneSelection.alt.cfg' },
    state: { done: 'FALSE' },
    steps: {
      Offer: {
        when: '~done',
        fair: 'WF',
        advance: { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' },
        set: { done: 'TRUE' },
        branches: { Sync: "A_Sync \\in A_pending'" },
        bindings: { Same: "A_pending' = B_pending'" },
      },
    },
    terminal: 'done',
    covers: { Waiting: '~done' },
    sameHistory: { Delivered: ['cover:Waiting', 'branch:Offer:Sync'] },
    handoffs: { Save: { pending: '~done', response: 'done', service: ['Offer'] } },
    budgetStops: { Lost: 'done /\\ B_pending = {}' },
  };
}

const hash = text => createHash('sha256').update(text).digest('hex');
function measured(product, first = check) {
  queueSeam(product);
  const configs = [];
  const report = checkCombined(product, input => {
    configs.push(input.config);
    return configs.length === 1 ? first(input) : check(input);
  });
  return { report, configs };
}

function directConfigs(product) {
  return [product.config, ...product.runs.map(r => r.config)];
}

test('an unsupported binder shares one combined search and records the exact executed input', async () => {
  const request = delivery();
  request.invariants = { Domain: '\\A c \\in A!Classes : c \\in A!Classes' };
  const product = buildIntegration(request);
  const { report, configs } = measured(product);
  expect(report).toEqual(await checkIntegration(request));
  expect(configs).toEqual([
    product.config + 'INVARIANT Blocked_Save\nPROPERTY Response_Save\nINVARIANT Budget_Lost\n',
  ]);
  const [config] = configs;
  expect(config).not.toMatch(/VIEW/);
  expect(product.modules.Integration).not.toContain('CompactProduct');
  expect(report).toMatchObject({ pass: true, evidence: { execution: 'combined', config } });
  expect(report.coverage.reached).toContain('history:Delivered');
  const { inputs, runs, sha256 } = report.evidence;
  expect(inputs.configHash).toBe(hash(config));
  expect(inputs.sha256).toBe(hash(JSON.stringify([product.root, inputs.sources, config])));
  expect(inputs.sources).toEqual(product.evidence.inputs.sources);
  expect(sha256).not.toBe(product.evidence.sha256);
  expect(report.obligations).toHaveLength(3);
  for (const o of report.obligations) {
    expect(o.status).toBe('satisfied');
    expect(o.config).toBe(config);
    expect(runs[o.name]).toBe(hash(config));
    expect(o.result).toEqual(report.result);
  }
});

test('a completed combined search cannot discharge a binding assumed by its own filter', async () => {
  const request = delivery();
  request.steps.Offer.where = "A_pending' = B_pending'";
  const report = await checkIntegration(request);
  expect(report).toMatchObject({
    pass: false,
    evidence: { execution: 'combined' },
    result: { status: 'ok' },
    missing: [],
    claims: [{ name: 'Binding_Offer_Same', assumedBy: ['Offer.where'] }],
  });
});

test.each(['strategy', 'reduction', 'view', 'engine'])(
  'the public request rejects a %s selector',
  async key => {
    await expect(checkIntegration({ ...delivery(), [key]: true })).rejects.toThrow(
      /Unknown integration field/,
    );
  },
);

test.each([
  'Len(JointMarks) > 0',
  'done \\/ ENABLED Step_Offer',
  'done \\/ ENABLED Moving_Offer',
  'RandomElement({1}) = 1',
  'TLCGet("level") >= 0',
  'IF TRUE THEN TRUE ELSE TLCSet(1, 0)',
])('sensitive expression goes straight to separate checks (%s)', formula => {
  const request = delivery();
  request.invariants = { Probe: formula };
  const product = buildIntegration(request);
  const { configs, report } = measured(product);
  expect(configs).toEqual(directConfigs(product));
  expect(report).toMatchObject({ pass: true, evidence: { execution: 'direct' } });
  expect(report).toEqual(checkProduct(product, check));
});

test('an obligation with a different binding cannot join the main configuration', () => {
  const product = buildIntegration(delivery());
  const run = product.runs[0];
  run.config = run.config.replace('CONSTANT A_Sync = sync', 'CONSTANT A_Sync = alternate');
  expect(run.config).toContain('= alternate');
  const { request, probes } = product.evidence;
  product.evidence = evidence(product, request, probes, product.runs);
  const { report, configs } = measured(product);
  expect(configs).toEqual(directConfigs(product));
  expect(report.evidence.runs[run.name]).toBe(hash(run.config));
  expect(report).toEqual(checkProduct(product, check));
});

test.each([
  ['a nonempty queue', run => (run.result.queue = 1)],
  ['an empty search', run => (run.result.distinct = 0)],
  ['a checker error', run => (run.result.status = 'error')],
  [
    'an exception',
    () => {
      throw Error('combined checker failed');
    },
  ],
  ['a missing projection', run => delete run.graph],
  ['unexpected trace evidence', run => (run.result.trace = [{ action: null, state: [] }])],
])('%s discards the combined attempt and restores direct evidence', (reason, alter) => {
  const product = buildIntegration(delivery());
  const { report, configs } = measured(product, input => {
    const run = check(input);
    alter(run);
    return run;
  });
  expect(configs.slice(1)).toEqual(directConfigs(product));
  expect(report).toEqual(checkProduct(product, check));
  expect(report.evidence).toEqual(product.evidence);
});

test('a checker error on the direct retry propagates', () => {
  let calls = 0;
  expect(() =>
    checkCombined(buildIntegration(delivery()), () => {
      calls++;
      throw Error(calls === 1 ? 'combined failed' : 'direct failed');
    }),
  ).toThrow('direct failed');
  expect(calls).toBe(2);
});

test.each([
  ['missing branch', x => (x.steps.Offer.branches.Never = 'FALSE')],
  ['a budget stop', x => (x.budgetStops.Lost = 'done')],
  ['a main violation', x => (x.invariants = { Never: '~done' })],
  ['a fair non-completion', x => delete x.steps.Offer.fair],
  [
    'a blocked service',
    x => {
      x.steps.Late = { when: 'done', set: { done: 'FALSE' } };
      x.handoffs.Save.service = ['Late'];
    },
  ],
])('%s restores every separate result and counterexample', async (_, change) => {
  const request = delivery();
  change(request);
  const product = buildIntegration(request);
  const { report, configs } = measured(product);
  expect(configs[0]).toContain('PROPERTY Response_Save');
  expect(configs.slice(1)).toEqual(directConfigs(product));
  expect(report.pass).toBe(false);
  expect(report.evidence.execution).toBe('direct');
  expect(report.evidence).toEqual(product.evidence);
  expect(report).toEqual(checkProduct(product, check));
  expect(await checkIntegration(request)).toEqual(report);
});

test('concurrent public checks retain separate histories and validated graph identities', async () => {
  const x = delivery();
  const y = delivery();
  y.steps.Offer.branches.Sync = 'FALSE';
  const [first, failed, repeated] = await Promise.all(
    [x, y, x].map(request => checkIntegration(request)),
  );
  expect(first.evidence.execution).toBe('seam');
  expect(first).toEqual(repeated);
  expect(first.coverage.reached).toContain('history:Delivered');
  expect(first.evidence.seam.root.sha256).toMatch(/^[0-9a-f]{64}$/);
  for (const { graph, validation } of Object.values(first.evidence.seam.graphs)) {
    expect(graph.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(validation).toHaveLength(3);
    expect(validation[1].sources).toEqual(graph.sources);
    expect(validation[1].configHash).not.toBe(graph.configHash);
  }
  expect(first.obligations).toHaveLength(3);
  for (const o of first.obligations) {
    expect(o.config).toBe(first.evidence.config);
    expect(first.evidence.runs[o.name]).toBe(hash(o.config));
    expect(o.result).toBe(first.result);
  }
  expect(failed).toEqual(checkProduct(buildIntegration(y), check));
  expect(failed.missing).toContain('history:Delivered');
});

test('only the four integration functions are public', async () => {
  expect(Object.keys(await import('@0no-co/react-tla/integration')).sort()).toEqual([
    'buildIntegration',
    'checkIntegration',
    'integrationExamples',
    'integrationProfiles',
  ]);
});
