import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkModule } from '../../../scripts/checker.mjs';
import { fixtures } from './drive.mjs';

const assets = new URL('./', import.meta.url);
const fields = ['op', 'p1', 'p2', 'r0', 'r1', 'r2', 'c0', 'c1', 'c2', 'fiber', 'value', 'read0', 'read1', 'read2', 'rev0', 'rev1', 'rev2'];
const blank = {
  op: 'commit', p1: 0, p2: 0, r0: 'plain', r1: 'plain', r2: 'plain', c0: 'a', c1: 'a', c2: 'a',
  fiber: 0, value: 0, read0: 0, read1: 0, read2: 0, rev0: false, rev1: false, rev2: false,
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
    '---- MODULE ContextObservation ----',
    'EXTENDS Sequences',
    `Steps == ${tla(steps.map(normalize))}`,
    'Goal == Len(Steps)',
    '====',
    '',
  ].join('\n');
}

export function checkFixture(steps) {
  const scratch = mkdtempSync(join(tmpdir(), 'react-tla-context-'));
  try {
    for (const file of ['Context.tla', 'TraceContext.tla']) {
      cpSync(new URL(file, assets), join(scratch, file));
    }
    writeFileSync(join(scratch, 'ContextObservation.tla'), observation(steps));
    cpSync(new URL('TraceContext.trace.cfg', assets), join(scratch, 'Trace.cfg'));
    const { status, output } = checkModule('TraceContext.tla', 'Trace.cfg', scratch);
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
