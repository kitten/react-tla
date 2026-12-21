# Child lifetimes and keyed Suspense replacement

**Type:** Explainer
**Status:** Active
**Systems:** Client reconciliation, Suspense, Activity and portals

## Intent and status

A lifetime is the identity of one mounted component's state. The probes
read a token allocated by a state initializer. Reusing the token means
the same state survived, even when the parent, props or visibility
changed. These claims concern the specified settled observations at
the pin and React 19.3.1. They exclude arbitrary nesting, timing,
Fast Refresh and the experimental [optimistic key](0410-element-inputs.explainer.md#b3).

## Choosing the observation

Start with the [parent lifetime](#b3), then match by unique explicit
[key or unkeyed slot](#b1) under that parent and compare the
[resolved type](#b2). Positions count holes in arrays. A stable key can
follow a move within one sibling list but cannot transfer state to a
different parent. For [keyed Suspense](#b8), track the replacement and
reject the old wake. [History](0452-lifetime-history.explainer.md#b2),
[interrupted wakes](0452-lifetime-history.explainer.md#b3) and
[application IDs](0452-lifetime-history.explainer.md#b4) need separate mappings.

### Compare hook bailouts

Within a retained lifetime, Object.is equates NaN with itself and
distinguishes signed zeros. The comparison site matters.

| Observation | Checked consequence |
| --- | --- |
| [useState](0332-usestate-bailout.explainer.md#b1) | A clear lane allows an eager equal-state return. Pending work can enter render. |
| [useReducer](0333-usereducer-bailout.explainer.md#b1) | The clear-lane dispatch enters render before comparing the reduced value. |
| [useDeferredValue](0334-usedeferredvalue-objectis.explainer.md#b1) | An equal urgent input needs no background publication. |
| [useOptimistic](0335-useoptimistic-passthrough.explainer.md#b2) | An identity action rebases onto the current passthrough. A pending replacement has its own result. |
| [useContext](0336-context-objectis.explainer.md#b1) | An equal provider value preserves the reading in the isolated consumer. |

These checks distinguish dispatch, body entry and visible publication.
They supply no global render count or cutoff for arbitrary nesting.

## Behaviour

<a id="b1"></a>
### B1: Match siblings inside one retained parent

A unique explicit key selects a sibling across moves. An unkeyed array
child uses its slot, including positions occupied by holes. Swapping
same-type unkeyed rows keeps each slot's state. A front insertion can
therefore give the inserted row the old first row's state. Among mixed
siblings an explicit key still moves independently of the unkeyed slots.
A removed child loses its state even when the same key returns later.
The empty string is an explicit key.

A bare single element scans to the first equal key and then tests its
type. For an unkeyed counter C, changing `[null, C]` to the explicit
array `[C]` resets it. Changing `[null, C]` to bare `C` keeps it. An
incompatible first null-key match ends the search even if a later
sibling has the right type.

TLA tree/l2/reconciler/ChildLifetime.tla#SlotContinuity
TLA tree/l2/reconciler/ChildLifetime.tla#ArrayAgreement

<a id="b2"></a>
### B2: Test the matched element's type

A different ordinary function remounts at the same key or slot.
Changing a direct function to a synchronous lazy wrapper resolving
to that function keeps the original element type and state. Changing
back in that sequence also keeps state. Mounting the lazy wrapper
first and then switching to the direct function resets state.
A stable memo wrapper keeps state. A distinct memo wrapper around
the same function starts a new lifetime. This check concerns wrapper
identity. [LLP 0317](0317-memoization.explainer.md) treats prop comparison.

TLA tree/l2/reconciler/ChildLifetime.tla#TypeContinuity

<a id="b3"></a>
### B3: Preserve the parent lifetime first

Moving a child between two retained parents starts a new lifetime,
even for the same child key and type. Reordering the keyed parents
moves their descendants with them. Changing an ancestor key or type
retires the descendant in the checked two-level tree.

TLA tree/l2/reconciler/ChildLifetime.tla#ParentContinuity

<a id="b4"></a>
### B4: Track state below Fragment groups

One top-level Fragment with neither key nor ref is transparent.
A second wrapper leaves a group in the checked nested pair. Adding
that group or a keyed or ref-bearing Fragment around a direct child
resets the descendant. Keeping the group preserves compatible
descendants. Changing its key remounts them, including in the mixed
sibling example. A Fragment keyed by the empty string forms a group.

TLA tree/l2/reconciler/ChildLifetime.tla#FragmentContinuity

<a id="b5"></a>
### B5: Replace an Activity by key

A fixed child keeps state when the Activity hides and reveals it.
Replacing the Activity key resets state even when the replacement
happens while hidden. The replay includes hidden primary tokens.

TLA tree/l2/reconciler/ChildLifetime.tla#ActivityContinuity

<a id="b6"></a>
### B6: Keep a portal's target and key

With a fixed portal implementation, retaining the owner, target,
portal key and child keeps its state. Changing the target or the
portal key remounts it. The DOM case hydrates matching owner markup,
checks that the original host node survives, then inserts the portal
on the client. Replacing that owner's key also replaces the portal
child even at the same target and portal key. Hydration of a portal
from server markup and interrupted hydration remain outside this case.

TLA tree/l2/reconciler/ChildLifetime.tla#PortalContinuity

<a id="b7"></a>
### B7: Reject duplicate explicit sibling keys

The replay requires a duplicate-key warning in development and its
absence in production. It grades no descendant state for this input.
The model rejects the request before matching. Continuing from a React
commit containing duplicates is outside the supported domain.

TLA tree/l2/reconciler/ChildLifetime.tla#DuplicatePolicy

<a id="b8"></a>
### B8: Start a new Suspense lifetime on key replacement

A ready replacement starts a new primary lifetime. Returning to an old
key does not restore its state. An urgent suspension at the same key
shows fallback while retaining a mounted primary invisibly. Before a
first reveal the fallback holds no primary state.

With a transition, the checked blocked update to the already revealed
boundary keeps showing its prior primary. A new key starts from an empty
boundary and can show fallback during that transition. In both urgent
and transition replacements the old primary is retired. The new
primary mounts fresh on reveal. A wakeup belongs to its originating
request. A late wakeup cannot reveal retired content, even when a
later request has reused the old key.

TLA tree/l2/reconciler/ChildLifetimeSuspense.tla#ContractAgreement
TLA tree/l2/reconciler/ChildLifetimeSuspense.tla#RetireReplacement
TLA tree/l2/reconciler/ChildLifetimeSuspense.tla#WakeIsolation

## Boundary contract

`LifetimeMatch!Origin` supplies the same sibling lookup to ordinary
children and the Suspense boundary. Each boundary lifetime starts
with `SuspenseContract!Empty`. The checked projection passes the view
and mounted primary identity through `SuspenseContract!Allows` and
`SuspenseTransitionsContract!Allows`. Unrelated fields use fixed values.
The composition tracks the current request, unresolved wakeables and
retirement of boundary and primary tokens separately. It adds no claim
about action state, intermediate commits, fallback delay, nested shell
selection, errors or scheduling fairness. See [LLP 0044](0044-suspense-transitions.explainer.md)
for the stable-boundary profiles.

`ActivityContinuity` checks [ActivityContract!Lifetime](0022-activity.explainer.md#r-357)
at fixed child key and type. Its retired set is the one before the
current replacement.

## Sources

- OBSERVED B1–B3, `Source packages/react-reconciler/src/ReactChildFiber.js:999@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactChildFiber.js:1686@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactChildFiber.js:601@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-reconciler/src/ReactChildFiber.js:1851@bd1b10d8245d`.
- OBSERVED B5 and B6, `Source packages/react-reconciler/src/ReactChildFiber.js:1737@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactChildFiber.js:621@bd1b10d8245d`.
- OBSERVED B7, `Source packages/react-reconciler/src/ReactChildFiber.js:1134@bd1b10d8245d`.
- OBSERVED B8, `Source packages/react-reconciler/src/ReactFiberSuspenseContext.js:89@bd1b10d8245d` and the two-source runtime replay below.

## Invariants

B1 checks the first-seen token sequence and retirement. The alternate
checks every old and new token pair by array position, type and key
independently of the matching procedure. B2–B6 compare against explicit
token sequences for the named words. B7 checks both modes. B8 checks
agreement within each lifetime, exact retirement on replacement and
isolation of superseded wakeables. The five actions suspend A, render
ready B, suspend A again, wake the first A and wake the second A reach
the same-key late-wakeup case.

## Model

The ordinary model removes holes after numbering slots. Its group
descriptor includes the retained owner, group kind and key, unkeyed
position and portal target. `"-"` encodes an absent key in these
alphabets. A retained row keeps its birth type. A new token must
differ from every live and previously retired token. The standalone
model allocates consecutive tokens. Replay permits arbitrary fresh
positive integers, with zero reserved for no primary in Suspense.
The duplicate controls have no claimed child output.

## Rulings

[R-354](#r-354) and [R-355](#r-355) bound the checks. [R-356](#r-356)
covers unsupported duplicate keys. A development check initially passed
the post-step retired set to ActivityContract. Hiding A then replacing
it by hidden B rejected A's just-retired token. This was a modelling error
in the call. Both runtimes show a new token for B. The corrected
caller excludes tokens retired in the current step from that premise.

## Verification and completion

For both ordinary and Suspense lifetime words the accepted cursor path
starts at zero and advances once per observed frame, including the last.

Run `react-tla check --only ChildLifetime --only ChildLifetime.alt --only ChildLifetimeSuspense`.

In a source checkout with built React, run the mutation-host and DOM cases together.

`pnpm exec vitest run tree/l2/reconciler/lifetime.test.mjs`

From an installed package, run the release mutation-host cases with
`NODE_ENV=production node node_modules/@0no-co/react-tla/tree/l2/reconciler/observe-lifetime.mjs release production`.
Set both occurrences of `production` to `development` to check warnings.

## R-354

Checked bound. ChildLifetime checks 25 named words through four
steps, 79 generated and distinct states. ChildLifetime.alt explores
every pair of the 29 unique-key arrays of length zero through two
over two keyed direct elements, two unkeyed function types and a hole,
871 generated and 697 distinct states. The profiles reject 27 mutants.
The 27 ordinary mutation-host traces and one DOM hydration trace replay
on the pin and React 19.3.1 in development and production. The checks
reject altered tokens and inverted diagnostic observations. There is
no cutoff for arbitrary arrays, group rewrites or hydration histories.

## R-355

Checked bound. ChildLifetimeSuspense explores five actions over two
keys, with ready renders, urgent and transition suspensions and wakeups
of outstanding requests. It reaches 6,715 generated and 4,543 distinct
states and rejects nine mutants. Eight mutation-host traces replay per
source and mode as in R-354, including corrupted view and lifetime
controls. Evidence concerns the visible view and primary state token
after each request or wakeup. There is no cutoff for longer histories.

## R-356

INTENDED. In development both builds warn on two siblings
with the same explicit key and identify the behaviour as unsupported.
Production omits that diagnostic. This observation provides no rule
for which duplicate React will retain or remove. The model's rejection
agrees with the unique-key premise in [LLP 0025](0025-child-reconcile.explainer.md).
