# react-tla

Bounded TLA+ models, public consumer contracts, and a conformance harness for
React behaviour. For a quickstart, read
[skills/react-tla/SKILL.md](skills/react-tla/SKILL.md) (exported as `react-tla/SKILL.md`).
For public contracts, environments and joint profiles, see the
[contract catalogue](llp/0331-contract-catalogue.guide.md). For a worked library
example, follow [two subscribers to a settings store](llp/0329-library-selector-store.explainer.md).

`react-tla` is an independent third-party model of React behaviour. Under
[LLP 0003 B1](llp/0003-sources-and-rulings.explainer.md#b1-grade-by-source),
`COMMENTED`, `OBSERVED`, and `DERIVED` mismatches are not automatically React bugs;
minimize and triage discrepancies by hand rather than auto-filing upstream.

## Install as a package dependency

Use Node 22+ in a project with a package manifest. Install the supplied
tarball and its required peers. If `react-tla` isn't on your `PATH`, use
`./node_modules/.bin/react-tla` for the commands below.

```sh
pnpm add react-tla@file:/path/to/react-tla.tgz react@19.3.1 react-dom@19.3.1 "typescript@^6.0.3"
react-tla find
react-tla explain useState --walk
```

Use a separate project if your application needs different React versions.
Model generation, including a selected `check --only`, uses the TypeScript
compiler. For webpack Node Flight replay or `compare-flight`, also run
`pnpm add react-server-dom-webpack@19.3.1`. A live pin comparison needs
[matching build artifacts](#find-a-proof). See
[installed dependencies](llp/0001-project-setup.guide.md#installed-dependencies)
and [testing a staged archive](#test-a-staged-archive).

> **First publication can be stale.** Two `useSyncExternalStore` readers
> can agree on an old snapshot when a synchronous store write occurs
> during DOM insertion. To require first-publication freshness, prevent
> writes through publication. A later commit repaired both readers in
> [the observed case](llp/0464-composition-resource.explainer.md#r-408). Subscription alone supplies no write fence.

## Choose a starting point

Choose an [installed walkthrough](#installed-walkthroughs) or browse
[renderer evidence](llp/0070-host-config-contracts.explainer.md#renderer-evidence),
including [Fabric capabilities](llp/0424-fabric-compat.explainer.md#fabric-capabilities).

After installing, try `react-tla explain useState` for an API or
`react-tla explain SelectorStore#FreshSelection` for a library.
[Follow the model links](llp/0481-model-links.guide.md) to reproduce an observation,
check a fork or assess a rewrite. Property lookups show direct imports and
callers. Internal profiles can be checked in place. Use the public catalogue
when writing a caller.
For interactions across models, [check a shared execution](llp/0482-integrating-models.guide.md) with `react-tla/integration`.

The [rulings digest](llp/0003-sources-and-rulings.explainer.md#rulings-digest)
links each finding to its evidence and lists the scope of the checked bounds.

Read `Category` for the kind of finding, `Status` for its resolution and
`Disposition` for the evidence and limits. A corrected model and an
external finding can require different action from the reader.
See the [status definitions](llp/0003-sources-and-rulings.explainer.md#resolution-status).
Use the conformance verdict to assess your own run.

## Pin the proofs

Record the full `react-tla` commit alongside the proof keys you rely on. The
[React pin](react.sha) in that revision identifies the pinned React source;
both revisions move independently. For source checkout work use the
`pnpm` version in [package.json](package.json) with the default isolated linker.
[Everystate 0.4.13](llp/0478-checker-choice.explainer.md) runs the checks.
Model checks through `checkModule`, including `replayStoreTrace`, use its
native binary where supplied and WebAssembly otherwise. `replaySuspenseOutcomes`
uses WebAssembly in a worker thread. The repository's Vitest runner
requires Node 22.12+, 24 or 26+ within its supported lines.

Trace replay reads the commit from a [package install](llp/0002-using-llp-in-react-tla.guide.md#install-the-checker)
or from that staged stamp. Pass `reactTlaRevision` only when the install
does not identify a commit.

An installation supports lookup, ordinary model checks and release or
adapter conformance for compatible leaves. For additional model inputs,
use `modelCatalogue()`, `findModels(key)` and `resolveModel(key)` from
`react-tla/models` before `runModel(key, options)`. Check each entry's
requirements. A recorded fixture alone establishes no fresh runtime result.

## Find a proof

Use `find` to list areas, then narrow a search with `--area` and an ID
from the list. Quote multiword queries. Choose the host and package before
following a name shared by DOM, Fabric, Fizz or Flight. Plain `explain`
takes one exact, case-sensitive key and reads the full local record.
Workspace `pnpm check explain <key>` keeps that form.

```sh
pnpm exec react-tla find
pnpm exec react-tla find useId --json
pnpm exec react-tla find --area flight
pnpm exec react-tla explain useId --walk
pnpm exec react-tla explain '0319#b5' --walk --reverse --json
```

Use `find [query] --area <id>` to restrict discovery. Add `--walk` to
`explain` for a short evidence path and `--reverse` to that walk to see
incoming links and API owners. Add `--json` to either discovery or a walk
for machine-readable results. Lookup runs no model. Check the indicated
configuration, host, build and scope before using a result.

```sh
pnpm exec react-tla explain coverage
pnpm exec react-tla explain coverage/devtools
pnpm exec react-tla explain react-devtools-core
pnpm exec react-tla explain G160
pnpm exec react-tla explain useState
pnpm exec react-tla explain 'UpdateQueueContract#Publish'
pnpm exec react-tla explain '0329#b1'
pnpm exec react-tla explain 'SelectorStore#FreshSelection'
pnpm exec react-tla explain 'tree/l5/library-contracts/SelectorStore.tla#FreshSelection'
pnpm exec react-tla explain R-001

pnpm exec react-tla explain key
pnpm exec react-tla explain pin-refresh
pnpm exec react-tla explain flight/pin-refresh
pnpm exec react-tla explain update-queue/eager-after-yield/release/production/mutation
```

Use `key`, `identity` or `reconciliation` for mounted state, and `Key` for
the Flow declaration. `pin-refresh` lists selected React pin and 19.3.1
differences. `flight/pin-refresh` opens the specific Flight replay.
To rerun that comparison from an installed project, supply a matching
workspace's `.react` directory after `pnpm build react` and `pnpm build flight`:

```sh
pnpm add react@19.3.1 react-dom@19.3.1 react-server-dom-webpack@19.3.1
pnpm exec react-tla compare-flight /absolute/path/to/.react
```

For passive cleanup order, start with `pnpm exec react-tla explain '0040#b4'`.
The release control runs eight fixtures, including live updates and deletion.
Use the [patched bundle recipe](llp/0002-using-llp-in-react-tla.guide.md#test-a-patched-npm-react-reconciler-bundle-via---adapter)
for a modified runtime.

```sh
pnpm exec react-tla conformance --source release --mode production --host mutation --leaf render-commit
```

Browse coverage by group or look up a package name or gap ID directly.
Other keys include a React API name, public module name,
contract or environment operator (`Module#Operator`), LLP rule
(`NNNN#bN`), model property (`Module#Property` or repo-relative path),
ruling ID (`R-NNN`), Flight case ID or full conformance
check ID. Pass any printed `Export` path directly to `explain`, for example
`pnpm exec react-tla explain react-tla/contracts/context.tla`.
Try `pnpm exec react-tla explain StoreAttemptEnvironment` and
`pnpm exec react-tla explain StoreAttemptEnvironment#Review`. When one
admitted relation is also a checked property, both views appear together.
Other ambiguous keys are rejected.

API results start with scope, public contracts, standard environments,
counts of rules, rulings and profiles checked at bounds, and a command to
run. Details include exports and mapped rules. Contract operator results distinguish
the operator's own source tag from the contract catalogue tag and include
the signature, linked rulings and non-guarantees. This project assigns
source tags and ruling categories independently of the React team
([LLP 0003 B1](llp/0003-sources-and-rulings.explainer.md#b1-grade-by-source)).

A full conformance check ID shows the area, ID and run command followed by
the owning rule's proof. Unknown keys exit 1 with suggestions on stderr.
A bare fixture ID such as `rebase` can suggest rules in multiple areas.
Exact proof keys take precedence.
Unexpected `FAIL` rows include the same LLP pointer. Pass the JSON row's
`proof.key` to `explain`, for example `pnpm exec react-tla explain '0010#b4'`.

### Filter the rulings

`pnpm exec react-tla explain R-092` shows one finding with its supporting
text. For JSON, use `pnpm exec react-tla explain rulings` or pass one
category such as `REACT-BUG` instead of `rulings`.
The same records are available from `react-tla` and `react-tla/explain`.

```js
import { listRulings } from 'react-tla';

const findings = listRulings({
  category: 'REACT-BUG',
  status: 'UPSTREAM-BUG',
});
for (const { id, disposition, evidence } of findings) {
  console.log(id, disposition, evidence);
}
```

`UPSTREAM-BUG` means the React behaviour was observed and a fix has not
been verified for that witness. `FIXED-ON-PIN` means the release still
shows the problem and the pinned source does not.

The previous category keys `MODEL-ERROR` and `CONTRACT-VIOLATION` still
work as lookup and filter aliases. Results use `MODEL-CORRECTION` and
`CALLER-CONTRACT-BREACH`. Scripts parsing the previous display strings
should use the structured records.

## Installed walkthroughs

Run these in the project where you installed the package. Each example
starts from a question, checks an observation and follows a reverse
link back to its assumptions.

### Can two subscribers show a fresh price?

```sh
pnpm exec react-tla explain useSyncExternalStore --walk
pnpm exec react-tla explain 'SelectorStore#FreshSelection' --walk
pnpm exec react-tla check --only l5/library-contracts/SelectorStore.alt.cfg
pnpm exec react-tla explain '0329#b1' --walk --reverse
```

The [two-reader caller](llp/0329-library-selector-store.explainer.md#boundary-contract)
checks three steps and catches a cached unequal selection. Follow the
reverse path to the hook. The library owns equality and notification.
Both subscriptions already exist. For installation, read
[listener ownership](llp/0019-external-store.explainer.md#b2) and
[refresh](llp/0019-external-store.explainer.md#b4), then run the
[three handoff schedules](llp/0019-external-store.explainer.md#subscription-handoff).
The passive-only control stays stale. [R-408](llp/0464-composition-resource.explainer.md#r-408)
shows why repair cannot certify the first quote.

### Why did a Flight sibling lose its bytes?

```sh
pnpm exec react-tla explain R-100 --walk
pnpm exec react-tla explain '0259#b1' --walk
pnpm exec react-tla check --only l4/flight-wire/FlightPairedDelivery.cfg
pnpm exec react-tla check --only l4/flight-wire/FlightPairedStream.cfg
pnpm exec react-tla explain '0259#b2' --walk --reverse
```

The [paired profiles](llp/0259-flight-paired-stream-isolation.explainer.md)
check exclusive allocations and independent reader prefixes. A shared
callback fails `Exclusive`. Trace the ownership requirement back to the
webpack Node client. To reproduce the separate [detachment](llp/0259-flight-paired-stream-isolation.explainer.md#r-100)
with the optional Flight dependency installed, run the release probe.

```sh
NODE_ENV=production pnpm exec node node_modules/react-tla/examples/flight/retained-view.mjs release
```

Expect the 34-byte body to detach the sibling at cut 30. Copying the
offered byte preserves the sibling. The pin and 19.3.1 have recorded
evidence in both modes. A missing runtime dependency leaves only the
recorded observation and model checks. Isolated delivery does not
establish correctness under arbitrary chunking.

### When does a boundary recover?

```sh
pnpm exec react-tla explain ErrorBoundary --walk
pnpm exec react-tla explain 'CommitErrors#Capture' --walk
pnpm exec react-tla check --only l2/reconciler/CommitErrors.cfg
pnpm exec react-tla explain '0477#b1' --walk --reverse
```

Follow the [eligible sites](llp/0477-commit-errors.explainer.md#recovery-eligibility)
back to their callback phase. [R-411](llp/0477-commit-errors.explainer.md#r-411)
separates the faulting commit from synchronous recovery.
[R-412](llp/0477-commit-errors.explainer.md#r-412) distinguishes setup
and cleanup. The control that aborts later cleanups must fail.
Do not infer async or event-handler capture.

For a hydration diagnostic without recovery, start at
`pnpm exec react-tla explain useId --walk` and compare
[matching IDs](llp/0319-use-id-hydration.explainer.md#b1-match-ids-used-by-server-output-and-hydration)
with [the two mismatch controls](llp/0319-use-id-hydration.explainer.md#b5).
Run both release modes there. Reverse the walk from `0319#b5` to check
the prefix and path assumptions.

### Can a rewrite coalesce visible edits?

```sh
pnpm exec react-tla explain update-queue/eager-after-yield/release/production/mutation --walk
pnpm exec react-tla conformance --source release --mode production --host mutation --leaf update-queue
pnpm exec node node_modules/react-tla/examples/check-rewrite.mjs
pnpm exec react-tla explain '0010#b4' --walk --reverse
```

The release queue reports 23 passes and one allowed failure. Inspect
the R-002 retention witness before comparing an adapter.
The [rewrite fixture](llp/0450-evidence.guide.md#compare-a-rewrite)
parses the model, resolves imports and checks the reference first.
The matching run shows 0, 1, 2. Merging the edits loses frame 1 but
preserves both drains. Only an actual property violation demonstrates a
difference. Syntax, semantic, input and resource failures are inconclusive.
Removing cursor fairness tests progress separately.

Use [the sequential adapter](llp/0002-using-llp-in-react-tla.guide.md#adapt-a-sequential-queue)
to compare a different implementation. Both commands there should exit 1.
Check the reports for 13 failures in 24 every-frame checks and one in
23 drained checks. Follow the failing publication or retention back to
its rule. An invalid handshake supplies no comparison.

### May a caller reveal content?

```sh
pnpm exec react-tla explain Suspense --walk
pnpm exec react-tla explain 'SuspenseContract#ShowContent' --walk --reverse
```

Check the [admitted relation](llp/0331-contract-catalogue.guide.md)
and run the [readiness gate](skills/react-tla/SKILL.md#check-a-readiness-gate).
It stages a caller, resolves installed imports, audits its boundary and
grades three reachable states. A legal reveal must be reachable and
forcing an early reveal must violate safety. Trace the relation back to
Suspense. Readiness is a caller input. The example supplies no transport
progress or general joint guarantee.

## Package exports

Use the [package manifest](package.json) for stable JavaScript entry points.
The facades in `src/` expose the APIs. The `public/` directory holds TLA+
contracts, environments and the contract-only JSON catalogue. Parsing, composition and
module helpers imported by an entry are implementation details. A path in
`tree/` remains readable via the wildcard export. For runnable models and
fixed inputs use `react-tla/models`. The [support file index](tree/support.tsv)
identifies data, controls, helpers and workspace drivers.


All JavaScript exports ship TypeScript `.d.ts` declarations:

- `react-tla` — unified consumer API (`loadReact`, `checkModule`, `checkModuleAsync`, `checkerCommand`, `moduleIndex`, `moduleLibraries`, `readConfig`, `stageProfile`, `stateCounts`, `modelVerdict`, `mutantVerdict`, `consumerVerdict`, `checkPublicBoundary`, `auditPublicBoundary`, `contracts`, `environments`, `operatorPremises`, `jointGroups`, `jointProfile`, `checkCaptureEvents`, `traceCodecVersion`, `tagWord`, `traceValues`, `proofLookup`, `listRulings`, `withScratch`, `tlaTraceValue`, `captureReleaseTrace`, `captureReleaseTraceAsync`, `replayStoreTrace`, `replaySuspenseOutcomes`, `checkHookOrder`, `replayLibraryTrace`, `replayWordTrace`, `replay`, `positionsFor`, `run`, `releaseAdapterLeaves`, `evaluateAllowList`, `evaluateGate`, `runReport`, `gradeFixture`, `adapterAreas`, `allAreas`, `protocolSchema`, `protocolSchemaPath`, `sequentialQueueAdapterPath`).
- Focused subpaths: `react-tla/loader`, `react-tla/models`, `react-tla/checker`, `react-tla/integration`, `react-tla/specs`, `react-tla/mutants`, `react-tla/public-contracts`, `react-tla/explain`, `react-tla/host-replay`, `react-tla/gate`, `react-tla/run`, `react-tla/report`, `react-tla/adapter-protocol`.
- Data and skill assets: `react-tla/allowed.json`, `react-tla/adapter-protocol.schema.json`, `react-tla/contract-catalogue.json`, `react-tla/SKILL.md`, `react-tla/tree/*`.
- Public contract paths include `react-tla/contracts/{external-store,suspense,transitions,suspense-transitions,update-queue,strict-mode,render-commit,reconciler,activity,memo,use-reducer,context,refs,effects,error-boundaries,child-reconcile,render-phase,hydration,children,commit-phase,context-propagation,effects-refs,external-stores,dom-host,dom-dispatch,dom-event-priority,fizz-stream,fabric-surface,flight-transport}.tla`.
- Sixteen standard consumer environments include `react-tla/environments/{update-queue,update-queue-class-selection,suspense,suspense-transitions,root,external-store,store-boundary,transition-schedule,store-attempt,resource-attempt,action-queue,commit-observation,lifetime,hook-observation,cache-observation,scheduler}.tla`.

### Load the release renderer

Import `{ loadReact }` from `react-tla/loader` or `react-tla`. Call
`loadReact('release', mode, makeHostConfig)` in a fresh Node process
with `NODE_ENV` matching `development` or `production` (unset means
development). The loader calls `makeHostConfig(react, constants)` with
its React instance and reconciler constants. Return the host configuration
for the chosen renderer. Use that same React instance in the component
and its dependencies.

The result contains `react`, `constants`, the mock `scheduler` and
`reconciler`. The optional fourth argument `{ bind(factory, config) {
return factory(config) } }` shows the default binding. The caller drives
the mock scheduler. Wrong mode, incompatible package versions and invalid
bindings prevent a usable run. Pinned instrumentation requires the
[prepared source checkout](llp/0001-project-setup.guide.md#build-react).

### Run the selector check without building React

Run the [alternate selector profile](tree/l5/library-contracts/SelectorStore.alt.cfg)
(24 distinct states, up to three write or publication steps):

```sh
pnpm exec react-tla check --only l5/library-contracts/SelectorStore.alt.cfg
```

Expect both lines (in either order), confirming the model passes and the
planted fault is caught, followed by `Selected checks passed.`:

```text
PASS SelectorStore.alt
PASS selector read may return a cached unequal value caught by FreshSelection (SelectorStore.alt)
```

Before verifying your own library, read the
[eleven consumer verification rules](llp/0002-using-llp-in-react-tla.guide.md#check-your-own-library-model).
Grade `checkModule` runs with `consumerVerdict`, a planted fault per property
and a multi-state witness. Supply `modelFiles` so `auditPublicBoundary` checks
for omitted queue transitions, caller-chosen schedules and drain-only publication.
Without those files the verdict fails unless you explicitly set
`skipBoundaryAudit: true`, which adds `boundary not audited` to the caveats.
Use `PublishAny` in `UpdateQueueEnvironment` or `ReserveAny` in
`UpdateQueueClassSelection` to cover the available choices. Justify any
`declaredPremises` and state the `projection`. Keep the claim's caveats,
cross-contract notices and non-guarantees with a `checked at bounds` verdict.
Use `captureReleaseTrace` to [record release commits and replay them](llp/0002-using-llp-in-react-tla.guide.md#capture-release-commits)
with `replayWordTrace`. Pass the frozen rows and the replay result directly.
Copies get the `trace origin not verified` caveat. For queue traces use `UpdateQueueClassSelection`
and follow the [interrupt guard](llp/0445-transition-schedule.explainer.md#b2).
See also
[selector store boundary contract](llp/0329-library-selector-store.explainer.md#boundary-contract),
[cache router](llp/0330-library-cache-router.explainer.md),
[caller mutant isolation](llp/0002-using-llp-in-react-tla.guide.md#isolate-a-callers-mutant),
and [bounded rewrite checking](llp/0002-using-llp-in-react-tla.guide.md#check-a-bounded-rewrite).

### Check a store binding

Run the following in the installed consumer. The first example grades a
two-version model with its release trace. The second exercises the recorder,
the Strict Mode cleanup gap, hook schedules and promise outcomes.

```sh
pnpm exec react-tla explain useSyncExternalStore
pnpm exec node node_modules/react-tla/examples/check-store-consumer.mjs
pnpm exec node node_modules/react-tla/kit/capture-fixtures.mjs release
pnpm exec node node_modules/react-tla/kit/hook-schedules.mjs release
pnpm exec react-tla check --only StorePublication --only StoreBoundary --only TransitionScheduleCheck --only InterruptSelection
```

To plug in a component, follow the [capture guide](llp/0443-release-capture.guide.md).
The [store environment](llp/0444-external-store-environment.explainer.md)
checks missed writes and concurrent review. The [joint boundary example](llp/0446-store-boundary.explainer.md)
compares fulfillment or rejection with the observed screen and error report.

### Check bounded consumer guarantees

Use `pnpm exec react-tla explain` with the following names.

- [CacheObservationEnvironment](llp/0455-cache-observations.explainer.md) covers dependency reuse, discard and restore, committed ref cells and custom comparators on the pin and release. React may evict caches elsewhere. Declare a pure, total comparator or check its explicit fault branch.
- [SchedulerEnvironment](llp/0456-scheduler-environment.explainer.md) separates root choice, transfer, preemption and task order from progress under stated service and weak fairness premises.
- [checkCaptureEvents and traceValues](llp/0457-trace-capture.guide.md) check optional recording requirements and codec v1 payloads. Specify the fields whose identities matter to the property when reading a legacy word. Supply `tamperedCodec` to `replayWordTrace` if JSON erases a negative control's changed value.
- [jointProfile](llp/0458-joint-profiles.guide.md) provides StoreTransitionTicket, CommitTicket, HydrationOwnership, StoreAttempts, LifetimeHistory and QueueSearch. Run `pnpm exec node node_modules/react-tla/examples/check-joint-consumer.mjs` to exercise both bounds. Supply the exact binding and premises. Outside those profiles, require verified independence or a checked interface for the actual interaction. Retain unresolved notices.

An unrelated accepted replay can change the evidence label from
`model only` to `model + real trace replay`. Read
`claim.correspondence?.warnings` before using that label. The warnings
are advisory and leave the label, caveats, profile count and verdict unchanged.

## Run conformance

Without building React from source, run release adapter areas or your own
Protocol 1 NDJSON adapter (`react-tla/adapter-protocol.schema.json`):

```sh
pnpm exec react-tla conformance --source release --mode production --host mutation --leaf strict-mode
pnpm exec react-tla conformance --source release --mode production --host mutation --leaf update-queue
pnpm exec react-tla conformance --adapter ./my-adapter.mjs --adapter-version 19.3.1 --leaf update-queue --report ./report.json
```

Pass `--projection drained` with `--adapter` to grade `update-queue` checks by
final drained value (for alternate runtimes without React's intermediate
concurrent frames). A different React version is never treated as a match
unless explicitly declared with `--adapter-version`.
Use `replay` with a word and position from `react-tla/allowed.json` to
[replay an allowed witness](llp/0002-using-llp-in-react-tla.guide.md#replay-an-allowed-witness).
See [Follow an adapter session](llp/0002-using-llp-in-react-tla.guide.md#follow-an-adapter-session),
[Adapt a sequential queue](llp/0002-using-llp-in-react-tla.guide.md#adapt-a-sequential-queue),
[Try a local adapter](llp/0002-using-llp-in-react-tla.guide.md#try-a-local-adapter),
[Test a patched npm react-reconciler](llp/0002-using-llp-in-react-tla.guide.md#test-a-patched-npm-react-reconciler-bundle-via---adapter),
and [Recheck library observations offline](llp/0002-using-llp-in-react-tla.guide.md#recheck-library-observations-offline).

On release, `--strict` needs built React when it generates `update-queue`
checks without an adapter. The `strict-mode` leaf alone works with `--strict`
without a build.
`--source main`, `noop`, instrumented DOM/Fizz checks,
`pnpm check libraries` and `pnpm check gate` require a source checkout with
`pnpm build react` (Git, Corepack, and Java; see
[Project setup](llp/0001-project-setup.guide.md#build-react)). A passing gate
can include allowed `FAIL` rows. The stderr summary and JSON
`summary.allowedFailureClasses` show the ruling or LLP rule and witness
counts by configuration for each class. See `summary.allowedWitnesses` for
the total and `checks` for the evidence
([LLP 0004 B3](llp/0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report)).

## Contribute locally

Start with [Check a local change](llp/0001-project-setup.guide.md#check-a-local-change).
[Project setup](llp/0001-project-setup.guide.md) also covers
[serial verification](llp/0001-project-setup.guide.md#serial-verification),
[disagreement records](llp/0001-project-setup.guide.md#follow-a-disagreement),
and [provenance](llp/0001-project-setup.guide.md#trace-the-material).

### Test a staged archive

From the repository root, pack committed `HEAD` into a fresh temporary
directory and install it in a separate project. The helper archives tracked
files and writes the revision stamp and transient version only inside
that archive before invoking `pnpm pack`. The repository manifest omits
`version`, so packing it directly fails.

```sh
(
  set -eu
  tarball=$(pnpm exec node scripts/package/staged-pack.mjs)
  consumer=$(mktemp -d)
  printf 'Tarball %s\nConsumer %s\n' "$tarball" "$consumer"
  cd "$consumer"
  pnpm init
  pnpm --version
  pnpm add "file:$tarball" react@19.3.1 react-dom@19.3.1 "typescript@^6.0.3"
  pnpm exec react-tla --help
  cat node_modules/react-tla/react-tla.sha node_modules/react-tla/react.sha
)
```

Run the remaining installed commands in the printed consumer directory.
Its pnpm version may differ from the workspace pin. A skills approval
notice does not prevent reading `node_modules/react-tla/skills/react-tla/SKILL.md`.
Verify the installed CLI and both stamps after any install warnings.

### Extract a clean source workspace

From a local clone, extract any verified commit without switching branches:

```sh
revision=$(git rev-parse --verify HEAD)
proofs=$(mktemp -d)
git archive --format=tar --prefix=react-tla/ --output="$proofs/source.tar" "$revision"
tar -xf "$proofs/source.tar" -C "$proofs"
cd "$proofs/react-tla"
pnpm install --frozen-lockfile
pnpm check --help
pnpm flight --list
```

With packages already cached for the workspace, add `--offline` to
`pnpm install --frozen-lockfile`.

## LLP index

Find an LLP by topic below or [trace its evidence](#proof-evidence).

- [Setup and verification](#setup-and-verification)
- [Core reconciler](#core-reconciler)
- [Renderer hosts, hydration and Fizz](#renderer-hosts-hydration-and-fizz)
- [Flight foundations and wire](#flight-foundations-and-wire)
- [Flight iterators, callbacks and rendering](#flight-iterators-callbacks-and-rendering)
- [Flight refinement and bounded models](#flight-refinement-and-bounded-models)
- [Flight production, transport and renderer evidence](#flight-production-transport-and-renderer-evidence)
- [Flight replies and server actions](#flight-replies-and-server-actions)
- [Fabric and DOM events](#fabric-and-dom-events)
- [Core APIs and class components](#core-apis-and-class-components)
- [Flight lone-surrogate behaviour](#flight-lone-surrogate-behaviour)
- [DevTools and library contracts](#devtools-and-library-contracts)

### Setup and verification

- [0000 · react-tla boundaries](llp/0000-boundaries.explainer.md)
- [0001 · Project setup](llp/0001-project-setup.guide.md)
- [0002 · Using LLP in react-tla](llp/0002-using-llp-in-react-tla.guide.md)
- [0003 · Sources and rulings](llp/0003-sources-and-rulings.explainer.md)
- [0004 · Conformance and verification](llp/0004-conformance-and-verification.explainer.md)
- [0005 · Composition contracts](llp/0005-composition-contracts.explainer.md)

### Core reconciler

- [0010 · Hook state updates](llp/0010-update-queue.explainer.md)
- [0011 · Lane selection](llp/0011-lanes.explainer.md)
- [0012 · Scheduler tasks](llp/0012-scheduler.explainer.md)
- [0013 · Root scheduling](llp/0013-root-schedule.explainer.md)
- [0014 · Render phase](llp/0014-render-phase.explainer.md)
- [0015 · Commit phase](llp/0015-commit-phase.explainer.md) · [B4 owed-passive replay](tree/l0/commit-phase/owed-passive.mjs) on the pinned development build with `pnpm exec node tree/l0/commit-phase/owed-passive.mjs`
- [0016 · Effects](llp/0016-effects.explainer.md)
- [0017 · Refs](llp/0017-refs.explainer.md)
- [0018 · Context](llp/0018-context.explainer.md)
- [0019 · External store](llp/0019-external-store.explainer.md)
- [0020 · Suspense](llp/0020-suspense.explainer.md)
- [0021 · Transitions and Actions](llp/0021-transitions.explainer.md)
- [0022 · Activity](llp/0022-activity.explainer.md)
- [0023 · Error boundaries](llp/0023-error-boundaries.explainer.md)
- [0024 · Strict Mode](llp/0024-strict-mode.explainer.md)
- [0025 · Keyed child reconciliation](llp/0025-child-reconcile.explainer.md)
- [0040 · Render and commit cycle](llp/0040-render-commit-cycle.explainer.md)
- [0041 · Concurrent updates](llp/0041-concurrent-updates.explainer.md)
- [0042 · Effects and refs at commit](llp/0042-effects-refs.explainer.md)
- [0043 · External stores and the work loop](llp/0043-external-stores.explainer.md)
- [0044 · Suspense and transitions](llp/0044-suspense-transitions.explainer.md)
- [0045 · Context propagation across work-loop publications](llp/0045-context-propagation.explainer.md)
- [0046 · Lanes, Scheduler, and work loop](llp/0046-lanes-scheduler-work-loop.explainer.md)
- [0060 · Reconciler composition](llp/0060-reconciler.explainer.md)

### Renderer hosts, hydration and Fizz

- [0070 · Host config contracts](llp/0070-host-config-contracts.explainer.md)
- [0071 · Noop host](llp/0071-noop-host.explainer.md)
- [0072 · Test renderer host](llp/0072-test-renderer-host.explainer.md)
- [0073 · DOM mutation host](llp/0073-dom-mutation-host.explainer.md)
- [0074 · DOM resources and hoistables](llp/0074-dom-resources.explainer.md)
- [0075 · DOM singleton host](llp/0075-dom-singletons.explainer.md)
- [0076 · Hydration](llp/0076-hydration.explainer.md)
- [0077 · Fizz streaming](llp/0077-fizz-streaming.explainer.md)
- [0080 · Fizz streaming paired with hydration](llp/0080-fizz-hydration.explainer.md)

### Flight foundations and wire

- [0090 · Flight](llp/0090-flight.explainer.md)
- [0091 · Flight server serialisation](llp/0091-flight-server.explainer.md)
- [0092 · Flight client consumption](llp/0092-flight-client.explainer.md)
- [0093 · Flight wire composition and Suspense](llp/0093-flight-wire.explainer.md)
- [0094 · Flight stream and iterator terminals](llp/0094-flight-ordered-terminal.explainer.md)
- [0095 · Flight debug sideband lifecycle](llp/0095-flight-debug-sideband.explainer.md)
- [0096 · Flight ordered Map and Set correspondence](llp/0096-flight-wire-collections.explainer.md)
- [0097 · Flight binary windows and value identity](llp/0097-flight-wire-binary.explainer.md)
- [0098 · Flight Blob and FormData constructors](llp/0098-flight-wire-constructors.explainer.md)
- [0099 · Ordinary Flight values at normal Node EOF](llp/0099-flight-wire-value-eof.explainer.md)
- [0100 · Flight row completion and acyclic value composition](llp/0100-flight-row-completion.explainer.md)
- [0101 · Flight ordered completion for authored mixed sequences](llp/0101-flight-ordered-completion.explainer.md)
- [0102 · Abstract ordered-sequence composition](llp/0102-ordered-sequence-composition.explainer.md)
- [0103 · Concrete bridge for authored Flight sequences](llp/0103-flight-sequence-bridge.explainer.md)
- [0104 · Flight byte and object stream product on one Node response](llp/0104-flight-byte-object-product.explainer.md)
- [0105 · Local reduction of completed schedule agreement](llp/0105-schedule-reduction.explainer.md)
- [0106 · Flight text result ownership at normal Node EOF](llp/0106-flight-text-result.explainer.md)
- [0107 · Ordinary Flight results across producer orders](llp/0107-flight-ordinary-certificate.explainer.md)
- [0108 · Certified Flight lifecycle and owed service](llp/0108-flight-lifecycle.explainer.md)
- [0109 · Additive framing resources for ordinary Flight development renders](llp/0109-flight-development-resources.explainer.md)
- [0110 · Successful Flight iterator service over certified writers](llp/0110-flight-iterator-service.explainer.md)
- [0111 · Quiescent rendering from completed Flight observations](llp/0111-flight-quiescent-render.explainer.md)
- [0112 · End-to-end ordinary Flight results](llp/0112-flight-ordinary-end-to-end.explainer.md)
- [0113 · Ordinary Flight with inline development warnings](llp/0113-flight-ordinary-development.explainer.md)
- [0114 · Ordinary Flight with inline profiling](llp/0114-flight-ordinary-profiling.explainer.md)
- [0115 · Ordinary Flight scalar-warning replay](llp/0115-flight-ordinary-warning-replay.explainer.md)
- [0116 · Ordinary Flight with warning replay and inline task timing](llp/0116-flight-ordinary-replay-profiling.explainer.md)
- [0117 · Production Flight ordinary DAGs with addressable Maps and Sets](llp/0117-flight-mixed-collections.explainer.md)
- [0118 · One ordinary forwarded Flight async diagnostic](llp/0118-flight-ordinary-async-diagnostic.explainer.md)
- [0119 · Split Flight greeting with one console entry](llp/0119-flight-split-greeting.explainer.md)
- [0120 · Writable cuts for the split Flight greeting](llp/0120-flight-split-writable.explainer.md)
- [0121 · Late debug Promise after main end](llp/0121-flight-split-late-debug.explainer.md)
- [0122 · Explicit halt of a split Flight debug Promise](llp/0122-flight-split-debug-halt.explainer.md)
- [0123 · Sampled main detachment with a split Flight debug halt](llp/0123-flight-split-halt-detachment.explainer.md)
- [0124 · Authored text witnesses for sampled Flight halt pressure](llp/0124-flight-split-halt-pressure.explainer.md)
- [0125 · Two Flight producer words for nested closed collection outlines](llp/0125-flight-collection-order-witness.explainer.md)

### Flight iterators, callbacks and rendering

- [0126 · Producer certificate for finite single-shot Flight iterators](llp/0126-flight-iterator-producer.explainer.md)
- [0127 · Blob-bearing returns of finite single-shot Flight iterators](llp/0127-flight-iterator-blob-return.explainer.md)
- [0128 · Blob-bearing yields of finite single-shot Flight iterators](llp/0128-flight-iterator-blob-yields.explainer.md)
- [0129 · Flight byte stream and single-shot iterator on one response](llp/0129-flight-byte-iterator-product.explainer.md)
- [0130 · Flight repeatable async iterable with two readers](llp/0130-flight-repeatable-iterator.explainer.md)
- [0131 · Flight production synchronous self-iterator drain](llp/0131-flight-sync-self-iterator.explainer.md)
- [0132 · Flight production synchronous distinct iterable](llp/0132-flight-sync-distinct-iterable.explainer.md)
- [0133 · Flight Dates and registry symbols in ordinary production results](llp/0133-flight-date-symbol.explainer.md)
- [0134 · One producer-word certificate across Flight result families](llp/0134-flight-producer-word-certificate.explainer.md)
- [0135 · Cuts of the main Node Flight flush](llp/0135-flight-flush-cut.explainer.md)
- [0136 · Ordinary Rejecting X over a healthy Node writable](llp/0136-flight-rejecting-x-flush.explainer.md)
- [0137 · Sampled capacity on a healthy Node writable](llp/0137-flight-sampled-capacity.explainer.md)
- [0138 · Late pipe and an owed item in Ordinary Rejecting X](llp/0138-flight-late-pipe-owed-item.explainer.md)
- [0139 · Client law for Ordinary Rejecting X](llp/0139-flight-rejecting-x-induction.explainer.md)
- [0140 · Complete receipt for Ordinary Rejecting X](llp/0140-flight-rejecting-x-receipt.explainer.md)
- [0141 · Observation service for Flight iterator cells](llp/0141-flight-observation-service.explainer.md)
- [0142 · Resource hints beside the ordinary Flight DAG](llp/0142-flight-ordinary-hints.explainer.md)
- [0143 · Resource hints beside a successful Flight iterator](llp/0143-flight-iterator-hints.explainer.md)
- [0144 · Resource hints from a successful Flight generator](llp/0144-flight-generator-hints.explainer.md)
- [0145 · Scalar return of a Flight iterator beside resource hints](llp/0145-flight-iterator-scalar-return.explainer.md)
- [0146 · Regular publication blocks of a Flight reaction](llp/0146-flight-publication-block.explainer.md)
- [0147 · Short record return of a Flight iterator beside resource hints](llp/0147-flight-iterator-record-return.explainer.md)
- [0148 · Long text return of a Flight iterator beside resource hints](llp/0148-flight-iterator-long-text-return.explainer.md)
- [0149 · Record return with long text fields of a Flight iterator beside resource hints](llp/0149-flight-iterator-record-long-fields.explainer.md)
- [0150 · Record yield with long text fields of a Flight iterator beside resource hints](llp/0150-flight-iterator-record-yield.explainer.md)
- [0151 · Many record yields with long text fields of a Flight iterator beside resource hints](llp/0151-flight-iterator-record-yields.explainer.md)
- [0152 · Record yields of a Flight iterator beside a scalar return](llp/0152-flight-iterator-record-yields-scalar-return.explainer.md)
- [0153 · Record yields of a Flight iterator beside a record return](llp/0153-flight-iterator-record-yields-record-return.explainer.md)
- [0154 · Record yields of a Flight iterator beside a long text return](llp/0154-flight-iterator-record-yields-long-text-return.explainer.md)
- [0155 · Surplus next calls on Flight iterators with record yields](llp/0155-flight-iterator-surplus-next.explainer.md)
- [0156 · Several single-shot iterator fields in one Flight root](llp/0156-flight-multiple-iterator-fields.explainer.md)
- [0157 · Successful repeatable X fields with several readers in the mixed Flight root](llp/0157-flight-repeatable-x-readers-mixed-root.explainer.md)
- [0158 · Blob leaves in successful iterator outcomes of the mixed Flight root](llp/0158-flight-blob-leaves-mixed-root.explainer.md)
- [0159 · Blob leaves at root fields and Promise results of the mixed Flight root](llp/0159-flight-blob-root-fields.explainer.md)
- [0160 · Delivered callbacks on successful Flight iterator sites](llp/0160-flight-iterator-callback-delivery.explainer.md)
- [0161 · Delivered callbacks on the root, Promise and list chunks of fresh trees](llp/0161-flight-chunk-callback-delivery.explainer.md)
- [0162 · Final trees of successful mixed Flight roots on the pinned DOM path](llp/0162-flight-final-tree-lift.explainer.md)
- [0163 · Flight object stream with one waiting head and ready successors](llp/0163-flight-stream-ready-successors.explainer.md)
- [0164 · Same-holder shared native Promises of fresh trees](llp/0164-flight-same-holder-shared-promise.explainer.md)

### Flight refinement and bounded models

- [0165 · Flight scalar data independence in successful main-only production](llp/0165-flight-scalar-data-independence.explainer.md)
- [0166 · Inline Date composition beside fresh Blob leaves](llp/0166-flight-inline-date-composition.explainer.md)
- [0167 · Ordinary Flight results under development and production](llp/0167-flight-dev-production-noninterference.explainer.md)
- [0168 · Flight registry symbol reservation refines the abstract symbol visit](llp/0168-flight-symbol-reserve-refinement.explainer.md)
- [0169 · Flight scalar callers refine the abstract walk and settle steps](llp/0169-flight-scalar-caller-composition.explainer.md)
- [0170 · Flight decoder reference release on a symbol wake](llp/0170-flight-reference-release-lemma.explainer.md)
- [0171 · Flight scalar caller steps run in the order that LLP 0169 assumes](llp/0171-flight-scalar-schedule-refinement.explainer.md)
- [0172 · Flight client row steps refine the abstract delivery steps](llp/0172-flight-scalar-decode-composition.explainer.md)
- [0173 · Flight scalar caller, schedule and decoder steps join along one run](llp/0173-flight-scalar-run-join.explainer.md)
- [0175 · Flight length-row framing is independent of the byte partition](llp/0175-flight-length-row-framing.explainer.md)
- [0176 · Surplus client refinement under a dispatched word premise](llp/0176-flight-surplus-client-refinement.explainer.md)
- [0177 · Flight own-slot definitions are installed before their first lookup](llp/0177-flight-definition-publication.explainer.md)
- [0178 · A checked abstract producer for the surplus row word](llp/0178-flight-surplus-producer-word.explainer.md)
- [0179 · A checked item layout shared by the surplus producers](llp/0179-flight-surplus-item-layout.explainer.md)
- [0180 · Flight empty binary rows have a role and a later owner row](llp/0180-flight-empty-placement.explainer.md)
- [0181 · Flight nonempty binary definitions and retained aliases](llp/0181-flight-binary-definition-alias.explainer.md)
- [0188 · Dense root with one repeated Promise](llp/0188-flight-dense-promise-alias.explainer.md)
- [0189 · Ordinary inline tokens on pinned production Flight](llp/0189-flight-inline-tokens.explainer.md)
- [0192 · Flight dense Promise capture family at a finite bound](llp/0192-flight-capture-family-bound.explainer.md)
- [0193 · Flight dense Promise capture at a direct-root pressure stop](llp/0193-flight-capture-root-pressure.explainer.md)
- [0199 · Bounded plain text at ordinary Flight task destinations](llp/0199-flight-plain-text-bound.explainer.md)
- [0210 · Addressable ordinary DAGs with two Promise roles](llp/0210-flight-addressable-dag-bound.explainer.md)
- [0211 · Successful Flight native byte-stream producer](llp/0211-flight-native-byte-producer.explainer.md)

### Flight production, transport and renderer evidence

- [0237 · Flight evaluated synchronous components and fixed host tree](llp/0237-flight-evaluated-host.explainer.md)
- [0238 · Joint ordinary and single-shot Flight production root](llp/0238-flight-joint-root-bound.explainer.md)
- [0239 · Flight complete split greeting endpoints](llp/0239-flight-complete-endpoints.explainer.md)
- [0240 · Successful synchronous iterable producer row bounds](llp/0240-flight-sync-iterable-row-bound.explainer.md)
- [0241 · Flight ordinary capture families under bounded Node pressure](llp/0241-flight-capture-pressure-bound.explainer.md)
- [0242 · Flight binary windows in bounded successful root, Promise and iterator placements](llp/0242-flight-binary-window-bound.explainer.md)
- [0243 · checked bound for addressable Map and Set with positive binary windows](llp/0243-flight-addressable-collection-bound.explainer.md)
- [0244 · Flight split endpoint service with a Promise, iterator and bit ledger](llp/0244-flight-split-joint-service.explainer.md)
- [0245 · Completed observations for ordinary Blob and FormData](llp/0245-flight-native-constructor-row.explainer.md)
- [0246 · Successful Flight Error values with fixed authored metadata](llp/0246-flight-error-data-bound.explainer.md)
- [0247 · checked bound for mixed ordinary closed-outline collections](llp/0247-flight-mixed-collection-row-bound.explainer.md)
- [0248 · Evaluated server elements and client host observations](llp/0248-flight-evaluated-host-row.explainer.md)
- [0249 · Bounded joint ordinary Flight production and observation](llp/0249-flight-joint-production-row-bound.explainer.md)
- [0250 · Successful Flight async-sequence producer row bounds](llp/0250-flight-async-sequence-row-bound.explainer.md)
- [0251 · Flight metadata, ledger data and configured dependencies in one response](llp/0251-flight-metadata-ledger-bound.explainer.md)
- [0252 · Successful object stream with a later waiting head and ready models](llp/0252-flight-object-stream-ready-model-bound.explainer.md)
- [0253 · Flight mixed iterator site-pair callback bounds](llp/0253-flight-mixed-site-pair-callback-bound.explainer.md)
- [0254 · Flight demand and renderer composition at the checked bound](llp/0254-flight-demand-render.explainer.md)
- [0257 · Checked bound for successful native byte-stream roles](llp/0257-flight-native-byte-row-bound.explainer.md)
- [0259 · Buffer isolation for successful paired Flight streams](llp/0259-flight-paired-stream-isolation.explainer.md)
- [0262 · Abstract Flight transport interruption envelope](llp/0262-flight-transport-envelope.explainer.md)
- [0263 · Successful object stream development service at the B7 boundary](llp/0263-flight-object-stream-development-bound.explainer.md)
- [0264 · Checked evidence for ordinary Flight task terminals](llp/0264-flight-ordinary-terminal-evidence.explainer.md)
- [0267 · Bounded Flight record-yield composition with the positional renderer](llp/0267-flight-record-yield-render.explainer.md)
- [0269 · Renderer composition for the three direct-text yield returns](llp/0269-flight-text-yield-return-render.explainer.md)
- [0270 · Serviced later submission of four Flight iterator call lists](llp/0270-flight-serviced-immutable-list.explainer.md)
- [0271 · Render the bounded successful Flight Blob programs after capture](llp/0271-flight-blob-render.explainer.md)
- [0272 · Owed completion for the audited Ordinary Rejecting X program](llp/0272-flight-rejecting-x-owed.explainer.md)
- [0273 · Flight partial EOF and retained Promise handles](llp/0273-flight-partial-slot.explainer.md)
- [0274 · Positive native definitions in an ordinary root and an async return outline](llp/0274-flight-binary-owners.explainer.md)
- [0275 · Passive callbacks and render service for the fixed mixed Flight alternates](llp/0275-flight-serviced-alternate-callbacks.explainer.md)
- [0276 · Flight joint production under positive backpressure](llp/0276-flight-joint-production-pressure.explainer.md)
- [0277 · Finite framing for the archived Ordinary Rejecting X words](llp/0277-flight-rejecting-x-framing.explainer.md)
- [0278 · Passive callback service on the archived rejecting X schedules](llp/0278-flight-rejecting-x-callbacks.explainer.md)
- [0279 · Row ownership, callbacks and React commit for the fixed Flight main programs](llp/0279-flight-serviced-main-callbacks.explainer.md)
- [0281 · Completed reads at two object-stream producer error cuts](llp/0281-flight-object-error-cuts.explainer.md)
- [0282 · Flight writer admission and one-slot EOF service](llp/0282-flight-outcome-slot.explainer.md)
- [0283 · Conditional decoder service for a strong reservation](llp/0283-flight-reservation-service.explainer.md)
- [0284 · Archived single-shot iterator application errors](llp/0284-flight-iterator-application-error.explainer.md)
- [0285 · File metadata in successful fresh Flight constructors](llp/0285-flight-fresh-file-metadata.explainer.md)
- [0286 · Successful object-stream close followed by local reader cancel](llp/0286-flight-object-local-cancel.explainer.md)
- [0288 · Accepting Rejecting X with two designated calls per reader](llp/0288-flight-rejecting-x-two-calls.explainer.md)
- [0289 · Passive application callbacks with the Flight single-shot renderer](llp/0289-flight-single-shot-render-callbacks.explainer.md)
- [0290 · Flight ordinary callbacks at an incomplete transport end](llp/0290-flight-ordinary-transport-observation.explainer.md)
- [0291 · Empty direct text in a successful Flight object stream](llp/0291-flight-object-stream-empty-text.explainer.md)
- [0292 · Direct empty Uint8Array items in a successful Flight object stream](llp/0292-flight-object-stream-empty-uint8.explainer.md)
- [0293 · A nested binary path retained across Promise results](llp/0293-flight-binary-retained-path.explainer.md)

### Flight replies and server actions

- [0294 · Ordinary string replies through webpack Node](llp/0294-flight-ordinary-reply.explainer.md)
- [0295 · Successful Flight server action calls and replies](llp/0295-flight-server-actions.explainer.md)
- [0296 · Ordinary multipart reply completion](llp/0296-flight-ordinary-multipart.explainer.md)
- [0297 · Form progressive enhancement](llp/0297-form-progressive-enhancement.explainer.md)
- [0298 · Ordered and settled values in webpack Node replies](llp/0298-flight-reply-values.explainer.md)
- [0300 · Standalone data-only Flight result replay](llp/0300-flight-action-result.explainer.md)

### Fabric and DOM events

- [0301 · Fabric persistence publication](llp/0301-fabric-persistence.explainer.md)
- [0302 · Fabric revision offers and mounting](llp/0302-fabric-mounting.explainer.md)
- [0303 · Fabric imperative prop ownership](llp/0303-fabric-imperative-props.explainer.md)
- [0304 · Fabric event priorities and update requests](llp/0304-fabric-update-priorities.explainer.md)
- [0305 · Fabric targeted event delivery](llp/0305-fabric-event-delivery.explainer.md)
- [0306 · DOM event listener installation](llp/0306-dom-event-listeners.explainer.md)
- [0307 · DOM event extraction](llp/0307-dom-event-plugins.explainer.md)
- [0308 · DOM event dispatch paths and synthetic event lifetime](llp/0308-dom-event-dispatch.explainer.md)
- [0309 · DOM event update priority and flush boundaries](llp/0309-dom-event-priority.explainer.md)
- [0310 · DOM event admission and hydration replay](llp/0310-dom-event-hydration.explainer.md)

### Core APIs and class components

- [0311 · Class update queue and callbacks](llp/0311-class-update-queue.explainer.md)
- [0312 · Class state and lifecycles](llp/0312-class-lifecycle.explainer.md)
- [0313 · PureComponent shallow comparison](llp/0313-pure-component.explainer.md)
- [0314 · Class queue publication in the reconciler](llp/0314-class-reconciler-parity.explainer.md)
- [0315 · Children traversal and identity mapping](llp/0315-children-traversal.explainer.md)
- [0316 · Fragment normalization and child continuity](llp/0316-fragment-normalization.explainer.md)
- [0317 · Memo reuse and component bailout](llp/0317-memoization.explainer.md)
- [0318 · Effect Event implementation publication](llp/0318-effect-event-publication.explainer.md)
- [0319 · useId across server output and hydration](llp/0319-use-id-hydration.explainer.md)
- [0320 · act scope and queue draining](llp/0320-act-queue.explainer.md)
- [0321 · Profiler commit observations](llp/0321-profiler-commit.explainer.md)
- [0322 · Compiler memo-cache runtime](llp/0322-compiler-cache.explainer.md)
- [0323 · View-transition commit and gesture admission](llp/0323-view-transition-commit.explainer.md)
- [0324 · DOM Fragment ref and listener lifetime](llp/0324-dom-fragment-listeners.explainer.md)
- [0325 · Children.map replacement paths](llp/0325-children-map-replacement.explainer.md)
- [0326 · Public element record construction](llp/0326-element-record.explainer.md)

### Flight lone-surrogate behaviour

- [0327 · Flight string preservation across the pin refresh](llp/0327-flight-lone-surrogate.explainer.md)

### DevTools and library contracts

See the [public contract inventory](llp/0329-library-selector-store.explainer.md#public-contract-inventory)
for the caller assumptions and library examples.

- [0328 · DevTools hook registration and root notifications](llp/0328-devtools-hook.explainer.md)
- [0329 · Selector subscribers to a settings store](llp/0329-library-selector-store.explainer.md)
- [0330 · Client routing through a Suspense cache](llp/0330-library-cache-router.explainer.md)
- [0331 · Contract catalogue](llp/0331-contract-catalogue.guide.md)
- [0332 · useState Object.is bailout](llp/0332-usestate-bailout.explainer.md)
- [0333 · useReducer Object.is dispatch](llp/0333-usereducer-bailout.explainer.md)
- [0334 · useDeferredValue Object.is publication](llp/0334-usedeferredvalue-objectis.explainer.md)
- [0335 · useOptimistic Object.is passthrough](llp/0335-useoptimistic-passthrough.explainer.md)
- [0336 · Context Object.is value](llp/0336-context-objectis.explainer.md)
- [0400 · Debug values and hook inspection](llp/0400-debug-values.explainer.md)
- [0401 · React DOM resource hints](llp/0401-dom-hints.explainer.md)
- [0402 · Reconciler test selectors on a supporting host](llp/0402-test-selectors.explainer.md)
- [0403 · Ledger aggregation across Flight tasks](llp/0403-ledger-aggregation.explainer.md)
- [0404 · Context consumers, refs and lazy client wrappers](llp/0404-client-wrappers.explainer.md)
- [0405 · Request caches, refresh and conditional reads](llp/0405-request-cache.explainer.md)
- [0406 · Reconciler factory, roots and host lookup](llp/0406-reconciler-entry.explainer.md)
- [0407 · Portals, synchronous flushing and DOM roots](llp/0407-dom-entry.explainer.md)
- [0408 · Form resets, pending status and Node postback](llp/0408-dom-forms.explainer.md)
- [0409 · Reconciler priority scopes and explicit flushes](llp/0409-reconciler-priority.explainer.md)
- [0410 · Element inputs, server JSX and optimistic slots](llp/0410-element-inputs.explainer.md)
- [0411 · Flight taint lifetimes and diagnostic adapters](llp/0411-flight-observations.explainer.md)
- [0412 · Native Flight sequences and ordered certificates](llp/0412-native-sequence.explainer.md)
- [0414 · Direct hydration calls and reconciler reflection](llp/0414-hydration-entry.explainer.md)
- [0415 · FB DOM lookup, event handles and priority scopes](llp/0415-fb-client.explainer.md)
- [0416 · Fragment lifetime and browser layout](llp/0416-fragment-browser.explainer.md)
- [0417 · Browser event extraction and replay scheduling](llp/0417-browser-events.explainer.md)
- [0418 · Nested browser captures and animated gesture commits](llp/0418-animated-host.explainer.md)
- [0419 · Child paths across nested inputs and mapped results](llp/0419-child-paths.explainer.md)
- [0420 · Synchronous React DOM server HTML](llp/0420-legacy-html.explainer.md)
- [0421 · React DOM streaming and continuation transports](llp/0421-fizz-platforms.explainer.md)
- [0422 · Request context and the private Fizz pull adapter](llp/0422-request-storage.explainer.md)
- [0423 · HTML-only rendering through React Markup](llp/0423-markup.explainer.md)
- [0424 · Fabric public instances and native commands](llp/0424-fabric-compat.explainer.md)
- [0425 · ART drawing and event delivery on an SVG surface](llp/0425-art-surface.explainer.md)
- [0426 · Reading and comparing renderer output](llp/0426-test-output.explainer.md)
- [0427 · Driving test events, tasks and Suspense retries](llp/0427-test-utils.explainer.md)
- [0428 · Experimental resources and React type predicates](llp/0428-resources-and-types.explainer.md)
- [0429 · Refresh registration, signatures and mounted state](llp/0429-refresh-families.explainer.md)
- [0430 · Scheduler host selection and mock controls](llp/0430-scheduler-hosts.explainer.md)
- [0431 · External store adapters, selectors and shared helpers](llp/0431-store-adapters.explainer.md)
- [0432 · Deferred visibility, scope, list reveal and tracing markers](llp/0432-private-entries.explainer.md)
- [0433 · ID allocation across dispatchers](llp/0433-id-dispatch.explainer.md)
- [0434 · Memoization across attempts and changing inputs](llp/0434-memo-attempts.explainer.md)
- [0435 · Act scope exits and suspended continuations](llp/0435-act-continuations.explainer.md)
- [0436 · ESLint diagnostics on render and Hook code](llp/0436-compiler-lint.explainer.md)
- [0437 · Compiler healthcheck project reports](llp/0437-compiler-health.explainer.md)
- [0438 · Editor code lenses and MCP compiler calls](llp/0438-compiler-tools.explainer.md)
- [0439 · Compiler fixture snapshots and expected errors](llp/0439-compiler-snap.explainer.md)
- [0440 · Compiler entry policy and generated cache calls](llp/0440-plugin-entry.explainer.md)
- [0441 · Compiler compatibility, guards and mutation diagnostics](llp/0441-compiler-helpers.explainer.md)
- [0442 · Child lifetimes and keyed Suspense replacement](llp/0442-child-lifetime.explainer.md)
- [0443 · Capture store commits and test hook schedules](llp/0443-release-capture.guide.md)
- [0444 · External store environment and snapshot projection](llp/0444-external-store-environment.explainer.md)
- [0445 · Transition frames, interruption and fair draining](llp/0445-transition-schedule.explainer.md)
- [0446 · Store publication, Suspense payloads and handled rejection](llp/0446-store-boundary.explainer.md)

- [0447 · Store attempts, selector history and hydration ownership](llp/0447-store-attempt.explainer.md)
- [0448 · Resource attempts, terminal observations and store tickets](llp/0448-resource-attempt.explainer.md)
- [0449 · Ordered queue receipts, serial Actions and search](llp/0449-action-queue.explainer.md)
- [0450 · Correspondence between a claim and its evidence](llp/0450-evidence.guide.md)
- [0451 · Observing commit tickets and replay windows](llp/0451-commit-observations.explainer.md)
- [0452 · Tagged child history and keyed recovery](llp/0452-lifetime-history.explainer.md)
- [0453 · Measuring state, reducer and hook cache behavior](llp/0453-hook-observations.explainer.md)
- [0454 · Packed consumer verification](llp/0454-packed-verification.guide.md)
- [0455 · Observing dependency caches, committed ref cells and custom comparisons](llp/0455-cache-observations.explainer.md)
- [0456 · Root selection, interruption and fair Scheduler service](llp/0456-scheduler-environment.explainer.md)
- [0457 · Capture events and preserve trace values](llp/0457-trace-capture.guide.md)
- [0458 · Joint consumer profiles and premise discharge](llp/0458-joint-profiles.guide.md)
- [0459 · Composition assessment and pair inventory](llp/0459-composition-assessment.guide.md)
- [0460 · Commit and attachment composition](llp/0460-composition-commit.explainer.md)
- [0461 · Queue composition pilot](llp/0461-composition-queue.explainer.md)
- [0462 · Root composition pilot](llp/0462-composition-root.explainer.md)
- [0463 · Store composition pilot](llp/0463-composition-store.explainer.md)
- [0464 · Resource composition pilot](llp/0464-composition-resource.explainer.md)
- [0465 · Composition of keyed lifetimes, visibility and root frames](llp/0465-composition-identity.explainer.md)
- [0466 · Fixed context readers across memo and root publication](llp/0466-composition-context.explainer.md)
- [0467 · Replay cleanup, effects and reducer batch composition](llp/0467-composition-replay.explainer.md)
- [0468 · Pair composition and publication cuts](llp/0468-composition-discharge.guide.md)
- [0469 · Retained visibility and hook follow-up composition](llp/0469-composition-edges.explainer.md)
- [0470 · Error boundary composition](llp/0470-composition-boundary.explainer.md)
- [0471 · Composition of child paths, state lifetimes and host refs](llp/0471-composition-lifetimes.explainer.md)
- [0472 · Hidden-view composition](llp/0472-composition-hidden.explainer.md)
- [0473 · Work selection, memo and identity in a retained component](llp/0473-composition-work.explainer.md)
- [0474 · Attempt, body entry and development replay composition](llp/0474-composition-attempt.explainer.md)
- [0475 · Work class, receipts and transition cohorts](llp/0475-composition-cohort.explainer.md)
- [0476 · Composition coverage and strict checks](llp/0476-composition-coverage.guide.md)
- [0477 · Commit errors and boundary recovery](llp/0477-commit-errors.explainer.md)
- [0478 · Choosing a checker for the React corpus](llp/0478-checker-choice.explainer.md)
- [0479 · What the historical checks establish](llp/0479-historical-limits.explainer.md)
- [0480 · Projecting a private step or one shared publication](llp/0480-composition-proofs.explainer.md)
- [0481 · Following the links between React models](llp/0481-model-links.guide.md)
- [0482 · Checking several models on one execution](llp/0482-integrating-models.guide.md)

## Proof evidence

Run `pnpm check explain coverage` to browse gaps by group or package.
For example, `pnpm check explain coverage/devtools` lists the DevTools
gaps. Go straight to `pnpm check explain react-devtools-core` or
`pnpm check explain G61` for the checked scope, remaining work and
replay commands. Follow a proof key for the underlying rule.
The [coverage gap inventory](tree/l5/api-coverage/coverage-gap-inventory.md)
and [package map](tree/l5/api-coverage/react-package-coverage.md) supply these entries.
See the [focused replay guide](llp/0001-project-setup.guide.md#replay-devtools-and-flight-traces)
for build prerequisites and both replay suites.

[Look up a proof](#find-a-proof) or find its `NNNN#bN` in the
[bound table](conformance/bound-table.tsv). Search for each full
configured profile in the run records for
[the baseline](conformance/baseline-bound-evidence.ndjson),
[class components](conformance/class-components-bound-evidence.ndjson),
[core React APIs](conformance/core-api-bound-evidence.ndjson),
[element records and Flight scalar independence](conformance/element-and-scalar-bound-evidence.ndjson),
[the React pin refresh](conformance/pin-refresh-bound-evidence.ndjson),
[DevTools](conformance/devtools-bound-evidence.ndjson),
[library contracts](conformance/library-contracts-bound-evidence.ndjson),
[pair composition](conformance/composition-bound-evidence.ndjson),
[projection and publication](conformance/projection-kernel-bound-evidence.ndjson) and
[public boundary](conformance/public-bound-evidence.ndjson).
For the three UpdateQueue profiles, the pin refresh counts supersede the baseline counts under [R-158](llp/0010-update-queue.explainer.md#r-158).

For a replay, use the arguments, checkout and pin in the owning LLP’s
verification section. For a gate result, find the report ([source checkout](llp/0001-project-setup.guide.md#reading-source-evidence) `conformance/reports`)
for that React revision or release and build mode. See [LLP 0004 B3](llp/0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report).
Follow each R-number to the [rulings](llp/0003-sources-and-rulings.explainer.md#category-counts).

For renderer entry points, see the [renderer API map](tree/l5/api-coverage/renderer-api-coverage.md).

### Apply a result to another project

Start with the [pinned workspace and selector check](#pin-the-proofs).
Keep the react-tla commit, lookup key and profile together when you
record a result. On upgrade, compare the rule, bounds and evidence at
both revisions before carrying the result forward.

- **Check the scope.** For `0329#b1`, follow `FreshSelection` to the
  [selector store’s boundary contract](llp/0329-library-selector-store.explainer.md#boundary-contract).
  For `0330#b1`, follow `CacheCorrespondence` to the
  [cache router’s boundary contract](llp/0330-library-cache-router.explainer.md#boundary-contract).
  [LLP 0005 B2](llp/0005-composition-contracts.explainer.md#b2-discharge-assumptions-before-checking-a-composition)
  covers the obligations for composition and rewrite equivalence.
- **Identify the run.** Match the full configuration path to the run
  record above. For a replay, check the [build prerequisites](llp/0001-project-setup.guide.md#build-react)
  and the LLP’s verification section. An archived launcher may exist
  only at the cited commit.
- **Investigate a disagreement.** Use [LLP 0003](llp/0003-sources-and-rulings.explainer.md#behaviour)
  to interpret the source tag and trace the counterexample. In the
  [allow-list](conformance/allowed.public.json), look up a fixture by its
  full check ID. For a generated update-queue failure, look up each
  counterexample’s `ruling` and find its build and host in `scope`.
  Follow the citation to the [ruling](llp/0003-sources-and-rulings.explainer.md#category-counts) or
  exact rule, such as [0130#b8](llp/0130-flight-repeatable-iterator.explainer.md#b8).
  [LLP 0004 B3](llp/0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report)
  explains why the failure remains visible in a successful gate.
