---
name: react-tla
description: "Use react-tla as a consumer package: look up bounded React proofs and rulings by API name, run release or custom-adapter conformance, and model-check libraries against React's public TLA+ contracts."
---

# Using react-tla

`react-tla` is an independent third-party TLA+ model and conformance suite for React. Results are **checked at bounds**, not unbounded theorems.

Property results list direct imports and callers. Use Example caller entries for public boundary examples, review notices and supply required premises. Joint profiles require the exact group and premises. Internal profiles are for reproduction. See [the model guide](../../llp/0481-model-links.guide.md).

## Install for project imports or repeated use

Use Node 22+ and `pnpm` with its default isolated linker. Record the `react-tla` commit alongside `react.sha` from the installed package; both revisions move independently.

In a project with a `package.json`, install the registry package with its peers before using `pnpm exec` or importing `react-tla`.

```sh
pnpm add react-tla react@19.3.1 react-dom@19.3.1 "typescript@^6.0.3"
pnpm exec react-tla --help
```

React and React DOM are required peers at exactly 19.3.1. Use an isolated project if the application needs a different release.

TypeScript `^6.0.3` is a required peer for model generation, including `check --only`. If the compiler is missing, run `pnpm add "typescript@^6.0.3"` in the calling project and use `pnpm exec react-tla`. Proof lookup, `listRulings()` and trace replay work without the peer.

For webpack Node Flight replay, also run `pnpm add react-server-dom-webpack@19.3.1`. Pin comparisons require matching built artifacts. Ordinary model checks and supported release or adapter runs need no React source build.

Trace replay reads the commit from a clean checkout, a `git archive` install, or a staged `pnpm pack` whose `react-tla.sha` is the 40-character source commit. The repository manifest has no `version`. Pass `reactTlaRevision` only when the install does not identify a commit.

