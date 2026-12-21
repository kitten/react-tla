# Class queue publication in the reconciler

**Type:** Explainer
**Status:** Active
**Systems:** React class components in one visible client root

## Intent and status

Combine the class queue of LLP 0311 with the common render/commit
contract of LLP 0040 and public root frame of LLP 0060. LLP 0312
describes mount, update and removal of the instance. This composition
checks queue-driven publications for a fixed mounted class lifetime.

## Behaviour

### B1: Acknowledge the same requests at both boundaries

A root offer records the corresponding queue submission. The root
frame acknowledges exactly the requests acknowledged by the class
publication. The class state is the common queue contract's ordered
result for those requests.

TLA tree/l2/class-reconciler/ClassReconciler.tla#AcknowledgedFrame

The predicate checks equality of the two acknowledgement sets,
equality of request counts and the ordered queue fold. The offer
actions append a queue entry and a root request together. The root
entry has a fixed child projection and no class payload.

### B2: Seal only a prepared class snapshot

A discarded candidate does not seal a host ticket. The next prepared
candidate can use the preserved queue requests. The sealed frame's
value follows that candidate and the queue contract's selected fold.

TLA tree/l2/class-reconciler/ClassReconciler.tla#RepreparedFrame

`DiscardClass` preserves the root and render/commit variables and is
restricted to the idle window. `SealClass` opens the mutation window
with the ready candidate as its ticket. `RepreparedFrame` checks the
selected fold at any ready candidate and ticket equality throughout
the mutation window. Normal offers can append after sealing without
changing the candidate cutoff. The same-scan offer can change that
cutoff and is restricted to the idle window before sealing.

### B3: Publish the class state and host frame together

The render/commit and reconciler frames advance together. The
published host cell contains the class state at the same publication.

Each bounded class offer can reach the root. Every selection covering
outstanding work can prepare a candidate when the queue is free. A ready
candidate can seal or be discarded while the window is idle.
`ComposeNext` must also offer each eligible submission during a scan
within the call limit.

Every sealed ticket admits a step that publishes that ticket and opens
layout. Layout can then finish. The check establishes enabledness.
Eventual service requires a scheduling premise.

TLA tree/l2/class-reconciler/ClassReconciler.tla#WholeFrame
TLA tree/l2/class-reconciler/ClassReconciler.tla#PublicationEnabled

`WholeFrame` equates the publication IDs and, after the first
publication, equates the screen contents with the class state
projection. `MutateClass` conjoins queue publication, screen
mutation, and root publication in one step. The root projection
has fixed children, context and reader values during this lifetime.

### B4: Publish class callbacks in the common layout window

The callback queue enters layout on publication. Both composed
contracts observe the same ordered layout batch. The class callback
history retains the one-callback-per-acknowledged-request obligation.

TLA tree/l2/class-reconciler/ClassReconciler.tla#ClassLayout

`FinishClass` maps pending callback positions to ordered layout
setup events for one node, supplies that batch to both contracts
and retires the queue callbacks. `ClassLayout` checks equality of
the two event logs, emptiness of the pending class batch outside
the layout window and the duplicate-free acknowledged callback
partition from LLP 0311. The event records identify positions,
so their equality cannot identify a swap of two callback IDs.
An isolated reversal at queue publication passed the joined
primary, queue alternate and queue caller invariants. The fixed
queue word uses single-item batches. Replay with an exact
multi-callback log supplies an order check for its own word.

### B5: Replay a caller interruption with zero exploration budget

An explicit caller submits two requests at different priorities,
discards work, publishes the urgent selection and then completes
deferred work. It checks the applied ID set, class host cell and
delivered sequence at positions 8 and 12. `CallerProgress`
checks that each next explicit action is enabled.

The driver advances exactly one position per call. Both submissions,
the discarded sync selection, its replacement and the final combined
selection are checked before and after publication. A fixed merge of the
current props produces the same final value as the functional append,
so the caller also checks the request records themselves.

TLA tree/l2/class-reconciler/ClassReconcilerCaller.tla#CallerProgress
TLA tree/l2/class-reconciler/ClassReconcilerCaller.tla#CallerFrames

## Sources

- DERIVED B1–B5 from LLP 0010, LLP 0040, LLP 0060 and LLP 0311.

