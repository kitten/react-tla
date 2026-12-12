# react-tla: plan

Revised 2026-12-01 (third version: the grilling decisions are folded in;
earlier versions are in this repo's history at `fc8a405` and `de2e377`). The
brief this plan answers is `docs/brief.md`.

## North star [NS]

Phil, verbatim: "We should also record a north star goal: (a) to formally verify react to capture bugs, (b) to be able to prove and model library behaviour that use react to be correct."

- (a) Verify React to find bugs: counterexamples that replay on real React.
- (b) Prove libraries built on React correct: React's public-contract modules
  (the interface modules at the public-API level, written without
  implementation vocabulary) must work as assumptions in a library's own
  model, so a library's properties are checked against React's contract.
  This is why contract modules are kept separate from algorithm models.

Everything below serves (a), (b) or both.

## Goal

Phil, verbatim: "react-tla for full API, interaction surfaces, e.g. with
react-native, React Flight / RSC, and most importantly, the renderers and
reconciler".

Full coverage is the target, built bottom-up: every behaviour React exposes,
through its public APIs, its renderers and its cross-runtime surfaces, gets a
prose definition (an LLP) and a TLA+ model, and real React builds are checked
against those models. The size of the reconciler is handled by decomposition,
not by narrowing scope: React's behaviour breaks down into isolated state
machines at the leaves and higher-order compositions above them, a tree of
modelled behaviour, with a refinement or composition check at every edge.

Every open question (Q1-Q27 and follow-ups) was decided on 2026-12-01; the
decisions are in `docs/decisions.md` and this plan reflects them. There are no
open questions; new ones are numbered from the next free number in `docs/decisions.md`.

Supporting material:

- `docs/brief.md`: the freestanding brief, with Phil's messages verbatim.
- `notes/lessons-from-graphql-tla-and-gqqql.md`: what graphql-tla and gqqql
  teach, with file references.
- `notes/react-sources.md`: React source anchors (file:line at
  `f732f2ad70f3`), including renderers, Fabric, Flight, hydration, and the
  docs statements usable as contract text.
- `notes/prior-art.md`: React-tRace, λreact, TLA+ trace validation,
  Quickstrom (background; React-tRace is not used, Q22).
- `notes/q2a-instrumentation.md`: how graphql-tla observes implementations,
  what 2g is, and the instrumentation spikes behind Q2a and Q2d.
- `spike/`: running evidence (see `spike/README.md`).

## Evidence so far (spike)

1. Real React can be driven step by step from outside the React repo: the
   published `react-reconciler@0.34.0` with a recording host config and
   `scheduler/unstable_mock` gives deterministic control of yields,
   priorities and microtasks, with pnpm and no React build.
2. A leaf model is cheap: the hook update queue with rebase, double-buffered
   queues and discarded renders checks in under two seconds (4,627 states at
   3 updates, 17,843 at 4), and each of its properties is caught by a planted,
   plausible bug.
3. A trace check catches a bug in real React: one line removed from the
   compiled rebase loop turns the commits `"AC"`, `"ABCD"` into `"AC"`,
   `"ABD"`, which the model rejects.
4. Checking a property the docs state against real behaviour already found a
   case needing a ruling (R-001 below): `useSyncExternalStore` tears when a
   store mutates without notifying subscribers.
5. Grey-box observation of real React works without a React build: probes
   injected by function name into the published dev and prod bundles report
   update, render and commit lanes, and the DevTools global hook exposes root
   lane sets at every commit (`notes/q2a-instrumentation.md`).

## 1. Scope: what "full coverage" covers

| Surface | Contents | Where in the tree |
|---|---|---|
| Reconciler | update queues, lanes, root scheduling, work loop (render, yield, interrupt, resume, restart), commit phases, effects, context, refs, Suspense, Activity/Offscreen, error boundaries, child reconciliation, hydration | leaves L0, compositions L1-L2 |
| Scheduler | task queue, priorities, time slicing, `shouldYield`, microtask flush of sync work | leaf L0 |
| Public `react` API | every export of `react/index.js` (hooks, components such as Suspense, Activity, StrictMode, Profiler, ViewTransition, `startTransition`, `use`, `cache`, `memo`, `lazy`, `forwardRef`, context, refs, actions) | mapped to tree nodes in the coverage table (Plan 11) |
| Renderers | host-config contracts for DOM (mutation, resources, singletons, hydration), Fabric (persistence), noop (both modes), test renderer | L3 |
| React Native interaction | Fabric commit and mount, imperative paths in the style of `setNativeProps` that write host state outside React's commit, native event priorities | L4 branch |
| Flight / RSC | server serialisation, client consumption, streaming and chunk ordering, Suspense boundaries across the wire, server actions and replies, abort | L4 branch |
| Fizz (SSR) | streaming server render, boundaries, pairing with client hydration | L4 branch (paired with hydration) |
| Dev-only behaviour | StrictMode double invocation, dev and prod build differences | leaf modifiers on the relevant nodes |

Lower priority, but not excluded: DevTools, the React Compiler's runtime
contract, view transitions and gestures, legacy roots, class components
(same update queue algorithm; added as a parity branch).

## 2. Method: forwards, then backwards

### Forwards: adopt what React does

For each node, the model starts from what React is documented, tested and
observed to do. Conformance traces from real builds (Section 5) keep the
model honest to behaviour: if a real trace is not a behaviour of the model,
either the model is wrong or React is, and the trace becomes a ruling input.

### Backwards: check the models themselves

Once a node's model accepts React's traces, it is checked against
**implementation-independent invariants**: statements about what any correct
React must do, written without React's data structures. They are checked on
the leaf models and again on every composition, because many only become
meaningful when pieces interact.

| Id | Invariant | First level where it is checkable |
|---|---|---|
| INV-RESUME | Interrupting and resuming a render (or discarding and restarting it) yields the same commit as an uninterrupted render of the same updates at the same lanes | L1 (work loop + update queue) |
| INV-UPDATES | No update is lost or applied twice across yields, discards, restarts, and commits; the final state is every update in insertion order | L0 (update queue), again at L1-L2 |
| INV-ATOMIC | A commit publishes a whole host snapshot. A discarded attempt makes no direct publication or effect calls. Mutation-window reads and later inherited render adjustments are qualified by R-072 and R-003. | L1 (render/commit), L3 (per host mode) |
| INV-EFFECTS | Mutation before layout, layout before a paint opportunity, cleanup before setup, passive batches in commit order, and child-first live traversal with parent-first cleanup inside a deleted subtree (R-073). | L1 (commit + effects) |
| INV-STARVE | Every pending update on an expiring lane eventually commits, under weak fairness of scheduler tasks and finitely many new updates; the deadline clock must advance and work must be runnable and able to complete (R-075). Non-expiring lanes are stated conditionally | L1 (lanes + scheduler + work loop) |
| INV-TEAR | Within one commit, all readers of one external store, and all consumers of one context provider, show the same version, for contract-keeping stores | L1 (uSES + work loop), L2 (context) |
| INV-HOST | Host operations are well formed: each instance created once, inserted before use, removed once, never touched after detach; persistence-mode child sets replace the container whole | L3 |
| INV-REFS | Ref attach and detach are paired, and a ref never points at a detached instance after commit | L1 (refs + commit) |
| INV-WIRE | Flight: decode(encode(v)) is equivalent to v for every serialisable value (using the mode-specific equivalence and explicit wire-loss rulings in LLP 0093), the completed decoded model, including all serviced consumer `next()` outcomes (Q63), is equal across all legal arrival orders, and with fixed render inputs the final rendered tree is equal for renderers that do not retain delivery history (Q61, R-088) | L4 (Flight) |

### Source tags

Every property and every conformance check carries one tag:

| Tag | Source | Default grading |
|---|---|---|
| `DOCUMENTED` | react.dev reference and learn pages, reactwg discussions | fails the gate |
| `TESTED` | a React test whose title states the behaviour | fails the gate |
| `COMMENTED` | an invariant stated in React source comments | fails under `--strict` |
| `OBSERVED` | what a pinned build does, with nothing stating it | INFO only |
| `DERIVED` | a model-derived, implementation-independent invariant (the INV table) | must hold on every model; a failure in models or traces needs a ruling before anything else proceeds |

### Rulings

Every backwards failure (an INV fails on a model, or a real trace that the
INV rejects) gets exactly one ruling, recorded as `R-NNN` in
`docs/support/rulings.md`.

Process:

1. **Minimise.** Take the model checker's counterexample and shrink it to
   the smallest fixture and schedule.
2. **Replay on real React.** Turn the counterexample into a harness
   scenario and run it against the pinned build (dev and prod).
3. **Classify:**

| Verdict | When | Effect |
|---|---|---|
| `MODEL-ERROR` | React does not exhibit the behaviour; the model admits something React never does (or the INV is mis-stated) | fix the model or the INV; add the counterexample as a regression fixture and a mutant |
| `CONTRACT-VIOLATION` | the scenario breaks a documented rule users must keep (impure render, a store that mutates without notifying) | the INV gains that precondition; the fixture is kept as INFO |
| `REACT-BUG` | React exhibits it, and a `DOCUMENTED` or `TESTED` source says it must not | the check stays failing and goes on the allow-list with the ruling id; an upstream report is drafted but not filed without Phil's go-ahead |
| `INTENDED` | React exhibits it, no doc or test forbids it, and intent is evident (source comment, issue or PR discussion) | the INV is qualified to match; the reading goes in `docs-gaps.md` |
| `UNDOCUMENTED` | React exhibits it, nothing states it either way | the behaviour is recorded as React's; the INV is qualified to match, the check goes on the allow-list with the ruling id, and `docs-gaps.md` records the gap |

4. **Record** the counterexample, the replay trace, the evidence, the
   verdict, who decided, and the LLP sections and TLA properties changed.

Who rules: every verdict, `REACT-BUG`, `INTENDED` and `UNDOCUMENTED`
included, is ruled during the work by whoever is building the models, with
the evidence recorded; work does not wait for Phil. Phil reviews all rulings
at the end (Q4). Filing anything upstream waits for Phil (Q23).

**R-001 (ruled `UNDOCUMENTED`, Q6): `useSyncExternalStore` with a silently
mutated store.**
The docs say that for every Transition update React calls `getSnapshot` again
before commit and restarts blocking if it changed. The implementation pushes
that check only for hooks whose snapshot (or `getSnapshot`/`subscribe`
identity) changed in the render, and only on non-blocking lanes
(`ReactFiberHooks.js:1778-1817`). A store that mutates without notifying
subscribers produces the torn commit `["0:0","1:1","2:1"]`
(`spike/trace-uses-silent.cjs`); a store that notifies does not tear
(`spike/trace-uses.cjs`). Verdict (Phil, 2026-12-01): `UNDOCUMENTED` React
behaviour. INV-TEAR is qualified to stores that notify subscribers, and a
`docs-gaps.md` entry records that the docs sentence over-states the check.

## 3. Structure: a tree of modelled behaviour

### Levels

```text
L5  API surface: every public export mapped to the nodes that define it
L4  Cross-runtime: Fizz + hydration | Flight/RSC | React Native (Fabric)
L3  Renderer integration: reconciler × host-config contract (DOM, Fabric, noop, test)
L2  Reconciler: L1 subsystems composed on one fiber tree and one root
L1  Subsystems: render/commit cycle, concurrent updates, effects+refs,
    external stores, Suspense+transitions, context propagation
L0  Leaves: isolated state machines
```

### Leaves (L0)

| Leaf | State machine | Main sources |
|---|---|---|
| `update-queue` | one hook or class queue: pending, base state, base queue, rebase, eager state, render-phase updates | `ReactFiberHooks.js:1304-1533`, `ReactFiberClassUpdateQueue.js` |
| `lanes` | root `pendingLanes`, suspended, pinged, expired, entangled; `getNextLanes`; expiration | `ReactFiberLane.js` |
| `scheduler` | task heap by priority and expiration, `shouldYield`, continuation | `scheduler/src/forks/Scheduler.js`, `SchedulerMock.js` |
| `root-schedule` | microtask scheduling of roots, sync flush | `ReactFiberRootScheduler.js` |
| `render-phase` | unit-of-work traversal over an abstract tree: begin, complete, yield, unwind | `ReactFiberWorkLoop.js:2573-3400` |
| `commit-phase` | before-mutation, mutation, layout, passive scheduling | `ReactFiberCommitWork.js`, `ReactFiberWorkLoop.js:3675-4700` |
| `effects` | per-component effect lists, deps, setup and cleanup, insertion/layout/passive kinds | `ReactFiberHooks.js:2685-2800`, commit work |
| `refs` | attach, detach, callback refs with cleanup, `useImperativeHandle` | `ReactFiberCommitEffects.js:824-860` |
| `context` | provider stack, `readContext`, propagation to consumers | `ReactFiberNewContext.js` |
| `external-store` | uSES snapshot, subscription, consistency check | `ReactFiberHooks.js:1636-1960`, `ReactFiberWorkLoop.js:1664` |
| `suspense` | throw, fallback, ping, retry, hidden content | `ReactFiberThrow.js`, `ReactFiberSuspenseComponent.js` |
| `transitions` | `startTransition`, `isPending`, async action entanglement, `useOptimistic`, `useDeferredValue`, `useActionState` | `ReactFiberHooks.js:1962-3600` |
| `activity` | hidden/visible subtrees, Offscreen lane | `ReactFiberHooks.js:1372-1380`, Activity tests |
| `error-boundaries` | capture, retry, recovery | `ReactFiberThrow.js` |
| `child-reconcile` | keyed list diff: insert, move, delete | `ReactChildFiber.js:1160` |
| `hydration` | matching server-rendered instances, mismatch recovery, selective hydration | `ReactFiberHydrationContext.js` |
| `strict-mode` | dev double render and effect cycle (a modifier applied to `render-phase` and `effects`) | `ReactFiberWorkLoop.js:5299-5360` |

### Boundary contracts for shared mutable state

React's pieces are coupled through shared mutable fields, so a composition is
only sound if every shared field has an explicit contract. Each contract
lists the field, its owner, every reader, writer and clearer (with the window
in which each may act), and the invariant that must hold outside those
windows. It exists twice: as a prose section in the composing LLP and as an
interface module in TLA+ (variables plus the actions each side may take),
used as the assumption of one side and the guarantee of the other.

Example: **fiber lanes and childLanes.**

| Role | Who | Where | Window |
|---|---|---|---|
| writer | update enqueue: sets `fiber.lanes`, adds the lane to every ancestor's `childLanes` | `ReactFiberConcurrentUpdates.js:189` | any time, including mid-render (staged until the render boundary) |
| clearer | begin work: `workInProgress.lanes = NoLanes` | `ReactFiberBeginWork.js:3983`, `:4008`, `:4115` | render phase, on the WIP fiber only |
| writer | complete work: recompute `childLanes` from children | `ReactFiberCompleteWork.js:774` | render phase, bottom-up |
| reader | lanes and work loop: bail out of subtrees with no matching lanes | begin work | render phase |
| writer/clearer | root: `markRootUpdated`, `markRootFinished` | `ReactFiberLane.js:819`, `:898` | enqueue; commit |

Invariant (to be stated and checked): outside the window between a fiber's
clear and its parent's bubble, the `childLanes` of every committed fiber
include the lane of every pending update in its subtree, and a lane leaves
`root.pendingLanes` only when every update on it has committed or been
entangled into a committed lane.

Other contracts needed early: the hook queue's `pending` list (shared by
current and WIP; written by dispatch, drained by render), root lane sets
(written by updates, pings, suspends, commits), the effect list (written in
render, consumed in commit and passive flush), and the host tree (written by
the reconciler during commit; in React Native also by imperative paths
outside commit).

