# Queue composition pilot

**Type:** Explainer
**Status:** Active
**Systems:** One update ledger, render attempts, commit phases, root frames, search Actions and reducer values

## Intent and status

[QueueSearch](0449-action-queue.explainer.md) drives the queue and
application for conditional discharge of the [assessed pairs](composition/pairs.tsv).
Five pairs use one bounded joint model. QU has a
fold argument with a bounded regression check. The guarantee applies
to the stated bindings and observable fields.

| Pair | Discharge | Claim |
| --- | --- | --- |
| IQ | joint | QueueComposition#MutationReceipt ties a CommitPhase mutation to the single consumption of the completed ticket, including its exclusive cut and exact receipt. |
| PQ | joint | QueueComposition#RenderBinding and QueueComposition#ReservationCut tie the RenderPhase class and completed walk to the reservation. Only the paused pre-seal attempt is canceled. |
| QR | joint | QueueComposition#RootReceipts binds the root frame's request IDs to the queue acknowledgements and its context to the last-write projection of the same word. |
| QT | joint | QueueComposition#SearchBinding retains QueueSearch's receipt and rebase checks, correlates the search frames with the serviced queue ticket, and checks stale replies, serial Action results and rejection. |
| QU | argument | The queue Result and UseReducer Fold agree by ordered concatenation for one pure reducer, common base and complete, adjustment-free word. ReducerValue exercises the drained slice. |
| QW | joint | QueueComposition#BatchPayload and QueueComposition#MutationReceipt bind the ordered fold in the completed RenderCommit batch to the same ticket's queue publication. |

## Behaviour

<a id="b1"></a>
### B1: Project one ledger

Submission appends an increasing ID with a singleton class. One
QueueSearch dispatch writes the ledger and the staged hook list and
appends the matching root request. Transfer moves the staged list
to the shared list. Reservation drains the latter into durable
history. The concatenation `durable ∘ sharedPending ∘ staged`
therefore represents the submitted word, including across abort.
The queue adapter maps `Ledger` to requests, `receipts` to
acknowledgements, `screen` to value, and `selected` to the reserved
classes. The model supplies an empty preparation inventory and empty
adjustments. Host walk and lifecycle microsteps stutter on the
QueueSearch projection.

At mutation, use `PublishReserved` on the original exclusive cut
and reserved classes. The replay operator `Publish` additionally
requires outstanding sync to be in the selected cut. That guard
would disallow the checked late arrival. This binding uses the
reserved relation with the render-side interruption check in B2.

TLA tree/l2/composition-queue/QueueComposition.tla#QueueProjection

<a id="b2"></a>
### B2: Choose at reservation and complete the walk before sealing

At reserve, read all then-unacknowledged IDs. The existing lane
projections select sync if present, otherwise the deferred root
class with the explicitly linked class in the alternate profile.
Reserve starts the matching RenderPhase attempt, captures
`Len(submitted)+1` and drains the transferred calls. The first
deferred attempt begins one node and pauses. Resume keeps the
attempt and cut. Seal coincides with RenderPhase completion of all
nodes and samples the already-drained word.

An urgent call at the pause is staged and transferred. It causes
unwind and invalidates only that ticket. The durable prefix, old
acknowledgements and recorded publications survive. The next
reservation starts a fresh sync attempt. Urgent input immediately
after seal or inside the before-mutation window leaves the seal
intact. That call is at or beyond the exclusive bound of the
finished offer, so a later reservation services it. The schedule
includes those three arrival positions and one pause.

TLA tree/l2/composition-queue/QueueComposition.tla#RenderBinding

TLA tree/l2/composition-queue/QueueComposition.tla#ReservationCut

<a id="b3"></a>
### B3: Consume the sealed receipt at mutation

CommitPhase Begin supplies the completed chain of distinct node
IDs and fixes the passive bit for this commit. Check the bit and
initial debt against the caller's selected passive choice. It leaves the queue
value and receipts alone. The snapshot made at seal carries the
attempt ID, exclusive cut, classes, prior receipts and result word.
For each receipt, the new IDs are exactly the IDs below the cut
whose classes were selected, excluding IDs already acknowledged.
The cumulative set is their union with the prior receipts.
QueueSearch computes its receipt from the submission ledger at
publication. The sealed snapshot computes its word separately
from durable history at completion. Mutation compares the two,
then clears the offer and releases the work slot. Layout and any
passive flush leave queue visibility unchanged.

