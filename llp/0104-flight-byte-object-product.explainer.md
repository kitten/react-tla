# Flight byte and object stream product on one Node response

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node (Node webpack), ordered sequences and byte reads

## Intent and status

The **paired byte/object family** is a plain root record with two distinct
own fields. One holds an ordinary byte ReadableStream and the other the
successful two-item object ReadableStream of LLP 0101. Compare completed
observations for fixed authored values and successful producer outcomes,
even if relative publication changes the generated word. The observation
is the root and handle roles and identities, the byte word and successful
done, and the object values, their retained identities and successful
done. Byte read boundaries are projected out under R-089.

## Behaviour

### B1: Name occurrences and writers from the authored roles

This rule is prose-only. Fix a finite list of nonempty, independently
owned Uint8Array windows for the byte producer (the list may be empty).
Take the audited plain object first item with fresh Blob and nested
Uint8Array, the direct scalar Unicode string or fresh Uint8Array second
item (possibly empty), and successful object close. Blob type, parts and
their ordered byte windows are fixed. Retain the stable native inputs and
fresh, nonaliasing constructor placements of LLP 0101.

Use these names before any word is generated:

| Authored role | Occurrence key | Owner and expected contribution |
| --- | --- | --- |
| Root record | Root | Root allocation and the two references to the installed handles |
| Byte handle | Byte start | Fresh byte controller and its public handle |
| Each successful nonempty byte read | Byte payload j | Byte controller, j-th authored window in order |
| Byte close | Byte terminal | Byte controller's sole local C |
| Object handle | Object start | Distinct object controller and its public handle |
| First and second object items | Object 1 and Object 2 | Respectively the plain model and the direct value |
| Object close | Object 3 | Object controller's sole local C |
| Nested view, Blob part definitions and Blob input | First item and the corresponding definition or input role | Installed binary windows and the ordered inputs to the first item's writers |

The server assigns fresh wire IDs to the handles and definitions. Map each
ID back to its authored role, and for reused IDs distinguish start,
payload/item ordinal and terminal. Separate Blob input and part IDs are
named by their position in the fixed constructor closure, not by relative
arrival, equal bytes, or the encoded reference digits. Compare logical
payloads with references interpreted by that renaming. Do not equate raw
row order, payload spelling or numeric IDs between words.

The unique object owners and ranks come from LLP 0100 and LLP 0103.
The nested view reads the installed binary definition. The Blob input
reads the installed parts in order and the Blob destination constructs
from those parts and the specified type. The second item is a direct
leaf. Apply the finite rank recursion to these authored inputs to obtain
the object certificate, including the close entry. Name the root, the
two handles, the first plain item, its Blob and its retained view by their
allocation sites, and name the second item separately if it is a view.
Reference reads forward the same handle or installed value. Distinct
fresh sites do not merge even for equal bytes. There are no authored
cross-handle aliases and no retained read-buffer identities in the byte
projection. These names preserve and reflect the identity relation of
the designated sites without comparing addresses or backing storage.

Independently form B by concatenating the authored byte windows in read
order, taking only each view's specified offset and length. Neither this
certificate nor the object certificate is obtained from a sampled decode.

### B2: The producer permits overlap but preserves the role edges

This rule is prose-only. The ordinary public producer can serialize both
handles as fields of one plain root, with empty manifests and no external
or debug dependencies. Each handle serializer queues its start before
returning its root reference and starts its own reader. Each reader's
successful pump appends its own occurrences in order. Byte reads append
length-delimited b payloads, not ordinary binary definitions. The object
pump and the Blob task retain LLP 0101's edges, including definition
installation before use and the possible wait for the Blob input model.
Allocating the other handle or appending one of its rows does not change
these roles, ordering edges or writer slots. The regular queue preserves
append order through buffering and Writable backpressure. A header and
its payload are not independently reorderable.

For reachability, the audited public captures show the leaf producer
paths separately. The source argument gives a joint construction without
row replay. After both starts, authored pulls can hold the first byte
read pending while the first object item is serviced, or hold the first
object read pending while the first nonempty byte read is serviced.
Service the admitted output, then release the other pull and drain both.
For a nonempty byte list this changes the relative order of those payload
occurrences without changing their values or splitting either row pair.
This does not claim a joint runtime capture, or that every linear extension
of the role edges is a word the producer can emit. The decoder argument
only needs the preserved edges, for output of this construction or other
output of the family with those edges.

### B3: Each callback projects to certified local steps

This rule is prose-only. Deliver the complete main response in order,
using admissible owned input buffers and successful allocations. No
competing readers, cancellation, errors, input mutation, active partial
response, external arguments, imports or application debug dependency are
in scope. There is no second transport channel. Disjoint handle IDs,
writer closures and controller storage are necessary here. Sharing a
transport, a flush queue and response end does not require independent
scheduling.

