---
name: react-tla
description: "Look up bounded React proofs and rulings, explain edge cases, run release or custom-adapter conformance, compare rewrites, check library and new TLA+ models against public contracts, and integrate models on one execution."
---

# Using react-tla

Describe a passing model check as **checked at bounds**. Name the property, configuration, inputs, observation point, premises and exclusions. Distinguish recorded evidence, a fresh check and a replay on a specific runtime.

## Install from npm

Use Node 22+ in a project with a package manifest. Omit peers already installed at compatible versions. Use a separate project if your app needs different versions.

```sh
pnpm add -D @0no-co/react-tla react@19.3.1 react-dom@19.3.1 "typescript@^6.0.3"
```

Declare React directly if your code imports it. The recorder can resolve a peer that your project cannot. Model generation, including `check --only`, requires TypeScript.

For webpack Node Flight replay or `compare-flight`, also run `pnpm add -D react-server-dom-webpack@19.3.1`.

Keep scripts in the consumer project and run commands there. If `react-tla` isn't on your `PATH`, use `./node_modules/.bin/react-tla`. A skills approval notice does not block reading the skill at the path printed by `--help`.

```sh
react-tla --help
node -p "require('@0no-co/react-tla/package.json').version"
node --input-type=module -e "import { reactTlaRevision } from '@0no-co/react-tla'; console.log(reactTlaRevision())"
node -p "require('node:fs').readFileSync('node_modules/@0no-co/react-tla/react.sha', 'utf8').trim()"
```

