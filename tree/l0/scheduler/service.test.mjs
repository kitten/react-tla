import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { observeJson, withScratch } from '../../../kit/host-replay.mjs';
import { auditPublicBoundary } from '../../../src/contracts/public-contracts.mjs';
import { check } from '../../../src/models/engine/model-check.mjs';
import { serviceTrace } from './service-replay.mjs';

const script = fileURLToPath(new URL('./observe-service.mjs', import.meta.url));
const environment = readFileSync(new URL('../../../public/environments/SchedulerEnvironment.tla', import.meta.url), 'utf8');
const loadModule = name => name === 'SchedulerEnvironment' ? environment : undefined;
for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(source + ' %s queue tickets and task order', async mode => {
    const report = await observeJson(script, [source, mode], mode);
    expect(report.queues.map(row => row.commits[0].ids)).toEqual([[2], [1], [1], [3], [1,2], [1,2]]);
    expect(report.roots.map(row => row.turns)).toEqual([[2,1], [1,2], [2,1], [2,1,2]]);
    expect(report.schedules.map(s => s.starts.map(e => e.task.order))).toEqual([[4,2,2,3], [2,4,2,3]]);
    if (source === 'release' && mode === 'production') {
      withScratch('service-safety-', dir => {
        const file = join(dir, 'ServiceTrace.tla');
        writeFileSync(file, serviceTrace(report));
        const required = auditPublicBoundary([file]).requiredPremises.map(p => p.id);
        expect(required.sort()).toEqual(['schedulerCancellation', 'schedulerClock', 'schedulerCut',
          'schedulerLedger', 'schedulerRootInputs']);
        expect(auditPublicBoundary([file], {declaredPremises: required}).requiredPremises).toEqual([]);
      });
    }
  }, 15000);
}

test('RootTurn requires schedule order, clock and cancellation, independently of progress', async () => {
  const source = String.raw`---- MODULE RootConsumer ----
EXTENDS Naturals, Sequences
E == INSTANCE SchedulerEnvironment
VARIABLE root
Init == root = 2
Next == UNCHANGED root
Selected == E!RootTurn(<<2,1>>, {1,2}, {}, {}, 0, TRUE, root)
====`;
  withScratch('service-root-', dir => {
    const file = join(dir, 'RootConsumer.tla');
    writeFileSync(file, source);
    const required = ['schedulerCancellation', 'schedulerClock', 'schedulerRootInputs'];
    expect(auditPublicBoundary([file]).requiredPremises.map(p => p.id).sort()).toEqual(required);
    expect(auditPublicBoundary([file], {declaredPremises: required}).requiredPremises).toEqual([]);
  });
  const config = 'INIT Init\nNEXT Next\nINVARIANT Selected\nCHECK_DEADLOCK FALSE';
  expect(await check({source, config, loadModule})).toMatchObject({status: 'success'});
  expect(await check({source: source.replace('root = 2', 'root = 1'), config, loadModule}))
    .toMatchObject({status: 'invariant-violation', violation: {name: 'Selected'}});
});

const consumer = String.raw`---- MODULE ServiceConsumer ----
EXTENDS Naturals
E == INSTANCE SchedulerEnvironment
VARIABLE step
Init == step = 0
Wake == step = 0 /\ step' = 1
Start == step = 1 /\ step' = 2
Finish == step = 2 /\ step' = 3
Next == Wake \/ Start \/ Finish
Spec == Init /\ [][Next]_step /\ E!FairService(step, Start, Finish) /\ WF_step(Wake)
Served == E!Progress(step < 3, step >= 1, step = 3)
====`;

test('Progress needs six premises and fair host service even after delivery', async () => {
  withScratch('service-progress-', dir => {
    const file = join(dir, 'ServiceConsumer.tla');
    writeFileSync(file, consumer);
    const required = ['schedulerCancellation', 'schedulerClock', 'schedulerDelivery',
      'schedulerFiniteArrivals', 'schedulerSettlement', 'schedulerWeakFairness'];
    expect(auditPublicBoundary([file]).requiredPremises.map(p => p.id).sort()).toEqual(required);
    for (const missing of required) {
      const declaredPremises = required.filter(id => id !== missing);
      expect(auditPublicBoundary([file], {declaredPremises}).requiredPremises.map(p => p.id)).toEqual([missing]);
    }
    expect(auditPublicBoundary([file], {declaredPremises: required}).requiredPremises).toEqual([]);
  });
  const run = source => check({
    source, config: 'SPECIFICATION Spec\nPROPERTY Served\nCHECK_DEADLOCK FALSE', loadModule,
  });
  expect(await run(consumer)).toMatchObject({status: 'success'});
  for (const assumption of ['E!FairService(step, Start, Finish)', 'WF_step(Wake)']) {
    expect(await run(consumer.replace(assumption, assumption.startsWith('E!') ? 'WF_step(Start)' : 'TRUE')))
      .toMatchObject({status: 'liveness-violation', violation: {name: 'Served'}});
  }
});
