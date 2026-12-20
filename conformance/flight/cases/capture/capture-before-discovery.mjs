// LLP 0112 B11. Run only the bounded everystate checks and isolated controls.
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import { runEverystate, stageProfile, reportProfile } from '../../../../src/checker/check-report.mjs';

const [out] = process.argv.slice(2);
assert(out, 'usage: pnpm flight capture-before-discovery -- <new report directory>');
const reports = resolve(out);
mkdirSync(reports);
const module = 'FlightCaptureBeforeDiscovery';
const base = new URL('../../../../tree/l4/flight-wire/' + module, import.meta.url);
const read = suffix => readFileSync(new URL(base.href + suffix), 'utf8');
const spec = read('.tla');

function run(label, cfg, source, code, property) {
  const dir = join(reports, label);
  const file = stageProfile(dir, module, source, cfg);
  // Resolve pnpm's workspace configuration from the caller, not the scratch directory.
  const command = ['pnpm', '--offline', '--config.verify-deps-before-run=false', 'exec', 'everystate'];
  const result = runEverystate(command, file, {
    workers: cfg.includes('SPECIFICATION') ? 1 : 'auto', coverage: true, timeout: 15_000,
  });
  reportProfile(dir, result, label, code, property, { rejection: label + ' rejected by ' + property });
}

const safety = read('.cfg');
const fair = read('.alt.cfg');
run('safety', safety, spec, 0);
run('service', fair, spec, 0);
for (const [label, property, find, replacement] of [
  ['double-promise-debt', 'Producer', "creator' = dedupe /\\ dedupe' = 4 /\\ pending' = pending + 1",
    "creator' = dedupe /\\ dedupe' = 4 /\\ pending' = pending + 2"],
  ['bare-alias-fresh-id', 'Producer', "stage' = 3 /\\ rootRef' = dedupe",
    "stage' = 3 /\\ rootRef' = 5"],
  ['ledger-pays-debt', 'Producer', "wire' = RootWord /\\ pending' = pending - 2",
    "wire' = RootWord /\\ pending' = pending - 3"],
  ['late-ledger-out-of-order', 'Wire', "wire' = LateWord", "wire' = EarlyWord"],
  ['drop-root-reference', 'Graph', '!.edge = IF graph.rootUnit THEN rootRef ELSE -1', '!.edge = -1'],
  ['drop-child-edge', 'Roles', '!.writeParent = IF graph.captureTotal = 2 THEN creator ELSE -1',
    '!.writeParent = 0'],
  ['split-capture-alias', 'Roles', "handles' = <<dedupe, rootRef, 2>>", "handles' = <<3, rootRef, 2>>"],
  ['early-total', 'Roles', 'h = 2 /\\ reduced # "" /\\ observed\' = [observed EXCEPT ![i] = reduced]',
    'h = 2 /\\ observed\' = [observed EXCEPT ![i] = "false"]'],
  ['root-awaits-eof', 'Ready', '/\\ 0 \\in demanded /\\ handles = <<>> /\\ Seen(9)',
    '/\\ eof /\\ 0 \\in demanded /\\ handles = <<>> /\\ Seen(9)'],
  ['no-progress-fairness', 'Service', ' /\\ WF_vars(Progress)', ''],
]) {
  assert.equal(spec.split(find).length, 2, label);
  const temporal = property === 'Service';
  run(label, temporal ? fair : 'INIT Init\nNEXT Next\nINVARIANT ' + property + '\n',
    spec.replace(find, replacement), temporal ? 13 : 12, property);
}
