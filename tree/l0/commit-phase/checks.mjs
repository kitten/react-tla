import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModule } from '../../../src/checker/checker.mjs';
import mutants from './commitPhase.mutants.mjs';
import { fixtures, replay } from './drive.mjs';
import { commitWord } from './generated.mjs';
import { checkCommitScript, checkCommitTrace, commitOutsideBound } from './host-trace.mjs';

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
  ['CommitPhaseContractChecked.tla', 'CommitPhaseContractChecked.cfg'],
  ['CommitPhaseContractChecked.tla', 'CommitPhaseContractChecked.alt.cfg'],
  ['CommitPhaseContractCaller.tla', 'CommitPhaseContractCaller.cfg'],
  ['CommitPhaseRefinement.tla', 'CommitPhaseRefinement.cfg'],
  ['TraceCommitPhase.tla', 'TraceCommitPhase.cfg'],
];

for (const [tla, cfg] of configs) {
  const result = checkModule(tla, cfg, dir);
  if (result.status !== 0 || !result.output.includes('No error has been found')) {
    throw new Error(`${tla}\n${result.output}`);
  }
  const distinct = [...result.output.matchAll(/(\d+) distinct states found/g)].at(-1);
  console.log(`PASS ${cfg}${distinct ? ` ${distinct[1]} distinct states` : ''}`);
}

const scratch = mkdtempSync(join(tmpdir(), 'react-tla-commit-bound-'));
try {
  cpSync(dir, scratch, { recursive: true });
  const mutant = mutants.find(({ property }) => property === 'CommitBoundRespected');
  const file = join(scratch, mutant.file);
  const source = readFileSync(file, 'utf8');
  assert.equal(source.split(mutant.find).length, 2);
  writeFileSync(file, source.replace(mutant.find, mutant.replace));
  const primary = checkModule(mutant.file, 'CommitPhaseContractChecked.cfg', scratch);
  assert.equal(primary.status, 0, primary.output);
  const alternate = checkModule(mutant.file, mutant.config, scratch);
  assert.notEqual(alternate.status, 0);
  assert.match(alternate.output, /Invariant CommitBoundRespected is violated/);
  console.log('PASS alternate bound rejects a hard-coded primary cap');
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

const full = ['prepare', 'snapshot', 'mutation', 'reset', 'layout', 'passive'];
const accepted = async (phases, options) => (await checkCommitTrace(phases, options)).accepted;
assert.equal(await accepted(full), true);
for (let length = 0; length < full.length; length++) {
  assert.equal(await accepted(full.slice(0, length)), false, `prefix length ${length}`);
}
assert.equal(await accepted(full.slice(0, 3), { endAt: 'mutation' }), true);
assert.equal(await accepted(full.slice(0, 5), { endAt: 'layout' }), true);
assert.equal(await accepted(full.filter((phase) => phase !== 'layout')), false);
assert.equal(await accepted(['prepare', 'snapshot', ...full.slice(1)]), false);
assert.equal(await accepted([...full.slice(0, 5), ...full]), false);
assert.deepEqual(await checkCommitTrace([...full, ...full, ...full]), {
  accepted: false, outside: true, outsideBound: commitOutsideBound,
});

const view = (op) => ({ event: 'host:commit-view', op });
const phases = (...names) => names.map((phase) => ({ event: 'host:commit-phase', phase }));
const ready = phases('ready');
const oneCommit = [...phases(...full), view('again')];
const script = [{ op: 'again' }, { op: 'again' }];
assert.equal((await checkCommitScript(script, [...ready, ...oneCommit, ...oneCommit])).accepted, true);
assert.equal((await checkCommitScript(script, [...ready, ...oneCommit])).accepted, false);
assert.equal((await checkCommitScript(script, [...ready, ...oneCommit, view('again')])).accepted, false);
const pause = [{ op: 'begin', lane: 'concurrent' }, { op: 'pause' }];
const paused = [...ready, view('begin'), ...phases(...full.slice(0, 5)), { ...view('pause'), pending: 1 }];
assert.equal((await checkCommitScript(pause, paused)).accepted, true);
for (const invalid of [paused.with(-1, view('pause')), paused.with(-1, { ...view('pause'), pending: 0 }),
  [...paused, ...paused], [view('begin'), ...paused]]) {
  assert.equal((await checkCommitScript(pause, invalid)).accepted, false);
}
assert.deepEqual(await checkCommitScript([{ op: 'begin', lane: 'concurrent' }], [...ready, view('begin')]), {
  accepted: false, stutter: true,
});
assert.equal((await checkCommitScript([{ op: 'begin', lane: 'concurrent' }], ready)).stutter, undefined);
console.log('PASS host trace completion and negative traces');

const layoutWord = commitWord(['begin', 'layout']).steps;
const stoppedAtLayout = [...ready, view('begin'), ...phases(...full.slice(0, 5))];
const assessLayout = async (events) => (await checkCommitScript(layoutWord, events)).accepted;
assert.equal(await assessLayout([...stoppedAtLayout, view('layout')]), true);
assert.equal(await assessLayout([...stoppedAtLayout, ...phases('passive'), view('layout')]), false);
assert.equal(await assessLayout([...ready, view('begin'), view('layout')]), false);
assert.equal((await checkCommitScript(commitWord(['begin', 'layout', 'flush']).steps,
  [...stoppedAtLayout, view('layout'), ...phases('passive'), view('flush')])).accepted, true);
console.log('PASS generated layout and passive observation windows');
