# Host config contracts

**Type:** Explainer
**Status:** Active
**Systems:** L3 host config boundary

## Intent and status

Specify what a renderer may assume of calls it receives and what a library
may assume of the published tree. The boundary is the supplied host config,
not the reconciler's internal work representation. The shared checks here
use noop. LLPs 0071–0073 define the renderer-specific call grammars.

## Renderer evidence

A caller supplies the inputs at the indicated observation point. Each
linked configuration names the actual model to check. For example, run
`react-tla check --only l3/dom/DOMHostLibrary.cfg` to test
the reset observation and its failing control. Each of the first five
relations has a separate scoped library premise in the linked model
section. Their callers check safety without fairness. The remaining
modules provide helper evidence only. A passing helper cannot establish a
library assumption or a joint guarantee.

| Module and scope | Exercising configuration | Host, observation and limit |
| --- | --- | --- |
| [`DOMHostContract`](0073-dom-mutation-host.explainer.md#model) | [DOMHostLibrary.cfg](../tree/l3/dom/DOMHostLibrary.cfg) | One DOM mutation container at reset. Supply finalized fresh branches. Cleanup can see intermediate writes. |
| [`DOMDispatchContract`](0308-dom-event-dispatch.explainer.md#model) | [DOMDispatchLibrary.cfg](../tree/l3/dom/events/DOMDispatchLibrary.cfg) | DOM capture and bubble with supplied wrapper paths and stops. No reentry or throwing handlers. |
| [`DOMEventPriorityContract`](0309-dom-event-priority.explainer.md#model) | [DOMEventPriorityLibrary.cfg](../tree/l3/dom/events/DOMEventPriorityLibrary.cfg) | Isolated DOM request class. Pin probes lanes and 19.3.1 observes first visible commit timing. |
| [`FizzStreamContract`](0077-fizz-streaming.explainer.md#model) | [FizzStreamLibrary.cfg](../tree/l4/fizz/FizzStreamLibrary.cfg) | Node logical output from opening through terminal disposition. No byte timing. |
| [`FabricSurfaceContract`](0301-fabric-persistence.explainer.md#model) | [FabricSurfaceLibrary.cfg](../tree/l4/fabric/FabricSurfaceLibrary.cfg) | One surface at direct-child publication. Mount is a separate observation. |
| [`HostConfigContract`](0070-host-config-contracts.explainer.md#model) | [ReconcilerHostBridge.cfg](../tree/l3/host-config/ReconcilerHostBridge.cfg) | Abstract mutation or persistence tokens at reset. A concrete host mapping is still required. |
| [`DOMResourcesContract`](0074-dom-resources.explainer.md#model) | [DOMResourcesCaller.cfg](../tree/l3/dom/DOMResourcesCaller.cfg) | DOM head after layout. Public output cannot reveal shared cache ownership counts. |
| [`DOMSingletonsContract`](0075-dom-singletons.explainer.md#model) | [DOMSingletonsCaller.cfg](../tree/l3/dom/DOMSingletonsCaller.cfg) | Existing document nodes at layout. No general retirement or attribute interleaving proof. |
| [`DOMListenerContract`](0306-dom-event-listeners.explainer.md#model) | [DOMListenersCaller.cfg](../tree/l3/dom/events/DOMListenersCaller.cfg) | DOM listener installation. No repeat mount, unmount or logical delivery proof. |
| [`DOMPluginContract`](0307-dom-event-plugins.explainer.md#model) | [DOMPlugins.cfg](../tree/l3/dom/events/DOMPlugins.cfg) | DOM single-wrapper extraction. Tracking history and routing require a separate caller. |
| [`DOMHydrationEventContract`](0310-dom-event-hydration.explainer.md#model) | [DOMHydrationEventsCaller.cfg](../tree/l3/dom/events/DOMHydrationEventsCaller.cfg) | One retained DOM blocker at notification. Compare the browser bridge below before relying on timing. |
| [`NoopContract`](0071-noop-host.explainer.md#model) | [NoopCaller.cfg](../tree/l3/noop/NoopCaller.cfg) | Private test host at reset, including persistent clones. No standalone release renderer. |
| [`TestHostContract`](0072-test-renderer-host.explainer.md#model) | [TestHostCaller.cfg](../tree/l3/test/TestHostCaller.cfg) | Mutation test host and filtered JSON. Private reset reads and wrapper identity remain separate. |
| [`FabricEventContract`](0304-fabric-update-priorities.explainer.md#model) | [FabricEventLaneCaller.cfg](../tree/l4/fabric/FabricEventLaneCaller.cfg) | Native request at dispatch under the supplied priority policy. No combined target loss and coalescing replay. |
| [`FabricPropContract`](0303-fabric-imperative-props.explainer.md#model) | [FabricPropCaller.cfg](../tree/l4/fabric/FabricPropCaller.cfg) | Native holder inferred from mounted testID. No runtime evidence for all intervening writes. |
| [`FabricQueueContract`](0305-fabric-event-delivery.explainer.md#model) | [FabricEventQueueCaller.cfg](../tree/l4/fabric/FabricEventQueueCaller.cfg) | Native callback order after batch detachment. Arrivals during drain lack runtime correspondence. |
| [`FizzHydrationContract`](0080-fizz-hydration.explainer.md#model) | [FizzHydrationCaller.cfg](../tree/l4/fizz-hydration/FizzHydrationCaller.cfg) | Node output to DOM attachment. Requires ordered receipts and supplied mismatches. No arbitrary pause or arrival schedule. |
| [`FlightServerContract`](0091-flight-server.explainer.md#model) | [FlightServerCaller.cfg](../tree/l4/flight-server/FlightServerCaller.cfg) | Node producer publication. Abort and backpressure remain separate. |
| [`FlightClientContract`](0092-flight-client.explainer.md#model) | [FlightClientCaller.cfg](../tree/l4/flight-client/FlightClientCaller.cfg) | Node consumer after delivery. Parser state and partial closure stay private. |
| [`FlightWireContract`](0093-flight-wire.explainer.md#model) | [FlightWireCaller.cfg](../tree/l4/flight-wire/FlightWireCaller.cfg) | Logical Node rows at completion. Use the scoped transport interface for library assumptions. |
| [`RootScheduleContract`](0013-root-schedule.explainer.md#model) | [RootScheduleRefinement.cfg](../tree/l0/root-schedule/RootScheduleRefinement.cfg) | Root callback selection. Experimental gesture and cutoff flags differ by build. |
| [`SchedulerContract`](0012-scheduler.explainer.md#model) | [SchedulerLibrary.cfg](../tree/l0/scheduler/SchedulerLibrary.cfg) | Task order at supplied host times. Use SchedulerEnvironment for assumptions. No arbitrary service. |
| [`ConcurrentUpdatesContract`](0041-concurrent-updates.explainer.md#model) | [ConcurrentUpdates.cfg](../tree/l1/concurrent-updates/ConcurrentUpdates.cfg) | Abstract submissions through publication. Actual lanes need an independent mapping. |
| [`StarvationContract`](0046-lanes-scheduler-work-loop.explainer.md#model) | [LanesSchedulerWorkLoop.cfg](../tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.cfg) | Root work at service opportunities. Progress requires service, arrival and settlement premises. |
| [`ScheduleReductionContract`](0105-schedule-reduction.explainer.md#model) | [ScheduleReductionContract.cfg](../tree/l4/schedule-reduction/ScheduleReductionContract.cfg) | Finite dependency graph under a fan-in budget. Real events require a separate reduction argument. |

For a retained mouse event, compare the
[paired bridge](../tree/l3/browser-host/DOMReplayBridge.cfg) and its
[alternate](../tree/l3/browser-host/DOMReplayBridge.alt.cfg) with
[the layout and replay observations](0417-browser-events.explainer.md#b2).
The pin delivers before the layout microtask and 19.3.1 after it in the
measured browser cases. A layout callback alone cannot stand in for the
unblock notification. For native rendering, start with
[Fabric capabilities](0424-fabric-compat.explainer.md#fabric-capabilities).

## Behaviour

### B1: The commit window gates edits to the live tree

The host starts closed. Preparing a commit opens the window and reset closes
it. Constructing an unpublished tree or a persistence candidate is not a
live edit. Mutation hosts may change live edges and payloads only in the
window. Persistence hosts prepare candidates without editing the live tree
and swap a whole candidate in the window. Abandoning an attempt does not
edit the live tree or publish a snapshot. The host may keep detached
construction data invisible to a published-tree reader.

TLA tree/l3/noop/NoopContract.tla#Window

### B2: Publish the whole settled tree

The host keeps ordered live edges and values, and a separate stable published
snapshot. Reset publishes the entire resulting tree, including an empty
tree. The snapshot has values and topology, not mutable references.
The stable view and the raw tree agree outside the window. R-072 permits a
raw read during mutation cleanup to see an intermediate tree. It does not
permit partial publication. Effect delivery itself is checked at L1/L2,
not inferred from this host-only state machine.

TLA tree/l3/noop/NoopContract.tla#Settled

### B3: Capability and lifetime boundaries

Prose-only shared vocabulary. Select the renderer's capabilities first.
Unsupported mutation or persistence calls are not a fallback. For
INV-HOST, a new object receives a fresh identity. Detached construction
may assemble children before their subtree first becomes live. Live
operations require an insertion into that tree. Same-parent moves do not
detach a subtree. Removal that ends an object lifetime retires the
identity, and subsequent live operations cannot use it. Absence from a
published persistence tree need not end a lifetime. A persistence child set is a tree
candidate, not a list of incremental splice instructions. Concrete
lifetimes and grammar are checked in LLP 0071.

### B4: Shared L3/L4 host-config contract

`HostConfigContract.tla` packages the shared L3/L4 host-config state machine
across mutation and persistence renderers without altering `NoopContract`,
`TestHostContract`, `DOMHostContract`, or `FabricSurfaceContract`. Outside the
commit window (`~open`), detached creation, persistence candidate sealing, and
candidate discard never edit live edges or the published snapshot; inside the
window (`open`), mutation mode admits live edits and persistence mode admits
whole-tree replacement of a sealed candidate; `reset` closes the window and
publishes the whole resulting snapshot; removed identities retire monotonically
and never reappear as live roots.

Checked profiles:
- `HostConfigContract.cfg` (`Modes = {"mutation", "persistence"}`, `Objects = {"a", "b"}`, `Values = {"x"}`, `MaxCalls = 4`): 246 generated, 110 distinct states.
- `HostConfigContract.alt.cfg` (`Modes = {"mutation", "persistence"}`, `Objects = {"a", "b"}`, `Values = {"x", "y"}`, `MaxCalls = 5`): 1,097 generated, 419 distinct states.

TLA tree/l3/host-config/HostConfigContract.tla#Window
TLA tree/l3/host-config/HostConfigContract.tla#Settled
TLA tree/l3/host-config/HostConfigContract.tla#CapabilityBoundary
TLA tree/l3/host-config/HostConfigContract.tla#Lifetime

### B5: Reconciler-to-host bridge across mutation and persistence renderers

`ReconcilerHostBridge.tla` connects L2 `ReconcilerContract` and L1
`RenderCommitContract` to `HostConfigContract` and the concrete renderer
contracts (`NoopContract`, `TestHostContract`, and `DOMHostContract` in mutation
mode; `NoopContract` and `FabricSurfaceContract` in persistence mode). Fresh
host objects are created (and finalized in DOM or assembled/sealed/optionally
discarded in persistence) outside the commit window; `Begin` opens the commit
window on every active host (`host.open = (window = "mutation")`); mutation
edits or persistence whole-tree replacement run inside the window; `Publication`
and `reset` close the window together so the settled published root tokens and
retired token sets agree exactly between `ReconcilerContract` and every active
host contract before `Layout` and `Paint`. At a closed window each visible
key supplies the host and Noop value and, in mutation mode, the Test value
and DOM direct text. Each persistence replacement adds one Fabric revision.
The bridge records its mount at reset, including empty and repeated trees.
This fixture chooses one mount per reset. The general Fabric contract
permits separate mount observations.

Checked profiles:
- `ReconcilerHostBridge.cfg` (`Mode = "mutation"`, `MaxCommits = 2`): 321 generated, 269 distinct states.
- `ReconcilerHostBridge.alt.cfg` (`Mode = "persistence"`, `MaxCommits = 2`): 843 generated, 641 distinct states.

The Test and DOM hosts also start pristine, with no Fabric history,
pending request or spent discard. A detached Test node at initialization
previously survived every check without changing either graph count.

The bridge accepts one outstanding request. The ticket carries that
request's tokens and the next publication number. At reset, the commit
count and both frame numbers agree, the applied indices are exactly the
completed prefix and the screen carries the visible token sequence.

Each request introduces at most two new tokens. The pool therefore
reserves two distinct names per allowed commit. The next generation
counts the union of retired, visible and prepared names exactly once.
A fixed pool of six names ran out on the fifth request when alternating
the two-child tree and the alternate single child, starting with two.

The four inputs use distinct contexts. They cover the empty tree,
a single item, a change of type at the same key and insertion before
the retained item. The check verifies these shapes independently of
the generator before testing that each can start host preparation. Allocation, DOM
finalization and persistence set construction can advance to a ready
candidate, which can open a commit. A ready persistence candidate
can also be discarded once before publication. Each submission starts with
the choice unused. Only discarding a ready candidate may consume it.
Rebuilding that request must not reopen the discard choice.

An open host commit can remove or insert the next child, replace the
persistence set, or publish the completed ticket. Layout can then
finish. Every request must append the selected input and set its target.
Allocation and DOM finalization each reduce their own remaining work by
one. Persistence checks the builder stage, each appended token, both sealed
sets and the discard reset. An idle, unpainted publication can paint even
when another request has started preparation. A stutter cannot discharge
any of these steps. The check establishes enabledness. Eventual service requires a
scheduling premise.

TLA tree/l3/host-config/ReconcilerHostBridge.tla#WindowAligned
TLA tree/l3/host-config/ReconcilerHostBridge.tla#PublicationEnabled
TLA tree/l3/host-config/ReconcilerHostBridge.tla#PublishedTreeMatchesReconciler
TLA tree/l3/host-config/ReconcilerHostBridge.tla#RetiredTokensAgree
TLA tree/l3/host-config/ReconcilerHostBridge.tla#RefinesReconcilerAndHostContracts

## Sources

- `Source packages/react-reconciler/src/ReactFiberConfig.js:12@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberConfigWithNoMutation.js:21@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberConfigWithNoPersistence.js:21@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCommitWork.js:354@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3988@f732f2ad70f3`

## Invariants

- INV-ATOMIC window TLA tree/l3/noop/NoopContract.tla#Window
- INV-ATOMIC settled snapshot TLA tree/l3/noop/NoopContract.tla#Settled
- INV-ATOMIC host config window TLA tree/l3/host-config/HostConfigContract.tla#Window
- INV-ATOMIC host config settled snapshot TLA tree/l3/host-config/HostConfigContract.tla#Settled
- INV-HOST host config capability boundary TLA tree/l3/host-config/HostConfigContract.tla#CapabilityBoundary
- INV-HOST host config lifetime TLA tree/l3/host-config/HostConfigContract.tla#Lifetime
- INV-ATOMIC reconciler host window alignment TLA tree/l3/host-config/ReconcilerHostBridge.tla#WindowAligned
- INV-ATOMIC reconciler host published tree TLA tree/l3/host-config/ReconcilerHostBridge.tla#PublishedTreeMatchesReconciler
- INV-HOST reconciler host retirement agreement TLA tree/l3/host-config/ReconcilerHostBridge.tla#RetiredTokensAgree

## Model

L3 checks the shared rules against the noop machine. Test renderer and DOM
check the same publication boundary with their own mutation grammars and
projections in LLPs 0072 and 0073.

A library that promises a settled tree can use the contract's `published`
value at reset or at a closed boundary. A library that reads during a
mutation cleanup must account for the raw tree under R-072. The host
checker does not establish when a particular library callback executes.

To compare a rewrite at this boundary, fix the host capability and map
each implementation's object identities consistently through moves,
clones and removals. Match projected calls with `Offer` from `Start` and
compare ordered raw views at the observed calls and settled snapshots at
reset. Include allocation, retirement and pending child-set state in the
mapping wherever they determine whether a later call is legal. Two runs
can share an end tree while disagreeing about an intermediate publication
or which identities remain usable. The checked fixture words establish
conformance for those observations under R-129. A general refinement
needs a step simulation over the rewrite's supported inputs.

## Rulings

R-072 qualifies mutation-window reads. R-003 remains the L1 qualification
for later inherited adjustments, not a direct publication by the
discarded attempt. No new ruling.

## Verification and completion

The noop explorers check the window and settled snapshot together. The named
mutants `write-live-value-before-prepare` and
`reset-publishes-old-snapshot` violate them respectively. See LLP 0071
for concrete conformance, including the cleanup and superseded attempt.
LLPs 0071–0073 give the exact explorer settings and direct caller words.
The [bound audit](0487-conformance-results.explainer.md#bound-audit) records their
profile evidence under R-127 and the separate finite replay evidence
under R-129.

<!-- Ruling records -->

## R-139

The coverage audit limits the renderer export correspondence in the four
[export tables](../tree/l5/api-coverage/renderer-api-coverage.md) to the
specified contract projections. Build markers, factory interop
markers and private internals carry no library contract. Client and
SSR entry modules reject the react-server condition at the pin.
The source and NPM wrapper names agree for each Node, browser,
edge and Bun server entry. The installed pin fixture builds the
modern Node SSR bundle. Other transports, legacy serialization
and the public SSR option surface are outside Fizz's checked stream
and hydration profiles.

DOM resource ownership does not specify each resource hint's
normalization, deduplication, or environment dispatch. Existing event
and host models cover portal routing, hydration and priorities at their
recorded bounds. The public root/container validators, portal record
construction, DOM wrapper error behavior, and imperative reset and
status APIs have additional unchecked inputs. See
`ReactDOMFloat.js`, `ReactDOMFlushSync.js`, `ReactDOMRoot.js`,
`ReactDOMFormActions.js` and `ReactDOMClientFB.js`.

The returned reconciler interface is host-config dependent.
LLPs 0013, 0040, 0060, 0073 and 0076 capture the stated
schedule, publication and hydration projections. The original audit
identified host lookup and selector semantics, build/debug hooks,
error logger callbacks, host transition admission beyond the action
contract, and the root factory and scheduling wrapper details
listed in the table. Inspect `ReactFiberReconciler.js`,
`ReactTestSelectors.js` and `ReactFiberErrorLogger.js` at the pin.
The additional bounds are LLP 0401 for resource hints, 0402 for
selectors, 0406–0409 for factories, DOM entries, forms and priority
scopes, 0414–0415 for hydration, reflection and FB wrappers, and
0420–0423 for server platforms. Each row in the export tables links
the applicable rule. The original profiles retain their own bounds.
