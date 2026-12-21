# Composition of keyed lifetimes, visibility and root frames

**Type:** Explainer
**Status:** Active
**Systems:** Activity, ChildReconcile, Reconciler, Suspense and SuspenseTransitions

## Intent and status

The bounded caller checks the bindings of seven identity rows under one shared
schedule and observation model. The rows are listed in the
[pair assessment](0459-composition-assessment.guide.md) and
[measured inventory](composition/pairs.tsv).

| Pair | Discharge | Checked claim |
|---|---|---|
| AC | joint | `CompositionIdentity#ActivityChildren` binds Activity visibility and the key/token test to the selected child from the ordered root list under a retained epoch and type. |
| AR | joint | `CompositionIdentity#ActivityRoot` joins Activity cleanup and setup to the selected old and new owners at root mutation, layout and passive service, including hide without retirement. |
| CR | joint | `CompositionIdentity#ChildrenRoot` decodes the actual ordered root list into ChildReconcile rows, checks notices and accounts for retirement at replacement of the parent epoch. |
| CS | joint | `CompositionIdentity#ChildrenSuspense` ties a mounted primary to the selected child lifetime and checks that obsolete wake delivery cannot credit the current owner or request. |
| CV | joint | `CompositionIdentity#ChildrenTransitions` checks transition publication against the retained child's prior frame or the empty frame for a fresh child lifetime. |
| RS | joint | `CompositionIdentity#RootSuspense` projects the mounted primary from the child in the actual root frame and checks readiness and same-owner retention through fallback. |
| RV | joint | `CompositionIdentity#RootTransitions` checks root publication of pending, completed payload and protected content against the request and current owner. |

## Boundary contract

The caller has one available root, one replaceable parent, one ordered list with
explicit distinct keys and fixed kinds, one selected boundary child in that list,
and an independently modeled fixed two-reader spine. Each list entry has a
root description `<< <<parent epoch, local key>>, kind >>`. Root observes the
namespaced description and a lifetime token. ChildReconcile observes the
ordered local key/kind list and the same lifetime tokens, with one old-list
deletion and one new-list insertion at a parent replacement. LifetimeEnvironment
receives the same order, tagged keys and a positive injective encoding of each
lifetime. There is no list hole, unkeyed child, lazy type compatibility, move
between live parents, or reset of the fixed root spine.

The selected child is a mounted shell even when its primary has never mounted.
Its Activity mode path and callbacks belong to the shell. The Suspense primary
is inside that shell. Given the one-primary-per-shell premise, its lifetime name
after the first reveal is an injective numeric encoding of the shell token, in
the primary's own coordinate. Zero means no primary. A retained fallback keeps
a nonzero primary even when the Activity shell is hidden. The root lists logical
mounts, including hidden ones. Its attachment set tracks the contract's layout
target names. Activity effect connections are represented by callback events.
These coordinates need separate observations in a runtime adapter.

Reductions are serial per root. An offered request captures one ordered
description list, mode path, work kind and result token. The caller admits
one latest request, with a newer one allowed to supersede waiting or credited
work after root layout, passive and paint settle. A publication acknowledges
the selected request plus already published receipts. Readiness for the
synthetic nonblocking requests is immediate. A blocking request registers one
wake carrying its request ordinal and selected owner. Only delivery of that
registered wake can credit that request. The current result comes from the
frozen request payload; a wake carries service evidence. Samples use a
constant store and context equal to the selected request's context in two
ordered positions. The model supplies the Activity callback inventory with
one shell callback per phase, plus the declared debt. Runtime receipt eligibility,
real samples, complete callback membership and token provenance require separate
evidence. External writes, replay, reentrant callbacks, rejection, multiple
primaries per owner, and overlapping root publications are outside this caller.

## Behaviour

### B1: Activity identity in the ordered children

TLA tree/l2/composition-identity/CompositionIdentity.tla#ActivityChildren

