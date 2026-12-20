import { compareSeam, instrumentNext } from '../../scripts/integration/benchmarks/engines.mjs';
import { expect, test } from 'vitest';
import { check } from 'everystate';
import { check as typedCheck } from 'tla-ts';
import { buildIntegration, checkIntegration, integrationExamples } from '@0no-co/react-tla/integration';
import { checkProduct } from '../../src/integration/integration-obligations.mjs';
import { hasNative, nativeCheck } from '../../scripts/integration/benchmarks/native.mjs';
import { seamProduct } from '../../scripts/integration/benchmarks/seam.mjs';

function captureSetupError(run) {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw Error('Expected direct setup to fail');
}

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

test('public callers cannot replace the checker, extractor or caps', async () => {
  let calls = 0;
  function forbidden() {
    calls++;
    throw Error('unexpected override');
  }
  const result = await checkIntegration(request(), forbidden, {
    run: forbidden,
    limits: { states: 0, transitions: 0 },
  });
  expect(result.evidence.execution).toBe('seam');
  expect(calls).toBe(0);
});

for (const [runtime, execute] of [
  ['WASM', input => check(input)],
  ...(hasNative ? [['native', nativeCheck]] : []),
]) {
  function publicRun(x, hooks = {}) {
    instrumentNext({ execute, ...hooks });
    return checkIntegration(x);
  }

  test.each(['INIT', 'NEXT', 'SPECIFICATION', 'VIEW', 'ALIAS', 'SYMMETRY'])(
    runtime + ' preserves the configuration diagnostic for an invariant named %s',
    async name => {
      const { streamTasks: x } = integrationExamples();
      x.invariants[name] = 'TRUE';
      const product = buildIntegration(x);
      const message = 'Expected an identifier after ' + name;
      if (runtime === 'WASM') {
        const error = captureSetupError(() => checkProduct(product, execute));
        expect(error.exit).toBe(151);
        expect(error.message).toContain(message);
        await expect(publicRun(x)).rejects.toMatchObject({
          exit: error.exit,
          message: error.message,
        });
      } else {
        const direct = checkProduct(product, execute);
        expect(direct.result).toMatchObject({ status: 'setup-error', exit: 151 });
        expect(direct.result.message).toContain(message);
        expect(await publicRun(x)).toEqual(direct);
      }
    },
  );

  test.each([
    ['terminal', 'TRUE \\/ (1 + 2147483647 = 0)', /Overflow/],
    ['local terminal', 'TRUE \\/ (Cardinality(A_pending) + 2147483647 = 0)', /Overflow/],
    ['when', '~done /\\ (TRUE \\/ (num = FALSE))', /equality/],
    ['initial', '~done /\\ (TRUE \\/ (num = FALSE))', /equality/],
  ])(runtime + ' does not skip the failing disjunct in %s', async (kind, formula, diagnostic) => {
    const x = kind === 'terminal' ? integrationExamples().streamTasks : request();
    if (kind === 'when') x.steps.Offer.when = formula;
    else if (kind === 'initial') x.initial = formula;
    else x.terminal = formula;
    const direct = checkProduct(buildIntegration(x), execute);
    expect(direct.result.status).toBe('error');
    expect(direct.result.message).toMatch(diagnostic);
    expect(await publicRun(x)).toEqual(direct);
  });

  test(runtime + ' uses validated seam evidence before combined and direct fallback', async () => {
    const x = request('A_pending = B_pending');
    x.budgetStops = { Lost: 'done /\\ B_pending = {}' };
    const good = await publicRun(x);
    expect(good.evidence.seam.root.configHash).toBe(good.evidence.inputs.configHash);
    expect(good).toMatchObject({
      pass: true,
      evidence: {
        execution: 'seam',
        seam: { extractor: { engine: 'tla-ts', version: '0.0.22' }, graphs: { A: {}, B: {} } },
      },
      obligations: [{ status: 'satisfied' }],
    });
    const limited = { options: { limits: { states: 1, transitions: 10 } } };
    const combined = await publicRun(x, limited);
    expect(combined).toMatchObject({ pass: true, evidence: { execution: 'combined' } });
    expect(combined.evidence).not.toHaveProperty('seam');
    expect(combined.evidence.sha256).not.toBe(good.evidence.sha256);
    expect(combined.evidence.config).toBe(good.evidence.config);
    x.budgetStops.Lost = 'done';
    const failed = await publicRun(x, limited);
    expect(failed).toEqual(checkProduct(buildIntegration(x), execute));
    expect(failed.evidence.execution).toBe('direct');
    expect(failed.obligations[0].result.trace.length).toBeGreaterThan(1);
  });

  test(runtime + ' retries an extraction error or a binder with combined checks', async () => {
    const x = request();
    x.budgetStops = { Max: 'FALSE' };
    let calls = 0;
    const report = await publicRun(x, {
      options: {
        run: () => {
          calls++;
          throw Error('extraction failed');
        },
      },
    });
    expect(calls).toBe(1);
    expect(report.evidence.execution).toBe('combined');
    x.invariants.Safe = 'LET v == A_pending IN v = B_pending';
    expect(await publicRun(x)).toMatchObject({ pass: true, evidence: { execution: 'combined' } });
  });

  const compare = (p, options) => compareSeam(p, checkProduct(p, execute), options, execute);
  test.each(['num', 'Cardinality(A_pending)'])(
    runtime + ' preserves overflow in %s',
    async term => {
      const x = request('(' + term + ' + 2147483647) > 1');
      const direct = checkProduct(buildIntegration(x), execute);
      expect(direct.result.message).toMatch(/Overflow/);
      expect(await publicRun(x)).toEqual(direct);
      x.invariants.Safe = '(' + term + ' + 2147483646) > 1';
      expect(await publicRun(x)).toMatchObject({ pass: true, evidence: { execution: 'seam' } });
    },
  );

  test(runtime + ' stops at the public initial callback cap', async () => {
    let accepted = 0;
    const run = ({ stateGraph, ...input }) =>
      typedCheck({
        ...input,
        stateGraph: {
          ...stateGraph,
          addInitialState(s) {
            for (let i = 0; i < 5001; i++) {
              stateGraph.addInitialState(s);
              accepted++;
            }
          },
        },
      });
    const x = request();
    const result = await publicRun(x, { options: { run } });
    expect(accepted).toBe(5000);
    expect(result).toEqual(checkProduct(buildIntegration(x), execute));
  });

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
    expect(await publicRun(request(formula))).toEqual(direct);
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
      changed = 0;
      expect(await publicRun(x, { options: { run } })).toEqual(checkProduct(p, execute));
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
      function edit(built) {
        built.modules.Integration = built.modules.Integration.replace(
          'Safe == (TRUE)',
          'Safe == (~done)',
        );
      }
      edit(p);
      expect(await publicRun(request(), { edit })).toEqual(checkProduct(p, execute));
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
      await expect(publicRun(p.evidence.request)).rejects.toThrow(message);
    } else {
      const direct = checkProduct(p, execute);
      expect(direct.result.message).toMatch(message);
      expect(await publicRun(p.evidence.request)).toEqual(direct);
      expect(await compareSeam(p, direct, undefined, execute)).toMatchObject({
        mode: 'oracle',
        decision: { pass: false, result: { status: 'setup-error', exit: 150 } },
      });
    }
  });
}