With deferred IDs `1..w` and urgent ID `u = w+1`, early arrival
consumes ticket 2 with cut `u+1`, receipts `{u}` and word
`<<u>>`. Ticket 3 then rebases to `<<1,…,u>>` while retaining
`u` in the receipt set. Both late arrivals consume ticket 1 with
cut `u`, receipts `1..w` and word `<<1,…,w>>`. Ticket 2
consumes the next cut and appends the urgent call in the rebased
word. A receipt set can grow while the old visible word is a
non-prefix of the new one.

TLA tree/l2/composition-queue/QueueComposition.tla#MutationReceipt

<a id="b4"></a>
### B4: Carry the completed value through the render-commit window

Use the attempt ID as the RenderCommit batch ID, so cancellation
can leave a gap. Its first chain slot is the queue fold and its
remaining slots are fixed in the caller. Begin binds this batch
to the seal. Check the offer and installed frame field by field against
the seal and published receipt respectively, independently of the batch
constructor. Slot one carries the full ID word, and exactly one zero
follows it per deferred lane. The mutation that consumes the queue receipt also
installs this batch. The caller supplies a retained chain, one
slot per phase per node, ordered mutation/layout logs and the
optional passive cleanup/setup log. There is no suffix deletion
in this chain. At each cut reconstruct the expected callback sequence
from the count of publications, commit phase, debt and caller's
passive choice. Both the batch and root ledgers must match it.
Before a new mutation, Begin leaves the preceding logs intact.
Paint follows layout and any passive flush in
this caller. A paint receipt identifies the published batch
even when its ID differs from the publication ordinal.

TLA tree/l2/composition-queue/QueueComposition.tla#BatchPayload

<a id="b5"></a>
### B5: Bind root receipt IDs and the supported payload projection

Each submission is also a root request with the same sequence
position and its ID as context payload. Compare each request with
the corresponding position independently of the payload constructor. The root frame is the
same mutation and uses the next publication ordinal. Its
`applied` set is compared with the cumulative queue receipts.
For these particular request payloads the root contract selects
the context of the greatest applied ID. The queue orders its
word by increasing ID, so the tail supplies that context.
Equivalently, the root context is a last-write fold of that word
from zero. The root frame has an empty keyed list, two ordered
context positions carrying the supplied context and two ordered
store positions carrying the caller's fixed token zero. Root lifecycle
actions consume the modeled logs and debt. The queue's whole
append fold is carried by B4. Reconciler's latest-request payload
rule alone gives no general encoding of a reducer fold.

TLA tree/l2/composition-queue/QueueComposition.tla#RootReceipts

<a id="b6"></a>
### B6: Join the search input and Actions to the serviced ticket

Typing starts from the urgent input once the final queue ticket
has published and the lifecycle has settled and painted.
The app stores that ticket as owner and uses the urgent input ID
for its first frame. Its final input replaces the intermediate
debounce input. The two Action callback IDs belong to the
application cohort, distinct from the hook receipt IDs. The
caller supplies the cohort, pure preview projection and callback
outcomes. Its scope and continuation marking are external to the
Action word check. A returned search with the original text
still rejects a reply for the old request ID. For a nonempty
query the action word starts at the idle FIFO head, passes the
first result to the second callback on success, and stops and
rolls back its preview on failure. Empty input issues no Action.
B1 checks the queue actions on this same history, and the
ActionQueueEnvironment receipt and word checks inspect the
recorded queue and app observations.

SearchHistory reconstructs the complete expected frame and callback
prefixes from phase, input IDs and policy at every step. Both typing
frames start with zero result. Preview adds an optimistic value but
keeps the result zero through the second start. Only the two resolutions
and final nonpending view permit the success frame. Rejection adds a
zero result and rolls back the preview. Injecting the rejected result
in the preview frame fails this comparison even with the original
callback word and unchanged application result.

TLA tree/l2/composition-queue/QueueComposition.tla#SearchBinding

<a id="b7"></a>
### B7: Derive reducer value agreement on the complete word

