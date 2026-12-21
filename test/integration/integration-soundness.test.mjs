import '../../scripts/integration/benchmarks/engines.mjs';
import { expect, test, vi } from 'vitest';
import { buildIntegration, checkIntegration, integrationExamples } from '@0no-co/react-tla/integration';
import { modelCatalogue } from '@0no-co/react-tla/models';
import * as specs from '../../src/checker/specs.mjs';
import { checkProduct } from '../../src/integration/integration-obligations.mjs';
import { complete, violation } from '../../src/integration/integration-evidence.mjs';

async function withSource(changes, run) {
  const read = specs.read;
  const spy = vi.spyOn(specs, 'read').mockImplementation(path => {
    const source = read(path);
    for (const [file, change] of Object.entries(changes))
      if (path.endsWith('/' + file)) return change(source);
    return source;
  });
  try {
    return await run();
  } finally {
    spy.mockRestore();
  }
}

test('a false nested Flight assumption rejects the joint product at its actual binding', async () => {
  const { gestureFlight } = integrationExamples();
  await withSource(
    { 'FlightClientContract.tla': s => s.replace('ASSUME MaxSlots', 'ASSUME FALSE /\\ MaxSlots') },
    async () => {
      await expect(checkIntegration(gestureFlight)).rejects.toThrow(
        /Assumption .*IntegrationBounds.*FlightClientContract/,
      );
    },
  );
});

function paired() {
  return {
    models: { A: 'LaneSelection', B: 'LaneSelection' },
    state: { done: 'FALSE' },
    steps: { Pair: { when: '~done', advance: { A: true, B: true }, set: { done: 'TRUE' } } },
    terminal: 'done',
    invariants: { Agree: 'A_pending = B_pending' },
  };
}

test.each(['<<history>>', '[a |-> history]'])(
  'a caller may wrap its previous state in %s without assuming equality',
  async update => {
    const x = paired();
    x.state.history = '<<>>';
    x.steps.Pair.set.history = update;
    x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
    expect(await checkIntegration(x)).toMatchObject({
      pass: true,
      claims: [{ assumedBy: [] }],
    });
    x.steps.Pair.advance.A = true;
    expect(await checkIntegration(x)).toMatchObject({
      pass: false,
      result: { status: 'invariant', name: 'Agree' },
    });
  },
);

test.each([
  "LET Apply(F(_), x) == F(x) Box(v) == <<v>> IN Apply(Box, A_pending') = Apply(Box, B_pending')",
  "LET Apply(F(_), x) == F(x) Relay(G(_), y) == Apply(G, y) Box(v) == v' IN Relay(Box, A_pending) = Relay(Box, B_pending)",
  "LET Apply(F(_), x) == F(x) IN Apply(LAMBDA v: <<v>>, A_pending') = <<B_pending'>>",
  "LET Apply(F(_,_), x, y) == F(x, y) IN Apply(=, A_pending', B_pending')",
  "left' = right'",
  "LET X == <<A_pending', B_pending'>> I == 1 J == 2 IN X[I] = X[J]",
  'LET X == [a |-> A_pending\', b |-> B_pending\'] I == "a" J == "b" IN X[I] = X[J]',
  "LET Pick(i) == <<A_pending', B_pending'>>[i] IN Pick(1) = Pick(2)",
  "LET I == [k |-> 1] IN <<A_pending'>>[I.k] = B_pending'",
  "LET One == left' Two == right' IN Two = One",
  "LET Box(v) == [outer |-> [inner |-> v]] IN Box(A_pending') = Box(B_pending')",
  "LET Target == {A_Sync} IN A_pending' = Target /\\ B_pending' = {A_Sync}",
])(
  'nested equalities are premises even when every requested occurrence is reached (%s)',
  async where => {
    const x = paired();
    x.state.count = '0';
    x.steps.Pair.set.count = '1';
    x.state.left = '[outer |-> [inner |-> A_pending]]';
    x.state.right = '[outer |-> [inner |-> B_pending]]';
    x.steps.Pair.set.left = "[outer |-> [inner |-> A_pending']]";
    x.steps.Pair.set.right = "[outer |-> [inner |-> B_pending']]";
    x.steps.Pair.where = where;
    const assumed = await checkIntegration(x);
    expect(assumed).toMatchObject({
      pass: false,
      missing: [],
      result: { status: 'ok' },
      claims: [{ name: 'Agree', assumedBy: ['Pair.where'] }],
    });
    expect(assumed.premises['Pair.where']).toBe(where);
    delete x.steps.Pair.where;
    const independent = await checkIntegration(x);
    expect(independent).toMatchObject({
      pass: false,
      result: { status: 'invariant', name: 'Agree' },
    });
  },
);

