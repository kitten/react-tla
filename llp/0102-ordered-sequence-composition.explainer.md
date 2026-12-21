# Abstract ordered-sequence composition

**Type:** Explainer
**Status:** Active
**Systems:** Abstract composition (Flight)

## Intent and status

Lift the `Complete(occurrence, payload)` to `Ready(site, value)` boundary
from [LLP 0100](0100-flight-row-completion.explainer.md) to a finite ordered
observation. The inputs below are hypotheses of a reusable lemma, not
claims about any producer, transport or consumer implementation.

## Behaviour

### B1: Ordinals own publication positions

Fix the item count `n >= 0`. Ordinals 1 through n own items and n+1
owns the sole terminal. Ownership does not depend on the order that
values become ready, and equal payloads do not identify two ordinals.
The log is append-only. From a prefix of length k, the only allowed
publication is at ordinal k+1, provided that ordinal exists.

TLA tree/l4/ordered-sequence/OrderedSequence.tla#OrdinalPrefix

### B2: Item readiness is monotone

Start with no ready ordinals. Readiness may be granted in any order and
may be grouped. Once granted it persists, with its value fixed by the
certificate for that ordinal. A ready successor cannot publish while its
predecessor is missing from the prefix. Readiness does not itself publish.

TLA tree/l4/ordered-sequence/OrderedSequence.tla#ItemReadiness

### B3: Terminal readiness is distinct from publication

The terminal has its own readiness certificate and may become ready
before any item. Publish it only when it is ready and all n items have
published. For n = 0 this is just the terminal readiness gate. Completion
is terminal publication, not receipt of a notification, readiness of the
last item, or absence of enabled work.

TLA tree/l4/ordered-sequence/OrderedSequence.tla#TerminalAfterItems

### B4: Completing schedules agree under a common certificate

Fix a certificate `C` mapping every ordinal to its value in a common
observation domain. Two schedules with the same n and C may grant
readiness and publish at different times. If both complete, they have
the same ordered item observations and the same terminal observation.
Each side must also match C at every published position, even before
completion. Agreement alone cannot detect a shared wrong value.
No equality of timings or of prefixes at equal times follows.

TLA tree/l4/ordered-sequence/OrderedSequence.tla#CertifiedPrefix
TLA tree/l4/ordered-sequence/OrderedSequence.tla#CompletedAgreement

### B5: The finite fixture drains under its service assumption

Only in the positive executable fixture, every outstanding ordinal can
be granted readiness by a next step. Weak fairness of the combined
transition then ensures both schedules complete. The composition lemma
itself assumes completion and needs no fairness premise.

TLA tree/l4/ordered-sequence/OrderedSequence.tla#FixtureDrains

### B6: Acyclic writer commits supply the sequence certificate

With independently fixed writers, routing and local operations, grant an
ordinal only after its designated site commits. Project all ready values
using one stable allocation naming per run, preserving and reflecting
aliases throughout the observation.

TLA tree/l4/ordered-sequence/OrderedSequenceAdapter.tla#AdapterCommits
TLA tree/l4/ordered-sequence/OrderedSequenceAdapter.tla#AdapterGrants
TLA tree/l4/ordered-sequence/OrderedSequenceAdapter.tla#AdapterPrefix

### B7: Adapter service is a separate premise

Completion follows if owed completions arrive and enabled commits,
grants and publications are eventually served. The bounded adapter
provides these steps and checks fixture drain under combined weak
fairness. Certified prefixes do not require service.

TLA tree/l4/ordered-sequence/OrderedSequenceAdapter.tla#AdapterDrains

### B8: Queued successor and direct-item ordering

`FlightStreamSuccessor` starts after two model rows have been dispatched.
The first waits for writer A, and the second waits for the first and
writer B. The model enumerates the six permutations of A, B and a
direct item D, each followed by terminal C. The framing check lists
all six schedules independently and requires the start predicate to
admit each one with an empty view and no bytes consumed. The check
also verifies the actual initial cursor. Starting at byte one used
to bypass the schedule check as well as losing the initial cut. Removing
A–D–B–C from the generator previously eliminated the only bypass
while every remaining run passed. Another control blocks both
direct-first schedules at admission. A run keeps its chosen
permutation through every byte advance and dispatch. A control swaps the
first two events on the initial advance, which preserves the set of
reachable snapshots but changes the effect order for a given input. A terminal arriving before
either writer is outside this successful-close envelope. The widths
of A, B, D and C are respectively 3, 2, 4 and 1 in main, with a slice
cap of 2. Alt uses widths 3, 2, 3 and 1 with a cap of 1. The standalone
zero profile keeps the main widths and removes the slice cap. Each
nonstuttering step either advances the byte cursor or dispatches a row.
Under weak fairness of their combined transition the four rows drain.
The rank oracle predicts whether D bypasses the second model and
requires C to stay last. A–D–B–C and A–B–D–C reach the two sides of
the oracle once all four rows are dispatched.
Everystate 0.4.13 exhausted 108, 84 and 162 distinct states in the
primary, alternate and zero-cap profiles. Named controls detect early
dispatch, ignoring a writer, retaining the old tail, losing detached
listeners and dropping service fairness.

