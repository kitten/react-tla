import { requireFlightRunner } from './worker.mjs';
// LLP 0151 finite Q69 profiles. Run with a new report directory.
import { spawnSync } from 'node:child_process';
import {
  closeSync, copyFileSync, mkdirSync, openSync, readFileSync, writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import yields from '../../tree/l4/flight-wire/yield-induction.mutants.mjs';
import dispatch from '../../tree/l4/flight-wire/surplus-dispatch.mutants.mjs';
import transfer from '../../tree/l4/flight-wire/surplus-transfer.mutants.mjs';

requireFlightRunner(import.meta.url);

if (process.argv.length !== 3) throw new Error('usage: pnpm flight record-yield-bound -- <new report dir>');
const root = fileURLToPath(new URL('../../', import.meta.url));
const src = join(root, 'tree/l4/flight-wire');
const bin = join(root, 'node_modules/everystate/native', process.platform + '-' + process.arch, 'everystate');
const version = spawnSync(bin, ['-h'], { encoding: 'utf8' });
if (!version.stdout?.startsWith('everystate 0.4.7 ')) throw new Error('expected native everystate 0.4.7');
const reports = resolve(process.argv[2]);
mkdirSync(reports);
const deadline = Date.now() + 560_000;

const blocks = 'FlightPublicationBlocks';
const cert = 'FlightYieldCertificate';
const demand = 'FlightYieldDemand';
const surplus = 'FlightSurplusYield';
const owed = 'FlightSurplusYieldOwed';
const modules = [
  blocks, cert, demand, surplus, owed, 'FlightYieldJobs', 'FlightItemLayout',
  'FlightIteratorHintsFlush', 'FlightOrdinaryHints', 'FlightSurplusNext',
  'FlightSurplusClient', 'FlightSurplusWordRelation',
];
const read = (path) => readFileSync(path, 'utf8');
const base = (name) => read(join(src, name + '.cfg'));
const specOf = (cfg) => cfg.match(/^SPECIFICATION (\w+)/m)[1];
function config(cfg, spec, ...checks) {
  return cfg.replace(/^SPECIFICATION .*$/m, 'SPECIFICATION ' + spec)
    .replace(/^(INVARIANTS?|PROPERT(?:Y|IES)) .*\n/gm, '')
    + checks.join('\n') + '\n';
}
function run(label, module, cfg, { live = false, fail, mutate, witness } = {}) {
  const dir = join(reports, label);
  mkdirSync(dir);
  for (const name of modules) copyFileSync(join(src, name + '.tla'), join(dir, name + '.tla'));
  if (mutate) {
    const path = join(dir, mutate.file);
    const text = read(path);
    if (text.split(mutate.find).length !== 2) throw new Error(label + ': mutation must match once');
    writeFileSync(path, text.replace(mutate.find, () => mutate.replace));
  }
  if (witness) {
    writeFileSync(join(dir, 'RecordYieldWitness.tla'), [
      '---- MODULE RecordYieldWitness ----', 'EXTENDS ' + module, witness, '====',
    ].join('\n'));
    module = 'RecordYieldWitness';
  }
  writeFileSync(join(dir, 'check.cfg'), cfg);
  const log = join(dir, 'check.log');
  const timeout = Math.min(145_000, deadline - Date.now());
  if (timeout <= 0) throw new Error('record-yield check deadline exceeded');
  const fd = openSync(log, 'w');
  const result = spawnSync(bin, [
    '-workers', live ? '4' : 'auto', '-coverage', '1', '-config', 'check.cfg', module + '.tla',
  ], { cwd: dir, stdio: ['ignore', fd, fd], timeout, killSignal: 'SIGKILL' });
  closeSync(fd);
  const output = read(log);
  const matched = !fail
    ? result.status === 0 && output.includes('Model checking completed. No error has been found')
    : [12, 13].includes(result.status) && (fail.startsWith('action ')
      ? new RegExp('^Error: Action property .* of module ' + fail.slice(7) + ' is violated', 'm').test(output)
      : new RegExp('^Error: (Invariant|Temporal property) ' + fail + ' (is|was) violated', 'm').test(output));
  if (!matched) throw new Error(label + ': unexpected verdict, see ' + log, { cause: result.error });
  console.log(label + ': ' + (fail ? 'detected ' + fail
    : output.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m)?.[0]));
}

const blockCfg = base(blocks);
const demandCfg = base(demand);
const hintPressure = blockCfg.replace('HDirect = {3}', 'HDirect = {2}').replace('Gap = 0', 'Gap = 1');
// Two adjacent records (2 and 1 fields). Keep the hint, but use accepting writes.
const adjacent = demandCfg
  .replace('NItems = 3', 'NItems = 2').replace('{102, 301}', '{102, 201}')
  .replace('Accepting = FALSE', 'Accepting = TRUE').replace('Want = 4', 'Want = 3')
  .replace('{303, 403, 603, 703}', '{303, 403, 603}')
  .replace('{102, 203, 305, 406, 505, 602, 706, 805, 902}', '{102, 203, 305, 406, 505, 606, 705, 802}');
const adjacentOwed = adjacent.replace('Want = 3', 'Want = 4\n  NeedCalls = 4\n  NeedThens = {1, 2, 3, 4}');
const owedCfg = base(owed);
const transport = 'RenderAtomic NoHintStop StagedBytes CutShape PairAtomic Erasure RegularFifo SafeClose HintsFirst';
const blockLaws = 'BlocksWhole BlocksInteriorPressure BlocksNoClose OwnersAfterDefs BlocksInOrder';
const mapped = 'YIdsMonotone YOwnRefs YDebit YDefsReady YCellIdentity';
const demandLaws = 'DReservation DDefsReady DCellIdentity DDoneCell';