test('an aliased projection can occur in a claim or in an unrelated premise', async () => {
  const x = paired();
  x.invariants.Agree = 'LET I == 1 IN <<A_pending>>[I] = <<B_pending>>[I]';
  x.steps.Pair.where = "A_pending' = B_pending'";
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  x.steps.Pair.where =
    "LET PairValues == <<A_pending', B_pending'>> I == 1 IN PairValues[I] = PairValues[I]";
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  expect(await checkIntegration(x)).toMatchObject({
    pass: true,
    claims: [{ assumedBy: [] }],
  });
});

test.each([
  'LET Apply(F(_), x) == F(x) Box(v) == <<v>> IN Apply(Box, A_pending) = Apply(Box, B_pending)',
  '<<A_pending>> = <<B_pending>>',
  'LET Pack(x) == [a |-> <<x>>, b |-> done] IN Pack(A_pending) = [b |-> done, a |-> <<B_pending>>]',
  'left = right',
])('a filter can assume a whole constructor equality (%s)', async claim => {
  const x = paired();
  x.state.left = '<<A_pending>>';
  x.state.right = '<<B_pending>>';
  x.steps.Pair.set.left = "<<A_pending'>>";
  x.steps.Pair.set.right = "<<B_pending'>>";
  x.invariants.Agree = claim;
  x.steps.Pair.where = "A_pending' = B_pending'";
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
  });
});

test('a filter on one field does not assume equality of the other fields', async () => {
  const x = paired();
  x.invariants.Agree = '<<A_pending, A_selected>> = <<B_pending, B_selected>>';
  x.steps.Pair.where = "A_pending' = B_pending'";
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  expect(await checkIntegration(x)).toMatchObject({
    pass: true,
    claims: [{ assumedBy: [] }],
  });
});

test.each([
  ["<<A_pending', B_pending'>>[index'] = B_pending'", 'A_pending = B_pending'],
  [
    "A_pending' = B_pending'",
    '<<A_pending, A_selected>>[index] = <<B_pending, B_selected>>[index]',
  ],
])('a caller-assigned literal can select a field in %s or %s', async (where, claim) => {
  const x = paired();
  x.state.index = '1';
  x.steps.Pair.set.index = '1';
  x.invariants.Agree = claim;
  x.steps.Pair.where = where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  x.steps.Pair.set.index = '2';
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  expect(await checkIntegration(x)).toMatchObject({
    pass: true,
    claims: [{ assumedBy: [] }],
  });
});

test('a shared identity remains a premise, a separate binding must survive unconstrained outcomes', async () => {
  const x = paired();
  x.invariants = { BothAccepted: 'done => A_pending # {} /\\ B_pending # {}' };
  x.steps.Pair.where = "A_pending' = B_pending'";
  const shared = await checkIntegration(x);
  expect(shared.pass).toBe(true);
  expect(shared.claims[0].premises).toContain('Pair.where');
  x.steps.Pair.bindings = { SameRequest: "A_pending' = B_pending'" };
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    claims: [{}, { assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { name: 'Binding_Pair_SameRequest' },
  });
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  expect((await checkIntegration(x)).pass).toBe(true);
});

test('warm discovery cannot supply stale constant values, properties or a stale next operator', async () => {
  modelCatalogue();
  const x = paired();
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  const prior = await checkIntegration(x);
  let reads = 0;
  await withSource(
    {
      'LaneSelection.tla': s => s.replace('\n====', '\nWarmProperty == PendingRootCanBeSelected\n===='),
      'LaneSelection.cfg': s => {
        reads++;
        return (
          s
            .replace('{d1, d2}', '{d1, d2, d3}')
            .replace('DeferredClassCount = 2', 'DeferredClassCount = 3') +
          '\nINVARIANT WarmProperty\n'
        );
      },
    },
    async () => {
      const current = await checkIntegration(x);
      expect(current.pass).toBe(true);
      expect(reads).toBe(1);
      expect(current.profiles.A.bounds).toContain('CONSTANT DeferredClassCount = 3');
      expect(current.profiles.B.sections.WarmProperty).toBe('INVARIANT');
      expect(current.evidence.config).toContain('CONSTANT A_DeferredClassCount = 3');
      expect(current.evidence.config).toContain('INVARIANT B_WarmProperty');
      expect(current.evidence.selected).not.toEqual(prior.evidence.selected);
    },
  );
  await withSource(
    {
      'LaneSelection.tla': s =>
        s.replace('\n====', '\nHold == UNCHANGED <<pending, selected>>\n===='),
      'LaneSelection.cfg': s => s.replace('NEXT Next', 'NEXT Hold'),
    },
    async () => {
      x.steps.Pair.advance = { A: true, B: true };
      delete x.invariants.Agree;
      x.invariants.NoDelivery = 'A_pending = {}';
      const hold = await checkIntegration(x);
      expect(hold).toMatchObject({ pass: false, missing: ['step:Pair'], result: { status: 'ok' } });
      expect(hold.profiles.A.next).toBe('Hold');
      expect(hold.profiles.A.bounds).toContain('NEXT Hold');
      expect(hold.profiles.A.bounds).not.toContain('NEXT Next');
      expect(hold.evidence.inputs.sources.LaneSelection).not.toBe(
        prior.evidence.inputs.sources.LaneSelection,
      );
    },
  );
});

