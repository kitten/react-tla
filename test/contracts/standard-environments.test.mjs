import { lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { consumerVerdict } from '../../src/checker/check-report.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { proofLookup } from '../../src/reference/lookup/explain.mjs';
import { faultConfig } from './fault-config.mjs';
import { moduleIndex, moduleLibraries } from '../../src/checker/specs.mjs';
import { checkPublicBoundary, contracts } from '../../src/contracts/public-contracts.mjs';
import suspenseMutants from '../../tree/l0/suspense/suspenseEnvironment.mutants.mjs';
import suspenseTransitionsMutants from '../../tree/l1/suspense-transitions/suspenseTransitionsEnvironment.mutants.mjs';
import rootMutants from '../../tree/l2/reconciler/rootEnvironment.mutants.mjs';

// All cases in this file read the same immutable checkout.
const lookup = await proofLookup();

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tree = join(root, 'tree');
const publicContractsDir = join(root, 'public/contracts');
const publicEnvsDir = join(root, 'public/environments');
const suspenseDir = join(tree, 'l0/suspense');
const stDir = join(tree, 'l1/suspense-transitions');
const reconcilerDir = join(tree, 'l2/reconciler');
const index = moduleIndex(tree);

function withTempDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'react-tla-boundary-env-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function stageMutantRun(dir, prefix, envName, checkName, cfgName, sourceDir, mutant) {
  const stage = mkdtempSync(join(dir, prefix));
  const envSource = readFileSync(join(publicEnvsDir, envName), 'utf8');
  const checkSource = readFileSync(join(sourceDir, checkName), 'utf8');
  const cfgSource = faultConfig(join(sourceDir, cfgName), mutant);
  if (mutant.file.endsWith(envName)) {
    const mutated = envSource.replace(mutant.find, mutant.replace);
    expect(mutated).not.toBe(envSource);
    writeFileSync(join(stage, envName), mutated);
    writeFileSync(join(stage, checkName), checkSource);
  } else {
    const mutated = checkSource.replace(mutant.find, mutant.replace);
    expect(mutated).not.toBe(checkSource);
    writeFileSync(join(stage, envName), envSource);
    writeFileSync(join(stage, checkName), mutated);
  }
  writeFileSync(join(stage, cfgName), cfgSource);
  return checkModule(join(stage, checkName), join(stage, cfgName), stage, 1, [sourceDir, publicContractsDir]);
}

// Negative control 1: ContentStaysVisible passes under first-mount-only fallback, fails under SuspenseEnvironment.
const suspenseFirstMountOnly = `---- MODULE ContentStaysVisibleFirstMountOnly ----
EXTENDS Naturals
CONSTANTS Identities, MaxSteps
VARIABLES screen, ready, pending, steps, sawContent

Boundary == INSTANCE SuspenseContract
  WITH Identities <- Identities, observation <- screen

Init ==
  /\\ screen = [view |-> "empty", identity |-> 0]
  /\\ ready = FALSE /\\ pending = FALSE /\\ steps = 0 /\\ sawContent = FALSE

Settle ==
  /\\ steps < MaxSteps /\\ ~ready /\\ ready' = TRUE /\\ steps' = steps + 1
  /\\ UNCHANGED <<screen, pending, sawContent>>

Invalidate ==
  /\\ steps < MaxSteps /\\ ready /\\ ready' = FALSE /\\ steps' = steps + 1
  /\\ UNCHANGED <<screen, pending, sawContent>>

ShowFirstFallbackOnly ==
  /\\ steps < MaxSteps /\\ screen.view = "empty" /\\ ~ready
  /\\ screen' = [view |-> "fallback", identity |-> 0]
  /\\ pending' = TRUE /\\ steps' = steps + 1 /\\ UNCHANGED <<ready, sawContent>>

Reveal ==
  \\E id \\in Identities :
    /\\ steps < MaxSteps
    /\\ Boundary!ShowContent(screen, Boundary!Content(id), ready, id)
    /\\ screen' = Boundary!Content(id)
    /\\ pending' = FALSE /\\ steps' = steps + 1 /\\ sawContent' = TRUE /\\ UNCHANGED ready

Next == Settle \\/ Invalidate \\/ ShowFirstFallbackOnly \\/ Reveal
ContentStaysVisible == sawContent => screen.view = "content"
====
`;

