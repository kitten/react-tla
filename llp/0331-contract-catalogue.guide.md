# Contract catalogue

**Type:** Guide
**Status:** Active
**Systems:** Contract modules and public library interfaces

## Intent and status

Every `*Contract.tla` module under `public/contracts/` and `tree/` appears once below.
The [contract catalogue](../public/contract-catalogue.json) supplies the machine-readable inventory.
The public library allow-list is in
[public-contracts.mjs](../src/contracts/public-contracts.mjs).
The internal shared-field boundary table is in @ref LLP 0005#b1.

Twenty-nine contract modules are public library interfaces. They include
`ExternalStoreContract`, `SuspenseContract`, `TransitionsContract`, and
`SuspenseTransitionsContract` from the initial library-contracts boundary, plus
`UpdateQueueContract`, `StrictModeContract`, `RenderCommitContract`, and
`ReconcilerContract`, as well as `ActivityContract`, `MemoContract` and
`UseReducerContract`. Consumer observation admits the existing context, effects, refs, error boundary,
hydration, render phase and child reconciliation contracts in place. It also admits child traversal, commit phase, context propagation, effect/ref windows and coherent identical store getters. The six renderer and transport projections below require explicit scope premises. Every other contract module, including
`HostConfigContract`, is marked `not a library interface`.

## Reading the columns

- **Callable relations** lists the exact TLA+ operators admitted by
  [public-contracts.mjs](../src/contracts/public-contracts.mjs) for
  public library interfaces, or `not a library interface` for non-public contracts.
- **Shape** distinguishes `stateless relation`, `observation predicate`,
  `observation offer`, `frame predicate`, and `stateful transition` modules.
