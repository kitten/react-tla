import { queueSeam } from '../../scripts/integration/benchmarks/engines.mjs';
import { seamProduct } from '../../scripts/integration/benchmarks/seam.mjs';
import { expect, test, vi } from 'vitest';
import { check } from 'everystate';
import { buildIntegration, integrationExamples } from '@0no-co/react-tla/integration';
import { checkProduct } from '../../src/integration/integration-obligations.mjs';
import { decision, reducedProduct } from '../../scripts/integration/benchmarks/reduction.mjs';
import * as specs from '../../src/checker/specs.mjs';

function checkBoth(request) {
  const product = buildIntegration(request);
  const oracle = checkProduct(product, check);
  queueSeam(product, oracle);
  const reduced = reducedProduct(product);
  expect(reduced.decision).toEqual(decision(oracle));
  return reduced;
}

function duplicate() {
  const offer = {
    when: 'phase = 0',
    advance: { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' },
    set: { phase: '1' },
  };
  return {
    models: { A: 'LaneSelection', B: 'LaneSelection' },
    state: { phase: '0' },
    steps: { Left: offer, Right: { ...offer }, Finish: { when: 'phase=1', set: { phase: '2' } } },
    terminal: 'phase = 2',
    invariants: { Both: 'A_pending = B_pending' },
  };
}

test('a missing incoming label forces direct validation even when both routes exist', () => {
  expect(checkBoth(duplicate())).toMatchObject({
    mode: 'direct',
    reason: 'missing witness',
    decision: { pass: true, coverage: { missing: [] } },
  });
});

test('history distinguishes two prefixes at the same state and has a direct witness', () => {
  const x = duplicate();
  x.sameHistory = { Route: ['step:Right', 'step:Finish'] };
  expect(checkBoth(x)).toMatchObject({ mode: 'view', decision: { pass: true } });
  x.invariants.NoRoute = '~("history:Route" \\in {JointMarks[i] : i \\in DOMAIN JointMarks})';
  const witness = checkBoth(x);
  expect(witness.mode).toBe('direct');
  expect(witness.reason).toBe('unsupported');
  expect(witness.decision.result.name).toBe('NoRoute');
  expect(witness.decision.result.trace.slice(1).map(t => t.action.name)).toEqual([
    'Step_Right',
    'Step_Finish',
  ]);
});

test('the view retains binding failures and branch labels even on identical endpoint transitions', () => {
  const x = duplicate();
  x.steps.Right.branches = { Sync: "A_Sync \\in A_pending'" };
  expect(checkBoth(x)).toMatchObject({ mode: 'view', decision: { pass: true } });
  delete x.steps.Right.branches;
  x.steps.Right.bindings = { Different: "A_pending' # B_pending'" };
  const bad = checkBoth(x);
  expect(bad).toMatchObject({
    mode: 'direct',
    attempt: { status: 'invariant', name: 'Binding_Right_Different' },
  });
  expect(bad.decision.result.trace.at(-1).action.name).toBe('Step_Right');
});

test.each(['WF', 'SF'])(
  'a %s action keeps its own target even when another step has the same effect',
  fair => {
    const x = duplicate();
    x.steps.Right.fair = fair;
    x.handoffs = { Offered: { pending: 'phase=0', response: 'phase=1', service: ['Right'] } };
    expect(checkBoth(x)).toMatchObject({ mode: 'view', decision: { pass: true } });
    delete x.steps.Right.fair;
    expect(checkBoth(x)).toMatchObject({
      mode: 'direct',
      attempt: { status: 'liveness', name: 'Response_Offered' },
      decision: {
        pass: false,
        obligations: [{ status: 'satisfied' }, { status: 'non-completion' }],
      },
    });
  },
);

test('a partial exploration cannot establish success or return an invented counterexample', () => {
  const product = buildIntegration(duplicate());
  const calls = [];
  const rerun = reducedProduct(product, input => {
    calls.push(input.config);
    const completed = check(input);
    if (calls.length === 1) completed.result.queue = 1;
    return completed;
  });
  expect(calls).toEqual([expect.stringContaining('VIEW CompactProduct'), product.config]);
  expect(rerun.mode).toBe('direct');
  expect(rerun.decision).toEqual(decision(checkProduct(product, check)));
});

test('the assumption probe stops a false nested binding before any reduced search', () => {
  const read = specs.read;
  const spy = vi.spyOn(specs, 'read').mockImplementation(path => {
    const source = read(path);
    return path.endsWith('/FlightClientContract.tla')
      ? source.replace('ASSUME MaxSlots', 'ASSUME FALSE /\\ MaxSlots')
      : source;
  });
  const execute = vi.fn();
  try {
    for (const run of [reducedProduct, seamProduct])
      expect(() => run(buildIntegration(integrationExamples().gestureFlight), execute)).toThrow(
        /Assumption .*FlightClientContract/,
      );
    expect(execute).not.toHaveBeenCalled();
  } finally {
    spy.mockRestore();
  }
});
