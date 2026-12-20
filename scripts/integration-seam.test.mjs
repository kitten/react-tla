import { compareSeam } from './integration/engines.mjs';
import { expect, test, vi } from 'vitest';
import { check } from 'everystate';
import { buildIntegration, integrationExamples } from 'react-tla/integration';
import { broadcast } from './integration/workloads.mjs';
import * as specs from './specs.mjs';

const compare = request => compareSeam(buildIntegration(request));

test('indexed broadcasts preserve different deferred choices on the same join key', () => {
  const x = broadcast(3);
  x.covers.Mixed = 'A_pending # B_pending /\\ A_pending # {} /\\ B_pending # {}';
  const r = compare(x);
  expect(r.mode).toBe('seam');
  expect(r.decision.coverage.reached).toContain('history:Again');
  expect(r.decision.coverage.reached).toContain('cover:Mixed');
  x.steps.Broadcast.advance.C = 'C!Request(C_Sync)';
  const missing = compare(x);
  expect(missing.mode).toBe('oracle');
  expect(missing.decision.coverage.missing).toContain('branch:Broadcast:Deferred');
  expect(missing.decision.coverage.missing).toContain('history:Again');
});

test('the direct product witnesses both branches in order on one execution', () => {
  const x = broadcast(2);
  const result = compare(x);
  expect(result.mode).toBe('seam');
  expect(result.participants.A.classes).toBeLessThan(result.participants.A.states);
  expect(result.participants.A.classes).toBeGreaterThan(result.participants.A.initial);
  x.invariants.NoRepeat = '~("history:Again" \\in {JointMarks[i] : i \\in DOMAIN JointMarks})';
  const direct = compare(x);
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
      Offer: { when: 'A_pending = {}', advance: { A: '\\E c \\in A!Classes : A!Request(c)' } },
      Take: { when: 'A_pending # {}', advance: { A: 'A!Select(A_pending, {})' }, fair: 'WF' },
      Other: { advance: { B: 'B!Request(B_Sync)' } },
    },
    handoffs: {
      Receipt: { pending: 'A_pending # {}', response: 'A_pending = {}', service: ['Take'] },
    },
  };
}

test('two pending states require different service despite identical observations', () => {
  const x = waiting();
  expect(compare(x)).toMatchObject({ mode: 'seam', decision: { pass: true } });
  x.steps.Take.advance.A = 'A!Select({A_Sync},{})';
  const bad = compare(x);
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

test('withdrawn fairness, budget exhaustion and downstream failure require direct evidence', () => {
  const x = waiting();
  delete x.steps.Take.fair;
  expect(compare(x)).toMatchObject({
    mode: 'oracle',
    reason: 'unproved progress Receipt',
    decision: {
      obligations: [{ status: 'satisfied' }, { status: 'non-completion' }],
    },
  });
  x.steps.Take.fair = 'SF';
  expect(compare(x).mode).toBe('seam');
  x.budgetStops = { Limit: 'A_Sync \\in A_selected' };
  expect(compare(x)).toMatchObject({
    mode: 'oracle',
    reason: 'budget Limit',
    decision: {
      obligations: [{ status: 'satisfied' }, { status: 'satisfied' }, { status: 'budget-stop' }],
    },
  });
  delete x.budgetStops;
  x.invariants = { NoSync: 'A_Sync \\notin A_selected' };
  expect(compare(x)).toMatchObject({
    mode: 'oracle',
    reason: 'invariant NoSync',
    decision: { result: { name: 'NoSync' } },
  });
});

test('fair service cannot be inferred from one successful outcome', () => {
  const x = waiting();
  x.steps.Take.advance.A = 'A!Select(A_pending,{}) \\/ A!Request(A_Sync)';
  const r = compare(x);
  expect(r.mode).toBe('oracle');
  expect(r.reason).toMatch(/unproved progress/);
});

test('a repeated request that only stutters cannot establish availability', () => {
  const x = waiting();
  x.steps.Other.enabledWhen = 'TRUE';
  expect(compare(x)).toMatchObject({
    mode: 'oracle',
    reason: 'unavailable Other',
    decision: { result: { name: 'Enabled_Other' } },
  });
});

test('a partial move reaches a cover but earns no joint step or branch witness', () => {
  const x = waiting();
  x.steps.Other.when = 'A_Sync \\in A_pending';
  x.steps.Other.advance.A = 'A!Request(A_Sync)';
  x.steps.Other.branches = { Both: 'TRUE' };
  x.covers = { Accepted: 'B_pending # {}' };
  const r = compare(x);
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

test('a failed participant action property is confirmed on the full product', () => {
  const x = integrationExamples().streamTasks;
  const result = changed(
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

test('a private counterexample excluded by the other sender gives no joint failure', () => {
  const x = broadcast(2);
  delete x.sameHistory;
  delete x.steps.Broadcast.branches.Deferred;
  x.steps.Broadcast.advance.A = 'A!Request(A_Sync)';
  const result = changed(
    'LaneSelection.tla',
    /pending # Deferred .*/,
    'pending = {} \\/ Sync \\in pending',
    () => compare(x),
  );
  expect(result).toMatchObject({ mode: 'oracle', decision: { pass: true } });
  expect(result.reason).toMatch(/participant B/);
});

test.each([
  [
    'partial graph',
    out => {
      const edge = out.graph.edges.find(e => !e.actions.includes('SeamIdle'));
      out.graph.edges.splice(out.graph.edges.indexOf(edge), 1);
    },
    'missing edge polarity',
  ],
  ['unfinished search', out => (out.result.queue = 1), 'participant A ok'],
  ['missing export', out => delete out.graph, 'participant A ok'],
  [
    'checker exception',
    () => {
      throw Error('no graph');
    },
    'participant checker error',
  ],
])('%s discards all local evidence', (_, alter, reason) => {
  const p = buildIntegration(waiting());
  const r = compareSeam(p, undefined, input => {
    const out = check(input);
    if (input.root === 'SeamGraph') alter(out);
    return out;
  });
  expect(r).toMatchObject({
    mode: 'oracle',
    reason,
    decision: { pass: true },
  });
});

test('a joint temporal assertion requires the full product even with a fair service', () => {
  const x = waiting();
  x.properties = { NeverSelected: '[](A_selected = {})' };
  expect(compare(x)).toMatchObject({
    mode: 'oracle',
    reason: 'joint temporal formula',
    decision: { pass: false, result: { name: 'NeverSelected' } },
  });
});
