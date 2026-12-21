# Work class, receipts and transition cohorts

**Type:** Explainer
**Status:** Active
**Systems:** RenderPhase, Transitions, UpdateQueue, SuspenseTransitions and Reconciler

## Intent and status

This addresses PT, PV, QV and RT from [the pair assessment](0459-composition-assessment.guide.md) in one finite caller. Scheduler guarantee/weak fairness, joint profiles and exact matching retain their existing scopes.

| Pair | Discharge | Evidence |
| --- | --- | --- |
| PT | joint | `CompositionCohort#CaptureUsesSubmissionCut` checks both captures against the pre-step ledger, including discarded attempts. `CompositionCohort#WorkClassAndPreemption` checks the cohort classes and which cut survives a sync arrival. |
| PV | joint | `CompositionCohort#SelectedViewAndOwner` ties the installed view to the completed walk and its class. `CompositionCohort#SealUsesReceivedReply` checks the reply carried from the live ticket into the seal. |
| QV | joint | `CompositionCohort#AppliedReceiptsAndResult` checks the ordered fold, applied IDs and installed payload. `CompositionCohort#SealUsesReceivedReply` distinguishes an accepted queue call from its delivered result. |
| RT | joint | `CompositionCohort#MembershipAndFinish` ties scoped IDs to root requests and applied receipts. `CompositionCohort#SealUsesReceivedReply` requires actual reply evidence for the publication that finishes those members. |

## Behaviour

### B1: Scope, work class and preemption

For PT, issue a ready sync mount, then one or two explicitly wrapped
submissions. The model supplies one synchronous callback invocation and
the no-result observation for each scope. Submission writes the same ID
to the queue and to the root request position. Only wrapped IDs enter
`started`. The alternate deliberately uses two distinct deferred class
tokens that the caller links for this cohort.

