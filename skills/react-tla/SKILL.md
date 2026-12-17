---
name: react-tla
description: "Use react-tla as a consumer package: look up bounded React proofs and rulings by API name, run release or custom-adapter conformance, and model-check libraries against React's public TLA+ contracts."
---

# Using react-tla

`react-tla` is an independent third-party TLA+ model and conformance suite for React. Results are **checked at bounds**, not unbounded theorems.

## Start from pnpx

If you already ran `--help`, keep the entire command through `react-tla` and replace only `--help` with `explain coverage` or `explain useState`. In the examples below and in CLI output, substitute your full command for `pnpm exec react-tla`. For a local tarball, keep the same absolute path on every call.

```sh
pnpx --package file:/path/to/react-tla.tgz react-tla explain coverage
pnpx --package file:/path/to/react-tla.tgz react-tla explain coverage/devtools
```

For model options shown as `pnpm check --only …` in workspace help, use `check --only …` after your launcher. Workspace `pnpm check explain <key>` becomes `explain <key>`. Build-dependent suites still require the source workspace.

## Install for project imports or repeated use

Use Node 22+ and `pnpm` with its default isolated linker. Record the `react-tla` commit alongside `react.sha` from the installed package; both revisions move independently.

Trace replay reads the commit from a clean checkout, a `git archive` install, or a staged `pnpm pack` whose `react-tla.sha` is the 40-character source commit. The repository manifest has no `version`. Pass `reactTlaRevision` only when the install does not identify a commit.

In a project with a `package.json`, install the same tarball before using `pnpm exec` or importing `react-tla`.

```sh
pnpm add file:/path/to/react-tla.tgz
pnpm exec react-tla --help
```

No React source build is required for proof lookup, model checking, release adapter conformance, or custom `--adapter` runs.

## Find a proof by API name

`react-tla explain` takes one exact, case-sensitive key with no lookup flags:

```sh
pnpm exec react-tla explain coverage
pnpm exec react-tla explain useState
pnpm exec react-tla explain 'UpdateQueueContract#Publish'
pnpm exec react-tla explain '0329#b1'
pnpm exec react-tla explain 'SelectorStore#FreshSelection'
pnpm exec react-tla explain R-001
pnpm exec react-tla explain Q90
pnpm exec react-tla explain pin-refresh
pnpm exec react-tla explain update-queue/eager-after-yield/release/production/mutation
```

Browse a group with `pnpm exec react-tla explain coverage/devtools` or enter a package name such as `react-devtools-core` or a gap ID such as `G61`. Follow the linked proofs locally. Replay commands require the source workspace.