The writer check compares each installed value to its dispatched site.
Model one needs A. Model two needs both A and B. Swapping an installed
value formerly preserved the 108 and 84 distinct states because the
effect word uses the site labels. The cut check now compares the effect
prefix, the tail after the first writer, and the listener retained when
D arrives before A. This checks intermediate observations too, including
loss of a listener before its expected wake.

The framing check sums widths by the set of preceding events. Until
each complete row is dispatched the byte cursor must stay fixed.
Afterwards every cut up to the slice cap must remain available.
Restricting the main profile to one-byte advances or allowing the next
advance before dispatch violates this check.

The Node fixture in `harness/flight/flight-stream-successor.mjs` captures three
producer schedules and checks live and retained demand with write, row
and one-byte partitions. In the A–D–B capture, the direct item overtakes
the second model under live demand on both builds and under retained
demand in production. Retained development demand keeps the authored
order. The other two captures keep the authored order in both modes.
Every replay checks the two Blob types and payloads, the direct text
and terminal completion. Each live replay also checks the observed
prefix after the root, both queued model rows, each of the three
producer events and C. A–D–B reveals the first model, D and then the
second. B–D–A reveals nothing until A, then both models and D together.
A–B–D reveals each value in authored order. Only C adds done. Retained
demand starts after end. The runtime captures put C after both
writers. The abstract profiles do not establish a concrete dispatch
correspondence, general arrival-order agreement or a cutoff.

TLA tree/l4/flight-wire/FlightStreamSuccessor.tla#Framed
TLA tree/l4/flight-wire/FlightStreamSuccessor.tla#Writers
TLA tree/l4/flight-wire/FlightStreamSuccessor.tla#Cut
TLA tree/l4/flight-wire/FlightStreamSuccessor.tla#Finishes

## Boundary contract

A caller supplies a fixed finite ordered index and a schedule-independent
certificate. Each grant represents the corresponding site having produced
its stable ready value. If several occurrences feed a site, their work
must be discharged before granting it. If one occurrence feeds several
sites, it does not collapse their ownership. Use separate item and terminal
projections even if their values coincide. A certificate may express
allocation identity via stable names, but those names must preserve and
reflect the identity relations in the chosen observation, including
aliases between items and the terminal. Per-item structural equality
alone does not supply that premise.

To apply this to an implementation, prove for the claimed class of inputs
and schedules:

- A fixed ordinal index and terminal role, with unique ownership and no
  dropped, duplicated, or reassigned observations. Establish this
  independently of readiness, callback order, or demand timing.
- A mapping from completed occurrences and writer dependencies to ready
  sites. Prove that grants are sound, stable and yield the same certificate
  across schedules, including any observed allocation relations and any
  terminal value or status. Neither input exhaustion nor terminal receipt
  supplies outstanding writer debt.
- A projection of consumer steps that either stutter or implement readiness
  grants and append the next ready ordinal. Show that it preserves the
  designated external observations, including the terminal gate. An
  indexed consumer with out-of-order settlement needs a proof for its
  logical ordered observation. It need not, and generally cannot, map
  notification order directly to the publication log.
- A separate completion argument for any claim that all schedules in
  scope drain. Account for input, demand, external service and terminal
  processing. For any further consequence about rendering, establish
  the separate decoded convergence premises and correspondence for the renderer.

## Sources

[LLP 0100](0100-flight-row-completion.explainer.md) supplies the interface
vocabulary and the separate acyclic value argument.
[LLP 0101](0101-flight-ordered-completion.explainer.md) distinguishes effect
prefixes from indexed call results for its audited shapes. Neither LLP
is used as an implementation-wide readiness or lifecycle theorem.

