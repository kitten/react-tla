import { describe, expect, test } from 'vitest';
import { failureReport, headline, modelVerdict, mutantVerdict, pool, stateCounts } from './check-report.mjs';

const pass = [
  'Progress(113) at 2026-12-10 07:01:34: 1,151,088 states generated, 534,408 distinct states found, 0 states left on queue.',
  'Model checking completed. No error has been found.',
  '1151088 states generated, 534408 distinct states found, 0 states left on queue.',
].join('\n');

describe('verdicts', () => {
  test('a model passes only on exit 0 with the no-error line', () => {
    expect(modelVerdict({ status: 0, output: pass }).pass).toBe(true);
    expect(modelVerdict({ status: 0, output: 'Finished' }).pass).toBe(false);
    expect(modelVerdict({ status: 12, output: pass }).pass).toBe(false);
  });

  test('a mutant passes only on a nonzero exit naming its property', () => {
    const output = 'Error: Invariant SafeWake is violated.\n9 states generated, 4 distinct states found';
    expect(mutantVerdict({ status: 12, output }, 'SafeWake', 'INVARIANT').pass).toBe(true);
    expect(mutantVerdict({ status: 12, output }, 'Safe', 'INVARIANT').pass).toBe(false);
    expect(mutantVerdict({ status: 0, output }, 'SafeWake', 'INVARIANT').pass).toBe(false);
    expect(mutantVerdict({ status: 12, output }, 'Other', 'INVARIANT').expected).toMatch(/Other/);
  });

  test('an unnamed property violation counts only for a PROPERTY section', () => {
    const output = 'Error: Temporal properties were violated.';
    expect(mutantVerdict({ status: 13, output }, 'Live', 'PROPERTY').pass).toBe(true);
    expect(mutantVerdict({ status: 13, output }, 'Live', 'INVARIANT').pass).toBe(false);
  });
});

describe('output', () => {
  test('state counts come from the last counts line', () => {
    expect(stateCounts(pass)).toEqual({ generated: 1151088, distinct: 534408 });
    expect(stateCounts('Progress(3): 1,234 states generated, 56 distinct states found')).toEqual({ generated: 1234, distinct: 56 });
    expect(stateCounts('Parse error')).toEqual({});
  });

  test('the headline is the first error line', () => {
    expect(headline('a\nError: Invariant X is violated.\nError: second')).toBe('Error: Invariant X is violated.');
    expect(headline('a\nlast\n\n')).toBe('last');
    expect(headline('')).toBe('(no output)');
  });

  test('a failure report states the expectation, the result, a rerun command and the output', () => {
    const report = failureReport({ label: 'm against M', key: 'l4/x.mutants.mjs:m', expected: 'a violation of P' },
      { status: 0, output: pass, seconds: 2 });
    expect(report.split('\n').slice(0, 5)).toEqual([
      'FAIL m against M',
      '  key: l4/x.mutants.mjs:m',
      '  expected: a violation of P',
      '  got: exit 0, 1151088 generated, 534408 distinct, 2.0s; 1151088 states generated, 534408 distinct states found, 0 states left on queue.',
      "  rerun: node scripts/check.mjs --only 'l4/x.mutants.mjs:m' --timings",
    ]);
    expect(report).toContain('No error has been found');
  });

  test('a checker that cannot start is reported with its error', () => {
    const report = failureReport({ label: 'M', key: 'M.cfg', expected: 'x' }, { error: new Error('spawn ENOENT') });
    expect(report).toContain('got: exit -; Error: spawn ENOENT');
  });
});

describe('pool', () => {
  test('reports each item as it finishes and keeps going after a throw', async () => {
    const gates = new Map();
    const events = [];
    const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
    const run = pool(['slow', 'bad', 'fast'], 2, async (name) => {
      if (name === 'bad') throw new Error('boom');
      await new Promise((resolve) => gates.set(name, resolve));
      return { name };
    }, (name, result) => events.push(result.error?.message ?? result.name));
    await tick();
    expect(events).toEqual(['boom']);
    gates.get('fast')();
    await tick();
    expect(events).toEqual(['boom', 'fast']);
    gates.get('slow')();
    await run;
    expect(events).toEqual(['boom', 'fast', 'slow']);
  });
});
