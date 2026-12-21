# Resource composition pilot

**Type:** Explainer
**Status:** Active
**Systems:** Suspense, transitions, error boundaries and external stores

> **First publication can be stale.** Two `useSyncExternalStore` readers
> can agree on an old snapshot when a synchronous store write occurs
> during DOM insertion. To require first-publication freshness, prevent
> writes through publication. A later commit repaired both readers in
> [the observed case](0464-composition-resource.explainer.md#r-408). Subscription alone supplies no write fence.

## Intent and status

The seven resource pair rows come from the [assessment](0459-composition-assessment.guide.md)
and [inventory](composition/pairs.tsv). The claims apply to the finite caller
in [CompositionResource](../tree/l2/composition-resource/CompositionResource.tla)
under the bindings and service premises below.

| Pair | Evidence | Closure in the pilot |
|---|---|---|
| BS | joint | CompositionResource#RejectedRoute binds the active rejected Suspense ticket and original reason to the supplied ancestor path and ErrorBoundaries report. CompositionResource#ReadyView checks the linked before-screen and payload on the separate fulfillment branch. |
| BV | joint | CompositionResource#FaultSeparate and CompositionResource#RejectedRoute give the error route ownership of the fault screen while the previous SuspenseTransitions frame and store receipt freeze. |
| NV | joint | CompositionResource#StoreUrgency joins the live getter and registered review to the visible completion and checks that replacement clears the old review slots. A serviced change notification makes the next blocked turn urgent, including an interruption of protected work. |
| OV | joint | CompositionResource#StoreUrgency establishes current-attempt sample ownership. CompositionResource#CommonSample and CompositionResource#ReadyView bind the exact ordered sequence and successive batch ID to the same reviewed cut as the successful SuspenseTransitions publication. |
| ST | joint | CompositionResource#RejectedAction and CompositionResource#RejectedRoute trace one Action's failed result through the same rejected resource, preserving the prior value and suppressing its publication and any successor Action. |
| SV | joint | CompositionResource#ReadyView and CompositionResource#WakeOwnership bind the retained primary and both view projections to the active ticket. Completion requires independent fulfillment after current blockers clear. |
| TV | joint | CompositionResource#PendingFlags binds the actual cohort to the transition marker and the optional outstanding Action to its separate flag. Urgent fallback retains the hidden primary fields, and success clears both flags. |

## Behaviour

<a id="b1"></a>
### B1: Attribute wakes to the ticket that registered them

A superseding attempt retains the owner and replaces the cache generation.
The check compares the ticket fields to the supplied resource, owner 1 and
the expected generation and attempt numbers independently of the constructor.
Save its predecessor's outstanding registrations, clear the old sample
slots and open the new blocker set. Every replacement starts pending with
no payload or waiting view. The origin, Action flag and supplied handler
path stay fixed through supersession, settlement and disposition. A
settlement changes only source status and payload. A current wake removes one registered
blocker. An old wake consumes only its own registration, including when a
live blocker has the same name. Neither wake publishes or supplies a
terminal source outcome.

TLA tree/l2/composition-resource/CompositionResource.tla#WakeOwnership

<a id="b2"></a>
### B2: Route a serviced rejection through the supplied ancestor path

The active ticket, its recorded rejection status and reason, and the
ancestor path precede the routing step. The path specifies direct handling,
handling by the outer boundary after the inner fallback fails, or no
handler. The observed host screen and the caught position or uncaught report
are checked separately. An empty host screen can still carry the original
reason in the report observation.

TLA tree/l2/composition-resource/CompositionResource.tla#RejectedRoute

<a id="b3"></a>
### B3: Give the fault branch its own host projection

The fault replaces the host's resource screen with the ErrorBoundaries
result. The retained SuspenseTransitions frame becomes historical and the
last store receipt stays fixed. Successful and intermediate resource turns
use the SuspenseTransitions frame relation. The routing action never needs
the frame relation to accept an error tag.

TLA tree/l2/composition-resource/CompositionResource.tla#FaultSeparate

<a id="b4"></a>
### B4: Classify store work from actual read and notification events

Each reader samples the live source and registers its slot for review.
A read appends exactly one sample and preserves the earlier prefix.
A write moves the source from `v0` to `v1` without changing the recorded
samples. No same-length replacement of the samples is permitted. The
subscription is active throughout the attempt, including after supersession.
The replacement step must leave the samples empty even if the live token
is unchanged. Together with the registered reads this gives each reviewed
slot the current attempt as its owner.
Delivery of the one changed-snapshot notification and rejection of a stale
review both select urgent work. Absent those events, the work retains its
original urgent or transition classification. A write before delivery may
leave the old content protected. If the store subsequently interrupts a
blocked turn, that turn shows fallback. A stale review clears both slots and
the blocking retry reads both again before a successful publication.
Only review of a stale pair on a fulfilled ticket can enter retry.
This turn must clear both slots and preserve the notification flag.
Notification itself neither discards the samples nor starts retry.

TLA tree/l2/composition-resource/CompositionResource.tla#StoreUrgency

<a id="b5"></a>
### B5: Tie the batch and resource publication to one source cut

Review, seal and successful publication form one modeled step. The live
source is the same on both sides of that step. The two ordered batch
positions come from the two registered samples of the current attempt and
equal its reviewed source token. The published sequence equals the entire
ordered sample sequence, so every output position has a registered reader.
The batch gets the next publication ID.
Pending previews, fallback and rejection leave the successful batch
unchanged. Coherence alone would accept two equal stale samples or an
extra copy of a live token.

TLA tree/l2/composition-resource/CompositionResource.tla#CommonSample

<a id="b6"></a>
### B6: Keep the failed Action result off the primary screen

For Action-backed work the sole Action and the active resource share one
source result. A routed rejection preserves the prior Action value and
successful publication count. `Start` admits an Action only from `idle`,
supersession excludes Action-backed work, and rejection takes the running
Action directly to `failed`. Every other caller step that could advance
the job requires `active`. This singleton lifecycle supplies `FALSE` for
`ActionFailure`'s successor-start argument and the model checks that the
failed Action job remains fixed. The original rejection token remains
available to the error observer even when the root has no handler.

TLA tree/l2/composition-resource/CompositionResource.tla#RejectedAction

<a id="b7"></a>
### B7: Require fulfilled status for completion

A wake and its subsequent source read are distinct actions. The empty
blocker set therefore admits a pending state. A successful publication
requires a fulfilled status for the same active ticket and reveals its
exact payload on the retained owner. The falsy payload token `"0"` is
admitted. A blocked transition from content keeps its prior view. Urgent
work can show a fallback using that same primary identity. Only a pending,
active ticket can enter a waiting view. Fulfillment or rejection may leave
an existing waiting view in place until publication or failure routing,
but neither outcome admits a new waiting view.

TLA tree/l2/composition-resource/CompositionResource.tla#ReadyView

<a id="b8"></a>
### B8: Bind the pending flags to their owners

The transition cohort contains one marker per registered part, labelled by
the active ticket. Its exact membership must match the configured width,
including after replacement. Before completion, the finished subset
contains marker two exactly when that part exists and has woken. At a
transition preview the outstanding set is the waiting parts plus marker
one, all paired with the active ticket. Marker one stays outstanding through successful publication. In
the two-part case marker two can finish first. The content preview's
`pending` flag denotes the entire cohort while any part is unfinished.
The optional singleton Action supplies `actionPending` and holds the prior
value in previews. Urgent fallback freezes both flags and the other hidden
fields, even if a store notification interrupted an Action-backed
transition. These hidden fields describe the last primary frame. Successful
publication discharges both flags. The routed failure retires the host
observation with the primary.

TLA tree/l2/composition-resource/CompositionResource.tla#PendingFlags

<a id="b9"></a>
### B9: Require service separately from safety

The fair specification requires weak fairness for source resolution
(`Resolve`) and host work (`Host`) after an attempt starts. After the last
optional replacement, write, notification and stale wake, each current
wake reduces the finite outstanding set. The separate outcome action is
then continuously available to the fair source step. Host work can emit
only finitely many waiting frames. A rejected job can always route.
A fulfilled job can read up to two slots and either commit or clear stale
slots and reread at the stable version. Each host step reduces that finite
work or reaches the terminal phase. No strong fairness is needed for this
service relation. The start, optional notification and stale wake have no
delivery guarantee.

Check the actual driver separately from the fairness assumptions. At
idle it must admit each configured input. Check the blocker and handler
domains independently against the supplied width and route depth so a
smaller shared generator cannot also shrink the required choices. Active work permits each
eligible write, notification, replacement, current wake and old wake.
After the last blocker both fulfillment payloads and rejection must
be possible. The host must admit reads, waiting views, retry, commit
and rejection processing under their respective guards. Witnesses must
reach the chosen job, version, ticket generation and settlement payload.
A wake consumes its own blocker, a read adds one sample, retry clears
the pair, and waiting, commit and fault update the corresponding phase
or display marker. Every start must create an active pending first ticket.
A settlement of the current ticket requires all blockers to have cleared
and must supply one of the two allowed values or the rejection reason.
An unchanged job cannot discharge service. Dropping the
resolve branch previously left 1,639 passing primary states.

TLA tree/l2/composition-resource/CompositionResource.tla#CompositionResourceEnabled

TLA tree/l2/composition-resource/CompositionResource.tla#Progress

## Boundary contract

The seed is one already mounted primary with identity 1, a previous
result and observed store token `v0`. Its mount predates the counted
publication window. The common resource ticket stores the cache key,
generation, owner and attempt. The model has one root, a fixed boundary
and source, a fixed ancestor path once started, one Action at most and
one subscription covering two registered review slots. The subscription
represents the one notification source for both slots. Getter tokens
use stable equality, and all getters return normally. Slot order is
the read order. There is no selector, hydration shell, optimistic fold,
deferred value, remount, boundary reset or second Action. Single-Action
ordering follows from one start and terminal closure of that scope.

Inputs are picked independently of the checks on the resulting frames.
`Start` chooses work and ancestor path. Current and obsolete callbacks
interleave with source status and payload delivery. The store version,
reads and notification can advance independently while the attempt is
active. They leave the resource status unchanged. Supersession is
available only for unresolved non-Action work and makes the old readings
and blocker registrations ineligible for the replacement. A store retry
starts a new sample cut under the same resource ticket. Only a host
disposition changes the host screen. Its readiness, review and routing
premises come from earlier input steps or the pre-state of the atomic
disposition. The next frame is therefore checked against independent
evidence, without taking either contract's intended guarantee as input.

| Pair | Shared-state map, atomicity and service |
|---|---|
| BS | The source rejection and reason map to the internal Suspense error outcome and the ErrorBoundaries event for the same attempt. `Fault` consumes the supplied path atomically. Readings, notifications and waits cannot choose its handler. After source settlement and fair host service the rejection routes once. Retry after an error would require a new path and reset binding. |
| BV | The host error screen and the previously live primary share an owner until routing. On the fault step the V projection stutters and its old fields are historical. The B projection changes only on that disposition. A write or wake does not route a fault. Report delivery is conditional on the same source and host fairness as BS. |
| NV | The subscription compares the live token against the previously observed `v0`. Two actual reads and their registered review belong to the current ticket. Same-version replacement clears the old slots before review. A delivered request or blocking retry sets the urgent classification. Waiting publication changes the V view independently of the samples. The result cut couples the N review and V completion. Conditional progress is for the final disposition even with no delivery, since review sees the write directly. |
| OV | The complete ordered sample sequence and the result frame share the atomic successful `Commit` and one ID from the O counter. A write before this cut invalidates either stale slot, including a coherent pair. On replacement the slot reset is required even without a write. A write after the cut is outside this single-publication window. Fair source resolution and host service yield this batch on fulfillment. Rejection has no successful batch. |
| ST | The Action result and resource outcome use the same source settlement while the one Action is outstanding. No unrelated request or Action queue can interfere. The error report and suppression of the result share one disposition. Under source and host fairness that Action reaches a disposition, including the rejected route. |
| SV | Suspense reads `(view, identity)` projected from exactly the V before and after frames. It also reads the current ticket's separate fulfilled status and payload. Wait and completion use the same mounted owner. A stale wake can arrive between those publications but cannot contribute to readiness. Progress depends on current settlement and service. |
| TV | Pending markers map to the admitted generation's actual cohort, with at most one Action in that scope. A preview reads the cohort and Action status while publishing the V flags. An urgent store interruption may change the view with the hidden flags framed. Successful completion clears both flags in that same step. Fair source and host service eventually reach completion or retire the observation on fault. |

## Sources

The [public Suspense](../public/contracts/SuspenseContract.tla),
[SuspenseTransitions](../public/contracts/SuspenseTransitionsContract.tla),
[Transitions](../public/contracts/TransitionsContract.tla),
[ErrorBoundaries](../tree/l0/error-boundaries/ErrorBoundariesContract.tla),
[ExternalStore](../public/contracts/ExternalStoreContract.tla) and
[ExternalStores](../tree/l1/external-stores/ExternalStoresContract.tla)
relations supply the six component projections. The model also reuses
[resource ticket and cohort predicates](../public/environments/ResourceAttemptEnvironment.tla),
[store read actions](../tree/l1/external-stores/StoreWorkBoundary.tla)
and the [protected-view predicate](../tree/l1/suspense-transitions/SuspenseTransitionBoundary.tla).
The runtime correspondence in [LLP 0448](0448-resource-attempt.explainer.md)
covers its own observed fixtures at the recorded pin and release. The
pilot checks a caller model with internal status, reviewed cut and atomic
disposition premises. Applying it to a React trace requires independent
evidence for those premises.

## Invariants

The checked safety properties are action properties. Their guards bind the
old and new state of one action, so the readiness and review tests use the
pre-state of the publishing action. The progress property is temporal.

## Model

The [primary](../tree/l2/composition-resource/CompositionResource.cfg)
admits two blockers and a two-position path. The
[alternate](../tree/l2/composition-resource/CompositionResource.alt.cfg)
admits one blocker and single-position handling. Both have one owner,
at most two resource attempts, two independently sampled readers, one
`v0` to `v1` write, one observed notification at most, and one successful
batch or one error route. The value alphabet distinguishes the previous
result, two fulfilled tokens and the rejection reason. An optional
supersession clears samples once. A stale review clears them at most once,
because the only write has already occurred. There is no state constraint
or budget that truncates an enabled history.

The component explorers give standalone state enumerations. The S
explorer's identity set and generated event words do not establish a
threaded screen history. V's publication cap belongs to its environment,
and its `Allows` operator has no readiness or publication bound. B's
explorer path depth and values do not bound `Fault` or `Handler`. T's
sampled request alphabet, queue and folds do not limit its Pending,
ActionView or ActionFailure relations. N's sample alphabet and enumerated
sets do not limit Reads, Request or Review.

O's operator requires an
incrementing ID and a nonempty coherent sequence. This pilot supplies
exactly two real sample slots independently of the size of a mathematical
review set, which may collapse identical comparisons. Therefore operator
application needs no coordinate-wise transfer from those explorers. The
joint history bounds come from this caller's actual guards. Progress
uses its fair actions. There is no cutoff from either profile to wider
cohorts, deeper paths, more writes, multiple owners, or longer histories.

## Rulings

## Applying [R-396](0468-composition-discharge.guide.md#r-396)

The measured resource slice requires actual fulfilled status at a
successful publication. A V frame with a caller-set completion flag
and an empty blocker set can still be premature. A rejected outcome
routes through the supplied ancestor path. This bounded joint check establishes
the seven table entries under their stated bindings. It leaves the
[joint profiles and exact matching decision](0458-joint-profiles.guide.md) on public profiles
and automatic audit discharge in force.

## R-408

CALLER-CONTRACT-BREACH of the caller's write fence.

The DOM witness uses a mounted pair of subscribers. A transition
inserts a custom element whose `connectedCallback` increments the live
store and synchronously notifies both listeners. This is after review,
during mutation. The first layout reads `[0,0]` at live 1. The next
commit reads `[1,1]` at live 1. This establishes publication order,
without a claim about a browser paint. The behaviour occurs on the pin
and 19.3.1 in both modes. Reproduce with
`NODE_ENV=production pnpm exec node conformance/observations/store-seal/dom-witnesses.mjs main`
and repeat with `release` and both development variants.

A cooperative writer can defer the actual mutation in this callback
to a microtask. The first layout then reads `[0,0]` at live 0 before
the write. Delaying notification alone leaves the source changed.
A subscribe adapter cannot stop unrelated writers or guarantee a
transaction across arbitrary yields. The repair observed here does
not establish immediate freshness or an unconditional progress bound.

The store seal probe ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/store-seal/probe.mjs`) uses a mutation
renderer and an already mounted primary with two `useSyncExternalStore`
readers. It changes the getter identities for the target render so
unchanged snapshots still participate in review. At the pin
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` (React runtime `19.3.0`),
the probes record both `v0 → v0` comparisons, then `commitRoot` entry,
then the renderer's `prepareForCommit` callback. The host can still
read the previous screen in that callback. React has selected the
finished work by this point, so this callback witnesses a point after
the corresponding model seal and before mutation. `commitRoot` entry
is an observed marker for that selection. The model's separate final
comparison at `Seal` has no demonstrated React counterpart.

The reentrant callback changes the live source to `v1` and synchronously
notifies both mounted listeners. The first host publication, sampled at
`resetAfterCommit`, retains the mounted primary and contains the ordered
pair `[v0, v0]` at live `v1`. Both development builds reproduce the
publication sequence, using the pin's internal trace and the
`19.3.1` release's renderer and component observations. The release
trace establishes the host order. The internal review timing comes
from the pin.

This is a caller fence violation for StoreCut's `PublicationFresh`
and the same-source premise of CompositionResource's `CommonSample`.
The ordered batch remains coherent. In the Suspense run, the pending
resource retains the old screen until the independent promise is
fulfilled. The first target publication contains the fulfilled
payload on the same primary. A second commit publishes `[v1, v1]`. The
counterexample concerns freshness of the first publication. It gives
no React bug or documentation finding under these premises.

The trace check ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/store-seal/store-seal.test.mjs`) also
offers the observed first target frame to the joint actions. StoreCut
accepts the prefix through Seal, disables Write there and cannot publish
that pair with the observed live token. CompositionResource has no
separate sealed state. After WakeCurrent, fulfillment and both reads,
it admits Write and Notify but cannot Commit the stale batch. This
projection checks the obstruction to a single fresh completion. It
does not identify notification with a particular renderer callback.

## R-409

INTENDED under the caller fence.

Move the same write requested in `prepareForCommit` to a host microtask
queued at `resetAfterCommit`. The first target publication now contains
`[v0, v0]` at live `v0`. The queued write and notification then produce
`[v1, v1]` at live `v1`. The quiet control publishes only the first
target frame. A separate control yields after both target reads and
writes silently before review, so listener delivery cannot interrupt
the render. At the pin the first stale comparison fails and both
readers rerender with `v1` before publication. The release shows the
same reads and fresh first target frame. This distinguishes a write
React's review can catch from a write admitted by the renderer after
work selection.

The probe covers one root, one retained primary, two ordered readers,
one optional changed write, one target transition, and either an
immediately available payload or one fulfilled promise inside a fixed
Suspense boundary. It observes at most two target publications. The
recovery publication is a separate runtime turn. The atomic resource
pilot ends at its first successful disposition. This evidence checks
the caller's fence for the measured schedules. The model's atomic
step still has that fence as a premise. The probe does not extend it
to pending host commits, rejection routing, Action flags, other
scheduling modes, or wider histories.

For the quiet and fenced controls the observed pair and live token
match the respective Publish or Commit. For the early write StoreCut
folds the blocking reread into Seal while CompositionResource takes
Retry and two new reads. Both projections reach the first target
publication. The subsequent repair remains runtime evidence only.

For Suspense, the value returned by `React.use` supplies Settle.
The installed host prop independently supplies Commit. On each fresh
first frame, substituting the other modeled payload `"0"` only at
Commit prevents that step while preserving both store rows. Treating
that altered receipt as evidence of fulfillment would be a model error.

## Verification and completion

Run the store seal tests ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/store-seal/store-seal.test.mjs`)
against the prepared pin build and locked release packages:

