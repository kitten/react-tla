import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkModule } from '../../../src/checker/checker.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkOffers, project } from './conformance.mjs';
import { fixtures } from './drive.mjs';

test('a caller at zero explorer bounds can offer a deep fault and a fresh value', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'rtla-error-boundaries-caller-'));
  try {
    cpSync(new URL('ErrorBoundariesContract.tla', import.meta.url), join(scratch, 'ErrorBoundariesContract.tla'));
    writeFileSync(join(scratch, 'Caller.tla'), String.raw`---- MODULE Caller ----
EXTENDS ErrorBoundariesContract
FaultWitness == Event("fault",
  <<<<"plain", "throws", "plain", "throws", "handles">>, <<<<"fallback", 5>>>>, <<"caught", 5>>>>)
ResetWitness == Event("reset", <<TRUE, <<"fallback", 5>>, 327, <<"child", 327>>, <<>>>>)
Cycle ==
  CASE observation = FaultWitness -> Offer(ResetWitness)
    [] OTHER -> Offer(FaultWitness)
====`);
    writeFileSync(join(scratch, 'Caller.cfg'),
      'CONSTANTS MaxDepth = 0\nValues = {}\nINIT Init\nNEXT Cycle\nCHECK_DEADLOCK TRUE\n');
    const { status, output } = checkModule('Caller.tla', 'Caller.cfg', scratch);
    expect(status, output).toBe(0);
    expect(output).toContain('3 distinct states found');
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test('each offered error observation must hold even when another offer is valid', () => {
  const fault = ['fault', [['plain', 'throws', 'handles'], [['fallback', 3]], ['caught', 3]]];
  const recovery = ['recovered', [327, [['child', 327]], ['recoverable', 0]]];
  expect(() => checkOffers([fault, recovery])).not.toThrow();
  const badRecovery = ['recovered', [327, [['child', 327]], ['caught', 3]]];
  expect(() => checkOffers([fault, badRecovery])).toThrow(/Agrees is violated|invariant of Agrees is equal to FALSE/);
});

test('a report after the settled view cannot escape replay', async () => {
  const fixture = fixtures.find(({ id }) => id === 'uncaught-and-remount');
  const variant = { source: 'release', mode: 'production', hostMode: 'persistence' };
  const { trace } = await run({ ...variant, leaf: 'error-boundaries', fixture });
  const report = trace.find(e => e.event === 'host:error-boundaries' && e.op === 'report');
  expect(project(fixture, trace, variant)).toHaveLength(fixture.steps.length);
  expect(() => project(fixture, [...trace, { ...report, seq: trace.at(-1).seq + 1 }], variant))
    .toThrow(/outside a step window/);
});