const suspenseEnvConsumer = `---- MODULE ContentStaysVisibleEnv ----
EXTENDS Naturals
CONSTANTS Identities, MaxSteps
VARIABLES screen, ready, pending, steps, sawContent

Env == INSTANCE SuspenseEnvironment WITH Identities <- Identities, MaxSteps <- MaxSteps

Init == Env!Init /\\ sawContent = FALSE
Next ==
  /\\ Env!Step
  /\\ sawContent' = (sawContent \\/ screen'.view = "content")

ContentStaysVisible == sawContent => screen.view = "content"
====
`;

// Negative control 2: AlwaysKeepsContent passes under transition-only, fails under SuspenseTransitionsEnvironment.
const stTransitionOnly = `---- MODULE AlwaysKeepsContentTransitionOnly ----
EXTENDS Naturals
CONSTANTS Identities, Values, MaxPublishes
VARIABLES visible, workKind, target, ready, publishes, sawContent

Env == INSTANCE SuspenseTransitionsEnvironment
  WITH Identities <- Identities, Values <- Values, MaxPublishes <- MaxPublishes

Init == Env!Init /\\ sawContent = FALSE
Next ==
  /\\ (\\/ (\\E v \\in Values : Env!StartTransition(v))
      \\/ Env!Settle
      \\/ Env!PublishPreview
      \\/ Env!PublishFallback
      \\/ (\\E id \\in Identities : Env!PublishResult(id)))
  /\\ sawContent' = (sawContent \\/ visible'.view = "content")

AlwaysKeepsContent == sawContent => visible.view = "content"
====
`;

const stEnvConsumer = `---- MODULE AlwaysKeepsContentEnv ----
EXTENDS Naturals
CONSTANTS Identities, Values, MaxPublishes
VARIABLES visible, workKind, target, ready, publishes, sawContent

Env == INSTANCE SuspenseTransitionsEnvironment
  WITH Identities <- Identities, Values <- Values, MaxPublishes <- MaxPublishes

Init == Env!Init /\\ sawContent = FALSE
Next ==
  /\\ (\\/ (\\E v \\in Values : Env!StartUrgent(v) \\/ Env!StartTransition(v))
      \\/ Env!Settle
      \\/ Env!PublishPreview
      \\/ Env!PublishFallback
      \\/ (\\E id \\in Identities : Env!PublishResult(id)))
  /\\ sawContent' = (sawContent \\/ visible'.view = "content")

AlwaysKeepsContent == sawContent => visible.view = "content"
====
`;

// Negative control 3: PassiveBeforePaint passes under settled-only paint, fails under RootEnvironment.
const rootSettledPaintOnly = `---- MODULE PassiveBeforePaintSettledOnly ----
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS StoreValues, MaxRequests, MaxPublishes
VARIABLES requests, visible, attached, phase, callbacks, painted, retired

Payloads == {[context |-> 1, children |-> <<<<"a", "item">>>>]}
Env == INSTANCE RootEnvironment
  WITH Payloads <- Payloads, StoreValues <- StoreValues,
       MaxRequests <- MaxRequests, MaxPublishes <- MaxPublishes

Init == Env!Init
Next ==
  \\/ (\\E req \\in Payloads : Env!Submit(req))
  \\/ (\\E applied \\in (SUBSET (DOMAIN requests)), sv \\in StoreValues :
        visible.applied \\subseteq applied /\\ applied # visible.applied
        /\\ Env!Publish(applied, sv, <<>>))
  \\/ (\\E op \\in BOOLEAN : Env!RunLayout(<<>>, op))
  \\/ Env!RunPassive(<<>>)
  \\/ (phase = "settled" /\\ Env!RunPaint)

PassiveBeforePaint == (visible.id > 0 /\\ painted = visible.id) => phase # "passive"
====
`;