Record the package version, package commit and React source pin. If the commit is `null`, [find the matching release](../../README.md#pin-the-proofs) and pass its full commit as `reactTlaRevision` to replay. Set `REACT_TLA_REVISION` to that commit for the store example, capture fixtures and replay snippets. Keep the unknown revision and unmatched mapping warnings.

Resolve shipped `llp/`, `tree/` and evidence paths under `node_modules/@0no-co/react-tla/`. The [LLP index](../../README.md#llp-index) links the specifications and guides. Follow checkout-only citations in the source at the cited revision.

- The installation supports lookup, selected model checks, release and adapter runs. [compare-flight](../../README.md#find-a-proof) also needs matching React and Flight builds in a stamped `.react` directory.
- Building the pin, regenerating fixtures and running workspace suites require source. Use a source checkout with built React for `--source main`, `noop` and instrumented DOM/Fizz leaves.

## Find a proof or ruling by API name

```sh
react-tla find
react-tla find useId --json
react-tla find --area flight
react-tla explain useId
react-tla explain useId --walk
react-tla explain '0319#b5' --walk --reverse --json
```

`find [query] [--area <id>]` lists areas or searches by topic. Run `react-tla explain <id> --walk` on a result for evidence, bounds and runnable commands. Add `--reverse` for owners and callers. Lookup runs no checks.

Plain `explain` takes one exact, case-sensitive key. Check stderr for alternatives on exit 1. Use the API summary to select the relevant rule and profile before running its command. For example, `flushSync` points to `0407#b2` for layout reentry.

| Key for `react-tla explain` | What to inspect |
| --- | --- |
| `coverage`, `coverage/devtools`, `react-devtools-core`, `G61` | Coverage, package and gap records |
| `0329#b1`, `SelectorStore#FreshSelection` | LLP rule, property, configuration, [imports and callers](../../llp/0481-model-links.guide.md) |
| `StoreAttemptEnvironment`, `StoreAttemptEnvironment#Review` | Public module, signature and example callers. A printed `Export` path also works |
| `update-queue/eager-after-yield/release/production/mutation` | Full check ID, reproduction command and owning rule |
| `pin-refresh`, `flight/pin-refresh` | Recorded pin and release differences |
| `R-092`, `rulings` | One ruling as text or all records as JSON |

Read each ruling's `Category`, `Status`, `Scope` and `Disposition` together. Follow its evidence anchor. `UPSTREAM-BUG` means a fix is unverified, while `FIXED-ON-PIN` can still fail on release. This independent project assigns [source tags and categories](../../llp/0486-ruling-catalogue.explainer.md#b1-grade-by-source). Triage discrepancies on `COMMENTED`, `OBSERVED` and `DERIVED` rules before attributing a React bug.

For scripts import `proofLookup` and `listRulings` from `@0no-co/react-tla/explain`. Call `const lookup = await proofLookup()` once, then `lookup('useId')`. Filter records with `listRulings({status: 'UPSTREAM-BUG'})`.

## Explain an edge case

Follow the LLP's behaviour, source, model and verification sections. Match the host, mode and observation to the question. State which branches remain untested, especially when combining separate results.

- `explain ErrorBoundary --walk` separates render errors from [synchronous commit throws](../../llp/0477-commit-errors.explainer.md#recovery-eligibility). Follow `CommitErrors#Capture` and `R-411` for a commit finishing before recovery, `R-412` for layout/passive setup versus cleanup. Event handlers and async rejections are excluded.
- `explain key` covers [mounted identity](../../llp/0442-child-lifetime.explainer.md#choosing-the-observation). Check parent lifetime, key or unkeyed slot, type and old wakes after keyed Suspense replacement. `Key` is a Flow type.
- For [useId mismatches](../../llp/0319-use-id-hydration.explainer.md#b5), compare committed hook IDs with retained DOM attributes under the tested prefixes and paths. Check Strict Mode replay separately.
- For a [store handoff](../../llp/0019-external-store.explainer.md#subscription-handoff), compare first publication with later repair. Two readers can agree on a stale value.
- For [Flight detachment](../../README.md#why-did-a-flight-sibling-lose-its-bytes), check the reader's retained view separately from the bytes offered to the decoder.

Use selectors from `react-tla check --list` or the walk. For fixed inputs and other profiles use `findModels(key)`, `resolveModel(key)` and `await runModel(key, options)` from `@0no-co/react-tla/models`. Check `origin`, `expected` and `verdict` even when `matched` is true. A fixture can expect a violation.

```sh
react-tla check --list
react-tla check --only l2/reconciler/CommitErrors.cfg
react-tla check --only l5/library-contracts/SelectorStore.alt.cfg
```

## Run release or adapter conformance

Select `--source release` explicitly. Without an adapter the default includes the source pin. Repeat `--leaf` to select multiple areas. On release, `--strict` needs built React when it generates `update-queue` checks without an adapter. The `strict-mode` leaf alone works without a build.

```sh
react-tla conformance --source release --mode production --host mutation --leaf strict-mode --strict
react-tla conformance --source release --mode production --host mutation --leaf update-queue --report release.json
react-tla conformance --adapter node_modules/@0no-co/react-tla/kit/sequential-queue.mjs --adapter-version sequential-1 --mode production --host mutation --leaf update-queue --strict --report adapter.json
```

Replace the [sequential queue](../../llp/0484-adapters-and-replay.guide.md#adapt-a-sequential-queue) path and handshake version with your adapter's. Follow the [Protocol 1 session](../../llp/0484-adapters-and-replay.guide.md#follow-an-adapter-session) or [patched reconciler recipe](../../llp/0484-adapters-and-replay.guide.md#test-a-patched-npm-react-reconciler-bundle-via---adapter). For NDJSON use `events: "ndjson"` and `@0no-co/react-tla/adapter-protocol.schema.json`. Get supported areas from `adapterAreas` in `@0no-co/react-tla`. Private `lanes` is excluded.

The default compares every publication. For `--adapter` with `update-queue`, add `--projection drained` to compare the final value while still requiring model acceptance. Expect exit 1 for the sequential queue with 13 failures in 24 checks or one in 23 drained checks. A failed handshake gives no behavioural comparison.

With `--report`, stdout is a summary. Read the saved JSON's `reports.flatMap(r => r.checks)` for row IDs, observations and findings. Pass an unexpected failure's `proof.key` to `explain`.

A clean run can include allowed failures. Compare `summary.allowedFails` (rows) with `summary.allowedWitnesses` (occurrences) and inspect `summary.allowedFailureClasses`. [Replay a witness](../../llp/0484-adapters-and-replay.guide.md#replay-an-allowed-witness) with `replay`, the complete word and its position from `@0no-co/react-tla/allowed.json`.

## Check a rewrite for equivalence

```sh
node node_modules/@0no-co/react-tla/examples/check-rewrite.mjs
```

Choose the observation before comparing. The [fixture](../../llp/0450-evidence.guide.md#compare-a-rewrite) checks separate roots with identical inputs. Coalescing two edits loses frame 1 from `0, 1, 2` but preserves drains `0, 2`. Keep the raw frames even for a drained claim. For async actions, [capture pending, rollback and completion frames](#check-a-binding-on-react).

Check the reference first. For [bounded equivalence](../../llp/0483-library-verification.guide.md#check-a-bounded-rewrite), relate initial states and match ordered inputs and observations in both directions, including extra or missing steps. Check completion separately under stated fairness. Require the named counterexample for a difference. Parse, import, input and resource failures are inconclusive.

## Verify a library against a public contract

```sh
react-tla explain 'SelectorStore#FreshSelection'
react-tla explain 'StoreAttemptEnvironment#Review'
node node_modules/@0no-co/react-tla/examples/check-store-consumer.mjs
```

Use an example caller's substitutions and check its actual configuration. Your library must handle every behaviour the contract permits. A readable `@0no-co/react-tla/tree/*` model can be internal. Use named `INSTANCE` bindings and only the [admitted relations](#public-imports-and-relations).

### Bind observations

Here `screen` is caller state for an unused explorer observation. Supply the pure initializer `Start` and reducer `Step`.

```tla
Pane == INSTANCE ActivityContract WITH MaxDepth <- 0, MaxChanges <- 0, Changes <- {}, observation <- screen
Row == INSTANCE MemoContract
Hook == INSTANCE UseReducerContract WITH Initialize <- Start, Reduce <- Step
Transition == INSTANCE TransitionsContract WITH Values <- {}, Requests <- {}, MaxCallbackCount <- 0,
  MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- screen
```

- Check `Pane!Lifetime` against previously retired tokens before recording the outgoing one. Use `Pane!Retain` for ordered increments within a lifetime. Initialize replacement state separately.
- For default memo comparison give fresh objects, callbacks and refs fresh identity tokens in `Row!Props`. For [custom comparators](../../llp/0455-cache-observations.explainer.md) use `CacheObservationEnvironment!Compare` with `comparatorPureTotal` over the whole finite domain. Check throws separately with `CacheObservationEnvironment!ComparatorFault` and `comparatorFault`. Cache reuse excludes arbitrary eviction.
- Compare `Hook!Mount` and `Hook!Dispatch` at each batch, preserving action order, one token for NaN and two for signed zeros. `UseReducerBailout` is an internal explorer.
- `Transition!Deferred(kind, previous, input, initial, shown)` checks `"initial"`, `"urgent"` or `"background"` publications. Model debounce timing and stale-response rejection yourself.
- For Strict Mode mount replay use `StrictModeContract`'s `Event` and `Allows`. There is no public `Init`. Model writes in `Window` between cleanup and setup or justify `noReplayWindowWrites`.
- Match [renderer premises](../../llp/0070-host-config-contracts.explainer.md#renderer-evidence) to the host and phase. `FlightTransportContract` covers one successful logical response with one or two independent string branches. Justify `flightIndependentStrings`, `flightRowDelivery` and `flightDemandProgress`. General payload decoding and the internal Flight client, server and wire models are outside this contract.

### Compose public contracts

Run `node node_modules/@0no-co/react-tla/examples/check-joint-consumer.mjs` for both bounds of the [joint profiles](../../llp/0458-joint-profiles.guide.md). Choose from `jointGroups` in `@0no-co/react-tla`. Stage the module and configuration returned by `jointProfile('StoreAttempts')` together. Justify its premises and check `audit.joint`.

For `multiContractComposition`, check independence or the shared interface for each [pair in the notice](../../llp/0459-composition-assessment.guide.md#pair-key). Record the coupling in `declaredPremises`, for example `{multiContractComposition: "Both readers sample one commit before either can write."}`. Keep the notice even when `declared: true` and justify each required premise separately.

## Check a new behaviour at finite bounds

Map each source branch to inputs, model steps and an [independent observable postcondition](../../llp/0450-evidence.guide.md#state-mapping-worksheet). Bound the domains and history. Put safety in an `INVARIANT` and progress in a `PROPERTY` with explicit settlement and [fair service](../../llp/0456-scheduler-environment.explainer.md) premises. Permit interference the caller cannot rule out.

Use `EXTENDS Naturals, Sequences` for arithmetic and sequences. Initialize inherited variables too. Assign or preserve every variable on every step. Guard indexes with `IF Len(rows) > 0 THEN rows[1].value ELSE 0`. Keep comparable values the same type. For store snapshots use string tokens like `"version:0"`, reserving `"throws"` for a failed getter and `"none"` for an absent subscription.

Leave `TLA_CHECKER` unset. `checkModule`, including calls from `replayStoreTrace`, runs [everystate 0.4.13](../../llp/0487-conformance-results.explainer.md#checker-execution) natively where available, otherwise via WebAssembly. `replaySuspenseOutcomes` uses WebAssembly in a worker thread. The package uses `tla-ts` for generation, parsing and graph extraction. If you copy the rewrite example's `parseModule` import, declare `tla-ts@0.0.22` as a direct development dependency.

### Check a readiness gate

This caller supplies readiness. It must reach a legal reveal and reject an early one. Deadlock checking is off because the revealed state is terminal.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { join } from 'node:path';
import {
  auditPublicBoundary, checkModule, consumerVerdict, moduleIndex, moduleLibraries, stageProfile, tree, withScratch,
} from '@0no-co/react-tla';

const index = moduleIndex(tree);
const declaredPremises = {};
const makeModel = (guard) => String.raw`---- MODULE Gate ----
VARIABLES ready, screen
Boundary == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- screen
Fallback == [view |-> "fallback", identity |-> 1]
Init == ready = FALSE /\ screen = Fallback
Settle == ~ready /\ ready' = TRUE /\ UNCHANGED screen
Reveal == screen = Fallback /\ ${guard}
          /\ screen' = [view |-> "content", identity |-> 1] /\ UNCHANGED ready
Next == Settle \/ Reveal
Spec == Init /\ [][Next]_<<ready, screen>>
Safe == screen.view = "content" => Boundary!ShowContent(Fallback, screen, ready, 1)
NeverRevealed == screen.view # "content"
====
`;
const model = makeModel('ready');
const safetyCfg = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT Safe\n';
const witnessCfg = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT NeverRevealed\n';

withScratch('rtla-skill-', (dir) => {
  const run = (sub, source, cfg) => {
    const home = join(dir, sub);
    const file = stageProfile(home, 'Gate', source, cfg);
    assert.deepEqual(auditPublicBoundary([file], { declaredPremises }).requiredPremises, []);
    const libraries = moduleLibraries(tree, index, file);
    return { file, res: checkModule('Gate.tla', 'Gate.cfg', home, 1, libraries) };
  };
  const pristine = run('pristine', model, safetyCfg);
  const fault = run('fault', makeModel('TRUE'), safetyCfg);
  const witness = run('witness', model, witnessCfg);
  const grade = consumerVerdict({
    pristine: pristine.res,
    pristineConfig: safetyCfg,
    properties: [{ name: 'Safe', statement: 'Content appears only after the gate is ready.' }],
    faults: { Safe: fault.res },
    witnesses: [{ name: 'NeverRevealed', run: witness.res }],
    modelFiles: [pristine.file], declaredPremises, projection: 'every frame',
  });
  assert.equal(grade.pass, true, grade.expected);
  console.log(JSON.stringify(grade.claim, null, 2));
});
JS
```

### Grade the claim

Follow the [consumer rules](../../llp/0483-library-verification.guide.md#check-your-own-library-model) when adapting the gate.

1. Use separate directories for each bound, fault and witness. `stageProfile` creates directories recursively, reuses identical files and rejects conflicts with `EEXIST`. Save evidence before `withScratch` cleans up. Resolve imports through `moduleLibraries` using the exported `tree`.
2. Audit the pristine caller and its local helpers as `modelFiles`, excluding package copies. Justify every `requiredPremises` ID in `declaredPremises`, for example `{isolatedDOMRequest: 'One ordinary click with no ambient priority.'}`. Omitting files requires `skipBoundaryAudit: true` and the `boundary not audited` caveat. Review `claim.notices` and `claim.nonGuarantees`.
3. Pass the original checker results and `pristineConfig` to `consumerVerdict`. Require a clean run and one [isolated fault](../../llp/0483-library-verification.guide.md#isolate-a-callers-mutant) per property, violating that property alone with a trace (exit 12 for an invariant, 13 for an action or temporal property). Separately negate a reachable observation and require an invariant counterexample with at least two states.
4. Keep the gate's `model only` and `single profile` caveats unless you supply further evidence. Use `alternates` for clean runs at other bounds. Count distinct bounds separately from profiles.

For `projection: 'every frame'`, preserve class distinctions and publication choices. Offer `PublishAny` in `UpdateQueueEnvironment` or `ReserveAny` in `UpdateQueueClassSelection`. Justify restrictions with `callerChosenClassSets` or `callerChosenReservation`. Using only `Drain` for publication requires `drainedProjectionOnly` and `projection: 'drained'`. Include `Calculate` and `AcknowledgeNoops` or justify `noRenderAdjustments` and `noFinishedIdentityNoops` respectively. The audit checks names. Verify the choices are reachable.

## Check a binding on React

Import the [capture helpers](../../kit/release-capture.d.ts) from `@0no-co/react-tla`. Use the React instance supplied to `component(R)` throughout the component and its imports. For a custom host use `loadReact` from `@0no-co/react-tla/loader` with matching `NODE_ENV` and the [returned scheduler](../../README.md#load-the-release-renderer).

```sh
node node_modules/@0no-co/react-tla/kit/hook-schedules.mjs release
node node_modules/@0no-co/react-tla/kit/capture-fixtures.mjs release
NODE_ENV=production node node_modules/@0no-co/react-tla/tree/l0/external-store/server-snapshot.mjs release production
```

- Use `captureReleaseTrace` for synchronous steps. For async actions, transitions and optimistic updates (`useActionState`, `useTransition`, `startTransition`, `useOptimistic`), use `await captureReleaseTraceAsync(options)`. Compare [optimistic frames](../../llp/0449-action-queue.explainer.md#b1) through rollback or completion.
- In `async steps(s)`, label inputs with `s.input`. [`await s.checkpoint('pending', 2)`](../../llp/0457-trace-capture.guide.md#b1) flushes two turns and can leave `rows` unchanged. Set `captureEvents: ['checkpoint']` to retain the label and visible text in `events`, or use `observe` for live diagnostics.
- Use [checkHookOrder](../../llp/0443-release-capture.guide.md#b3) to vary one argument at a time in both directions. Compare stable renders and remounts. Inspect diagnostics, hooks, commits and listener ownership through teardown. For server snapshot diagnostics use `development` in both positions.
- For [store replay](../../llp/0443-release-capture.guide.md), label inputs with `steps.input` and drain after each, even without publication. Call `replayStoreTrace({ ...capture, project })` with the full `captureReleaseTrace` result and an independent snapshot-to-text function `project`. Keep the original rows, required `reactVersion`, codec and any events together. Use `onReplayGap` for cleanup-to-setup writes.
- For [Suspense promises](../../llp/0446-store-boundary.explainer.md#b1) use `captureReleaseTraceAsync` and `replaySuspenseOutcomes`. With `allowPending: true`, a final `pending` row earns no drain credit. Run the [example](../../llp/0443-release-capture.guide.md#b2) with `node replay.mjs`. The replay worker inherits `--input-type=module` and fails with that flag. Witness a serviced retry for each [payload and rejection case](../../llp/0448-resource-attempt.explainer.md), including falsy values.
- For [queue replay](../../llp/0445-transition-schedule.explainer.md#b2) pass frozen rows and `reactVersion` to `replayWordTrace`. Use `UpdateQueueClassSelection` with `ReserveAny`, `Abort`, `Publish` and the interrupt guard. The exploration-only `UpdateQueueEnvironment` triggers `permissiveReplayEnvironment`.
- For [identity-sensitive traces](../../llp/0457-trace-capture.guide.md) keep the codec sidecar. Specify `captureEvents` and `requiredEvents`, preflight with `checkCaptureEvents` and decode with `traceValues` or `valueFields`. Supply `tamperedCodec` with `tamperedRows` if JSON erases the change.

Pass the original accepted result as `replay` with a per-property `replayMapping`. Check `claim.traceOrigin` and [correspondence warnings](../../llp/0450-evidence.guide.md#resolve-correspondence-advisories). Copies can lose verified origin. Even an unrelated replay can change the evidence label. Match the observer, projection, inputs and artifact revision yourself.

## Check several models on one execution

[Model integration](../../llp/0482-integrating-models.guide.md) checks the configured properties and your assertions under the interleavings you supply. Public boundary audits and runtime replay remain separate.

```sh
node --input-type=module <<'JS'
import { checkIntegration, integrationExamples } from '@0no-co/react-tla/integration'
const request = integrationExamples().streamTasks
const report = await checkIntegration(request)
const { pass, deadlock, missing, evidence, obligations } = report
console.log(JSON.stringify({ pass, execution: evidence.execution, deadlock, missing,
  statuses: obligations.map(o => o.status) }))
if (!pass) process.exitCode = 1
JS
```

Read `evidence.execution` for the search that produced the report. Fallback is automatic.

- `seam` first tries to collapse participant states with the same visible values and future choices using `tla-ts` `stateGraph` and everystate validation.
- `combined` checks compatible extra obligations together when the first search cannot establish a pass.
- `direct` checks the product and each obligation separately when combining is unavailable or inconclusive. Only this path supplies counterexample traces.

`integrationProfiles(keys)` takes exact model names, paths or unambiguous aliases. `react-tla models` lists names including helpers. Filter by name, add `--json` for paths and aliases, or start from a React API.

```sh
react-tla models refs
react-tla explain useRef --walk
```

For [`useRef` retention or keyed remount](../../llp/0455-cache-observations.explainer.md#b1), include `C: 'CacheObservations.alt.cfg'` in `models` and `C: 'C!Update'` in a step's `advance`. When `C_scenario = "update"`, compare caller state with `C_sample.after.current` (`"written"` if retained, `"empty"` on remount). This samples one update without intervening writes. Keep cancellation writes in caller state. `RefsContract` covers attachment and cleanup.

Adapt `streamTasks`, `preemption` or `gestureFlight` from `integrationExamples()`.

1. Find callers with `integrationProfiles(['CacheObservationEnvironment'])` from `@0no-co/react-tla/integration`. Results match any key. Check `touches` and `unsupported`. Bind at least two instances in `models` by module (primary configuration) or exact `profile` path. Give a shared resource one instance. Inspect `buildIntegration(request)` for profiles, generated source, premises and required witnesses.
2. Enumerate all allowed `steps`, including private interference. In `advance`, `true` admits any configured next step and an expression filters successors. Omitted participants stutter. Use `when` and `where` for premises, `bindings`, `invariants` and `properties` for claims. A filter can hide disagreement.
3. Use `enabledWhen` for availability and `handoffs` for service and response. On deadlock, check for missing completion or cancellation steps. `terminal` permits stuttering at intended endpoints. A deadlock-free product can still leave a request pending. Separate `covers` may succeed on different paths. Use one conjunction for simultaneous facts or `sameHistory` for ordered events on one path.
4. Require `pass`. Inspect `coverage.searchComplete`, `missing`, `deadlock` and each obligation's status. A nonempty [`claims[].assumedBy`](../../llp/0482-integrating-models.guide.md#what-is-assumed-and-what-is-checked) flags premises that overlap a claim and blocks a pass even if the checker succeeds.

For a negative control set `request.invariants.NeverServed = 'served = 0'` on `streamTasks` before checking. Expect `result.name` to be `NeverServed` with a trace in `result.trace`.

## Public imports and relations

| Import | Module | Admitted relations |
| --- | --- | --- |
| `@0no-co/react-tla/contracts/dom-host.tla` | `DOMHostContract` | `Start`, `Control`, `Edge`, `Create`, `Write`, `Surface`, `Allows`, `Offer` |
| `@0no-co/react-tla/contracts/dom-dispatch.tla` | `DOMDispatchContract` | `Route`, `Handlers`, `AllowedAfterStop` |
| `@0no-co/react-tla/contracts/dom-event-priority.tla` | `DOMEventPriorityContract` | `Classify`, `UpdateClass` |
| `@0no-co/react-tla/contracts/fizz-stream.tla` | `FizzStreamContract` | `Initial`, `Event`, `Signal`, `Allows`, `Offer`, `Terminal`, `Successful` |
| `@0no-co/react-tla/contracts/fabric-surface.tla` | `FabricSurfaceContract` | `Snapshot`, `Replace` |
| `@0no-co/react-tla/contracts/flight-transport.tla` | `FlightTransportContract` | `Initial`, `Reserve`, `Publish`, `Feed`, `ReadRoot`, `Demand`, `Finish`, `Again`, `Alphabet`, `Offer`, `View`, `Complete`, `Tree`, `Ready` |
| `@0no-co/react-tla/contracts/external-stores.tla` | `ExternalStoresContract` | `Init`, `Coherent`, `Publish`, `Behavior` |
| `@0no-co/react-tla/contracts/effects-refs.tla` | `EffectsRefsContract` | `Init`, `Publish`, `Finish`, `Behavior` |
| `@0no-co/react-tla/contracts/context-propagation.tla` | `ContextPropagationContract` | `Init`, `Consistent`, `Publish` |
| `@0no-co/react-tla/contracts/commit-phase.tla` | `CommitPhaseContract` | `Init`, `Begin`, `Mutate`, `Layout`, `Flush`, `Behavior` |
| `@0no-co/react-tla/contracts/children.tla` | `ChildrenContract` | `Leaf`, `Collection`, `Visit`, `ToArray`, `Only` |
| `@0no-co/react-tla/contracts/activity.tla` | `ActivityContract` | `Display`, `Effects`, `Retain`, `Lifetime` |
| `@0no-co/react-tla/contracts/memo.tla` | `MemoContract` | `CanBailOut`, `Props` |
| `@0no-co/react-tla/contracts/use-reducer.tla` | `UseReducerContract` | `Mount`, `Dispatch` |
| `@0no-co/react-tla/contracts/child-reconcile.tla` | `ChildReconcileContract` | `Event`, `SiblingList`, `Ordered`, `Continuity`, `Removal`, `Allows`, `Offer` |
| `@0no-co/react-tla/contracts/context.tla` | `ContextContract` | `Init`, `Place`, `Publish`, `ReadsNearest`, `OneCommitOneValue`, `ContextsDoNotInterfere`, `ChangedValueReachesConsumers`, `UnchangedKeepsReading`, `OracleNearest`, `Expected` |
| `@0no-co/react-tla/contracts/effects.tla` | `EffectsContract` | `Init`, `Place`, `Mount`, `Update`, `Passive`, `Unmount`, `MountRunsSetup`, `EqualDepsSkip`, `CleanupThenSetup` |
| `@0no-co/react-tla/contracts/refs.tla` | `RefsContract` | `Init`, `Attach`, `Detach`, `Retarget`, `ReplaceHandle`, `CleanupBeforeAttach`, `HandleOnlyWhileAttached`, `DetachedNotCurrent` |
| `@0no-co/react-tla/contracts/error-boundaries.tla` | `ErrorBoundariesContract` | `Event`, `Handler`, `Allows`, `Offer`, `Fault`, `Recovery`, `Reset` |
| `@0no-co/react-tla/contracts/hydration.tla` | `HydrationContract` | `Initial`, `Request`, `Allows`, `Change`, `Offer` |
| `@0no-co/react-tla/contracts/render-phase.tla` | `RenderPhaseContract` | `Init`, `SetYield`, `Start`, `Begin`, `Complete`, `Yield`, `Resume`, `Unwind`, `Restart`, `Behavior`, `WholeTreeOrNothing`, `RecordedWalkIsComplete`, `PausedWalkIsResumable`, `UnwoundRecordsNothing`, `SyncDoesNotYield` |
| `@0no-co/react-tla/contracts/external-store.tla` | `ExternalStoreContract` | `Request`, `Reads`, `NoSubscription`, `Unreadable`, `Changed`, `Replace`, `Review`, `Reading`, `Listening`, `Checking`, `Reviewing`, `Idle`, `Allows`, `Init`, `Offer`, `Projected`, `Hydrated` |
| `@0no-co/react-tla/contracts/suspense.tla` | `SuspenseContract` | `Content`, `ShowContent`, `Empty`, `Placeholder`, `Event`, `ShowFallback`, `Allows`, `Outcome` |
| `@0no-co/react-tla/contracts/transitions.tla` | `TransitionsContract` | `Pending`, `Deferred`, `Optimistic`, `ActionStart`, `ActionView`, `ActionFailure`, `Scope` |
| `@0no-co/react-tla/contracts/suspense-transitions.tla` | `SuspenseTransitionsContract` | `Allows`, `Frame`, `Empty`, `Init`, `Publish` |
| `@0no-co/react-tla/contracts/update-queue.tla` | `UpdateQueueContract` | `Init`, `Submit`, `Publish`, `Calculate`, `AcknowledgeNoops`, `Behavior` |
| `@0no-co/react-tla/contracts/strict-mode.tla` | `StrictModeContract` | `Event`, `Allows`, `Ordered`, `Offer`, `NoWindow`, `Window`, `Follows`, `LayoutWrite`, `Resubscribe`, `TwoReaders`, `RenderWrite` |
| `@0no-co/react-tla/contracts/render-commit.tla` | `RenderCommitContract` | `Init`, `Event`, `Begin`, `Mutation`, `Layout`, `Passive`, `Paint`, `Behavior` |
| `@0no-co/react-tla/contracts/reconciler.tla` | `ReconcilerContract` | `Init`, `Request`, `Publication`, `Layout`, `Passive`, `Paint`, `Behavior` |
| `@0no-co/react-tla/environments/cache-observation.tla` | `CacheObservationEnvironment` | `Reuse`, `RefCell`, `Discard`, `Restore`, `Compare`, `ComparatorFault` |
| `@0no-co/react-tla/environments/scheduler.tla` | `SchedulerEnvironment` | `RootChoice`, `Transfer`, `Preemption`, `RootTurn`, `TaskStart`, `Continuation`, `FairService`, `Progress` |
| `@0no-co/react-tla/environments/resource-attempt.tla` | `ResourceAttemptEnvironment` | `Ticket`, `Replaces`, `Wake`, `Terminal`, `Cohort`, `Fallback` |
| `@0no-co/react-tla/environments/hook-observation.tla` | `HookObservationEnvironment` | `Mount`, `Value`, `Published`, `Entered`, `StableDispatch` |
| `@0no-co/react-tla/environments/lifetime.tla` | `LifetimeEnvironment` | `NoKey`, `Key`, `Hole`, `Child`, `Frame`, `Live`, `Retirement`, `Step`, `History`, `Boundary` |
| `@0no-co/react-tla/environments/commit-observation.tla` | `CommitObservationEnvironment` | `StoreRefresh`, `Callbacks`, `CoordinatedReveal`, `StrictWord` |
| `@0no-co/react-tla/environments/action-queue.tla` | `ActionQueueEnvironment` | `Request`, `Receipt`, `OptimisticView`, `Start`, `Resolve`, `Reject`, `View`, `ActionWord` |
| `@0no-co/react-tla/environments/store-attempt.tla` | `StoreAttemptEnvironment` | `Sample`, `Review`, `Publication`, `Listeners`, `Drain` |
| `@0no-co/react-tla/environments/update-queue.tla` | `UpdateQueueEnvironment` | `Sync`, `ValidClasses`, `Classes`, `Init`, `SubmitUrgent`, `SubmitDeferred`, `Calculate`, `Publish`, `PublishAny`, `AcknowledgeNoops`, `Drain`, `Quiescent`, `Behavior` |
| `@0no-co/react-tla/environments/update-queue-class-selection.tla` | `UpdateQueueClassSelection` | `Sync`, `ValidClasses`, `Classes`, `OutstandingClasses`, `AdmissibleSelection`, `Init`, `SubmitUrgent`, `SubmitDeferred`, `Calculate`, `AcknowledgeNoops`, `Reserve`, `ReserveAny`, `Abort`, `Publish`, `Quiescent`, `Behavior` |
| `@0no-co/react-tla/environments/suspense.tla` | `SuspenseEnvironment` | `ValidBounds`, `Empty`, `FallbackOf`, `Init`, `Suspend`, `Settle`, `Invalidate`, `ShowFallback`, `Reveal`, `Step`, `Settled` |
| `@0no-co/react-tla/environments/suspense-transitions.tla` | `SuspenseTransitionsEnvironment` | `ValidBounds`, `Empty`, `Init`, `StartUrgent`, `StartTransition`, `Settle`, `PublishPreview`, `PublishFallback`, `PublishResult`, `Quiescent` |
| `@0no-co/react-tla/environments/external-store.tla` | `ExternalStoreEnvironment` | `Init`, `Read`, `ReadSync`, `Listen`, `Notify`, `Refresh`, `Review`, `Publish`, `Detach`, `Quiescent` |
| `@0no-co/react-tla/environments/store-boundary.tla` | `StoreBoundaryEnvironment` | `Settled`, `Publication`, `Replay` |
| `@0no-co/react-tla/environments/transition-schedule.tla` | `TransitionSchedule` | `PendingFrame`, `FairDrain`, `Progress` |
| `@0no-co/react-tla/environments/root.tla` | `RootEnvironment` | `ValidBounds`, `LastAppliedId`, `TokenFor`, `FrameFor`, `Init`, `Submit`, `Publish`, `RunLayout`, `RunPassive`, `RunPaint`, `Quiescent`, `Behavior` |

For contract and environment signatures, pass `Module#Operator` to `react-tla explain`. See [LLP 0331](../../llp/0331-contract-catalogue.guide.md) for scope and exclusions. Import `contracts`, `environments` and `operatorPremises` from `@0no-co/react-tla` for admitted names and premise IDs. `@0no-co/react-tla/contract-catalogue.json` lists contracts only, including internal ones. Check `publicLibraryInterface` before use.
