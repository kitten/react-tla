import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkModule } from '../../../scripts/checker.mjs';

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
