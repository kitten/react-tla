import { compareSeam } from '../../scripts/integration/benchmarks/engines.mjs';
import { expect, test, vi } from 'vitest';
import { check } from 'everystate';
import { check as typedCheck } from 'tla-ts';
import { buildIntegration, integrationExamples } from '@0no-co/react-tla/integration';
import { broadcast } from '../../scripts/integration/benchmarks/workloads.mjs';
import * as specs from '../../src/checker/specs.mjs';

const compare = request => compareSeam(buildIntegration(request));

test('indexed broadcasts preserve different deferred choices on the same join key', async () => {
  const x = broadcast(3);
  x.covers.Mixed = 'A_pending # B_pending /\\ A_pending # {} /\\ B_pending # {}';
  const r = await compare(x);
  expect(r.mode).toBe('seam');
  expect(r.decision.coverage.reached).toContain('history:Again');
  expect(r.decision.coverage.reached).toContain('cover:Mixed');
  x.steps.Broadcast.advance.C = 'C!Request(C_Sync)';
  const missing = await compare(x);
  expect(missing.mode).toBe('oracle');
  expect(missing.decision.coverage.missing).toContain('branch:Broadcast:Deferred');
  expect(missing.decision.coverage.missing).toContain('history:Again');
});

test('the direct product witnesses both branches in order on one execution', async () => {
  const x = broadcast(2);
  const result = await compare(x);
  expect(result.mode).toBe('seam');
  expect(result.participants.A.classes).toBeLessThan(result.participants.A.states);
  expect(result.participants.A.classes).toBeGreaterThan(result.participants.A.initial);
  x.invariants.NoRepeat = '~("history:Again" \\in {JointMarks[i] : i \\in DOMAIN JointMarks})';
  const direct = await compare(x);
  expect(direct).toMatchObject({
    mode: 'oracle',
    decision: { result: { status: 'invariant', name: 'NoRepeat' } },
  });
  const actions = direct.decision.result.trace.slice(1).map(t => t.action.name);
  expect(actions[0]).toBe('Step_Broadcast');
  expect(actions.at(-1)).toBe('Step_Broadcast');
  expect(actions.slice(1, -1).sort()).toEqual(['Step_TakeA', 'Step_TakeB']);
});

function waiting() {
  return {
    models: { A: 'LaneSelection', B: 'LaneSelection' },
    steps: {
      Offer: { when: 'A_pending = {}', advance: { A: "A_pending \\subseteq A_pending'" } },
      Take: { when: 'A_pending # {}', advance: { A: 'A!Select(A_pending, {})' }, fair: 'WF' },
      Other: { advance: { B: 'B!Request(B_Sync)' } },
    },
    handoffs: {
      Receipt: { pending: 'A_pending # {}', response: 'A_pending = {}', service: ['Take'] },
    },
  };
}

test('two pending states require different service despite identical observations', async () => {
  const x = waiting();
  expect(await compare(x)).toMatchObject({ mode: 'seam', decision: { pass: true } });
  x.steps.Take.advance.A = 'A!Select({A_Sync},{})';
  const bad = await compare(x);
  expect(bad.participants.A.classes).toBeGreaterThan(bad.participants.A.initial);
  expect(bad).toMatchObject({
    mode: 'oracle',
    reason: 'blocked Receipt',
    decision: {
      pass: false,
      deadlock: 'none',
      obligations: [
        { status: 'blocked', result: { name: 'Blocked_Receipt' } },
        { status: 'non-completion', result: { name: 'Response_Receipt' } },
      ],
    },
  });
});

test('withdrawn fairness, budget exhaustion and downstream failure require direct evidence', async () => {
  const x = waiting();
  delete x.steps.Take.fair;
  expect(await compare(x)).toMatchObject({
    mode: 'oracle',
    reason: 'unproved progress Receipt',
    decision: {
      obligations: [{ status: 'satisfied' }, { status: 'non-completion' }],
    },
  });
  x.steps.Take.fair = 'SF';
  expect((await compare(x)).mode).toBe('seam');
  x.budgetStops = { Limit: 'A_Sync \\in A_selected' };
  expect(await compare(x)).toMatchObject({
    mode: 'oracle',
    reason: 'budget Limit',
    decision: {
      obligations: [{ status: 'satisfied' }, { status: 'satisfied' }, { status: 'budget-stop' }],
    },
  });
  delete x.budgetStops;
  x.invariants = { NoSync: 'A_Sync \\notin A_selected' };
  expect(await compare(x)).toMatchObject({
    mode: 'oracle',
    reason: 'invariant NoSync',
    decision: { result: { name: 'NoSync' } },
  });
});