## Invariants

- INV-SEQUENCEOWNERSHIP TLA tree/l4/ordered-sequence/OrderedSequence.tla#OrdinalPrefix
- INV-SEQUENCEREADINESS TLA tree/l4/ordered-sequence/OrderedSequence.tla#ItemReadiness
- INV-SEQUENCETERMINAL TLA tree/l4/ordered-sequence/OrderedSequence.tla#TerminalAfterItems
- INV-SEQUENCEAGREEMENT TLA tree/l4/ordered-sequence/OrderedSequence.tla#CompletedAgreement
- INV-SEQUENCECERTIFICATE TLA tree/l4/ordered-sequence/OrderedSequence.tla#CertifiedPrefix
- INV-SEQUENCEADAPTER TLA tree/l4/ordered-sequence/OrderedSequenceAdapter.tla#AdapterCommits
- INV-SEQUENCEADAPTER TLA tree/l4/ordered-sequence/OrderedSequenceAdapter.tla#AdapterGrants
- INV-SEQUENCEADAPTER TLA tree/l4/ordered-sequence/OrderedSequenceAdapter.tla#AdapterPrefix

## Model

### Proposed prefix extension beyond the checked lengths

In each schedule maintain that the ready set only grows and that the log
of length k consists exactly of the first k pairs `(i, C(i))`, all of
whose ordinals are ready. The empty log satisfies the invariant. A
readiness grant leaves the log unchanged and cannot invalidate an old
entry. A publication takes only the next owner k+1, requires it to be
ready, and appends its certified value. These cases explain the proposed prefix invariant, including through
stuttering. The target at completion is the full certified log with
one terminal as its last entry, which would yield equal projections.
The proposal fixes C independently of either run's output.

### Abstract adapter from LLP 0100

Before any run, fix the finite acyclic graph of destination sites with
unique writers, the occurrence keys with immutable payloads and the
required occurrences for each site. Fix the ordered dependency reads,
the local operation at each site and a site selector for every item
ordinal and, separately, the terminal. The selector and terminal role
do not depend on demand, arrival or readiness order. A site's commit
requires its designated occurrences to be complete and every required
writer committed. Commits are one-shot and stable. Terminal status or
metadata, if observed, is part of the terminal projection, not inferred
from delivery ending.

Require each local operation to produce fixed data and fixed reference
wiring on equal named inputs. It can forward a reference, or allocate
fresh at a predetermined logical allocation position. Name each such
position by its site and local slot, with distinct names for distinct
fresh allocations. Include independently named input identities if
supplied as data. Local operations must respect those identities and
must not observe concrete addresses, timing or mutable shared state.
Projection selects fixed fields or paths and retains the names of every
observable reference, including references nested inside values.

Give each site the rank of its longest path to a prerequisite. At rank
zero evaluate its operation on the fixed completed payloads in the
named domain. At rank k evaluate it on those payloads and the named
results of its lower-rank writers, in the prescribed read order. This
defines a normal form before execution. Inductively, in any run a
rank-k commit has exactly these arguments after naming. Forwarded
references keep their existing names and each fresh reference extends
the run's naming with its unused site-slot name. Freshness makes the
extension injective and stable. Thus equal names are exactly equal
allocations within a run, for the entire committed observation, not
just within each result. The proposed adapter correspondence requires commits, including in
stalled runs, to agree with the named normal form.

Define C(i) by applying the fixed ordinal projection to the normal
form of its designated site. Completed occurrences and commits can
stutter at the sequence boundary. A batch grant uses only already
committed sites, so every newly ready ordinal has C(i) under the same
naming as previously ready ordinals. In particular, a grant cannot
split a shared identity or merge distinct identities across earlier
and later items, nested fields or the terminal. Publish only the next
ready ordinal, using that stable projection. The open extension would combine the proposed prefix and adapter
conditions to compare whole observations up to allocation renaming.
The graph and local contracts determine the candidate certificate.

For completion, consider the dependency closure of the designated
sites. Once the required occurrences arrive, a remaining site of
least rank has all prerequisites committed. Eventual service of these
commits exhausts that finite closure. Eventual grants then make all
ordinals ready, and eventual service of each successive publication
ends with the terminal. The argument needs no service of unrelated
sites, but it does require any demand or external work that gates these
steps to be served. Failure of those premises leaves the safety and
conditional agreement arguments intact. This is an abstract adapter,
not a proof that any concrete producer, framer, writer or consumer
refines it.

