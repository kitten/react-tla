// LLP 0149 finite bounded checks. No pressure-cut probes or reachability witnesses.
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runEverystate, drained, namedViolation, checkVersion } from '../../../../src/checker/check-report.mjs';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const [out, checker = join(root, 'node_modules/everystate/native',
  process.platform + '-' + process.arch, 'everystate')] = process.argv.slice(2);
assert(out, 'usage: pnpm flight long-fields-return -- <new report dir> [native everystate]');
const bin = resolve(checker);
checkVersion(bin);
const reports = resolve(out);
mkdirSync(reports);
const modules = ['FlightLongFieldsTransport', 'FlightLongFieldsReturn', 'FlightRecordReturnDemand',
  'FlightRecordReturnCertificate', 'FlightIteratorHintsFlush', 'FlightOrdinaryHints',
  'FlightYieldJobs', 'FlightYieldCertificate', 'FlightSurplusEntryRows', 'FlightItemLayout'];

function run(label, module, spec, constants, checks, fail) {
  const dir = join(reports, label);
  mkdirSync(dir);
  for (const name of modules) {
    const file = name + '.tla';
    copyFileSync(join(root, 'tree/l4/flight-wire', file), join(dir, file));
  }
  writeFileSync(join(dir, 'check.cfg'), [
    'SPECIFICATION ' + spec, 'CONSTANTS', constants, checks, 'CHECK_DEADLOCK FALSE', '',
  ].join('\n'));
  const result = runEverystate(bin, module + '.tla', {
    workers: 4, coverage: true, config: 'check.cfg', cwd: dir, timeout: 60_000, killSignal: 'SIGKILL',
  });
  const log = result.stdout + result.stderr;
  writeFileSync(join(dir, 'check.log'), log);
  const summary = log.match(drained);
  if (fail) {
    assert([12, 13].includes(result.status) &&
      namedViolation(fail).test(log), dir);
  } else {
    assert(result.status === 0 && summary && log.includes('Model checking completed. No error has been found'), dir);
  }
  console.log(label + ': ' + (fail ? 'detected ' + fail : summary[0]));
}

const defaultConstants = (name) => readFileSync(
  join(root, 'tree/l4/flight-wire', name + '.cfg'), 'utf8',
).match(/^CONSTANTS\n([\s\S]+?)(?=^INVARIANTS? )/m)[1].trimEnd();
const transport = 'FlightLongFieldsTransport';
const client = 'FlightLongFieldsReturn';
for (const p of [1, 2]) {
  const base = defaultConstants(transport);
  const cfg = p === 1 ? base : base.replace('RetP = 1', 'RetP = 2')
    .replace('{303, 403}', '{303, 403, 503}')
    .replace('{102, 203, 302, 406, 505, 603}', '{102, 203, 302, 406, 506, 605, 703}')
    .replace('RDirect = {4}', 'RDirect = {4, 5}')
    .replace('Gap = 0', 'Gap = 1');
  run('transport-' + p + '-safety', transport, 'TransportSafety', cfg,
    'INVARIANTS RenderAtomic StagedBytes PairAtomic Erasure RegularFifo SafeClose HintsFirst QJobsWhole QCloseOrder DefinitionChain ReadyChain\nPROPERTIES Refines QRefines');
  run('transport-' + p + '-service', transport, 'TransportFair', cfg, 'PROPERTY TransportDone');
}
const profile = (p, equal, fault = 'none') =>
  `  RetP = ${p}\n  Equal = ${equal ? 'TRUE' : 'FALSE'}\n  Fault = "${fault}"`;
for (const [p, equal] of [[1, false], [2, false], [2, true]]) {
  const label = 'client-' + p + (equal ? '-equal' : '');
  run(label + '-safety', client, 'Safety', profile(p, equal), 'INVARIANTS FieldValues OrdinalResults');
  run(label + '-owed', client, 'Fair', profile(p, equal), 'PROPERTY OwedProgram');
}
run('swapped-field-control', client, 'Safety', profile(2, false, 'swapped-slots'),
  'INVARIANT FieldValues', 'FieldValues');
run('surplus-replay-control', client, 'Safety', profile(2, true, 'surplus-replay'),
  'INVARIANT OrdinalResults', 'OrdinalResults');
run('unowed-control', client, 'Fair', profile(2, true, 'unowed'),
  'PROPERTY OwedProgram', 'OwedProgram');
