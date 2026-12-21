import { replayWordTrace } from '../../kit/host-replay.mjs';
import { release } from '../../harness/load-react.mjs';
import { lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { consumerVerdict } from '../../src/checker/check-report.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { moduleIndex, moduleLibraries, readConfig } from '../../src/checker/specs.mjs';
import { checkPublicBoundary } from '../../src/contracts/public-contracts.mjs';
import selMutants from '../../tree/l0/update-queue/updateQueueClassSelection.mutants.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tree = join(root, 'tree');
const publicContractsDir = join(root, 'public/contracts');
const publicEnvsDir = join(root, 'public/environments');
const queueDir = join(tree, 'l0/update-queue');
const lanesDir = join(tree, 'l0/lanes');
const concurrentDir = join(tree, 'l1/concurrent-updates');
const index = moduleIndex(tree);

function withTempDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'react-tla-uq-sel-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function toTlaSeq(frame) {
  if (!frame) return '<<>>';
  return `<<${frame.split('').map(Number).join(', ')}>>`;
}

// Build a replay harness over UpdateQueueClassSelection for a fixture's
// submission sequence (with optional yield point) and target publication frames.
function buildFixtureChecker(moduleName, steps, frames, { reservationOnly = false } = {}) {
  const submitEvents = [];
  for (const step of steps) {
    if (step.op === 'update') {
      submitEvents.push({
        op: 'submit',
        id: step.id,
        cls: step.priority === 'sync' ? 'sync' : 'deferred-1',
      });
    } else if (step.op === 'yield') {
      submitEvents.push({ op: 'yield' });
    }
  }
  const nonEmptyFrames = frames.slice(1); // frame 0 is initial ""
  const submitBranches = submitEvents
    .map((ev, i) => {
      if (ev.op === 'yield') {
        // Yield allows an in-flight deferred reservation to be active before later submits.
        return `  \\/ (step = ${i + 1} /\\ reserved # {} /\\ step' = ${i + 2} /\\ UNCHANGED <<requests, acknowledged, value, calculations, reserved, pubIdx>>)`;
      }
      const action = ev.cls === 'sync'
        ? `Sel!SubmitUrgent([id |-> ${ev.id}])`
        : `Sel!SubmitDeferred([id |-> ${ev.id}], "${ev.cls}")`;
      return `  \\/ (step = ${i + 1} /\\ ${action} /\\ step' = ${i + 2} /\\ UNCHANGED pubIdx)`;
    })
    .join('\n');

  const frameSeq = `<<${nonEmptyFrames.map(toTlaSeq).join(', ')}>>`;
  const totalSteps = submitEvents.length + 1;

  return `---- MODULE ${moduleName} ----
EXTENDS Naturals, Sequences, FiniteSets
VARIABLES requests, acknowledged, value, calculations, reserved, step, pubIdx

ApplyRequest(current, request) == Append(current, request.id)
Sel == INSTANCE UpdateQueueClassSelection WITH
  InitialValue <- <<>>, Apply <- ApplyRequest, DeferredClasses <- {"deferred-1"}

Frames == ${frameSeq}

Init ==
  /\\ Sel!Init
  /\\ step = 1
  /\\ pubIdx = 0

SubmitOrYield ==
${submitBranches}

ReserveStep ==
  /\\ Sel!ReserveAny
  /\\ UNCHANGED <<step, pubIdx>>

AbortStep ==
  /\\ Sel!Abort
  /\\ UNCHANGED <<step, pubIdx>>

PublishStep ==
  /\\ step = ${totalSteps}
  /\\ pubIdx < Len(Frames)
  /\\ Sel!${reservationOnly ? 'PublishReserved' : 'Publish'}(Len(requests) + 1, <<>>)
  /\\ value' = Frames[pubIdx + 1]
  /\\ pubIdx' = pubIdx + 1
  /\\ UNCHANGED step

Next == SubmitOrYield \\/ ReserveStep \\/ AbortStep \\/ PublishStep

ReachedGoal == step = ${totalSteps} /\\ pubIdx = Len(Frames) /\\ Sel!Quiescent
NeverAccepted == ~ReachedGoal
====
`;
}

