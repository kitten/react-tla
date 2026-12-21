# Fabric imperative prop ownership

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric

## Intent and status

Describe a normalized scalar native prop on one retained Fabric family.
The family can outlive several React shadow nodes that refer to it.

## Behaviour

<a id="b1"></a>
### B1: Imperative writes enrol ownership

An imperative write patches the retained family's holder. The model
combines a successful write and its committed value in one step.
`Ownership` checks that ownership persists and that a budget-consuming
step leaving the candidate unchanged owns the committed value it
produces. Declarative preparation preserves the ownership bit under B2.

TLA tree/l4/fabric/FabricProp.tla#Ownership

<a id="b2"></a>
### B2: React can update an already tracked key

On a React clone with a patch for a tracked key, the declarative value
updates that key in the native holder before the holder is merged over
the declarative patch. Explicit null remains a value in that merge.
A non-empty raw patch that omits the tracked key still overlays the
holder value, including a value from an unpublished clone. Empty raw
props copy the source value, represented by the currently committed value.
`CandidateValues` checks the new candidate, holder and unchanged
committed observation when preparation makes a candidate ready.

TLA tree/l4/fabric/FabricProp.tla#CandidateValues

<a id="b3"></a>
### B3: Candidate preparation and publication are separate

Preparing a clone can update the holder while leaving the committed
value intact. On a transition that clears a ready candidate,
`PublishOrDiscard` requires the holder to stay fixed. Publish copies the
prepared value and discard preserves the previously committed value.
An imperative write while a candidate is pending changes the holder
and committed value while leaving the prepared value available to publish.

TLA tree/l4/fabric/FabricProp.tla#PublishOrDiscard

The explorer checks each imperative value and patch against the input
that selected it. Swapping reset with the initial value or omission
with an empty patch preserved all 437 states and every aggregate count.
The patch domain must contain exactly the two distinct empty and
omission records plus the explicit values and reset. Defining both
records by the same tag used to shrink the explorer silently.
Check both the parameterized actions and the choices exposed by `Next`.
The explorer starts with the full write budget and no prepared patch.
A write or preparation consumes one unit. A pending candidate blocks
another preparation but allows imperative writes. Both decisions must
remain available even after the last unit has been consumed.

TLA tree/l4/fabric/FabricProp.tla#InputChoices

<a id="b4"></a>
### B4: A fixed caller supplies its own operations

The fixed caller operates with `MaxWrites = 0` and an empty explorer value
set. It starts at position zero before any imperative write. It writes `local`, prepares a reset, discards it, prepares an
unrelated patch and publishes the reset value carried by the holder.
`CallerObservations` requires committed `local` at positions 1–4,
owned reset at 2–5 and committed reset at 5. `CallerIndependent`
checks enabledness at positions 0–4. The caller can stutter at any position.

Each call advances one position and the script ends after publication.
The prepared patch at position two explicitly resets the prop. At four it
must omit that prop, even though a second explicit reset would publish
the same value. The checks also track the discard and publication results
and require the explorer budget to stay at zero.

TLA tree/l4/fabric/FabricPropCaller.tla#CallerIndependent
TLA tree/l4/fabric/FabricPropCaller.tla#CallerObservations

## Boundary contract

The holder is keyed by retained family and native prop. The public
observation is the committed prop. The unpublished candidate and holder
explain later commits. Absence of a raw patch differs from an explicit
null patch.

## Sources

See the NativeDOM, UIManager.cpp and DynamicPropsUtilities.cpp entries
in the [Fabric source index](../conformance/react-native-source-index.md).
In the pinned source the holder is patched before visiting the surface
registry and attempting the imperative shadow commit. The ordinary
profiles assume that commit succeeds. The later native batching path
requires separate evidence about which value its flush reads.

## Invariants

INV-ATOMIC covers the committed value at candidate resolution. TLA tree/l4/fabric/FabricProp.tla#PublishOrDiscard
The unchanged committed observation during preparation is checked by
`CandidateValues`.

## Model

`FabricPropContract` exposes the scalar patch relations. `FabricProp`
uses one retained family, one normalized scalar slot and at most one
pending candidate. One budget unit buys an imperative write or a
preparation. Publish and discard remain available at zero budget.
Stuttering is allowed and resolution has no fairness assumption.
Native retries, detached targets, stale source nodes, the parser's
defaults and the values of other keys are outside this projection.

## Rulings

[R-112](0303-fabric-imperative-props.explainer.md#r-112) records the checked bound.

## Verification and completion

Run `react-tla check --workers 1 --only FabricProp --only FabricProp.alt --only FabricPropCaller`.
The primary starts at `red` with values `red`, `blue` and reset and
four budget units. Write blue, prepare and discard reset, then prepare
an omission and publish to exercise the changed holder. To distinguish
empty raw props from omission, prepare an empty patch after the same
discard and observe that its candidate keeps blue. To exercise a stale
candidate, prepare a value, write a different value and then publish.
The alternate starts at `a` with values `a` and `null` and two units.
It can write `a`, prepare explicit reset, and publish or discard at
zero budget. The controls drop ownership or the holder overlay, ignore
reset, publish on discard or break the caller's step or final observation.

The [Fantom reproduction in LLP 0302](0302-fabric-mounting.explainer.md#verification-and-completion)
checks committed `testID` across an imperative write, an unrelated
React patch and explicit null. A second fixture discards the return
value of a direct `cloneNodeWithNewProps` call and observes blue before
and after the clone and reset after the unrelated patch. The replay
rejects blue as the final observation in both words. It infers holder
effects from those mounted values. Empty raw patches, intervening
imperative writes with a pending candidate and native commit failure
remain outside that runtime fixture.

<!-- Ruling records -->

## R-112

Fabric, finite verification. FINITE FABRIC IMPERATIVE PROPS. Credit `InputChoices`,
`Ownership`, `CandidateValues` and `PublishOrDiscard` in
[FabricProp.cfg](../tree/l4/fabric/FabricProp.cfg) and its
[alternate](../tree/l4/fabric/FabricProp.alt.cfg). Everystate 0.4.13
exhausted 437 and 48 distinct states. Both profiles use one retained
family, one projected scalar key and one candidate. The primary checks
four writes or preparations with two ordinary values plus reset. The
alternate checks two with one ordinary value plus reset. Controls
omit ownership, ignore reset, publish on discard and drop the holder
on a non-empty patch that omits the tracked key. The
[fixed-word caller](../tree/l4/fabric/FabricPropCaller.cfg) exhausted
six states at zero explorer write budget.

The separate Fantom replay at the pin distinguishes an imperative write, a React commit
that omits the tracked key, and a React commit with an explicit reset.

Model correction from the review of `63a66d89`. The model had treated
an unrelated patch as empty raw props. At the pin, `UIManager::cloneNode`
skips the merge only for empty raw props. An unpublished clone with a
reset updates the holder, while the mounted value remains blue. The next
React commit with a non-empty raw patch for another key mounts the
holder's reset. The replay preserves these three observations and
rejects the old blue result.
The successful-write and scalar-merge projection has no recorded
cutoff for pending multi-key clones, detached targets, native commit
retries or concurrent changes to other families.
