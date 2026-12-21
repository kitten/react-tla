# Projecting a private step or one shared publication

**Type:** Explainer
**Status:** Active
**Systems:** Contract composition, interference, publication and service

## Claim and scope

The [pair register](0476-composition-coverage.guide.md#register) has 168
conditional arguments and 85 bounded joint rows. There is a common
obligation in 132 of the arguments. Can a step consume another observer's
input, change the sample on which a frozen result depends, or release half
a publication? [ProjectionKernel](../tree/l2/projection-kernel/ProjectionKernel.tla)
checks that obligation across private turns, conflicting proposed results,
readers, writers and bystanders. The other 36 arguments have additional
bindings below. Each joint row retains its named properties, companion
properties and [R-398 scope](0476-composition-coverage.guide.md#r-398).
These categories continue to count pairs once.

Use the [two endpoint assumptions](composition/pairs.tsv) and the
[recording protocol](0468-composition-discharge.guide.md#one-publication-on-a-root)
before applying the result. The kernel does not discover whether a callback
has a hidden write, authenticate a ticket, check a getter, or select work.
No caller gets an import exemption from this result. The
[public audit](0458-joint-profiles.guide.md) checks the actual caller against each supported binding.

## Checking a proposed composition

Take a common state with the environment, an input position per endpoint,
private state, shared fields, and the recorder's pending and completed
operations. Define each projection on this same state. Include every
observed write or consumption, even an update without a changed value.

1. Exhibit a legal initial state for each projection and their coupling
   invariant. For an ongoing replay, use the actual endpoint states at
   the preceding completed prefix. Never restart history to fit a bound.
2. For each concrete action, use its guard, the **old** invariant and
   independently established external facts. Identify the owner of each
   field. Check every other's input guard, the frame on unaffected
   components and the legal local transitions or stutters. Check that
   their updates agree on any common field and preserve the coupling.
   A predicate with no local memory still has an input position.
3. If both guards depend on the other's **new** result, provide a
   common witness and prove every admitted outcome safe. For example,
   two writers each promising to choose the other's proposed token
   conditionally on the other already agreeing do not constrain an
   initial disagreement. A host record can supply one immutable input
   to both. Otherwise check the combined action itself. A pair of
   material implications about whole traces cannot establish either
   guard by circular reasoning.
4. Compose these step obligations by induction. The first violating
   prefix would have a legal predecessor, on which step 2 establishes
   all affected projections and their common invariant, a contradiction.
   For a blocked handshake this proves only safety. Establish service
   separately as in B5.

For this model the host supplies the occurrence. The group is fixed
before staging, a writer owns one private delta, and readers observe
their own cells. Writers may disagree on their **private** results.
Any shared payload equality or other relational test belongs to the
caller. A write to the same physical field must have one owner and one
agreed value. Treating two such writes as unrelated cells is unsound.

## Behaviour

<a id="b1"></a>
### B1: Account for every private consumption

A port is one projection. A cell encodes one observed result. A cursor
bit toggles on each local consumption, even a repeated result.
Start open with all cells one, cursors and receipts zero and no staged
input. Require the exact binary complement on private consumption and
on shared delivery. Merely changing a cursor allows it to leave the bit
domain while preserving both state counts. The bit
is an edge marker. It cannot reconstruct an input count or distinguish
two hidden consumptions in one turn. Supply one event per local turn.
With unchanged staging and publication status, every nonstutter must
have a unique unfrozen consumer. Every other cursor and cell and the
whole receipt vector stay fixed. Two simultaneous independent turns can
be replayed in order only if the second reads no first-turn change,
both orders are enabled and intermediate states are admissible.
An indivisible joint observation takes the publication path instead.

TLA tree/l2/projection-kernel/ProjectionKernel.tla#PrivateFrame

<a id="b2"></a>
### B2: Freeze one admissible result at a time

Stage stores the proposed result of one member without consuming an
observation or publishing it. Reader intent must equal the observed
cell. Only writers may propose an arbitrary new token. A staged port
cannot take another private turn or stage twice. B1 frames it on every
other private turn. The caller supplies legal proposals on frozen
inputs. If intervening work can change an input, validate again before
staging, or discard the reservation without exposing a result and
model any locally observable cancellation. A completed immutable record
can be staged just before its logical cut in offline replay.

TLA tree/l2/projection-kernel/ProjectionKernel.tla#SealedInput

<a id="b3"></a>
### B3: Install exactly the staged cohort

The only change of closed is a transition from open to closed. It
requires a nonempty cohort and a staged value for every member. Each
member consumes once, and its post-cell equals its intent, including a
reader whose value must be unchanged by B2. A bystander consumes
nothing and retains its value. A missing third input blocks a three-way
publication even when the first two could finish together. To compose
three or more endpoints supply the same allocation and membership to
all of them and recheck interference across their union. Pairwise
matches at different positions do not supply that allocation.

TLA tree/l2/projection-kernel/ProjectionKernel.tla#AtomicDelivery

<a id="b4"></a>
### B4: Attach every receipt to this occurrence

Zero means absent and one means the selected fresh ticket. Two denotes
a different ticket in the negative controls. Only a closed member has
a receipt, and every closed member has that same ticket. For a sequence,
start with empty selected histories. Private and staging actions do not
extend them. At a matching cut, B3 and this invariant append exactly the
same position to each member's selected history for this cohort. Carry
all local states, positions and obligations forward. Apply this argument
to the next complete operation with a newly allocated ticket, preserving
intervening steps. A fresh allocation and strictly increasing matches
are external premises. A single-cut check cannot prove them. With
varying membership compare only the subsequence common to the observers.

TLA tree/l2/projection-kernel/ProjectionKernel.tla#CohortTicket

<a id="b5"></a>
### B5: Serve a continuously ready publication

For the selected occurrence, Ready implies eventual closure under
`WF_vars(Publish)`. Once ready, every member is frozen. Unrelated
private turns preserve readiness. Until closure the Publish action is
enabled and changes closed, so weak fairness suffices even with
unbounded unrelated work. Withholding service admits a ready stuttering
suffix. There is **no** fairness on staging here and no implication that
readiness is reached. The claim also excludes an intermittently
withdrawn offer.

For a real liveness transfer, show that continuous abstract enabledness
eventually implies continuous concrete enabledness of the servicing
action, or supply progress through a well-founded delay with justified
service at every rank. A servicing step must project to the required
nonstuttering step or discharge the pending obligation. For strong
fairness, check recurring enabledness and recurring service separately.
Require a realizable joint schedule. Fairness of a union permits
starvation of one member. A cycle of promises to become ready after the
other finishes has no first service. Follow conditional progress and weak fairness
on each action. For example [QueueComposition](../tree/l2/composition-queue/QueueComposition.tla)
needs host, clock and network service separately, and
[StoreCut](../tree/l2/composition-store/StoreCut.tla) supplies both service
and paint. This kernel supplies neither caller's external progress.

Check each private and staging choice before the publication premise
can hold. A read can stage its cell value and a writer can choose either
token. Private service must record the selected value and advance the
owner cursor. Staging must actually record the chosen intent. Otherwise
unchanged intent could prevent readiness forever. A ready open cohort must admit an actual closing step through
both `Publish` and `Next`. Removing publication from the driver used to
pass at 576 states under weak fairness of the detached action.

TLA tree/l2/projection-kernel/ProjectionKernel.tla#ProjectionKernelEnabled

TLA tree/l2/projection-kernel/ProjectionKernel.tla#PublicationService

## Applying the result

| Rows in [0468](0468-composition-discharge.guide.md) | Members among the pair | Writers | Application |
| --- | --- | --- | --- |
| 47 separate | none | none | Private turns and stutters only |
| 12 host observations | both | neither | Both readers of the one host occurrence |
| 49 single-writer installations | both | one, either orientation | The second observation cannot modify the first result |
| 24 dual installations | both | both | Two disjoint deltas and one common publication |

[FirstPublication](../tree/l2/projection-kernel/FirstPublication.tla)
uses actual endpoint operators for first-cut witnesses on the shared rows.
Its [scope](0468-composition-discharge.guide.md#b1) is separate from
the all-role protocol check. For example, in FQ the complete queue fold can take many earlier calls
and F can need subsequent layout. Stage only the frozen fold and ref
publication for the same mutation. One receipt on Q counts one selected
publication, never one setter. In NS, N may require the entire hydration
word and the next notification before a position is admissible. The
selected observation has to wait for those facts. Offline replay does
not make them available earlier in a running application.

For the other arguments the following binding survives even when the
publication protocol checks. Use the linked family and its TLA targets
for the payload or lifetime claim.

| Owner and rows | Additional binding | Why a larger caller needs separate evidence |
| --- | --- | --- |
| [0460](0460-composition-commit.explainer.md) FL and [0462](0462-composition-root.explainer.md) FR IP LR PW | Follow the same target through removal and layout, or consume the entire completed attempt's offer once | A matching ordinal cannot supply attachment timing or a completed walk |
| [0461](0461-composition-queue.explainer.md#b7) QU and [0469](0469-composition-edges.explainer.md) AQ | Use the same base and pure reducer on the complete effective word. Distinguish replayed IDs from new acknowledgements | A cutoff on publications cannot bound submissions, adjustments or rebasing |
| [0463](0463-composition-store.explainer.md) HN OR | Preserve the first measurement and actual hydration word, or the ordered root reader vector | Equal results cannot identify all readers |
| [0466](0466-composition-context.explainer.md) GJ GW JW | Preserve the provider path, placement and exact frame carried by the ticket | One cut does not restrict depth or count providers |
| [0470](0470-composition-boundary.explainer.md) AB BC BE BF BK BL BM and [0471](0471-composition-lifetimes.explainer.md) AM CE CK CM CU | Map prior rows by owner epoch, retire on replacement and carry outstanding cleanup and offers | Membership has no allocator or parent history |
| [0472](0472-composition-hidden.explainer.md) AS AV ES EV KS KV MS MV and [0473](0473-composition-work.explainer.md) EM FM LM MR | Distinguish visibility, actual attempts and committed memo, effect and ref rows | Silence on a preview is insufficient evidence of remount, skip or cleanup |

Two reductions illustrate the distinction. In OR, map initial visible
to the empty batch. [Publication](../public/contracts/ReconcilerContract.tla)
increments the ID and fixes the sequence domain at 1..2. At most one
distinct store value makes the sequence nonempty and pairwise equal.
All other root actions frame visible. This is the forward projection to
[Publish](../tree/l1/external-stores/ExternalStoresContract.tla) for
any number of such frames. In reverse, a coherent singleton already
fails ReaderSlots. Keep both RootSteps and BatchOnMutation in StoreCut.
In QU, split a finite effective word at its last element. The prefix
agrees by induction, and applying the same reduction at the last element
preserves agreement by the [append identity](0461-composition-queue.explainer.md#b7).
The checked append-ID instance is ReducerValue. This identity gives no
argument that the scheduler delivered exactly that word.

## R-416

Checked bound for the two [ProjectionKernel profiles](../conformance/projection-kernel-bound-evidence.ndjson)
of the one-occurrence model. The following reductions justify its use
within the stated cutoff or checked bounds.

* **History.** The model has cycles and checks arbitrary private-turn
  counts in this graph. Cursor parity preserves the consumption edge
  because exactly one event is supplied per advancing port. No guard
  tests the cursor. Publish has one opportunity per selected operation.
  B4 gives the concatenation condition. An input budget, a reused name
  or an outstanding callback cannot be reset by this reduction.
* **Values.** A port only copies a positive token or compares it for
  equality within the port. Zero is reserved for absence. Before
  staging a private value may be renamed on each turn because the
  previous value is discarded. At staging retain equal or different
  from the current value. Both survive in two positive representatives
  through publication. To preserve a particular failed
  equality map its two unequal witnesses to different positive tokens,
  preserving copies and every required equality. Per-port permutations
  put the initial cells at one. This reduction excludes arithmetic,
  cross-port data comparisons, concrete freshness and observable token
  histories. Ticket comparison is only against absence and this ticket.
* **Width.** For the unchanged schema restrict a safety prefix to a
  subset of ports. Intersect both role sets with the subset, restrict
  each vector, and keep the publication flag. Dropped private or staging
  actions stutter. Retained actions have the same guards. For a nonempty
  cohort retain at least one member so a publication projects to a
  publication. All retained members were ready at that cut. They might
  be ready earlier in the smaller run, which permits finite delay.
  For B1 or B2 keep the acting port and a port with a bad frame or
  sample. For B3 or B4 keep the affected port and, for a premature cut,
  a missing member. In each case one further member suffices if none
  was retained. Every finite projected prefix has a fair extension.
  If ready and open, publish once, then stutter. Otherwise stutter,
  since staging is optional. Thus weak fairness cannot mask a finite
  safety counterexample. Rename the retained indices. Pad to two
  with an idle bystander if necessary. Thus three ports suffice for
  these local safety tests.

  This width argument uses the explicit single-owner
  or pointwise updates and absence of cardinality, ordering or majority
  tests in those updates. A new action using the fourth position or the
  total cohort size would require a new reduction. For B5 use the direct
  enabledness argument above. Dropping a member need not preserve
  fairness on an arbitrary mapped action.

These are reductions of the stated protocol. Where no payload or
environment cutoff follows, retain the exact endpoint configurations
and their [property dispositions](../conformance/bound-table.tsv).
Check all projected bounds independently, including bounded sequence generation call counts,
positions, roots, keys, classes, debt and local step budgets. A second
passing bound or stable state counts alone do not establish a cutoff.
Use a wider justified joint caller or narrow the claim when a projection
exceeds a checked envelope.

## Verification

Run `react-tla check --only ProjectionKernel --only ProjectionKernel.alt --workers 1 --jobs 2`.
The primary visits 704 distinct states and the alternate 15,488.
[Controls](../tree/l2/projection-kernel/projection-kernel.mutants.mjs)
exercise extra private input consumption, writes after freeze, a changed
reader sample, partial delivery, a stale value, a missing owner, two
ticket faults, nonbinary private and shared cursors and omitted fairness.
Starting with a token already reserved for every member also violates
the opening condition of PrivateFrame. To reproduce reachability, add
`NoWitness == ~(predicate)` to a scratch copy, check it as the only
invariant under Spec with deadlock checking disabled and require its
named violation. The following predicates all have witnesses.

| Width | Predicate |
| --- | --- |
| 2 | `members = {} /\ cursor[1] = 1 /\ cursor[2] = 1` |
| 2 | `members = Ports /\ writers = {} /\ closed` |
| 2 | `members = Ports /\ writers = {1} /\ closed /\ cell[1] = 2` |
| 2 | `members = Ports /\ writers = Ports /\ closed /\ cell[1] # cell[2]` |
| 3 | `members = Ports /\ writers = {1,3} /\ closed` |
| 3 | `members = {1,2} /\ closed /\ cursor[3] = 1` |
| 3 | `members = {1,2} /\ Ready /\ ~closed /\ cursor[3] = 1` |

## Independent count check

For width n an open port has four inactive forms, eight reader forms
and twelve writer forms. These count both cursor values, the two cells,
and either no stage or a permitted intent. The per-port choices are
independent. After publication the writer's old cell is lost and its
new cell equals its intent. Each of the three roles then has four
forms, with the all-inactive cohort excluded. Thus the distinct count
is `24^n + 12^n - 4^n`, giving 704 and 15,488.

Count initial choices, open private or stage steps, publication and
closed private steps separately. Counting a writer choosing its own
value once gives `3^n + 36n·24^(n-1) + 16^n - 4^n + 8n·(12^(n-1) - 4^(n-1))`
generated states. The two branches of the Stage disjunction can both
hold. A scratch change to `IF i ∈ writers THEN TRUE ELSE v = cell[i]`
gave 2,105 and 69,339, exactly the expression above. The original
disjunction adds `4n·24^(n-1)` repeated successors. Both formulations
gave the same distinct counts and passed every property. This counts the
kernel only. It grants no additional caller cutoff.
