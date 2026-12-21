# Root composition pilot

**Type:** Explainer
**Status:** Active
**Systems:** RenderPhase, CommitPhase, Effects, EffectsRefs, Refs, Reconciler and RenderCommit

## Intent and status

A completed render walk is bound to one claimed commit, one root
publication and its later layout, paint and attachments. This binding
covers the seven root rows of the
[assessment](0459-composition-assessment.guide.md) and its
[pair inventory](composition/pairs.tsv). The claim is conditional on the
caller and observation scopes below.

| Pair | Disposition | Evidence |
| --- | --- | --- |
| ER | joint | RootComposition#EffectLog checks the complete phase log for one retained effects owner, including the mount, changed and equal dependency cases. |
| FR | argument | The selected published name is the EffectsRefs target. Replacement clears the held value at publication, and layout finishes that same publication. RootComposition#AttachmentTiming checks the per-name projection. |
| IP | argument | Completion supplies the sole offer. Claim consumes it and begins CommitPhase with the ordered positions of that exact completed walk. |
| IR | joint | RootComposition#SharedWindow and RootComposition#ServiceEnabled check the shared mutation and layout windows, debt fixed at claim and the service steps that discharge it. |
| LR | argument | With a single object ref, removing the attached name projects to Detach and layout of an unattached visible name projects to Attach. RootComposition#AttachmentTiming checks that the incoming name stays clear until layout. |
| PW | argument | An offer carries the whole walk and its frozen frame. Consuming it starts RenderCommit with the next publication ID, even when earlier attempts were discarded. RootComposition#FrozenProposal checks that the frame stays fixed for the attempt. |
| RW | joint | RootComposition#SharedCycle, RootComposition#EffectLog and RootComposition#PublicationOwners check that both views observe one frame, window, callback log and paint counter. |

## Behaviour

### B1: Claim the completed walk

Give an attempt a fresh ID at start. Freeze a nonempty extension of the
applied request prefix and build its frame from the last request in that cut.
A later submission only appends to the request sequence. Finish records all
begun units and offers the resulting snapshot in the same action. Unwind and
discard of an unclaimed completion invalidate the offer and record the rejected
attempt. Claim copies a ready offer into the active slot and clears ready
while opening the commit window. `FrozenProposal` checks every step of the
same attempt, including Finish, against the previous proposal. Offer ownership
alone would admit replacing the proposal and offer together.
At start it checks the consecutive attempt number and budget, selected
prefix, context, store pair and child identity independently of the frame
builder. With at most one child, a matching description retains its
position and name. Every fresh name must use the publication ID and
position, so the attachment observer covers its generation.

TLA tree/l2/composition-root/RootComposition.tla#CompletedTicket
TLA tree/l2/composition-root/RootComposition.tla#FrozenProposal

### B2: Publish and observe the same claimed frame

The active ticket stays fixed through layout and any passive debt. Publication
installs its frame and records the supplying attempt. It also keeps only
surviving attachments and retires removed names. Layout attaches the visible
names and identifies the attempt that supplied that frame. Paint identifies
the supplying attempt of the frame it observes. Discard preserves root
observations and commit and effect state. Unwind or discard of a ready
offer adds only the current attempt to the complete rejection history.
No other turn may edit that history. An abandoned and later successful
attempt may propose the same next publication ID and the same name tokens.
Only the successful attempt enters the publication ledger.

TLA tree/l2/composition-root/RootComposition.tla#PublicationOwners
TLA tree/l2/composition-root/RootComposition.tla#AttachmentTiming
TLA tree/l2/composition-root/RootComposition.tla#DiscardIsPrivate
TLA tree/l2/composition-root/RootComposition.tla#SharedWindow

### B3: Project phase-specific callbacks and paint