### Composition checks at each step

For a node C composed of children A and B with interface module I:

1. Each child refines its own LLP contract (leaf check).
2. Each child guarantees what the other assumes through I
   (assume-guarantee discharge: a non-circular rule by default, discharging
   one side's guarantee first by induction on steps; the Abadi-Lamport
   composition theorem only where both sides depend on each other, Q8).
3. A ∧ B ∧ I refines C's contract (refinement check, as graphql-tla's
   `ExecutionConformance.tla` refines `GraphQLResponse.tla`).
4. The INV invariants that apply at C's level hold on A ∧ B ∧ I.
5. Above the leaves, children are replaced by their contracts (abstract
   models), never by their full models, so each check stays small.

### Renderer host-config contracts (L3)

The reconciler talks to a renderer only through the host config
(`react-reconciler/src/ReactFiberConfig.js` plus the capability shims
`ReactFiberConfigWithNo*.js`). Each renderer gets a contract: the grammar of
host calls the reconciler may make (for example, in mutation mode all
mutations happen between `prepareForCommit` and `resetAfterCommit`), the
state the host keeps, and the INV-HOST and INV-ATOMIC obligations.

| Renderer | Mode | Notes |
|---|---|---|
| noop (`react-noop-renderer`) | mutation and persistence | private package; React's own test host; the reference for both modes |
| test (`react-test-renderer`) | mutation (`ReactFiberConfigTestHost.js:278`) | |
| DOM (`react-dom-bindings`) | mutation (`ReactFiberConfigDOM.js:884`), resources, singletons, hydration | 7,011 lines of host config |
| Fabric (`react-native-renderer`) | persistence (`ReactFiberConfigFabric.js:477`): `cloneInstance`, `createContainerChildSet`, `appendChildToContainerChildSet`, `finalizeContainerChildren`, `replaceContainerChildren` (`:479-590`) | only `fabric.js` remains as an entry point |