Compare key and lifetime for the selected boundary at two successive
publications under the same parent epoch and kind. Its mode path can hide it
while its position changes. The token comes from the identified entry in each
root list, and the retired set is the root's previous set. A parent change uses
B3's deletion and insertion with fresh tokens. No visibility turn or hidden
update requires eventual reveal.

### B2: Activity callbacks in the root window

TLA tree/l2/composition-identity/CompositionIdentity.tla#ActivityRoot

For a retained shell a visibility edge schedules one cleanup or setup per
phase. On replacement, the old shell contributes cleanup only if previously
shown; the new shell contributes setup only if shown. The committed mode path
sets these obligations at mutation. Root's callback log contains only the old
cleanup at mutation, any new layout setup at layout, and owed passive cleanup
before passive setup. Hidden identities that survive remain in the ordered
logical list. Layout and paint service use B9.

### B3: Ordered root list and retirement

TLA tree/l2/composition-identity/CompositionIdentity.tla#ChildrenRoot

Decode actual old and new root lists and take requested order from the selected
receipt. For one epoch the prior decoded list is ChildReconcile's actual prior
frame. Pass ordered beginning and ending notices and check both notice sets,
uniqueness and adjacency. At an epoch change use an old-scope deletion and a
new-scope insertion, both projected from the single root mutation. Neither half
is an observable intermediate root publication. LifetimeEnvironment checks the
cross-epoch freshness and the previous retired ledger. Root retirement grows by
exactly these endings. Layout and paint service use B9.

### B4: Suspense mount and wake provenance

TLA tree/l2/composition-identity/CompositionIdentity.tla#ChildrenSuspense

A nonzero primary has the live selected child's name in its own coordinate.
The retired root set excludes every old primary by the same injective encoding.
A wake may survive retirement or supersession. Delivery consumes the
registration. Compare both its ordinal and owner to the waiting request, so
A returning after B cannot inherit an earlier credit. The request comparison
also binds the credit to the current offer. The profile uses at most one
blocking offer per shell lifetime. Delivery and retry service use B9.

### B5: Transition frame across child replacement

TLA tree/l2/composition-identity/CompositionIdentity.tla#ChildrenTransitions

Check the specific before-frame passed to the transition relation. If the actual
root child token is retained, use its actual prior screen. Otherwise use the
empty screen for a fresh transition instance, even for the same local key in a
new parent epoch. The transition operator then checks the retained identity and
value and the urgent-only fallback condition. Delivery and publication service
use B9.

### B6: Suspense screen at root publication

TLA tree/l2/composition-identity/CompositionIdentity.tla#RootSuspense

Bind the before-screen to the last publication of the same shell and bind the
new row to the current root mutation. A retained urgent fallback preserves the
primary; the first fallback of a fresh shell has identity zero. Content uses
the selected child's primary name and needs the current request's readiness
evidence. Root and delivery service use B9.

### B7: Transition completion at root publication

TLA tree/l2/composition-identity/CompositionIdentity.tla#RootTransitions

From the applied request, check the completion source and result token
independently of the transition frame. Incomplete publication retains the
prior primary value for the same owner and sets pending. Urgent work alone may
change existing content to a fallback for that owner. Protected transition
work can register a wake while leaving the entire root and screen publication
unchanged. The action-pending, input and optimistic coordinates have fixed
values in this caller. Delivery and publication service use B9.

### B8: Atomic frame and interference

TLA tree/l2/composition-identity/CompositionIdentity.tla#AtomicFrames

Check each registration from the pre-step offer. Blocking work must
enter waiting with a ticket for its actual owner, ordinal and key.
Request 4 protects the retained content. Requests 2 and 5 publish
fallback. Only a delivered credit or a nonblocking offer can finish
processing. The credit must still name the published owner. Check
the prior root, screen and retirement ledger in the publication record.
Both submission and processing must wait for the previous paint and
settlement. Controls try skipping the wait for delivery, abandoning
the retry, changing the wake key, protecting every offer and moving
submission or processing before settlement.