Use one persistent owner at position 1 with one layout and one passive slot.
Both dependencies come from the frame's context. Mutation exposes the new
frame and the layout cleanup list together. Layout exposes layout setups
and updates attachments. Claim fixes passive debt for mount and changed
dependencies. The passive turn emits cleans before setups. On equal deps
the layout step closes the local effects stage with an empty passive list.
Paint can occur during passive debt or after settlement. The RenderCommit
projection checks Begin, Mutation, Layout, Passive and Paint on that shared
state, with stutters for private activity.

TLA tree/l2/composition-root/RootComposition.tla#EffectLog
TLA tree/l2/composition-root/RootComposition.tla#SharedCycle

### B4: Service a claimed commit and a pending paint

The caller supplies weak fairness for the concrete union of publish, layout
and passive service, and separately for paint. Each expected service
action must be available through both its fair relation and `Next`.
Otherwise the scheduler can exclude stuck behaviors from the fair spec
even when the driver omits every commit turn. Removing commit service
from `Next` previously left 246 passing states in the primary profile.

The driver must also admit each submission, placement, bounded render
cut, walk operation and eligible abort. Completed work permits claim or
discard. These checks establish availability before the fair windows. Other actions preserve the applicable service
guards until that turn occurs. A claimed commit reaches layout and
discharges its passive debt. For every published ID a paint eventually
reaches at least that ID. The observer may skip an intermediate paint.
Open, paused and completed-but-unclaimed work can stutter. Service here
gives neither a render completion deadline nor eventual service of
pending requests.

TLA tree/l2/composition-root/RootComposition.tla#ServiceEnabled
TLA tree/l2/composition-root/RootComposition.tla#ClaimedDrains
TLA tree/l2/composition-root/RootComposition.tla#PaintCatchesUp

### B5: Exercise the boundary on reachable states

Prose-only. Invert a state or step observation to find witnesses in each
profile. The late-finish probe restricts start to the latest request
available at capture. A finish with a longer submitted prefix already in
the source state therefore witnesses an intervening submission. Every such
path is admitted by the original start choice. Change producer, observer or
service steps and select the target property alone to confirm a violation.

## Sources