For custom release hosts, import `{ loadReact }` from `react-tla/loader`.
Match the mode to `NODE_ENV` and use the returned React instance and
mock scheduler. See [host configuration and binding](../../README.md#load-the-release-renderer).

## Find a proof by API name

Start with `pnpm exec react-tla find` to list areas. Use
`find [query] [--area <id>] [--json]` for discovery. Plain `explain`
takes one exact, case-sensitive key. A walk shows a compact evidence
path. Reverse a walk to check incoming links and the owning API.

```sh
pnpm exec react-tla find useId --json
pnpm exec react-tla find --area flight
pnpm exec react-tla explain useId --walk
pnpm exec react-tla explain '0319#b5' --walk --reverse --json
```

Try the [five installed walkthroughs](../../README.md#installed-walkthroughs)
for library safety, a Flight defect, recovery, rewrite comparison and a
public caller. For full records use the original lookups.

```sh
pnpm exec react-tla explain coverage
pnpm exec react-tla explain useState
pnpm exec react-tla explain 'UpdateQueueContract#Publish'
pnpm exec react-tla explain '0329#b1'
pnpm exec react-tla explain 'SelectorStore#FreshSelection'
pnpm exec react-tla explain R-001

pnpm exec react-tla explain key
pnpm exec react-tla explain pin-refresh
pnpm exec react-tla explain flight/pin-refresh
pnpm exec react-tla explain update-queue/eager-after-yield/release/production/mutation
```

Use `key` for mounted identity, including keyed Suspense replacement. Capital `Key` is the Flow type. `pin-refresh` compares recorded React pin and release behaviour. The [live Flight comparison](../../README.md#find-a-proof) needs matching built artifacts.

Browse a group with `pnpm exec react-tla explain coverage/devtools` or enter a package name such as `react-devtools-core` or a gap ID such as `G61`. Follow the linked proofs locally. Installed release replays run with the package. Building the pin, running checkout-only hosts and regenerating fixtures require the source workspace.

API summaries give scope, public contracts, standard environments, counts of rules, rulings and profiles checked at bounds and a runnable command. Exports and mapped rules follow. Operator annotations and catalogue tags appear separately. This project assigns tags and ruling categories independently of the React team ([LLP 0003 B1](../../llp/0003-sources-and-rulings.explainer.md#b1-grade-by-source)).

A full conformance check ID shows the run command and owning rule’s proof. Ambiguous and unknown keys exit 1. Check stderr for nearby keys or rule hints for a bare fixture ID. For an unexpected `FAIL`, pass the report row's `proof.key` to `explain`. For programmatic lookup, call `proofLookup()` from `react-tla` or `react-tla/explain`.

## Run conformance

Run release adapter areas against the pinned release React without building React from source:

```sh
pnpm exec react-tla conformance --source release --mode production --host mutation --leaf render-commit
pnpm exec react-tla conformance --source release --mode production --host mutation --leaf strict-mode
pnpm exec react-tla conformance --source release --mode production --host mutation --leaf update-queue
```

The `render-commit` release control runs eight cases. Look up `0040#b4` for live cleanup before setup and `R-073` for parent-first deletion. For a modified runtime use the [installed adapter recipe](../../llp/0002-using-llp-in-react-tla.guide.md#test-a-patched-npm-react-reconciler-bundle-via---adapter). With `--report`, stdout contains a summary. Read the saved file's `reports.flatMap(report => report.checks)` for `id`, `status`, `observed`, `finding` and unexpected failures' `proof.key`.

Use `replay` from `react-tla` with a complete word and position from `react-tla/allowed.json` ([worked witness](../../llp/0002-using-llp-in-react-tla.guide.md#replay-an-allowed-witness)). For a [non-React queue example](../../llp/0002-using-llp-in-react-tla.guide.md#adapt-a-sequential-queue), pass `sequentialQueueAdapterPath` with `--adapter-version sequential-1 --leaf update-queue`.

Run a custom or alternate runtime (such as a patched `react-reconciler` or Preact) over the language-neutral Protocol 1 NDJSON protocol (`react-tla/adapter-protocol.schema.json`, handshake `events: "ndjson"`):

```sh
pnpm exec react-tla conformance --adapter ./adapter.mjs --adapter-version 19.3.1 --leaf update-queue --report ./report.json
```

- Pass `--projection drained` with `--adapter` to grade `update-queue` checks by final drained value instead of intermediate concurrent frames.
- A different runtime version never matches unless declared with `--adapter-version`.
- `lanes` is excluded from local adapters.
- `--source main`, `--strict` without `--adapter`, `noop`, and DOM/Fizz harness leaves require a source checkout with `pnpm build react` (see [LLP 0001](../../llp/0001-project-setup.guide.md#build-react)).

## Verify a library against a public contract

Look up a module with `pnpm exec react-tla explain StoreAttemptEnvironment` or paste its printed export path into `pnpm exec react-tla explain react-tla/environments/store-attempt.tla`. For one relation use `pnpm exec react-tla explain StoreAttemptEnvironment#Review`. An example caller shows how to use the module. Check its configuration for the specific properties it checks.

Use a named TLA+ instance. The audit admits only the following relations for each import. See `react-tla/contract-catalogue.json` or [LLP 0331](../../llp/0331-contract-catalogue.guide.md) for signatures and limits.

| Import | Module | Admitted relations |
| --- | --- | --- |
| `react-tla/contracts/dom-host.tla` | `DOMHostContract` | `Start`, `Control`, `Edge`, `Create`, `Write`, `Surface`, `Allows`, `Offer` |
| `react-tla/contracts/dom-dispatch.tla` | `DOMDispatchContract` | `Route`, `Handlers`, `AllowedAfterStop` |
| `react-tla/contracts/dom-event-priority.tla` | `DOMEventPriorityContract` | `Classify`, `UpdateClass` |
| `react-tla/contracts/fizz-stream.tla` | `FizzStreamContract` | `Initial`, `Event`, `Signal`, `Allows`, `Offer`, `Terminal`, `Successful` |
| `react-tla/contracts/fabric-surface.tla` | `FabricSurfaceContract` | `Snapshot`, `Replace` |
| `react-tla/contracts/flight-transport.tla` | `FlightTransportContract` | `Initial`, `Reserve`, `Publish`, `Feed`, `ReadRoot`, `Demand`, `Finish`, `Again`, `Alphabet`, `Offer`, `View`, `Complete`, `Tree`, `Ready` |
| `react-tla/contracts/external-stores.tla` | `ExternalStoresContract` | `Init`, `Coherent`, `Publish`, `Behavior` |
| `react-tla/contracts/effects-refs.tla` | `EffectsRefsContract` | `Init`, `Publish`, `Finish`, `Behavior` |
| `react-tla/contracts/context-propagation.tla` | `ContextPropagationContract` | `Init`, `Consistent`, `Publish` |
| `react-tla/contracts/commit-phase.tla` | `CommitPhaseContract` | `Init`, `Begin`, `Mutate`, `Layout`, `Flush`, `Behavior` |
| `react-tla/contracts/children.tla` | `ChildrenContract` | `Leaf`, `Collection`, `Visit`, `ToArray`, `Only` |
| `react-tla/contracts/activity.tla` | `ActivityContract` | `Display`, `Effects`, `Retain`, `Lifetime` |
| `react-tla/contracts/memo.tla` | `MemoContract` | `CanBailOut`, `Props` |
| `react-tla/contracts/use-reducer.tla` | `UseReducerContract` | `Mount`, `Dispatch` |
| `react-tla/contracts/child-reconcile.tla` | `ChildReconcileContract` | `Event`, `SiblingList`, `Ordered`, `Continuity`, `Removal`, `Allows`, `Offer` |
| `react-tla/contracts/context.tla` | `ContextContract` | `Init`, `Place`, `Publish`, `ReadsNearest`, `OneCommitOneValue`, `ContextsDoNotInterfere`, `ChangedValueReachesConsumers`, `UnchangedKeepsReading`, `OracleNearest`, `Expected` |
| `react-tla/contracts/effects.tla` | `EffectsContract` | `Init`, `Place`, `Mount`, `Update`, `Passive`, `Unmount`, `MountRunsSetup`, `EqualDepsSkip`, `CleanupThenSetup` |
| `react-tla/contracts/refs.tla` | `RefsContract` | `Init`, `Attach`, `Detach`, `Retarget`, `ReplaceHandle`, `CleanupBeforeAttach`, `HandleOnlyWhileAttached`, `DetachedNotCurrent` |
| `react-tla/contracts/error-boundaries.tla` | `ErrorBoundariesContract` | `Event`, `Handler`, `Allows`, `Offer`, `Fault`, `Recovery`, `Reset` |
| `react-tla/contracts/hydration.tla` | `HydrationContract` | `Initial`, `Request`, `Allows`, `Change`, `Offer` |
| `react-tla/contracts/render-phase.tla` | `RenderPhaseContract` | `Init`, `SetYield`, `Start`, `Begin`, `Complete`, `Yield`, `Resume`, `Unwind`, `Restart`, `Behavior`, `WholeTreeOrNothing`, `RecordedWalkIsComplete`, `PausedWalkIsResumable`, `UnwoundRecordsNothing`, `SyncDoesNotYield` |
| `react-tla/contracts/external-store.tla` | `ExternalStoreContract` | `Request`, `Reads`, `NoSubscription`, `Unreadable`, `Changed`, `Replace`, `Review`, `Reading`, `Listening`, `Checking`, `Reviewing`, `Idle`, `Allows`, `Init`, `Offer`, `Projected`, `Hydrated` |
| `react-tla/contracts/suspense.tla` | `SuspenseContract` | `Content`, `ShowContent`, `Empty`, `Placeholder`, `Event`, `ShowFallback`, `Allows`, `Outcome` |
| `react-tla/contracts/transitions.tla` | `TransitionsContract` | `Pending`, `Deferred`, `Optimistic`, `ActionStart`, `ActionView`, `ActionFailure`, `Scope` |
| `react-tla/contracts/suspense-transitions.tla` | `SuspenseTransitionsContract` | `Allows`, `Frame`, `Empty`, `Init`, `Publish` |
| `react-tla/contracts/update-queue.tla` | `UpdateQueueContract` | `Init`, `Submit`, `Publish`, `Calculate`, `AcknowledgeNoops`, `Behavior` |
| `react-tla/contracts/strict-mode.tla` | `StrictModeContract` | `Event`, `Allows`, `Ordered`, `Offer`, `NoWindow`, `Window`, `Follows`, `LayoutWrite`, `Resubscribe`, `TwoReaders`, `RenderWrite` |
| `react-tla/contracts/render-commit.tla` | `RenderCommitContract` | `Init`, `Event`, `Begin`, `Mutation`, `Layout`, `Passive`, `Paint`, `Behavior` |
| `react-tla/contracts/reconciler.tla` | `ReconcilerContract` | `Init`, `Request`, `Publication`, `Layout`, `Passive`, `Paint`, `Behavior` |
| `react-tla/environments/cache-observation.tla` | `CacheObservationEnvironment` | `Reuse`, `RefCell`, `Discard`, `Restore`, `Compare`, `ComparatorFault` |
| `react-tla/environments/scheduler.tla` | `SchedulerEnvironment` | `RootChoice`, `Transfer`, `Preemption`, `RootTurn`, `TaskStart`, `Continuation`, `FairService`, `Progress` |
| `react-tla/environments/resource-attempt.tla` | `ResourceAttemptEnvironment` | `Ticket`, `Replaces`, `Wake`, `Terminal`, `Cohort`, `Fallback` |
| `react-tla/environments/hook-observation.tla` | `HookObservationEnvironment` | `Mount`, `Value`, `Published`, `Entered`, `StableDispatch` |
| `react-tla/environments/lifetime.tla` | `LifetimeEnvironment` | `NoKey`, `Key`, `Hole`, `Child`, `Frame`, `Live`, `Retirement`, `Step`, `History`, `Boundary` |
| `react-tla/environments/commit-observation.tla` | `CommitObservationEnvironment` | `StoreRefresh`, `Callbacks`, `CoordinatedReveal`, `StrictWord` |
| `react-tla/environments/action-queue.tla` | `ActionQueueEnvironment` | `Request`, `Receipt`, `OptimisticView`, `Start`, `Resolve`, `Reject`, `View`, `ActionWord` |
| `react-tla/environments/store-attempt.tla` | `StoreAttemptEnvironment` | `Sample`, `Review`, `Publication`, `Listeners`, `Drain` |
| `react-tla/environments/update-queue.tla` | `UpdateQueueEnvironment` | `Sync`, `ValidClasses`, `Classes`, `Init`, `SubmitUrgent`, `SubmitDeferred`, `Calculate`, `Publish`, `PublishAny`, `AcknowledgeNoops`, `Drain`, `Quiescent`, `Behavior` |
| `react-tla/environments/update-queue-class-selection.tla` | `UpdateQueueClassSelection` | `Sync`, `ValidClasses`, `Classes`, `OutstandingClasses`, `AdmissibleSelection`, `Init`, `SubmitUrgent`, `SubmitDeferred`, `Calculate`, `AcknowledgeNoops`, `Reserve`, `ReserveAny`, `Abort`, `Publish`, `Quiescent`, `Behavior` |
| `react-tla/environments/suspense.tla` | `SuspenseEnvironment` | `ValidBounds`, `Empty`, `FallbackOf`, `Init`, `Suspend`, `Settle`, `Invalidate`, `ShowFallback`, `Reveal`, `Step`, `Settled` |
| `react-tla/environments/suspense-transitions.tla` | `SuspenseTransitionsEnvironment` | `ValidBounds`, `Empty`, `Init`, `StartUrgent`, `StartTransition`, `Settle`, `PublishPreview`, `PublishFallback`, `PublishResult`, `Quiescent` |
| `react-tla/environments/external-store.tla` | `ExternalStoreEnvironment` | `Init`, `Read`, `ReadSync`, `Listen`, `Notify`, `Refresh`, `Review`, `Publish`, `Detach`, `Quiescent` |
| `react-tla/environments/store-boundary.tla` | `StoreBoundaryEnvironment` | `Settled`, `Publication`, `Replay` |
| `react-tla/environments/transition-schedule.tla` | `TransitionSchedule` | `PendingFrame`, `FairDrain`, `Progress` |
| `react-tla/environments/root.tla` | `RootEnvironment` | `ValidBounds`, `LastAppliedId`, `TokenFor`, `FrameFor`, `Init`, `Submit`, `Publish`, `RunLayout`, `RunPassive`, `RunPaint`, `Quiescent`, `Behavior` |

### Choose a conditional profile

Use the [renderer evidence index](../../llp/0070-host-config-contracts.explainer.md#renderer-evidence) to select a host, caller and observation phase. Justify `settledDOMContainer`, `suppliedDispatchPath`, `isolatedDOMRequest`, `logicalNodeStream` or `directSurfaceChildren` for the corresponding relation. [Fabric JS and native evidence](../../llp/0424-fabric-compat.explainer.md#fabric-capabilities) have different prerequisites. A public operator alone gives no arbitrary host, callback or service guarantee.

For a [store handoff](../../llp/0019-external-store.explainer.md#subscription-handoff), compare first publication with later repair. Check [ID mismatches](../../llp/0319-use-id-hydration.explainer.md#b5), [recovery eligibility](../../llp/0477-commit-errors.explainer.md#recovery-eligibility) and [keyed lifetimes](../../llp/0442-child-lifetime.explainer.md#choosing-the-observation) at their own observation points. Use the [state mapping worksheet](../../llp/0450-evidence.guide.md#state-mapping-worksheet) for independent replay and the [rewrite fixture](../../llp/0450-evidence.guide.md#compare-a-rewrite) for intermediate frames.

- Use [CacheObservationEnvironment](../../llp/0455-cache-observations.explainer.md) for bounded dependency reuse, discard and restore or committed ref cells (`cacheStableInputs`). React may evict caches outside these checks. Use `comparatorPureTotal` for Compare on the entire finite prop domain. Check a throw separately with ComparatorFault and `comparatorFault`.
- For [SchedulerEnvironment](../../llp/0456-scheduler-environment.explainer.md) read `operatorPremises.SchedulerEnvironment` or explain the operator. Supply the named IDs in `declaredPremises`. Model the clock, cancellation, finite arrivals, delivery, settlement and weak scheduler and host fairness explicitly before claiming Progress. Test safety independently.
- For [capture and replay](../../llp/0457-trace-capture.guide.md) pass `captureEvents` to the recorder and `requiredEvents` to replay. Use `checkCaptureEvents` for preflight. Include a listener counter for final disposal. Preserve the codec v1 sidecar and use `traceValues(capture, ['value'])` or replay's `valueFields` for identity-sensitive payloads. Pass `tamperedCodec` with `tamperedRows` when JSON erases the raw change. An ambiguous legacy field requires a new capture for that observation.
- Import `jointGroups` and `jointProfile` from `react-tla`. Choose StoreTransitionTicket, CommitTicket, HydrationOwnership, StoreAttempts with its selector adapter, LifetimeHistory or QueueSearch. [The consumer example](../../llp/0458-joint-profiles.guide.md) stages both bounds. Justify each listed premise, audit the single generated module and check `audit.joint`. For other bindings require verified independence or a checked interface under explicit premises. Keep `multiContractComposition` whenever coupling remains unresolved. Run `pnpm exec node node_modules/react-tla/examples/check-joint-consumer.mjs`.

### Check a binding on React

A model check verifies the behavior encoded in the model. To check your
binding’s hook order, replay the actual component on React. Keep the same
component mounted, change one argument at a time, and compare the hook
sequence, diagnostics and committed output. A successful store update
alone gives no evidence about untested branches. For suspected listener
leaks, identify the callback and its owner across teardown before drawing
a conclusion from a count.

Before grading, write a row for each source branch. Include the input sequence,
observable output, independent postcondition, witness, negative control and
evidence level (excluded, model only, runtime observation, or replayed projection).
For example, a suspended read has separate cases for 0, false, an empty string,
null, an ordinary payload and rejection. Require a serviced retry and witness
each case. The [resource checks](../../llp/0448-resource-attempt.explainer.md)
exercise those cases. The gate below checks safety alone.

Use [the correspondence report](../../llp/0450-evidence.guide.md) to compare
each property with the observer, projection, input labels and artifact revision.
An unrelated accepted replay can change the evidence label from
`model only` to `model + real trace replay`. Read
`claim.correspondence?.warnings` before using that label. The warnings
are advisory and leave the label, caveats, profile count and verdict unchanged.
Count distinct bounds separately.

Run `pnpm exec node node_modules/react-tla/kit/hook-schedules.mjs release`
for both directions, stable renders and remounts. Check exceptions, console
diagnostics, completed hook lists, commits and remaining listeners separately.


- Run `pnpm exec node node_modules/react-tla/examples/check-store-consumer.mjs` for a store model with release replay and a stale-text control. Use `ExternalStoreEnvironment` to model read, review, subscription, missed-write refresh and delivery.
- Use the [recorder example](../../llp/0443-release-capture.guide.md) with the React instance supplied to the component. Route the library's React import to that instance too. Pass the original rows to `replayStoreTrace` with an independent version-to-text function. Supply `onReplayGap` to write between cleanup and setup.
- For promises use `captureReleaseTraceAsync` and [replaySuspenseOutcomes](../../llp/0446-store-boundary.explainer.md#b1). Record the expected result independently of the host view. Keep a pending observation separate from a drain. To test changing hook schedules use `checkHookOrder` or run `pnpm exec node node_modules/react-tla/kit/capture-fixtures.mjs release`.
- `StoreBoundaryEnvironment` and `TransitionSchedule` supply [checked combinations](../../llp/0331-contract-catalogue.guide.md#standard-consumer-environments-and-class-selection-module). Check the verdict for unresolved coupling and state the premise. State fair-turn and settlement assumptions for [progress](../../llp/0445-transition-schedule.explainer.md#b3).
- Run `NODE_ENV=production pnpm exec node node_modules/react-tla/tree/l0/external-store/server-snapshot.mjs release production` for distinct client and server stores. Use `development` in both positions for diagnostics.

For example, these bindings use caller state `screen` for the unused explorer observation. Bind `Start` and `Step` to your own pure initializer and reducer.

```tla
Pane == INSTANCE ActivityContract WITH MaxDepth <- 0, MaxChanges <- 0, Changes <- {}, observation <- screen
Row == INSTANCE MemoContract
Hook == INSTANCE UseReducerContract WITH Initialize <- Start, Reduce <- Step
Transition == INSTANCE TransitionsContract WITH Values <- {}, Requests <- {}, MaxCallbackCount <- 0,
  MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- screen
```

- Within one Activity lifetime, use `Pane!Retain(before, changes, after)` with ordered integer increments. Check the key and token history with `Pane!Lifetime(oldKey, newKey, oldToken, newToken, retired)` before applying retained updates. Pass only tokens retired before this step. After checking a replacement, record the outgoing token and initialize replacement state separately.
- Check each default memo row with `Row!Props(previous, incoming, oldRef, nextRef, hasWork, rendered, observed)`. Give fresh callbacks and objects fresh identity tokens. When combining contracts, explain how the caller pairs the observations in one commit.
- For a reducer rewrite, compare `Hook!Mount(arg, lazy, calls, stored)` and `Hook!Dispatch(site, previous, actions, stored, renders, frames)` at each measured batch. Supply the ordered action sequence and encode `NaN` as one token and signed zeros as two. Use this public contract instead of importing the stateful `UseReducerBailout` explorer.
- For a visible deferred value, use `Transition!Deferred(kind, previous, input, initial, shown)` with `"initial"` for an initial override, `"urgent"` for an established urgent update or `"background"` for a current-input publication. Model debounce timing and stale-response rejection in your own code.

Run the built-in selector store profile without building React:

```sh
pnpm exec react-tla check --only l5/library-contracts/SelectorStore.alt.cfg
```

### Check a readiness gate

Check your own model with `checkModule`, `consumerVerdict`, and `auditPublicBoundary` from `react-tla` (full TypeScript declarations ship with all exports):

```sh
pnpm exec node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { join } from 'node:path';
import {
  auditPublicBoundary, checkModule, consumerVerdict, moduleIndex, moduleLibraries, stageProfile, tree, withScratch,
} from 'react-tla';

const index = moduleIndex(tree);
const makeModel = (guard) => `---- MODULE Gate ----
EXTENDS Naturals
VARIABLES ready, screen
Boundary == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- screen
Init == ready = FALSE /\\ screen = [view |-> "fallback", identity |-> 1]
Settle == ~ready /\\ ready' = TRUE /\\ UNCHANGED screen
Reveal == ${guard} /\\ screen' = [view |-> "content", identity |-> 1] /\\ UNCHANGED ready
Next == Settle \\/ Reveal
Spec == Init /\\ [][Next]_<<ready, screen>>
Safe == screen.view = "content" => Boundary!ShowContent(screen, screen, ready, 1)
NeverRevealed == screen.view # "content"
====
`;
const guard = 'ready';
const safetyCfg = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT Safe\n';
const witnessCfg = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT NeverRevealed\n';

withScratch('rtla-skill-', (dir) => {
  const run = (sub, source, cfg) => {
    const home = join(dir, sub);
    const file = stageProfile(home, 'Gate', source, cfg);
    assert.deepEqual(auditPublicBoundary([file]).requiredPremises, []);
    const libraries = moduleLibraries(tree, index, file);
    return { home, res: checkModule('Gate.tla', 'Gate.cfg', home, 1, libraries) };
  };
  const pristine = run('pristine', makeModel(guard), safetyCfg);
  const fault = run('fault', makeModel('TRUE'), safetyCfg);
  const witness = run('witness', makeModel(guard), witnessCfg);
  const modelFiles = [join(pristine.home, 'Gate.tla')];
  const declaredPremises = [];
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

`stageProfile` accepts an existing scratch directory, creates missing files and reuses byte-identical model, configuration and helper files. If a target differs, `EEXIST` names the conflict. Use separate directories for the pristine run, faults, witnesses and other bounds so each run keeps its evidence.

Audit your model and its local helpers. The example uses `moduleLibraries` to locate installed contracts and their dependencies, including those imported by environments. Adding package copies to `modelFiles` can shadow the public modules. List premise IDs as strings or provide a record of justifications, such as `declaredPremises: {isolatedDOMRequest: 'One ordinary click with no ambient priority.'}`. Declaring a notice ID cannot prove a composition.

When comparing snapshots in `Request` or `Review`, use string tokens such as `"version:0"`. Reserve `"throws"` for a failed getter and `"none"` for an absent subscription. Comparing a number to a string marker can stop the checker.

Use `EXTENDS Naturals, Sequences` for arithmetic and sequence operators. Initialize every variable, including inherited ones, and assign or preserve each variable on every step. Use `IF Len(rows) > 0 THEN rows[1].value ELSE 0` before indexing. Keep empty and populated states the same type, for example a record with a `present` flag.

Follow the eleven consumer rules in [LLP 0002](../../llp/0002-using-llp-in-react-tla.guide.md#check-your-own-library-model):
- Always grade via `checkModule` and `consumerVerdict` with `pristineConfig`, one planted fault per property, and a multi-state reachability witness.
- Supply pristine `modelFiles`. Omitting them fails unless you set `skipBoundaryAudit: true` and retain the `boundary not audited` caveat. Justify omitted `Calculate` and `AcknowledgeNoops` steps. Drain-only publication requires `drainedProjectionOnly` and `projection: 'drained'`. Review `claim.notices` and `claim.nonGuarantees`.
- Use `PublishAny` in `UpdateQueueEnvironment` and `ReserveAny` in `UpdateQueueClassSelection`. For caller-chosen schedules, justify `callerChosenClassSets` or `callerChosenReservation` as described in [Rule 3](../../llp/0002-using-llp-in-react-tla.guide.md#check-your-own-library-model).
- This example passes with `model only` and `single profile` in `claim.caveats`. Add pristine runs at other bounds as `alternates` and an accepted real React `replayWordTrace` or `replayLibraryTrace` result as `replay`.
- [Capture release commits](../../llp/0002-using-llp-in-react-tla.guide.md#capture-release-commits) using `captureReleaseTrace` from `react-tla`. Pass its frozen `rows` and `reactVersion` to `replayWordTrace`. Keep the original result for `consumerVerdict` and report `claim.traceOrigin`. Copies carry `trace origin not verified`. Replay queue traces through `UpdateQueueClassSelection` using `ReserveAny`, `Abort` and `Publish` under the [interrupt guard](../../llp/0445-transition-schedule.explainer.md#b2). A `permissiveReplayEnvironment` rejection means the trace still uses the exploration-only class choices.
- Use [everystate 0.4.13](../../llp/0478-checker-choice.explainer.md) for checking. CLI checks prefer its native binary and use WebAssembly where it is unavailable. In-process replay uses its WebAssembly build.

## Read rulings and provenance

Look up any ruling ID printed by `explain` or `conformance`:

```sh
pnpm exec react-tla explain R-002
pnpm exec react-tla explain R-158
```

- Read `Category` and [`Status`](../../llp/0003-sources-and-rulings.explainer.md#resolution-status) separately. For example, `explain R-092` shows a REACT-BUG with status UPSTREAM-BUG. The React behavior was observed and a fix remains unverified. A MODEL-CORRECTION can be corrected or superseded.
- Use `pnpm exec react-tla explain rulings` for JSON or `listRulings({ status: 'UPSTREAM-BUG' })` from `react-tla/explain`. Follow each `evidence` anchor and check its scope before drawing conclusions.
- Provenance tags (`DOCUMENTED`, `TESTED`, `COMMENTED`, `OBSERVED`, `DERIVED`) and ruling categories are defined in [LLP 0003](../../llp/0003-sources-and-rulings.explainer.md#b1-grade-by-source).
- A passing conformance run (`clean: true`) can include allowed `FAIL` rows. The stderr summary and JSON `allowedFailureClasses` show the citation and witness counts by configuration. Compare `allowedFails` (rows) with `allowedWitnesses` (occurrences).
- Mismatches on `COMMENTED`, `OBSERVED`, or `DERIVED` rules are not automatic React bugs; minimize and triage discrepancies by hand rather than filing upstream.

## Start from pnpx

If you already ran `--help`, keep the entire command through `react-tla` and replace only `--help` with `explain coverage` or `explain useState`. In the examples below and in CLI output, substitute your full command for `pnpm exec react-tla`. For [source development](../../README.md#test-a-staged-archive), keep the same absolute archive path on every call.

```sh
pnpx --package file:/path/to/react-tla.tgz react-tla explain coverage
pnpx --package file:/path/to/react-tla.tgz react-tla explain coverage/devtools
```

For model options shown as `pnpm check --only …` in workspace help, use `check --only …` after your launcher. Workspace `pnpm check explain <key>` becomes `explain <key>`. Build-dependent suites still require the source workspace.