test('the evidence binds predicates, generated inputs, checker and the exact named failure', async () => {
  const x = paired();
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  const clean = await checkIntegration(x);
  const repeated = await checkIntegration(x);
  expect(clean.pass).toBe(true);
  expect(clean.evidence).toEqual(repeated.evidence);
  expect(clean.evidence.checker).toMatchObject({
    engine: 'everystate',
    version: '0.4.13',
    runtime: 'wasm',
    sha256: expect.stringMatching(/^[a-f0-9]{64}$/),
  });
  expect(complete({ ...clean.result, distinct: 0 })).toBe(false);
  expect(complete({ ...clean.result, queue: 1 })).toBe(false);
  expect(complete({ ...clean.result, mode: 'simulate' })).toBe(false);
  x.invariants.Agree = 'A_pending = {}';
  const bad = await checkIntegration(x);
  expect(bad.evidence.config).toBe(clean.evidence.config);
  expect(bad.evidence.inputs.sources.Integration).not.toBe(
    clean.evidence.inputs.sources.Integration,
  );
  expect(bad.evidence.sha256).not.toBe(clean.evidence.sha256);
  expect(clean.evidence.request.invariants.Agree).toBe('A_pending = B_pending');
  expect(violation(bad.result, 'Agree', 'INVARIANT')).toBe(true);
  expect(violation(bad.result, 'Other', 'INVARIANT')).toBe(false);
  expect(violation({ ...bad.result, trace: [] }, 'Agree', 'INVARIANT')).toBe(false);
  expect(violation({ ...bad.result, exit: 13 }, 'Agree', 'INVARIANT')).toBe(false);
  expect(violation(bad.result, 'Agree', 'PROPERTY')).toBe(false);
});

test('sensitivity needs the target failure on an exercised path in the same configuration', async () => {
  const x = paired();
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  x.steps.Pair.bindings = { Together: "A_pending' = B_pending'" };
  delete x.invariants;
  const clean = await checkIntegration(x);
  expect(clean.pass).toBe(true);
  x.steps.Pair.advance.B = '\\E d \\in B_Deferred : B!Request(d)';
  const fault = await checkIntegration(x);
  const target = 'Binding_Pair_Together';
  expect(violation(fault.result, target, 'INVARIANT')).toBe(true);
  expect(fault.evidence.selected).toEqual(clean.evidence.selected);
  expect(fault.result.trace.at(-1).action.name).toBe('Step_Pair');
  x.invariants = { Earlier: 'done' };
  const wrong = await checkIntegration(x);
  expect(wrong.result.name).toBe('Earlier');
  expect(violation(wrong.result, target, 'INVARIANT')).toBe(false);
  x.state.done = 'TRUE';
  const masked = await checkIntegration(x);
  expect(masked).toMatchObject({ pass: false, result: { status: 'ok' }, missing: ['step:Pair'] });
  expect(violation(masked.result, target, 'INVARIANT')).toBe(false);
});

