import './integration/engines.mjs';
import { expect, test, vi } from 'vitest';
import { buildIntegration, checkIntegration, integrationExamples } from 'react-tla/integration';
import { modelCatalogue } from 'react-tla/models';
import * as specs from './specs.mjs';
import { complete, violation } from '../public/integration-evidence.mjs';

function withSource(changes, run) {
  const read = specs.read;
  const spy = vi.spyOn(specs, 'read').mockImplementation(path => {
    const source = read(path);
    for (const [file, change] of Object.entries(changes))
      if (path.endsWith('/' + file)) return change(source);
    return source;
  });
  try {
    return run();
  } finally {
    spy.mockRestore();
  }
}

test('a false nested Flight assumption rejects the joint product at its actual binding', () => {
  const { gestureFlight } = integrationExamples();
  withSource(
    { 'FlightClientContract.tla': s => s.replace('ASSUME MaxSlots', 'ASSUME FALSE /\\ MaxSlots') },
    () => {
      expect(() => checkIntegration(gestureFlight)).toThrow(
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

test.each([
  "left' = right'",
  "LET One == left' Two == right' IN Two = One",
  "LET Box(v) == [outer |-> [inner |-> v]] IN Box(A_pending') = Box(B_pending')",
  "LET Target == {A_Sync} IN A_pending' = Target /\\ B_pending' = {A_Sync}",
])('nested equalities are premises even when every requested occurrence is reached (%s)', where => {
  const x = paired();
  x.state.left = '[outer |-> [inner |-> A_pending]]';
  x.state.right = '[outer |-> [inner |-> B_pending]]';
  x.steps.Pair.set.left = "[outer |-> [inner |-> A_pending']]";
  x.steps.Pair.set.right = "[outer |-> [inner |-> B_pending']]";
  x.steps.Pair.where = where;
  const assumed = checkIntegration(x);
  expect(assumed).toMatchObject({
    pass: false,
    missing: [],
    result: { status: 'ok' },
    claims: [{ name: 'Agree', assumedBy: ['Pair.where'] }],
  });
  expect(assumed.premises['Pair.where']).toBe(where);
  delete x.steps.Pair.where;
  const independent = checkIntegration(x);
  expect(independent).toMatchObject({
    pass: false,
    result: { status: 'invariant', name: 'Agree' },
  });
});

test('a shared identity remains a premise, a separate binding must survive unconstrained outcomes', () => {
  const x = paired();
  x.invariants = { BothAccepted: 'done => A_pending # {} /\\ B_pending # {}' };
  x.steps.Pair.where = "A_pending' = B_pending'";
  const shared = checkIntegration(x);
  expect(shared.pass).toBe(true);
  expect(shared.claims[0].premises).toContain('Pair.where');
  x.steps.Pair.bindings = { SameRequest: "A_pending' = B_pending'" };
  expect(checkIntegration(x)).toMatchObject({
    pass: false,
    claims: [{}, { assumedBy: ['Pair.where'] }],
  });
  delete x.steps.Pair.where;
  expect(checkIntegration(x)).toMatchObject({
    pass: false,
    result: { name: 'Binding_Pair_SameRequest' },
  });
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  expect(checkIntegration(x).pass).toBe(true);
});

test('warm discovery cannot supply stale constant values, properties or a stale next operator', () => {
  modelCatalogue();
  const x = paired();
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  const prior = checkIntegration(x);
  let reads = 0;
  withSource(
    {
      'LaneSelection.cfg': s => {
        reads++;
        return (
          s
            .replace('{d1, d2}', '{d1, d2, d3}')
            .replace('DeferredClassCount = 2', 'DeferredClassCount = 3') +
          '\nINVARIANT PendingRootCanBeSelected\n'
        );
      },
    },
    () => {
      const current = checkIntegration(x);
      expect(current.pass).toBe(true);
      expect(reads).toBe(1);
      expect(current.profiles.A.bounds).toContain('CONSTANT DeferredClassCount = 3');
      expect(current.profiles.B.sections.PendingRootCanBeSelected).toBe('INVARIANT');
      expect(current.evidence.config).toContain('CONSTANT A_DeferredClassCount = 3');
      expect(current.evidence.config).toContain('INVARIANT B_PendingRootCanBeSelected');
      expect(current.evidence.selected).not.toEqual(prior.evidence.selected);
    },
  );
  withSource(
    {
      'LaneSelection.tla': s =>
        s.replace('\n====', '\nHold == UNCHANGED <<pending, selected>>\n===='),
      'LaneSelection.cfg': s => s.replace('NEXT Next', 'NEXT Hold'),
    },
    () => {
      x.steps.Pair.advance = { A: true, B: true };
      delete x.invariants.Agree;
      x.invariants.NoDelivery = 'A_pending = {}';
      const hold = checkIntegration(x);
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

test('the evidence binds predicates, generated inputs, checker and the exact named failure', () => {
  const x = paired();
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  const clean = checkIntegration(x);
  const repeated = checkIntegration(x);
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
  const bad = checkIntegration(x);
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

test('sensitivity needs the target failure on an exercised path in the same configuration', () => {
  const x = paired();
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  x.steps.Pair.bindings = { Together: "A_pending' = B_pending'" };
  delete x.invariants;
  const clean = checkIntegration(x);
  expect(clean.pass).toBe(true);
  x.steps.Pair.advance.B = '\\E d \\in B_Deferred : B!Request(d)';
  const fault = checkIntegration(x);
  const target = 'Binding_Pair_Together';
  expect(violation(fault.result, target, 'INVARIANT')).toBe(true);
  expect(fault.evidence.selected).toEqual(clean.evidence.selected);
  expect(fault.result.trace.at(-1).action.name).toBe('Step_Pair');
  x.invariants = { Earlier: 'done' };
  const wrong = checkIntegration(x);
  expect(wrong.result.name).toBe('Earlier');
  expect(violation(wrong.result, target, 'INVARIANT')).toBe(false);
  x.state.done = 'TRUE';
  const masked = checkIntegration(x);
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

test('a polling path can hide a blocked handoff from global deadlock and individual covers', () => {
  const x = response();
  const safety = checkIntegration(x);
  expect(safety).toMatchObject({
    pass: true,
    deadlock: 'none',
    obligations: [],
    coverage: { kind: 'existential', missing: [] },
  });
  x.handoffs = {
    Save: { pending: 'phase \\in {1,2}', response: 'phase = 3', service: ['Deliver'] },
  };
  const result = checkIntegration(x);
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
  expect(checkIntegration(x).pass).toBe(true);
  x.handoffs.Save.pending = 'phase=2';
  expect(checkIntegration(x)).toMatchObject({ pass: false, missing: ['cover:Pending_Save'] });
});

test('a global deadlock cannot hide a budget stop, a blocked service or a final stutter', () => {
  const x = response();
  delete x.steps.Poll;
  x.terminal = 'phase = 3';
  x.handoffs = {
    Save: { pending: 'phase \\in {1,2}', response: 'phase = 3', service: ['Deliver'] },
  };
  x.budgetStops = { Exhausted: 'phase = 2' };
  expect(checkIntegration(x)).toMatchObject({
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

test('a service step that only toggles the caller cannot stand in for model service', () => {
  const x = paired();
  x.steps.Pair.advance = { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' };
  delete x.steps.Pair.when;
  x.steps.Pair.set.done = '~done';
  x.handoffs = {
    Again: { pending: 'done', response: '~done', service: ['Pair'], progress: false },
  };
  expect(checkIntegration(x)).toMatchObject({
    pass: false,
    missing: [],
    deadlock: 'none',
    obligations: [{ status: 'blocked' }],
  });
});

test('withdraw only fresh service after an earlier completion and the later request can starve', () => {
  const x = response();
  x.steps.Stall = { when: 'phase=3', set: { phase: '2' } };
  x.steps.Fresh = { when: 'phase=2', set: { phase: '4' }, fair: 'SF' };
  x.invariants.Valid = 'phase \\in 0..4';
  x.handoffs = {
    Old: { pending: 'phase=1', response: 'phase=3', service: ['Deliver'] },
    Fresh: { pending: 'phase=2', response: 'phase=4', service: ['Fresh'] },
  };
  const positive = checkIntegration(x);
  expect(positive.pass).toBe(true);
  delete x.steps.Fresh.fair;
  const withheld = checkIntegration(x);
  expect(withheld.pass).toBe(false);
  expect(withheld.result.distinct).toBe(positive.result.distinct);
  expect(withheld.obligations.map(r => r.status)).toEqual([
    'satisfied',
    'satisfied',
    'satisfied',
    'non-completion',
  ]);
  expect(withheld.obligations.at(-1).result.name).toBe('Response_Fresh');
  x.steps.Alternative = { ...x.steps.Fresh, fair: 'WF' };
  expect(checkIntegration(x).pass).toBe(true);
  delete x.steps.Alternative;
  delete x.handoffs.Fresh;
  expect(checkIntegration(x).pass).toBe(true);
});

test('Flight can reach its event budget before end, even with a separate live lane', () => {
  const x = {
    models: { F: 'FlightServerContract.alt.cfg', L: 'LaneSelection' },
    steps: { Supply: { advance: { F: true } }, Request: { advance: { L: 'L!Request(L_Sync)' } } },
    invariants: { Within: 'F_events <= F_MaxEvents' },
    budgetStops: { Unclosed: 'F_events = F_MaxEvents /\\ F_response.phase # "closed"' },
    covers: { Closed: 'F_response.phase = "closed"' },
  };
  const r = checkIntegration(x);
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
  expect(checkIntegration(x).pass).toBe(true);
}, 30000);

test('disjunction reachability gives no credit for an unvisited branch', () => {
  const x = paired();
  x.steps.Pair.advance = {
    A: 'A!Request(A_Sync) \\/ (\\E d \\in A_Deferred : A!Request(d))',
    B: 'B!Request(B_Sync)',
  };
  x.steps.Pair.where = "A_Sync \\in A_pending'";
  x.steps.Pair.branches = { Sync: "A_Sync \\in A_pending'", Deferred: "A_Sync \\notin A_pending'" };
  expect(checkIntegration(x)).toMatchObject({
    pass: false,
    result: { status: 'ok' },
    missing: ['branch:Pair:Deferred'],
  });
  delete x.steps.Pair.where;
  x.invariants = { Both: 'done => A_pending # {} /\\ B_pending # {}' };
  expect(checkIntegration(x).pass).toBe(true);
});

test('separately reached outcomes do not establish one history', () => {
  const x = response();
  x.sameHistory = {
    Either: ['step:Offer', 'cover:Waiting'],
    Both: ['cover:Waiting', 'cover:Delivered'],
  };
  expect(checkIntegration(x)).toMatchObject({
    pass: false,
    missing: ['history:Both'],
    result: { status: 'ok' },
  });
  x.steps.Recover = { when: 'phase=2', set: { phase: '1' } };
  expect(checkIntegration(x).pass).toBe(true);
  x.sameHistory.Both = ['cover:Absent'];
  expect(() => buildIntegration(x)).toThrow(/ordered list/);
});
