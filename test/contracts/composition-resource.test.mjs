import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';
import mutants from '../../tree/l2/composition-resource/composition-resource.mutants.mjs';
import { completed, drained, namedViolation, stageProfile, stateCounts } from '../../src/checker/check-report.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { moduleIndex, moduleLibraries, read, readConfig } from '../../src/checker/specs.mjs';

const tree = fileURLToPath(new URL('../../tree', import.meta.url));
const name = 'CompositionResource';
const folder = join(tree, 'l2', 'composition-resource');
const model = join(folder, name + '.tla');
const source = read(model);
const libraries = moduleLibraries(tree, moduleIndex(tree), model);
const profiles = [
  { config: name + '.cfg', generated: 43147, distinct: 15133, handler: 2 },
  { config: name + '.alt.cfg', generated: 10245, distinct: 4801, handler: 1 },
];

function run(sourceText, config) {
  return withScratch('react-tla-composition-resource-', dir => {
    const file = stageProfile(dir, name, sourceText, config);
    return checkModule(file, join(dir, name + '.cfg'), dir, 1, libraries);
  });
}

function passed(result) {
  expect(result.status, result.output).toBe(0);
  expect(result.output).toMatch(completed);
  expect(result.output).toMatch(drained);
}

function violated(result, property, kinds, status, initial = false) {
  expect(result.status, result.output).toBe(status);
  expect(result.output).toMatch(namedViolation(property, kinds));
  expect(result.output).toMatch(initial ? /violated by the initial state/ : /^State 2:/m);
}

function patch({ find, replace }) {
  expect(source.split(find)).toHaveLength(2);
  return source.replace(find, () => replace);
}

for (const { config, generated, distinct, handler } of profiles) {
  const configText = read(join(folder, config));
  const { rest, properties } = readConfig(configText);
  const check = (sourceText, ...checks) => run(sourceText, [...rest, ...checks, ''].join('\n'));

  test(config + ' exhausts the joint safeguards and fair progress', () => {
    const result = run(source, configText);
    passed(result);
    expect(stateCounts(result.output)).toEqual({ generated, distinct });
  });

  const witnesses = [
    ['cleared blockers with pending source status',
      String.raw`job.phase = "active" /\ job.waiting = {} /\ job.status = "pending"`],
    ['falsy reveal after a stale wake',
      String.raw`job.phase = "done" /\ job.ticket.generation = 2 /\ oldWake = {} /\ visible.value = "0"`],
    ['caught rejection of an Action',
      String.raw`job.action /\ fault.report = <<"caught", ${handler}>> /\ fault.payload = "reason"`],
    ['uncaught rejection of an Action',
      String.raw`job.action /\ fault.report = <<"uncaught", 0>> /\ fault.payload = "reason"`],
    ['urgent fallback keeps both previous pending flags',
      String.raw`notified /\ visible.view = "fallback" /\ visible.pending /\ visible.actionPending`],
    ['a write between the two reads',
      String.raw`job.phase = "active" /\ Store!Values = <<"v0", "v1">>`],
    ['a silent write repaired by review and retry',
      String.raw`retried /\ ~notified /\ job.phase = "done" /\ published.values = <<"v1", "v1">>`],
  ];
  for (const [label, predicate] of witnesses) {
    test(config + ' reaches ' + label, () => {
      const instrumented = source.replace(/^====$/m, `Witness == ~(${predicate})\n====`);
      violated(check(instrumented, 'INVARIANT Witness'), 'Witness', 'Invariant', 12);
    });
  }

  test(config + ' clears a complete v0 sample pair on same-version replacement', () => {
    const probe = String.raw`
Witness == [][~(job.phase = "active" /\ ~SameTicket /\ Store!Values = <<"v0", "v0">> /\
                UNCHANGED version /\ samples' = <<>>)]_vars
====`;
    violated(check(source.replace(/^====$/m, probe), 'PROPERTY Witness'), 'Witness', 'Action property', 13);
  });

  for (const mutant of mutants.filter(mutant => (mutant.config ?? name + '.cfg') === config)) {
    test(config + ' rejects ' + mutant.name, () => {
      const result = check(patch(mutant), properties.get(mutant.property) + ' ' + mutant.property);
      if (properties.get(mutant.property) === 'INVARIANT') {
        violated(result, mutant.property, 'Invariant', 12, mutant.initial);
      } else {
        violated(result, mutant.property, 'Action property|Temporal property', 13);
      }
    });
  }

  test(config + ' distinguishes the joins from the standalone frame and batch predicates', () => {
    const unready = mutants.find(item => item.name === 'resource completes without source readiness');
    const stale = mutants.find(item => item.name === 'resource commits a coherent stale store pair');
    const extra = mutants.find(item => item.name === 'resource appends an unregistered reader to a coherent batch');
    const batchOnly = String.raw`
StandaloneBatch == [][IF Completion THEN O!Publish(published') ELSE UNCHANGED published]_vars
====`;
    passed(check(patch(unready), 'PROPERTY FaultSeparate'));
    for (const mutant of [stale, extra]) {
      passed(check(patch(mutant).replace(/^====$/m, batchOnly), 'PROPERTY FaultSeparate', 'PROPERTY StandaloneBatch'));
    }
  });

  test(config + ' distinguishes sample equality from ownership after replacement', () => {
    const retained = mutants.find(item => item.name === 'resource replacement retains a valid old store pair');
    passed(check(patch(retained), 'PROPERTY CommonSample'));
  });
}

test('the wider profile previews the full cohort after part two finishes first', () => {
  const { rest } = readConfig(read(join(folder, name + '.cfg')));
  const probe = String.raw`
Witness == [][~(WaitStep /\ job.action /\ job.waiting = {1} /\
                visible'.pending /\ visible'.actionPending)]_vars
====`;
  const result = run(source.replace(/^====$/m, probe), [...rest, 'PROPERTY Witness', ''].join('\n'));
  violated(result, 'Witness', 'Action property', 13);
});