`Capture` records one root class, all selected classes, the member IDs,
and the exclusive submission cut. On each increment of the render
attempt, `CaptureUsesSubmissionCut` compares the stored cut with one plus
the pre-step ledger length, including the first capture that a paused
arrival later discards. A ticket with the same owner keeps its cut across
other steps. Selection considers still-unfinished work at that cut.
The [pinned lane policy](#pinned-lanes) selects the task leader and expands
the linked class for the alternate. `AdmissibleSelection` independently
checks the class contract. The first deferred walk begins one unit and pauses. An urgent
arrival here blocks resume and uses `RenderPhaseContract!Restart` to
replace the walk and capture a fresh sync cut. The abandoned attempt
loses publication rights and its submissions remain eligible later. In
the other branch the walk resumes and seals before the urgent arrival.
The capture check inspects every urgent submission against the preceding
walk. It requires the chosen pause or completed seal and preserves that
walk and ticket through the submission.
The later submission extends the ledgers, while the sealed ticket still
publishes its previously selected classes at its original cut.

TLA tree/l2/composition-cohort/CompositionCohort.tla#WorkClassAndPreemption
TLA tree/l2/composition-cohort/CompositionCohort.tla#CaptureUsesSubmissionCut

### B2: Selected view and reply ownership

For PV, render completion records the attempt ordinal and freezes a view
and the reply available at seal. The kind is `urgent` for sync and
`transition` for the checked deferred classes. A blocked urgent attempt
offers fallback. Blocked deferred work retains the previously selected
view. A ready attempt offers content with its payload. The check uses
`SuspenseTransitionsContract!Allows` on the actual frame. The publication
row records `view'`, so retaining the old live view can fail even when
the selected frame would have been legal.

The network supplies a reply tagged by attempt, member IDs and payload.
It can deliver the abandoned reply during a later attempt or after
publication. The retry can have the same member IDs and payload as the
abandoned attempt. A reply changes a live ticket only before its seal and
only for its owner. `SealUsesReceivedReply` uses the recorded walk change
to identify seal and compares the new seal evidence to the live reply in
the preceding state, including the no-reply case. Other steps preserve
any seal that remains installed. A matching owner, member set and
payload alone cannot establish delivery. A new ticket starts without a
reply. Restart saves the abandoned ticket's packet. Its later delivery
changes only the stale delivery flag, even if the live selection matches.
Installing a live reply must leave the walk and every other ticket
field unchanged. The driver must admit the actual packet or flag
change for each eligible delivery.

TLA tree/l2/composition-cohort/CompositionCohort.tla#SelectedViewAndOwner
TLA tree/l2/composition-cohort/CompositionCohort.tla#SealUsesReceivedReply

### B3: Applied receipts and the selected result

For QV, the queue applies a pure ordered fold that appends each selected
call ID. The check independently derives the receipt set from the prior
acknowledgements and the classes before the exclusive cut, and compares
its ordered word and the root frame's `applied` set. Each publication
offers a SuspenseTransitions view at that same cut. A blocked offer can
acknowledge new calls while retaining the identity and previous payload.
A retry can publish the result with an identical applied set. A ready
offer requires a sealed owned reply for IDs included in that frame. The
result check reads the installed view from the publication row and uses
the seal step check for provenance.

TLA tree/l2/composition-cohort/CompositionCohort.tla#AppliedReceiptsAndResult
TLA tree/l2/composition-cohort/CompositionCohort.tla#SealUsesReceivedReply

### B4: Membership and finish

For RT, the `ReconcilerContract!Request` position, the queue call ID,
and the input's cohort ID refer to the same submission. The mount and
urgent submissions have root IDs but sit outside the wrapped cohort.
A publication can finish only selected wrapped IDs with a sealed reply
and applied receipts on that publication. The seal step check connects
that reply to the live ticket before seal. The finish check adds those IDs
to the preceding frame's finished set, invokes `TransitionsContract!Pending`
with all started and still-unfinished members, and checks the caller's
empty display set when every member has finished. The display set is a
cohort observation. The SuspenseTransitions frame's `pending` field
describes its own offer and can clear on an urgent result while the
deferred cohort is still unfinished.

TLA tree/l2/composition-cohort/CompositionCohort.tla#MembershipAndFinish
TLA tree/l2/composition-cohort/CompositionCohort.tla#SealUsesReceivedReply

### B5: Finite service

The seven state and step checks are safety properties. `Serviced` separately
checks that all issued IDs finish and are acknowledged, the final root
frame has settled and painted, and any abandoned reply has been delivered.
The scheduler guarantee/weak fairness premises are weak fairness of the admitted submissions
(`Arrivals`), host steps (`Host`), and reply delivery (`Replies`). The
caller gives the first deferred walk its one host yield, supplies sync in
the chosen window, and services the live owner and the old packet. A
blocked publication leaves its work live. Its retry must receive the
current reply before seal. Root layout, any passive phase, and paint are
host turns, with the next attempt waiting for all of them.
The capture check requires a settled root and paint of the visible frame
before each new attempt. The seal check requires a live reply for the
mount and for every selection whose IDs were already acknowledged.
Both checks apply to every turn, including alternatives that would
still permit eventual drain.

TLA tree/l2/composition-cohort/CompositionCohort.tla#CaptureUsesSubmissionCut
TLA tree/l2/composition-cohort/CompositionCohort.tla#SealUsesReceivedReply

The finite inputs and one pause bound the host turns. Each group after
the mount has at most one blocked publication because it acknowledges the
whole selected group, and all later attempts for that group require a
reply before seal. Between captures a walk advances through finitely many
unit steps, each live reply is accepted at most once, and the stale
delivery bit changes once. Every nonterminal stable state has an enabled
submission, host turn or reply. A nonterminal deadlock would fail
`Serviced`, since stuttering there satisfies all three fairness premises.
Continuous enablement on a stalled suffix suffices for weak fairness.
Under those premises PT resumes or replaces the paused attempt, PV
publishes ready content, QV drains the
queue and publishes the separately delivered results, and RT finishes the
cohort and services the root's layout and paint obligations. The profile
makes no elapsed-time claim and models no expiry clock.

Each admitted submission, host action and reply must remain available
through its fair group and the actual driver. Every unfinished state
must also have a changing step. Fairness alone can exclude a stalled
suffix when the fair group remains enabled outside the driver.

The state before the turn determines eligibility. In particular a live
reply may also arrive before a first publication that could have shown
fallback. A stale reply may arrive while a later ticket exists. When
passive work is owed, the driver must retain both passive and paint
choices.

TLA tree/l2/composition-cohort/CompositionCohort.tla#CompositionCohortEnabled

TLA tree/l2/composition-cohort/CompositionCohort.tla#Serviced

## Boundary contract

The concrete action system here is the bounded TLA caller. Its independent
initializations align the empty root and SuspenseTransitions views, empty
ledgers and idle walk. `Issue` advances both submission ledgers and
cohort enrollment atomically. `Start` and `Restart` bind the render
ordinal to a selection. `Seal` binds structural completion and the
available result to one ticket. A reply frames the ledgers, root and view.
`Publish` is one step using `UpdateQueueContract!Publish` and
`ReconcilerContract!Publication`. It also consumes the ticket, writes the
boundary view, and updates completion and the recorded cohort observation.
Between seal and publication the late sync issue can append to the
ledgers. It cannot change the selected cut. Host layout, passive and
paint frame the queue, attempt and cohort state. The frame row records the
selected ticket, the actual installed view and the ledger deltas before
the next attempt can run. The capture and seal checks compare adjacent
states, so they cover steps that never enter the publication history.

The queue accepts empty preparations and adjustments and has no separate
noop acknowledger. The caller supplies the ID fold, fixed root child key
and name, two context slots and two equal synthetic store slots. Callback
logs are empty. An urgent publication has a modeled passive turn. The walk
span counts work units and is independent of the keyed child list. Replies
are authentic fixture inputs with the largest selected ID as payload.
Check membership and the upper bound against the captured set directly.
The alternate rejects a reply generator that selects the smallest ID
even when the seal and the installed view both use that reply.
The root context uses the largest applied ID, so it can differ from the
selected result. The model uses one boundary identity and no replacement
of the mounted child. FIFO Action execution, failures and optimistic
folds require different caller histories.

The product checks the links on reachable states and steps. The root and
queue primitives constrain their own effects, and the caller proves their common receipt cut, result
provenance and cohort finish by checking the resulting frames. Local
predicates alone leave those observations free to come from different
attempts. PT's choice checks apply to the frozen live render set. For an
already-acknowledged retry the queue primitive can replay the same word.
That retry is outside the `Reserve` explorer's unacknowledged-work guard.
The sealed branch uses the frozen-cut policy of `PublishReserved`. The
preempting branch abandons the old cut explicitly. The profile does not
apply `UpdateQueueClassSelection!Publish`'s publication-time sync guard
to the sealed branch.

## Sources

- [RenderPhase](0014-render-phase.explainer.md) supplies the walk, yield,
  resume, restart and completion operators.
- [Transitions](0021-transitions.explainer.md) supplies the scope and
  pending relations. [UpdateQueue](0010-update-queue.explainer.md) supplies
  the ordered call fold and class selection premises.
- [SuspenseTransitions](0044-suspense-transitions.explainer.md) supplies
  retained identity, fallback and completed content observations.
- [Reconciler](0060-reconciler.explainer.md) supplies request positions,
  atomic publication, layout, passive and paint projections.
- [TransitionSchedule](0445-transition-schedule.explainer.md) and
  [QueueSearch](0449-action-queue.explainer.md) give separate evidence for
  their own scheduling and service words.

## Invariants

- `INV-COHORTCUT` TLA tree/l2/composition-cohort/CompositionCohort.tla#CaptureUsesSubmissionCut. A new attempt captures the pre-step submission boundary and keeps it for its lifetime.
- `INV-COHORTOWNER` TLA tree/l2/composition-cohort/CompositionCohort.tla#SelectedViewAndOwner. A result publication has the reply sealed by its recorded walk owner.
- `INV-COHORTSEAL` TLA tree/l2/composition-cohort/CompositionCohort.tla#SealUsesReceivedReply. Every installed seal takes its evidence from the reply present at render completion.
- `INV-COHORTFINISH` TLA tree/l2/composition-cohort/CompositionCohort.tla#MembershipAndFinish. Each newly finished member comes from a selected, ready and applied publication for the wrapped cohort.

## Model

| Profile | Participants and deferred classes | Walk span | Calls and addresses | Maximum captures / publications |
| --- | --- | ---: | --- | ---: |
| [`CompositionCohort`](../tree/l2/composition-cohort/CompositionCohort.cfg) | 1, `d1` | 2 | IDs 1–3, exclusive cut at most 4 | 6 / 5 |
| [`CompositionCohort.alt`](../tree/l2/composition-cohort/CompositionCohort.alt.cfg) | 2, `d1` and `d2` | 3 | IDs 1–4, exclusive cut at most 5 | 6 / 5 |

Each profile has both arrival windows and explores delivery before seal
or a blocked offer for the first nonmount publication of each class
group. Only the paused arrival creates a discarded ticket. The mount
consumes one attempt, the paused branch can discard one, and the urgent
and deferred groups can each consume two. Every publication in the
profile counts once across its queue, root and boundary projections. The
walk, payload, and receipt bounds follow from these actions and inputs
without a state constraint that prunes an overflow.

PT and PV invoke `RenderPhaseContract!Start` and `Restart` directly with
the specified class and size. Those operators do not impose the
standalone explorer's class, size and attempt budget. The caller can
capture six attempts, so its history does not fit the two/three-attempt
render profiles. PT and RT use the scope and pending predicates directly.
Those relations have no explorer request alphabet or word limit in their
arguments. The two checked membership sets arise from the actual ledger.
For QV the direct queue operator accepts the supplied cut and pure fold.
The standalone generation budget does not justify those cuts, the linked
class pair, or an arbitrary count of replays. `SuspenseTransitionsContract!Allows`
has no publication limit. PV and QV can reach five publications and use
their own result alphabet. Those histories exceed the standalone
SuspenseTransitions profiles. For RT the root operator accepts more than
the standalone one/two request samples and one publication. Its two
reader positions per source are enforced inside the relation and are
preserved exactly. These are direct bounded checks of the imported
relations on the composed history, with no cutoff or extension to larger
React traces inferred from the leaf explorers.

## Rulings

This evidence addresses pair assessment for the exact finite caller. Joint profiles and exact matching govern
the promoted environments and the audit. Applying these pair checks to a
React execution requires an independent correspondence for scope and
class selection, issue and cut boundaries, ownership and completion,
root receipts, and the observed frame and cohort. A physical lane mapping
for the abstract linked classes and getter provenance for the two store
slots require independent evidence.
There is no further ruling needed for the four bounded rows. Arbitrary
arrival and cancellation histories and broader React correspondence
remain outside their evidence.

## Verification and completion

The recorded profiles used native everystate 0.4.7.

```sh
output=$(mktemp -d)
printf 'Results in %s\n' "$output"
react-tla check --only CompositionCohort --only CompositionCohort.alt --timings --timings-json "$output/composition-cohort-followup-timings.json"
```

Both profiles check five state invariants, two action safety properties
and `Serviced`. The primary explored 500 generated and 303 distinct
states. The alternate explored 581 generated and 349 distinct states.
The early-resume control fails immediately after resuming with sync
outstanding. Separate controls drop the linked class at capture and
admit an old reply with the same IDs and payload. The blocked-view
control chooses fallback for retained
content. The receipt controls substitute submitted IDs for applied IDs
and promote a receipt to a result without a reply. The finish control
finishes on acknowledgement. The fairness control still requires mount
and stale-reply service and can stutter while a later current reply is
owed.

Three controls target the capture, seal and installed-view links. The
alternate truncates the first `d1` cut in the paused branch and omits
`d2`. `CaptureUsesSubmissionCut` fails at capture, before the ticket is
discarded. An unreplied deferred walk seals with an invented reply in
the second control. `SealUsesReceivedReply` fails at seal even though
the packet fields match. The third preserves the old live view on the
last ready publication. `SelectedViewAndOwner` fails on the installed
frame, and the same change independently fails `AppliedReceiptsAndResult`.
Recording a planned view in place of the installed one used to hide
that fault. The seal check now also requires each publication to append
one row with the actual pre-step and post-step views, ticket, receipts,
queue word and cohort membership. Compare the entire previous history
to the prefix of the new one. This catches a later publication changing
an earlier pending flag. Other steps preserve the history. The delivery
controls reject retagging an abandoned packet with a matching selection
and installing a reply as part of the render walk.

Temporary negated reachability probes exercised the unmodified actions in
each profile. Probe violations are expected and establish a witness, with
the initial state included in the counts below.

| Reachable observation | Primary trace states | Alternate trace states |
| --- | ---: | ---: |
| Sync restarts a paused walk at the complete pre-step cut | 18 | 20 |
| A nonmount walk seals with the no-reply marker from its live slot | 19 | 22 |
| Urgent fallback after preemption applies mount and urgent IDs, cohort still unfinished | 22 | 25 |
| Blocked deferred ticket keeps content after a post-seal sync issue and acknowledges the cohort at the frozen cut | 21 | 24 |
| A later reply finishes an already applied cohort without growing the receipt set | 38 | 43 |
| Old reply delivered during a live attempt with matching IDs and payload and a different owner, leaving its reply slot empty | 28 | 31 |

React pin `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` is the repository
context for this check. Verification here used the abstract caller only.

## Pinned lanes

<a id="pinned-lanes"></a>

Cohort captures the task lane from the live root mask and expands the
render set with the supplied transition entanglement. The linked
alternate's two participants can share a render while only one leads
the task. On restart the paused task lane participates in selection.
An urgent lane preempts it, while a plain resume keeps the lane and the
captured render set. The branch after seal retains its original
publication. Waiting for a modeled reply concerns the cohort's result
and ownership. It does not set a React root suspension bit in this
projection. The ordinary and wrapped allocations retain each original
deferred leader across the two fixed rank profiles, with the same
member IDs, stale-reply and sealed-cut checks. The original envelope
is checked separately and still permits a different eligible leader
on successive captures. See
[LLP 0461](0461-composition-queue.explainer.md#pinned-lanes).

TLA tree/l2/composition-cohort/CompositionCohort.tla#PinnedLaneTurns

Generated and distinct state counts are 500 / 303 in the primary profile,
581 / 349 in the ordinary alternate and 581 / 349 in the wrapped
alternate. The original alternate envelope reaches 1210 generated and 724 distinct states.
All four checks drain. Run `pnpm test conformance/observations/joint-lanes`.
