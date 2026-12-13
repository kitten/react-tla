import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

requireFlightRunner(import.meta.url);

const [reportArg, artifactArg] = process.argv.slice(2);
assert(reportArg && artifactArg,
  'usage: pnpm flight serviced-list -- <new report directory> <offline worktree>');
const report = resolve(reportArg);
const artifacts = resolve(artifactArg);
const bin = join(artifacts, 'node_modules/.bin/everystate');
assert.deepEqual(readFileSync(join(artifacts, 'pnpm-lock.yaml')),
  readFileSync(new URL('../../pnpm-lock.yaml', import.meta.url)));
assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8', timeout: 3000 }).stdout, /^everystate 0\.4\.7 /);
const moduleDir = new URL('../../tree/l4/flight-wire/', import.meta.url);
const model = 'FlightServicedList';
const source = readFileSync(new URL(model + '.tla', moduleDir), 'utf8');
const config = readFileSync(new URL(model + '.cfg', moduleDir), 'utf8');
mkdirSync(report);

const controls = [
  ['submit-prefix', "submitted' = cells", "submitted' = SubSeq(cells, 1, cut)", 'CompleteSnapshot'],
  ['drop-last-read', '1..Len(submitted) |->', '1..(Len(submitted)-1) |->', 'PrimaryTree'],
  ['unserviced-suffix', '/\\ WF_vars(Issue)', '', 'EventualPrimary'],
  ['unserviced-submit', '/\\ WF_vars(Submit)', '', 'EventualPrimary'],
  ['unserviced-render', '/\\ WF_vars(ReadAll)', '', 'EventualPrimary'],
  ['unserviced-commit', '/\\ WF_vars(Commit)', '', 'EventualPrimary'],
  ['merge-fresh-surplus', 'THEN First(i) ELSE i\n  IN', 'THEN First(i) ELSE First(i)\n  IN', 'SiteIdentity'],
  ['lose-retained-surplus', 'buffered # {}', '(buffered # {} /\\ ~Surplus(i))', 'SiteIdentity'],
];

for (const [label, profile] of [['single-main', 'x-main'], ['single-alt', 'x-alt'],
  ['repeat-main', 'X-main'], ['repeat-alt', 'X-alt']]) {
  function check(name, tla, spec, property) {
    const cwd = join(report, label + '-' + name);
    mkdirSync(cwd);
    writeFileSync(join(cwd, model + '.tla'), tla);
    let cfg = config.replace('"x-main"', JSON.stringify(profile)).replace('FairSpec', spec);
    if (spec === 'SafetySpec') cfg = cfg.replace(/^PROPERTY .*\n/m, '');
    if (property && spec === 'SafetySpec') {
      cfg = cfg.replace(/^INVARIANTS .*/m, 'INVARIANT ' + property);
    }
    writeFileSync(join(cwd, model + '.cfg'), cfg);
    const result = spawnSync(bin, ['-workers', '1', model], { cwd, encoding: 'utf8', timeout: 10000 });
    const log = (result.stdout ?? '') + (result.stderr ?? '');
    writeFileSync(join(cwd, 'check.log'), log);
    if (property) {
      assert([12, 13].includes(result.status), cwd);
      assert.match(log, new RegExp(property + ' (?:is|was) violated'), cwd);
    } else {
      assert.equal(result.status, 0, cwd);
      assert.match(log, /Model checking completed\. No error has been found/);
      const summary = log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m);
      assert(summary, cwd);
      console.log(label, name, summary[0]);
    }
  }

  check('safety', source, 'SafetySpec');
  check('fair', source, 'FairSpec');
  for (const [name, before, after, property] of controls) {
    if (name.endsWith('surplus') && profile !== 'X-main') continue;
    assert.equal(source.split(before).length, 2, name);
    check(name, source.replace(before, after), property === 'EventualPrimary' ? 'FairSpec' : 'SafetySpec', property);
  }
}
console.log('All 26 controls detected the intended violation');
