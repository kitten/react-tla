import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { profiles } from '../flight-error-data-profiles.mjs';

requireFlightRunner(import.meta.url);

const [out, runner = 'everystate'] = process.argv.slice(2);
assert(out, 'usage: pnpm flight error-data-bound -- <new report directory> [everystate binary]');
const reports = resolve(out);
mkdirSync(reports);
const name = 'FlightErrorDataBound';
const base = new URL('../../tree/l4/flight-wire/' + name + '.tla', import.meta.url);
const seq = items => '<<' + items.join(', ') + '>>';

function recipe(name, dev, rows) {
  const homes = new Map();
  const metadata = new Map();
  const required = new Set();
  const diagnosticRefs = new Map();

  function install(value, path) {
    if (typeof value === 'string' && value.startsWith('$')) {
      if (value.startsWith('$Z')) {
        if (dev) {
          const id = value.slice(2);
          assert(metadata.has(id));
          const refs = {};
          for (const key of ['cause', 'errors']) {
            const dependency = metadata.get(id)[key];
            if (dependency !== undefined) {
              assert(dependency.startsWith('$$'));
              refs[key] = dependency.slice(2);
              assert(homes.has(refs[key]));
            }
          }
          diagnosticRefs.set(path, refs);
        } else {
          assert.equal(value, '$Z');
        }
      } else {
        const reference = value.slice(1);
        assert(homes.has(reference), 'alias must resolve to a materialized destination');
        homes.set(path, homes.get(reference));
        return;
      }
    }
    homes.set(path, path);
    if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) install(child, path + ':' + key);
    }
  }

  for (const row of rows) {
    const [id, json] = [row.slice(0, row.indexOf(':')), row.slice(row.indexOf(':') + 1)];
    const value = JSON.parse(json);
    assert(!required.has(id));
    required.add(id);
    if (id !== '0' && value.name) metadata.set(id, value);
    else install(value, id);
  }
  const aggregate = ['0:aggregate', '0:again', '0:inner'];
  if (dev && diagnosticRefs.has('0:aggregate')) {
    const { errors, cause } = diagnosticRefs.get('0:aggregate');
    aggregate.push(errors + ':0', errors + ':1', '0:cause', cause);
  } else {
    aggregate.push('0:cause');
  }
  const sites = {
    root: ['0'],
    homed: ['0:a', '0:b', '0:sites:0', '0:sites:1', '0:sites:2'],
    aggregate,
    causeFirst: aggregate,
    unhomed: ['0:a:b', '0:c:d', '0:home', '0:alias'],
  }[name].map(site => {
    assert(homes.has(site));
    return homes.get(site);
  });
  const identities = [...new Set(sites)];
  return { owners: sites.map(site => identities.indexOf(site) + 1), required };
}

const words = [false, true].flatMap(dev =>
  Object.entries(profiles(dev)).map(([label, { rows, partition }]) => {
    const { owners, required } = recipe(label, dev, rows);
    const ids = [...dev ? [16] : [], ...[...required].map(Number)];
    return '[rows |-> ' + seq(ids) + ', required |-> {' + ids.join(', ') + '}' +
      ', recipe |-> ' + seq(owners) + ', expected |-> ' + seq(partition) + ']';
  }));
const spec = readFileSync(base, 'utf8').replace(/^Profiles == .*$/m, 'Profiles == ' + seq(words));

function run(label, fault, property, witness) {
  const dir = join(reports, label);
  mkdirSync(dir);
  const tla = join(dir, name + '.tla');
  writeFileSync(tla, witness ? spec.replace(/^=+$/m, 'Witness == ~(' + witness + ')\n$&') : spec);
  const temporal = property === 'Completes';
  const checks = property ? [(temporal ? 'PROPERTY ' : 'INVARIANT ') + property] :
    ['INVARIANTS Inventory Publication', 'PROPERTY Completes'];
  writeFileSync(join(dir, name + '.cfg'),
    ['CHECK_DEADLOCK FALSE', 'SPECIFICATION Spec', 'CONSTANT Fault = "' + fault + '"', ...checks, ''].join('\n'));
  const result = spawnSync(runner, ['-workers', '1', tla],
    { encoding: 'utf8', timeout: 30000, killSignal: 'SIGKILL' });
  const log = (result.stdout ?? '') + (result.stderr ?? '');
  writeFileSync(join(dir, 'check.log'), log);
  assert.ifError(result.error);
  assert.match(log, /everystate 0\.4\.7/);
  assert.equal(result.status, property ? temporal ? 13 : 12 : 0, log);
  if (property) {
    assert(log.includes(temporal ? 'Temporal property ' + property + ' was violated' :
      'Invariant ' + property + ' is violated'), log);
    console.log(label + ': ' + property + ' violation');
  } else {
    assert.match(log, /Finished computing initial states: 10 distinct states/);
    assert.match(log, /Checking temporal properties for the complete state space/);
    console.log(log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m)[0]);
  }
}

run('baseline', 'none');
for (const [fault, property] of [
  ['reverse', 'Inventory'], ['early', 'Publication'], ['rebuild', 'Publication'], ['starve', 'Completes'],
]) run(fault, fault, property);

for (const [label, condition] of [
  ['staged', 'fifo # <<>> /\\ ~piped'],
  ['partial', 'demanded # {} /\\ pos = Total - 1 /\\ published = <<>>'],
  ['before-end', '~eof /\\ read = {1, 2}'],
  ['late-demand', 'eof /\\ demanded = {}'],
  ['late-observe', 'eof /\\ demanded = {1, 2} /\\ published # <<>> /\\ read = {}'],
]) run(label, 'none', 'Witness', condition);