test('fair service cannot be inferred from one successful outcome', async () => {
  const x = waiting();
  x.steps.Take.advance.A = 'A!Select(A_pending,{}) \\/ A!Request(A_Sync)';
  const r = await compare(x);
  expect(r.mode).toBe('oracle');
  expect(r.reason).toMatch(/unproved progress/);
});

test('a repeated request that only stutters cannot establish availability', async () => {
  const x = waiting();
  x.steps.Other.enabledWhen = 'TRUE';
  expect(await compare(x)).toMatchObject({
    mode: 'oracle',
    reason: 'unavailable Other',
    decision: { result: { name: 'Enabled_Other' } },
  });
});

test('a partial move reaches a cover but earns no joint step or branch witness', async () => {
  const x = waiting();
  x.steps.Other.when = 'A_Sync \\in A_pending';
  x.steps.Other.advance.A = 'A!Request(A_Sync)';
  x.steps.Other.branches = { Both: 'TRUE' };
  x.covers = { Accepted: 'B_pending # {}' };
  const r = await compare(x);
  expect(r.mode).toBe('oracle');
  expect(r.reason).toBe('missing witness');
  expect(r.decision.coverage.reached).toContain('cover:Accepted');
  expect(r.decision.coverage.missing).toEqual(['step:Other', 'branch:Other:Both']);
});

function changed(file, from, to, run) {
  const read = specs.read;
  const spy = vi.spyOn(specs, 'read').mockImplementation(path => {
    const source = read(path);
    return path.endsWith('/' + file) ? source.replace(from, to) : source;
  });
  try {
    return run();
  } finally {
    spy.mockRestore();
  }
}

test('a failed participant action property is confirmed on the full product', async () => {
  const x = integrationExamples().streamTasks;
  const result = await changed(
    'SchedulerContractChecked.tla',
    '[][TieOrderedStarts]_vars',
    '[][FALSE]_vars',
    () => compare(x),
  );
  expect(result).toMatchObject({
    mode: 'oracle',
    decision: { result: { status: 'action-property', name: 'S!StartsInTieOrder' } },
  });
  expect(result.reason).toMatch(/participant S/);
});

test('a private counterexample excluded by the other sender gives no joint failure', async () => {
  const x = broadcast(2);
  delete x.sameHistory;
  delete x.steps.Broadcast.branches.Deferred;
  x.steps.Broadcast.advance.A = 'A!Request(A_Sync)';
  const result = await changed(
    'LaneSelection.tla',
    /pending # Deferred .*/,
    'pending = {} \\/ Sync \\in pending',
    () => compare(x),
  );
  expect(result).toMatchObject({ mode: 'oracle', decision: { pass: true } });
  expect(result.reason).toMatch(/participant B/);
});

test('a joint temporal assertion requires the full product even with a fair service', async () => {
  const x = waiting();
  x.properties = { NeverSelected: '[](A_selected = {})' };
  expect(await compare(x)).toMatchObject({
    mode: 'oracle',
    reason: 'joint temporal formula',
    decision: { pass: false, result: { name: 'NeverSelected' } },
  });
});

test('the typed graph retains distinct action labels and all explicit self-loops', async () => {
  const x = waiting();
  x.steps.Other.advance.B = true;
  x.steps.Other.branches = { Sync: "B_Sync \\in B_pending'" };
  const r = await compare(x);
  expect(r.mode).toBe('seam');
  expect(r.participants.B).toMatchObject({ states: 64, transitions: 448, loops: 96 });
  expect(r.decision.coverage.reached).toContain('branch:Other:Sync');
});