function runFixtureCheck(dir, name, steps, frames, opts) {
  const tla = join(dir, `${name}.tla`);
  const cfg = join(dir, `${name}.cfg`);
  writeFileSync(tla, buildFixtureChecker(name, steps, frames, opts));
  writeFileSync(cfg, [
    'CHECK_DEADLOCK FALSE',
    'INIT Init',
    'NEXT Next',
    'INVARIANT NeverAccepted',
    '',
  ].join('\n'));
  return checkModule(tla, cfg, dir, 1, [queueDir, publicContractsDir, publicEnvsDir]);
}

describe('UpdateQueueClassSelection', () => {
  it('UpdateQueueClassSelection passes the public-contract boundary check', () => {
    const result = checkPublicBoundary([join(publicEnvsDir, 'UpdateQueueClassSelection.tla')]);
    expect(result).toEqual({
      modules: 1,
      assumptions: ['UpdateQueueContract'],
    });
  });

  it('records the entanglement disagreement between LaneSelection and UpdateQueueClassSelection without modifying LaneSelection', () => {
    withTempDir((dir) => {
      const tla = join(dir, 'EntanglementDisagreement.tla');
      const cfg = join(dir, 'EntanglementDisagreement.cfg');
      writeFileSync(tla, `---- MODULE EntanglementDisagreement ----
EXTENDS Naturals, Sequences, FiniteSets
VARIABLES pending, selected, requests, acknowledged, value, calculations, reserved

ApplyRequest(current, request) == Append(current, request.id)
L == INSTANCE LaneSelection WITH Sync <- "sync", Deferred <- {"d1", "d2"}, DeferredClassCount <- 2
S == INSTANCE UpdateQueueClassSelection WITH InitialValue <- <<>>, Apply <- ApplyRequest, DeferredClasses <- {"d1", "d2"}

Init ==
  /\\ pending = {"sync", "d1"}
  /\\ selected = {}
  /\\ S!Init

Next ==
  \\/ (L!Select({"sync"}, {"d1"}) /\\ UNCHANGED <<requests, acknowledged, value, calculations, reserved>>)
  \\/ (pending' = {"d1"} /\\ selected' = {} /\\ UNCHANGED <<requests, acknowledged, value, calculations, reserved>>)
  \\/ (L!Select({"d1"}, {"d2"}) /\\ UNCHANGED <<requests, acknowledged, value, calculations, reserved>>)

\\* LaneSelection admits both Sync+deferred and non-pending deferred entanglement,
\\* while UpdateQueueClassSelection!AdmissibleSelection rejects both.
DisagreementHolds ==
  /\\ ~S!AdmissibleSelection({"sync", "d1"}, {"sync"}, {"d1"})
  /\\ ~S!AdmissibleSelection({"d1"}, {"d1"}, {"d2"})
  /\\ S!AdmissibleSelection({"sync", "d1"}, {"sync"}, {})
  /\\ S!AdmissibleSelection({"d1", "d2"}, {"d1"}, {"d2"})

LaneSelectionAllowsSyncEntangle == ~(selected = {"sync", "d1"})
LaneSelectionAllowsNonPendingEntangle == ~(selected = {"d1", "d2"})
====
`);
      // 1. DisagreementHolds is an invariant across all states.
      writeFileSync(cfg, 'CHECK_DEADLOCK FALSE\nINIT Init\nNEXT Next\nINVARIANT DisagreementHolds\n');
      const agrees = checkModule(tla, cfg, dir, 1, [lanesDir, queueDir, publicContractsDir, publicEnvsDir]);
      expect(agrees.status).toBe(0);
      expect(agrees.output).toContain('No error has been found');

      // 2. LaneSelection reaches selected = {"sync", "d1"} (violates LaneSelectionAllowsSyncEntangle).
      writeFileSync(cfg, 'CHECK_DEADLOCK FALSE\nINIT Init\nNEXT Next\nINVARIANT LaneSelectionAllowsSyncEntangle\n');
      const syncEnt = checkModule(tla, cfg, dir, 1, [lanesDir, queueDir, publicContractsDir, publicEnvsDir]);
      expect(syncEnt.status).toBe(12);
      expect(syncEnt.output).toContain('Invariant LaneSelectionAllowsSyncEntangle is violated.');

      // 3. LaneSelection reaches selected = {"d1", "d2"} from pending = {"d1"} (violates LaneSelectionAllowsNonPendingEntangle).
      writeFileSync(cfg, 'CHECK_DEADLOCK FALSE\nINIT Init\nNEXT Next\nINVARIANT LaneSelectionAllowsNonPendingEntangle\n');
      const nonPendingEnt = checkModule(tla, cfg, dir, 1, [lanesDir, queueDir, publicContractsDir, publicEnvsDir]);
      expect(nonPendingEnt.status).toBe(12);
      expect(nonPendingEnt.output).toContain('Invariant LaneSelectionAllowsNonPendingEntangle is violated.');
    });
  });

  it('exercises tampered frames defined on tree/l0/update-queue/fixtures.json (rebase and interrupt) and records the negative result', () => {
    const fixtures = JSON.parse(readFileSync(join(queueDir, 'fixtures.json'), 'utf8'));
    const rebase = fixtures.find(f => f.id === 'rebase');
    const interrupt = fixtures.find(f => f.id === 'interrupt');
    expect(rebase?.expected).toEqual(['', '13', '1234']);
    expect(interrupt?.expected).toEqual(['', '2', '12']);

    withTempDir((dir) => {
      // rebase: expected ["", "13", "1234"] is ACCEPTED (NeverAccepted violated, exit 12).
      const rebaseOk = runFixtureCheck(dir, 'RebaseExpected', rebase.steps, rebase.expected);
      expect(rebaseOk.status).toBe(12);
      expect(rebaseOk.output).toContain('Invariant NeverAccepted is violated.');

      // rebase tampered frame 1: ["", "24", "1234"] (deferred before sync) is REJECTED (exit 0).
      const rebaseDeferredFirst = runFixtureCheck(dir, 'RebaseTamperedDeferred', rebase.steps, ['', '24', '1234']);
      expect(rebaseDeferredFirst.status).toBe(0);
      expect(rebaseDeferredFirst.output).toContain('No error has been found');

      // rebase tampered frame 2: ["", "1234"] (sync entangles deferred) is REJECTED (exit 0).
      const rebaseSyncEntangled = runFixtureCheck(dir, 'RebaseTamperedEntangled', rebase.steps, ['', '1234']);
      expect(rebaseSyncEntangled.status).toBe(0);
      expect(rebaseSyncEntangled.output).toContain('No error has been found');

      // interrupt: expected ["", "2", "12"] is ACCEPTED (exit 12).
      const interruptOk = runFixtureCheck(dir, 'InterruptExpected', interrupt.steps, interrupt.expected);
      expect(interruptOk.status).toBe(12);
      expect(interruptOk.output).toContain('Invariant NeverAccepted is violated.');

      // interrupt tampered frame 3: ["", "1", "12"] (deferred commits after sync arrives following yield).
      // Under the internal reservation-only relation (what ConcurrentUpdates refines) it is NOT rejected (exit 12):
      // this is the recorded negative result.
      const interruptTamperedOpen = runFixtureCheck(dir, 'InterruptTamperedOpen', interrupt.steps, ['', '1', '12'], { reservationOnly: true });
      expect(interruptTamperedOpen.status).toBe(12);
      expect(interruptTamperedOpen.output).toContain('Invariant NeverAccepted is violated.');

      // With an explicit publication-time sync-preemption premise, ["", "1", "12"] IS rejected (exit 0),
      // while ConcurrentUpdatesClassSelectionRefinement's mutant proves ConcurrentUpdates does not discharge it.
      const interruptTamperedPreempt = runFixtureCheck(
        dir, 'InterruptTamperedPreempt', interrupt.steps, ['', '1', '12'],
      );
      expect(interruptTamperedPreempt.status).toBe(0);
      expect(interruptTamperedPreempt.output).toContain('No error has been found');
    });
  });

  it('UpdateQueueClassSelectionCheck passes consumerVerdict with pristine, fault, and multi-state witness runs', () => {
    withTempDir((dir) => {
      const selTla = join(publicEnvsDir, 'UpdateQueueClassSelection.tla');
      const checkTla = join(queueDir, 'UpdateQueueClassSelectionCheck.tla');
      const checkAltCfg = join(queueDir, 'UpdateQueueClassSelectionCheck.alt.cfg');
      const libs = moduleLibraries(tree, index, checkTla);

      const pristine = checkModule(checkTla, checkAltCfg, queueDir, 1, libs);

      const syncEntMutant = selMutants.find(m => m.property === 'ReservedRespectsEntanglementPremise');
      const pendingMutant = selMutants.find(m => m.property === 'ReservationMatchesPending' && m.config);
      expect(syncEntMutant).toBeDefined();
      expect(pendingMutant).toBeDefined();

      const selSource = readFileSync(selTla, 'utf8');
      const checkSource = readFileSync(checkTla, 'utf8');
      const {rest, properties} = readConfig(readFileSync(checkAltCfg, 'utf8'));
      const faultConfig = ({property}) => [...rest, `${properties.get(property)} ${property}`, ''].join('\n');

      const fault1Dir = mkdtempSync(join(dir, 'fault-ent-'));
      writeFileSync(join(fault1Dir, 'UpdateQueueClassSelection.tla'), selSource.replace(syncEntMutant.find, syncEntMutant.replace));
      writeFileSync(join(fault1Dir, 'UpdateQueueClassSelectionCheck.tla'), checkSource);
      writeFileSync(join(fault1Dir, 'UpdateQueueClassSelectionCheck.alt.cfg'), faultConfig(syncEntMutant));
      const fault1 = checkModule(
        join(fault1Dir, 'UpdateQueueClassSelectionCheck.tla'),
        join(fault1Dir, 'UpdateQueueClassSelectionCheck.alt.cfg'),
        fault1Dir,
        1,
        [queueDir, publicContractsDir],
      );

      const fault2Dir = mkdtempSync(join(dir, 'fault-pend-'));
      writeFileSync(join(fault2Dir, 'UpdateQueueClassSelection.tla'), selSource.replace(pendingMutant.find, pendingMutant.replace));
      writeFileSync(join(fault2Dir, 'UpdateQueueClassSelectionCheck.tla'), checkSource);
      writeFileSync(join(fault2Dir, 'UpdateQueueClassSelectionCheck.alt.cfg'), faultConfig(pendingMutant));
      const fault2 = checkModule(
        join(fault2Dir, 'UpdateQueueClassSelectionCheck.tla'),
        join(fault2Dir, 'UpdateQueueClassSelectionCheck.alt.cfg'),
        fault2Dir,
        1,
        [queueDir, publicContractsDir],
      );

      const witnessDir = mkdtempSync(join(dir, 'witness-'));
      writeFileSync(
        join(witnessDir, 'UpdateQueueClassSelectionCheck.tla'),
        checkSource.replace(/^====$/m, 'NoTwoDeferredEntangled == ~(reserved = {"deferred-1", "deferred-2"})\n===='),
      );
      writeFileSync(
        join(witnessDir, 'UpdateQueueClassSelectionCheck.alt.cfg'),
        [
          'SPECIFICATION Spec',
          'CONSTANTS',
          '  MaxCalls = 3',
          '  DeferredClasses = {"deferred-1", "deferred-2"}',
          'INVARIANT NoTwoDeferredEntangled',
          'CHECK_DEADLOCK FALSE',
          '',
        ].join('\n'),
      );
      const witness = checkModule(
        join(witnessDir, 'UpdateQueueClassSelectionCheck.tla'),
        join(witnessDir, 'UpdateQueueClassSelectionCheck.alt.cfg'),
        witnessDir,
        1,
        [queueDir, publicContractsDir, publicEnvsDir],
      );

      const verdict = consumerVerdict({
        modelFiles: [checkTla],
        // Append-only. ReserveStep enumerates singleton roots and deferred extras.
        declaredPremises: ['noRenderAdjustments', 'noFinishedIdentityNoops', 'callerChosenReservation'],
        pristine,
        properties: [
          { name: 'ReservedRespectsEntanglementPremise', section: 'INVARIANT' },
          { name: 'ReservationMatchesPending', section: 'PROPERTY' },
        ],
        faults: {
          ReservedRespectsEntanglementPremise: fault1,
          ReservationMatchesPending: fault2,
        },
        witnesses: [{ property: 'NoTwoDeferredEntangled', run: witness }],
        minStates: 100,
      });

      expect(verdict.pass, verdict.expected).toBe(true);
      expect(verdict.verdict).toBe('checked at bounds');
      expect(verdict.states).toEqual({ generated: 806, distinct: 394 });
      expect(verdict.witnesses).toHaveLength(1);
      expect(verdict.witnesses[0].property).toBe('NoTwoDeferredEntangled');
      expect(verdict.witnesses[0].states).toBeGreaterThan(1);
    });
  });

  it('adds no .tla symlinks in tree/l0/update-queue or tree/l1/concurrent-updates', () => {
    for (const dir of [queueDir, concurrentDir]) {
      for (const name of readdirSync(dir)) {
        if (name.endsWith('.tla')) {
          expect(lstatSync(join(dir, name)).isSymbolicLink()).toBe(false);
        }
      }
    }
  });
});