## Invariants

- INV-UPDATES checks queue and root acknowledgments against a common fold. TLA tree/l2/class-reconciler/ClassReconciler.tla#AcknowledgedFrame
- INV-RESUME checks the selected re-preparation and sealed snapshot. TLA tree/l2/class-reconciler/ClassReconciler.tla#RepreparedFrame
- INV-ATOMIC checks the joined frame. TLA tree/l2/class-reconciler/ClassReconciler.tla#WholeFrame
- INV-EFFECTS checks the joined layout phase. TLA tree/l2/class-reconciler/ClassReconciler.tla#ClassLayout

## Model

`ClassReconciler` extends the class queue and instantiates the
existing render/commit and reconciler contracts. The local
simulation argument aligns the queue IDs with root request
positions after each joint offer. At mutation the same next
acknowledgement set supplies the root frame, and the sealed ticket
supplies the screen. In mutation the root is settled, the updated
acknowledgements extend the prior set inside the root request
domain, and the last applied request describes the same fixed
child and context. Both contracts enter layout. The batch
orders positions of the single node by increasing slot, so it
meets the commit layout order. Both actions consume it without a
passive phase and return to idle or settled. Root paint, passive
work, additional children and class mount or removal are outside
this composition.

## Rulings

R-133 records the finite composition profiles.

## Verification and completion

Run `react-tla check --only ClassReconciler --only ClassReconciler.alt --only ClassReconcilerCaller`.

- The primary admits two requests with merge, append and force,
  argument `1` and props step `2`. The alternate admits one
  request, with replacement, append, noop and force, arguments
  `0` and `1`, and props step `1`. Ordinary offers target `x`,
  can use either priority and always carry callbacks. Both profiles
  can offer a sync request, prepare, discard, reprepare, seal,
  mutate and finish to exercise ticket, publication and layout.
- Only the primary has room for same-scan submission or a
  two-request priority rebase. Offer a sync append, prepare sync
  and join a sync merge before sealing to reach the first case.
  For rebase, offer a deferred append before a sync request,
  publish sync only and lay out, then prepare both classes. A
  discarded and re-prepared sync attempt is also in the caller.
  The late same-scan mutation control reaches the stale-ticket
  mismatch by permitting the join after sealing.
- The fixed caller bypasses the exploration budget and alphabets,
  using twelve explicit steps at `MaxCalls = 0`. All profiles
  disable deadlock checking and allow stuttering with no fairness
  assumption.

Use the `queue-and-composition` runner in LLP 0311. It replays
the same six words in both models by mapping queue publication
to sealing and mutation, and mapping layout to finishing.
The runner compares host and callback projections and derives
expected applied IDs from the observed callback IDs in these
all-callback fixtures. It also requires the class host projection
in the composed screen at each observation. The root's internal
acknowledgement set and the two abstract layout logs have no
independent React probes in this replay. The duplicate-callback
replay is rejected and the model's late-write control reproduces
the stale-ticket failure recorded in R-133. That counterexample
concerns the model's phase guard.

These projections can support a library safety argument for a
fixed visible instance with a caller-owned schedule. Verifying
all client behaviors or substituting a rewrite would require
an observation mapping and a simulation that preserves admitted
requests, selected publications, callback identity and order,
and client-visible step availability beyond the tested words.
Eventual publication or callback delivery needs a separate
service premise. The composition checks finite safety properties
without a cutoff for trees, priorities or interleavings.

<!-- Ruling records -->

## R-133

package, finite verification. FINITE JOINED QUEUE AND RECONCILER PUBLICATION.
Everystate exhausted 739 primary, 97 alternate and 13 zero-budget
caller states. The primary admits two requests of either priority,
the alternate one request with a different payload alphabet. The
caller supplies an explicit deferred/synchronous word and one
discard. All eight isolated controls were rejected. The queue
runner replays the same six projected class histories against both
the queue and joined contracts in all eight variants.

During development the composition allowed a recursive submission
after its host ticket sealed. Everystate reported RepreparedFrame
on a two-request counterexample. The submission now requires the
render window before sealing. The isolated reintroduced late-write
mutant reproduces the failure. The profiles check one class lifetime,
one logical root, and the publication and layout projections used
here. They supply no cutoff for larger trees or arbitrary interleavings.