API summaries give scope, public contracts, standard environments, counts of rules, rulings and profiles checked at bounds and a runnable command. Exports and mapped rules follow. Operator annotations and catalogue tags appear separately. This project assigns tags and ruling categories independently of the React team ([LLP 0003 B1](../../llp/0003-sources-and-rulings.explainer.md#b1-grade-by-source)).

A full conformance check ID shows the run command and owning rule’s proof. Ambiguous and unknown keys exit 1. Check stderr for nearby keys or rule hints for a bare fixture ID. For an unexpected `FAIL`, pass the report row's `proof.key` to `explain`. For programmatic lookup, call `proofLookup()` from `react-tla` or `react-tla/explain`.

## Run conformance

Run release adapter areas against the pinned release React without building React from source:

```sh
pnpm exec react-tla conformance --source release --mode production --host mutation --leaf strict-mode
pnpm exec react-tla conformance --source release --mode production --host mutation --leaf update-queue
```

Use `replay` from `react-tla` with a complete word and position from `react-tla/allowed.json` ([worked witness](../../llp/0002-using-llp-in-react-tla.guide.md#replay-an-allowed-witness)). For a [non-React queue example](../../llp/0002-using-llp-in-react-tla.guide.md#adapt-a-sequential-queue), pass `sequentialQueueAdapterPath` with `--adapter-version sequential-1 --leaf update-queue`.

Run a custom or alternate runtime (such as a patched `react-reconciler` or Preact) over the language-neutral Protocol 1 NDJSON protocol (`react-tla/adapter-protocol.schema.json`, handshake `events: "ndjson"`):

```sh
pnpm exec react-tla conformance --adapter ./adapter.mjs --adapter-version 19.3.1 --leaf update-queue --report ./report.json
```

- Pass `--projection drained` with `--adapter` to grade `update-queue` checks by final drained value instead of intermediate concurrent frames.
- A different runtime version never matches unless declared with `--adapter-version` ([LLP 0003 Q84](../../llp/0003-sources-and-rulings.explainer.md#q84)).
- `lanes` is excluded from local adapters ([LLP 0003 Q78](../../llp/0003-sources-and-rulings.explainer.md#q78)).
- `--source main`, `--strict` without `--adapter`, `noop`, and DOM/Fizz harness leaves require a source checkout with `pnpm build react` (see [LLP 0001](../../llp/0001-project-setup.guide.md#build-react)).

## Verify a library against a public contract

Import contracts from `react-tla/contracts/*.tla` (`external-store`, `suspense`, `transitions`, `suspense-transitions`, `update-queue`, `strict-mode`, `render-commit`, `reconciler`) and standard environments from `react-tla/environments/*.tla` (`update-queue`, `update-queue-class-selection`, `suspense`, `suspense-transitions`, `root`). Read `react-tla/contract-catalogue.json` or [LLP 0331](../../llp/0331-contract-catalogue.guide.md) for operator signatures and non-guarantees.

Run the built-in selector store profile without building React:

```sh
pnpm exec react-tla check --only l5/library-contracts/SelectorStore.alt.cfg
```

Check your own model with `checkModule`, `consumerVerdict`, and `auditPublicBoundary` from `react-tla` (full TypeScript declarations ship with all exports):

```sh
pnpm exec node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditPublicBoundary, checkModule, consumerVerdict, stageProfile, withScratch,
} from 'react-tla';

const contract = readFileSync(fileURLToPath(import.meta.resolve('react-tla/contracts/suspense.tla')));
const makeModel = (guard) => `---- MODULE Gate ----
EXTENDS Naturals
VARIABLES ready, screen
Boundary == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- screen
Init == ready = FALSE /\\ screen = [view |-> "fallback", identity |-> 1]
Settle == ~ready /\\ ready' = TRUE /\\ UNCHANGED screen
Reveal == ${guard} /\\ screen' = [view |-> "content", identity |-> 1] /\\ UNCHANGED ready
Next == Settle \\/ Reveal
Spec == Init /\\ [][Next]_<<ready, screen>>
Safe == screen.view = "content" => ready
NeverRevealed == screen.view # "content"
====
`;
const guard = 'Boundary!ShowContent(screen, [view |-> "content", identity |-> 1], ready, 1)';
const safetyCfg = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT Safe\n';
const witnessCfg = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT NeverRevealed\n';

withScratch('rtla-skill-', (dir) => {
  const run = (sub, source, cfg) => {
    const home = join(dir, sub);
    stageProfile(home, 'Gate', source, cfg, { 'SuspenseContract.tla': contract });
    return { home, res: checkModule('Gate.tla', 'Gate.cfg', home) };
  };
  const pristine = run('pristine', makeModel(guard), safetyCfg);
  const fault = run('fault', makeModel('TRUE'), safetyCfg);
  const witness = run('witness', makeModel(guard), witnessCfg);
  const modelFiles = [join(pristine.home, 'Gate.tla')];
  const declaredPremises = [];
  assert.deepEqual(auditPublicBoundary(modelFiles, { declaredPremises }).requiredPremises, []);
  const grade = consumerVerdict({
    pristine: pristine.res,
    pristineConfig: safetyCfg,
    properties: [{ name: 'Safe', statement: 'Content appears only after the gate is ready.' }],
    faults: { Safe: fault.res },
    witnesses: [{ name: 'NeverRevealed', run: witness.res }],
    modelFiles, declaredPremises, projection: 'every frame',
  });
  assert.equal(grade.pass, true, grade.expected);
  console.log(JSON.stringify(grade.claim, null, 2));
});
JS
```

Follow the eleven consumer rules in [LLP 0002](../../llp/0002-using-llp-in-react-tla.guide.md#check-your-own-library-model):
- Always grade via `checkModule` and `consumerVerdict` with `pristineConfig`, one planted fault per property, and a multi-state reachability witness.
- Supply pristine `modelFiles`. Omitting them fails unless you set `skipBoundaryAudit: true` and retain the `boundary not audited` caveat. Justify omitted `Calculate` and `AcknowledgeNoops` steps. Drain-only publication requires `drainedProjectionOnly` and `projection: 'drained'`. Review `claim.notices` and `claim.nonGuarantees`.
- Use `PublishAny` in `UpdateQueueEnvironment` and `ReserveAny` in `UpdateQueueClassSelection`. For caller-chosen schedules, justify `callerChosenClassSets` or `callerChosenReservation` as described in [Rule 3](../../llp/0002-using-llp-in-react-tla.guide.md#check-your-own-library-model).
- This example passes with `model only` and `single profile` in `claim.caveats`. Add pristine runs at other bounds as `alternates` and an accepted real React `replayWordTrace` or `replayLibraryTrace` result as `replay`.
- [Capture release commits](../../llp/0002-using-llp-in-react-tla.guide.md#capture-release-commits) using `captureReleaseTrace` from `react-tla`. Pass its frozen `rows` and `reactVersion` to `replayWordTrace`. Keep the original result for `consumerVerdict` and report `claim.traceOrigin`. Copies carry `trace origin not verified`. Replay queue traces through `UpdateQueueClassSelection` and review `permissiveReplayEnvironment` and the [interrupt limitation](../../llp/0010-update-queue.explainer.md#b9).
- Set `REACT_TLA_ENGINE=legacy` to run `tla-ts 0.0.10` when no native `everystate` binary exists for the platform.

## Read rulings and provenance

Look up any ruling ID or decision ID printed by `explain` or `conformance`:

```sh
pnpm exec react-tla explain R-002
pnpm exec react-tla explain R-158
```

- Provenance tags (`DOCUMENTED`, `TESTED`, `COMMENTED`, `OBSERVED`, `DERIVED`) and ruling categories are defined in [LLP 0003](../../llp/0003-sources-and-rulings.explainer.md#b1-grade-by-source).
- A passing conformance run (`clean: true`) can still include allowed `FAIL` rows; read `allowedFails` and `rulings` in the stderr summary and JSON output.
- Mismatches on `COMMENTED`, `OBSERVED`, or `DERIVED` rules are not automatic React bugs; minimize and triage discrepancies by hand rather than filing upstream ([LLP 0003 Q23](../../llp/0003-sources-and-rulings.explainer.md#q23)).