function response() {
  return {
    models: { A: 'LaneSelection', B: 'LaneSelection' },
    state: { phase: '0', tick: 'FALSE' },
    steps: {
      Offer: {
        advance: { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' },
        when: 'phase=0',
        set: { phase: '1' },
      },
      Stall: { when: 'phase=1', set: { phase: '2' } },
      Deliver: { when: 'phase=1', set: { phase: '3' }, fair: 'WF' },
      Poll: { set: { tick: '~tick' }, fair: 'WF' },
    },
    invariants: { Valid: 'phase \\in 0..3' },
    covers: { Waiting: 'phase=2', Delivered: 'phase=3' },
  };
}

test('a polling path can hide a blocked handoff from global deadlock and individual covers', async () => {
  const x = response();
  const safety = await checkIntegration(x);
  expect(safety).toMatchObject({
    pass: true,
    deadlock: 'none',
    obligations: [],
    coverage: { kind: 'existential', missing: [] },
  });
  x.handoffs = {
    Save: { pending: 'phase \\in {1,2}', response: 'phase = 3', service: ['Deliver'] },
  };
  const result = await checkIntegration(x);
  expect(result).toMatchObject({
    pass: false,
    deadlock: 'none',
    missing: [],
    obligations: [
      { status: 'blocked', result: { name: 'Blocked_Save' } },
      { status: 'non-completion', result: { name: 'Response_Save', exit: 13 } },
    ],
  });
  const loop = result.obligations[1].result;
  expect(loop.loopTo).toBeGreaterThanOrEqual(0);
  expect(
    loop.trace
      .slice(loop.loopTo)
      .every(t => t.state[result.obligations[1].variables.indexOf('phase')] === '2'),
  ).toBe(true);
  x.handoffs.Save.terminal = 'phase=2';
  expect((await checkIntegration(x)).pass).toBe(true);
  x.handoffs.Save.pending = 'phase=2';
  expect(await checkIntegration(x)).toMatchObject({ pass: false, missing: ['cover:Pending_Save'] });
});

test('a global deadlock cannot hide a budget stop, a blocked service or a final stutter', async () => {
  const x = response();
  delete x.steps.Poll;
  x.terminal = 'phase = 3';
  x.handoffs = {
    Save: { pending: 'phase \\in {1,2}', response: 'phase = 3', service: ['Deliver'] },
  };
  x.budgetStops = { Exhausted: 'phase = 2' };
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    deadlock: 'deadlock',
    coverage: { searchComplete: false },
    obligations: [
      { status: 'blocked', result: { name: 'Blocked_Save' } },
      { status: 'non-completion', result: { name: 'Response_Save', loopTo: -1 } },
      { status: 'budget-stop', result: { name: 'Budget_Exhausted' } },
    ],
  });
});

test('a service step that only toggles the caller cannot stand in for model service', async () => {
  const x = paired();
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  delete x.steps.Pair.when;
  x.steps.Pair.set.done = '~done';
  x.handoffs = {
    Again: { pending: 'done', response: '~done', service: ['Pair'], progress: false },
  };
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    missing: [],
    deadlock: 'none',
    obligations: [{ status: 'blocked' }],
  });
});

test('withdraw only fresh service after an earlier completion and the later request can starve', async () => {
  const x = response();
  x.steps.Stall = { when: 'phase=3', set: { phase: '2' } };
  x.steps.Fresh = { when: 'phase=2', set: { phase: '4' }, fair: 'SF' };
  x.invariants.Valid = 'phase \\in 0..4';
  x.handoffs = {
    Old: { pending: 'phase=1', response: 'phase=3', service: ['Deliver'] },
    Fresh: { pending: 'phase=2', response: 'phase=4', service: ['Fresh'] },
  };
  const positive = await checkIntegration(x);
  const original = checkProduct(buildIntegration(x));
  expect(positive.pass).toBe(true);
  delete x.steps.Fresh.fair;
  const withheld = await checkIntegration(x);
  expect(withheld.pass).toBe(false);
  expect(withheld.result.distinct).toBe(original.result.distinct);
  expect(withheld.obligations.map(r => r.status)).toEqual([
    'satisfied',
    'satisfied',
    'satisfied',
    'non-completion',
  ]);
  expect(withheld.obligations.at(-1).result.name).toBe('Response_Fresh');
  x.steps.Alternative = { ...x.steps.Fresh, fair: 'WF' };
  expect((await checkIntegration(x)).pass).toBe(true);
  delete x.steps.Alternative;
  delete x.handoffs.Fresh;
  expect((await checkIntegration(x)).pass).toBe(true);
});

test('Flight can reach its event budget before end, even with a separate live lane', async () => {
  const x = {
    models: { F: 'FlightServerContract.alt.cfg', L: 'LaneSelection' },
    steps: { Supply: { advance: { F: true } }, Request: { advance: { L: 'L!Request(L_Sync)' } } },
    invariants: { Within: 'F_events <= F_MaxEvents' },
    budgetStops: { Unclosed: 'F_events = F_MaxEvents /\\ F_response.phase # "closed"' },
    covers: { Closed: 'F_response.phase = "closed"' },
  };
  const r = await checkIntegration(x);
  expect(r).toMatchObject({
    pass: false,
    deadlock: 'none',
    result: { status: 'ok' },
    obligations: [{ status: 'budget-stop', result: { name: 'Budget_Unclosed' } }],
  });
  expect(
    r.obligations[0].result.trace.at(-1).state[r.obligations[0].variables.indexOf('F_events')],
  ).toBe('9');
  x.models.F = 'FlightServerContract';
  expect((await checkIntegration(x)).pass).toBe(true);
}, 30000);