const rootEnvConsumer = `---- MODULE PassiveBeforePaintEnv ----
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS StoreValues, MaxRequests, MaxPublishes
VARIABLES requests, visible, attached, phase, callbacks, painted, retired

Payloads == {[context |-> 1, children |-> <<<<"a", "item">>>>]}
Env == INSTANCE RootEnvironment
  WITH Payloads <- Payloads, StoreValues <- StoreValues,
       MaxRequests <- MaxRequests, MaxPublishes <- MaxPublishes

Init == Env!Init
Next ==
  \\/ (\\E req \\in Payloads : Env!Submit(req))
  \\/ (\\E applied \\in (SUBSET (DOMAIN requests)), sv \\in StoreValues :
        visible.applied \\subseteq applied /\\ applied # visible.applied
        /\\ Env!Publish(applied, sv, <<>>))
  \\/ (\\E op \\in BOOLEAN : Env!RunLayout(<<>>, op))
  \\/ Env!RunPassive(<<>>)
  \\/ Env!RunPaint

PassiveBeforePaint == (visible.id > 0 /\\ painted = visible.id) => phase # "passive"
====
`;

describe('standard environments (Suspense, SuspenseTransitions, Reconciler)', () => {
  it('all three environment modules pass checkPublicBoundary without expanding contracts and match package exports', () => {
    expect(checkPublicBoundary([join(publicEnvsDir, 'SuspenseEnvironment.tla')])).toEqual({
      modules: 1,
      assumptions: ['SuspenseContract'],
    });
    expect(checkPublicBoundary([join(publicEnvsDir, 'SuspenseTransitionsEnvironment.tla')])).toEqual({
      modules: 1,
      assumptions: ['SuspenseTransitionsContract'],
    });
    expect(checkPublicBoundary([join(publicEnvsDir, 'RootEnvironment.tla')])).toEqual({
      modules: 1,
      assumptions: ['ReconcilerContract'],
    });

    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    const exportedContracts = Object.entries(pkg.exports)
      .filter(([key]) => key.startsWith('./contracts/') && key.endsWith('.tla'))
      .map(([, path]) => basename(path, '.tla'));
    expect(Object.keys(contracts).sort()).toEqual(exportedContracts.sort());
    expect(Object.hasOwn(contracts, 'SuspenseEnvironment')).toBe(false);
    expect(Object.hasOwn(contracts, 'SuspenseTransitionsEnvironment')).toBe(false);
    expect(Object.hasOwn(contracts, 'RootEnvironment')).toBe(false);

    expect(pkg.exports['./environments/suspense.tla']).toBe('./public/environments/SuspenseEnvironment.tla');
    expect(pkg.exports['./environments/suspense-transitions.tla']).toBe('./public/environments/SuspenseTransitionsEnvironment.tla');
    expect(pkg.exports['./environments/root.tla']).toBe('./public/environments/RootEnvironment.tla');

    for (const dir of [suspenseDir, stDir, reconcilerDir]) {
      for (const name of readdirSync(dir)) {
        if (name.endsWith('.tla')) {
          expect(lstatSync(join(dir, name)).isSymbolicLink()).toBe(false);
        }
      }
    }
  });

  it('SuspenseEnvironmentCheck passes consumerVerdict and catches negative control + invalid bounds', () => {
    withTempDir((dir) => {
      const checkTla = join(suspenseDir, 'SuspenseEnvironmentCheck.tla');
      const checkCfg = join(suspenseDir, 'SuspenseEnvironmentCheck.cfg');
      const libs = moduleLibraries(tree, index, checkTla);
      const pristine = checkModule(checkTla, checkCfg, suspenseDir, 1, libs);

      const mReveal = suspenseMutants.find(m => m.property === 'RevealRequiresReadyAndStableIdentity' && !m.config);
      const mFallback = suspenseMutants.find(m => m.property === 'FallbackRetainsMountedIdentity');
      const faultReveal = stageMutantRun(dir, 's-rev-', 'SuspenseEnvironment.tla', 'SuspenseEnvironmentCheck.tla', 'SuspenseEnvironmentCheck.cfg', suspenseDir, mReveal);
      const faultFallback = stageMutantRun(dir, 's-fb-', 'SuspenseEnvironment.tla', 'SuspenseEnvironmentCheck.tla', 'SuspenseEnvironmentCheck.cfg', suspenseDir, mFallback);

      const witnessStage = mkdtempSync(join(dir, 's-wit-'));
      writeFileSync(
        join(witnessStage, 'SuspenseEnvironmentCheck.tla'),
        readFileSync(checkTla, 'utf8').replace(/^====$/m, 'NoFallbackAfterReveal == ~sawHiddenAfterReveal\n===='),
      );
      writeFileSync(
        join(witnessStage, 'SuspenseEnvironmentCheck.cfg'),
        'INIT Init\nNEXT Next\nCONSTANTS\n  Identities = {1, 2}\n  MaxSteps = 5\nINVARIANT NoFallbackAfterReveal\nCHECK_DEADLOCK FALSE\n',
      );
      const witnessRun = checkModule(
        join(witnessStage, 'SuspenseEnvironmentCheck.tla'),
        join(witnessStage, 'SuspenseEnvironmentCheck.cfg'),
        witnessStage,
        1,
        [suspenseDir, publicContractsDir, publicEnvsDir],
      );

      const verdict = consumerVerdict({
        modelFiles: [checkTla],
        pristine,
        properties: ['RevealRequiresReadyAndStableIdentity', 'FallbackRetainsMountedIdentity'],
        faults: {
          RevealRequiresReadyAndStableIdentity: faultReveal,
          FallbackRetainsMountedIdentity: faultFallback,
        },
        witnesses: [{ property: 'NoFallbackAfterReveal', run: witnessRun }],
        minStates: 40,
      });
      expect(verdict.pass, verdict.expected).toBe(true);
      expect(verdict.verdict).toBe('checked at bounds');
      expect(verdict.states).toEqual({ generated: 112, distinct: 50 });
      expect(verdict.witnesses[0].states).toBeGreaterThan(1);

      // Negative control: passes under first-mount-only fallback, fails under SuspenseEnvironment.
      const narrowTla = join(dir, 'ContentStaysVisibleFirstMountOnly.tla');
      const narrowCfg = join(dir, 'ContentStaysVisibleFirstMountOnly.cfg');
      writeFileSync(narrowTla, suspenseFirstMountOnly);
      writeFileSync(narrowCfg, 'INIT Init\nNEXT Next\nCONSTANTS\n  Identities = {1}\n  MaxSteps = 4\nINVARIANT ContentStaysVisible\nCHECK_DEADLOCK FALSE\n');
      const narrowRun = checkModule(narrowTla, narrowCfg, dir, 1, [suspenseDir, publicContractsDir, publicEnvsDir]);
      expect(narrowRun.status).toBe(0);

      const envTla = join(dir, 'ContentStaysVisibleEnv.tla');
      const envCfg = join(dir, 'ContentStaysVisibleEnv.cfg');
      writeFileSync(envTla, suspenseEnvConsumer);
      writeFileSync(envCfg, 'INIT Init\nNEXT Next\nCONSTANTS\n  Identities = {1}\n  MaxSteps = 4\nINVARIANT ContentStaysVisible\nCHECK_DEADLOCK FALSE\n');
      const envRun = checkModule(envTla, envCfg, dir, 1, [suspenseDir, publicContractsDir, publicEnvsDir]);
      expect(envRun.status).toBe(12);
      expect(envRun.output).toContain('Invariant ContentStaysVisible is violated.');

      // Invalid bounds rejected via ASSUME.
      for (const [ids, steps] of [['{}', '4'], ['{0}', '4'], ['{1}', '1']]) {
        const badCfg = join(dir, `bad-s-${ids.length}-${steps}.cfg`);
        writeFileSync(badCfg, `INIT Init\nNEXT Next\nCONSTANTS\n  Identities = ${ids}\n  MaxSteps = ${steps}\nINVARIANT RevealRequiresReadyAndStableIdentity\nCHECK_DEADLOCK FALSE\n`);
        expect(checkModule(checkTla, badCfg, suspenseDir, 1, libs).status).not.toBe(0);
      }
    });
  });

  it('SuspenseTransitionsEnvironmentCheck passes consumerVerdict and catches negative control + invalid bounds', () => {
    withTempDir((dir) => {
      const checkTla = join(stDir, 'SuspenseTransitionsEnvironmentCheck.tla');
      const checkCfg = join(stDir, 'SuspenseTransitionsEnvironmentCheck.cfg');
      const libs = moduleLibraries(tree, index, checkTla);
      const pristine = checkModule(checkTla, checkCfg, stDir, 1, libs);

      const mProt = suspenseTransitionsMutants.find(m => m.property === 'ProtectedTransitionKeepsRevealed');
      const mComp = suspenseTransitionsMutants.find(m => m.property === 'CompleteClearsPendingAndKeepsIdentity' && !m.config);
      const mFallback = suspenseTransitionsMutants.find(m => m.property === 'FallbackKeepsPrimaryFields');
      const faultProt = stageMutantRun(dir, 'st-prot-', 'SuspenseTransitionsEnvironment.tla', 'SuspenseTransitionsEnvironmentCheck.tla', 'SuspenseTransitionsEnvironmentCheck.cfg', stDir, mProt);
      const faultComp = stageMutantRun(dir, 'st-comp-', 'SuspenseTransitionsEnvironment.tla', 'SuspenseTransitionsEnvironmentCheck.tla', 'SuspenseTransitionsEnvironmentCheck.cfg', stDir, mComp);
      const faultFallback = stageMutantRun(dir, 'st-fallback-', 'SuspenseTransitionsEnvironment.tla', 'SuspenseTransitionsEnvironmentCheck.tla', 'SuspenseTransitionsEnvironmentCheck.cfg', stDir, mFallback);

      const witnessStage = mkdtempSync(join(dir, 'st-wit-'));
      writeFileSync(
        join(witnessStage, 'SuspenseTransitionsEnvironmentCheck.tla'),
        readFileSync(checkTla, 'utf8').replace(/^====$/m, 'NoUrgentFallbackAfterReveal == ~sawUrgentFallbackAfterReveal\n===='),
      );
      writeFileSync(
        join(witnessStage, 'SuspenseTransitionsEnvironmentCheck.cfg'),
        'INIT Init\nNEXT Next\nCONSTANTS\n  Identities = {1}\n  Values = {1, 2}\n  MaxPublishes = 3\nINVARIANT NoUrgentFallbackAfterReveal\nCHECK_DEADLOCK FALSE\n',
      );
      const witnessRun = checkModule(
        join(witnessStage, 'SuspenseTransitionsEnvironmentCheck.tla'),
        join(witnessStage, 'SuspenseTransitionsEnvironmentCheck.cfg'),
        witnessStage,
        1,
        [stDir, publicContractsDir, publicEnvsDir],
      );

      const replacementTla = join(witnessStage, 'Replacement.tla');
      const replacementCfg = join(witnessStage, 'Replacement.cfg');
      writeFileSync(replacementTla, String.raw`---- MODULE Replacement ----
EXTENDS SuspenseTransitionsEnvironmentCheck
VARIABLE step
Begin == Init /\ step = 0
Advance ==
  /\ step' = step + 1
  /\ \/ step = 0 /\ StartUrgentStep /\ target' = 1
     \/ step = 1 /\ SettleStep
     \/ step = 2 /\ ResultStep
     \/ step = 3 /\ StartTransitionStep /\ target' = 2
     \/ step = 4 /\ PreviewStep
     \/ step = 5 /\ visible.pending /\ workKind = "transition" /\ StartTransitionStep /\ target' = 1
     \/ step = 6 /\ SettleStep
     \/ step = 7 /\ ResultStep
NoReplacementResult == ~(step = 8 /\ visible.view = "content" /\ visible.value = 1 /\ ~visible.pending)
====`);
      writeFileSync(replacementCfg, `INIT Begin
NEXT Advance
CONSTANTS
  Identities = {1}
  Values = {1, 2}
  MaxPublishes = 3
INVARIANT NoReplacementResult
CHECK_DEADLOCK FALSE
`);
      const replacement = () => checkModule(replacementTla, replacementCfg, witnessStage, 1, [publicContractsDir, publicEnvsDir]);
      const replacementRun = replacement();

      // Restoring the idle-only guard must remove the witness.
      const envName = 'SuspenseTransitionsEnvironment.tla';
      const source = readFileSync(join(publicEnvsDir, envName), 'utf8');
      const restricted = source.replace('workKind \\in {"none", "transition"}', 'workKind = "none"');
      expect(restricted).not.toBe(source);
      writeFileSync(join(witnessStage, envName), restricted);
      expect(replacement().status).toBe(0);

      const verdict = consumerVerdict({
        modelFiles: [checkTla],
        pristine,
        properties: ['ProtectedTransitionKeepsRevealed', 'CompleteClearsPendingAndKeepsIdentity', 'FallbackKeepsPrimaryFields'],
        faults: {
          ProtectedTransitionKeepsRevealed: faultProt,
          CompleteClearsPendingAndKeepsIdentity: faultComp,
          FallbackKeepsPrimaryFields: faultFallback,
        },
        witnesses: [
          { property: 'NoUrgentFallbackAfterReveal', run: witnessRun },
          { property: 'NoReplacementResult', run: replacementRun },
        ],
        minStates: 100,
      });
      expect(verdict.pass, verdict.expected).toBe(true);
      expect(verdict.verdict).toBe('checked at bounds');
      expect(verdict.states).toEqual({ generated: 1375, distinct: 347 });
      expect(verdict.witnesses[0].states).toBeGreaterThan(1);
      expect(verdict.witnesses[1]).toEqual({ property: 'NoReplacementResult', status: 12, states: 9 });

      // Negative control: passes under transition-only wrapper, fails under SuspenseTransitionsEnvironment.
      const narrowTla = join(dir, 'AlwaysKeepsContentTransitionOnly.tla');
      const narrowCfg = join(dir, 'AlwaysKeepsContentTransitionOnly.cfg');
      writeFileSync(narrowTla, stTransitionOnly);
      writeFileSync(narrowCfg, 'INIT Init\nNEXT Next\nCONSTANTS\n  Identities = {1}\n  Values = {1}\n  MaxPublishes = 2\nINVARIANT AlwaysKeepsContent\nCHECK_DEADLOCK FALSE\n');
      expect(checkModule(narrowTla, narrowCfg, dir, 1, [stDir, publicContractsDir, publicEnvsDir]).status).toBe(0);

      const envTla = join(dir, 'AlwaysKeepsContentEnv.tla');
      const envCfg = join(dir, 'AlwaysKeepsContentEnv.cfg');
      writeFileSync(envTla, stEnvConsumer);
      writeFileSync(envCfg, 'INIT Init\nNEXT Next\nCONSTANTS\n  Identities = {1}\n  Values = {1}\n  MaxPublishes = 2\nINVARIANT AlwaysKeepsContent\nCHECK_DEADLOCK FALSE\n');
      const envRun = checkModule(envTla, envCfg, dir, 1, [stDir, publicContractsDir, publicEnvsDir]);
      expect(envRun.status).toBe(12);
      expect(envRun.output).toContain('Invariant AlwaysKeepsContent is violated.');

      // Invalid bounds rejected via ASSUME.
      for (const [ids, vals, pubs] of [['{}', '{1}', '2'], ['{1}', '{0}', '2'], ['{1}', '{1}', '1']]) {
        const badCfg = join(dir, `bad-st-${ids.length}-${vals.length}-${pubs}.cfg`);
        writeFileSync(badCfg, `INIT Init\nNEXT Next\nCONSTANTS\n  Identities = ${ids}\n  Values = ${vals}\n  MaxPublishes = ${pubs}\nINVARIANT ProtectedTransitionKeepsRevealed\nCHECK_DEADLOCK FALSE\n`);
        expect(checkModule(checkTla, badCfg, stDir, 1, libs).status).not.toBe(0);
      }
    });
  });

  it('RootEnvironmentCheck passes consumerVerdict and catches negative control + invalid bounds', () => {
    withTempDir((dir) => {
      const checkTla = join(reconcilerDir, 'RootEnvironmentCheck.tla');
      const checkCfg = join(reconcilerDir, 'RootEnvironmentCheck.cfg');
      const libs = moduleLibraries(tree, index, checkTla);
      const pristine = checkModule(checkTla, checkCfg, reconcilerDir, 1, libs);

      const mCoh = rootMutants.find(m => m.property === 'CoherentAndRetiredNeverReused');
      const mLay = rootMutants.find(m => m.property === 'LayoutBeforePaintAndSettledAttachments' && !m.config);
      const faultCoh = stageMutantRun(dir, 'r-coh-', 'RootEnvironment.tla', 'RootEnvironmentCheck.tla', 'RootEnvironmentCheck.cfg', reconcilerDir, mCoh);
      const faultLay = stageMutantRun(dir, 'r-lay-', 'RootEnvironment.tla', 'RootEnvironmentCheck.tla', 'RootEnvironmentCheck.cfg', reconcilerDir, mLay);

      const witnessStage = mkdtempSync(join(dir, 'r-wit-'));
      writeFileSync(
        join(witnessStage, 'RootEnvironmentCheck.tla'),
        readFileSync(checkTla, 'utf8').replace(/^====$/m, 'NoPaintBeforePassive == ~sawPaintBeforePassive\n===='),
      );
      writeFileSync(
        join(witnessStage, 'RootEnvironmentCheck.cfg'),
        'INIT Init\nNEXT Next\nCONSTANTS\n  StoreValues = {0, 1}\n  MaxRequests = 2\n  MaxPublishes = 2\n  WidePayloads = FALSE\nINVARIANT NoPaintBeforePassive\nCHECK_DEADLOCK FALSE\n',
      );
      const witnessRun = checkModule(
        join(witnessStage, 'RootEnvironmentCheck.tla'),
        join(witnessStage, 'RootEnvironmentCheck.cfg'),
        witnessStage,
        1,
        [reconcilerDir, publicContractsDir, publicEnvsDir],
      );

      const verdict = consumerVerdict({
        modelFiles: [checkTla],
        pristine,
        properties: ['CoherentAndRetiredNeverReused', 'LayoutBeforePaintAndSettledAttachments'],
        faults: {
          CoherentAndRetiredNeverReused: faultCoh,
          LayoutBeforePaintAndSettledAttachments: faultLay,
        },
        witnesses: [{ property: 'NoPaintBeforePassive', run: witnessRun }],
        minStates: 100,
      });
      expect(verdict.pass, verdict.expected).toBe(true);
      expect(verdict.verdict).toBe('checked at bounds');
      expect(verdict.states).toEqual({ generated: 539, distinct: 319 });
      expect(verdict.witnesses[0].states).toBeGreaterThan(1);

      // Negative control: PassiveBeforePaint passes under settled-only paint, fails under RootEnvironment.
      const narrowTla = join(dir, 'PassiveBeforePaintSettledOnly.tla');
      const narrowCfg = join(dir, 'PassiveBeforePaintSettledOnly.cfg');
      writeFileSync(narrowTla, rootSettledPaintOnly);
      writeFileSync(narrowCfg, 'INIT Init\nNEXT Next\nCONSTANTS\n  StoreValues = {0}\n  MaxRequests = 2\n  MaxPublishes = 2\nINVARIANT PassiveBeforePaint\nCHECK_DEADLOCK FALSE\n');
      expect(checkModule(narrowTla, narrowCfg, dir, 1, [reconcilerDir, publicContractsDir, publicEnvsDir]).status).toBe(0);

      const envTla = join(dir, 'PassiveBeforePaintEnv.tla');
      const envCfg = join(dir, 'PassiveBeforePaintEnv.cfg');
      writeFileSync(envTla, rootEnvConsumer);
      writeFileSync(envCfg, 'INIT Init\nNEXT Next\nCONSTANTS\n  StoreValues = {0}\n  MaxRequests = 2\n  MaxPublishes = 2\nINVARIANT PassiveBeforePaint\nCHECK_DEADLOCK FALSE\n');
      const envRun = checkModule(envTla, envCfg, dir, 1, [reconcilerDir, publicContractsDir, publicEnvsDir]);
      expect(envRun.status).toBe(12);
      expect(envRun.output).toContain('Invariant PassiveBeforePaint is violated.');

      // Invalid bounds rejected via ASSUME.
      for (const [sv, reqs, pubs] of [['{}', '2', '2'], ['{0}', '1', '2'], ['{0}', '2', '1']]) {
        const badCfg = join(dir, `bad-r-${sv.length}-${reqs}-${pubs}.cfg`);
        writeFileSync(badCfg, `INIT Init\nNEXT Next\nCONSTANTS\n  StoreValues = ${sv}\n  MaxRequests = ${reqs}\n  MaxPublishes = ${pubs}\n  WidePayloads = FALSE\nINVARIANT CoherentAndRetiredNeverReused\nCHECK_DEADLOCK FALSE\n`);
        expect(checkModule(checkTla, badCfg, reconcilerDir, 1, libs).status).not.toBe(0);
      }
    });
  });

  it('explain resolves the three new LLP rules (0020#b6, 0044#b7, 0060#b12)', async () => {
    expect(lookup('0020#b6')?.join('\n')).toContain('SuspenseEnvironmentCheck.tla#RevealRequiresReadyAndStableIdentity');
    expect(lookup('0044#b7')?.join('\n')).toContain('SuspenseTransitionsEnvironmentCheck.tla#ProtectedTransitionKeepsRevealed');
    expect(lookup('0044#b7')?.join('\n')).toContain('SuspenseTransitionsEnvironmentCheck.tla#FallbackKeepsPrimaryFields');
    expect(lookup('0060#b12')?.join('\n')).toContain('RootEnvironmentCheck.tla#CoherentAndRetiredNeverReused');
  });

  it('links the eight urgent-over-preview checks to the environment rule', async () => {
    const reports = join(root, 'conformance/reports');
    const ids = new Set();
    for (const file of readdirSync(reports).filter(name => name.endsWith('.json'))) {
      const { checks } = JSON.parse(readFileSync(join(reports, file), 'utf8'));
      for (const { id } of checks) {
        if (id.startsWith('suspense-transitions/urgent-over-preview/')) ids.add(id);
      }
    }
    expect(ids.size).toBe(8);
    for (const id of ids) expect(lookup(id)?.slice(2), id).toEqual(lookup('0044#b7'));
  });
});