test('an alias may acquire the inner action name while a conjunction keeps the wrapper', async () => {
  const labels = [];
  const result = await typedCheck({
    source: `---- MODULE Outer ----
VARIABLE A_x
A == INSTANCE Inner WITH x <- A_x
Go == A!Next
Guarded == A!Next /\\ TRUE
Next == Go \\/ Guarded
Init == A_x = TRUE
====`,
    config: 'INIT Init\nNEXT Next\n',
    loadModule: name =>
      name === 'Inner'
        ? `---- MODULE Inner ----
VARIABLE x
Next == x' = ~x
====`
        : undefined,
    stateGraph: {
      addInitialState() {},
      addStep(s, t, a) {
        labels.push(a.name);
      },
    },
  });
  expect(result.status).toBe('success');
  expect(new Set(labels)).toEqual(new Set(['A!Next', 'Guarded']));
});

test.each([
  ['states', 2, 'participant state limit'],
  ['transitions', 3, 'participant transition limit'],
])(
  'the %s cap interrupts extraction and returns the oracle verdict',
  async (field, limit, reason) => {
    const p = buildIntegration(waiting());
    let accepted = 0;
    const run = vi.fn(({ stateGraph, ...input }) =>
      typedCheck({
        ...input,
        stateGraph: {
          ...stateGraph,
          addStep(...args) {
            stateGraph.addStep(...args);
            accepted++;
          },
        },
      }),
    );
    const result = await compareSeam(p, undefined, {
      limits: { states: 100, transitions: 1000, [field]: limit },
      run,
    });
    expect(result).toMatchObject({
      mode: 'oracle',
      reason,
      participants: {},
      decision: { pass: true },
    });
    expect(run).toHaveBeenCalledTimes(1);
    expect(accepted).toBe(field === 'states' ? 1 : limit);
  },
);

test.each([
  ['partial graph', (s, t, a, visit) => {}, 'incomplete participant graph'],
  ['lost action', (s, t, a, visit) => visit(s, t, undefined), 'unknown local action'],
  ['expanded alias', (s, t, a, visit) => visit(s, t, { name: 'A!Next' }), 'unknown local action'],
  [
    'fingerprint collision',
    (s, t, a, visit) => visit(s, { ...t, fingerprint: s.fingerprint }, a),
    'fingerprint collision',
  ],
  [
    'inconsistent fingerprint',
    (s, t, a, visit) => visit({ ...s, fingerprint: s.fingerprint + 1n }, t, a),
    'inconsistent fingerprint',
  ],
  [
    'no observation',
    (s, t, a, visit) => visit(s, { ...t, getAlias: () => undefined }, a),
    'missing observation',
  ],
  [
    'lazy state',
    (s, t, a, visit) =>
      visit(
        s,
        { ...t, getRecord: () => ({ ...t.getRecord(), A_pending: { kind: 'LazyFunction' } }) },
        a,
      ),
    'unsupported value',
  ],
])('%s discards typed evidence', async (_, alter, reason) => {
  const run = ({ stateGraph, ...input }) =>
    typedCheck({
      ...input,
      stateGraph: {
        ...stateGraph,
        addStep(s, t, a) {
          alter(s, t, a, stateGraph.addStep);
        },
      },
    });
  const r = await compareSeam(buildIntegration(waiting()), undefined, { run });
  expect(r).toMatchObject({ mode: 'oracle', decision: { pass: true } });
  expect(r.reason).toContain(reason);
});

test.each([
  ['unfinished search', async input => ({ ...(await typedCheck(input)), queuedStates: 1 })],
  [
    'checker exception',
    () => {
      throw Error('no graph');
    },
  ],
])('%s restores the full product', async (_, run) => {
  const r = await compareSeam(buildIntegration(waiting()), undefined, { run });
  expect(r).toMatchObject({ mode: 'oracle', decision: { pass: true } });
});

test.each([
  'LET x == A_pending IN x = A_pending',
  '\\A c \\in A!Classes : c \\in A!Classes',
  '\\E c \\in A!Classes : c = A_Sync',
])('a binder in %s requires the full product', async predicate => {
  const x = waiting();
  x.invariants = { Bound: predicate };
  const r = await compare(x);
  expect(r).toMatchObject({ mode: 'oracle', decision: { pass: true } });
  expect(r.reason).toContain('unsupported scope');
});

test('names and primes inside string literals are data', async () => {
  const x = waiting();
  x.covers = { Literal: `A_pending # {} /\\ "B_pending'" = "B_pending'"` };
  expect(await compare(x)).toMatchObject({ mode: 'seam', decision: { pass: true } });
});

