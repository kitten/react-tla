# Fabric targeted event delivery

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric, event dispatch

## Intent and status

Describe the boundary from the native queue to a registered React view
callback and from that callback to the priority mapping in @ref LLP 0304.
The profile is one surface and one ordinary listener per event.

## Behaviour

<a id="b1"></a>
### B1: Deliver ordinary events in queue order

Whenever the ordinary-event queue shrinks, `DispatchOrder` checks
that the serviced input was its head and that the remainder is its
tail. Service includes inputs that will be dropped before the view
callback. Service leaves the acceptance count unchanged. Each admission
appends the offered record once, charges one acceptance, and preserves
gesture state, binding and the result of the previous service.
The two-event bound counts all accepted events. Both slots must be
available in the initial state with an empty queue.

While a slot remains, every configured category, payload, target bit
and override combination must be available. An event outside that
alphabet must never enter the queue. Inverting a target in
the admission action preserves the reachable graph but changes the
caller’s event. Check that action for the supplied event separately
from the set of possible successor queues. Service must be available
whenever the queue is nonempty, including after the last admission.

TLA tree/l4/fabric/FabricEvents.tla#DispatchOrder
TLA tree/l4/fabric/FabricEvents.tla#EventAvailability

<a id="b2"></a>
### B2: Scope the synchronous callback to a live target

A missing native payload skips the native pipe. A present payload
that materializes as JS null returns early from the binding. A
missing view target yields no view update in this projection.
For a serviced input `DispatchWindow` checks that an update appears
exactly when the payload is a value and the target is present, and
that the resulting binding priority is default. The model represents
normal return with one service step. In native source the temporary
priority is set around the event-handler call, with the default
assignment after the call returns.

TLA tree/l4/fabric/FabricEvents.tla#DispatchWindow

<a id="b3"></a>
### B3: A unique event can replace an earlier queued event

For a new unique event, consider only the latest queued event for its
target. Replace that entry in place if it is also unique and has the
same kind. An intervening event for another target does not prevent
replacement. A same-target event of another kind or a nonunique event
for that target does prevent replacement. Ordinary inputs append.

TLA tree/l4/fabric/FabricEventQueue.tla#CoalesceAtNewestTarget

<a id="b4"></a>
### B4: Detach the batch before delivering its callbacks

A beat moves the native queue into a detached batch. The model takes
one batch at a time. `DrainDetachedBatch` checks that admission
preserves the batch and delivery history, growth takes the queue and
clears it, and shrinkage takes the tail and records the prior head ID.
Inputs accepted during a drain enter the fresh queue and cannot
replace the detached entries. Delivery must preserve that fresh queue.
Taking the next batch keeps the completed delivery prefix. Neither
operation changes the admission count or last admitted event.

Admission starts at zero with no queued, detached or delivered events.
Each input receives the next consecutive ID and keeps its offered
target, kind and uniqueness bit. Permuting the two possible uniqueness
bits can leave every reachable queue in the graph while changing the
event a caller supplies. Check the supplied input separately. Every
configured input must remain available within the bound. A waiting
queue with no detached batch admits a take, and every nonempty batch
admits a delivery, even when no further inputs fit.

The fixed caller starts at position zero. It accepts three unique inputs, `a/move`, `b/up`,
and `a/move`, with successive IDs 1–3. It detaches, delivers ID 3,
accepts a new `a/move` with ID 4, and delivers ID 2. The caller
checks the first and final delivery prefixes and requires ID 4 to
remain queued. Every prescribed nonterminal step is enabled at zero
explorer budget with empty target and kind alphabets.

TLA tree/l4/fabric/FabricEventQueue.tla#DrainDetachedBatch
TLA tree/l4/fabric/FabricEventQueue.tla#QueueAvailability

Each step advances by one through position seven. The pending queue,
detached batch and delivery prefix must agree at every position, including
the target, kind and uniqueness of each input. Changing the second kind
keeps the delivered IDs but violates this input check.