test('disjunction reachability gives no credit for an unvisited branch', async () => {
  const x = paired();
  x.steps.Pair.advance = {
    A: 'A!Request(A_Sync) \\/ (\\E d \\in A_Deferred : A!Request(d))',
    B: 'B!Request(B_Sync)',
  };
  x.steps.Pair.where = "A_Sync \\in A_pending'";
  x.steps.Pair.branches = { Sync: "A_Sync \\in A_pending'", Deferred: "A_Sync \\notin A_pending'" };
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'ok' },
    missing: ['branch:Pair:Deferred'],
  });
  delete x.steps.Pair.where;
  x.invariants = { Both: 'done => A_pending # {} /\\ B_pending # {}' };
  expect((await checkIntegration(x)).pass).toBe(true);
});

test('separately reached outcomes do not establish one history', async () => {
  const x = response();
  x.sameHistory = {
    Either: ['step:Offer', 'cover:Waiting'],
    Both: ['cover:Waiting', 'cover:Delivered'],
  };
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    missing: ['history:Both'],
    result: { status: 'ok' },
  });
  x.steps.Recover = { when: 'phase=2', set: { phase: '1' } };
  expect((await checkIntegration(x)).pass).toBe(true);
  x.sameHistory.Both = ['cover:Absent'];
  expect(() => buildIntegration(x)).toThrow(/ordered list/);
});

test.each([
  ["{A_pending'} = {B_pending'}", 'A_pending = B_pending'],
  [String.raw`A_pending' \in {B_pending'}`, 'A_pending = B_pending'],
  [String.raw`~(A_pending' \notin {B_pending', B_pending'})`, 'A_pending = B_pending'],
  [String.raw`[ok |-> A_pending' \in {B_pending'}].ok`, 'A_pending = B_pending'],
  ["{A_pending', B_pending'} = {A_pending'}", 'A_pending = B_pending'],
  ["{<<A_pending'>>, <<A_pending'>>} = {<<B_pending'>>}", 'A_pending = B_pending'],
  ["A_pending' = B_pending'", '{A_pending, {}, A_pending} = {{}, B_pending}'],
])('enumerated set equality assumes its singleton or whole-set claim (%s)', async (where, claim) => {
  const x = paired();
  x.steps.Pair.where = where;
  x.invariants.Agree = claim;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
  });
});

test('equal enumerations do not pair their members by position', async () => {
  const x = paired();
  x.steps.Pair.where = "{A_pending', B_pending'} = {B_pending', A_pending'}";
  const result = await checkIntegration(x);
  expect(result).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
    claims: [{ assumedBy: [] }],
  });
});

test.each([
  String.raw`(A_Sync \in A_pending) = (A_Sync \in B_pending)`,
  String.raw`A_pending \subseteq B_pending`,
  String.raw`LET Has(s) == A_Sync \in s IN Has(A_pending) = Has(B_pending)`,
  String.raw`LET Pick(s) == <<s>>[1] IN (A_Sync \in Pick(A_pending)) = (A_Sync \in Pick(B_pending))`,
  '[key : A_pending, n : {1}] = [n : {1}, key : B_pending]',
  '[{1} -> A_pending] = [{1} -> B_pending]',
  'A_pending \\X {1} = B_pending \\X {1}',
  '{x \\in A_pending : TRUE} = {y \\in B_pending : TRUE}',
  '{x : <<x,y>> \\in A_pending \\X {1}} = {z : <<z,t>> \\in B_pending \\X {1}}',
  '(\\E x \\in A_pending : x = A_Sync) = (\\E y \\in B_pending : y = A_Sync)',
  '(\\A x \\in A_pending : x = A_Sync) = (\\A y \\in B_pending : y = A_Sync)',
  '(CASE done -> A_pending [] OTHER -> {}) = (CASE done -> B_pending [] OTHER -> {})',
  '[<<{}>> EXCEPT ![1] = @ \\cup A_pending] = [<<{}>> EXCEPT ![1] = @ \\cup B_pending]',
  '[i \\in A_pending |-> 1] = [j \\in B_pending |-> 1]',
  '[i \\in A_pending, j \\in {1} |-> i] = [s \\in B_pending, t \\in {1} |-> s]',
  '[i \\in A_pending |-> [j \\in A_pending |-> i]] = [s \\in B_pending |-> [t \\in B_pending |-> s]]',
  'LET Pair(v) == <<v, [k \\in A_pending |-> v]>> IN Pair([i \\in A_pending |-> i]) = ' +
    '<<[j \\in B_pending |-> j], [k \\in A_pending |-> [j \\in B_pending |-> j]]>>',
])('equal arguments assume the corresponding claim %s', async claim => {
  const x = paired();
  x.steps.Pair.where = "A_pending' = B_pending'";
  x.invariants.Agree = claim;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
  });
});

