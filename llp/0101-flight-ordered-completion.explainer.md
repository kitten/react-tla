# Flight ordered completion for authored mixed sequences

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node server, Writable output and client (Node webpack)

## Intent and status

Discharge the producer placement and consumer-order premises of
[LLP 0100](0100-flight-row-completion.explainer.md) and
[LLP 0094](0094-flight-ordered-terminal.explainer.md) for two successful
sequence shapes. Use an ordinary object ReadableStream or single-shot async
generator with a plain item containing a fresh Blob and nested Uint8Array,
followed by a direct scalar Unicode string or Uint8Array (including empty).
The stream closes. The iterator explicitly returns a plain object with
its own fresh Blob. Use stable native inputs, no other readers, aliases
between the authored constructors, application callbacks that mutate values,
imports, external arguments, or debug channel dependencies. Source claims
are at the Node webpack pin. React 19.3.1 dev/prod are black-box cross-checks.

## Behaviour

### B1: Producer placement determines the decoder role

TLA tree/l4/flight-wire/FlightOrderedCompletion.tla#Framed
TLA tree/l4/flight-wire/FlightOrderedCompletion.tla#ProducerOrder
TLA tree/l4/flight-wire/FlightOrderedCompletion.tla#Writers

Start installs the handle before the root references it or a same-ID
occurrence uses it. A fresh binary definition is installed before the
model lookup that uses it. A Blob input model can arrive after its owning
model, which waits on a model writer, not a late binary installation.
An iterator's plain return outline precedes its C reference, but the Blob
input for that outline can follow C. An empty direct item is followed by
nonempty wire input and is not a final empty definition at EOF.

### B2: The object stream publishes a prefix through close

TLA tree/l4/flight-wire/FlightOrderedCompletion.tla#StreamPrefix

For this shape there is at most one model enqueue that can wait. The
following direct enqueue does not create a new tail. If the model is
blocked when direct or C arrives, its enqueue listener is first, the
direct listener is next if needed, and close is last if needed. If the
model settles between those arrivals the remaining operations are already
ordered after that wake. A full drain observes the two original values
in order and then done, even when C precedes the Blob input.

### B3: Iterator results correspond to call indices, not wake order

TLA tree/l4/flight-wire/FlightOrderedCompletion.tla#Slots

The first two next calls own the two item slots. The third owns the
explicit return and waits for its own constructor data. Extra calls
observe done with undefined, including calls already reserved at C.
Direct and extra slots can settle while the first item or the return
is blocked. There is no cross-item readiness edge for an iterator.

### B4: Complete delivery and service drain the designated projection

TLA tree/l4/flight-wire/FlightOrderedCompletion.tla#Drains

End is not a second terminal, does not pay a dependency, and cannot
close the object stream ahead of its local close effect. With successful
service and demand, the complete word drains under LLP 0100's acyclic
writer argument. This is not unconditional liveness of producer reads,
Writable drains, or consumer demand.

## Boundary contract

1. Producer allocation assigns one fresh ID to the handle and fresh IDs to
   its definitions and models. The two item occurrences and C reuse the
   handle ID. Their keys are the handle ID and occurrence ordinal, never
   outline addresses.
2. The Writable delivers a word, not a sequence of semantic writer commits.
   Framing maps each complete occurrence to its writer or consumer action.
   For the empty item at a comma cut, the next nonempty slice provides the
   parser step, not a payload byte. The local C supplies later bytes even
   when unrelated model rows intervene.
3. Model revival uses LLP 0100's `Complete` and `Ready` interface. The
   first item's destinations read the nested binary definition and the Blob
   input model, which itself reads its binary parts. The return outline
   likewise reads its own Blob input. The installed native values, ordered
   Blob parts and type travel through those edges. Blob identity belongs to
   the constructor destination. A direct item is a leaf with no such edge.
4. The consumer adds effect ordering only for the object stream. For the
   iterator, C receipt assigns the return slot and unblocks extras even
   if the return slot's value is not ready.

## Sources

- Handle allocation and producer pump order follow
  `Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1872@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`.
  The direct item paths share
  `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`.
- The fresh binary definition is emitted by
  `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`.
  Blob reader completion pings the independent model task in
  `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`.
  Explicit return calls
  `Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`
  before enqueuing C.
- Regular model and pair appends drain in order in
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`.
  `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:218@f732f2ad70f3`
  resumes on drain.
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:203@f732f2ad70f3`
  supplies ordered writes, final buffer flush and Writable end.