TLA tree/l4/fabric/FabricEventQueueCaller.tla#CallerIndependent
TLA tree/l4/fabric/FabricEventQueueCaller.tla#CallerDelivery

## Boundary contract

Each dispatched view event can make one ordinary update request in this
projection. An absent view target may still reach the renderer's raw
event emitter with a null handle.

## Sources

See the [Fabric source index](../conformance/react-native-source-index.md)
for EventQueue.cpp, EventQueueProcessor.cpp, UIManagerBinding.cpp and
ReactFabricEventEmitter.js. The native beat flushes state updates
before detaching events. The queue model projects only the event
batch, with deliveries represented as consumed event IDs. Processing
a detached input does not itself imply a live view callback.

## Invariants

No additional catalogue invariant.

## Model

`FabricQueueContract` defines replacement at the latest queued entry
for the target. `FabricEventQueue` enumerates finite acceptance and
detachment schedules. `FabricEvents` independently models ordinary
FIFO service and the projected result of one normally returning
callback per eligible event. Stuttering is allowed without fairness.
The checks establish step safety and fixed-word enabledness. Eventual
delivery, overlapping beats, throwing and reentrant callbacks,
target-retention semantics, plugin routes and coalescing composed
with listener priority require additional contracts.

## Rulings

[R-113](0304-fabric-update-priorities.explainer.md#r-113) and
[R-114](0305-fabric-event-delivery.explainer.md#r-114) record the checked bounds.

## Verification and completion

Run `react-tla check --workers 1 --only FabricEvents --only FabricEvents.alt --only FabricEventQueue --only FabricEventQueue.alt --only FabricEventQueueCaller`.
The ordinary FIFO bounds are listed in LLP 0304. Enqueue two distinct
events before service to exercise order, or service a canceled
targeted event to exercise the callback gate. The LIFO, cancellation
and binding-priority controls exercise those checks.

The primary unique-event profile has targets `a` and `b`, kinds
`move` and `up`, and at most three inputs. The alternate has target
`a`, the same kinds and at most two inputs. Both vary the uniqueness
bit on every input. In the primary, accept unique `a/move`, `b/up`,
`a/move` before take to exercise replacement across a different
target. Change the middle target to `a` to reach the kind barrier.
A nonunique `a/move` in the middle exercises the uniqueness barrier.
Either profile can accept two identical unique inputs before take
to exercise replacement, or take between them to exercise detached
batch isolation. The controls skip a barrier or replacement,
mutate the detached batch or break the caller word.

The [Fantom reproduction in LLP 0302](0302-fabric-mounting.explainer.md#verification-and-completion)
checks callback IDs `[3, 2]` across targets and `[1, 2, 3]` for
the same-target kind barrier. The reversed orders are negative
replay controls. The runtime fixture enqueues the full input word
before draining. It leaves the nonunique barrier and arrival during
drain to the model.

<!-- Ruling records -->

## R-114

Fabric, finite verification. FINITE FABRIC UNIQUE EVENT QUEUE. Credit
`CoalesceAtNewestTarget`, `DrainDetachedBatch` and `QueueAvailability` in
[FabricEventQueue.cfg](../tree/l4/fabric/FabricEventQueue.cfg) and
its [alternate](../tree/l4/fabric/FabricEventQueue.alt.cfg).
Everystate 0.4.13 exhausted 2,561 and 75 distinct states. The primary
has at most three input events, two targets and two kinds. The
alternate has two inputs, one target and two kinds. Each input can
be ordinary or unique. The shape controls check a same-target kind
barrier, a replacement in a detached batch and a skipped replacement.
The [fixed-word caller](../tree/l4/fabric/FabricEventQueueCaller.cfg)
exhausted eight states with four inputs at zero explorer budget.

The separate Fantom replay at the pin distinguishes replacement across another target
from three events for one target with two kinds. The same replay
validates the callback order, including the newer event moving into
the earlier queue position. The finite model also permits arrival
while a batch is draining. That interleaving is model evidence.
No cutoff is recorded for longer queues, overlapping beats,
retention of native targets or composition with all listener routes.