The pilot reuses the [RenderCommit](../tree/l1/render-commit/RenderCommit.tla)
offer/claim and phase mapping, the [RootEnvironment](../public/environments/RootEnvironment.tla)
frame builder, and the public root actions. [Reconciler](../tree/l2/reconciler/Reconciler.tla)
models two actual sampling steps, readiness, class choice and invalidation of
stale work, with a four- or six-position tree projection. Those operations
are outside this pilot's synthetic fixed-input observation. The
[publication boundary](0040-render-commit-cycle.explainer.md#boundary-contract),
[refs behaviour](0017-refs.explainer.md) and
[sealed ticket observations](0451-commit-observations.explainer.md#b1) give
the nearby React evidence and its scopes. A root frame is an observation at
publication. Mutation cleanup callbacks may see intermediate host state.
Model paint records a paint opportunity. [R-403](#r-403) checks the two
publications of the replacement word on a React mutation host, and
[R-402](#r-402) checks the queue pilot's connection from lane selection
through root receipt and commit service.

## Boundary contract

The adapter supplies one root, one deferred class and a chain containing
the persistent effects owner and at most one keyed host child. A child
description is a key/type pair. Its token is retained while that
description survives. New names use the publication ID and position.
Both ordered context readings come from the selected payload, and both
store readings are the one configured store value. This supplies legal
abstract readings. A React caller still has to establish the real
reader, context and store mapping and how a suspended or interrupted
render selects, invalidates or resumes a cut. The adapter admits prefix
coalescing and no dynamic dependency vectors, reentrant callbacks,
development replay, ref retargeting, imperative handles, or host
callbacks inside its atomic actions.

| Shared state | Mapping and ownership |
| --- | --- |
| Work and offer | RenderPhase `recorded` is an attempt ID. Finish copies it and the proposal into `ready`. Commit atomically claims `ready` into `active`. Only Publish takes an attempt into `owners`, indexed by root publication ID. |
| Tree and visible frame | CommitPhase receives consecutive positions of the offered one- or two-unit chain. Position 1 holds the root frame. The optional position 2 represents the keyed child. RenderCommit `screen` is the batch of root `visible`, with the same ID. Its `ticket` is the batch of `active` while held and the screen after release. |
| Phase and debt | CommitPhase before-mutation maps to RenderCommit mutation and Reconciler settled. CommitPhase mutation maps to layout in both. CommitPhase idle with debt maps to passive in both. Debt-free idle maps to RenderCommit idle and Reconciler settled. The caller bars paint and a second claim in before-mutation. |
| Effects and attachments | EffectsContract owns the two local slot lists. The adapter converts codes 1 and 3 into slot 1 layout cleanup and setup, and codes 2 and 4 into slot 2 passive cleanup and setup. Reconciler and RenderCommit use the same callback sequence and paint counter. The root owns the attached-name set. |

Submit and the one yield flag pulse can interleave with service. They
preserve the captured prefix and all commit observations. Paint can
service an earlier published frame while another attempt is open, paused
or ready. A claim excludes another start until layout and any passive debt
drain. Observations use the active ticket frozen before those later
submissions. Commit windows and held names are observed at action
boundaries.

## Model

### Conditional argument for IP and PW

Initially both offer slots are empty. Induct on steps. Start computes its
frozen frame with the current publication ID plus one and a valid prefix,
and `P!Start` allocates a fresh attempt. Between start and claim, visible
is unchanged. Submissions preserve earlier request entries. Walk steps
cannot write the slots. Only Finish creates a ready offer, in the same
step that `P!Complete` requires all positions begun and records the
current attempt. A discard clears that offer, and future starts use higher
attempt IDs. No publication or commit result is needed to establish any
of these producer facts.

For IP, Claim opens CommitPhase only with this ready value. The position
sequence is ordered and distinct, and its length is the completed walk's
span. Release after layout or flush gives the next claim an idle machine
with no old debt. For PW, the same Claim moves the RenderCommit projection
to mutation with the frozen frame ID one ahead of screen, regardless of
gaps between attempt IDs, and with the same values that Publish will
install. Previously rejected IDs cannot return through either offer slot.
During an active claim, cancellation can only apply to a nonexistent
ready offer or a nonexistent incomplete walk, so the claimed data frame
is stable. Root view updates and paint leave the producer proof intact.
These are prefix arguments for the given ownership discipline. A bare
CommitPhase or RenderCommit Begin accepts caller-supplied data and alone
cannot establish the walk's origin.

### Conditional argument for FR and LR

Select the single keyed child slot. Let target be its current visible
name or `"clear"`, and held be the one attached name or `"clear"`.
Choose a distinct clear sentinel and abstract instance tokens that encode
root lifetime names injectively. For LR use an object ref for this slot,
with an unused disjoint handle alphabet and zero cleanup debt.

Both projections initialize clear. At publication the root intersects old
attachments with new names. If the target stays the same, that preserves
held. If the target changes, that clears held. At layout the root writes
all currently visible names and hence held equals target. Submissions,
render and its discard, the pre-mutation claim, passive settlement and
paint all stutter on those names. This derives EffectsRefs Publish and
Finish including the await-layout window, with stutters on every other
step. For Refs, a lost held token is one Detach in publication. Layout
adds a new token only when it was clear, which is Attach in object mode.
Preserving or clearing an already empty slot stutters. No attachment
axiom needs to be imported from either receiver. Serial publication and
layout make this induction valid through replacement, retention and
removal. Equality of names across frames denotes a continuing lifetime
in the root projection. A host observer needs its own lifetime adapter.

The executable EffectsRefs projection uses one instance per possible
name `<<generation, 1>>`. For that name, the target is live exactly when
visible and the held value is live exactly when attached. Root layout
maps to `await-layout`. Root settled and passive map to `settled`.
`AttachmentTiming` checks Publish on a frame change, Finish on layout exit,
and stuttering on other observations. Together with the one-slot
attachment invariant, this checks the timing used by the Refs argument.

### Bounds and progress by pair

The checked words admit any order of offered, private and service turns
allowed by the model, including request arrival between capture and claim.
A new publication strictly extends the applied prefix, so there are at
most two or three publications respectively. A start guard caps attempts
at three or four, independently of how many publish. There is no state
constraint or symmetry pruning. The two guard choices and all constants
belong to their own profiles.

| Pair | Explorer versus operator | Safety and progress |
| --- | --- | --- |
| ER | The standalone Effects explorer uses three/four slots and dependency maxima two/one, with different setup code offsets. The pilot calls the operators with exactly two slots and dependencies in 0..2, and compares the translated logs. The standalone root explorer publishes once, while the root actions allow successive frames. | Mount, changed-dependency cleanup and setup, and equal-dependency skips are checked on the same frame. Passive service uses the continuously enabled turn after layout. This scope has a retained owner, whose slots are separate from the keyed child's ref. |
| FR | The EffectsRefs example explores two/three target symbols and three/four commits with a commit constraint. Its public Publish and Finish take the mapped target and have no history cap. The argument uses equality of the current and next token; there is no retired-token compression. | A replaced or removed target becomes clear before layout. A settled held value comes from layout of the shared publication. Weakly fair layout services the selected target for a claimed frame. |
| IP | RenderPhase's standalone size is four and the cap is two/three attempts. The pilot passes size one or two and one deferred identity to Start, with its own three/four-attempt guard. CommitPhase's explorer enumerates up to three/four nodes and two/three commits. Its Begin checks actual node membership and distinctness; the pilot constructs both. | The same offer supplies the complete walk and the distinct tree. There is no obligation to resume, finish or claim an attempt. After claim the indicated service drains. |
| IR | The standalone root contract samples cap requests at one/two and can publish one frame. CommitPhase's Begin and the root publication operators can be called repeatedly. The checked prefix extension gives a separate bound on the union of actual commits. | Each begin fixes one debt flag. Publish and layout change their shared window once. Flush clears the old debt before another claim. Commit service is weakly fair. |
| LR | Refs' explorer has one/two instances and two/three handles. Direct Attach admits supplied values. Use name tokens within the actual pilot alphabet, with a disjoint unused handle sentinel, and carry retired names in the root. The argument is instance-parametric under injective naming, not transfer of the explorer's tiny inventory. | A removed name detaches during publication and replacement attaches at layout. Root layout service suffices for the projected Attach; a fresh standalone ref action is never required to service an independent queue. |
| PW | The RenderCommit work explorer has two/three work units, two/one slots and three/two attempts. Its public Begin accepts an increasing batch ID without a walk budget. The claim argument uses the captured frame and separate attempt ID at the pilot bounds. | Completion plus a non-revoked offer gives the exact batch, and discard cannot owe any service. Weak fairness applies after claim, not to the work walk. |
| RW | The root work model uses a larger tree projection and RenderCommit's work explorer restricts paint to CommitPhase idle. The pilot checks the public relations directly, with the same two-reader fields and a one/two-unit chain, and covers paint with passive debt. No exhaustion of either separate explorer supplies this joint result. | Mutation, layout, passive and paint agree on frame and log. The finite publication bound plus fair commit service and paint gives eventual paint at or past each published ID. |

In a commit window, only the indicated successor service turn changes
the window. `ServiceEnabled` checks it stays available and advances
the window. Submission appends the chosen request and placement installs
effects. Finishing must create an offer, discarding must cancel the
attempt, and claiming must move the offered ticket into mutation. These
outcomes rule out stuttering implementations even before any service
is owed. This lets weak
fairness of the union force that turn without assuming that another
participant will act first. Paint may be disabled by a subsequent claim
until that claim reaches layout. There are finitely many claims because
each one publishes before the next and publication extends the applied
prefix. After the last relevant layout, a pending paint remains enabled
until serviced. Each reachable prefix can be extended fairly by stopping
inputs, draining any claim, then serving any remaining paint and
stuttering. The model allows paused or discarded work without a committed
successor. No clock or strongly fair action is used, so the root work
model's separate clock and starvation claims do not transfer.

## Invariants

- TLA tree/l2/composition-root/RootComposition.tla#CompletedTicket establishes current completed ownership for both offer slots.
- TLA tree/l2/composition-root/RootComposition.tla#PublicationOwners relates published, laid-out and painted IDs to the attempt ledger, and attachments to visible names.
- TLA tree/l2/composition-root/RootComposition.tla#SharedWindow relates the counters and debts at each phase.
- TLA tree/l2/composition-root/RootComposition.tla#ServiceEnabled checks the actual service actions for each applicable window.

## Rulings

Pair assessment covers the conditional
composition claims above. Conditional progress and weak fairness
govern the explicitly fair service. The rules for [joint profiles and exact matching](0458-joint-profiles.guide.md)
continue to govern joint disclosure and audit notices.

## Verification and completion

Run `react-tla check --only RootComposition --only RootComposition.alt` for
both configurations and their declared controls. Run
`pnpm exec vitest run test/contracts/composition-root.test.mjs` to check exact
exhaustion counts and the witnesses and controls. Both run without a React
build. Native everystate 0.4.13 with one worker exhausted both profiles
and rejected 29 controls per profile on their named properties.

| Configuration | Word and caps | Generated | Distinct |
| --- | --- | ---: | ---: |
| [RootComposition.cfg](../tree/l2/composition-root/RootComposition.cfg) | Replace `a` with `b`, contexts 1 and 2, store 0, two requests and three attempts | 1,095 | 500 |
| [RootComposition.alt.cfg](../tree/l2/composition-root/RootComposition.alt.cfg) | Retain `a` then remove it, contexts 1, 1 and 2, store 1, three requests and four attempts | 5,902 | 2,419 |

In both profiles, inverted observations reach a partial pause, an unwind
after an earlier publication, a discarded completed offer, and a later
attempt that attaches and paints after attempt 1 is rejected. Both can
paint before passive drains. The primary reaches a cleared ref between
replacement publication and layout. The alternate reaches retained
object identity with an empty equal-dependency log, and final removal.
Both profiles reach an unattached valid mount, a finish after an intervening
submission with a same-size alternative cut, and a publication with required
layout cleanup after a context change.
The [declared mutations](../tree/l2/composition-root/RootComposition.mutants.mjs)
exercise incomplete and stale offers, discarded-name attachment and
retirement, discarded paint and layout callbacks, lost debt, a wrong
projected ticket, disabled layout and passive service, and omitted paint
fairness. Three more controls isolate attachment timing, frozen capture,
and exact callback membership. Early attachment satisfies
`PublicationOwners` and `SharedCycle` but fails `AttachmentTiming`.
Replacing the proposal and offer together, with the same attempt and
publication IDs, satisfies `CompletedTicket` and `SharedCycle` but fails
`FrozenProposal`. Suppressing layout cleanup on a valid publication
satisfies both public publication relations and fails `EffectLog`.
The positive profiles exhaust with zero states left on queue.
Pass `--timings-json root-composition-timings.json` to the model
command for the two profile keys, statuses and counts used in the bound
ledger.

## Runtime correspondence

The source replay is `pnpm exec vitest run conformance/observations/joint-runtime`. The captures isolate the
headless mutation renderer and Scheduler mock in development mode. The pin
is `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. The loader checks the local
React source HEAD and build stamp, and the test checks the pinned React
bundle's actual `React.version` of `19.3.0`. The release capture uses the
lockfile's `19.3.1` React with `0.34.0` reconciler and `0.28.0` Scheduler,
without reading release fiber or hook queue internals.

The two phase probes derive observation words from the existing model actions.
They consume the captured rows in order along one path. An inverted
invariant finds a path reaching the full length and settled end state.
An inverted prefix invariant stops at a sampled phase boundary without
requiring settlement. A bad word must exhaust the constrained graph
with no witness. Parser errors, evaluation errors and timeouts fail
the test. Unobserved internal actions can stutter through the monitor.
Cleanup and publication can emit two rows from one model action,
as can passive cleanup and setup.

The catalogue and conformance tests check the complete violation report
and the `observed` binding in every queue and root frame. A two-row
advance must consume one of those pairs. A prefix ends on first reaching
its length. A full witness can include later internal actions to settle.
The linked probe has no cursor. Its last frame must reproduce the
publication IDs in `commits` and, when inspection is enabled, the
recorded `turns`. Absence requires a completed, drained search.

## R-402

INTENDED. The [queue probe](../src/models/replay/joint-runtime/QueueRuntimeTrace.tla)
checks the [primary joint queue pilot](0461-composition-queue.explainer.md)
with `Linked = FALSE`, passive debt, two numbered updates and a two-node
render chain. The application remains idle. The first update appends 1
inside `startTransition`. A Scheduler slice yields after the retained
reducer owner reads the draft `[1]`, with the host frame still empty.
The second update appends 2 at discrete priority, either while the
transition is paused or from the first `prepareForCommit` callback.

| Sync dispatch | Pin render masks | Published frames on both builds | Intermediate queue at the pin |
| --- | --- | --- | --- |
| While paused | 256, 2, 256 | `[2]`, then `[1,2]` | At the sync layout, base state `[]` retains update 1 at lane 256 and a replay copy of update 2 at lane 0. The root still owes lane 256. |
| During commit preparation | 256, 256, 2 | `[1]`, then `[1,2]` | At the first layout, base state `[1]` has an empty base queue and the root owes lane 2. The resumed draft belongs to the first attempt. |

The capture ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/joint-runtime/queue-capture.mjs`) uses React's
scheduling profiler to record dispatch, render and commit masks. It samples
the yielded and claimed work-in-progress hook, separately samples the
committed hook at layout, and reads the root's pending mask after each dispatch,
after yield and at layout. The queue view derives the committed base from
the first skipped ID in the captured cut. The remaining queue keeps the
original lane for skipped IDs and uses the unconditional lane for later
included IDs. At the pin this follows the skip and `NoLane` clone branches
of `updateReducerImpl` in `ReactFiberHooks.js`. In `ReactFiberWorkLoop.js`,
`markRootFinished` removes the completed lanes before commit preparation.
The monitor therefore projects pending classes at an in-window submission
with the claimed class excluded. The host's `resetAfterCommit` sees the
new host frame before React assigns the finished fiber to `root.current`.
Layout samples the newly current fiber. The release comparison uses
the reducer value, host props and effect callbacks at these boundaries.

In each history the begin row matches the sealed batch, the publication row
matches its batch and root context, and layout matches the published root
receipt IDs and frame. The host's last-action field supplies the restricted
context observation. Render start matches the class and attempt at reservation.
The monitor also checks `SchedulerEnvironment!RootChoice` on that same
transition, as in `QueueComposition#ReservationCut`. Reservation uses
the [ranked selector](0461-composition-queue.explainer.md#pinned-lanes).
A repeated profiler lane alone cannot identify a continuation. On both
builds the fixture numbers every invocation of Panel after the mount
and carries its number through the host props. Both words yield at
invocation 1. With sync during preparation the two claim and publication
numbers are 1 and 2. No new Panel invocation intervenes before the first
claim, and the host installs the yielded draft. With sync at the pause
the numbers are 2 and 3. These observations identify the Panel work
in these traces without asserting identity of every fiber on the stack.
There is one deferred bit, so distinct deferred grouping,
entanglement, suspended lanes, expiration and task-heap policy lie beyond it.

The controls retain the final frame while changing a first receipt,
changing the selected lane, retaining a lane on a replay
copy, clearing a pending lane too early, substituting the canceled owner,
using a new fiber frame at host reset, or moving dispatch or cleanup across
the observed commit boundary. These planted contract violations are
unreachable. A release control that moves dispatch immediately before
prepare is admitted by the separate sealed-arrival path. The same frame
word alone leaves these two late arrival windows ambiguous. The monitor
uses the observed callback order to choose the path. The prefix through the first queue publication
reaches its sampling point but fails the full-history check. This control
truncates the observed word and makes no claim about service, applying
[R-051](0015-commit-phase.explainer.md#r-051).

The observer projects effects from the retained reducer owner and omits its
bootstrap cleanups. Mutation cleanup is a callback observation, with no
claim that the host was atomic while that callback ran.
[R-072](0040-render-commit-cycle.explainer.md#r-072) applies. The synthetic
second effect position, paired reader and store values, application
continuations and model paint remain outside the capture. The transcript
relates two exact schedules and carries no liveness claim.

## R-404

MODEL-CORRECTION for the two altered histories in the
linked interruption check ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/joint-runtime/counter.test.mjs`).
The [monitor](../src/models/replay/joint-runtime/LinkedRuntimeTrace.tla) uses the
existing linked QueueComposition caller. It matches the complete
ordered scheduler word and both mutation receipts at settlement. It
requires one canceled ticket and all three applied IDs. This projection
does not determine the relative order of unobserved host and scheduler
actions. The phase probes above check those boundaries separately.

On the development mutation host, dispatch A then B, yield and dispatch
sync. The yield takes label 3, so the sync request has ID 3 and label
4. The pin and 19.3.1 both publish the empty mount, then `4`, then
`124` at counter positions 0 and 9. At the pin, position 0 assigns
A and B lanes 256 and 512. Position 9 assigns 131072 and 256. The task
starts on 256 in both cases and the hook renders both transition lanes.
The sync task on lane 2 displaces the yielded task before commit. The
root still owes both transition lanes after the first update commits.
The next hook queue contains a lane-zero replay copy of request 3.
Only the pin supplies private task and queue evidence. We infer
cancellation from replacement of the yielded render before publication.

At wrap, changing start, yield and cancellation together to name the
first dispatch leaves all receipts intact but loses the witness.
Publishing the deferred IDs first also loses the witness despite an
unchanged drain. These altered histories contradict the pinned choice
and observed receipts under [R-401](0461-composition-queue.explainer.md#r-401)
and [R-402](#r-402). Neither is a React failure.

## R-403

INTENDED. The [root probe](../src/models/replay/joint-runtime/RootRuntimeTrace.tla)
checks the replacement word with two attempts, two publications, one real
context read per render, one retained layout/passive owner and a keyed host
child. It submits two serial deferred root updates. At claim the
capture ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/joint-runtime/root-capture.mjs`) records the proposed
context/key and the currently published host row and held refs. At reset
it records the new row and both object refs. At layout it records the row
and checks that the attached object is the actual host child. At the pin,
the render starter's ordinal also binds the claim, layout and passive
callback to the same attempt.

Both builds claim the first frame with the host empty, publish `(1,a)`
with the ref clear, attach `a` during layout and service passive setup.
The second claim observes `(1,a)` with `a` still attached. The replacement
publication exposes `(2,b)` with both refs clear. Layout exposes `b`
attached, and passive cleanup of context 1 precedes passive setup for
context 2. The trace reaches the replacement publication prefix and the
end of passive service. Replacing the claimed key while retaining the
published key and making the incoming ref attach at publication are
planted contract violations rejected on both builds. The early-attach
control exercises the same boundary as [R-395](0468-composition-discharge.guide.md#r-395).

The shape is one persistent effect owner with one keyed target at a time.
The sampled key names map injectively to model child tokens in this word.
The model's second context slot and both store slots are fixtures. Yield,
discard, equal dependencies and the alternate remove word retain their
model evidence. Paint is an abstract service step in the witness and
has no runtime sample.
