# Producer certificate for finite single-shot Flight iterators

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

Discharge the producer eligibility, framing and installation premises of
[LLP 0110](0110-flight-iterator-service.explainer.md) for an independently
specified authored family. This is a source proof at
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Neither eligibility nor
the expected result is inferred from a received word.

## Behaviour

### B1: Choose the owner and its outcomes before scheduling

Prose-only. Render a fresh plain record with the single own field
`sequence` holding one fresh native async generator. Its ordinary
async-iterator method returns itself. Fix any finite list
`v[1], …, v[n]` of successful yields, including the empty list, and
one successful return `r` (including undefined). Take the list to fit
in an ordinary JS array, independently of whether the generator uses
an array to produce it. The generator may
wait for successful service between steps, but neither its next
outcome nor the set of transmitted values depends on flush, delivery
or client demand. Only the producer drives the generator, with no
arguments. No external generator operation or mutation of handle
properties or methods is admitted. Authored data and byte windows stay
stable through serialization and use. This does not freeze internal
generator, Promise, transport or client state.

Each outcome is an ordinary scalar or the root of an ordinary data
tree in the record, dense array, and native binary leaf domain of
[LLP 0107](0107-flight-ordinary-certificate.explainer.md). Require
its key, prototype, native-kind, stable storage and fixed endianness
restrictions. For simplicity all reference identities in these trees
are fresh and pairwise distinct across and within outcomes. No outcome
embeds the generator, a Promise or another handle. Require Unicode
scalar strings for raw text, which includes every top-level string
yield regardless of size. The ordinary inline string rule still
applies elsewhere. The observation uses R-087 for own undefined record
fields and LLP 0097's binary windows under R-082. Equal-content objects
and binary leaves are still distinct references. Synthetic storage
and iterator-result wrappers are not named allocations.

Use LLP 0107's main-only production profile, including disabled
profiling and Flight ledgers, without a debug destination, tee,
temporary references, registrations, taint entries or contextual work.
Exclude custom hooks, externally invoked hints, and other producers.
Use successful Node byte-mode transport with UTF-8 string decoding
and a retained ordinary main response, not the partial-stream option. The resource test in B3 is
additional to these authored and configuration conditions. This
admits arbitrary finite mixtures of model and direct items subject
to the test, not just a fixed item count or constructor list fixture.

### B2: Assign an occurrence to each item and one to the return

Prose-only. Root task 0 walks its single field in an unkeyed context.
The async-fragment branch calls the generator's method and passes both
objects into the serializer. It reserves one stream task ID `s` (here
1), with one pending unit for its eventual stop. Equality selects
`x`, whose append adds a start unit. The marker returned to the root
walk is the by-value ID of `s`, not a reference into an item. The root
appends its one model after start. Even a first next result that is
already available uses the native Promise reaction, not synchronous
reentry into the root walk. Thus the root append precedes the first
progress callback. The destructive field walk sets the current task model to the
generator before creating the stream task. The stream task can
register that generator at its own ID, but no later walk reaches
the generator or the authored root object again.

Induct on the successful next-result reactions. Start is already
queued before the first request. In a yield reaction the still-pending
task takes the item as its model, adds one pending unit and passes the
item **directly** to the row emitter. It requests the next entry only
after that emission. A top-level string or native binary value produces
one length row at `s`; there is no ordinary definition ID or reference
marker for it. Otherwise the synchronous ordinary walk emits its
fresh definitions, if any, then one newline model at `s`. Its scalar
leaves follow the ordinary inline/outline rules. Plain containers
are walked by own field or dense index as in LLP 0107. In particular
the item root need not have an ordinary address. An address derived
from a reused ID would not establish an address *of an ordinal*.
Fresh disjoint trees need no read from such an address: no visit
reuses a container or binary identity, and each outlined leaf gets
a fresh definition ID directly. This is why the ordinary DAG
addressability theorem is not silently applied to shared item roots.