- **Direction of use** records whether a contract serves as the
  `environment of library model` (@ref LLP 0483#check-your-own-library-model),
  for `internal model refinement and composition`, for
  `renderer, host, or transport refinement`, or for `internal proof reduction`.
- **Premises** lists the LLP anchors that govern the contract's profile, rules,
  or boundary assumptions.
- **Safety or progress** describes the contract module itself. All twenty-three public
  library interfaces are `safety` contracts and place no deadline on publication
  (`Reconciler.tla` checks `Starvation` separately from `ReconcilerContract`).
  Only `StarvationContract` and `ScheduleReductionContract` define progress
  obligations directly (`safety + progress`).
- **Source tag** uses the provenance vocabulary of @ref LLP 0486#b1
  (`DOCUMENTED`, `TESTED`, `COMMENTED`, `OBSERVED`, `DERIVED`) grounded in the
  owning LLP's Sources section.
- **Owning LLP** links to the LLP(s) specifying the contract.
- **React pin** records the pinned React commit in [react.sha](../react.sha).

## Contract catalogue table

| Module | Directory | Callable relations | Shape | Direction of use | Premises | Safety or progress | Source tag | Owning LLP | React pin |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `ActivityContract` | `public/contracts` | `Display`, `Effects`, `Retain`, `Lifetime` | observation predicate | environment of library model | @ref LLP 0022#model, @ref LLP 0022#b1, @ref LLP 0022#b2, @ref LLP 0022#b3, @ref LLP 0022#r-357 | safety | `TESTED` | [0022](0022-activity.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `ChildReconcileContract` | `tree/l0/child-reconcile` | `Event`, `SiblingList`, `Ordered`, `Continuity`, `Removal`, `Allows`, `Offer` | observation offer | environment of library model | @ref LLP 0025#model | safety | `COMMENTED` | [0025](0025-child-reconcile.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `ChildrenContract` | `tree/l0/children-traversal` | `Leaf`, `Collection`, `Visit`, `ToArray`, `Only` | stateless relation | environment of library model | @ref LLP 0315#model | safety | `TESTED` | [0315](0315-children-traversal.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `CommitPhaseContract` | `tree/l0/commit-phase` | `Init`, `Begin`, `Mutate`, `Layout`, `Flush`, `Behavior` | stateful transition | environment of library model | @ref LLP 0015#boundary-contract, @ref LLP 0015#model | safety | `COMMENTED` | [0015](0015-commit-phase.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `ContextContract` | `tree/l0/context` | `Init`, `Place`, `Publish`, `ReadsNearest`, `OneCommitOneValue`, `ContextsDoNotInterfere`, `ChangedValueReachesConsumers`, `UnchangedKeepsReading`, `OracleNearest`, `Expected` | stateful transition | environment of library model | @ref LLP 0018#model | safety | `COMMENTED` | [0018](0018-context.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `EffectsContract` | `tree/l0/effects` | `Init`, `Place`, `Mount`, `Update`, `Passive`, `Unmount`, `MountRunsSetup`, `EqualDepsSkip`, `CleanupThenSetup` | stateful transition | environment of library model | @ref LLP 0016#model | safety | `COMMENTED` | [0016](0016-effects.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `ErrorBoundariesContract` | `tree/l0/error-boundaries` | `Event`, `Handler`, `Allows`, `Offer`, `Fault`, `Recovery`, `Reset` | observation offer | environment of library model | @ref LLP 0023#model | safety | `TESTED` | [0023](0023-error-boundaries.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `FlightTransportContract` | `public/contracts` | `Initial`, `Reserve`, `Publish`, `Feed`, `ReadRoot`, `Demand`, `Finish`, `Again`, `Alphabet`, `Offer`, `View`, `Complete`, `Tree`, `Ready` | stateful transition | environment of library model | @ref LLP 0093#b4 | safety | `TESTED` | [0093](0093-flight-wire.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `MemoContract` | `public/contracts` | `CanBailOut`, `Props` | observation predicate | environment of library model | @ref LLP 0317#model, @ref LLP 0317#b2, @ref LLP 0317#b4 | safety | `DERIVED` | [0317](0317-memoization.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `UseReducerContract` | `public/contracts` | `Mount`, `Dispatch` | observation predicate | environment of library model | @ref LLP 0333#model, @ref LLP 0333#b1, @ref LLP 0333#b2, @ref LLP 0333#b3, @ref LLP 0333#b4, @ref LLP 0333#b5 | safety | `DERIVED` | [0333](0333-usereducer-bailout.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `ExternalStoreContract` | `public/contracts` | `Request`, `Reads`, `NoSubscription`, `Unreadable`, `Changed`, `Replace`, `Review`, `Reading`, `Listening`, `Checking`, `Reviewing`, `Idle`, `Allows`, `Init`, `Offer`, `Projected`, `Hydrated` | observation predicate | environment of library model | @ref LLP 0019#model, @ref LLP 0019#b1, @ref LLP 0019#b3, @ref LLP 0019#r-001, @ref LLP 0019#b2, @ref LLP 0019#b4, @ref LLP 0019#b5, @ref LLP 0444#b1 | safety | `DOCUMENTED` | [0019](0019-external-store.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `HydrationContract` | `tree/l0/hydration` | `Initial`, `Request`, `Allows`, `Change`, `Offer` | stateful transition | environment of library model | @ref LLP 0076#model | safety | `COMMENTED` | [0076](0076-hydration.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `RefsContract` | `tree/l0/refs` | `Init`, `Attach`, `Detach`, `Retarget`, `ReplaceHandle`, `CleanupBeforeAttach`, `HandleOnlyWhileAttached`, `DetachedNotCurrent` | stateful transition | environment of library model | @ref LLP 0017#model | safety | `COMMENTED` | [0017](0017-refs.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `RenderPhaseContract` | `tree/l0/render-phase` | `Init`, `SetYield`, `Start`, `Begin`, `Complete`, `Yield`, `Resume`, `Unwind`, `Restart`, `Behavior`, `WholeTreeOrNothing`, `RecordedWalkIsComplete`, `PausedWalkIsResumable`, `UnwoundRecordsNothing`, `SyncDoesNotYield` | stateful transition | environment of library model | @ref LLP 0014#model | safety | `TESTED` | [0014](0014-render-phase.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `RootScheduleContract` | `tree/l0/root-schedule` | not a library interface | stateful transition | internal model refinement and composition | @ref LLP 0013#boundary-contract, @ref LLP 0013#model | safety | `COMMENTED` | [0013](0013-root-schedule.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `SchedulerContract` | `tree/l0/scheduler` | not a library interface | stateful transition | internal model refinement and composition | @ref LLP 0012#model | safety | `COMMENTED` | [0012](0012-scheduler.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `StrictModeContract` | `public/contracts` | `Event`, `Allows`, `Ordered`, `Offer`, `NoWindow`, `Window`, `Follows`, `LayoutWrite`, `Resubscribe`, `TwoReaders`, `RenderWrite` | observation offer | environment of library model | @ref LLP 0024#model, @ref LLP 0024#b1, @ref LLP 0024#b2, @ref LLP 0024#b3, @ref LLP 0024#b5, @ref LLP 0024#b6 | safety | `TESTED` | [0024](0024-strict-mode.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `SuspenseContract` | `public/contracts` | `Content`, `ShowContent`, `Empty`, `Placeholder`, `Event`, `ShowFallback`, `Allows`, `Outcome` | observation predicate | environment of library model | @ref LLP 0020#model, @ref LLP 0020#b1, @ref LLP 0020#b2, @ref LLP 0020#b5, @ref LLP 0446#b1 | safety | `DOCUMENTED` | [0020](0020-suspense.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `TransitionsContract` | `public/contracts` | `Pending`, `Deferred`, `Optimistic`, `ActionStart`, `ActionView`, `ActionFailure`, `Scope` | observation predicate | environment of library model | @ref LLP 0021#model, @ref LLP 0021#b1, @ref LLP 0021#b2, @ref LLP 0021#b4, @ref LLP 0021#b3, @ref LLP 0021#b5 | safety | `DOCUMENTED` | [0021](0021-transitions.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `UpdateQueueContract` | `public/contracts` | `Init`, `Submit`, `Publish`, `Calculate`, `AcknowledgeNoops`, `Behavior` | stateful transition | environment of library model | @ref LLP 0010#model, @ref LLP 0010#b2, @ref LLP 0010#b3, @ref LLP 0010#b6, @ref LLP 0010#r-008 | safety | `DOCUMENTED` | [0010](0010-update-queue.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `ConcurrentUpdatesContract` | `tree/l1/concurrent-updates` | not a library interface | stateful transition | internal model refinement and composition | @ref LLP 0041#boundary-contract, @ref LLP 0041#model | safety | `COMMENTED` | [0041](0041-concurrent-updates.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `ContextPropagationContract` | `tree/l1/context-propagation` | `Init`, `Consistent`, `Publish` | stateful transition | environment of library model | @ref LLP 0045#boundary-contract, @ref LLP 0045#model | safety | `DERIVED` | [0045](0045-context-propagation.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `EffectsRefsContract` | `tree/l1/effects-refs` | `Init`, `Publish`, `Finish`, `Behavior` | stateful transition | environment of library model | @ref LLP 0042#boundary-contract, @ref LLP 0042#model | safety | `COMMENTED` | [0042](0042-effects-refs.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `ExternalStoresContract` | `tree/l1/external-stores` | `Init`, `Coherent`, `Publish`, `Behavior` | stateful transition | environment of library model | @ref LLP 0043#boundary-contract, @ref LLP 0043#model | safety | `COMMENTED` | [0043](0043-external-stores.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `StarvationContract` | `tree/l1/lanes-scheduler-work-loop` | not a library interface | stateful transition | internal model refinement and composition | @ref LLP 0046#boundary-contract, @ref LLP 0046#model | safety + progress | `DERIVED` | [0046](0046-lanes-scheduler-work-loop.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `RenderCommitContract` | `public/contracts` | `Init`, `Event`, `Begin`, `Mutation`, `Layout`, `Passive`, `Paint`, `Behavior` | stateful transition | environment of library model | @ref LLP 0040#boundary-contract, @ref LLP 0040#model, @ref LLP 0040#b1, @ref LLP 0040#b3, @ref LLP 0040#b4 | safety | `COMMENTED` | [0040](0040-render-commit-cycle.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `SuspenseTransitionsContract` | `public/contracts` | `Allows`, `Frame`, `Empty`, `Init`, `Publish` | frame predicate | environment of library model | @ref LLP 0044#boundary-contract, @ref LLP 0044#model, @ref LLP 0044#b5, @ref LLP 0044#b7 | safety | `DOCUMENTED` | [0044](0044-suspense-transitions.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `ReconcilerContract` | `public/contracts` | `Init`, `Request`, `Publication`, `Layout`, `Passive`, `Paint`, `Behavior` | stateful transition | environment of library model | @ref LLP 0060#boundary-contract, @ref LLP 0060#model, @ref LLP 0060#b1 | safety | `DERIVED` | [0060](0060-reconciler.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `DOMHostContract` | `tree/l3/dom` | `Start`, `Control`, `Edge`, `Create`, `Write`, `Surface`, `Allows`, `Offer` | stateful transition | environment of library model | @ref LLP 0073#model | safety | `TESTED` | [0073](0073-dom-mutation-host.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `DOMResourcesContract` | `tree/l3/dom` | not a library interface | stateful transition | renderer, host, or transport refinement | @ref LLP 0074#model | safety | `COMMENTED` | [0074](0074-dom-resources.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `DOMSingletonsContract` | `tree/l3/dom` | not a library interface | stateful transition | renderer, host, or transport refinement | @ref LLP 0075#model | safety | `COMMENTED` | [0075](0075-dom-singletons.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `DOMDispatchContract` | `tree/l3/dom/events` | `Route`, `Handlers`, `AllowedAfterStop` | stateless relation | environment of library model | @ref LLP 0308#model | safety | `TESTED` | [0308](0308-dom-event-dispatch.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `DOMEventPriorityContract` | `tree/l3/dom/events` | `Classify`, `UpdateClass` | stateless relation | environment of library model | @ref LLP 0309#boundary-contract, @ref LLP 0309#model | safety | `TESTED` | [0309](0309-dom-event-priority.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `DOMHydrationEventContract` | `tree/l3/dom/events` | not a library interface | stateless relation | renderer, host, or transport refinement | @ref LLP 0310#boundary-contract, @ref LLP 0310#model | safety | `COMMENTED` | [0310](0310-dom-event-hydration.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `DOMListenerContract` | `tree/l3/dom/events` | not a library interface | stateless relation | renderer, host, or transport refinement | @ref LLP 0306#model | safety | `COMMENTED` | [0306](0306-dom-event-listeners.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `DOMPluginContract` | `tree/l3/dom/events` | not a library interface | stateless relation | renderer, host, or transport refinement | @ref LLP 0307#model | safety | `COMMENTED` | [0307](0307-dom-event-plugins.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `HostConfigContract` | `tree/l3/host-config` | not a library interface | stateful transition | renderer, host, or transport refinement | @ref LLP 0070#model | safety | `COMMENTED` | [0070](0070-host-config-contracts.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `NoopContract` | `tree/l3/noop` | not a library interface | stateful transition | renderer, host, or transport refinement | @ref LLP 0070#model, @ref LLP 0071#model | safety | `COMMENTED` | [0070](0070-host-config-contracts.explainer.md), [0071](0071-noop-host.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `TestHostContract` | `tree/l3/test` | not a library interface | stateful transition | renderer, host, or transport refinement | @ref LLP 0072#model | safety | `COMMENTED` | [0072](0072-test-renderer-host.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `FabricEventContract` | `tree/l4/fabric` | not a library interface | stateless relation | renderer, host, or transport refinement | @ref LLP 0304#boundary-contract, @ref LLP 0304#model | safety | `COMMENTED` | [0304](0304-fabric-update-priorities.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `FabricPropContract` | `tree/l4/fabric` | not a library interface | stateless relation | renderer, host, or transport refinement | @ref LLP 0303#boundary-contract, @ref LLP 0303#model | safety | `COMMENTED` | [0303](0303-fabric-imperative-props.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `FabricQueueContract` | `tree/l4/fabric` | not a library interface | stateless relation | renderer, host, or transport refinement | @ref LLP 0305#boundary-contract, @ref LLP 0305#model | safety | `COMMENTED` | [0305](0305-fabric-event-delivery.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `FabricSurfaceContract` | `tree/l4/fabric` | `Snapshot`, `Replace` | stateless relation | environment of library model | @ref LLP 0301#boundary-contract, @ref LLP 0301#model, @ref LLP 0302#boundary-contract, @ref LLP 0302#model | safety | `TESTED` | [0301](0301-fabric-persistence.explainer.md), [0302](0302-fabric-mounting.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `FizzHydrationContract` | `tree/l4/fizz-hydration` | not a library interface | stateful transition | renderer, host, or transport refinement | @ref LLP 0080#boundary-contract, @ref LLP 0080#model | safety | `COMMENTED` | [0080](0080-fizz-hydration.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `FizzStreamContract` | `tree/l4/fizz` | `Initial`, `Event`, `Signal`, `Allows`, `Offer`, `Terminal`, `Successful` | stateful transition | environment of library model | @ref LLP 0077#model | safety | `TESTED` | [0077](0077-fizz-streaming.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `FlightClientContract` | `tree/l4/flight-client` | not a library interface | stateful transition | renderer, host, or transport refinement | @ref LLP 0092#boundary-contract, @ref LLP 0092#model | safety | `COMMENTED` | [0092](0092-flight-client.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `FlightServerContract` | `tree/l4/flight-server` | not a library interface | stateful transition | renderer, host, or transport refinement | @ref LLP 0091#boundary-contract, @ref LLP 0091#model | safety | `COMMENTED` | [0091](0091-flight-server.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `FlightWireContract` | `tree/l4/flight-wire` | not a library interface | stateful transition | renderer, host, or transport refinement | @ref LLP 0093#boundary-contract, @ref LLP 0093#model | safety | `COMMENTED` | [0093](0093-flight-wire.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |
| `ScheduleReductionContract` | `tree/l4/schedule-reduction` | not a library interface | stateful transition | internal proof reduction | @ref LLP 0105#boundary-contract, @ref LLP 0105#model | safety + progress | `DERIVED` | [0105](0105-schedule-reduction.explainer.md) | `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` |

## Public contract exclusions and signatures

Use `StoreBoundaryEnvironment` for the checked drained publication and Strict Mode
store replay, or `TransitionSchedule` for pending and fallback frames and
conditional progress. Both require a caller coupling premise.
The [composition audit](0458-joint-profiles.guide.md) recognizes an exact
group, verified private actions or a checked directional binding. Other
interactions retain `multiContractComposition`. State what links the observations.

For the six limited interfaces, declare and justify the listed scope for
every operator used. The exclusions table specifies what each premise means.

- `DOMHostContract` requires `settledDOMContainer`.
- `DOMDispatchContract` requires `suppliedDispatchPath`.
- `DOMEventPriorityContract` requires `isolatedDOMRequest`.
- `FizzStreamContract` requires `logicalNodeStream`.
- `FabricSurfaceContract` requires `directSurfaceChildren`.
- `FlightTransportContract` requires `flightIndependentStrings`, `flightRowDelivery`, `flightDemandProgress`.

`consumerVerdict` requires `modelFiles` unless the caller sets `skipBoundaryAudit: true`.
An explicit skip adds `boundary not audited` to `claim.caveats`. A non-boolean
option or a skip combined with files fails the verdict.
With `modelFiles`, the grader runs the audit and copies the exclusions below into
`claim.nonGuarantees` for each contract in `claim.assumptions` with recorded exclusions.

Both `replayWordTrace` and `replayLibraryTrace` report `traceOrigin`.
For accepted evidence, `claim.traceOrigin` is `captured in this process`
only for the original result replaying unchanged `captureReleaseTrace` rows.
Otherwise it is `supplied by caller` with the caveat `trace origin not verified`.
The caveat changes neither the evidence label nor the verdict.
Without accepted replay evidence, `claim.traceOrigin` is `none`.

The claim lists declared premise IDs and notices separately. A notice alone does
not fail the verdict. An undeclared required premise does. The audit checks for
omitted `Calculate` and `AcknowledgeNoops` references and for caller
choices under [LLP 0483 Rules 3 and 5](0483-library-verification.guide.md#check-your-own-library-model).
It scans from the module header to `====` in the declaring module and its
direct and indirect local importers, ignoring comments and strings and
allowing whitespace around `!`. For each instance alias, the audit counts
exact operator names, even in unused references or when an importer reuses
the alias for another instance. For example, `Env!PublishAny` in such an
importer satisfies the scan for `PublishAny`. Neither `Env!PublishAny` nor
`Env!Publish'` counts as `Publish`. Check guards and reachability separately.

- In `UpdateQueueEnvironment`, `Env!PublishAny(boundary, adjustments)`
  offers all non-empty class sets. `Env!Publish` without `Env!PublishAny`
  requires `callerChosenClassSets`, limiting the claim to the caller's
  publication choices. `Env!Drain` without either requires
  `drainedProjectionOnly` and `projection: 'drained'`.
- In `UpdateQueueClassSelection`, `Env!ReserveAny` offers all admissible
  reservations. `Env!Reserve` without `Env!ReserveAny` requires
  `callerChosenReservation`, limiting the claim to the caller's root
  and entanglement choices.

| Module | Operator signatures | Non-guarantees |
| --- | --- | --- |
| `DOMHostContract` | `Start`; `Control(op)`; `Edge(op,x,p,b)`; `Create(x,k,l,v)`; `Write(op,x,k,v)`; `Surface(op,x,v,d,style,paint)`; `Allows(s,a)`; `Offer(s,a,t)` | Supply finalized, fresh identities for one container and observe only settled host.published. Exclude cleanup reads, hydration, head, portals and outside writes. |
| `DOMDispatchContract` | `Route(container, targetContainer, path, portalAncestors, bridges)`; `Handlers(wrapper)`; `AllowedAfterStop(wrapperIndex, stopWrapper, syntheticStopped)` | Supply the matched path, portal ancestry, handlers, wrapper order and stop. Exclude reentry and throws. |
| `DOMEventPriorityContract` | `Classify(kind)`; `UpdateClass(kind, ambient)` | Only isolated click, input, mousemove and image load with ambient "none". No ambient overlap, scroll, keydown, pointermove, flushing or service guarantee. |
| `FizzStreamContract` | `Initial(kind, regions, ready, openingReady)`; `Event(kind, regions)`; `Signal(kind)`; `Allows(s, e)`; `Offer(s,e,t)`; `Terminal(s)`; `Successful(s)` | Supply readiness for logical Node streams with nonthrowing renders and dependencies that can stay pending or fulfill. At pause or a post-opening abort, name the available regions with abortable retries. Abort before opening carries no regions. No byte timing or arbitrary backpressure guarantee. |
| `FabricSurfaceContract` | `Snapshot(children)`; `Replace(revisions, children, next)` | One direct child set on one Fabric surface. Publication and mount are separate. No coalescing, retry or delivery guarantee. |
| `FlightTransportContract` | `Initial(input)`; `Reserve(i)`; `Publish(i)`; `Feed(i)`; `ReadRoot`; `Demand(i)`; `Finish`; `Again`; `Alphabet`; `Offer(s,e,t)`; `View(s)`; `Complete(s)`; `Tree(s)`; `Ready(s)` | Supply independent immutable successful strong string handles in the plain and dollar subset, unique reserved IDs, complete rows once per receiver, authored order mapping, EOF after all feeds and fresh replay. Completion needs settlement, delivery, end and visible demand. No fairness or arbitrary payload guarantee. |
| `ActivityContract` | `Display(modes, shown)`; `Effects(before, modes, layout, effect)`; `Retain(before, changes, after)`; `Lifetime(previousKey, nextKey, previousToken, nextToken, retired)` | Retain covers admitted integer increments within one child lifetime. The caller supplies prior visibility, stable effects, matching parent and types, and only the tokens retired before this step. Record the outgoing token after checking a replacement.; No hidden-work deadline, Strict Mode replay or joint scheduling guarantee. |
| `MemoContract` | `CanBailOut(previous, incoming, oldRef, nextRef, hasWork)`; `Props(previous, incoming, oldRef, nextRef, hasWork, rendered, observed)` | Default comparison of enumerable own string props on a retained component. The caller supplies Object.is identity tokens, ref equality, selected work and the parent publication.; Eligibility permits a skip. No exact render count, custom comparator or joint scheduling guarantee. |
| `UseReducerContract` | `Mount(arg, lazy, calls, stored)`; `Dispatch(site, previous, actions, stored, renders, frames)` | Ordinary mount and one isolated measured batch. The caller supplies pure Initialize and Reduce operators, ordered actions and Object.is identity tokens.; No Strict Mode replay, action admission, scheduling, interruption or rebase guarantee. |
| `ChildReconcileContract` | `Event(before, requested, visible, began, ended)`; `SiblingList(xs)`; `Ordered(e)`; `Continuity(e)`; `Removal(e)`; `Allows(e)`; `Offer(e)` | Unique sibling keys and matching kinds under one retained parent. List indices used as keys identify positions. The caller supplies retirement history across nonadjacent publications. |
| `ContextContract` | `Init`; `Place(roles, contexts, parents)`; `Publish(values)`; `ReadsNearest`; `OneCommitOneValue`; `ContextsDoNotInterfere`; `ChangedValueReachesConsumers`; `UnchangedKeepsReading`; `OracleNearest(id)`; `Expected(id)` | Supply the parent map in ancestor-first order and Object.is tokens. No scheduling or provider relocation across commits. |
| `EffectsContract` | `Init`; `Place(newKinds)`; `Mount(values)`; `Update(values)`; `Passive`; `Unmount`; `MountRunsSetup`; `EqualDepsSkip`; `CleanupThenSetup` | One component with fixed hook slots and dependency tokens. Use StrictModeContract separately for replay. |
| `RefsContract` | `Init`; `Attach(instance, next)`; `Detach`; `Retarget(next)`; `ReplaceHandle(next)`; `CleanupBeforeAttach`; `HandleOnlyWhileAttached`; `DetachedNotCurrent` | One mounted instance, callback, object or imperative handle. No ordering across siblings. |
| `ErrorBoundariesContract` | `Event(kind, args)`; `Handler(path)`; `Allows(e)`; `Offer(e)`; `Fault(e)`; `Recovery(e)`; `Reset(e)` | Supply nearest-first handlers and recovered, fault or reset reports. No prediction of unhandled asynchronous errors. |
| `HydrationContract` | `Initial(regions)`; `Request(op,r)`; `Allows(s,a)`; `Change(s,a)`; `Offer(s,a,t)` | Per-region selection, reuse, replacement and delivery. No DOM equivalence or server rendering promise. |
| `RenderPhaseContract` | `Init`; `SetYield(flag)`; `Start(class, size)`; `Begin`; `Complete`; `Yield`; `Resume`; `Unwind`; `Restart(class, size)`; `Behavior(next)`; `WholeTreeOrNothing`; `RecordedWalkIsComplete`; `PausedWalkIsResumable`; `UnwoundRecordsNothing`; `SyncDoesNotYield` | Caller selects a class and supplies yield requests for a chain of work units. No lane selection, fairness or host deadline. |
| `ChildrenContract` | `Leaf(kind, value, key)`; `Collection(items)`; `Visit(child)`; `ToArray(child)`; `Only(child)` | Key paths for the bounded traversal alphabet. An empty traversal key denotes absence. No mounted state correspondence. |
| `CommitPhaseContract` | `Init`; `Begin(nodes, hasPassive)`; `Mutate`; `Layout`; `Flush`; `Behavior(step)` | One completed ordered tree and one passive obligation. The caller supplies stable node IDs. No callback completeness or scheduling guarantee. |
| `ContextPropagationContract` | `Init`; `Consistent(frame)`; `Publish(frame)` | Fixed provider ownership and successive commit ordinals. No interrupted propagation or provider movement. |
| `EffectsRefsContract` | `Init`; `Publish(id)`; `Finish`; `Behavior(step)` | One committed target and its layout window. No ref-cell identity or unspecified cleanup ordering. |
| `ExternalStoresContract` | `Init`; `Coherent(values)`; `Publish(batch)`; `Behavior(step)` | One source and identical stable getters. No heterogeneous selector equality or deferred delivery guarantee. |
| `ExternalStoreContract` | `Request(previous, current, requested)`; `Reads(current, returned)`; `NoSubscription`; `Unreadable`; `Changed(previous, current)`; `Replace(before, desired, removed, added)`; `Review(samples, retry)`; `Reading(current, returned)`; `Listening(before, desired, removed, added)`; `Checking(kind, before, current, requested)`; `Reviewing(samples, retry)`; `Idle`; `Allows(e)`; `Init`; `Offer(event)`; `Projected(snapshot, text, project(_))`; `Hydrated(shell, firstRead, live, retained, commits)` | Supply stable Object.is tokens and an explicit snapshot-to-text projection for nonidentity mappings. No subscription delivery deadline. |
| `ReconcilerContract` | `Init`; `Request(request)`; `Publication(frame, clean)`; `Layout(setups, owesPassive)`; `Passive(log)`; `Paint`; `Behavior(step)` | Safety transition contract only: places no deadline on publication (starvation is checked separately in Reconciler.tla).; Does not model Suspense, transitions, StrictMode replay, or per-hook update-queue calculation and no-op acknowledgement. |
| `RenderCommitContract` | `Init`; `Event(node, slot, kind)`; `Begin(batch)`; `Mutation(log)`; `Layout(log, hasPassive)`; `Passive(log)`; `Paint`; `Behavior(next)` | Safety transition contract only: does not guarantee that pending commits, passive effects, or paints eventually run.; Does not model fiber reconciliation, update-queue lane selection, or StrictMode development double-invocation. |
| `StrictModeContract` | `Event(dev, strict, operation, value, layout, passive, trace, replayWindow)`; `Allows(e)`; `Ordered(e)`; `Offer(e)`; `NoWindow`; `Window(reader, outcome, value)`; `Follows(prev, e)`; `LayoutWrite(written, active, parent, child)`; `Resubscribe(written, active, store, heldBefore, held, notified, follow)`; `TwoReaders(written, expected, active, values)`; `RenderWrite(initial, written, dev, values, published)` | Covers the final store value at the second setup of a development Strict Mode mount and its next publication if seen. LLP 0024 B6 checks a layout write before subscribe, an update that re-subscribes, two readers with zero or one listener during replay, and a render-phase write. Further component counts and phases stay outside both checks.; Safety observation offer only: does not guarantee that a development StrictMode replay occurs or completes. |
| `SuspenseContract` | `Content(id)`; `ShowContent(before, after, ready, identity)`; `Empty`; `Placeholder(before)`; `Event(kind, before, after, ready, identity)`; `ShowFallback(before, after)`; `Allows(e)`; `Outcome(status, expected, view, payload)` | Outcome observes a fresh pending boundary or a drained result with a handling ancestor. The caller supplies comparable payload tokens and evidence of settlement. No settlement deadline. |
| `SuspenseTransitionsContract` | `Allows(before, after, kind, complete)`; `Frame(view, identity, value, pending, input, base, optimistic, actionPending)`; `Empty`; `Init`; `Publish(after, kind, complete)` | Safety frame predicate only: places no liveness deadline on settling or completing a transition.; Does not include an update queue or a joint scheduling contract with UpdateQueueContract: cross-contract state coupling is caller-owned. |
| `TransitionsContract` | `Pending(started, unfinished, shown)`; `Deferred(kind, previous, input, initial, shown)`; `Optimistic(apply(_, _), base, changes, shown)`; `ActionStart(waiting, active, result, request, previous)`; `ActionView(outstanding, previous, result, pending, shown)`; `ActionFailure(failed, startedAnother, publishedResult)`; `Scope(callsBeforeReturn, returnsNothing, explicitlyWrapped, marked)` | Supply a pure fold over ordered optimistic changes. For joint pending and fallback observations use TransitionSchedule. No unconditional completion guarantee. |
| `UpdateQueueContract` | `Init`; `Submit(request, requestClass, prepared)`; `Publish(includedClasses, boundary, adjustments)`; `Calculate(adjustments)`; `AcknowledgeNoops(ids)`; `Behavior(step)` | Cannot detect a consumer model that silently omits Calculate or AcknowledgeNoops transitions: callers must model both or state the replacing premise.; Does not guarantee publication progress or lane-selection policy on its own, and does not couple with SuspenseTransitionsContract or StrictModeContract. |

**StrictModeContract public interface change.**
Under StrictMode field, `Event` takes an
eighth argument, `replayWindow`. Existing callers pass `SM!NoWindow`.
Use `SM!Window(reader, outcome, value)` for a changed snapshot during
mount replay. `Allows` checks the field and `Offer` also checks
`SM!Follows(prev, e)` so a seen snapshot is published by the next update.
A mount observer that omits the instance's `Window` must declare
`noReplayWindowWrites`, meaning the model assumes no store write during
that gap. An instance used only for the B6 observations `LayoutWrite`,
`Resubscribe`, `TwoReaders` or `RenderWrite` needs no mount premise. See [LLP 0024 B5](0024-strict-mode.explainer.md#b5-account-for-store-writes-between-cleanup-and-the-second-setup).

**StrictModeContract first observation.** With the instance named `SM`,
define the caller's own
`Init == observation = SM!Event(FALSE, FALSE, "unmount", 0, <<>>, <<>>, <<<<"publish", 0>>>>, SM!NoWindow)`.
The explorer's `SM!Init` is private. See [LLP 0024](0024-strict-mode.explainer.md#model)
for the instance and the neutral unmount trace.

## Standard consumer environments and class-selection module

Alongside the twenty-nine public contracts, sixteen reusable consumer modules live in `public/environments/` and are admitted by `checkPublicBoundary` via a separate `environments` allow-list in [public-contracts.mjs](../src/contracts/public-contracts.mjs). The package exports them under `@0no-co/react-tla/environments/*.tla`.

For queue traces, use `UpdateQueueClassSelection`. A direct instance of
`UpdateQueueEnvironment` in the pristine trace module triggers a
`permissiveReplayEnvironment` rejection from `replayWordTrace`
([LLP 0010 B9](0010-update-queue.explainer.md#b9)).

The following environments supply shared actions and observations.

- [CacheObservationEnvironment](0455-cache-observations.explainer.md) checks committed ref cells and bounded cache reuse, discard, restoration and comparison.
- [SchedulerEnvironment](0456-scheduler-environment.explainer.md) checks reservations, transfers, preemption, task service and conditional progress.
- [ExternalStoreEnvironment](../public/environments/ExternalStoreEnvironment.tla) checks subscription changes, refresh and review.
- [StoreBoundaryEnvironment](../public/environments/StoreBoundaryEnvironment.tla) checks drained payloads, handled failures and the write between cleanup and replay setup.
- [TransitionSchedule](../public/environments/TransitionSchedule.tla) checks joint frame observations and progress conditional on fair turns and settlement.

- [UpdateQueueEnvironment](../public/environments/UpdateQueueEnvironment.tla) — standard urgent (`Sync`) and deferred (`DeferredClasses`) scheduling environment over `UpdateQueueContract` (@ref LLP 0010#b7).
- [SuspenseEnvironment](../public/environments/SuspenseEnvironment.tla) — standard Suspense boundary environment over `SuspenseContract` (@ref LLP 0020#b6).
- [SuspenseTransitionsEnvironment](../public/environments/SuspenseTransitionsEnvironment.tla) — standard Suspense + transition environment over `SuspenseTransitionsContract` (@ref LLP 0044#b7).
- [RootEnvironment](../public/environments/RootEnvironment.tla) — standard root lifecycle environment over `ReconcilerContract` (@ref LLP 0060#b12).

For an interruptible reservation use class selection.

- [UpdateQueueClassSelection](../public/environments/UpdateQueueClassSelection.tla) — a consumer class-selection relation over `UpdateQueueContract` with explicit attempt reservation (`ReserveAny` or `Reserve`, `Abort`, `Publish`) and entanglement premises (`P1` and `P2`, @ref LLP 0010#b9 and class-selection refinement). It is not a drop-in scheduling environment. Abort a deferred-only reservation if sync becomes outstanding before publication.

## Verification

Automated checks in contract-catalogue.test.mjs ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `test/contracts/contract-catalogue.test.mjs`)
and public-contracts.test.mjs ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `test/contracts/public-contracts.test.mjs`) verify that:

- Every real `*Contract.tla` file under `public/contracts/` and `tree/` has an entry in both
  [contract-catalogue.json](../public/contract-catalogue.json)
  and the table above, with either admitted callable relations or
  `not a library interface`.
- Every listed callable relation exists as a TLA+ operator definition in its module.
- Every premise anchor resolves in its target LLP.
- Every column of the prose table agrees with `contract-catalogue.json`.
- For all twenty-nine public contracts, `operatorSignatures` and `nonGuarantees` in `contract-catalogue.json` agree with both the TLA+ operator definitions in `public/contracts/` and the exclusions and signatures table above.
- An uncatalogued contract file fails the check.

## Consumer capability index

Use the [generated operator table](../skills/react-tla/SKILL.md) to
distinguish callable relations from internal definitions. The API
inventory counts its own tracked rows. Use the following index to
locate the observation and the boundary of each claim.

| Additional environment | Checked projection and evidence | Separate caller obligation |
| --- | --- | --- |
| [StoreAttemptEnvironment](0447-store-attempt.explainer.md) | StoreAttempts and HydrationOwnership, sample, review, listeners and transfer | Selector semantics, delivery and serialization |
| [ResourceAttemptEnvironment](0448-resource-attempt.explainer.md) | ResourceAttempt, blocker, fallback and terminal observation | Retry service, handler policy and payload mapping |
| [ActionQueueEnvironment](0449-action-queue.explainer.md) | ActionQueueCheck, receipt, ordered fold and Action word | Input cut, reducer, cancellation and scheduling |
| [CommitObservationEnvironment](0451-commit-observations.explainer.md) | CommitTicket, chain log, refresh, reveal and StrictWord | Prior tree, mode flags, coordination and callback collection |
| [LifetimeEnvironment](0452-lifetime-history.explainer.md) | LifetimeHistory, tagged keys, retirement, boundary words | Normalized topology and stable application IDs |
| [HookObservationEnvironment](0453-hook-observations.explainer.md) | HookObservations, state, reducer, initializer and dispatch | Choose value, publication or body entry separately |

[Capture](0443-release-capture.guide.md) supplies a peer and observer.
[Correspondence](0450-evidence.guide.md) compares that evidence to one claim.
The [six joint profiles](0458-joint-profiles.guide.md) now admit their checked histories.
[Cache observations](0455-cache-observations.explainer.md) and
[scheduling](0456-scheduler-environment.explainer.md) require the listed premises.
Only the named renderer and transport projections below are admitted. For fixed provider ownership use ContextPropagationContract.
Use ExternalStoresContract only with a common getter and source.
EffectsRefsContract checks the ref window, CommitPhaseContract the phase
ticket. ChildrenContract observes key construction with its restricted
alphabet, including an empty string standing for absence. Supply tagged
keys for lifetime checks instead. Fault, Recovery and Reset are event
implications. Check the kind and use ErrorBoundariesContract!Allows.