test('a nested function returning its outer index differs from one returning its inner index', async () => {
  const x = paired();
  x.steps.Pair.where = "A_pending' = B_pending'";
  x.invariants.Agree =
    'LET Constant(v, D) == [j \\in D |-> v] IN [i \\in A_pending |-> Constant(i, A_pending)] = [s \\in B_pending |-> [t \\in B_pending |-> t]]';
  // The request produces singleton domains, so these different bodies agree here.
  expect(await checkIntegration(x)).toMatchObject({ pass: true, claims: [{ assumedBy: [] }] });
});

test.each([
  "LET Apply(F(_), x) == F(x) Box(v) == <<v>> IN Apply(Box, A_pending') = Apply(Box, A_pending')",
  "LET Apply(F(_), x) == F(x) Ignore(v) == <<done>> IN Apply(Ignore, A_pending') = Apply(Ignore, B_pending')",
  String.raw`(A_Sync \in A_pending') = (A_Sync \in B_pending')`,
  String.raw`A_pending' \in {B_pending', {}}`,
  String.raw`[ok |-> TRUE, other |-> A_pending' \in {B_pending'}].ok`,
  "[ok |-> TRUE, other |-> A_pending' = B_pending'].ok",
  "(A_pending' = B_pending') = (B_pending' = A_pending')",
  "[ok |-> (A_pending' = B_pending') \\/ TRUE].ok",
  "~[bad |-> (A_pending' = B_pending') /\\ FALSE].bad",
  String.raw`(A_pending' \in {B_pending'}) = (B_pending' \in {A_pending'})`,
  String.raw`LET Keys(f) == DOMAIN f IN Keys([x \in A_pending' |-> A_pending' = B_pending']) = A_pending'`,
  String.raw`DOMAIN [i \in {1} |-> A_pending'] = DOMAIN [j \in {1} |-> B_pending']`,
  String.raw`DOMAIN [x \in A_pending', y \in {} |-> y] = DOMAIN [x \in B_pending', y \in {} |-> y]`,
  String.raw`A_pending' \subseteq B_pending'`,
  "[x : A_pending', y : {}] = [x : B_pending', y : {}]",
  "[{} -> A_pending'] = [{} -> B_pending']",
  "{x \\in A_pending' : FALSE} = {x \\in B_pending' : FALSE}",
])('a weaker premise does not assume argument equality (%s)', async where => {
  const x = paired();
  x.steps.Pair.where = where;
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  expect(await checkIntegration(x)).toMatchObject({ pass: true, claims: [{ assumedBy: [] }] });
});

test.each([
  ["[i \\in {-1} |-> A_pending'] = [i \\in {-1} |-> B_pending']", 'A_pending = B_pending'],
  ["LET M == -1 IN [i \\in {M,2} |-> A_pending'][M] = B_pending'", 'A_pending = B_pending'],
  ["A_pending' = B_pending'", '[i \\in {-1} |-> A_pending] = [i \\in {-1} |-> B_pending]'],
  [String.raw`LET D == {1} IN [i \in D |-> A_pending'] = [i \in D |-> B_pending']`, 'A_pending = B_pending'],
  [String.raw`LET Singleton(x) == {x} IN [i \in Singleton("key") |-> A_pending'] = [key |-> B_pending']`, 'A_pending = B_pending'],
  ["A_pending' = B_pending'", String.raw`LET D == {1} IN [i \in D |-> A_pending] = <<B_pending>>`],
  ["A_pending' = B_pending'", String.raw`LET Box(D, x) == [i \in D |-> x] IN Box({1}, A_pending) = <<B_pending>>`],
  [String.raw`[i \in {1} |-> A_pending'] = [i \in {1} |-> B_pending']`, 'A_pending = B_pending'],
  [String.raw`[i \in {1} |-> <<A_pending'>>[i]] = <<B_pending'>>`, 'A_pending = B_pending'],
  ["A_pending' = B_pending'", String.raw`[k \in {"b","a"} |-> A_pending] = [a |-> B_pending, b |-> B_pending]`],
])('literal function fields agree across constructor forms (%s)', async (where, claim) => {
  const x = paired();
  x.steps.Pair.where = where;
  x.invariants.Agree = claim;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
  });
});