On the first done reaction, status becomes completed. Undefined
appends empty-payload `C` at `s`. Otherwise a fresh ordinary outline
task at `u` retries synchronously. It uses the destructive task-root
pass, unlike the direct item route. A return container emits a model
after walking its children. A scalar emits an inline model, except
that long text first emits a definition and becomes a marker in the
model. A native binary return likewise emits a fresh definition and
then a marker model at `u`, **not** a direct length row at `u`.
There is no suspension or unrelated retry in these admitted walks.
After the outline completes, `C` carries the JSON string representing
the by-value reference to `u`. There is no next request from this
branch, and the task leaves the abortable set and removes its abort
listener. There is no subsequent item or terminal for `s`.

Consequently the regular FIFO word is start, root model, then one
block per yield, then the return block. A model-item block consists
of its definitions in traversal order followed by its model. A
direct-item block is just the direct frame. The return block is
either `C` alone or the return definitions, outline model and `C`.
Only the final frame of each item block has the item role. Start,
root and the definitions consume no item ordinal. After `i` yield
blocks there are exactly `i` same-ID item occurrences, in authored
order. The next same-ID occurrence is `C`, whose owner is `n+1`.
Its outline model is an input to that owner, not a second owner.
This includes zero yields, yield of undefined, and a non-undefined
return with the same contents as a yielded value. Read the owner
key as (handle, logical ordinal), not as a row ID or a position in
the global frame sequence.

### B3: Certify the whole word, not just its same-ID subsequence

Prose-only. Count before scheduling. Let `R` be 1 for a non-undefined
return and 0 otherwise. Let `D` count binary leaf occurrences and
strings of at least 1024 UTF-16 units in the **ordinary** walks of
model items and the non-undefined return (including its root).
Count separate authored slots separately, but omit direct items from
`D`. Let `J` count direct text or binary items. The root adds no such
leaves. By finite descent each named leaf is visited once in its
ordinary walk, consumes one previously unused definition reservation,
and is referenced by the model of that walk. By B2 all other fresh
reservations after root are the stream ID and optional return task:
the maximum allocated ID is `1 + R + D`. No extra reservation is
made by an item or an atomic-pair header. The stated configuration
and reachable paths exclude other output classes, including timing,
diagnostics, hints, imports, ledger data and unsuccessful outcomes.
The bound counts allocations, not just IDs that happen to arrive.

Each length frame has hex ID, colon, text or native-kind tag, hex
length, comma and the payload bytes. Each newline frame has hex ID,
colon, untagged JSON or the explicit `x`/`C` tag and payload, then LF.
JSON escaping excludes literal LF inside the model. The JSON initial
bytes in this family select the untagged model path.

Each length field is either the exact binary byte window or the
UTF-8 byte count of its string (sum scalar widths as in LLP 0107),
whether direct or outlined. Require the max of these field values
(or zero) and `1 + R + D` each to be at most `2^31 - 1`, using
mathematical counts. There is no length field for a newline model.
The equations bound fields, not the total byte word or the number
of transport slices. This is the existing LLP 0100 representability
test, not a new schedule restriction or resource policy.

Independently, units of pending output are root (one), stop (one),
start (one), one for each of the `n` items, one for each direct item's
header, one for the outline task if `R=1`, and two for every
definition. Lifetime charges and debits therefore both total
`3 + n + J + R + 2D`. These counts and their prefixes are exact
JS integers because `J <= n`, the authored list fits in an array
and the ID budget bounds `D`. B4 treats client slot representability
separately, and allocation must still succeed. During production, pending debt is
queued units plus reserved but not yet emitted units, including the
still-owed
stop while next results are pending. Regular FIFO flushing debits
one per newline row or two per length pair, not one for the sentinel.
It submits both pair parts in order before it can suspend for
capacity. Removing a submitted prefix and later draining the suffix
does not reorder the word. Node staging can combine writes and
holds a final staged suffix until completeWriting. A false sampled
write is accepted, not rolled back, and destination service must
resume if Flight detaches, including on the last submitted prefix.
With successful host allocation, writing, drain/resume and end
service, all finite debt debits and the active destination ends.
Zero debt is neither downstream delivery nor client readiness.