test('a mismatch in the independent self-loop count discards the graph', async () => {
  const r = await compareSeam(buildIntegration(waiting()), undefined, undefined, input => {
    const out = check(input);
    if (input.root === 'SeamGraph' && input.config.includes('NEXT SeamMoving'))
      out.result.generated++;
    return out;
  });
  expect(r).toMatchObject({
    mode: 'oracle',
    reason: 'participant A oracle mismatch',
    decision: { pass: true },
  });
});

test('a cloned public product has no private bindings to recover from its text', async () => {
  const product = buildIntegration(waiting());
  expect(Object.getOwnPropertySymbols(product)).toEqual([]);
  expect(product).not.toHaveProperty('instances');
  expect(product.profiles.A).not.toHaveProperty('operators');
  const copy = structuredClone(product);
  expect(await compareSeam(copy)).toMatchObject({
    mode: 'oracle',
    reason: 'missing participant metadata',
    decision: { pass: true },
  });
});

test('an unresolved nested operator uses its original instance and assumptions', async () => {
  const x = {
    models: { P: 'DOMEventPriority', B: 'LaneSelection' },
    steps: {
      Offer: { advance: { P: 'P!Admit("click","none")' } },
      Other: { advance: { B: 'B!Request(B_Sync)' } },
    },
    invariants: { Domain: 'P_Sync \\in P!Lane!Classes' },
  };
  expect(await compare(x)).toMatchObject({
    mode: 'oracle',
    reason: 'unresolved reference P!Lane!Classes',
    decision: { pass: true },
  });
});

test('the request filter preserves the quantified broadcast histories', async () => {
  const x = broadcast(3);
  const typed = await compare(x);
  expect(typed.mode).toBe('seam');
  for (const id of Object.keys(x.models))
    x.steps.Broadcast.advance[id] = '\\E c \\in ' + id + '!Classes : ' + id + '!Request(c)';
  const quantified = await compare(x);
  expect(quantified.mode).toBe('oracle');
  expect(quantified.reason).toContain('unsupported scope');
  expect(quantified.decision.coverage).toEqual(typed.decision.coverage);
  expect(quantified.decision.pass).toBe(true);
});

test('an initial-state limit stops before the first transition', async () => {
  let steps = 0;
  const run = ({ stateGraph, ...input }) =>
    typedCheck({
      ...input,
      stateGraph: {
        ...stateGraph,
        addStep(...args) {
          steps++;
          stateGraph.addStep(...args);
        },
      },
    });
  const r = await compareSeam(buildIntegration(integrationExamples().streamTasks), undefined, {
    limits: { states: 2, transitions: 100 },
    run,
  });
  expect(r).toMatchObject({
    mode: 'oracle',
    reason: 'participant state limit',
    decision: { pass: true },
  });
  expect(steps).toBe(0);
});

test('a limit on a later participant preserves the direct liveness trace', async () => {
  const x = waiting();
  x.steps.Other.advance.B = true;
  delete x.steps.Take.fair;
  const r = await compareSeam(buildIntegration(x), undefined, {
    limits: { states: 40, transitions: 2000 },
  });
  expect(r).toMatchObject({
    mode: 'oracle',
    reason: 'participant state limit',
    participants: { A: { states: 32 } },
    decision: { pass: false, obligations: [{ status: 'satisfied' }, { status: 'non-completion' }] },
  });
  expect(r.decision.obligations[1].result.trace.length).toBeGreaterThan(0);
});

test('the broadcast filter agrees with Request on all 448 configured LaneSelection outcomes', async () => {
  const request = broadcast(2);
  const { modules, profiles } = buildIntegration(request);
  const source = String.raw`---- MODULE Selector ----
EXTENDS LaneSelection
A_pending == pending
Agree == (${request.steps.Broadcast.advance.A}) <=> (\E c \in Classes : Request(c))
Matching == Next /\ Agree
====`;
  const config = profiles.A.configuration.replace('NEXT Next', 'NEXT Matching');
  const reference = check({
    root: 'Selector',
    modules: { Selector: source, LaneSelection: modules.LaneSelection },
    config,
  });
  expect(reference.result).toMatchObject({ status: 'ok', distinct: 64, generated: 449 });
  const typed = await typedCheck({ source, config, loadModule: name => modules[name] });
  expect(typed).toMatchObject({ status: 'success', distinctStates: 64, generatedStates: 449 });
});
