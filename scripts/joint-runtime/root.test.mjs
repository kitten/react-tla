import { expect, test } from 'vitest';
import { captureRoot } from './root-capture.mjs';
import { expectAbsent, expectWitness, traceVerifier } from './verify.mjs';

const verify = traceVerifier('composition-root/RootComposition', 'RootRuntimeTrace', `CONSTANTS
Word <- ReplaceWord
MaxAttempts = 2
StoreValue = 0`);

for (const source of ['main', 'release']) {
  const inspect = source === 'main';
  test(`${source} matches both keyed root publications and their attachment windows`, () => {
    const { version, rows } = captureRoot(source);
    expect(version).toBe(inspect ? '19.3.0' : '19.3.1');
    expectWitness(verify(rows, inspect));

    const replacement = rows.findIndex(row => row[0] === 'publish' && row[1][1] === 'b');
    expectWitness(verify(rows.slice(0, replacement + 1), inspect, 'PrefixAbsent'), 'PrefixAbsent');

    const earlyAttach = structuredClone(rows);
    earlyAttach[replacement][2] = ['b'];
    expectAbsent(verify(earlyAttach, inspect));

    const wrongFrame = structuredClone(rows);
    wrongFrame.find(row => row[0] === 'claim' && row[3][1] === 'b')[3] = [2, 'a'];
    expectAbsent(verify(wrongFrame, inspect));
  }, 20_000);
}