test.each([
  ["A_pending' = B_pending'", String.raw`DOMAIN [x \in A_pending |-> x] = DOMAIN [x \in B_pending |-> x]`],
  ["A_pending' = B_pending'", String.raw`DOMAIN [x \in A_pending |-> TRUE] = B_pending`],
  [String.raw`DOMAIN [x \in A_pending' |-> x] = DOMAIN [y \in B_pending' |-> FALSE]`, 'A_pending = B_pending'],
  [String.raw`LET F(s) == [x \in s |-> 1] IN A_pending' = DOMAIN F(B_pending')`, 'A_pending = B_pending'],
  ["DOMAIN bag' = B_pending'", 'A_pending = B_pending'],
])('a single function binder has the domain of its input set (%s)', async (where, claim) => {
  const x = paired();
  x.state.bag = '[x \\in A_pending |-> x]';
  x.steps.Pair.set.bag = "[x \\in A_pending' |-> x]";
  x.steps.Pair.where = where;
  x.invariants.Agree = claim;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    missing: [],
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
    claims: [{ assumedBy: [] }],
  });
});

test('a negative index is distinct from its positive counterpart', async () => {
  const x = paired();
  x.steps.Pair.where = "LET Values == [i \\in {-1,1} |-> IF i = -1 THEN A_pending' ELSE B_pending'] IN Values[1] = B_pending'";
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
    claims: [{ assumedBy: [] }],
  });
});

test('equality on an empty function domain does not assume equal bodies', async () => {
  const x = paired();
  x.steps.Pair.where = String.raw`[i \in {} |-> A_pending'] = [i \in {} |-> B_pending']`;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
    claims: [{ assumedBy: [] }],
  });
});

test.each([
  "A_selected' = A_selected",
  'UNCHANGED A_selected',
  "LET Stable(v) == v' = v IN Stable(A_selected)",
  "LET Value == [s |-> A_selected] IN Value' = Value",
])('a binding that preserves state can be assumed by %s', async where => {
  const x = paired();
  delete x.invariants;
  x.state = { stage: '0' };
  x.steps.Offer = {
    when: 'stage = 0',
    advance: { A: 'A!Request(A_Sync)', B: true },
    set: { stage: '1' },
  };
  x.steps.Pair = {
    when: 'stage = 1',
    advance: { A: true, B: true },
    set: { stage: '2' },
    where,
    bindings: { Stable: "A_selected = A_selected'" },
  };
  x.terminal = 'stage = 2';
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    missing: [],
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Binding_Pair_Stable' },
    claims: [{ assumedBy: [] }],
  });
});

test.each([
  ["~(A_pending' # B_pending')", 'A_pending = B_pending'],
  ["A_pending' = B_pending'", '~(A_pending /= B_pending)'],
  ["LET Diff(x, y) == x # y IN ~Diff(A_pending', B_pending')", 'A_pending = B_pending'],
  ["~(A_Sync \\in A_pending')", 'A_Sync \\notin A_pending'],
  ["A_pending' \\subseteq B_pending'", 'A_pending \\subseteq B_pending'],
  ["LET Has(x) == A_Sync \\in x IN Has(A_pending')", 'done => A_Sync \\in A_pending'],
  ["A_Sync \\notin A_pending'", 'A_Sync \\notin A_pending'],
  [String.raw`[ok |-> A_Sync \notin A_pending'].ok`, 'A_Sync \\notin A_pending'],
  ["[ok |-> A_Sync \\notin A_pending' /\\ B_Sync \\notin B_pending'].ok", 'A_Sync \\notin A_pending'],
  ["<<A_pending' = B_pending' /\\ TRUE>>[1]", 'A_pending = B_pending'],
  ["[i \\in {1} |-> TRUE /\\ A_pending' \\subseteq B_pending'][1]", 'A_pending \\subseteq B_pending'],
  ["A_pending' = B_pending'", 'A_pending \\in {B_pending}'],
  [String.raw`<<A_Sync \notin A_pending'>>[1]`, 'A_Sync \\notin A_pending'],
  [String.raw`[i \in {1} |-> A_Sync \in A_pending'][1]`, 'done => A_Sync \\in A_pending'],
  [String.raw`<<A_pending' \subseteq B_pending'>>[1]`, 'A_pending \\subseteq B_pending'],
  ["A_pending' = B_pending'", '(IF done THEN A_pending ELSE {}) = (IF done THEN B_pending ELSE {})'],
])('a step filter assumes the corresponding state predicate %s', async (where, claim) => {
  const x = paired();
  x.steps.Pair.where = where;
  x.invariants.Agree = claim;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    missing: [],
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
  });
});

