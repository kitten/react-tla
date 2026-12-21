import { lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { consumerVerdict, stateCounts } from '../../src/checker/check-report.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { faultConfig } from './fault-config.mjs';
import { moduleIndex, moduleLibraries } from '../../src/checker/specs.mjs';
import { checkPublicBoundary } from '../../src/contracts/public-contracts.mjs';
import envMutants from '../../tree/l0/update-queue/updateQueueEnvironment.mutants.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tree = join(root, 'tree');
const publicContractsDir = join(root, 'public/contracts');
const publicEnvsDir = join(root, 'public/environments');
const queueDir = join(tree, 'l0/update-queue');
const index = moduleIndex(tree);

function withTempDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'react-tla-uq-env-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const syncOnlyConsumer = `---- MODULE SyncFirstConsumerSyncOnly ----
EXTENDS Naturals, Sequences
CONSTANTS MaxCalls
VARIABLES requests, acknowledged, value, calculations, nextId, firstPublished

ApplyRequest(current, request) == Append(current, request.id)
Queue == INSTANCE UpdateQueueContract WITH InitialValue <- <<>>, Apply <- ApplyRequest

Init ==
  /\\ Queue!Init
  /\\ nextId = 1
  /\\ firstPublished = 0

Submit ==
  /\\ nextId <= MaxCalls
  /\\ Queue!Submit([id |-> nextId], "sync", calculations)
  /\\ nextId' = nextId + 1
  /\\ UNCHANGED firstPublished

Publish ==
  /\\ Len(requests) > 0
  /\\ Queue!Publish({"sync"}, nextId, <<>>)
  /\\ firstPublished' = IF firstPublished = 0 /\\ Len(value') > 0 THEN value'[1] ELSE firstPublished
  /\\ UNCHANGED nextId

Next == Submit \\/ Publish

SyncFirstStaysFirst ==
  firstPublished # 0 => (Len(value) > 0 /\\ value[1] = firstPublished)
====
`;

const envConsumer = `---- MODULE SyncFirstConsumerEnv ----
EXTENDS Naturals, Sequences
CONSTANTS MaxCalls, DeferredClasses
VARIABLES requests, acknowledged, value, calculations, nextId, firstPublished

ApplyRequest(current, request) == Append(current, request.id)
Env == INSTANCE UpdateQueueEnvironment WITH
  InitialValue <- <<>>, Apply <- ApplyRequest, DeferredClasses <- DeferredClasses

Init ==
  /\\ Env!Init
  /\\ nextId = 1
  /\\ firstPublished = 0

SubmitUrgent ==
  /\\ nextId <= MaxCalls
  /\\ Env!SubmitUrgent([id |-> nextId])
  /\\ nextId' = nextId + 1
  /\\ UNCHANGED firstPublished

SubmitDeferred ==
  /\\ nextId <= MaxCalls
  /\\ \\E cls \\in DeferredClasses : Env!SubmitDeferred([id |-> nextId], cls)
  /\\ nextId' = nextId + 1
  /\\ UNCHANGED firstPublished

PublishStep ==
  /\\ Len(requests) > 0
  /\\ Env!PublishAny(nextId, <<>>)
  /\\ firstPublished' = IF firstPublished = 0 /\\ Len(value') > 0 THEN value'[1] ELSE firstPublished
  /\\ UNCHANGED nextId

DrainStep ==
  /\\ Len(requests) > 0
  /\\ ~Env!Quiescent
  /\\ Env!Drain(nextId, <<>>)
  /\\ firstPublished' = IF firstPublished = 0 /\\ Len(value') > 0 THEN value'[1] ELSE firstPublished
  /\\ UNCHANGED nextId

Next == SubmitUrgent \\/ SubmitDeferred \\/ PublishStep \\/ DrainStep

SyncFirstStaysFirst ==
  firstPublished # 0 => (Len(value) > 0 /\\ value[1] = firstPublished)