For each removal from the wake set, compare the actual next work
state with the delivery computed from the consumed ticket and the
pre-step request, owner and waiting status. The wake log must agree
with both states. Crediting request 5 from request 2 while recording
an unchanged result fails even when both owners used the key A.

Mutation installs the ordered root frame, advances its generation, updates
retirement and changes the shared screen in one action. Request, layout,
passive, paint, network delivery and a protected offer preserve the committed
screen and list. A delivery also frames root callbacks, attachments, receipt
state and paint. It projects to a quiet Suspense settlement row. Such a row
alone cannot credit readiness. The independent wake ledger and the
current-request comparison supply that provenance. A transition has a step
only on publication. Between publications the transition projection stutters.

### B9: Bounded drain under explicit service

The driver must admit each eligible ordering of the next submission,
the current work turn, layout or passive cleanup, paint and each
registered wake. A different wake cannot witness delivery of the
selected registration. Each order must add its own request and offer
work. Reconstruct the eligible orders and the six input rows separately
from the driver, checking both availability and the actual append.
Controls remove the wider reversal or omit the first blocking flag. Processing changes work status, commit service advances phase,
paint records the frame and delivery consumes the selected wake. Without the `Next` check, removing host service
left two states and removed the executions needed to assess drain.

TLA tree/l2/composition-identity/CompositionIdentity.tla#ServiceEnabled

TLA tree/l2/composition-identity/CompositionIdentity.tla#Drains

Progress assumes weak fairness of `Host` and `Network`. Host can process the current
offer or credit, drain layout and passive debt, and paint. Network can deliver
any registered wake. An external submit is optional and capped. After the
last submit there can be only finitely many host turns and registrations.
Each network turn consumes one registration, so weak fairness on their union
suffices even when several are deliverable. After the final registration a
nonempty queue stays enabled until serviced. A missing credit for current
waiting work then has a registered wake, while obsolete deliveries spend no
host work. Unsettled root phases and unpainted frames have an enabled host
turn. After the last delivery, each host turn reduces the remaining service
for the final request. Thus a run reaches and stays at drain, with no live
wake, current unprocessed work, or layout/paint debt. Without these service
premises the earlier observations are safety only. No fairness forces the
six requests to be issued, a superseded request to reveal, or a host to
deliver a real promise.

## Sources

The phase and visibility projections follow the bounded
[Activity lifecycle and lifetime observations](0022-activity.explainer.md),
[root boundary](0060-reconciler.explainer.md), and
[keyed lifetime and adjacent replacement observations](0442-child-lifetime.explainer.md).
The [lifetime history](0452-lifetime-history.explainer.md) exercises tagged
keys, reordering and A–B–A retirement with stale and current wakes in existing
words. Those checks ground the choice of cases. No runtime replay of this
combined caller or refinement from arbitrary React scheduling is claimed.

## Invariants

- INV-COMPOSITION-IDENTITY-RETIREMENT — TLA tree/l2/composition-identity/CompositionIdentity.tla#ChildrenRoot

## Model

[CompositionIdentity](../tree/l2/composition-identity/CompositionIdentity.tla)
uses `RootTreeBoundary!Reconcile` to produce children and the real
`ReconcilerContract` operations to issue, publish, lay out, flush and paint.
It checks the imported Activity, ChildReconcile, LifetimeEnvironment, Suspense
and SuspenseTransitions relations on the resulting observations. The checks
are obligations independent of the scheduling guards. For example the root
can accept an empty mutation callback log and a network delivery can consume a
stale wake. B2 requires the correct callback membership and B4 requires the
correct work update. The root guards on order, continuity and retirement are
intentional. B3 checks the additional mapping to actual parent-local lists
and notice words using those guarantees. B9 checks that the root guards leave
service possible.

### Bound transfer