Bind an ordinary mount to the queue's initial value. Assume a
pure stable `Apply = Reduce` on exactly the same action payloads
and supply the ordered effective action word. For the pilot,
there are no adjustments or identity acknowledgements, IDs are
unique, and all submitted IDs are acknowledged at drain. Thus
B1 gives one complete effective word `xs` in submission order.
Independently, for any base `v`, the reducer recursion gives
`Fold(v, ys ∘ <<a>>) = Reduce(Fold(v, ys), a)`: for empty
`ys` both sides are `Reduce(v,a)`. For a nonempty `ys`,
advance the base with its head and apply the induction hypothesis
to its tail. The queue's Result recursion has the same empty
base and appends the last action by that same Reduce. Induction
on `xs` gives equal stored values. At drain the model checks the
append-ID instance of this argument independently of the reducer's
render count, batching site and frame count. A prefix with
skipped calls, additional adjustments or a differently initialized
cell requires its own binding before using this result.

TLA tree/l2/composition-queue/QueueComposition.tla#ReducerValue

<a id="b8"></a>
### B8: Service the finite caller

The caller admits only the scheduled inputs and one yielded
walk, keeps the root and host available, transfers the staged
input, discards canceled work without removing its calls, and
supplies the specified observations and callbacks. It owes
debounce turns and the designated once-only network settlements
and delivery. After the last input the word and outcomes stay
fixed. The host, clock and network actions each have weak
fairness. A legal state has a changing step until completion. The
first walk allows the host to set the yield flag before or after
the first unit begins. Both orders lead to the same pause, so the
check requires each eligible walk turn in the joint driver even
when the other order alone could still finish. The
nonstuttering steps exhaust finite submissions, transfer and
capture turns, unit walks, commit windows, and the application
script. Each advances a bounded counter or a stage within a
bounded ticket or cohort. A fair suffix cannot stutter forever
at an unfinished state: at least one of the service actions
would remain enabled. No strong fairness is needed for this
script.

| Pair | Service under these premises |
| --- | --- |
| IQ | Host service reaches mutation, then layout and any required passive flush. |
| PQ | Transfer and the next host turn unwind or resume. A fresh reservation services retained work after unwind. |
| QR | Host service publishes both cumulative request frames and reaches the final layout and paint. |
| QT | Host and clock service typing and debounce. Network service settles and delivers the fixed reply and callback outcomes. The Action cohort drains or rejects. |
| QU | Queue host and transfer service reach the final word where the value argument applies. The fold equality itself makes no fairness assumption. |
| QW | Host service consumes the sealed batch, pays any passive debt and records paint. |

TLA tree/l2/composition-queue/QueueComposition.tla#CanFinish

TLA tree/l2/composition-queue/QueueComposition.tla#PilotProgress

## Boundary contract

[QueueComposition](../tree/l2/composition-queue/QueueComposition.tla)
extends the original turn driver. Its render, lifecycle and root
instances supply their own legal transitions. `TrackWalk` couples
reservation, pause, resume, unwind and completion to those
transitions. `TrackCommit` joins Begin and the single publication.
QueueSearch's `Publish` supplies the receipt independently of
`CaptureSeal`. `RootOffer` and `BatchOffer` use the completed
snapshot. QueueProjection checks the original queue behavior and
the UpdateQueueClassSelection projection across those same steps.
The model checks availability and reachable terminal paths, so
conjoining a contract guard cannot silently discharge a branch
by blocking it.

Late sync can interfere with queue staging and the root request
list up to and including the before-mutation window. It cannot
change the captured cut, selected classes, effect target or
receipt base. Queue and root publication are one abstract host
turn. Layout, flush and paint can interleave only as allowed by
the lifecycle and must finish before another reservation. Render
walk units, lifecycle turns and application service do not
publish queue receipts. Application callbacks run after both
queue mutations and supply no additional calls to this hook.
Ticket IDs, publication ordinals and Action callback IDs each
use their own numbering and are related only where stated.

## Sources

- [Composition assessment](0459-composition-assessment.guide.md) and
  the [pair inventory](composition/pairs.tsv) specify the shared edges.