for (const [name, cfg] of [['blocks', blockCfg], ['hint-pressure', hintPressure]]) {
  run(name + '-safety', blocks, config(cfg, 'BlocksSpec',
    'INVARIANTS ' + [transport, blockLaws, mapped].join(' '), 'PROPERTIES Refines YieldRefines'));
  run(name + '-service', blocks, config(cfg, 'BlocksFairSpec',
    'PROPERTIES Completes YieldFair YDrained'), { live: true });
}
for (const [name, cfg] of [['demand', demandCfg], ['adjacent', adjacent]]) {
  run(name + '-safety', demand, config(cfg, 'DSpec',
    'INVARIANTS ' + [transport, blockLaws, demandLaws].join(' '), 'PROPERTIES Refines DemandRefines'));
  run(name + '-live', demand, config(cfg, 'DFairSpec',
    'PROPERTIES DCompletes DDrained DTerminates DDoneFair'), { live: true });
}
run('surplus-one', surplus, base(surplus));
run('surplus-text', surplus, base(surplus + '.alt'));
for (const [name, cfg] of [['owed-one', owedCfg], ['owed-adjacent', adjacentOwed]]) {
  run(name + '-safety', owed, config(cfg, 'CSpec',
    'INVARIANTS DispatchReady MappedLaws SurplusRelation ExcludeWitness OwedWitness',
    'PROPERTY SurplusRefines'));
  run(name + '-live', owed, config(cfg, 'OFairSpec', 'PROPERTIES OwedCalls OwedThens'), { live: true });
}

// Distribute the identical BlocksNext guard over its disjuncts so the
// coverage report breaks down Lift rather than grouping every transport step.
const transportActions = 'StartRender Call RootRow Push Pipe Begin HintEntry HintDone RegEntry RegDone End Drain Read'.split(' ');
const lifted = transportActions.map((a) => 'Count' + a + ' == Lift(' + a + ' /\\ (InJob => Push \\/ Read))');
run('demand-coverage', demand, config(demandCfg, 'CoverageSpec'), { witness: [
  ...lifted, 'CountConsume == Consume /\\ UNCHANGED vars',
  'CoverageNext == ' + [...transportActions.map((a) => 'Count' + a), 'CountConsume'].join(' \\/ '),
  'CoverageSpec == DInit /\\ [][CoverageNext]_dvars',
].join('\n') });

const witnesses = {
  NoHintPressure: [blocks, hintPressure, 'BlocksSpec',
    'NoHintPressure == ~(hstop /\\ fl = "end" /\\ ~cap /\\ hq # <<>> /\\ Len(RIds(sub)) = 1)'],
  NoInteriorCut: [blocks, blockCfg, 'BlocksSpec', `NoInteriorCut ==
    ~(fl = "end" /\\ ~cap /\\ RIds(sub) # <<>>
      /\\ \\E s \\in Spans : RIds(sub)[Len(RIds(sub))] = First(s) /\\ Queued(s))`],
  NoPendingAfterClose: [demand, demandCfg, 'DSpec', 'NoPendingAfterClose == ~(closed /\\ DoneIs("pending"))'],
  NoEagerDone: [demand, demandCfg, 'DSpec', 'NoEagerDone == ~(DoneIs("init") /\\ cl[NItems + 1].lis)'],
  NoLateDone: [demand, demandCfg, 'DSpec', 'NoLateDone == ~(DoneIs("init") /\\ ~cl[NItems + 1].lis)'],
};
for (const [name, [module, cfg, spec, body]] of Object.entries(witnesses)) {
  const definitions = module === demand
    ? 'DoneIs(s) == Len(cl) > NItems /\\ cl[NItems + 1].st = s\n' : '';
  run(name, module, config(cfg, spec, 'INVARIANT ' + name), { fail: name, witness: definitions + body });
}

for (const spec of ['ServiceSpec', 'DemandSpec']) {
  run('terminal-' + spec, demand, config(adjacent, spec, 'PROPERTY DTerminates'),
    { live: true, fail: 'DTerminates' });
}
run('terminal-no-call', demand, config(adjacent.replace('Want = 3', 'Want = 2'),
  'DFairSpec', 'PROPERTY DTerminates'), { live: true, fail: 'DTerminates' });

const actionChecks = new Set(['YieldRefines', 'DemandRefines', 'SurplusRefines']);
const liveChecks = new Set(['Completes', 'OwedCalls', 'OwedThens']);
const mutants = [
  ...yields, ...dispatch.filter(({ name }) => name.startsWith('surplus-yield-')),
  ...transfer.filter(({ name }) => name.startsWith('transfer-yield-')),
];
for (const m of mutants) {
  const module = (m.module ?? m.file).replace(/\.tla$/, '');
  const live = liveChecks.has(m.property);
  const action = actionChecks.has(m.property);
  const cfg = base(m.config?.replace(/\.cfg$/, '') ?? module);
  run(m.name, module, config(cfg, m.property === 'SurplusRelation' || m.property === 'OwedWitness'
    ? 'CSpec' : specOf(cfg), (live || action ? 'PROPERTY ' : 'INVARIANT ') + m.property),
  { live, fail: action ? 'action ' + (m.property === 'SurplusRefines' ? 'FlightSurplusNext' : cert)
    : m.property, mutate: m });
}
