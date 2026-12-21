# Resource attempts, terminal observations and store tickets

**Type:** Explainer
**Status:** Active
**Systems:** Client Suspense, transitions and store readers

## Intent and status

B1 to B3 specify public observations. Under [joint profiles](0458-joint-profiles.guide.md#b1)
B4 supplies the public StoreTransitionTicket guarantee for registered
samples, finite blockers, explicit settlement and blocking retry.
The [exact-group audit](0458-joint-profiles.guide.md#b2) requires one exact binding and
all four premises to discharge the composition notice.

## Behaviour

<a id="b1"></a>
### B1: Attribute every blocker to the request that registered it

Use `ResourceAttemptEnvironment!Ticket(cache, generation, owner, attempt)`
with a cache key and positive generation, owner lifetime and attempt
numbers. `Replaces(before, after, retired)` requires a later attempt and
a later generation when reusing the cache key. Pass the already retired
owners before adding a replaced owner. A request can supersede work
under the same owner. A fresh owner represents key replacement.

`Wake(active, blockers, ticket, blocker, remaining)` checks a previously
registered wake. An active ticket removes exactly the named blocker. A
late wake from an older attempt leaves all current blockers untouched,
even with the same blocker name. The caller maintains the registration
ledger and binds status and payload to a ticket. The explorer also
checks that every accepted part belongs to its current generation.
While the first ticket still has blockers, both replacements must be
available. On every replacement the old wake set must equal the first
ticket's outstanding blockers and the new ticket must start with the
full blocker set. A valid replacement cannot excuse a second choice
that drops a registration. Each retained wake can
arrive even after the replacement has completed. A late wake removes
only its own registration. The replacement's phase, row, blockers and
editions stay fixed. Servicing the replacement cannot consume a late wake.

TLA tree/l0/suspense/ResourceAttempt.tla#Latest
TLA tree/l0/suspense/ResourceAttempt.tla#WakeOwnership

<a id="b2"></a>
### B2: Check each outcome at its serviced checkpoint

For `Terminal(active, blockers, status, expected, policy, row)` supply the
active ticket, remaining blocker set, independent source status, payload
token, predeclared binding policy and a record with fields `ticket`,
`view`, `payload`, `report` and `serviced`. Require no remaining blockers and
a completed service opportunity. Encode the four falsy results and
ordinary results as distinct strings, as in [LLP 0446](0446-store-boundary.explainer.md).
Under the ordinary reveal premise a fulfilled result has view content
and report none, including falsy results. The five error dispositions
below all use this fulfillment premise. In a separate application
control the caller declares `hold` before the request. The library
records the exact payload and a `held` receipt at its serviced callback
while another gate still blocks display. Its view is fallback. Only
the source blockers have cleared. This observation gives no credit
for a React drain. Supplying the hold policy after discovering a
stuck fallback would invalidate the check. Rejection is excluded
from this control. For rejected reads the following dispositions apply.

| Policy | View | Report | Payload |
|---|---|---|---|
| inner | error | inner | original rejection reason |
| outer | error | outer | original rejection reason retained by the probe |
| uncaught | empty | root | original rejection reason |
| stored | fallback | none | stored reason |
| swallowed | fallback | none | absent |

The first three policies throw into render. The outer case has a failing
inner error fallback and records the outer handler's distinct error
separately. With the last two policies the binding handles the rejection
outside React. Their checkpoint is the serviced library callback.
The explorer keeps the chosen outcome and policy fixed. Each remaining
blocker must admit its own wake. Clearing the last blocker must lead
to a recognized checkpoint, and every ready ticket must admit
service, including a rejection. A pending React resource earns no React drain credit. No service deadline
or automatic error-boundary report follows from a promise rejecting.

TLA tree/l0/suspense/ResourceAttempt.tla#ServicedOutcome

<a id="b3"></a>
### B3: Check hidden fields and participant sets explicitly

`Fallback(owner, active, before, after, kind, complete, blockers)` checks
the active owner, urgent or transition work, incomplete status, a
nonempty blocker set and the [R-167](0044-suspense-transitions.explainer.md#r-167)
frame. Only the view changes on this fallback. An empty view must
start with the empty frame, including identity zero. A fallback before
first reveal can repeat with those same fields. Supply evidence of the
request cohort separately to `Cohort(started, finished, unfinished, shown)`.
Completed requests belong to the started set. Outstanding requests equal
started minus completed. The indicator clears on final publication and
covers every participant while any remain unfinished in this profile.
A hidden primary keeps its own prior fields. Its pending bit need not
be the indicator outside the boundary.

TLA tree/l0/suspense/ResourceAttempt.tla#FullPreview

<a id="b4"></a>
### B4: Join two registered reads to one suspended attempt

Start on visible content. Open urgent or transition work under a retained
or replaced owner. Save both reader slots independently, suspend, and
settle one or two blockers in either order. One store write can occur
during reading, suspension or review, or after sealing through refresh.
It queues a notification that can be serviced separately.
Only that write advances the source from v0 to v1. The subscription
stays active from the start of work. Each read appends the current
version and its registration without changing the earlier read.
Suspension, settlement, writes and notification delivery preserve
both the values and the registrations already saved.

Review decides whether to discard the ticket. A mismatch in either slot
or a sync invalidation already serviced at review requires discard, even
if the write preceded both reads. Fresh samples with only a queued
notification pass. No further write can intervene between that decision
and sealing. Servicing the earlier notification in this interval leaves
the decision intact. Record each discarded attempt before retrying.

Discard and refresh clear the saved readings. A blocking retry takes
both readings at the current cut without registering them for review.
The initial attempt and cut are both 1. The single possible write
allows at most one retry,
with attempt and cut both 2 under the original owner. Sealing fixes
that ticket, the two sampled values and the next commit ID. Publish
once and refresh. A write after sealing can require a further retry.
The first publication still uses the sealed pair. Each publication of
a rejected request shows the error view, including one that needs a
further retry. Its store pair serves only as internal evidence.
Each phase admits its next service turn, including seal after late
notification delivery and blocking retry after discard. Each remaining
blocker can fulfill or reject. The full blocker set survives suspension.
Only a settlement removes a blocker, exactly one per turn, with review
following the last settlement. A rejection survives later wakes and
retry. The fixture supplies a finite service schedule. There is no
claim that every interrupted render reaches its last action.

TLA tree/l1/suspense-transitions/StoreTransitionTicket.tla#ProtectedScreen
TLA tree/l1/suspense-transitions/StoreTransitionTicket.tla#ReviewCut
TLA tree/l1/suspense-transitions/StoreTransitionTicket.tla#TicketRefinement

## Boundary contract

B1 to B3 are predicates on caller-supplied observations. The B4
composition preserves the [LLP 0043](0043-external-stores.explainer.md)
registered read distinction. It checks the review set, publication
step or stutter and refresh request against the corresponding child
relations. Registration, review, seal and discard are model choices
behind the runtime trace. They are not measurements of private fields.

## Sources

OBSERVED on the mutation host at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
and React 19.3.1, both modes. [LLP 0020](0020-suspense.explainer.md)
covers retry, [LLP 0023](0023-error-boundaries.explainer.md) covers handling
and [LLP 0442](0442-child-lifetime.explainer.md) covers owner replacement.

## Invariants

Pristine and altered traces use the same source disposition. The
resource checks distinguish stale wakes, mixed generations, incorrect
routing, truthiness gating, missing service and malformed frames.
StoreTransitionTicket checks protection, fresh reads and ticket ownership.

## Model

The primary profiles use two blockers, the alternates one. The runtime
word records mount, suspension, first wake, final wake after a silent
write, a later notification and removal. It preserves quiet turns,
repeated fallback commits and the final removal. The store ticket
replay must advance from zero through all thirteen actions including
refresh. Its last state also checks the removal. There are two readers,
one boundary and one root. Writes during an arbitrary host callback,
nested pending transitions and service fairness remain separate questions.

## Rulings

## R-375

INTENDED scope of the older predicates. An incomplete urgent fallback
that clears pending and changes input can satisfy the weaker frame
predicate. `Pending({}, {1}, {})` can satisfy the participant projection.
Both fail B3. The urgent-over-preview trace retains input one and
pending true in both modes on both builds. Altering these to three
and false still passes the weaker frame predicate. The B3 observation
rejects those changes, the wrong owner and false completion evidence.
Settle, reveal and invalidate leave a visible
`SuspenseEnvironment!Settled` screen with ready false. A fresh resource
claim needs independent readiness and service evidence.
[R-372](0446-store-boundary.explainer.md#r-372) already rejects unknown event kinds.

CALLER-CONTRACT-BREACH under the declared reveal and handling policies for
each planted stuck fallback. The six separate terminal witnesses include
zero, false, the empty string, null, ready and a rejection. Every altered
view, missing service and wrong payload is rejected. Both builds and modes
agree on the five rejection policies and both late-wake controls. An
initial modelling error used the rejection token `failure` for the existing
fixture's `failed`, which blocked only its sixth witness. Using the
independent source token restores that witness. ResourceAttempt reaches
675 and 225 distinct states with seventeen mutants across the two bounds.

INTENDED distinction between library policy and React readiness.
The additional hold control on each build and mode stores each of
the five successful payloads, then displays it after the separate
gate opens. Missing the receipt or attributing the same held row to
the ordinary reveal policy fails the witness. The falsy gate mutant
still fails the required reveal check.

## R-376

INTENDED at the StoreTransitionTicket bounds. In each mode of both builds the retained
transition preserves content through both blocked turns. Urgent work
and a changed owner show fallback. Success publishes two v1 values,
and an error publishes no successful row. Eight words per build and
mode match the selected store tickets. Flipping the intermediate view,
retaining v0, omitting removal or duplicating it fails replay.
StoreTransitionTicket reaches 508 and 396 distinct states and catches
27 model faults. This evidence does not authorize a broader public
composition, deadlines or a waiver for combining arbitrary instances.

## Verification and completion

Run `react-tla check --only ResourceAttempt --only ResourceAttempt.alt --only StoreTransitionTicket --only StoreTransitionTicket.alt`.
In a source checkout run `pnpm exec vitest run tree/l0/suspense/resource-attempt.test.mjs`.
In an installed project use
`NODE_ENV=production node node_modules/@0no-co/react-tla/tree/l0/suspense/observe-attempts.mjs release production`.
Use development in both positions for the other build mode.