it('refuses permissive replay and excludes deferred publications ahead of pending sync work', () => {
  const { steps, expected } = JSON.parse(readFileSync(join(queueDir, 'fixtures.json')))
    .find(f => f.id === 'rebase');
  const recorded = [
    ...steps.filter(s => s.op === 'update').map(s => ({ kind: s.priority, id: s.id })),
    ...expected.slice(1).map(frame => ({ kind: 'frame', value: Array.from(frame, Number) })),
    { kind: 'drained', value: Array.from(expected.at(-1), Number) },
  ];
  const deferredFirst = recorded.with(4, { kind: 'frame', value: [2, 4] });
  const impossible = recorded.with(-1, { kind: 'drained', value: [9] });

  function replay(environment, rows, tamperedRows = impossible, modules = {}) {
    const selection = environment === 'UpdateQueueClassSelection';
    const renderModule = word => String.raw`---- MODULE QueueReplay ----
EXTENDS Naturals, Sequences, FiniteSets
VARIABLES requests, acknowledged, value, calculations, cursor${selection ? ', reserved' : ''}
ApplyRequest(v, request) == Append(v, request.id)
(* INSTANCE UpdateQueueEnvironment *)
Label == "INSTANCE UpdateQueueEnvironment"
Env == INSTANCE ${environment} WITH
  InitialValue <- <<>>, Apply <- ApplyRequest, DeferredClasses <- {"d"}
Word == ${word}
Init == Env!Init /\ cursor = 1
Step(row) ==
  CASE row.kind = "sync" -> Env!SubmitUrgent([id |-> row.id])
    [] row.kind = "transition" -> Env!SubmitDeferred([id |-> row.id], "d")
    ${selection ? String.raw`[] row.kind = "yield" -> reserved # {} /\ UNCHANGED <<requests, acknowledged, value, calculations, reserved>>` : ''}
    [] row.kind = "frame" ->
         /\ ${selection ? 'Env!Publish(Len(requests) + 1, <<>>)'
           : 'Env!PublishAny(Len(requests) + 1, <<>>)'}
         /\ value' = row.value
    [] row.kind = "drained" ->
         /\ Env!Quiescent /\ value = row.value
         /\ UNCHANGED <<requests, acknowledged, value, calculations${selection ? ', reserved' : ''}>>
Next ==
  \/ /\ cursor <= Len(Word)
     /\ Step(Word[cursor])
     /\ cursor' = cursor + 1
${selection ? String.raw`  \/ /\ (Env!ReserveAny \/ Env!Abort)
     /\ UNCHANGED cursor` : ''}
SubmittedOnly == \A i \in DOMAIN value : value[i] \in DOMAIN requests
NeverAccepted == cursor <= Len(Word)
====
`;
    const config = 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT ';
    return replayWordTrace({
      model: 'QueueReplay', renderModule, rows, tamperedRows, modules,
      checkModule, libraries: [publicContractsDir, publicEnvsDir], reactVersion: release.react,
      safetyConfig: config + 'SubmittedOnly\n', acceptConfig: config + 'NeverAccepted\n',
      properties: ['SubmittedOnly'],
      faults: { SubmittedOnly: word => renderModule(word)
        .replace('Append(v, request.id)', 'Append(v, 9)').replace("value' = row.value", 'TRUE') },
    });
  }

  const permissive = replay('UpdateQueueEnvironment', deferredFirst);
  expect(permissive.accepted).toBe(false);
  expect(permissive.notices).toEqual([expect.objectContaining({
    id: 'permissiveReplayEnvironment', reason: expect.stringMatching(/UpdateQueueClassSelection.*LLP 0010 B9/),
  })]);
  expect(permissive.claim).toBeNull();
  const nested = {
    'Indirect.tla': '---- MODULE Indirect ----\nEXTENDS UpdateQueueEnvironment\n====',
    'Hidden.tla': '---- MODULE Hidden ----\nEXTENDS UpdateQueueClassSelection\nUnsafe == PublishReserved(1, <<>>)\n====',
  };
  for (const helper of ['Indirect', 'Hidden']) {
    const rejected = replay(helper, recorded, impossible, nested);
    expect(rejected.accepted).toBe(false);
    expect(rejected.notices).toEqual(permissive.notices);
    expect(rejected.runs).toBeNull();
  }
  const restricted = replay('UpdateQueueClassSelection', deferredFirst);
  expect(restricted.accepted).toBe(false);
  expect(restricted.runs.accepted.status).toBe(0);
  expect(restricted.runs.accepted.output).toContain('No error has been found');
  expect(restricted.notices).toEqual([]);
  expect(restricted.claim.notices).toEqual([]);
  const interrupt = [
    { kind: 'transition', id: 1 }, { kind: 'yield' }, { kind: 'sync', id: 2 },
    { kind: 'frame', value: [2] }, { kind: 'frame', value: [1, 2] }, { kind: 'drained', value: [1, 2] },
  ];
  const deferred = interrupt.with(3, { kind: 'frame', value: [1] });
  const interrupted = replay('UpdateQueueClassSelection', interrupt, deferred);
  expect(interrupted.accepted, interrupted.reason).toBe(true);
  expect(interrupted.rejectedTampered).toBe(true);
  const real = replay('UpdateQueueClassSelection', recorded, impossible, nested);
  expect(real.accepted, real.reason).toBe(true);
  expect(real.notices).toEqual([]);
  expect(real.claim.caveats).toContain('premises not applicable: trace replay');
});