- `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`
  installs the handle. The fresh-ID installation and existing-controller
  routes are in `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`.
- `Source packages/react-client/src/ReactFlightClient.js:3980@f732f2ad70f3`
  registers stream effects, and
  `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`
  invokes the listeners in registration order.
  `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`
  uses its own indexed buffer.
  `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`
  dispatches C to the controller.
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  takes end through the independent response-close path.

## Invariants

- INV-ORDEREDFRAME TLA tree/l4/flight-wire/FlightOrderedCompletion.tla#Framed
- INV-ORDEREDPLACEMENT TLA tree/l4/flight-wire/FlightOrderedCompletion.tla#ProducerOrder
- INV-ORDEREDWRITER TLA tree/l4/flight-wire/FlightOrderedCompletion.tla#Writers
- INV-ORDEREDPUBLICATION TLA tree/l4/flight-wire/FlightOrderedCompletion.tla#StreamPrefix
- INV-ORDEREDSLOT TLA tree/l4/flight-wire/FlightOrderedCompletion.tla#Slots

## Model

### Producer and installation induction

The pump queues R or x before starting reads and before returning the
root's handle reference. Each successfully serviced entry queues its
occurrence before asking for another entry. The direct path sees the
native value before the ordinary task model pass and emits T or o at
the handle ID. The mixed object takes model serialization. Nested
Uint8Array serialization queues its binary pair before exposing the
reference to the model writer. Blob serialization instead starts a
separate task. Its reader accumulates parts and pings only after done.
The part definitions still queue before the resulting input model.
The same argument applies to the Blob inside the plain return outline.
Outlining retries that plain object synchronously, so its referencing
C follows the outline row, not necessarily the Blob's input row.
No ordering between that asynchronous task's completion and the
unrelated direct item is required.

Project the regular queue onto these occurrences. Each append extends
that word and each flush removes a prefix. An atomic pair is consumed
as a unit by the regular queue even if the Writable sees several writes.
A false write means capacity is exhausted, not rejection of those bytes.
The splice removes exactly the accepted parts and drain resumes at the
remaining suffix. Buffering combines or splits but never permutes bytes.
Each sequence task accounts for its terminal, and the separate Blob
tasks and definition pairs account for their own output. By LLP 0099's
normal-completion argument, when those counts drain, the final buffer
has been written before destination end. The proposed framing transfer uses LLP 0100 to explain preservation
of the projected order across partitions, including the zero-length
direct item case. The Frame and ProducerOrder checks are finite.

The first root lookup sees the already installed handle. Every binary
lookup in the constructed graph sees an installed definition because
its pair is earlier than its first referencing model, even for eager
demand. The Blob wait, if any, is on the separate ordinary model chunk
whose listeners survive its resolution. The following direct item sees
an existing controller. The generic decoder path that installs a text
or buffer at an ordinary ID can represent a direct ordinary result,
but here that path is reached only for fresh definitions, not for root,
Promise or explicit-return results. Nor is replacement of an already
waited-on pending definition used as a wakeup mechanism. The object
stream C has no return payload to revive, and the iterator C uses a
model reference, not a direct return buffer.

### Consumer induction

For stream effects, maintain the applied prefix and either no tail, or
the first model's blocked chunk. Model arrival tries initialization first.
If blocked, the enqueue listener is installed with the tail. A later
direct occurrence runs synchronously if there is no tail, or appends
its callback to that *same* chunk. The object-stream close sets the latch
and either acts synchronously or appends close and clears the pointer.
There is no later same-handle occurrence to bypass that clear. There
is also no later model to execute LLP 0094's clear-before-initialize
successor callback. This explains the proviso for the proposed transfer of this authored
shape. General multi-model sequences remain open. If the first model is
already initialized when a late callback is attached, its then path
invokes the callback on the ready value, again after prior enqueue.
Native reads consume the resulting prefix and drain before done.

For the iterator, maintain that the write prefix owns consecutive
occurrences and the read index maps each call to its own result chunk.
Each complete item claims one slot, resolving a reservation or storing
a result for future demand. C claims the next index and fills reserved
extras with done/undefined. The return slot may wait for its own Blob
input, independently of the first item. Later next calls at the closed
boundary return done/undefined. In the complete word all required
definition and model rows are present before EOF, and the local C
already latched. EOF cannot create another occurrence or replace
the local terminal. Late demand uses the retained models and slots.