For each zero-length definition its referring newline model is later
in the FIFO, and for each zero-length direct item the successful
`C` is later. Thus even when a comma is the final byte of a slice,
there is a next nonempty byte slice before EOF. LLP 0100 dispatches
the empty payload there without consuming the successor's first
byte. Neither empty callbacks nor EOF complete an empty row. For
all other frames the byte-length window or JSON newline gives the
completion point. Under full, stable in-order byte delivery, LLP 0100
now gives exactly the occurrence sequence from B2 for **every**
partition. An atomic producer pair is not a restriction on reader
slicing. The Node client decoder preserves a leading BOM code point
(the response calls `createStringDecoder(true)`), including on direct
text. Lossless delivery and successful UTF-8/native allocation
remain premises, not consequences of FIFO producer placement.

### B4: Compose dispatch, readiness and demand

Prose-only. Start dispatch installs the single-shot handle and its
controller before the root's only lookup of `s` and before all
repeated-ID input. Root itself is an ordinary model. Root demand
before receipt can wait on its model chunk, which resolves in place
or is retained as a recipe. By contrast every fresh text/binary
definition has no earlier lookup at all. Its unique ID is distinct
from 0, `s` and the return task ID; the only reader is in its later
model. Therefore replacement-style direct definition installation
does not strand listeners. This argument is about first lookup,
not just effective use after a later repair.

Proof dependencies are fixed from the author: root reads the
installed handle; a model item reads just its own leaf definitions
and initializes its own tree; a direct item uses its completed native
value; `C` uses undefined or reads the ordinary return model, which
reads its own definitions. All inter-occurrence value prerequisites
decrease append rank, including the outline before `C`. No item
reads another result slot, and no wrapper or external callback
supplies a missing writer. When a model dispatches, its foreign
inputs are installed or are retained models that can initialize
recursively at decreasing rank. This proves readiness in the
LLP 0110 sense (a complete, successfully evaluable recipe), not
that all public wrappers or deliveries have already settled. In
particular this family does not exercise a writer delivered after
`C`; LLP 0110's treatment of that case still needs an independent
producer and installation proof for the chosen writer.

The installed ID routes repeated models to enqueueModel and direct
text or binary values to enqueueValue. Both use the ordinary array
buffer in LLP 0110's concrete slot proof. An item at ordinal `k`
uses zero-based index `k-1`, as does the terminal at `k = n+1`.
The designated prefix must fit as an array length: indices run
through `2^32-2`, so the last slot requires `n+1 <= 2^32-1`.
The authored list fitting in an array does not show that `n+1`
is representable. The condition follows from storing the designated
prefix, not from a wire ID or length field, output accounting, or
a count of calls.

Independently, require representable growth at every reservation
before local `C`. A valid call at the open boundary with read
index equal to buffer length `L` appends at index `L`, requiring
`L+1` as an array length even when the call is an extra. A call
selecting an existing slot needs no growth. Neither the producer
field budgets in B3 nor the designated-length condition bounds
how far early demand can reserve ahead.

Under both conditions, apply LLP 0110's in-range induction.
At step boundaries after `i` items and `d` calls before `C`,
length is `max(i,d)` with the first `i` slots assigned and any suffix
reserved. Each item fills the next reservation or appends within
the designated bound. Each call selects the next ordinal or grows
within the independent reservation bound. At `C` the controller
latches closed and assigns `n+1` by the same fill-or-append
argument. It assigns done/undefined only within the already
reserved suffix. A later call selects any still unread designated
slot first. Once the read index reaches the closed boundary, the
extra fast path creates an initialized result with no backing
slot and no index advance. Use invocation ordinals for those
extras. Demand and notification order do not reassign an item or
give the return value to an extra. Settlement of an extra or
higher ordinal does not demonstrate observation of the designated
prefix.