```sh
pnpm exec vitest run conformance/observations/store-seal/store-seal.test.mjs
```

The four schedules run with and without a pending Suspense resource
on both builds. All four reentrant-write runs are negative controls
for publication freshness. The other twelve runs require a fresh
first target publication. A separate assertion verifies the build
stamp against the selected pin.


Run `react-tla check --only CompositionResource --only CompositionResource.alt --workers 1 --timings`
and `pnpm exec vitest run test/contracts/composition-resource.test.mjs`.
Use `--timings-json` with a temporary output path to capture the solver
counts. Everystate 0.4.13 completed both profiles with an empty state queue.

| Config | Generated | Distinct | Expected counterexamples |
|---|---:|---:|---:|
| [CompositionResource.cfg](../tree/l2/composition-resource/CompositionResource.cfg) | 43,147 | 15,133 | 47 |
| [CompositionResource.alt.cfg](../tree/l2/composition-resource/CompositionResource.alt.cfg) | 10,245 | 4,801 | 45 |

R-398 covers both passing configurations for the nine behaviors B1 to B9.
The ten paired properties include the separate service and enabledness
checks. Both profiles reject 45 shared edits. These include collapsed
input domains, a shifted attempt number, a retired or missing cohort
marker, early discharge of marker one, omitted choices or stuttering
service turns, a changed origin, Action, path or payload, sample rewrites,
a stale wake that removes a current blocker, an invented handler, a fault
write into the primary frame, a dropped store interruption, retention of a
coherent pair on same-version replacement, a coherent stale pair, a
fabricated third reader, a leaked failed Action result, an Action restarting
on the same ticket after failure, unready completion, a protected fallback,
each dropped pending flag, and omission of each fairness premise. Two
additional edits on the wider profile suppress the second marker's
completion or omit that completion from the actual preview.

The focused tests reach a pending source after all wakes, a falsy success
after an obsolete wake, caught and uncaught Action rejections, urgent
fallback with both historical flags, a write between reads, and a silent
write repaired by blocking review and retry, in both profiles. The primary
also reaches a preview after part two finishes first. Both profiles reach
a same-version replacement with both reader slots populated and verify
that the step empties them. With only the standalone frame predicate
selected the premature completion passes. The frame and coherent-batch
predicates alone admit the coherent stale pair and the fabricated third
reader. The batch equality check alone admits the retained old pair
because the tokens still match. The joint checks reject all four.