### React Native branch (L4)

- **Fabric commit and mount.** React's commit produces a new immutable child
  set and swaps it in (`replaceContainerChildren`); React Native then diffs
  and mounts on its own threads. The React Native side lives in
  facebook/react-native and is modelled as an environment with its own
  contract (shadow tree revisions, mount ordering).
- **Imperative paths.** `setNativeProps`-style updates write host props
  outside React's commit. That code is not in facebook/react at this sha
  (only a test mock), so it has to be read in facebook/react-native. The
  boundary contract must say who owns a prop when both React and an
  imperative path write it, and what a later React commit does to it.
- **First step**: read facebook/react-native (Q17); nothing in this branch
  is modelled before that.
- **Event priority.** Native events map to update priorities through
  `getCurrentUpdatePriority`/`resolveUpdatePriority`
  (`ReactFiberConfigFabric.js:384-388`); this joins the `lanes` leaf.

### Flight / RSC branch (L4)

- **Server serialisation**: request, tasks, retry, abort, chunk emission
  (`ReactFlightServer.js:1051` `createRequest`, `:4621` `renderModel`,
  `:7562` `emitChunk`, `:7713` `retryTask`, `:7946` `abortTask`, `:8273`
  `startWork`, `:8357` `startFlowing`).
- **Client consumption**: response, chunk resolution and initialisation, model
  string parsing (`ReactFlightClient.js:3533` `createResponse`, `:6188`
  `processBinaryChunk`, `:6353` `processStringChunk`, `:1014`
  `resolveModelChunk`, `:1337` `initializeModelChunk`, `:3045`
  `parseModelString`, `:546` `getRoot`).