- [QueueSearch](0449-action-queue.explainer.md#b2) supplies the cut,
  queue and application witnesses. [Scheduler environment](0456-scheduler-environment.explainer.md)
  supplies the scheduler guarantee/weak fairness service premises.
- [Update queue](0010-update-queue.explainer.md), [render walk](0014-render-phase.explainer.md),
  [commit phase](0015-commit-phase.explainer.md), and
  [reconciler](0060-reconciler.explainer.md) describe the component contracts.
- [Reducer dispatch](0333-usereducer-bailout.explainer.md#b5) describes
  the value and observation boundary of a reducer batch.

## Invariants

B1 and B2 check the projected queue and render reservation, including
framing at cancellation. B3 and B4 tie the mutation and fold to
one completed ticket. B5 checks root receipts and the restricted
context map. B6 checks every search frame and terminal Action
observation. B7 checks the complete-word value. Enabledness is a
safety predicate in B8. Only PilotProgress claims eventual service.

## Model

Both configurations retain the three interruption locations, four
app policies, both reply orders, both modeled reset variants and
both passive-debt choices. The primary has one deferred plus one
sync call, a two-node chain and at most three attempts. The alternate
has two linked deferred plus one sync call, a three-node chain and
the same attempt maximum. Each reaches two publications, one
optional cancellation, two root frames and a serial cohort with
zero or two submitted Action IDs. Failure can stop that cohort
before the second callback starts.

| Pair | Operator domain and bound transfer |
| --- | --- |
| IQ | Begin enforces distinct IDs from `NodeIds`. `MaxTreeSize` limits the standalone enumeration. Both pilot chains satisfy the operator guard, and the pilot checks the count and flags across its own mutation history. |
| PQ | Direct `Start` takes size and class from the caller. The pilot supplies spans 2 and 3 and a root class from the reservation. The alternate uses a linked class set and can have three attempts. It does not inherit the two-attempt render explorer result. |
| QR | The standalone root explorer samples one or two requests and one publication. Direct Request and Publication accept the pilot histories with two or three requests and two publications. The two ordered reader slots are a relation requirement in both profiles. |
| QT | The Transitions explorer samples requests, values and a waiting word of length two. The ActionQueueEnvironment checks the supplied zero/two-Action history using the actual operators and distinct callback IDs. There is no inference from its sample token ranges to the hook IDs. |
| QU | The reducer explorer takes one selected cell. The proof applies to the explicit ordered effective word, and the bounded checks sample the two drained words. No lane history or observation-count guarantee transfers from that explorer. |
| QW | The RenderCommit explorer has size, slot and attempt budgets. Batch Begin and the window operators have no such search budget. The pilot supplies one slot per phase per node and checks both histories directly, including three attempts with the three-node chain. |

The two ClassSelection explorers admit two/three submissions with
one/two deferred classes. The generated hook refinement uses a
different call and class alphabet. This check instantiates the
queue operators directly and checks the shared histories above.
It uses whole profile tuples and does not prune overflow with
a state constraint. Larger words, overlapping commits, further
producers, different effect topology and nonempty adjustments need
their own argument or check.

## Rulings

Conditional progress and weak fairness apply to B8.
The rules for [joint profiles and exact matching](0458-joint-profiles.guide.md) keep their exact public
binding conditions. This pilot is an internal check and supplies
no additional automatic audit discharge.

All six rows have bounded or conditional proofs at the scope stated.
[R-402](0462-composition-root.explainer.md#r-402) checks two joint React histories
for the primary queue word through reservation, mutation, root publication
and effect service. The earlier QueueSearch replay supplies separate
interruption and application observations in
[LLP 0449](0449-action-queue.explainer.md#r-378). The runtime checks project
one effect owner and a last-action field. The synthetic reader pair, store
token, additional effect position and form variant remain caller fixtures.

## Verification and completion

```sh
output=$(mktemp -d)
printf 'Results in %s\n' "$output"
react-tla check --only QueueComposition --only QueueComposition.alt --workers 1 --timings --timings-json "$output/queue-composition-timings.json"
```

Source checkout only.

```sh
pnpm exec vitest run test/contracts/composition-queue.test.mjs
```

With native everystate 0.4.7, the two [primary](../tree/l2/composition-queue/QueueComposition.cfg)
and [alternate](../tree/l2/composition-queue/QueueComposition.alt.cfg)
profiles generate 3,640 / 4,056 states and find 3,160 / 3,448 distinct
states. Both exhaust. The executable witnesses invert a terminal
predicate at each of the three arrival positions in each profile.
All six reach the intended counterexample, including the early
rebase with a rejected Action, the sealed path with equal-text
stale reply and successful Actions, and the in-commit path with
no Action. The 27 source mutations cover illegal linking, a
different render class, a wrong capture cut, use of the canceled
ticket, admission beyond seal, loss of the prior receipt on
rebase, an unrelated batch fold, a constructor that drops every fold or uses word
length as owner, a coherent unrelated store pair, stale root receipts, stale reply
by text, a leaked preview result, wrong Action predecessor, reversed reducer order, blocked
layout, either lost yield order, lost passive debt, missing mutation,
layout or passive events, wrong callback slot, substituted request
context and loss of each of the three service assumptions. Each
fails at its named property. The two passing profile rows and
the named mutant verdicts are available in the timing output for
the [bound ledger](../conformance/composition-bound-evidence.ndjson).

## Pinned lanes

<a id="pinned-lanes"></a>

QueueSearch uses the selected task lane to capture or continue a
ticket and expands its modeled entanglement only when it captures a
new ticket. QueueComposition carries that choice through its existing
walk and publication. The paused stack retains the task lane even when
its render includes a second class. An urgent arrival can supersede the
paused task. An arrival after seal leaves the captured classes and cut
intact. The linked profile assumes the two live transition lanes have
already been entangled. The single-lane profile needs no relation
between queues.

The default mapping gives the first deferred dispatch the lower lane bit
and therefore priority. The wrapped alternate keeps both dispatch IDs
and their order, and makes the second dispatch higher priority. The
finite selector uses bits 256 and 512 as representatives ordered by
priority. At the React pin, dispatches across the ring boundary can
receive 131072 then 256. Only the ordering within this two-lane domain
matters to the checked branch. The dispatch ID remains the queue order
even when the second dispatch leads the task.

The ordinary single-root path here has fresh work, no suspended lane
and no forced sync transition flush. The selector probe also covers
fresh work taking precedence over pinged work, the prewarm fallback,
and the pending-commit restriction on prewarming. The synthetic pending
commit and source suspension cases are selector controls. Sealed offer
retention remains the model's host premise. The pinned development
bundle supplies executable selector and entanglement results. See
the probe ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/joint-lanes/joint-lanes.test.mjs`).

TLA tree/l1/concurrent-updates/QueueSearch.tla#PinnedLaneTurns
TLA tree/l2/composition-queue/QueueComposition.tla#JointPinnedLaneTurns

The scoped check drains each profile with the original properties and the
lane-turn assertion. Generated and distinct states are:

| Caller | One transition | Linked, ordinary | Linked, wrapped |
| --- | ---: | ---: | ---: |
| QueueSearch | 1036 / 1036 | 1084 / 1084 | 1084 / 1084 |
| QueueComposition | 3640 / 3160 | 4056 / 3448 | 4056 / 3448 |

Run `pnpm test conformance/observations/joint-lanes`. In the linked queue and cohort
profiles, an independent paused-state assertion requires the first
dispatch to lead in ordinary order and the second to lead at wrap. A
separate witness requires reaching the pause in each order. The
state counts alone would not distinguish the two. The oracle rejects reversed priority,
lost continuation, merged fresh and pinged work, and lost expansion.
These are model faults in the controls under R-400.

## R-400

MODEL-CORRECTION. A joint caller treated symbolic class
admissibility as exact React lane selection. A legal deferred pair in the queue
contract can name either member as leader. For a fixed root mask, the
pinned selector chooses the higher-priority transition update lane
before inspecting the supplied entanglement. The task lane and the
expanded render set have separate observations. The original symbolic
envelopes remain evidence for the abstract callers under their stated
premises. The production joint choices and the bounded correspondence
probe in this section supply the missing selection check.

## R-401

Intended internal behavior at the pinned source. Transition update lane
allocation wraps after the tenth slot. Ranked bitmasks can therefore
select the second dispatch as task leader. React also consults fresh
work before pinged work and preserves unsuspended in-progress work
when the ordinary candidate has no greater priority. The comments and
code in `ReactFiberLane.js` (`getNextLanes`, `getEntangledLanes` and
`claimNextTransitionUpdateLane`) and their callers in
`ReactFiberRootScheduler.js` and `ReactFiberWorkLoop.js` establish those
decisions at the pin. The probe executes the built selector against
all ten adjacent transition update lane pairs, including the wrap, and
checks selection and entanglement expansion separately. The black-box
release version checks identify the replay input. They supply no
private release selector equation.