### Finite checks and limits

The TLA model imports `FlightRowReady`. It uses abstract frame offsets,
both positions of the first Blob input relative to the direct item and
C, explicit return dependencies, an effect prefix, and up to five calls.
Its stream actions enforce the source-derived effect order. It does
not simulate the listener list, reconstruct the byte grammar, or
prove React's writer allocation by model checking. Slot assignments
project receipt and readiness rather than concrete promise microtasks.
Weak fairness drains the bounded projection because input advancement,
commit, effect, call, settlement and end are finite and one-way.
Before any slice, all four combinations of handle kind and Blob
placement must be available. Each starts with an empty view and no
calls, effects or completed roles. Controls remove the late Blob
iterator plan and admit an extra start with a writer already installed.
The framing check computes each role’s boundary directly from the two
plan choices and the direct width. It checks every available slice,
preserves the plan and admits EOF only at the final boundary. A receipt
cannot also reserve a call, and each settlement changes one slot.
Controls reverse the Blob placement, lengthen the direct frame, omit
wide slices, end early and manufacture demand during receipt.

The explicit configuration main profile uses direct width 1 and slice cap 1. Alt uses
width 3 and cap 4. The standalone zero profile sets both to 0,
exercising empty completion and uncapped partitions. A slice can stop
at the empty header and a later slice dispatches the value. `Drains`
requires EOF and all five indexed observations, so a run that leaves
all slots pending cannot satisfy the configured service check. Sensitivity
checks break empty completion, producer placement, writer debt, stream
effect order and iterator ordinal mapping in the abstraction only.

Remaining obligations include multiple queued model successors that can
still owe work after clearing a tail, general producer role and placement
coverage (including final direct empty values), cyclic or lazy writer
debt, unsuccessful terminal and cancellation lifecycle interactions,
byte-stream/BYOB composition, module and bound-reference servicing, and
independent debug dependencies. This does not close the contract-wide
convergence or final-tree proof.

## Rulings

Earlier assumptions, including explicit configuration's model-bound distinction, and the standing rulings
are unchanged. Decoded convergence governs the separate final-tree implication.

## Verification and completion

Run the standalone checker and harness.

```sh
pnpm flight ordered-completion -- "$report_dir"
NODE_ENV=development pnpm exec node harness/flight/flight-ordered-completion.mjs pin
NODE_ENV=production pnpm exec node harness/flight/flight-ordered-completion.mjs pin
NODE_ENV=development pnpm exec node harness/flight/flight-ordered-completion.mjs release
NODE_ENV=production pnpm exec node harness/flight/flight-ordered-completion.mjs release
```

The model checker runs main and alt and the controls in
`tree/l4/flight-wire/ordered-completion.mutants.mjs`. One drops weak
fairness in alt and violates `Drains`. The standalone checker has no
fairness control. The writer check derives prerequisites independently
of the graph used for installation. It requires each eligible installation
to remain available, including the direct value while the first item is
blocked. Controls remove the item or return Blob dependency or impose a
spurious wait on the direct writer.

The publication and slot checks use the authored item, direct value,
terminal and extra ordinals separately from the implementation's result
table. Publication requires a ready writer. Calls and settlements must
remain available at their own cuts. Serializing iterator calls or blocking
an extra result on the return Blob can still drain eventually, so each
has a separate control. Replacing both extra results with the explicit
return previously preserved all 8,583 main states.

The harness captures complete native Writable output at two capacities,
including a drain at the low capacity. It compares the native item,
Blob and terminal values from original-write, byte and row-cut partitions
with live and retained demand. Live demand reserves iterator calls before
the item row, checks the unresolved dependencies at local terminal receipt,
and observes direct and extra-slot overtaking without confusing it with
ordinal order. The empty-item cut is placed at the comma without editing
any bytes. Evidence includes wire bytes, offsets, checkpoints, runtime and
bundle hashes. LLP 0100's earlier 48 replays and five mutants are separate
evidence, with SHA256SUMS digest
`5b77d6bc44904ccc878c07aecd9b2ad8757d151fadc2969be716bd5139246cbe`.

The sealed ordered-completion report is under
`.react/flight-ordered-completion-sealed.ybgnA8/` with SHA256SUMS digest
`cc000c4bd8b8dd724ac75dbe1bbd3007f32031029d11045e8cf65f6e45b80813`.
