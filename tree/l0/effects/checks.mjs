import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkModule } from '../../../scripts/checker.mjs';
import { fixtures } from './drive.mjs';

const assets = new URL('./', import.meta.url);
const fields = ['op', 'k0', 'k1', 'k2', 'd0', 'd1', 'd2', 'e0', 'e1', 'e2', 'e3', 'e4', 'e5'];
const blank = {
  op: 'passive', k0: 'none', k1: 'none', k2: 'none', d0: 0, d1: 0, d2: 0,
  e0: 0, e1: 0, e2: 0, e3: 0, e4: 0, e5: 0,
};

function tla(value) {
  if (Array.isArray(value)) return `<<${value.map(tla).join(', ')}>>`;
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
  if (typeof value === 'string') return JSON.stringify(value);
  return `[${Object.entries(value).map(([name, entry]) => `${name} |-> ${tla(entry)}`).join(', ')}]`;
}

export function normalize(step) {
  const record = { ...blank, ...step };
  return Object.fromEntries(fields.map((name) => [name, record[name]]));
}

export function observation(steps) {
  return [
    '---- MODULE EffectsObservation ----',
    'EXTENDS Sequences',
    `Steps == ${tla(steps.map(normalize))}`,
    'Goal == Len(Steps)',
    '====',
    '',
  ].join('\n');
}

export function checkFixture(steps) {
  const scratch = mkdtempSync(join(tmpdir(), 'react-tla-effects-'));
  try {
    for (const file of ['Effects.tla', 'TraceEffects.tla']) {
      cpSync(new URL(file, assets), join(scratch, file));
    }
    writeFileSync(join(scratch, 'EffectsObservation.tla'), observation(steps));
    cpSync(new URL('TraceEffects.trace.cfg', assets), join(scratch, 'Trace.cfg'));
    const { status, output } = checkModule('TraceEffects.tla', 'Trace.cfg', scratch);
    if (/Invariant WellTyped is violated/.test(output)) {
      throw new Error(`Trace was not well typed:\n${output}`);
    }
    const accepted = status !== 0 && /Invariant NeverAccepted is violated/.test(output);
    return { accepted, output };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

const main = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (main) {
  let failed = 0;
  for (const fixture of fixtures) {
    const { accepted, output } = checkFixture(fixture.steps);
    if (!accepted) {
      failed += 1;
      console.error(`FAIL ${fixture.id}\n${output}`);
    } else {
      const states = output.match(/(\d+) states generated/)?.[1] ?? '?';
      console.log(`PASS ${fixture.id} (${states} states, NeverAccepted violated)`);
    }
  }
  if (failed) process.exitCode = 1;
}
