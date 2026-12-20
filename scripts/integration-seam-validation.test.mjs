import { expect, test } from 'vitest';
import { check } from 'everystate';
import { check as typedCheck } from 'tla-ts';
import { buildIntegration } from 'react-tla/integration';
import { checkProduct } from '../public/integration-obligations.mjs';
import { compareSeam } from './integration/engines.mjs';
import { hasNative, nativeCheck } from './integration/native.mjs';
import { seamProduct } from './integration/seam.mjs';

function request(formula = 'TRUE') {
  return {
    models: { A: 'LaneSelection', B: 'LaneSelection' },
    state: { done: 'FALSE', num: '1' },
    steps: {
      Offer: {
        when: '~done',
        advance: { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' },
        set: { done: 'TRUE' },
      },
    },
    terminal: 'done',
    invariants: { Safe: formula },
  };
}

for (const [runtime, execute] of [
  ['WASM', input => check(input)],
  ...(hasNative ? [['native', nativeCheck]] : []),
]) {
  const compare = (p, options) => compareSeam(p, checkProduct(p, execute), options, execute);
  test.each([
    'done # num',
    'A_pending # num',
    '~(A_pending \\in {done,num})',
    'A_pending \\notin {done,num}',
    '~(done = num)',
  ])(runtime + ' defers incompatible comparison %s to Everystate', async formula => {
    const p = buildIntegration(request(formula));
    const direct = checkProduct(p, execute);
    expect(direct.result.message).toMatch(/equality/);
    expect(await compareSeam(p, direct, undefined, execute)).toMatchObject({
      mode: 'oracle',
      reason: 'incompatible comparison',
      decision: { pass: false, result: { status: 'error', exit: 75 } },
    });
  });

  test(
    runtime + ' detects four relabelled deferred outcomes despite identical graph totals',
    async () => {
      const x = request('TRUE');
      x.invariants = { NoDeferred: 'A_pending \\cap A_Deferred = {}' };
      x.steps.Offer.advance.A = "A_pending \\subseteq A_pending'";
      x.steps.Other = { when: 'A_pending = {A_Sync}', advance: { A: 'A!Select({A_Sync},{})' } };
      const p = buildIntegration(x);
      let changed = 0;
      const run = ({ stateGraph, ...input }) =>
        typedCheck({
          ...input,
          stateGraph: {
            ...stateGraph,
            addStep(s, t, a) {
              if (
                a.name === 'SeamMove0' &&
                s.getRecord().A_pending?.elements.length === 0 &&
                t.getRecord().A_pending.elements[0]?.name !== 'sync'
              ) {
                changed++;
                a = { ...a, name: 'SeamMove1' };
              }
              stateGraph.addStep(s, t, a);
            },
          },
        });
      const r = await compare(p, { run });
      expect(changed).toBe(4);
      expect(r).toMatchObject({
        mode: 'oracle',
        reason: 'participant A oracle mismatch',
        decision: { pass: false, result: { status: 'invariant', name: 'NoDeferred' } },
      });
    },
  );

  test.each(['cold', 'warm'])(
    runtime + ' rejects %s metadata after editing Integration in place',
    async phase => {
      const p = buildIntegration(request());
      if (phase === 'warm') expect((await compare(p)).mode).toBe('seam');
      p.modules.Integration = p.modules.Integration.replace('Safe == (TRUE)', 'Safe == (~done)');
      expect(p.modules.Integration).toContain('Safe == (~done)');
      expect(await compare(p)).toMatchObject({
        mode: 'oracle',
        reason: 'changed product',
        decision: { pass: false, result: { status: 'invariant', name: 'Safe' } },
      });
    },
  );

  test(runtime + ' invalidates edited participant sources and configurations', async () => {
    for (const mutate of [
      p => (p.modules.LaneSelection += '\n'),
      p => (p.config += '\n'),
      p => (p.evidence.request.invariants.Safe = 'FALSE'),
      p => (p.runs[0].config += '\n'),
    ]) {
      const x = request();
      x.budgetStops = { Lost: 'FALSE' };
      const p = buildIntegration(x);
      mutate(p);
      expect(await compare(p)).toMatchObject({
        mode: 'oracle',
        reason: 'changed product',
        decision: { pass: true },
      });
    }
  });

  test(runtime + ' preserves the original reserved declaration error', async () => {
    const p = buildIntegration({ ...request(), invariants: { TRUE: 'TRUE' } });
    const message = /Expected a definition or declaration but found 'TRUE'.*module Integration/;
    if (runtime === 'WASM') {
      expect(() => checkProduct(p, execute)).toThrow(message);
      await expect(seamProduct(p, execute)).rejects.toThrow(message);
    } else {
      const direct = checkProduct(p, execute);
      expect(direct.result.message).toMatch(message);
      expect(await compareSeam(p, direct, undefined, execute)).toMatchObject({
        mode: 'oracle',
        decision: { pass: false, result: { status: 'setup-error', exit: 150 } },
      });
    }
  });
}
