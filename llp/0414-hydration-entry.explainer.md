# Direct hydration calls and reconciler reflection

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, hydration and mutation host

## Intent and status

A renderer may supply a Fiber to a hydration entry or reflection helper.
These observations narrow [R-139](0070-host-config-contracts.explainer.md#r-139)
at the [R-248](#r-248) bounds. The hydration fixture observes the time of
host reuse, the Scheduler priority during that reuse and the subsequent
root callback or boundary commit. The priority numbers below use the
Scheduler scale. [B4](#b4-read-the-reconciler-constants) gives the
separate event priority inputs.

## Behaviour

<a id="b1"></a>
### B1: Raise a boundary above idle work

A ready Suspense or Activity marker hydrates at idle priority 5 on a
scheduler drain without an explicit request. Calling
`attemptContinuousHydration` changes that to normal priority 3.
A root still waiting for its first render keeps its original scheduled
work. A hydrated host receives no further hydration.

TLA tree/l3/hydration-entry/HydrationEntry.tla#ContinuousCall

<a id="b2"></a>
### B2: Use the current update priority

`attemptHydrationAtCurrentPriority` returns before host reuse. For
either boundary a discrete call hydrates at the microtask drain.
Continuous, default and idle calls wait for the scheduler, at priorities
2, 3 and 5 respectively. Neither a host nor a root shows a change from
the no-call control.

TLA tree/l3/hydration-entry/HydrationEntry.tla#CurrentCall

<a id="b3"></a>
### B3: Flush a dehydrated root or ready boundary

`attemptSynchronousHydration` on the root flushes its first render
before returning. With a boundary present this first render claims the
marker and runs the root callback. Calling the same method on that
boundary hydrates the item and commits the boundary before returning.
An already hydrated host sees no second hydration.

TLA tree/l3/hydration-entry/HydrationEntry.tla#SynchronousCall

<a id="b4"></a>
### B4: Read the reconciler constants

`react-reconciler/constants` assigns 0 and 1 to LegacyRoot and
ConcurrentRoot respectively. No, discrete, continuous, default and idle
event priorities are 0, 2, 8, 32 and 268435456.

TLA tree/l3/hydration-entry/ReflectionEntry.tla#Constants

<a id="b5"></a>
### B5: Resolve the current branch

From the original local host handle, `findCurrentFiberUsingSlowPath`
returns that handle at mount and a different handle at revision two.
The adapter follows the mounted tree from the root independently at
both revisions. Each resolved Fragment and local host must be the
exact handle on this path. An earlier Fragment or a detached copy of
the local handle can preserve every label and containment result.
Before translating a host Fiber to a label, the adapter checks its
membership in the committed branch and the identity of its host node.
The index is rebuilt after each publication, including portal children.
The resolved handle is its own nearest mounted Fiber. Its Fragment
contains it and excludes the preceding sibling. The first host is
portaled. Skipping portals selects the local child instead. After
removal nearest mounted is null and current lookup throws.

TLA tree/l3/hydration-entry/ReflectionEntry.tla#CurrentTree

<a id="b6"></a>
### B6: Visit Fragment hosts and text

The shallow traversal visits the portal child, local host and tail
text in order. Deep traversal adds the local host's text before the
tail. Returning true at the local host stops there. The nearest host
parent of the Fragment is the surrounding box. Only the portal child
has the remote target. The pinned root container helper resolves the
original host container from that child.

TLA tree/l3/hydration-entry/ReflectionEntry.tla#FragmentTraversal

<a id="b7"></a>
### B7: Interpret sibling order and containment

The Fragment's host siblings are before and after. Searching forward
from before, the Fragment, and after gives portal, after and null.
The inside text and after share the box ancestor. With before as the
first argument, the second host after is following, and reversing the
arguments makes the second host preceding. Fragment membership holds
for the inside text only. The inverse helper gives a different result
for after under [R-250](#r-250).

TLA tree/l3/hydration-entry/ReflectionEntry.tla#FragmentOrder

## Sources

- OBSERVED B1–B3, `Source packages/react-reconciler/src/ReactFiberReconciler.js:525@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberReconciler.js:541@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberReconciler.js:477@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberLane.js:1144@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-reconciler/src/ReactReconcilerConstants.js:13@bd1b10d8245d`.
- OBSERVED B5–B7, `Source packages/react-reconciler/src/ReactFiberTreeReflection.js:35@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberTreeReflection.js:116@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberTreeReflection.js:261@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberTreeReflection.js:349@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberTreeReflection.js:442@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberTreeReflection.js:490@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberTreeReflection.js:624@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberTreeReflection.js:645@bd1b10d8245d`.

## Invariants

HydrationEntry checks each delivery point and its ordered host log.
The input matrix requires each call with its allowed event priorities on
all four targets. Each call must satisfy the actual initial predicate
with its expected pre-call log. Reflection must admit both builds
before the first observation, even if the start helper still allows
a build that the enclosing predicate filters out. Each word keeps the same method, target and priority
through return, the microtask checkpoint and the final drain. Swapping
the Activity and Suspense markers used to preserve all 112 states and
their event logs. The transition check rejects that edit.
The model checks both marker types independently of the event generator.
Treating Activity as a host for just the continuous or current-priority
method also preserved 112 states because the old checks used the same
classification as the generator. The expected logs use public method
names directly. Swapping the synchronous and continuous aliases in
the generator used to exchange their expected logs too, preserving
all 112 states.
ReflectionEntry checks the constants, current branch, traversals and
relative positions. The same build must supply every observation in order
through removal. Changing builds after the update or replacing removal
with an unrecognized phase previously passed at 14 states. The adapter also checks the marker getters, timeout
predicate, host identity, callback arguments and container accessors.

## Model

The custom mutation host supplies the actual handles received in its
hydration and creation callbacks. The root's current handle and the
local child's parent supply the two enclosing inputs. No internal
scheduler events enter the trace. The pinned reflection JS entry is
bundled from the checked source with Flow types removed. Release uses
the installed reflection entry directly.

## Rulings

The driver records R-248–R-250.
The pin is `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. React 19.3.1
uses reconciler 0.34.0. Both run in development and production.

## Verification and completion

Run `react-tla check --only HydrationEntry --only ReflectionEntry` and
`pnpm exec vitest run tree/l3/hydration-entry/entry.test.mjs`.
Each source and mode accepts 28 hydration traces and one reflection
trace and rejects nine alterations. Two controls add a second start
after a hydration return or after reflection removal while retaining every
required start. Eighteen mutants violate their named
properties, including deferring the synchronous root and retaining
the previous branch. The reflection controls in
`test/checker/replay-endpoints.test.mjs` substitute a stale Fragment
and a copied local host at the second revision. Four more copy the
results of host, portal-skipping, parent and sibling lookups.

## R-248

Checked bound. HydrationEntry exhausts 112 states for four targets
and seven calls or controls per target. The single item and both kinds
of marker are ready. Blocked retries, lanes and arbitrary event streams
remain outside this check. ReflectionEntry exhausts 14 states for one
keyed Fragment with a portal, host and text through one update and removal.

## R-249

Observation boundary. B6, `FragmentTraversal`. Both pinned modes expose
`getFragmentRootContainerInfo`. Both release modes omit it. The release
control uses the common parent, portal and root accessors on the same
tree and checks absence of the extra export.

## R-250

REACT-BUG. B7, `FragmentOrder`. For one Fragment inside a box and
a sibling following that Fragment, `isFragmentContainedByFiber` returns
true for either box or sibling as the second argument. The function at
line 624 walks toward the Fragment's own host parent and ignores the
second argument. All four runs agree. The separate
`isFiberContainedByFragment` correctly excludes the sibling.

The sole caller at ReactFiberConfigDOM.js:3733 validates physical
containment for a nonempty Fragment. Ordinary siblings bypass this
branch. Portal the Fragment from one sibling into a managed target
under another. Comparing the Fragment with the target's parent returns
10 (contains and preceding), just like the shared ancestor, despite
the React-tree disagreement. The origin returns 32. Lines 3693–3707
require the implementation-specific bit for such disagreements.
Both React DOM builds reproduce this through `compareDocumentPosition`
in both modes. In the checkout run
`NODE_ENV=production pnpm exec node conformance/observations/store-seal/dom-witnesses.mjs main`,
then repeat with `release` and both development variants.