### Bounded check

`OrderedSequenceView` provides the state and operations without bounds
or fixture parameters. Its append and grant operators are updates, not
validators. Callers must respect the ordinal, readiness and certificate
premises. `OrderedSequence` checks two independently stepped copies with
common nondeterministic inputs. Values are tokens, so the checker includes
equal payloads at different ordinals but does not model native allocations.
The terminal is represented by a distinguished ordinal and has its own
observation field.

With explicit bounds, the main profile uses up to three items and a readiness
batch cap of one. Alt uses up to two items and a cap of two. Both
use tokens `"a"` and `"b"`. The standalone zero-budget profile keeps
the three-item bound and allows any eligible batch size. Every profile
includes n = 0, where granting and publishing the terminal on both
sides reaches the guard of `CompletedAgreement` without item steps. Each
positive step increases the sum of ready-set sizes and log lengths across
the two copies. This sum is bounded, and a step is enabled while either
copy is incomplete. Weak fairness of the combined transition therefore
suffices in the fixture, without a per-ordinal service assumption there.

The adapter fixture runs the LLP 0100 commit gate and LLP 0102 sequence
updates together on two independent schedules. Its fixed graph includes
two distinct fresh leaves with equal payloads, an alias of one leaf and
a fresh pair that retains that leaf through both a direct and an
indirect read. The terminal observes the shared leaf even when there
are no items. The independent oracle expands the rank recursion for
this graph. Checks compare each committed token, grant and published
prefix to that oracle, with names inside nested tokens so cross-value
alias errors cannot hide behind per-value structural equality. The
adapter main profile uses up to two items and grant batches of up to
two. Adapter alt uses up to three items and one grant per step.
Adapter zero keeps the three-item bound and removes the batch cap.
Receipt and commit can interleave independently on both
sides. Every nonstuttering step increases the total counts of
completions, commits, grants or publications. Before drain a missing
receipt, a minimal-rank pending commit, a pending grant, or the next
publication is enabled. This proves why combined weak fairness suffices
for the bounded adapter, without treating real service as automatic.

## Rulings

All legal arrival orders must agree. The [failure summary](0486-ruling-catalogue.explainer.md#verification-on-the-pin)
records the counted failures. The prior exact-commit decoded convergence evidence is separate
(SHA256SUMS digest
`dc4022560ea60bd19bacce76db6eaf2ae65bd0b0836ba198986d86bfc8463138`). This unit
neither reruns that evidence nor extends it. It does not prove React
correspondence, general decoded-model convergence, an authored round trip, or
final-tree equality. There is no model of wire delivery, cyclic debt, rejection,
cancellation, byte controllers, or render history.

## Verification and completion

Source checkout only. Run the focused checker.

```sh
pnpm exec sh scripts/model/controls/check-ordered-sequence.sh "$report_dir"
```

The controls assign a ready successor to the wrong position, publish
an unready item, publish a ready terminal too early, assign different
terminal payloads, and assign the same wrong first value to both sides.
The last control passes agreement alone but fails the certified-prefix
check. The stall control permits terminal readiness and suppresses
terminal publication. It preserves the safety checks but fails the sole
temporal property, `FixtureDrains`. The adapter's copied-alias control
fails the grant check even though the payload is unchanged.

The model checker runs main and alt for both ordered sequence modules and
the controls in `tree/l4/ordered-sequence/ordered-sequence.mutants.mjs`.
They make each
failing focused fault unconditional. The passing agreement control runs
only in the focused checker. An added adapter control withholds the
terminal and fails `AdapterDrains`.

Replay B8's model with a fresh report directory. The standalone driver
runs main, alt and zero and checks four safety counterexamples. The
ordinary checker registry also tests changes to the selected schedule,
byte cuts, installed values and retained listeners, and removal of
service fairness against `Finishes`.

```sh
pnpm flight stream-successor -- "$stream_report_dir"
```

The historical Flight run used `f732f2ad70f3`. For the current
`pin` replay the harness verifies both build stamps against `react.sha`
and reports that revision in its capture. The `bd1b10d8245d` run and
the workspace's 19.3.1 release replay both reproduced the B8 observations
in development and production.

```sh
for target in pin release; do
  for mode in development production; do
    NODE_ENV=$mode pnpm exec node --conditions=react-server harness/flight/flight-stream-successor.mjs "$target"
  done
done
```