- **Streaming and Suspense**: references to chunks not yet arrived suspend on
  the client. For fixed authored inputs and outcomes, INV-WIRE requires equal
  completed decoded models across all legal arrival orders. With fixed render
  inputs it also requires equal final rendered trees when the renderer does
  not retain delivery history (Q61). Round 3 checks
  the successful strong-reference slice in
  [LLP 0093](llp/0093-flight-wire.explainer.md). Callers cannot assume
  that a shared ordinary record remains shared. Under Q53 (R-090), repeated
  successful top-level plain-array items of an object stream may lose only
  their shared identity when the authored walk has no independent ordinary
  model address for the array. Item boundaries, order, content, completion
  and all other identity comparisons still apply. Shared ArrayBuffer storage
  between typed arrays or DataViews, or between an explicit buffer and a
  view, need not survive the round trip either. In production webpack
  Node Flight, ordinary valid Dates can revive as separate objects when
  the same authored Date occupies different materialized record fields,
  dense array indices or bare successful Promise result slots.
  [R-092](docs/support/flight-date-roundtrip.md) qualifies only that
  shared-identity comparison. Kind, epoch, distinctness and aliasing
  through one retained slot still apply. These are round-trip qualifications
  only. The allowed-arrival-order requirement is unchanged.
  In production, Error values decode as generic Errors, not their authored
  content (Q54). In development, retain the Error content except for
  documented diagnostic transformations such as filtered/reconstructed
  stacks and the no-message fallback. These qualifications do not erase
  enclosing fields or ordinary Error-valued versus non-Error-valued
  distinctions. Q54 also allows omission of own enumerable
  string-keyed fields with value `undefined` on plain records (R-087),
  not removal of array positions. General decoded-model convergence and
  full-grammar round-trip remain unproved. Q62 blocks round 3 landing until
  every allowed arrival order is proved or covered by a Q60 justified bound.
  See the [schedule proof and evidence limits](docs/support/flight-wire-all-orders.md).
  Q63 counts serviced calls beyond each reader’s first rejection, including
  late calls into retained slots. The [audited rejecting X pair](llp/0130-flight-repeatable-iterator.explainer.md#b8-extra-call-service-is-schedule-sensitive-not-an-identity-loss)
  disagrees under this observation. [Q64](docs/decisions.md) allow-lists
  only that pinned React bug as a failure. [Q65](docs/decisions.md) admits
  late and prompt `pipe()` as schedules and allow-lists only the
  [audited LLP 0138 pair](llp/0138-flight-late-pipe-owed-item.explainer.md#b6-the-serviced-outcomes-differ),
  a pinned React bug on an authored item, as a failure. Round 3 still lacks Q62 coverage.
  See the [remaining gate work](docs/support/flight-wire-coverage-matrix.md#remaining-round-3-gate-work).
  Layout effects that record reveal
  order are outside the render implication, not outside decoded convergence
  (R-088). For byte streams, BYOB
  reads can split or merge chunks without changing their byte sequence.
- **Server actions**: `processReply` (`ReactFlightReplyClient.js:201`),
  `decodeAction`/`decodeFormState` (`ReactFlightActionServer.js:107`, `:163`),
  `ReactFlightReplyServer.js`; round-trip and progressive-enhancement
  (form state) properties.
- Conformance drives server and client in one Node process with controlled
  stream chunking, over one binding only (`-webpack/server.node` with an
  empty stub manifest in round 1). The npm unbundled package is only a
  security placeholder. Bundler integration is out of scope (Q18).
  See [LLP 0090](llp/0090-flight.explainer.md) for round order.

### Bound review and cleanup (Q58, Q60, Q69)

Formal guarantees use TLA+ model checking with Everystate. Use a Q60
justification when the checked bound preserves the verdict at every size.
Where no such cutoff exists, check a meaningful finite bound and record
that bound as an explicit ruling. Q69 supersedes the earlier TLAPS
requirement. Plan 12 is required and feeds the Plan 14 review.

## 4. Implementation approach

### Adopted from graphql-tla and gqqql

- tla-ts for models (TypeScript compiled to TLA+, generated files committed,
  everystate 0.4.7 as the default model checker, `REACT_TLA_ENGINE=legacy`
  for the former checker, TLC as fallback through `TLA_CHECKER`),
  hand-written TLA+ for contracts,
  interface modules, refinement and trace validation modules.
- Every model property stated from an LLP rule caught by a named, plausible
  mutant on its own (entries in the INV catalogue may be added freely,
  without a mutant, Q5); mutated React builds, generated by scripts from the
  pinned SHA and never committed (Q14), as the kit's self-test (spike part 3).
- An NDJSON adapter protocol where the kit controls every nondeterministic
  choice; reports with per-check status, level, source tag, shortest
  counterexample; committed reports per graded build (the pinned main SHA,
  grey-box; each published release, black-box).
- The gate is lenient (reports, never fails) until the update-queue POC
  (Plan 2) is complete, then strict (Q13) in gqqql's form: the kit runs
  `--strict`, the gate reads the report rather than the exit code, and passes
  only if every failing check is on `conformance/allowed.json` (id, reason,
  ruling or decided question), empty when the gate turns strict (gqqql Q40,
  LLP 0012 step 1).
- TLA beside the harness code that drives it, changed in the same change;
  each module header lists the React files it abstracts with the pinned sha.
- A gaps document after graphql-tla's `spec-gaps.md`, and upstream reports
  only with Phil's go-ahead (gqqql LLP 0004).

### LLPs in parallel with TLA

The LLP corpus is the prose specification of React's behaviour, written in
linn's structure as gqqql does (numbered `NNNN-slug.explainer.md` or
`.guide.md`, metadata block, `Active`/`Draft`/`Deferred`, `@ref LLP
NNNN#anchor`, `check-llp-refs`, no external URLs in LLPs, external evidence
in `docs/support/`).

**Pairing rule (Q9, Q10): pair rules with properties, not files with
files.** An LLP is cut by what it captures, so one LLP may describe several
tree nodes, and the TLA for one LLP may span many modules.

- An LLP is an explainer with fixed sections: `Intent and status`,
  `Behaviour` (numbered rules, one heading each, e.g. `### B3: rebased
  updates keep insertion order`), `Sources` (tag and citation per rule),
  `Boundary contract` (compositions only: the shared-state tables above),
  `Invariants` (which INV ids apply and how they read here), `Model` (the TLA
  modules and directories that state its rules), `Rulings` (R-ids affecting the node), `Verification and
  completion`.
- The node's TLA directory (`tree/<level>/<node>/`) holds the tla-ts model,
  generated `.tla`/`.cfg`, hand-written contract and interface modules,
  mutants, fixtures and the harness drive code.
- Cross-references both ways: each TLA property carries `/* @ref LLP
  NNNN#b3 */` (block comments, because tla-ts reads JSDoc tags); each LLP
  rule names the TLA property that states it.
- `pnpm run check:pairing` fails if a TLA property has no `@ref` to an LLP
  rule, if an LLP rule is neither referenced by a TLA property nor marked
  `prose-only`, or if an INV listed in an LLP is not checked by a module it
  names.
- A behaviour change updates the LLP rule and the TLA property in the same
  change; a ruling updates both and links the R-id.

- LLPs are guidance, not proofs (Q67, Q68). An LLP rule marked `prose-only`
  states no guarantee; every guarantee is a TLA property, model-checked
  under Q69. The independent full-repo review phases (Plan 12, Plan 14)
  re-sweep all earlier plans, and each plan's post-completion pass sweeps
  only its own work, for prose-only guarantees, per-cell enumeration
  that a general lemma would replace, and optional lifts that added
  no guarantee.

## 5. Conformance (forwards checks against real builds)

- **Harness**: a Node process in the react-tla repository (pnpm only). It
  loads React builds from two sources: a build of the pinned main SHA (Q1,
  Q1a), made inside a facebook/react checkout with React's own toolchain
  (yarn 1 via corepack, allowed only inside that checkout, Q2c) with the
  profiling-flag patch applied (Q2d); and unmodified published packages per
  release (Q2b). `require('scheduler')` resolved to
  `scheduler/unstable_mock` (as React's own Jest setup does,
  `scripts/jest/setupHostConfigs.js:250`); one recording host config per host
  mode (mutation, persistence), and later the real DOM host under jsdom and a
  Fabric host with a fake UIManager.
- **Protocol**: the kit mounts a fixture and controls events at a priority,
  transitions, microtask drains, yield points
  (`unstable_flushNumberOfYields`), store writes, promise resolution, time,
  and for Flight, stream chunk boundaries and order; the adapter reports
  renders, commits with the host state, effect setup and cleanup, and ref
  changes.
- **Checking**: trace validation in TLA+ (Cirstea, Kuppe and Merz, SEFM
  2024): the node's model, constrained by the trace, must have a behaviour
  that explains it; hidden state (lanes, discarded renders) stays
  nondeterministic. Precomputed allowed sets where per-case checking is too
  slow.
- **Grey-box from the start (Q2)** on the pinned main SHA. Observation, in
  order of preference (Q2a, Q2d):
  1. React's own scheduling-profiler markers (`injectProfilingHooks`,
     `ReactFiberDevToolsHook.js:211-495`: render started, yielded and
     stopped with lanes, commit lanes, update scheduled with lane, effect
     phases), re-enabled by a one-line flag patch (`enableComponentPerformanceTrack`
     off, `shared/ReactFeatureFlags.js:242-252`). They exist only where
     `__PROFILE__` is true: dev and profiling bundles, not prod
     (`scripts/rollup/build.js:439`).
  2. Probes injected by function name into the built bundles from a committed
     manifest, for what the markers do not cover and for prod builds; the
     transform fails when a named function is missing or its parameters
     changed. Probed bundles are rebuilt per run and never committed.
  3. The DevTools global hook (`__REACT_DEVTOOLS_GLOBAL_HOOK__`; no change to
     React) for root lane sets and the committed fiber tree at every commit.
  4. Further patches in `patches/` only as a last resort, each naming the
     event it exists for.
- **Event collection**: every event goes to a 2g logger in the harness with a
  harness sequence number; the kit collects with 2g's `captureEvents`; the
  TLA+ trace record types are generated from the 2g event schema
  (`2g typegen --format json`). Raw traces and per-case trace modules are
  derived per run and never committed, as in graphql-tla.
- **Black-box on releases (Q2b)**: the same contracts against unmodified npm
  builds, using only host-visible observations; hidden state stays
  nondeterministic in the trace check.

## 6. State-space strategy per level

| Level | Strategy | Bounds |
|---|---|---|
| L0 leaves | exhaustive model checking of the full model; mutants | ≤4 updates, ≤3 fibers, 2-4 symbolic lanes; measured: update queue 17,843 states at 4 updates |
| L1 subsystems | children replaced by their contracts; interface modules; symmetry sets for interchangeable components; views to drop bookkeeping variables; exhaustive where it fits, otherwise state constraints | ≤3 fibers, ≤3 updates, ≤2 commits |
| L2 reconciler | compositions of L1 contracts only; exhaustive with constraints, plus random simulation for depth (tla-ts has a simulator; CLI support UNVERIFIED) | small fixed trees |
| L3 renderers | host contract × L2 contract; host-call grammar checked on traces | per mode |
| L4 branches | own leaves (Flight server, client, wire) composed like L1; React Native modelled as an environment contract | chunk counts ≤4, ≤2 actions |
| Bound review (Q69) | Everystate checks with Q60 justified bounds or explicit checked-bound rulings | per property |

Full exhaustive runs of all levels run on a schedule; per-change runs check
changed nodes and their parents.

## 7. Project structure

```text
react-tla/
  AGENTS.md                 rules: LLPs are the prose spec; TLA pairs with LLPs;
                            contracts use no implementation vocabulary; rulings
                            recorded before proceeding; pnpm only (yarn only
                            inside the React checkout); no push, pull request,
                            merge or publish
  README.md
  llp/
    0000-boundaries.explainer.md              goal, scope, levels
    0001-project-setup.guide.md               first plan
    0002-using-llp-in-react-tla.guide.md      linn conventions, pairing rule
    0003-sources-and-rulings.explainer.md     source tags, INV catalogue, ruling process
    0004-conformance-and-verification.explainer.md  harness, protocol, gate, allow-list
    0005-composition-contracts.explainer.md   interface-module format, AG rule
    0010-update-queue.explainer.md            leaves from 0010
    0011-lanes.explainer.md ...
    0040-render-commit-cycle.explainer.md     L1 compositions from 0040
    0060-reconciler.explainer.md              L2
    0070-host-config-contracts.explainer.md   L3, one per renderer after it
    0080-fizz-hydration.explainer.md          L4
    0090-flight.explainer.md                  L4
    0100-react-native.explainer.md            L4
  docs/
    brief.md, decisions.md
    support/  react-sources.md, docs-index.md, docs-gaps.md, rulings.md,
              prior-art.md, open-questions.md (next number in docs/decisions.md), upstream drafts
  tree/
    l0/update-queue/   updateQueue.ts, UpdateQueue.tla/.cfg, UpdateQueueContract.tla,
                       TraceUpdateQueue.tla, updateQueue.mutants.mjs,
                       fixtures.json, drive.mjs, checks.mjs
    l1/render-commit/  RenderCommit.tla, Interface*.tla, ...
  harness/                  adapter, host configs (mutation, persistence), scheduler swap,
                            2g event collector
    probes/                 manifest.json (committed), transform (output gitignored)
  patches/                  the profiling-flag patch (Q2d); others only as a last resort
  react.sha                 the pinned facebook/react main SHA
  kit/                      CLI, checker wrapper, report, gate, self-test
  mutants/react/            find/replace scripts generating mutated builds (output gitignored)
  conformance/reports/, conformance/allowed.json
  scripts/                  check-llp-refs, check-pairing, check (spec runner)
  package.json, pnpm-workspace.yaml, tsconfig.json, vitest.config.ts
```

LLP numbers are grouped by level with gaps left for growth; numbers are never
reused.

## 8. Roadmap

The proof-of-concept slice stays the update queue: it is the one leaf where
all source tags agree (docs on queueing and batching, React's rebase tests,
the `ReactFiberClassUpdateQueue.js` comment, observed behaviour), the model
and a trace check already run, it has known plausible bugs, and it is the
first place two backwards invariants (INV-UPDATES, and INV-RESUME once the
work loop joins) can be exercised. Nothing found in this revision argues for
a different first slice.

| Plan | Content | Exit |
|---|---|---|
| 1. Project setup | monorepo, pnpm, tla-ts pinned, spec runner port; React checkout at the pinned main SHA built with the flag patch; probe manifest and transform; 2g collector; harness skeleton (handshake, empty root under mock scheduler) for both main and release builds; `check-llp-refs`, `check-pairing`, lenient gate, LLPs 0000-0005 | clean-clone checks pass; kit handshakes against both build sources |
| 2. POC: `update-queue` leaf | LLP 0010 + model + contract + mutants + grey-box trace validation + mutated-build self-test; first rulings file | grey-box reports for the pinned main SHA and black-box reports for React 19.3.1 committed (dev and prod each); all mutants and mutated builds rejected; gate turns strict |
| 3. Reconciler leaves | `lanes`, `scheduler`, `root-schedule`, `render-phase`, `commit-phase`, `effects`, `refs`, `context` | each leaf paired, mutated, conformance-checked |
| 4. First compositions (L1) | render/commit cycle; concurrent updates (update queue + lanes + render phase): INV-RESUME, INV-UPDATES, INV-ATOMIC, INV-EFFECTS; boundary contracts for fiber lanes, hook queue, effect list | composition checks 1-5 pass; rulings recorded |
| 5. Concurrency leaves and L1 | `external-store`, `suspense`, `transitions`, `activity`, `error-boundaries`, `strict-mode`; INV-TEAR, INV-STARVE (grey-box lanes) | R-001 already ruled (`UNDOCUMENTED`, Q6); new rulings recorded |
| 6. Reconciler (L2) | all L1 contracts on one tree and root; `child-reconcile` | L2 refinement; full INV set |
| 7. Host contracts (L3) | noop (both modes), test, DOM (mutation, resources, singletons); INV-HOST | DOM under jsdom checked |
| 8. Hydration and Fizz (L4) | `hydration` leaf, Fizz streaming, server/client pairing | |
| 9. Flight / RSC (L4) | server, client, wire leaves over one binding; streaming; server actions; INV-WIRE | |
| 10. React Native (L4) | read facebook/react-native first; Fabric persistence contract, React Native environment contract, imperative-path ownership, native event priorities | |
| 11. API coverage | every public export mapped to nodes; gaps closed or recorded | coverage table complete |
| 12. Bound review and cleanup (required, after Plan 6) | Full-repo Q68 review. Use Everystate checks with Q60 justified bounds or explicit finite-bound rulings under Q69. | Each property records its justified bound or checked-bound ruling |
| 13. Class components (after Plan 6) | parity branch: class update queue against the same contracts | |
| 14a. Core React API backlog and DOM sweep (Q56, Q72) | Core Plan 11 API gaps, legacy roots, and export inventories for `react-dom`, `react-dom/client`, `react-dom/server`, and `react-reconciler` | Named core gaps modeled or ruled and four export tables complete |
| 14b. Remaining package surfaces and bounds (Q56, Q69, Q72) | Sweep the remaining React packages at the pin, with a final Q58/Q69 audit | Each surface and checked bound has a disposition |
| 14c. Pin and release refresh (Q72) | Refresh the React pin and recheck releases | Strict gate passes with discrepancies ruled |
| 15. Optional DevTools add-on (Q57) | DevTools behavior at the existing global hook | Core contracts have no DevTools dependency |
| 16. Library-contract validation (Q72) | Verify at least two realistic downstream library patterns against public React contracts | Both models verify and any contract gaps are addressed |
| 17. Rulings review and bug triage (Q4, Q23, Q72) | Prepare a categorized rulings digest and upstream drafts | Digest and drafts ready for Phil's review |

Order (Q16): the reconciler and renderers come first because Phil named
them most important and every other branch depends on them; then Fizz with
hydration, then Flight / RSC, then React Native. Plans 12 and 13 may start
any time after Plan 6.

## 9. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| No spec: models encode current behaviour | circular verification | source tags; backwards INV checks with rulings; contracts without implementation vocabulary (React-tRace is not used, Q22) |
| Boundary contracts are wrong or incomplete | compositions check vacuously or miss interactions | contracts are themselves checked from both sides (step 2); mutants that violate a contract must be caught at the composing node |
| Circular assume-guarantee reasoning | unsound composition | a fixed non-circular rule per contract, recorded in LLP 0005 |
| Rulings made during the work turn out wrong at Phil's end review (Q4) | rework late | every ruling records its evidence and the LLP rules and TLA properties it changed, so it can be revisited cheaply |
| Internals change often (31 lanes; flags such as `enableGestureTransition` in the hook loop) | algorithm models go stale | models pin a sha; SHA bumps are deliberate changes (Q1a); header lists modelled files; a script warns when they change; the probe transform fails on renamed functions; contracts are the stable layer |
| Probes depend on function names surviving the build | inlined functions are invisible to probes (`markRootUpdated` already is) | React's own profiling markers first; patches only as a last resort |
| Feature flags and build variants (OSS, www, native, dev, prod) | results not comparable | main graded with OSS flags plus the one profiling-flag patch; releases graded unmodified; flags, patches and build kind in every report |
| React Native and Flight live partly outside facebook/react | branches depend on other repos and runtimes | model the other side as an environment contract; read facebook/react-native as the first step of Plan 10 |
| Undocumented host-config surface changes between versions | harness breaks | minimal hosts; unknown members logged (spike does this) |
| Mock scheduler differs from the browser | unrealistic schedules | contracts must hold for all schedules; jsdom and real-timing samples later |
| State explosion at L2-L4 | checks too slow | contracts instead of full children; simulation; scheduled full runs |
| everystate at 0.4.7, tla-ts at 0.0.20 | tooling churn | exact pins; `REACT_TLA_ENGINE=legacy` for the former checker; TLC fallback |

## Decisions

All open questions of the second version (Q1-Q27) and the follow-ups raised
while answering them (Q1a, Q2a-Q2d, the driver) were decided by Phil on
2026-12-01; `docs/decisions.md` lists each with its effect. There are no open
questions. New questions are numbered from the next free number in `docs/decisions.md` and kept in
`docs/support/open-questions.md` in the new repository.

Where the work happens (Q26, Q27, driver): a new private repository named
`react-tla` at `~/git/kitten/react-tla` on irnbru, seeded from
`docs/brief.md` and the LLP corpus, with project setup as its first goal. A
dedicated bot, Lane (derived from Kitt), drives it. Push, pull request, merge
and publish are hard stops for Lane; rulings are not.

## What could not be verified

- graphql-tla's development history (shallow clone; `kitten/graphql-tla`
  returned 404; the clone's remote is `JoviDeCroock/graphql-tla`).
- That no formal model of React's concurrent reconciler exists (web searches
  only).
- Where `setNativeProps` and Fabric mounting live in facebook/react-native
  (not read).
- Whether `react-server-dom-unbundled` is published to npm.
- A build of main with the profiling flag patched (Q2d) was not run: the
  markers are confirmed in source and compiled out of published builds, but
  their output on a real build is unverified, as are the React build's time
  and whether a reconciler-only build target suffices.
- Whether the tla-ts CLI exposes its simulator.
- 2g under the kit (ordering, flush on exit): read from its README, not
  exercised.
- Check times beyond the update-queue leaf; the bounds in Section 6 are
  estimates.
- The spike ran the published 19.3.1 builds while source anchors are from
  main at `f732f2ad70f3`; the compiled rebase loop has the same structure
  but the two were not diffed in full.