test.each([
  [String.raw`A_Sync \in A_pending'`, 'A_Sync \\notin A_pending'],
  [String.raw`A_Sync \notin A_pending'`, 'done => A_Sync \\in A_pending'],
  ["A_pending' # B_pending'", 'A_pending = B_pending'],
])('negating an assigned predicate through a projected key (%s)', async (expr, claim) => {
  const x = paired();
  x.state.key = '"ok"';
  x.state.flags = '[ok |-> FALSE]';
  x.steps.Pair.set.key = '"ok"';
  x.steps.Pair.set.flags = `[ok |-> ${expr}]`;
  x.steps.Pair.where = "~flags'[key']";
  x.invariants.Agree = claim;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    missing: [],
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
    claims: [{ assumedBy: [] }],
  });
});

test.each([
  ['#', '~flags.ok'],
  ['=', 'flags.ok'],
  ['\\subseteq', 'flags.ok'],
  ['=', 'flags.both'],
])('equality establishes an assigned comparison (%s, %s)', async (op, claim) => {
  const x = paired();
  const flags = prime => {
    const a = 'A_pending' + prime, b = 'B_pending' + prime;
    return `[ok |-> ${a} ${op} ${b}, both |-> ${a} = ${b} /\\ ${a} \\subseteq ${b}]`;
  };
  x.state.flags = flags('');
  x.steps.Pair.set.flags = flags("'");
  x.steps.Pair.where = "A_pending' = B_pending'";
  x.invariants.Agree = claim;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    missing: [],
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
    claims: [{ assumedBy: [] }],
  });
});

test.each(["A_pending' # B_pending'", "~(A_pending' = B_pending')", "left' /= right'"])(
  'an inequality filter also assumes its reverse (%s)',
  async where => {
    const x = paired();
    delete x.invariants;
    Object.assign(x.state, { left: '{}', right: '{}' });
    Object.assign(x.steps.Pair.set, { left: "A_pending'", right: "B_pending'" });
    x.steps.Pair.where = where;
    x.steps.Pair.bindings = { Different: "B_pending' # A_pending'" };
    expect(await checkIntegration(x)).toMatchObject({
      pass: false,
      missing: [],
      result: { status: 'ok' },
      claims: [{ assumedBy: ['Pair.where'] }],
    });
    delete x.steps.Pair.where;
    expect(await checkIntegration(x)).toMatchObject({
      pass: false,
      result: { status: 'invariant', name: 'Binding_Pair_Different' },
      claims: [{ assumedBy: [] }],
    });
  },
);

test.each([
  ["A_pending' # B_pending'", "B_pending' # A_pending'"],
  ["A_pending' = B_pending'", "~(B_pending' # A_pending')"],
  ["A_pending' = B_pending'", "~~(B_pending' = A_pending')"],
  ["A_pending' = B_pending'", "B_pending' \\in {A_pending'}"],
  ["A_pending' /= B_pending'", "~(B_pending' = A_pending')"],
  ["~(A_pending' = B_pending')", "B_pending' # A_pending'"],
  ["A_Sync \\notin A_pending'", "~(A_Sync \\in A_pending')"],
])('storing %s assumes the equivalent Boolean result %s', async (stored, equivalent) => {
  const x = paired();
  delete x.invariants;
  x.state.flag = 'FALSE';
  x.steps.Pair.set.flag = stored;
  x.steps.Pair.bindings = { Same: "flag' = (" + equivalent + ')' };
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'ok' },
    claims: [{ assumedBy: ['Pair.set.flag'] }],
  });
  x.steps.Pair.bindings = { Selected: equivalent };
  expect(await checkIntegration(x)).toMatchObject({
    claims: [{ assumedBy: [] }],
  });
});

test('an output filter does not assume the same relation on the input', async () => {
  const x = paired();
  delete x.invariants;
  x.steps.Pair.where = "A_pending' = B_pending'";
  x.steps.Pair.bindings = { Input: 'A_pending = B_pending' };
  expect(await checkIntegration(x)).toMatchObject({
    pass: true,
    claims: [{ assumedBy: [] }],
  });
});

test('a filter equating symbolic and enumerated domains assumes matching functions', async () => {
  const x = paired();
  delete x.invariants;
  x.state.a = '{}';
  x.steps.Pair.set.a = "IF A_pending' = {A_Sync} THEN {1} ELSE {2}";
  x.steps.Pair.where = "a' = {1}";
  x.steps.Pair.bindings = { Same: "[i \\in a' |-> i] = [j \\in {1} |-> j]" };
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    claims: [{ assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(await checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Binding_Pair_Same' },
  });
});
