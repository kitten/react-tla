# Tagged child history and keyed recovery

**Type:** Explainer
**Status:** Active
**Systems:** Child reconciliation, keyed Suspense and library policies

## Intent and status

**Scope update.** [Q114 and Q115](0458-joint-profiles.guide.md) promote
the six named histories at their checked bounds. Earlier internal scope
and audit exemptions below describe the original decisions. Only an exact
group binding with all its premises can discharge the composition notice.

[Q108](0003-sources-and-rulings.explainer.md#q108) admits lifetime
observations. A pair of consecutive frames cannot detect a retired
token returning after an empty frame. Check the whole history. The
library history in B4 is now the LifetimeHistory profile.

## Behaviour

<a id="b1"></a>
### B1: Distinguish keys, missing keys and holes

Use `H == INSTANCE LifetimeEnvironment` with no configuration.
Supply `H!Frame(parent, target, single, children)` with a normalized
parent lifetime, portal target or stable root token, single-child
flag and a sequence of `H!Child(key, kind, token)` and `H!Hole` slots.
Use `H!NoKey` for the absent key and `H!Key(value)` for any canonical
string, including the empty string and a literal dash. The older
[Fragment profile](0316-fragment-normalization.explainer.md) and
[LLP 0442](0442-child-lifetime.explainer.md) use local fixture
alphabets with reserved markers. Their encodings do not generalize
to arbitrary strings.

Parent or target replacement retires every child. An explicit key
follows the same key. An unkeyed array element matches at its slot,
counting holes. A bare child checks the first matching key before type
compatibility. The synchronous lazy wrapper here resolves to the direct
component. A direct mount can continue through lazy and back. A lazy
mount cannot become direct without replacement. Other types compare
by stable tokens. Duplicate explicit keys are outside this interface.

TLA tree/l2/reconciler/LifetimeHistory.tla#KeyTags

<a id="b2"></a>
### B2: Validate the entire history of a normalized group

Supply a nonempty chronological sequence to `H!History(frames)`. Each
observed token is a positive integer allocated for that child's
lifetime. `H!Live(frame)` returns the current token set. History starts
with no prior retirements and retains the original mounted type of
surviving elements. When stepping manually use `H!Step(before, after,
retired)` with the mounted types in before and the incoming types in
after. Only after a successful step obtain the new retirement ledger
from `H!Retirement(before, after, retired)`.

For a retained parent with entirely keyed children the checker also
projects the normalized event to
[ChildReconcileContract](0025-child-reconcile.explainer.md).
A removed token stays retired after key reuse or an empty frame.

TLA tree/l2/reconciler/LifetimeHistory.tla#RetirementHistory

<a id="b3"></a>
### B3: Match a keyed boundary and its previously registered wakes

Use `H!Boundary(before, after, retired, kind, origin)` on adjacent records.
Each has a tagged `key`, `owner` birth ordinal, `latest` request ordinal,
`pending` outstanding request ordinal or zero, and `screen` containing
`view` and primary lifetime `identity`. The empty starting record has
absent key, view empty and zeros. For ready, urgent or transition work,
supply a new positive ordinal. For a wake supply the request ordinal
of a previously registered, unconsumed wake. The caller keeps that
registration ledger. A late wake stutters even when the key has returned.
Supply retired primary identities before the step, then add any nonzero
identity lost to owner replacement. Owner birth derives from the first
request and changes on replacement. A retained transition can preserve
content. Replacement starts empty and can show fallback.

TLA tree/l2/reconciler/LifetimeHistory.tla#ReplacementWord

<a id="b4"></a>
### B4: Separate application IDs, edits and edition readiness

The internal experiment joins normalized list slots and application
fields at one step ordinal. It chooses application IDs as keys. A row
that leaves the window loses its token. A separately keyed cache can
restore a draft on a fresh mount. Reordering hidden rows keeps their
lifetimes. A changing wizard key clears only the step draft. The shell
persists. The report requires both body and citations to show edition
two before printing. An error removes the rows until a keyed handler
reset. The interrupted boundary word in B3 has its own domain of
request ordinals. It does not infer cross-component scheduling.

TLA tree/l2/reconciler/LifetimeHistory.tla#LibraryPolicy

## Boundary contract

Supply one normalized group at a time and use a distinct parent epoch
after replacement, including changes to the portal key. Treat uniquely
keyed sibling groups separately. The history does not derive topology
from JSX, model arbitrary grouping rewrites or guarantee subscription
cleanup from visibility. Asynchronous wrapper loads, intermediate host
frames, interrupted hydration, nested shells and server portals remain
outside this check. The [optimistic key exception](0410-element-inputs.explainer.md)
keeps its separate profile.

## Sources

OBSERVED in the mutation host on the pin
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1 with and
without development checks. [LLP 0442](0442-child-lifetime.explainer.md)
supplies the original normalization and Suspense words. [LLP 0022](0022-activity.explainer.md)
and [LLP 0023](0023-error-boundaries.explainer.md) describe visibility
and recovery separately.

## Invariants

The negative controls alter key tagging, matching, retirement,
replacement, stale wakes, wizard retention, cache recovery, handling
or edition checks. A separate real index-key run violates the chosen
application ID premise even though React matches those index keys.

## Model

The primary bound has seven steps and the alternate five. Both allow
body and citations to become current independently. The replay checks
all seven observed application checkpoints, with a positive printing
witness. Controller actions, edit policy and print eligibility belong
to the caller. Inputs to the separate keyed Suspense replay come from
the eight real schedules, including wake after return.

## Rulings

## R-384

INTENDED. The public tagged alphabet separates the two former fixture
markers from absence. The pin and release agree on 25 ordinary words
and eight boundary words per mode, each with a rejected token edit.
The seven-step application schedule passes in both modes on both
builds. Replacing application keys with indices is a CONTRACT-VIOLATION
of that caller's ID policy. A revived wizard draft, lost cache, failed
reset and early print each break replay. The model reaches 29 and 21
distinct states and catches eleven faults across the two bounds.

Two setup discrepancies were MODEL-ERRORs. The initial shell token was
one in the host and ten in the model. The checked fixture uses one.
An immediate observation with two pending report boundaries still
showed the previous hidden order. Advancing the controlled scheduler
between requests before sampling observes the reordered hidden rows.
There is no hidden-work deadline in these results.

## Verification and completion

Run `pnpm check --only LifetimeHistory --only LifetimeHistory.alt` and
`pnpm exec vitest run tree/l2/reconciler/lifetime-history.test.mjs`.
From an installed consumer use
`NODE_ENV=production pnpm exec node node_modules/react-tla/tree/l2/reconciler/observe-history.mjs release production`.
Use development in both positions for the other mode.
