import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkModule } from '../../../scripts/checker.mjs';
import { fixtures, replay } from './drive.mjs';

const dir = fileURLToPath(new URL('./', import.meta.url));
const trace = readFileSync(new URL('./TraceCommitPhase.tla', import.meta.url), 'utf8');
const required = [
  'happy-layout',
  'passive-scheduled-not-run',
  'passive-flush-before-second-mutation',
  'stop-before-layout',
];

for (const id of required) {
  if (!fixtures.some((fixture) => fixture.id === id)) throw new Error(`Missing fixture ${id}`);
  if (!trace.includes(`"${id}"`)) throw new Error(`Trace omits ${id}`);
}

for (const fixture of fixtures) {
  const actual = replay(fixture);
  for (const [key, value] of Object.entries(fixture.expect)) {
    if (actual[key] !== value) throw new Error(`${fixture.id} ${key}: saw ${String(actual[key])}`);
  }
  console.log(`PASS ${fixture.id}`);
}

const configs = [
  ['CommitPhase.tla', 'CommitPhase.cfg'],
  ['CommitPhaseContract.tla', 'CommitPhaseContract.cfg'],
  ['CommitPhaseRefinement.tla', 'CommitPhaseRefinement.cfg'],
  ['TraceCommitPhase.tla', 'TraceCommitPhase.cfg'],
];

for (const [tla, cfg] of configs) {
  const result = checkModule(tla, cfg, dir);
  if (result.status !== 0 || !result.output.includes('No error has been found')) {
    throw new Error(`${tla}\n${result.output}`);
  }
  const distinct = [...result.output.matchAll(/(\d+) distinct states found/g)].at(-1);
  console.log(`PASS ${tla}${distinct ? ` ${distinct[1]} distinct states` : ''}`);
}