For ordinary rows, LLP 0100 gives one complete occurrence at actual
dispatch. An empty direct item ending at a comma needs the next nonempty
input to dispatch without consuming its first byte. The object's C
ensures later nonempty input, even when intervening bytes belong to the
other handle. For b, if j bytes of a row have been published, the next
nonempty fragment contributes exactly the next bytes up to the input
boundary or row end, whichever comes first. It cannot use a following
row's bytes. Length is reduced before the buffer can be taken and the
decoder copies when it must still parse a suffix of the same input.
Thus projection onto ordinary rows is not invalidated by byte-buffer
transfer. A header or an unrelated dispatch does not advance the byte
offset. A callback handling both kinds can be decomposed in parser order.

For the byte reader, every fulfilled positive read returns the next
unconsumed slice of B and advances the consumed offset by exactly its
length. A valid default read takes the oldest available bytes. The
BYOB case uses one pending read at most, fresh byte-sized Uint8Array
views and valid minimums that can be met. Pending descriptor bytes are
still unconsumed and precede later queued bytes. Require no pending BYOB
read at local close, and perform the terminal BYOB read after close.
These are LLP 0094's conditions for the successful comparison, not a
guarantee for every minimum or demand schedule. Byte C can take effect
only after the byte payloads, directly because the handle has no blocked
model tail. Done after drain certifies the entire B, including empty B.

The object handle grants readiness only from the actual complete
occurrence and its required writers, or from acceptance of its C for the
terminal. Enqueue and close effects append exactly the next ordinal.
If the first item blocks, the direct enqueue and the eventual close wait
behind its enqueue on the same blocked chunk. The direct item cannot
replace that tail, and no same-handle dispatch follows C. If the first
item is already enqueued, the remaining effects have no earlier debt
to bypass. This is LLP 0103's actual-effect projection, not an inference
from reader timing. Native drain yields both items before done.

### B4: Response end does not complete either component

This rule is prose-only. Successful normal Writable end follows the
final flush of both tasks and the Blob's accounted output. Full in-order
delivery and framing service mean both local C rows are already dispatched
when Node response close runs. The byte controller has taken its close
effect, whether or not its bytes have been consumed. The object controller
has set its closed latch, even if its close effect is attached to the
first item's tail. Response close cannot install another terminal on
either controller or bypass that tail. The object model's required wire
inputs are all installed or available for ordinary initialization, with
no unresolved external prerequisite for the close sweep to fail. Its
synthetic item work is not a separate pending wire ID. EOF does not
make an unready writer ready, publish a byte, or consume a queued value.
If C or a required wire input is missing, this argument does not apply.

Joint completion requires both actual local drains through successful
done, and observation of the root and designated handles. Under full
delivery and successful producer, Blob, Writable, writer, controller
and demand service, the finite writer closure drains by rank, the
two object enqueues and close execute in order, and the byte word drains
with the specified read conditions. A full response alone is not a
demand or service guarantee.

## Boundary contract

Fix the Node webpack pin and binding/mode, a successful family input as in B1,
and the transport, task and consumer premises in B2–B4. The proposed product projects each delivery, effect or read to a
local step or stutter. Its open correspondence requires the completed
projection to agree across admitted schedules, including differing
producer words. This is
not an interchangeability claim between default and BYOB read results
as individual records, or between this object stream and an iterator.

## Sources

- [LLP 0094](0094-flight-ordered-terminal.explainer.md) supplies the native
  byte slice, controller, successful BYOB and response-end arguments.
- [LLP 0099](0099-flight-wire-value-eof.explainer.md) and
  [LLP 0101](0101-flight-ordered-completion.explainer.md) supply normal
  Writable end, role placement and independent Blob task accounting.
- [LLP 0100](0100-flight-row-completion.explainer.md),
  [LLP 0102](0102-ordered-sequence-composition.explainer.md) and
  [LLP 0103](0103-flight-sequence-bridge.explainer.md) supply the ordinary
  framing, writer and ordered-effect certificates.
- [all-order coverage coverage](0090-flight.explainer.md#wire-schedule-obligations) supplies the
  abstract product and reduction criteria.

## Invariants

No new checked invariants. The prose explains the proposed joint refinement. The existing
paired byte, framing, writer and sequence models check their own profiles.

## Model

For byte safety the offset and queue invariant summarize any finite word.
For object safety the next-ready owner rule summarizes the published
prefix. Projecting onto each rule and interleaving local steps is a candidate
reduction of product prefix safety. General producer words and concrete
service remain open. The checks use the explicit configuration fixture constants. An adjacent-swap reduction
of general publication orders would still need proved connectivity of
reachable orders and observation-preserving swaps that respect ownership,
installation and service.

## Rulings

A bounded pass does not establish all arrival orders. The
[failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the counted failures.

## Verification and completion

Reuse the committed public captures and source arguments, not a new
joint harness. Existing bounded byte, framing and ordered models check
their own abstraction and fault controls, not the joint native producer.

Open beyond this family are the general producer-to-certificate lifting
and the full authored round trip, broader direct/final-empty roles,
multiple blocked model successors, cyclic/lazy debt, failures and
cancellation, BYOB with a pending read at close, and separate module,
argument, ledger and debug-channel service and identity. An independently
served endpoint needs its own close and dependency argument. A
protocol-wide result is outside this family unless it covers every allowed
completed pair or a violation-preserving bound is justified. A rendered
result likewise requires the separate decoded convergence boundary and renderer
correspondence.