Both profiles use the same six possible request ordinals. They vary sibling
width from two to five, with one boundary among those slots. At most two
parent epochs and three distinct blocking registrations are possible. Each
request can publish at most one fallback and one completion. Request 4 is
protected until ready, so there can be at most eight root publications: six
from initial service and at most two additional ones for requests 2 and 5.
The maximum generated lifetime ordinal is `6 * Width`. Every candidate
uses one issued request ordinal for fresh token allocation, keeping the
previous token on a match. A retry cannot spend new names for its already
published list. Layout, passive, paint, and delivery cannot create names.
Readiness order is explored between host and input turns. The wider profile
branches at the second request between rotating the boundary to the end and
reversing the full list. The remaining lists, screen modes, blocking kinds and
payloads follow `Input`. No state constraint prunes overflow and no symmetry
merges keys, epochs, positions or wake origins.

| Pair | Relation used and bound transferred |
|---|---|
| AC | Activity mode paths have depth at most two and each lifetime check consumes one same-kind adjacent edge. The Activity explorer does not enumerate its lifetime predicate or a retired ledger. The caller supplies both ledgers explicitly. |
| AR | Root consumes one captured receipt and two context plus two store positions each publication. Its standalone one-publication script cannot represent the repeated cleanup and setup windows. The imported phase operators and Activity predicates have no such event budget. |
| CR | The five-child list exceeds the ChildReconcile explorer's length 3/4. Its direct row predicate receives the complete decoded lists at each publication. Root sample shapes and its one-publication budget do not constrain the imported actions. |
| CS | Each Suspense row has a zero or one primary token. The token can change across shell instances, with the wake and retired sets in the caller. Independently chosen explorer rows and its 2/3 token alphabet do not cover this history. |
| CV | Each projected transition instance retains at most one nonzero identity. Lifetimes across distinct instances and their ordered sibling lists use the caller's bounds. The transition relation takes caller-supplied work kind and completion evidence. |
| RS | Root's repeated frames and two fixed read positions project to a sequence of single-screen rows. A stale delivery uses no publication ID. The Suspense row explorer has neither the phase nor the ownership ledger needed for that projection. |
| RV | Root may publish repeatedly, with one possible fallback and one completion per blocked request. The imported transition relation sees one primary per instance and a result token from the six requests. The standalone transition scenarios have different bounds on publications and payloads and supply no shared receipts. |

The two checks exhaust this caller's legal interleavings under those particular
inputs. They provide no cutoff for arbitrary sibling lists, schedules, parent
epochs, payloads or retired-name reuse.

## Rulings

Discharge applies to the assessed pair bindings, with progress conditional
on the stated weak fairness premises. Public audit still follows
[joint profiles and exact matching](0458-joint-profiles.guide.md).

## Verification and completion

Both profiles exhausted with everystate 0.4.7 and one worker.

| Profile | Width | Generated | Distinct |
|---|---:|---:|---:|
| [CompositionIdentity.cfg](../tree/l2/composition-identity/CompositionIdentity.cfg) | 2 | 1,975 | 1,051 |
| [CompositionIdentity.alt.cfg](../tree/l2/composition-identity/CompositionIdentity.alt.cfg) | 5 | 3,942 | 2,095 |

The [controls](../tree/l2/composition-identity/identity.mutants.mjs) rejected
loss of the selected child or its hidden primary, missing cleanup on hide,
same-epoch decoding of a parent reset in the wide profile, key-only wake
matching, old transition frame reuse, premature transition fallback, and a
result from the previous payload. Separate controls detected delivery mutating
the screen before publication, a blocked paint and network starvation.

One reachability probe forbids delivery of request 2's A wake while request 5's
new A is waiting on its own first fallback. The checker reaches that exact
state with the former A retired and the new primary still at zero. From there,
delivering request 5's registered wake credits the new owner. Host service
then publishes its matching content unless the parent reset supersedes it.

Run both profiles with
`react-tla check --only CompositionIdentity --only CompositionIdentity.alt --workers 1`.
Add `--timings-json composition-identity-timings.json` to save the
two successful model records and all the control outcomes. Run the focused
checks with `pnpm exec vitest run test/contracts/composition-identity.test.mjs`.