These are step-boundary equations, not invariants at every
instruction of a fill. Waking a listener may call it synchronously.
When an item or terminal fills an existing reservation, the call
that owns it already advanced the read index in
`return buffer[nextReadIndex++]`. A synchronous no-argument
`next()` from the listener therefore selects a later slot, even
if the outer fill has not yet advanced the write index. While
open, that call may grow the reservation suffix under the same
growth premise. Once latched, it may read a later existing slot,
including a still-pending extra, or take the no-growth fast path.
It cannot preempt the selected slot or prevent the close loop
from filling a reserved extra: it never changes the write index
or removes an entry. The loop even advances its write index
before resolving each extra. This covers synchronous demand from
returning listeners in successful service, not reentrant transport
dispatch, mutation or a listener throwing out of the fill.

Local `C` does not wait for EOF. Once the complete word is
delivered, no required ID is still missing. The normal EOF sweep
does not consume parser input, reject a retained ordinary model,
or create any new result occurrence. Per-call slots are not separate
wire IDs, and the installed controller ignores close-time error
routing after its local closed latch. Retained recipes and valid
late demand, including first root or iterator demand after EOF,
still use their installed dependencies. EOF cannot pay for an
unreceived `C` or substitute for its return.

Under successful service, finite descent through installed inputs
and local field/index revival produces the authored projection,
with one allocation per visible reference node. Each data slot
uses its ordinary inverse, and each direct leaf uses the window
or text inverse. There are no additional alias edges to justify.
For every admitted completing schedule, there is one fixed value
per demanded owner with the expected done flag. Before all demands
occur, the ready and observed logs are the two distinct LLP 0110
prefix projections. With demand through `n+1` and service of
initialization, settlement and observation, the observed prefix is
the full authored sequence including the return. Receipt and service
are not implied by producer order, and demand is not implied by
complete receipt or normal EOF.

[LLP 0128](0128-flight-iterator-blob-yields.explainer.md) extends this
certificate to fresh Blob leaves in yielded models without applying
the decreasing-append-rank argument to their late input writers.

## Sources

- Iterator task, ordinal emission and return outline:
  `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`.
  The unkeyed async-fragment route is at lines 2735–2779 and 5185–5190
  of that same source.
- Walk and output accounting:
  `Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3657@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`,
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`.
  LLPs 0100, 0106 and 0107 supply leaf framing and the ordinary
  model-root versus direct-value distinction.
- Installation, controller and EOF:
  `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`,
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`.

## Invariants

Exactly one start and one explicit terminal per handle, one item
occurrence per authored yield, and one model input for a non-undefined
return. All by-value definition reads follow installation. The terminal
ordinal belongs to the return even with zero items or concurrent extras.

## Model

Prose-only refinement to LLPs 0100 and 0110. No new finite model.
No producer proof here for sharing across items, late dependencies,
nested handles, custom serializers, development output, failure,
cancellation, release parity, or broader renderer observations.
Schedules not covered by the slot storage premises remain open Q62
coverage. The premises are not contract changes or a Q60 cutoff,
and neither proof makes a claim about out-of-range execution.
Resource bounds do not guarantee allocation success. The proof compares
successful completing executions under its stated host, demand and
service premises. It does not prove arbitrary schedules complete.

## Rulings

Q1–Q62 and R-088 are unchanged. Q62 has no qualified pass. The [decision index](../docs/decisions.md) names the next question
and the counted failures.

## Verification and completion

Run LLP reference and pairing checks on the exact committed archive.
Seal that archive, the scoped pinned React source, check logs and the
verified preceding LLP 0126 evidence manifest, whose SHA256SUMS digest is
`baea44f50c80668e04c981e343229ab3ac05f810b2a70b4bac77462b51924acd`.
No runtime or wire probes are part of this proof.
