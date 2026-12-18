# Buffer isolation for successful paired Flight streams

**Type:** Explainer
**Status:** Draft
**Systems:** Experimental webpack Node Flight, production, one main FIFO

## Intent and status

Assess the successful paired byte and two-item object stream
[matrix row](0093-flight-wire.explainer.md#coverage-by-producer-and-observed-role)
at repository snapshot `cda79ba`, using the audit recorded by `7ad0398`
and the unintegrated candidate `fa03a8e2`. The projection below is
conditional on isolation at decoder delivery.

## Behaviour

### B1: Each byte handoff has exclusive backing storage

This rule is prose-only. At each handoff to the native byte controller,
let A be the backing allocation of the offered view. The host transfers
A. At that point no parser suffix, buffered fragment, installed
definition, delayed writer input, queued object item or designated
retained object observation may still depend on A. The transport and
producer must also have relinquished any later use of A. Test
disjointness by backing allocation, including views of disjoint ranges
and values whose readers have already completed. Retain the separate
premises for stable source windows, successful allocations and no
external mutation.

A sufficient decoder-input contract for the fixed family uses fresh
backing storage for each delivered slice and requires a slice boundary
at the start of every byte payload frame, including its header. Within
such a slice the scanner can transfer the input allocation at a partial
byte payload or a byte payload ending at the slice end. No preceding
ordinary row or fragment in that slice can have kept a view of the
allocation. This argument uses the fixed family's positive payload
lengths and full in-order delivery. If a byte payload ends with input still to parse, the
scanner passes a fresh copy to the controller. In either case previously
delivered allocations are disjoint from the current one. The contract
applies at the actual parser callback boundary, so an upstream grouping
guarantee needs a proof that the intervening delivery path preserves it.

Alternatively, a receiver contract could require isolated storage for
every offered byte fragment before enqueue, preserving the exact view
window, FIFO order and parser state. To apply either contract to the
actual row, identify the public API or admitted adapter that enforces
it, or prove the backing allocation condition for every admitted word
and delivery cut on the pinned path. LLP 0104's disjoint controller and
writer roles and ownership of a whole callback buffer do not establish
this condition. In the candidate's historical object-first word, the first
145 bytes include an ordinary Uint8Array definition and end with the
first byte payload. A replay delivered that prefix in a fresh buffer.
Enqueue transferred the buffer, detaching the retained ordinary view.
This is the concrete reason to check the backing allocation at the
parser boundary even for distinct handle IDs.

### B2: Isolated delivery preserves both local prefixes

This rule is prose-only. Project delivery onto the published FIFO and
consumed wire offset. Keep the root and installed handle roles, the byte
read prefix and unread queue, and the object definition, writer and
ordered-effect state. Object observations retain the allocation-site
identity relation and stable values specified by LLP 0104 B1.

Initially both prefixes are empty. In parser order, each byte fragment
extends the received byte prefix by the next payload bytes only. B1
preserves every live ordinary input and retained value at each handoff.
Ordinary dispatch installs a named input, adds the next object
obligation, or releases the obligations in order when the head's writer
is ready. A contiguous callback projects to these ordered receipt
steps without inserting any public read steps inside the callback.
Normalize a default byte read to a positive prefix removed from the
queue. The concatenation of bytes read and queued is always the payload
prefix received. An object read advances the observed prefix of the
ordered effects. The direct item and close stay behind the head even
when their rows arrive before the Blob input.

Local byte C permits done after the byte queue empties. Object C adds
the ordered terminal obligation after the two values. Normal EOF
follows delivery of the complete sealed FIFO and supplies neither a
writer input nor a terminal effect. With accepting producer, delivery,
writer and reader service, the finite obligations discharge and the two
default drains reach actual done. The completed observation consists of
the role-named root and distinct handles, concatenated byte word, ordered
object values and their retained identities, and both done results.

## Sources

- [LLP 0104](0104-flight-byte-object-product.explainer.md) gives the
  authored roles, local projection and service premises. [LLP 0163 B8](0163-flight-stream-ready-successors.explainer.md#b8-a-bounded-production-reader-preserves-the-delivery-readiness-and-completion-roles)
  gives the blocked-head and ready-successor case.
- `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6285@f732f2ad70f3`
  distinguish the copied and transferable byte fragments.
  `Source packages/react-client/src/ReactFlightClient.js:5880@f732f2ad70f3`
  supplies the retained definition case.
- The [paired audit entry](0093-flight-wire.explainer.md#paired-stream-audit)
  records independent model verification. The explainer at `fa03a8e`
  records the candidate's existing positive source evidence.

## Invariants

B2 gives the abstract prefix argument under B1. The prior audited model
checks FIFO and handle roles, both prefixes, local service and
completion. Buffer allocations are a premise of that model.

## Model

The historical finite product at `fa03a8e2` fixes one root with `byte`
and `object` fields in that order, stream handles 1 and 2, and byte
windows `[58,10]` and `[0,255]`. The object head has a Blob of type
`text/x-object-stream` with bytes `[255,0,10,58]` and a retained view
`[58,10,0,128,255]`. Its successor is `ready:🍐` with a final LF.
The model uses three ordered byte groups, three ordered object groups
and one writer group after the head. There are three positions for that
writer among the object groups and 35 interleavings with the byte chain,
giving 105 abstract orders. Among them are the two captured 156-byte
words. Both start with byte start, object start and root. The suffixes
are ordered by the producer held until the other drain reaches done.

| Held producer | Captured suffix in wire order |
| --- | --- |
| Object | byte 1, byte 2, byte C, view, head, text, object C, Blob part, Blob model |
| Byte | view, head, Blob part, Blob model, text, object C, byte 1, byte 2, byte C |

Other orders and intermediate per-byte steps overapproximate publication
and receipt.

A native isolated delivery maps to successive modeled byte receipts,
with original public read effects only where native service occurs. The
historical model projects a default read to the resulting prefix removal
or done effect. `ReadByte` requires root exposure and either queued
bytes or local close. `ReadObject` requires root exposure and an unread
ordered effect. EOF requires a sealed word and full receipt. The model
uses `WF_vars(Next)` over actions that advance bounded publication,
receipt, exposure or drain state. The model erases outstanding call
state and native default-read segmentation. Backing allocations,
Blob contents and JavaScript identities rely on the source projection
and B1.

## Rulings

Historical finite verification evidence is conditional on this one fixed author,
its two witnessed successful producer schedules, and the finite
105-order default-reader abstraction under B1 and accepting service.
The original report records 628 isolated positive replays across the
two words and 314 additional positive byte-first replays. These
representative executions support the source bridge for the captured
words. They do not certify other producer orders as reachable or
supply an isolation contract for arbitrary raw Node delivery.

The matrix row stays open for unrestricted Node delivery.
Wider authors and deliveries need corresponding writer, observation and
service coverage. This bound does not extend to BYOB, shared writers
or identities, additional endpoints, active metadata, pressure, errors,
or cancellation. LLP 0257 supplies separate native byte-stream
evidence.

## Verification and completion

The audit recorded 243,750 distinct states, ten fault controls and six
witnesses with Everystate 0.4.7 under its isolation premise. A model-only
recheck of the archived configuration reproduced that count and all 16
targeted violations. This proposal gives a prose projection. The model
and configuration remain in the archive.
B1 remains an isolation assumption, and B2 remains an unchecked
projection. The positive runtime evidence used React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Its native harness combines
the positive runs and the detachment control. [R-100](0259-flight-paired-stream-isolation.explainer.md#r-100)
and [R-153](0090-flight.explainer.md#r-153) retain the runtime
obstruction. No positive replay was rerun in the audit or in the
refreshed-pin recheck of the other LLPs. The archive is inspectable
locally with `git show fa03a8e2:llp/0238-flight-paired-stream-bound.explainer.md`,
which records the original fixture, commands and bundle digests.

<!-- Ruling records -->

## R-100

ROW 70. The production pin reproduces the two exact 156-byte words
above. Run `NODE_ENV=production pnpm exec node scripts/flight/object-streams/paired-isolation.mjs`
in a checkout with the pinned Flight build. The fixed adapter cuts at each
byte-frame header and copies every delivered slice into fresh storage.
A probe verifies backing identity and the complete allocation window at
each actual parser callback. A partial byte payload consumes only its
exclusive allocation. A payload followed by a suffix uses the parser's
copy path. No ordinary definition precedes a byte frame in that allocation.

Both words × 157 possible extra cut positions (including endpoints) ×
early or post-EOF demand gave 628 successful paired default drains.
The same program checks distinct handles, concatenated bytes, both object
items in order, the retained view and Blob contents after drain, and both
done results. The fresh-buffer control without frame isolation delivers
the first 145 bytes of the object-first word together. It detaches the
retained object view on the pin.

R-104 Row 70 gets **zero public correspondence or model credit**. The
adapter knows these two words. General Node delivery does not enforce
its storage boundary. Exclude arbitrary shared backing, unrestricted
delivery cuts and the archived abstract product from the Flight claim.
See [R-153](0090-flight.explainer.md#r-153).