====
`;

it.each([
  ['UpdateQueuePublishAnyCheck', 335, 79],
  ['UpdateQueuePublishAnyCheck.alt', 2284, 276],
  ['UpdateQueueReserveAnyCheck', 49, 30],
  ['UpdateQueueReserveAnyCheck.alt', 806, 394],
])('%s covers the explicit choices at the original bounds', (profile, generated, distinct) => {
  const tla = join(queueDir, profile.split('.')[0] + '.tla');
  const run = checkModule(tla, join(queueDir, profile + '.cfg'), queueDir, 1, moduleLibraries(tree, index, tla));
  expect(run.status, run.output).toBe(0);
  expect(stateCounts(run.output)).toEqual({ generated, distinct });
});

describe('UpdateQueueEnvironment and UpdateQueueApplyIndependence', () => {
  it('UpdateQueueEnvironment passes the public-contract boundary check', () => {
    const result = checkPublicBoundary([join(publicEnvsDir, 'UpdateQueueEnvironment.tla')]);
    expect(result).toEqual({
      modules: 1,
      assumptions: ['UpdateQueueContract'],
    });
  });

  it('UpdateQueueEnvironmentCheck passes consumerVerdict with pristine, fault, and multi-state witness runs', () => {
    withTempDir((dir) => {
      const envTla = join(publicEnvsDir, 'UpdateQueueEnvironment.tla');
      const checkTla = join(queueDir, 'UpdateQueueEnvironmentCheck.tla');
      const checkCfg = join(queueDir, 'UpdateQueueEnvironmentCheck.cfg');
      const libs = moduleLibraries(tree, index, checkTla);

      const pristine = checkModule(checkTla, checkCfg, queueDir, 1, libs);

      const urgentMutant = envMutants.find(m => m.property === 'UrgentSharesSync' && !m.config);
      const orderMutant = envMutants.find(m => m.property === 'QuiescentMatchesSubmissionOrder');
      expect(urgentMutant).toBeDefined();
      expect(orderMutant).toBeDefined();

      // Stage fault runs and witness run in temp dirs using -DTLA-Library.
      const envSource = readFileSync(envTla, 'utf8');
      const checkSource = readFileSync(checkTla, 'utf8');

      const urgentDir = mkdtempSync(join(dir, 'urgent-'));
      writeFileSync(join(urgentDir, 'UpdateQueueEnvironment.tla'), envSource.replace(urgentMutant.find, urgentMutant.replace));
      writeFileSync(join(urgentDir, 'UpdateQueueEnvironmentCheck.tla'), checkSource);
      writeFileSync(join(urgentDir, 'UpdateQueueEnvironmentCheck.cfg'), faultConfig(checkCfg, urgentMutant));
      const faultUrgent = checkModule(
        join(urgentDir, 'UpdateQueueEnvironmentCheck.tla'),
        join(urgentDir, 'UpdateQueueEnvironmentCheck.cfg'),
        urgentDir,
        1,
        [queueDir, publicContractsDir, publicEnvsDir],
      );

      const orderDir = mkdtempSync(join(dir, 'order-'));
      writeFileSync(join(orderDir, 'UpdateQueueEnvironmentCheck.tla'), checkSource.replace(orderMutant.find, orderMutant.replace));
      writeFileSync(join(orderDir, 'UpdateQueueEnvironmentCheck.cfg'), faultConfig(checkCfg, orderMutant));
      const faultOrder = checkModule(
        join(orderDir, 'UpdateQueueEnvironmentCheck.tla'),
        join(orderDir, 'UpdateQueueEnvironmentCheck.cfg'),
        orderDir,
        1,
        [queueDir, publicContractsDir, publicEnvsDir],
      );

      const witnessStage = mkdtempSync(join(dir, 'witness-'));
      writeFileSync(
        join(witnessStage, 'UpdateQueueEnvironmentCheck.tla'),
        checkSource.replace(/^====$/m, 'NoSyncOvertake == ~sawSyncOvertake\n===='),
      );
      writeFileSync(
        join(witnessStage, 'UpdateQueueEnvironmentCheck.cfg'),
        [
          'CHECK_DEADLOCK FALSE',
          'INIT Init',
          'NEXT Next',
          'CONSTANT MaxCalls = 3',
          'CONSTANT DeferredClasses = {"deferred-1"}',
          'INVARIANT NoSyncOvertake',
          '',
        ].join('\n'),
      );
      const witnessOvertake = checkModule(
        join(witnessStage, 'UpdateQueueEnvironmentCheck.tla'),
        join(witnessStage, 'UpdateQueueEnvironmentCheck.cfg'),
        witnessStage,
        1,
        [queueDir, publicContractsDir, publicEnvsDir],
      );

      const verdict = consumerVerdict({
        modelFiles: [checkTla],
        // Append-only. PublishStep enumerates the non-empty subsets to track Sync overtakes.
        declaredPremises: ['noRenderAdjustments', 'noFinishedIdentityNoops', 'callerChosenClassSets'],
        pristine,
        properties: ['UrgentSharesSync', 'QuiescentMatchesSubmissionOrder'],
        faults: {
          UrgentSharesSync: faultUrgent,
          QuiescentMatchesSubmissionOrder: faultOrder,
        },
        witnesses: [{ property: 'NoSyncOvertake', run: witnessOvertake }],
        minStates: 50,
      });

      expect(verdict.pass, verdict.expected).toBe(true);
      expect(verdict.verdict).toBe('checked at bounds');
      expect(verdict.states).toEqual({ generated: 335, distinct: 79 });
      expect(verdict.witnesses).toHaveLength(1);
      expect(verdict.witnesses[0].property).toBe('NoSyncOvertake');
      expect(verdict.witnesses[0].states).toBeGreaterThan(1);
    });
  });

  it('negative control: SyncFirstStaysFirst passes under sync-only but fails under UpdateQueueEnvironment', () => {
    withTempDir((dir) => {
      const syncTla = join(dir, 'SyncFirstConsumerSyncOnly.tla');
      const syncCfg = join(dir, 'SyncFirstConsumerSyncOnly.cfg');
      writeFileSync(syncTla, syncOnlyConsumer);
      writeFileSync(syncCfg, [
        'CHECK_DEADLOCK FALSE',
        'INIT Init',
        'NEXT Next',
        'CONSTANT MaxCalls = 2',
        'INVARIANT SyncFirstStaysFirst',
        '',
      ].join('\n'));
      const syncRun = checkModule(syncTla, syncCfg, dir, 1, [queueDir, publicContractsDir, publicEnvsDir]);
      expect(syncRun.status).toBe(0);
      expect(syncRun.output).toContain('No error has been found');

      const envTla = join(dir, 'SyncFirstConsumerEnv.tla');
      const envCfg = join(dir, 'SyncFirstConsumerEnv.cfg');
      writeFileSync(envTla, envConsumer);
      writeFileSync(envCfg, [
        'CHECK_DEADLOCK FALSE',
        'INIT Init',
        'NEXT Next',
        'CONSTANT MaxCalls = 2',
        'CONSTANT DeferredClasses = {"deferred-1"}',
        'INVARIANT SyncFirstStaysFirst',
        '',
      ].join('\n'));
      const envRun = checkModule(envTla, envCfg, dir, 1, [queueDir, publicContractsDir, publicEnvsDir]);
      expect(envRun.status).toBe(12);
      expect(envRun.output).toContain('Invariant SyncFirstStaysFirst is violated.');

      const checkTla = join(queueDir, 'UpdateQueueEnvironmentCheck.tla');
      const checkCfg = join(queueDir, 'UpdateQueueEnvironmentCheck.cfg');
      const pristine = checkModule(checkTla, checkCfg, queueDir, 1, moduleLibraries(tree, index, checkTla));
      const orderMutant = envMutants.find(m => m.property === 'QuiescentMatchesSubmissionOrder');
      const orderDir = mkdtempSync(join(dir, 'order-'));
      writeFileSync(
        join(orderDir, 'UpdateQueueEnvironmentCheck.tla'),
        readFileSync(checkTla, 'utf8').replace(orderMutant.find, orderMutant.replace),
      );
      writeFileSync(join(orderDir, 'UpdateQueueEnvironmentCheck.cfg'), faultConfig(checkCfg, orderMutant));
      const faultOrder = checkModule(
        join(orderDir, 'UpdateQueueEnvironmentCheck.tla'),
        join(orderDir, 'UpdateQueueEnvironmentCheck.cfg'),
        orderDir,
        1,
        [queueDir, publicContractsDir, publicEnvsDir],
      );

      const verdict = consumerVerdict({
        modelFiles: [checkTla],
        // Append-only. PublishStep enumerates the non-empty subsets to track Sync overtakes.
        declaredPremises: ['noRenderAdjustments', 'noFinishedIdentityNoops', 'callerChosenClassSets'],
        pristine,
        properties: ['QuiescentMatchesSubmissionOrder'],
        faults: { QuiescentMatchesSubmissionOrder: faultOrder },
        witnesses: [{ property: 'SyncFirstStaysFirst', run: envRun }],
      });
      expect(verdict.pass, verdict.expected).toBe(true);
      expect(verdict.verdict).toBe('checked at bounds');
      expect(verdict.witnesses[0].property).toBe('SyncFirstStaysFirst');
      expect(verdict.witnesses[0].states).toBeGreaterThan(1);
    });
  });

  it('UpdateQueueEnvironment rejects empty or Sync-overlapping DeferredClasses via ASSUME and Init', () => {
    withTempDir((dir) => {
      const checkTla = join(queueDir, 'UpdateQueueEnvironmentCheck.tla');
      const envTla = join(dir, 'SyncFirstConsumerEnv.tla');
      writeFileSync(envTla, envConsumer);
      for (const badSet of ['{}', '{"sync"}']) {
        const cfg = join(dir, `bad-${badSet.length}.cfg`);
        writeFileSync(cfg, [
          'CHECK_DEADLOCK FALSE',
          'INIT Init',
          'NEXT Next',
          'CONSTANT MaxCalls = 2',
          `CONSTANT DeferredClasses = ${badSet}`,
          'INVARIANT UrgentSharesSync',
          '',
        ].join('\n'));
        const run = checkModule(checkTla, cfg, queueDir, 1, moduleLibraries(tree, index, checkTla));
        expect(run.status).not.toBe(0);

        const consumerCfg = join(dir, `bad-consumer-${badSet.length}.cfg`);
        writeFileSync(consumerCfg, [
          'CHECK_DEADLOCK FALSE',
          'INIT Init',
          'NEXT Next',
          'CONSTANT MaxCalls = 2',
          `CONSTANT DeferredClasses = ${badSet}`,
          'INVARIANT SyncFirstStaysFirst',
          '',
        ].join('\n'));
        const consumerRun = checkModule(envTla, consumerCfg, dir, 1, [queueDir]);
        const verdict = consumerVerdict({
          modelFiles: [envTla],
          declaredPremises: ['noRenderAdjustments', 'noFinishedIdentityNoops'],
          pristine: consumerRun,
          properties: ['SyncFirstStaysFirst'],
          faults: [],
        });
        expect(verdict.pass).toBe(false);
        expect(verdict.states.distinct ?? 0).toBe(0);
      }
    });
  });

  it('adds no .tla symlinks in tree/l0/update-queue and checks Apply independence directly on the algorithm model', () => {
    for (const name of readdirSync(queueDir)) {
      if (name.endsWith('.tla')) {
        expect(lstatSync(join(queueDir, name)).isSymbolicLink()).toBe(false);
      }
    }

    const applySource = readFileSync(join(queueDir, 'UpdateQueueApplyIndependence.tla'), 'utf8');
    const contractInstances = [...applySource.matchAll(/\bINSTANCE\s+UpdateQueueContract\b/g)];
    expect(contractInstances).toHaveLength(1);
    expect(applySource).toContain('ApplyMod5');
    expect(applySource).toContain('ApplyPairMod3');

    // Confirm both reducers are non-commutative and non-injective.
    const applyMod5 = (state, req) =>
      req.kind === 'value' ? req.id % 5 : req.kind === 'identity' ? state : (state * 2 + req.id) % 5;
    expect(applyMod5(applyMod5(0, { id: 1, kind: 'append' }), { id: 2, kind: 'append' }))
      .not.toBe(applyMod5(applyMod5(0, { id: 2, kind: 'append' }), { id: 1, kind: 'append' }));
    expect(applyMod5(0, { id: 1, kind: 'append' })).toBe(applyMod5(0, { id: 1, kind: 'value' }));

    const applyPairMod3 = (state, req) =>
      req.kind === 'value'
        ? [req.id % 3, 0]
        : req.kind === 'identity'
          ? state
          : [state[1], (state[0] + req.id) % 3];
    expect(applyPairMod3(applyPairMod3([0, 0], { id: 1, kind: 'append' }), { id: 2, kind: 'append' }))
      .not.toEqual(applyPairMod3(applyPairMod3([0, 0], { id: 2, kind: 'append' }), { id: 1, kind: 'append' }));
    expect(applyPairMod3([0, 0], { id: 1, kind: 'value' })).toEqual(applyPairMod3([0, 1], { id: 1, kind: 'value' }));
  });
});
