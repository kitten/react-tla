# Deferred visibility, scope, list reveal and tracing markers

**Type:** Explainer
**Status:** Active
**Systems:** React client entries, DOM reconciler and WWW feature flags

## Intent and status

Check what a DOM consumer observes through four unstable exports and
which ones are available on the ordinary package.

## Behaviour

<a id="b1"></a>
### B1: Defer the subtree without hiding its host node

With WWW LegacyHidden enabled, a synchronous mount in `hidden` mode
leaves the container empty. The deferred pass inserts the div with
an empty display style. Updating to `visible` replaces its text in
the synchronous flush. Updating to `unstable-defer-without-hiding`
leaves the previous text visible through the flush, then replaces it
when deferred work runs. Neither public package exports LegacyHidden.

TLA tree/l3/private-entries/PrivateEntries.tla#LegacyVisibility

<a id="b2"></a>
### B2: Query the current scope and nearest providers

The WWW scope's all-node query returns matching buttons a then b in
tree order. First-node returns a. Removing a makes both select only b.
The scope contains the first button and excludes the containing root.
Both queries return null on no match. For a context provided at outer
and sibling, with another provider inside outer, the child values are
outer and sibling in that order. Removing the scope clears its ref.
Neither public package exports Scope.

TLA tree/l3/private-entries/PrivateEntries.tla#ScopeQueries

<a id="b3"></a>
### B3: Reveal three fresh rows with the middle row pending

Lowercase denotes content. Uppercase denotes that row's fallback.
The experimental list gives the following DOM text on the first
synchronous flush and after resolving b and rendering the rows again.

| Reveal order | Tail | Pending | Ready |
| --- | --- | --- | --- |
| forwards | omitted or hidden | a | abc |
| forwards | collapsed | aB | abc |
| forwards | visible | aBC | abc |
| backwards | hidden | a | cba |
| backwards | collapsed | Ba | cba |
| backwards | visible | CBa | cba |
| unstable_legacy-backwards | visible | ABc | abc |
| together | omitted | ABC | abc |
| independent | omitted | aBc | abc |

React 19.3.1 omits the list entry. Ordinary sibling Suspense boundaries
there give the independent result.

TLA tree/l3/private-entries/PrivateEntries.tla#RevealOrder

<a id="b4"></a>
### B4: Complete the named marker before its transition

On a fresh root with WWW transition tracing enabled, the named transition travel
mounts a marker called mark. Root callbacks report transition start,
marker complete and transition complete in that order. All carry
travel and the same start time. Both completions carry the same
end time at or after start. Marker completion carries mark. The
committed text is trace. Neither public package exports TracingMarker.

TLA tree/l3/private-entries/PrivateEntries.tla#MarkerCallbacks

## Sources

- OBSERVED B1–B4, `Source packages/react/index.fb.js:39@bd1b10d8245d`.
- OBSERVED B1, `Source packages/react-reconciler/src/ReactFiberBeginWork.js:697@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberBeginWork.js:993@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-reconciler/src/ReactFiberScope.js:114@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberScope.js:145@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react-reconciler/src/ReactFiberBeginWork.js:3422@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberCompleteWork.js:695@bd1b10d8245d`.
- OBSERVED B4, `Source packages/shared/forks/ReactFeatureFlags.www-dynamic.js:22@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberBeginWork.js:1425@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberTracingMarkerComponent.js:61@bd1b10d8245d`.

## Invariants

B1 checks immediate and deferred text and display. B2 checks result
order, containment, empty queries, provider pruning and ref cleanup.
B3 checks initial and resolved order. B4 checks callback identity,
names and time relationships. All four check public availability.

## Model

`PrivateEntries` chooses an export probe or a single scenario. Its
primary configuration covers the pinned public package and pinned
FB client with modern WWW DOM. The latter share the client internals
and WWW feature flags with transition tracing selected. The alternate
covers the public release. List traces use public packages throughout.
The profiles cover one pending row, a single deferred subtree, one
provider tree and a successful transition without suspension. They
give no timing bound, hydration rule or marker cancellation rule.

## Rulings

[R-316](#r-316) bounds the traces and [R-317](#r-317) distinguishes
the builds. [R-389](#r-389) isolates the first traced commit.

## Verification and completion

Run `react-tla check --only PrivateEntries --only PrivateEntries.alt` and
`pnpm exec vitest run tree/l3/private-entries/conformance.test.mjs`.
The runs use development and production at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1.

## R-316

Checked bound. The primary exhausts 47 states and the
alternate five. All nine mutants fail. The runs accept 32 traces
and reject 34 changes to availability, visibility, context, pending
text, callback order or marker time. Three list rows distinguish before, pending
and after. Two sibling providers and one nested provider distinguish
nearest from recursive results. No larger cutoff is inferred.

## R-317

Evidence review INTENDED. Build differences distinguishes the pinned experimental list and
pinned WWW entries from the release package. On the pin, backwards
reverses final row order while the legacy variant retains input order.
The alternate checks entry absence and uncoordinated sibling behaviour.
Only the primary receives credit for the unstable entry behaviours.

## R-389

MODEL-CORRECTION in the B4 fixture. The model starts a fresh marker scenario.
The observer installed tracing on the root used for the earlier visibility
and scope probes. The development run failed at the marker completion
because its end preceded the transition start. Waiting two animation
frames after the scope commit reproduced the failure on the pin in both
modes. Development reported start 732.669667 and end 732.103542 ms.
Production reported start 730.700667 and end 730.375083 ms.

The pin schedules two animation frames for the post-paint callback
(`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4926@bd1b10d8245d`).
With tracing callbacks installed but none pending, the work loop saves
that end time. A later passive flush can consume it
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4424@bd1b10d8245d`
and `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4830@bd1b10d8245d`).
That mixed history is outside B4. No general timing guarantee follows.

The visibility and scope probes now run without tracing. The fixture
crosses the same two frames, then creates a fresh traced root for the
marker. Both builds of the pinned WWW entry passed. Each rejects a
changed time comparison as well as a changed callback order. The
release still checks absence of the private marker.
