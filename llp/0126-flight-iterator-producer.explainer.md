# Producer certificate for finite single-shot Flight iterators

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

Discharge the producer eligibility, framing and installation premises of
[LLP 0110](0110-flight-iterator-service.explainer.md) for an independently
specified authored family. This is a source explanation at
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Neither eligibility nor
the expected result is inferred from a received word. B10 adds valid,
singly held Dates inside item trees and record returns in production,
and B11 transfers that to the development profiles of B5 and B9.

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
recursively at decreasing rank. This explains readiness in the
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

The source argument uses finite descent through installed inputs and local field/index revival to explain the proposed authored projection, with one allocation per visible reference node. Each data slot
uses its ordinary inverse, and each direct leaf uses the window
or text inverse. There are no additional alias edges to justify.
The proposed observation assigns a fixed value and done flag to each demanded owner in completing schedules. Its ready and observed logs before full demand use the distinct LLP 0110 prefix projections. With demand through `n+1` and service of initialization, settlement and observation, the full observation target includes the authored items and the return. Receipt and service
are not implied by producer order, and demand is not implied by
complete receipt or normal EOF.

[LLP 0128](0128-flight-iterator-blob-yields.explainer.md) extends this
certificate to fresh Blob leaves in yielded models without applying
the decreasing-append-rank argument to their late input writers.

### B5: Admit the development inputs `SUD`

Prose-only. B5–B8 are a conditional development source certificate.
They are not a proof for the default Rollup `NODE_DEV` bundle of the
pin, which turns on the profiler timer and the experimental Flight
flags ([LLP 0114](0114-flight-ordinary-profiling.explainer.md)).
B9 gives a separate source explanation for that bundle with narrower premises.

An input of `SUD` is a root `U = {sequence: g}` of B1, read with
these changes and additions:

1. **Profile.** Use the matching development builds of the Node
   server and client with the conditional profile of
   [LLP 0113](0113-flight-ordinary-development.explainer.md) B1:
   profiling off, Flight ledgers off, no debug channel, no tee, no
   temporary references, the default constant environment name, the
   default stack filter and no external request-context work. The
   server keeps no deferred debug store. The client gets no
   `debugChannel`, no `replayConsoleLogs: true`, no end time and no
   partial-stream option. The host premises of LLP 0113 B1 also hold,
   with a finite upper bound `S` on the captured frames per warning.
2. **DN: no console call by authored code.** No code that runs under
   the request calls a console method. This includes the body of `g`
   and code that makes its outcomes. In development the server wraps
   the console methods. The wrapper records a W entry for any call
   while a request resolves and has a pending task (lines 441–480 of
   `Source packages/react-server/src/ReactFlightServer.js:441@f732f2ad70f3`).
   The first `next()` call runs inside the root walk, where the
   current request is set (line 1146 of the same source). The root
   task runs in the request context that `startWork` captures
   (lines 8276–8286). So each later step runs in a reaction job that
   carries the request store, and with ledgers off `resolveRequest`
   reads the request from `requestStorage` (line 1139). So DN
   applies to every step, not only to the first. An authored console
   call can add diagnostic work with authored arguments. LLP 0113 B2
   does not bound that work, so DN excludes it.
3. **AH: the async hook returns.** The development server module
   installs an `async_hooks` hook at load (line 432 of the same
   source,
   `Source packages/react-server/src/ReactFlightServerConfigDebugNode.js:62@f732f2ad70f3`).
   Its callbacks run for each async resource of the process. AH is
   the host premise that each callback returns normally. The source explanation
   does not use the state of the hook: see B6 item 3.
4. **MS: microtask service.** The host runs each queued native
   Promise reaction job. B8 needs this for the development `then`.

B1's freshness, outcome domain, LLP 0107 leaf restrictions and
default intrinsics stay. With default intrinsics a native async
generator, a decoded plain record and a client result object
`{done, value}` inherit no `_debugInfo` and no `then`.

### B6: The development producer adds only LLP 0113 diagnostics

Prose-only. Compare the development server path with the B2 path:

1. **Tasks.** The development part of task creation copies the null
   owner, stack and console task of the root task and calls the
   constant environment name (line 3549 of
   `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`).
   The return outline passes null debug fields (lines 4241–4243 of
   `Source packages/react-server/src/ReactFlightServer.js:4231@f732f2ad70f3`).
   A retry emits an environment entry only when the name changes
   (line 7785). The name is constant, so there is no such entry.
2. **Root and handle.** The walk of `sequence` makes only the
   `__proto__` key check (line 4744) and the `$$typeof` switch before
   the async-fragment branch. Neither applies to `g`.
   `serializeAsyncIterable` forwards `iterable._debugInfo` only when
   it is present (lines 2019–2024). With default intrinsics it is
   `undefined`. Development calls `next()` through
   `Source packages/react-server/src/ReactFlightCallUserSpace.js:60@f732f2ad70f3`,
   which runs `iterator.next().then(progress, error)` as production
   does. The bound helper changes only a stack frame name.
3. **No Promise forwarding.** The `next()` results go straight to
   `then(progress, error)`. No admitted path reaches the thenable
   forwarders. In those forwarders and in the abort path, each
   async-sequence lookup is under `enableProfilerTimer`
   (`Source packages/react-server/src/ReactFlightServer.js:7394@f732f2ad70f3`,
   lines 7409–7410 and 7430–7431, and in the abort path the gate at
   line 7453 with the lookup at line 7464). Among the callers of the
   forwarders, the Promise path calls one at line 1707 and, in its
   fulfilment callback, one at line 1848. Line 1849 only stores the
   value. The root task marker only deletes
   an entry of the hook
   (`Source packages/react-server/src/ReactFlightServerConfigDebugNode.js:343@f732f2ad70f3`).
   So with profiling off Flight reads no state of the hook. There is
   no timing row, no J row, no D row and no readiness debt from
   forwarding. This is the case that LLP 0114 B4 leaves open only
   when profiling is on.
4. **Item and return walks.** A stream step sets `canEmitDebugInfo`
   to false (line 7883). There is no debug information to emit. A
   model item walks through `resolveModel`. Its development conversion
   warning needs a `toJSON` method, which B1 excludes. The record
   checks of lines 5213–5240 are the LLP 0113 B1 seeds. They pass for
   admitted records, and the count keeps them anyway. The array scan
   of LLP 0113 B1 does nothing for dense plain arrays. Direct items
   have no development check.

Let `P` count the authored record identities in the root, in the
model items and in a non-undefined return. The root and the return
can reach the checks twice: in the task-root pass and in the row walk.
A record in a model item reaches them once, in the row walk. Thus
there are at most `2P` captures, and LLP 0113 B2 bounds the closure
of each. The capture, the owner outline and the W row are synchronous
(`Source packages/react-server/src/ReactFlightServer.js:7246@f732f2ad70f3`).

Each capture happens while a task is pending, and its rows are
queued before C is queued. The return outline completes before
`queueRegularRow` of C. The stream task leaves the abortable set
after it. No authored code runs between these steps. This is queue
order, not wire order. A flush runs the debug loop before the regular
loop
(`Source packages/react-server/src/ReactFlightServer.js:8107@f732f2ad70f3`),
but [LLP 0135](0135-flight-flush-cut.explainer.md) B5 makes the debug
to regular edge invariant only with an accepting writable. Use its
positive invariant instead. Each queue reaches main in its own push
order, each row once. The parts of a pair stay adjacent. Rows of an
earlier flush precede rows of a later flush (LLP 0135 B2–B4). The
import, hint, ledger and error queues stay empty for `SUD`. So the
main word is a merge of the regular word of B2 and the diagnostic
rows in debug-queue order, cut only between rows. The relative order
of the regular rows does not change. If no in-loop write returns
`false`, every diagnostic row precedes C, because each one is queued
before the flush that submits C. If a write returns `false`, the debug
loop can stop with a residue, and the regular loop still submits its
first entry, which can be C (LLP 0135 B2 item 2). Then diagnostic rows
follow C on main. B7 shows that close waits for them. A diagnostic row is a W row with the
implicit zero header, or a row at a fresh diagnostic ID. No diagnostic
row names 0 in a model, `s`, `u` or an ordinary definition ID.

### B7: Resources through LLP 0109

Prose-only. Apply [LLP 0109](0109-flight-development-resources.explainer.md)
to `SUD`:

- **IDs.** The ordinary charge is `A = 1 + R + D` of B3. The
  diagnostic charge is `Δ = 2P × (4S + 7)`, which is LLP 0113 B2 with
  `P` for its R. Profiling and ledgers are off, so T = G = 0. The
  largest reserved ID is at most `A + Δ`. The count is at allocation,
  also for a capture whose payload uses the fallback.
- **Lengths.** All rows go to main. The main bound is
  `max(H, 3,000,000)` when `P > 0` and `H` otherwise. `H` is the
  largest field value of B3. If `A + Δ` and this bound are at most
  `2^31 - 1`, the range lemma of LLP 0100 applies.
- **Successors.** The ordinary empty frames keep their later
  successors on main (B3). Diagnostic rows add no empty length frame,
  because a debug text outline has at least 1024 UTF-16 units.
- **Debt.** The regular units are those of B3. The diagnostic units
  use the separate debug counter, and each capture adds a finite
  number. Each debug unit is queued in the synchronous step that
  counts it, and there is no deferred store. So at a flush no debug
  unit is owed but not queued. No capture is queued after C (B6). The
  block for zero pending regular chunks starts at line 8211
  (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
  Inside it, the development branch at lines 8239–8245 keeps main
  open while debug units are pending and there is no debug
  destination (lines 8241–8243). This branch is taken when the flush
  that submits the last regular row stops in its debug loop (B6).
  Main then stays open. The drain service of LLP 0135 B6 resumes the
  flush, and a later flush writes the rest of the debug queue. Close
  needs zero regular and debug debt and a destination that is still
  set, so EOF follows every diagnostic row.

### B8: The development client, `then` and debug information

Prose-only. The client takes the B5 options
(`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:94@f732f2ad70f3`).
A W row returns before it parses its payload, because replay is off
(`Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3`).
Diagnostic models and texts stay at fresh IDs with no reader. No D row
arrives, so `_debugChunk` stays null on each chunk.

**Development writes on the ordinary path.** Each chunk gets
`_debugChunk`, `_debugInfo = []` and `_receivedDebugInfo`
(`Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`).
A counter of pending chunks controls a strong reference to the
response (`Source packages/react-client/src/ReactFlightClient.js:578@f732f2ad70f3`).
The response starts a zero-delay timer that sets `_debugIOStarted`
(`Source packages/react-client/src/ReactFlightClient.js:3502@f732f2ad70f3`).
After that timer, `resolveModel`, `resolveText`, `resolveBuffer` and
`resolveStream` call
`Source packages/react-client/src/ReactFlightClient.js:3699@f732f2ad70f3`
for their chunk. This adds one async-information entry. On a pending
or blocked chunk it registers `then`. Otherwise
`Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3`
adds the entry to `_debugInfo` of the value when the value is an array
or has an async-iterator method, and to the chunk otherwise. When a
chunk initializes, and in `resolveStream` only for a pending chunk,
`processChunkDebugInfo` (line 714) runs. With no end time its filter
does nothing.
`Source packages/react-client/src/ReactFlightClient.js:675@f732f2ad70f3`
then moves the entries of the chunk to an array or async-iterable
value. If the value has no `_debugInfo` array, it defines one as a
non-enumerable, non-configurable, writable own property.

**Effect on each chunk of `SUD`:**

- **Chunk 0.** If the root row arrives after the timer, the debug
  registration precedes `resolveModelChunk`, so the root initializes
  eagerly at its row. Claim A of LLP 0162 B12 gives the same value,
  because the root parse reads only the installed handle. The entry
  stays on the chunk, because the value is a record.
- **Chunk `s`.** The start row makes a new initialized stream chunk
  (B4), so the move does not run. After the timer, the start row and
  each later model item row at `s` add one entry to `_debugInfo` of
  the handle. The number of entries depends on the schedule. A direct
  item row reaches `enqueueValue` before the debug call
  (lines 3771–3777 and 3797–3803), and `stopStream` makes no debug
  call.
- **Cells.** The value of a cell is a result object `{done, value}`.
  It is not an array and has no async-iterator method, so nothing
  moves to it. No decoded item gets a `_debugInfo` property.
- **Definitions.** The value is a string or a binary view. Entries
  stay on the chunk.
- **Outline `u`.** An entry from its row, if any, stays on the chunk
  until the terminal parse initializes `u` with no listeners. If the
  decoded `r` is a dense array, the move defines `_debugInfo` on `r`
  with zero or one entries. The number depends on the schedule. For
  every other admitted `r`, nothing is written to `r`.

**Development `then`.**
`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`
first initializes as production does. In development it then replaces
the callbacks with the functions of a fresh native wrapper Promise,
and registers the original callbacks on that wrapper. The chunk logic
is the same as in production, apart from the writes above. Thus a
replaced function gets the calls that production gives the original
function. The wrapper settles once. Its value is a result object or
the root record, which have no `then` (B5). So under MS each
registered resolve function gets exactly one call, with that value,
in a later job. It is not a synchronous call inside the row step or
the fill. The debug registration on chunk 0 writes only `_debugInfo`
of chunk 0.

`trackUsedThenable` writes `_debugInfo` and registers `then` only
when `thenable._debugInfo` is `undefined` (lines 176–199 of
`Source packages/react-reconciler/src/ReactFiberThenable.js:122@f732f2ad70f3`).
Every chunk of `SUD`, including a fast-path extra (line 4210 of the
client), is a ReactPromise whose `_debugInfo` is an array. So that
write does not occur for these chunks.

**Reachability, observation and liveness.** In development the data,
end and close entries return early when the response was collected
(`Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`,
lines 6193, 6358 and 6575). For `SUD` the count of pending chunks is
at least one from `getRoot` to C. Chunk 0 counts until the root row,
and the stream counts from the start row, which comes first, until
`stopStream`. So the client processes each regular row through C with
a strong reference, whatever the GC does and whatever the program
holds. A direct fill of a reserved cell does not decrease the count,
so the reference can last longer. After C, main can carry diagnostic
rows and then EOF (B6, B7). If the response is collected after the
slice that ends C, the data entry drops each later slice, which holds
only diagnostic bytes, and `close` returns early. A diagnostic row has
no reader, so dropping it changes no authored value. If the
response is not collected, the row is processed as above. The B4
EOF sweep changes no entry for this family, so the outcome is the
same. The initial-render timer calls a function that does nothing
with profiling off (line 5845). The IO-start timer changes only
debug entries.

**Result.** Under the premises of B1–B5, B2–B4 hold for `SUD`:
the merged word of B6, every byte
partition, installation, readiness, one fixed value per owner and the
observed prefix. The resource bounds are those of B7. The decoded
values are those of production, with these differences: debug fields
on chunks, wrappers and the handle, and the `_debugInfo` property of
a dense-array return. When `r` is not a dense array, no decoded
authored value differs, and the authored projection of B4 holds.
When `r` is a dense array, the property is the first missing fact.
This LLP does not decide whether the comparison includes the property
or ignores it.

Not covered: the default `NODE_DEV` bundle (see B9), profiling or
ledgers on, a debug channel, replay on, authored console calls,
failure, abort and release builds. B5–B8 do not lift LLP 0162 B12 to development.
They give the Flight facts above. For that lift with `r` not a dense
array, the first missing fact is `RJ` of LLP 0162 B3 for the
development reconciler and React DOM. Its source explanation, and the `RW` and
`WS` searches, read production source only.

### B9: `SUD-P`, the default development bundle with profiling on

Prose-only. B9 is a positive source explanation at the pin for the
successful inputs `SUD-P` below. It reads the unpatched source with
`git show`. It does not use a build, a probe, a model or a gate.

**Inputs.** An input of `SUD-P` is an input of `SUD` (B5) whose
return `r` is not an array, read with these changes:

1. **Bundle.** Use the unpatched Rollup `NODE_DEV` bundles of the
   webpack Node server and client. `__PROFILE__` is true for every
   development bundle
   (`Source scripts/rollup/build.js:439@f732f2ad70f3`), so the
   profiler timer is on
   (`Source packages/shared/ReactFeatureFlags.js:236@f732f2ad70f3`).
   The performance track is on
   (`Source packages/shared/ReactFeatureFlags.js:242@f732f2ad70f3`),
   and the Flight ledger flag follows `__EXPERIMENTAL__`
   (`Source packages/shared/ReactFeatureFlags.js:99@f732f2ad70f3`),
   which is true with no release-channel selection (LLP 0114,
   Boundary contract). The
   [repository patch](../patches/0001-enable-scheduling-profiler.patch)
   turns the track off. A build with that patch is not this profile.
2. **Options.** The options of B5 item 1 stay, apart from profiling
   and ledgers: main only with no debug channel, replay off, no tee,
   no temporary references, the default constant environment name,
   the default stack filter, no deferred debug store, no end time and
   no partial-stream option. Also, the server gets no `startTime`
   option.
3. **Ledgers.** No authored ledger use, with the execution premise of
   [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B12
   for `k = 1`, as in the `SU` row of the coverage matrix.
4. **DN for every job.** No authored code calls a console method in
   any job from the creation of the request to the client close. B5
   item 2 derives the scope of DN from request storage with ledgers
   off. With ledgers on, the store that a later Promise job sees is
   not fixed by the source
   ([LLP 0148](0148-flight-iterator-long-text-return.explainer.md) B2
   item 8). B9 does not derive it, so it takes this stronger premise.
5. **AH, MS and S** of B5.
6. **Finite clocks.** Each read of `performance.now()` and
   `performance.timeOrigin` gives a finite number.

**Time origin `N`.** With no `startTime` option, the request
constructor reads the clock and calls `emitTimeOriginChunk` before it
makes the root task
(`Source packages/react-server/src/ReactFlightServer.js:924@f732f2ad70f3`,
lines 931–946 and 951–963). That function adds one debug unit and
queues `:N` with the time and LF on the debug queue
(`Source packages/react-server/src/ReactFlightServer.js:7300@f732f2ad70f3`).
It does not change `nextChunkId`, so the root keeps ID 0 and the ID
count of B3 does not change. The row has the implicit zero header and
no length field, and its payload is ASCII with no LF. It is the first
entry of the debug queue, because the constructor queues it before
any walk. In the first flush with a destination, the import, hint and
ledger queues are empty: `SUD-P` has no client reference and no hint,
and the ledger queue stays empty (item 7 of LLP 0148 B2). So the debug
loop is the first loop with an entry, and `N` is its first entry. Each
loop submits at least its first entry (LLP 0135 B2). Thus `N` is the
first row on main for every sequence of write results. A flush with
no destination writes nothing (LLP 0135 B1).

**No timing `D` row.** `emitTimingChunk` is the only writer of a timing
row. It adds a regular unit and queues on the regular queue
(`Source packages/react-server/src/ReactFlightServer.js:7498@f732f2ad70f3`).
Only `advanceTaskTime` and `markOperationEndTime` call it
(`Source packages/react-server/src/ReactFlightServer.js:7544@f732f2ad70f3`,
lines 7524–7542). Their callers are the component render (line 2458),
the async-sequence visit and its emitter (lines 3315, 3329, 3424 and
3429), `forwardDebugInfo` (line 7325), the aborted-task forwarder
(line 7486), `erroredTask` (line 7694), the retry end time
(lines 7795–7797) and the aborted-task end time (lines 7966–7967).
For the three tasks of `SUD-P`:

- **Root task.** It is made with `timed` false (lines 3544–3547 of
  `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`)
  and goes to the ping list directly, not through `pingTask`
  (line 963).
- **Stream task.** `serializeAsyncIterable` makes it with `timed`
  false
  (`Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`,
  lines 2006–2017). It is never retried. Its rows come from
  `tryStreamTask` and `progress`.
- **Return task.** For a non-undefined `r`, `outlineModel` makes it
  with `timed` false and a clock read as its time
  (`Source packages/react-server/src/ReactFlightServer.js:4231@f732f2ad70f3`,
  lines 4238–4240). It is retried synchronously and not pinged.

Only `pingTask`, the thenable paths and `advanceTaskTime` set `timed`
(`Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`,
lines 1796, 1856 and 7541). `pingTask` is called by the thenable
paths (lines 1710, 1773 and 1850), by `deferTask` (line 2881), which
only the element and lazy arms call (lines 4812 and 4895), by the Blob
path (line 4523), and by a suspended retry (lines 7858–7859), which
needs a thrown thenable. B1 admits no Promise, element, lazy value or
Blob, and a successful walk of `SUD-P` throws nothing. The component
render needs a component. `forwardDebugInfo` needs `_debugInfo` on an
iterable, an array fragment, an element or a thenable (lines 2019–2024,
2725, 4825, 4930, 7406, 7427 and 7450), which default intrinsics do
not give (B5). `erroredTask`, the aborted-task forwarder and the
aborted-task path need failure, abort or halt. So no timing row is
queued and no regular unit is added. The regular queue and the
regular debt are those of B6 and B3. The `time` field of each task is
stored but not emitted.

**No forwarding.** The two async-sequence lookups are called only in
the three thenable forwarders, at lines 7410, 7431 and 7464
(`Source packages/react-server/src/ReactFlightServer.js:7394@f732f2ad70f3`,
lines 7417–7496). The forwarders are called only from the Promise path
(lines 1707, 1715, 1772 and 1848 of
`Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`),
the lazy wakeable wrapper (lines 2180–2205), the component render
(line 2540) and the aborted and halted tasks (lines 7963 and 7995).
`SUD-P` reaches none of them. `emitAsyncSequence` and the I/O visitor
are reached only from the forwarders
(`Source packages/react-server/src/ReactFlightServer.js:3360@f732f2ad70f3`).
`performWork` calls the root task marker, which only deletes an entry
of the hook
(`Source packages/react-server/src/ReactFlightServerConfigDebugNode.js:343@f732f2ad70f3`).
So no lookup is evaluated, and the null-lookup premise of LLP 0114 B1
is vacuous for `SUD-P`. The open branch of LLP 0114 B4 does not
occur. Each step runs `iterator.next().then(progress, error)` in the
development helper
(`Source packages/react-server/src/ReactFlightCallUserSpace.js:60@f732f2ad70f3`).
The result of `next()` is a native Promise of the generator. Flight
calls its native `then` directly. It does not pass the Promise to a
forwarder or read a `_debugInfo` field of it. The async hook
(`Source packages/react-server/src/ReactFlightServerConfigDebugNode.js:62@f732f2ad70f3`)
runs for the Promises of the generator and for the derived Promise of
each `then`. Its source has no profiling gate. Its callbacks write
only its own map, its nodes and its last-await variable. They read the
request through `resolveRequest`, the owner and the clock. No path of
`SUD-P` reads the state of the hook, so it adds no row (AH gives the
return).

**Ledgers on.** The flag steps are those of LLP 0148 B2 items 1–8 and
LLP 0156 B12 items 1–6 for `k = 1`. They are the same code in
development. They reserve no ID and queue no row, and the ledger loop
runs over an empty queue. Development adds two reads. The debug
serializer tests `$$typeof` of an object against the ledger total
type (line 6644 of
`Source packages/react-server/src/ReactFlightServer.js:6233@f732f2ad70f3`).
The debug payloads of `SUD-P` hold only Flight arrays, frame tuples,
strings and the synthetic owner (LLP 0113 B2), so the test is false.
The console wrapper and the hook call `resolveRequest`, whose flag
branch only reads the store
(`Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`,
lines 1133–1137). For the warnings of B6, `currentRequest` is set,
so the call returns at line 1130.

**Word, order and close.** The regular queue holds the word of B2.
The debug queue holds `N` and then the diagnostic rows of B6, in push
order. The merge, the order of diagnostic rows relative to C and the
close of B6 and B7 apply unchanged, with `N` first on main. `N` adds
one debug unit. The first flush with a destination writes it, and
close waits for it like any debug unit
(`Source packages/react-server/src/ReactFlightServer.js:8231@f732f2ad70f3`).

**Client.** The `N` row only sets the time origin of the response and
returns. It makes no chunk and reads no ID
(`Source packages/react-client/src/ReactFlightClient.js:6026@f732f2ad70f3`,
lines 6026–6036). No `D` or `J` row arrives. Profiling and the track
add this bookkeeping:

- Each chunk gets an own `_children` array
  (`Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`,
  lines 313–315). A reference parse pushes its target chunk to the
  `_children` of the initializing chunk
  (`Source packages/react-client/src/ReactFlightClient.js:2690@f732f2ad70f3`,
  lines 3070–3131).
- The response gets `_timeOrigin` and `_pendingInitialRender`
  (lines 3449–3452 of
  `Source packages/react-client/src/ReactFlightClient.js:3502@f732f2ad70f3`).
  The constructor marks the tracks only with replay on
  (lines 3524–3529).
- When the pending count falls to zero, the client sets a 100 ms timer
  for the initial-render flush. A new pending chunk clears it
  (`Source packages/react-client/src/ReactFlightClient.js:578@f732f2ad70f3`,
  lines 557–560 and 588–591). The flush returns at its replay gate
  (`Source packages/react-client/src/ReactFlightClient.js:5845@f732f2ad70f3`,
  lines 5847–5849). I/O logging also needs replay
  (`Source packages/react-client/src/ReactFlightClient.js:5397@f732f2ad70f3`).
  So no performance-track call runs. The timer holds the response
  until it runs, which can only extend the reachability of B8.

These writes touch chunks and the response, not decoded values or
the `_debugInfo` of a value. The normal close calls
`reportGlobalError`, which has no profiling branch
(`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`).
The response has no ledgers, so the ledger close does nothing
(`Source packages/react-client/src/ReactFlightClient.js:4466@f732f2ad70f3`,
lines 4470–4471). The rest of the client is that of B8.

**Bounds.** These are the bounds of B7 with `N` added. The largest
reserved ID is at most `A + Δ`, because `N` and the absent timing rows
reserve none (T = G = 0). The main length bound is that of B7, because
`N` has no length field. The successors are those of B7. The regular
units are those of B3. The debug units are those of B7 plus one for
`N`.

**Result.** Under these premises, B2–B4 hold for `SUD-P` with the
merged word of B6 and `N` first: every byte partition, installation,
readiness, one fixed value per owner and the observed prefix. No
decoded authored value differs from production, and the authored
projection of B4 holds. The client metadata and bookkeeping above are
outside the authored projection. B9 makes no ruling on whether a
comparison includes them.

Not covered by B9: an array `r`, the patched build, a `startTime`
option, replay on, a debug channel, authored console calls, authored
ledger use, failure, abort and release builds. B9 does not lift LLP
0162 B12 to development. `RJ` of LLP 0162 B3 stays the first missing
fact.

### B10: Valid Dates in item trees and record returns, `SUT`

Prose-only. B10 is a positive source explanation at the pin for
every finite number of items, nodes and Dates. It reads committed
source with `git show`. It uses no build, probe, model or gate, and no
model checks it.

**Inputs.** An input of `SUT` is a root `U = {sequence: g}` of B1 with
valid native Dates added under these conditions:

1. **Placement.** Each Date is the value of an own field of a record,
   or the element at an own index of a dense array, and that record or
   array is a node of the tree of a model item, or of the tree of the
   return `r` when `r` is a record that is not an array. A field of
   `r` itself is such a position. So an item that holds a Date is a
   record or a dense array. No Date is a whole item, the whole return,
   the root or its field, a node of an array return, a Map key or
   value or a Set member. The number of Dates is fixed by the author
   and can be zero.
2. **Date premises.** Each Date satisfies the premises of
   [LLP 0159](0159-flight-blob-root-fields.explainer.md) B26: an
   exact, non-proxy Date of the request realm with the ordinary
   `[[DateValue]]` slot, finite time value `t`, unmodified
   `%Date.prototype%` and no own properties, not registered and not
   tainted, with untainted ISO text and the unmodified producer
   built-ins, and on the client the unmodified global `Date`,
   `Date.parse`, `%Date.prototype%`, its prototype chain and string
   `slice`. Each Date is held by its one slot only and is disjoint from
   `U`, `g`, every other Date and every other node of every outcome.
   Its time value and shape do not change. So shared and invalid Dates
   are not in `SUT`.
3. **Base.** With each Date replaced by `null` at its own slot, the
   input is an input of B1. The profile, bounds and other premises of
   B1 hold. For the pinned flag-on build, the premise is no authored
   ledger use, with the execution premise of
   [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B12
   for `k = 1`, as for the base. DS of LLP 0159 B26 is needed only for
   a claim that compares the bytes of the Date text.

**Server.** These steps differ from B2 only at a Date slot:

1. **Streamed item.** A yield reaction sets the model of the stream
   task to the item and passes it directly to `emitChunk` with
   `byValue` false (lines 2072–2074 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`).
   The item is a record or a dense array, so `emitChunk` takes none of
   its text, registered or binary arms
   (`Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`).
   With no tee it calls `emitModelRowForWire`
   (`Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`),
   which calls `resolveModel` with the holder `{'': item}`
   (`Source packages/react-server/src/ReactFlightServer.js:7685@f732f2ad70f3`).
   The pin uses no `JSON.stringify` replacer. `resolveModel` does the
   `toJSON` step of `JSON.stringify` in its own walk
   (`Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`).
   A record or array node has no `toJSON` (default intrinsics, B1).
   So `renderModel` gets the node. For a record the object branch
   returns the record. For an array the unkeyed `renderFragment`
   returns the authored array, because the task key path is `null`
   (`Source packages/react-server/src/ReactFlightServer.js:2656@f732f2ad70f3`,
   line 2732). `resolveModel` then visits each own field or index of
   that object, with the object as the parent (lines 3660 and
   3670–3676). At a Date `d` in slot `k` of node `o`:
   - `d` is not registered, and `d.toJSON` is a function, so
     `resolveModel` calls `d.toJSON(k)` once
     (`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`,
     line 3581). By the language facts of LLP 0159 B26 the result is
     the ISO text of `t`, with 24 or 27 ASCII code units and a last
     unit `Z`.
   - `renderModel` adds `k.length` to `serializedSize`
     (`Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`,
     line 4631). `renderModelDestructive` sets the task model to the
     text and takes the string arm. The taint test passes, the text
     length is added, the last unit is `Z`, and `o[k]` is still `d`,
     so the arm returns `"$D"` and the text
     (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
     lines 5254–5261). This comes before the long-text test and the
     escape.
   - So `d` gets one `toJSON` call, no dedupe lookup or write, no path
     entry, no `recordUnitReference`, no ID, no pending unit, no task
     and no row. The resolved copy holds a primitive marker.
     `JSON.stringify` then sees only fresh resolved records, arrays
     and strings, so its own `toJSON` step never sees `d`
     (LLP 0159 B26, "Two holders, no extra conversion").
   The other nodes of the item take the steps of B2. The parent of a
   Date at its visit is always the authored node.
2. **Terminal outline.** For a record `r`, `outlineModel` makes task
   `u`, writes the dedupe entry of `r` at `u` and retries the task at
   once (`Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`).
   The task-root pass sets `modelRoot` to `r`. The destructive render
   of `r` hits its own entry, clears `modelRoot` and returns `r`
   without a visit to a field
   (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   So that pass reads no Date. The retry then sets `modelRoot` to `r`
   (line 7778) and calls `emitChunk` with `byValue` true (line 7812).
   With no tee, the row walk of `emitModelRowForWire` hits the own
   entry of `r` again, returns `r` and visits its fields. Each Date
   slot of `r` and of its nested nodes takes step 1. A nested record
   or array of `r` can get a path entry below `u` (lines 5062–5090),
   and a Date gets none. So each Date of `r` is converted once, in the row walk. `C`
   then carries the reference to `u`.
3. **Accounting and the size branch.** A Date adds `k.length` and the
   text length to `serializedSize`. The only reads of that counter are
   the limit tests of the element and lazy arms
   (`Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`,
   line 4894). An input of B1 reaches neither arm. The stream step
   and the retry restore the counter on exit (lines 7885–7889 and
   7746–7868). So no Date changes a branch. The marker returns before
   the long-text test, so `D`, `A = 1 + R + D`, the pending units
   `3 + n + J + R + 2D` and the length fields of B3 do not change. The
   model row of the holder carries the quoted marker of 28 or 31 ASCII
   bytes with no escape and no LF, so the frame facts of B3 hold. A
   claim that two walks give the same bytes for that marker needs DS.
4. **Slot preservation.** `resolveModel` writes each resolved value
   into a new copy (lines 3657–3690). It writes no authored
   node. So the holder keeps `d` at `k`, and Flight does not change
   `d`.
5. **Ledgers.** In the flag-on build the flag steps are those of the
   base (LLP 0148 B2, LLP 0156 B12 for `k = 1`). A Date slot makes no
   dedupe hit, so it calls no `recordUnitReference`. The ledger queue
   stays empty.
6. **Word.** The regular word is that of B2: start, root, one block
   per yield and the return block. A Date changes only the text of
   the model row of its holder, the item model at `s` or the outline
   model at `u`. Order, ordinals and owners do not change.

**Client.**

1. **Routing.** A model row at `s` reaches `enqueueModel` through
   `resolveModel` and `resolveModelChunk`
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   The cell stores the text `{"done":false,"value":` with the row and
   `}` (`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`).
   `C` reaches `stopStream`, and the close stores the reference to `u`
   (`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
2. **Revival.** A cell is parsed once, at its first read.
   `parseModel` calls `reviveModel`, which walks the own fields and
   indices and writes each revived value back at the same own key or
   index
   (`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
   lines 6532 and 6549). A `$D` string reaches case `D`, which returns
   `new Date(Date.parse(value.slice(2)))`
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   That step makes no lookup, chunk, dependency, listener or change of
   the pending count. The terminal cell reads `u` through
   `getOutlinedModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`),
   and the parse of the row at `u` revives each Date of `r` in the same
   way. So no Date adds a dependency or a retain, and the readiness
   facts of B4 do not change.
3. **Epoch.** By the language facts of LLP 0159 B26, `Date.parse` of
   the text gives `t` and `new Date(t)` keeps `t`. This needs no DS.
4. **Identity partition.** Each cell and the chunk `u` are parsed
   once. A designated cell has one reader call (B4), and the terminal
   cell reads `u` once. So each Date slot gets exactly one client
   Date. It is distinct from every other decoded node, also from a
   Date with an equal epoch, and it is not the authored object. The
   authored Dates are singly held (input item 2), so the decoded
   partition of the Dates is the authored one, as B4 states for every
   other node. Equal epochs are not an alias test.
5. **Observation.** The observation of B4 is extended at each Date
   slot by a native Date of the client realm with time value `t`, at
   the same own key or index. Key order, presence and sizes are those
   of the base.

**Result.** Under these premises B2–B4 hold for `SUT`, in the profile
of B1 and in the pinned flag-on build with no authored ledger use:
every byte partition, installation, readiness, one fixed value per
owner and the observed prefix, with the observation extended by Date
kind and epoch, and one client Date per Date slot.

**Limits.** Each names its first missing fact where it is known.

- **Repeatable `X`.** Not attempted here. The readers of a designated
  cell share its decoded objects
  ([LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
  B5 relation 1), so they share each client Date. LLP 0157 B5
  certifies the alias partition of the named allocations, and
  LLP 0159 B26 adds no identity observation for a Date.
  [LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16 derives
  the Date identity partition from the source for one `X` as the only
  root field, in production, and B17 transfers it to development.
  LLP 0157 B18 derives it for `X` fields in the mixed roots of the
  next item.
- **Mixed roots.** Not attempted here.
  [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B35
  restates LLP 0156 B10 item 3 and the job isolation of LLP 0156 B2
  with these Date slots in outcomes, and gives the result for the
  mixed roots `MT`, `MDT` and `MDT-P` with several single-shot fields.
  LLP 0157 B18 gives it for `MXT`, `MXFT`, `MXZT` and their `-P`
  classes, with `X` fields. Both use B10 and B11 as local lemmas.
  LLP 0156 B36 and LLP 0157 B19 join these Dates with the development
  root families of LLP 0156 B28–B34 and LLP 0157 B17. LLP 0156 B37 and
  LLP 0157 B20 join them in production with the ordinary part of `M`
  of LLP 0156 B10 and of `MX`, and with the root Blob fields of
  LLP 0159 B1 over them (`MET`, `MRET`, `MXET` and `MXRET`), with
  `k ≥ 2`. LLP 0156 B38 and LLP 0157 B21 give the separate classes
  `ME1T`, `MXE1T` and `MXE1T0`: one single-shot or `X` field beside a
  nonempty ordinary part, with no root Blob field. LLP 0156 B39 and
  LLP 0157 B22 give the separate classes `MRE1T`, `MR1T`, `MXRE1T`,
  `MXRE1T0`, `MX1RT` and `MX1RT0`: one single-shot or `X` field with
  the root Blob fields of LLP 0159 B1.
- **Blob leaves in outcomes.**
  [LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) B15
  gives the separate class `MB1YT`: Dates of this section beside Blob
  leaves in the yields of one single-shot field as the only root
  field, with the local rank of LLP 0158 B6 in place of the readiness
  facts of B4. LLP 0158 B16 gives the separate class `MB1UT`: Dates
  of this section beside Blob leaves in the record return of one
  single-shot field as the only root field, with no Date and no Blob
  leaf in the yields, with the outline handler of LLP 0158 B13.
  LLP 0158 B17 gives the separate class `MB1YUT`: both placements
  together in one single-shot field as the only root field.
- **Other placements and families.** A Date as a whole item or the
  whole return, a Date in an array return, in a Map or a Set, shared
  and invalid Dates, other families in outcomes, hints, failure,
  abort, malformed input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md) stay open.

### B11: Development inputs with Dates, `SUDT` and `SUDT-P`

Prose-only. B11 transfers B10 to the profiles of B5 and B9. It reads
committed source with `git show`. It uses no build, probe, model or
gate, and it adds no runtime evidence.

**Inputs.** An input of `SUDT` is an input of `SUT` whose return is
not an array, read with the changes of B5 items 1–4. So it is an input
of `SUD` with the Dates of B10. An input of `SUDT-P` is such an input
read with the changes of B9 items 1–6. So it is an input of `SUD-P`
with the Dates of B10. The Date premises of B10 input item 2 hold, and
DS only for byte claims. `SUDT` is conditional and is not a proof for
the default bundle of the pin. `SUDT-P` is.

**Server.**

1. **Conversion warning.** The development branch of `resolveModel`
   reads `o[k]`
   (`Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`,
   lines 3584–3590). At a Date slot that value is `d`, which differs
   from the text but is a Date, so the branch does not warn. At a
   record or array node there is no `toJSON`, so the two values are
   the same and the branch does not warn (B6 item 4).
2. **Other checks.** `renderModelDestructive` checks the key `k`
   against `__proto__`, which the key restrictions of B1 exclude. The
   Date never enters the object branch, so it reaches none of the
   record checks of B6 item 4 and makes no capture. The development
   loop of `renderFragment` reads `$$typeof` of each element of an
   array (lines 2661–2675). For a Date that read finds no property with
   default intrinsics, so the loop writes nothing.
3. **Diagnostics.** `P` of B6 counts records only, so it does not
   change, and `Δ = 2P × (4S + 7)` and the bound `A + Δ` of B7 do not
   change. A Date adds no W row, debug unit or diagnostic ID. A stream
   step keeps `canEmitDebugInfo` false (B6 item 4).
4. **`SUDT-P`.** A Date makes no task, ping, thenable or forwarding
   call, so the lists of B9 hold. No timing `D` row is queued, `N` is
   first on main and adds one debug unit, and the ledger steps are
   those of B9.

**Client.** Case `D` has no development branch. The revival of a Date
makes no `getOutlinedModel` call, so it makes no
`transferReferencedDebugInfo` call, no `_receivedDebugInfo` write and
no `_children` push
(`Source packages/react-client/src/ReactFlightClient.js:2690@f732f2ad70f3`).
`addAsyncInfo` and the move of debug entries write to a chunk value
only
(`Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:675@f732f2ad70f3`).
The chunk values are the root record, the handle, the result objects
of the cells, the text and binary definitions and the return. No Date is a chunk value (B10 input
item 1), so no decoded Date gets `_debugInfo` or another own property.
The development `then`, the pending count and the reachability facts
of B8 and B9 do not change, because a Date adds no chunk and no
pending unit.

**Result.** Under these premises the results of B8 hold for `SUDT`
and those of B9 for `SUDT-P`, with the Date steps of B10. No decoded
authored value differs from production, and the observation of B10
holds. The client metadata and bookkeeping of B8 and B9 are outside
the observation, with no ruling. The limits of B10 apply, and the
other limits of B8 and B9 stay.

### B12: Finite production word and demand profiles

For the two concrete words in the [B12 checked bound](0126-flight-iterator-producer.explainer.md#single-shot-measurements),
the parser projection at each slice callback contains exactly the
authored frames whose dispatch boundaries the slice has reached. The empty text row completes at the next byte, including
when its comma ends a slice.
TLA tree/l4/flight-wire/FlightSingleShot.tla#FramePrefix.

Every issued demand owns its authored ordinal, or done/undefined
for a surplus call. Until the designated row arrives, or until local
`C` for surplus demand, its reservation remains pending. The
closed fast path neither appends a slot nor advances the read index.
TLA tree/l4/flight-wire/FlightSingleShot.tla#OrdinalResults.
TLA tree/l4/flight-wire/FlightSingleShot.tla#NoClosedGrowth.

With weak fairness of slice delivery, EOF and the fixed owed request
program, every call is made and has its result, and EOF occurs.
TLA tree/l4/flight-wire/FlightSingleShot.tla#OwedProgram.
This is a bounded result with the specified host and observation
premises, not a cutoff or a lift of B1–B11.

### B13: Register and deliver callbacks independently of demand

At the exact B12 words, independently choose one observed ordinal of
the owed program. Issue the same calls as in B12. Once that call has
returned, let the program attach a direct function, a distinct marker
and the first function again, in that order, independently of row
receipt. The first invocation of the repeated function registers a
nested direct listener on the same cell before returning. Independently
subscribe once through native `Promise.resolve(cell).then` (LLP 0141
B7, path N). The other calls have no listeners. The same checked
interface applies to the exact three-call profile of LLP 0143 B11
and the joined sites of LLP 0144 B4. See the
[callback evidence](0126-flight-iterator-producer.explainer.md#finite-verification-finite-ruling-for-iterator-attachment-and-callback-order)
for the profile, projection and exclusions.

An unattached model write leaves a recipe. The first attachment to
that recipe parses it immediately. A pending attachment only appends
and does not deliver. A write that finds a list first initializes the
cell, then wakes the detached list. There is one fulfillment with the
correct result per registration, not per function. The successful
paths never dispatch a reject function.
TLA tree/l4/flight-wire/FlightIteratorCallbacks.tla#Delivery.

Wake order follows the detached list. The nested same-cell grant is
synchronous and finishes before its parent returns and before the
next list entry. The native reaction requires the assimilation job
and the native resolve grant, and is not part of the synchronous
wake. Attachment and row timing can move that job relative to other
callbacks or EOF. The result does not imply schedule-independent order.
TLA tree/l4/flight-wire/FlightIteratorCallbacks.tla#Order.

Under weak service fairness for the modeled host and program steps,
including both native jobs, all these callbacks are owed and delivered.
`OwedCallbacks` requires completion of the focused listener program.
It leaves EOF and the full demand vector to the separate B12 check.
TLA tree/l4/flight-wire/FlightIteratorCallbacks.tla#OwedCallbacks.
This is a bounded attachment/callback check, not a new result about
terminal routing, surplus settlement, parsing, or renderer behaviour.

### B14: Deliver callbacks on a successful outlined return

Apply the B13 callback program to ordinal two only, at the four
record-yield words of [LLP 0155 B18](0155-flight-iterator-surplus-next.explainer.md#b18-checked-bound-for-a-completed-program-across-the-return-writers).
All four zero-argument calls are owed, but the item and two surplus
sites have no listeners. LLPs 0152–0154 B4 establish that the
definition and writer rows precede the C row, and only C writes this
cell. A reserved cell remains pending even after the writer dispatch.
With no resolve list at C, the first later attachment parses the
recipe. With a list at C, parsing finishes before any grant.
TLA tree/l4/flight-wire/FlightReturnCallbacks.tla#TerminalBoundary.

At the selected terminal site, the model checks the B13 delivery and
order laws on the profile token, including synchronous same-cell
reentry and a separate native reaction.
TLA tree/l4/flight-wire/FlightReturnCallbacks.tla#ReturnDelivery.
TLA tree/l4/flight-wire/FlightReturnCallbacks.tla#ReturnOrder.
The pinned source replay separately checks `done` true, an own `value`
equal to the decoded payload rather than the writer reference text,
and one shared result object for callbacks on that cell.

Under weak fairness of the modeled service and program steps, all
four calls and EOF occur and every callback on the selected cell has
run. This projection does not recheck transport liveness or settlement
at unobserved sites.
TLA tree/l4/flight-wire/FlightReturnCallbacks.tla#CompletedCallbacks.

The standalone controls enable the writer and deferred witness
guards separately. The expected counterexamples reach a pending list
after the writer and an unattached recipe after C and before EOF.
The ordinary profile disables both guards.
TLA tree/l4/flight-wire/FlightReturnCallbacks.tla#NoWriterPendingList.
TLA tree/l4/flight-wire/FlightReturnCallbacks.tla#NoDeferredRecipe.
See the [bounded evidence](0154-flight-iterator-record-yields-long-text-return.explainer.md#finite-verification-finite-ruling-for-callbacks-on-successful-record-yield-returns).

### B15: Deliver callbacks on the outlined return after two direct text yields

Apply B13 to ordinal three only, in the three exact words of LLP 0145
B9, LLP 0147 B9 and LLP 0148 B12. All five zero-argument calls are
owed, but the two item and two surplus sites have no listeners. The
two item dispatches are direct text rows on stream 1, not an item
definition and record row as in B14. The writer is at ID 2, with a
preceding definition at ID 3 only for the long-text return.
The terminal cell stays pending through the writer. The C row
installs a deferred recipe without a resolve list and initializes
before waking a list when one is present.
TLA tree/l4/flight-wire/FlightTextYieldReturnCallbacks.tla#TextYieldBoundary.

The first and last direct registrations use the same function, with
a distinct marker between them. Reentry on the same cell is synchronous
and the native reaction follows assimilation as a separate job. The
pinned replay checks an own decoded terminal value and identical
result wrapper across all invocations on the selected cell.
TLA tree/l4/flight-wire/FlightTextYieldReturnCallbacks.tla#TextYieldDelivery.
TLA tree/l4/flight-wire/FlightTextYieldReturnCallbacks.tla#TextYieldOrder.

Under the projected weak fairness of B14, EOF, all five calls and
every selected callback complete. This does not recheck transport
liveness or unobserved sites' settlement.
TLA tree/l4/flight-wire/FlightTextYieldReturnCallbacks.tla#TextYieldCompleted.
The standalone writer and deferred controls reach a pending list
after the writer and a reserved, unread recipe after C and before EOF.
The ordinary profile disables both witness guards.
TLA tree/l4/flight-wire/FlightTextYieldReturnCallbacks.tla#TextYieldWriterWitness.
TLA tree/l4/flight-wire/FlightTextYieldReturnCallbacks.tla#TextYieldDeferredWitness.
See the [bounded evidence](0147-flight-iterator-record-return.explainer.md#finite-verification-finite-ruling-for-terminal-callbacks-after-two-direct-text-yields).

<a id="b16"></a>
### B16: Follow the single-shot producer through the return definition

TLA tree/l4/flight-wire/TraceJointDrains.tla#ChainWrites

At bd1b10d8245d start a byte stream and an async generator at
IDs 1 and 2. Hold each behind its own gate. Yield 0, 1, 2, 5 or 8
records, each containing an ordinal and its own one-byte view.
Return a record containing the length. Require three exact writes.
The first starts both and defines root. Release either source after
that write, then the other after the second write. At high water
mark 1 wait for each nonfinal drain. At 65536 require none. Check
the generator's yield and return positions and every wire byte,
including each fresh view before its user and the final definition
before the C reference. The byte source can close or fail normally
through its error row. Other interleavings remain open.

## Sources

- OBSERVED B16, `Source packages/react-server/src/ReactFlightServer.js:1993@bd1b10d8245d`.
- OBSERVED B16, `Source packages/react-server/src/ReactFlightServer.js:8051@bd1b10d8245d`.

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
- Development (B5–B9): the citations in those sections, read from the
  committed pin with `git show`.

## Invariants

- INV-FLIGHTITERATORCALLBACKS — TLA tree/l4/flight-wire/FlightIteratorCallbacks.tla#Delivery
- INV-FLIGHTSINGLEFRAME — TLA tree/l4/flight-wire/FlightSingleShot.tla#FramePrefix
- INV-FLIGHTSINGLEORDINALS — TLA tree/l4/flight-wire/FlightSingleShot.tla#OrdinalResults

Exactly one start and one explicit terminal per handle, one item
occurrence per authored yield, and one model input for a non-undefined
return. All by-value definition reads follow installation. The terminal
ordinal belongs to the return even with zero items or concurrent extras.

## Model

B1–B11 are source refinements to LLPs 0100 and 0110. B12 adds the
bounded production profiles above, without changing those premises.
No producer proof here for sharing across items, late dependencies,
nested handles, custom serializers, failure, cancellation, release
parity, or broader renderer observations. Development output has only
the conditional source arguments of B5–B8 and B9, and B11 for the Dates of B10.
Schedules not covered by the slot storage premises remain open all-order coverage
coverage. The premises are not contract changes or a cutoff,
and neither source explanation makes a claim about out-of-range execution.
Resource bounds do not guarantee allocation success. The source explanation compares
successful completing executions under its stated host, demand and
service premises. It does not prove arbitrary schedules complete.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight joint-drains` checks 40 captures. A missing drain, skipped yield or exchanged batch violates `ChainWrites`. These are R-129 observations.

Run LLP reference and pairing checks on the exact committed archive.
Seal that archive, the scoped pinned React source and the check logs.
The LLP 0126 evidence manifest preceding B9 was verified separately
and is not bundled with B9. Its SHA256SUMS digest is
`41f311c7ee8782f79bfcdf0fac6caed39528e84551de9dc6fee298efa06e1662`.
B1–B11 use the scoped source from committed blobs. For B12–B15,
run the finite model suites with separate new report directories:

```sh
pnpm flight single-shot -- "$single_report"
pnpm flight iterator-callbacks -- "$callback_report"
pnpm flight iterator-callbacks -- --returns "$return_report"
pnpm flight iterator-callbacks -- --text-yield-returns "$text_return_report"
```

The native production traces for those bounds use archived React
`f732f2ad70f3` and its instrumented Flight artifacts. From the
pre-refresh repository tree at `d5a96215^`, run the original source
launchers with those artifacts and new report directories:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-single-shot-source.mjs "$react_artifacts" "$single_trace"
NODE_ENV=production pnpm exec node scripts/check-flight-iterator-callbacks-source.mjs "$react_artifacts" "$callback_trace"
NODE_ENV=production pnpm exec node scripts/check-flight-iterator-callbacks-source.mjs --returns "$react_artifacts" "$return_trace"
NODE_ENV=production pnpm exec node scripts/check-flight-iterator-callbacks-source.mjs --text-yield-returns "$react_artifacts" "$text_return_trace"
```

<!-- Ruling records -->

## Finite verification finite ruling for iterator attachment and callback order

Close **Attachments and callbacks** only for the following bounded
programs on the pinned production webpack Node path. This is not a cutoff argument
cutoff. The hint model starts at dispatched regular rows. The native
correspondence is limited to the tested hint-first byte word.

| Family | Author and host profile | Calls | Observed ordinal |
| --- | --- | --- | --- |
| LLP 0126 B12 zero | Empty generator and payload-free C | 3 | Each of 1–3 separately |
| LLP 0126 B12 mixed | Fresh `[1]`, empty string, `"é"`, payload-free C | 6 | Each of 1–6 separately |
| LLPs 0143–0144 | One empty yield, payload-free C, two admitted calls with one repeated key and one actual hint row, Gap 0, 1 or 2 | 3 | Each of 1–3 separately |

All calls are zero-argument `next()` on one retained reader of one
single-shot handle. They are owed in ordinal order once the root is
available and do not depend on callbacks. Only the selected returned
cell has listeners. There are three independent direct attachments,
in order, using functions `f, marker, f`. A separate native Promise
subscription may begin before, between or after the direct attachments.
The first invocation of `f` does one nested direct registration on
the same cell. Callbacks return normally, do not drive input, and
do not modify chunks or intrinsics. For the native subscription use
the LLP 0141 B7 premises, with continued service of both jobs.

### Source correspondence

Use the row and site routing already established by LLP 0126 B12
and LLP 0143 B11, with the split hint sites of LLP 0144 B4. The model
starts at the root and takes one step per semantic regular dispatch,
representing C's terminal and reserved-extra writes as one step at
the selected site. A call before its write is pending. A call after
a direct text write is initialized. A call after a model write can
still have an unread recipe, including the payload-free terminal.
A previously reserved surplus can also have an unread recipe, but a
first surplus invocation after C takes the initialized fast path.
These are inputs to the callback check, not new routing claims.

At the pin, `ReactFlightClient.js` lines 325–400 initialize recipes
on attachment, append functions on pending cells and invoke the
resolve function directly on initialized cells. Lines 4106–4151
supply either an already initialized direct result or a recipe. At
lines 1014–1044 the model writer replaces the fields before waking.
A resolve list causes immediate parsing. A model without that list
remains a recipe, and none of these recipes blocks. The iterator
cells are buffer entries, not chunks looked up by row ID, and these
recipes add no initialization references. Lines 723 and 785 run the
detached list on an initialized cell. Thus the same-cell nested call
runs immediately and cannot grow the detached list. On successful
paths the rejected side is not invoked. At lines 4152–4175, C
services the terminal first and reserved surplus sites by increasing
ordinal. Adjacent eager wakes within a data callback are synchronous,
not separated by jobs. There is no cross-site order assertion for
late attachments.

The host interface allows any interleaving of external actions and
native jobs *between* modeled atomic steps. This includes schedules
that are not realizable because of same-slice grouping or JS
microtask checkpoints. It is a safety over-approximation, not a
claim that every explored ordering occurs on Node. It never allows
an external operation or a job inside one wake or direct then.
The job that assimilates a thenable and attaches its resolver (J1)
is distinct from the user's later reaction (J2). Weak fairness of
these steps is a premise, not a conclusion about host scheduling.

Hint erasure in this projection does not mean ignoring the successor
byte of an empty text header. The seam takes actual item dispatch as
its input, after that byte. The hint dispatcher leaves Flight cell
state alone. Thus the regular projection is shared whether the hint
was produced in the component or before the generator's first
suspension. No hint effect, additional hint placement or parser
coverage is inferred from the callback model.

### Reproduction and results

```sh
pnpm flight iterator-callbacks -- <new model report dir>
```

For the recorded source replay, use the repository archive
`d5a96215^` (`9637fccc`) with lock-matched dependencies. Set
`react_artifacts` to the stamped `.react` directory for React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.
Set `trace_report` to a new report directory.
Run from the archive root:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-iterator-callbacks-source.mjs "$react_artifacts" "$trace_report"
```

Everystate 0.4.7, native SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.
All 12 safety and 12 liveness queues exhaust separately using four
workers and coverage, without symmetry. Generated/distinct counts
are the same for safety and liveness, listed by focus in order.

| Profile | Generated/distinct states |
| --- | --- |
| zero | 733/346, 482/243, 193/128 |
| mixed | 3553/1375, 2656/1053, 1879/771, 1222/529, 809/375, 358/209 |
| hint | 1045/461, 556/273, 237/149 |

All nine modeled operation kinds plus EOF have nonzero action
coverage in mixed focus 1 (depth 19). The witnesses reach all three
direct registrations pending together, an unattached written
recipe, a native reaction after EOF, and a native reaction between
the first direct wake and the two later attachments. The negative
controls catch dropped duplicate registration, reverse wake and a wrong argument at
`Delivery`, displaced nested delivery and premature native reaction
at `Order`, and omission of reaction service at `OwedCallbacks`.

The source adapter renders genuine pinned server words, feeds bytes
one at a time to the pinned Node client and takes snapshots at
observable action boundaries. It checks production build stamps and
source HEAD. The 54 conforming traces cover each focus with early,
split and post-EOF attachments, for both B12 words and all three
component/generator allocations of the two duplicate DNS hint calls.
Every callback is actually invoked. Direct functions check their
receiver, argument count and shared result object by identity. The
marker exposes list order separately from the two occurrences of
the same function. The native reaction is recorded in the actual
Promise callback. J1's boundary is located by a microtask fence, not
by treating subscription as attachment or inferring J2 from cell
status. Native conform has no hidden transitions. Internal list and
native grant state are left to the model. Altered traces with displaced
nested delivery and a missing repeated registration are rejected.
These are sampled source executions, not source testing of every
interleaving.

Do not extend this proposal to more listeners per cell, several
observed sites in one program, cross-cell demand or registration from
listeners, rejecting or throwing callbacks, blocked recipes, other
return-writer families or development. It adds no evidence to the
other iterator cells, including Completion of the previously owed
demand program and Composition/decoded convergence.

## Single shot measurements

Pinned React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, production webpack
Node, one fresh native async generator in `{sequence: generator}`, one
reader, no hints and no side output. Successful FIFO byte transport with
a healthy writable and full response. The author fixes these exact inputs
independently of producer or client scheduling.

| Profile | Yields | Return | Owed calls | Word size |
| --- | --- | --- | --- | --- |
| zero | none | undefined | 3 | 28 bytes |
| mixed | fresh `[1]`, `""`, `"é"` | undefined | 6 | 46 bytes |

Both words begin with `1:x\n` then `0:{"sequence":"$1"}\n` and end in
`1:C\n`. The mixed word has `1:[1]\n`, `1:T0,` and `1:T2,é` in between.
The text bodies are empty and the UTF-8 bytes C3 A9, respectively. For
each word the model takes any positive number of remaining bytes at each
slice, including all cuts within IDs, tags, lengths and bodies. In
particular C3 and A9 may be in different slices. Zero-byte callbacks do
not enter the byte loop and project to stuttering. Empty text has no
event at its comma unless the same callback feeds a successor byte.

### Reproduction

```sh
pnpm flight single-shot -- <new model report dir>
```

For the recorded source replay, use the repository archive
`d5a96215^` (`9637fccc`) with lock-matched dependencies. Set
`react_artifacts` to the stamped `.react` directory for React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.
Set `trace_report` to a new report directory.
Run from the archive root:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-single-shot-source.mjs "$react_artifacts" "$trace_report"
```

Use existing dependencies with everystate 0.4.7. The adapter checks
both build stamps and the source HEAD, asserts the literal emitted
server words and observes actual Node client byte callbacks, string-row
dispatch, normal close and public `next()` results. Native conformance
checks 18 traces with no hidden transitions, crossing row-boundary,
bytewise or whole-word slices with early, split or post-EOF demand.
It rejects a premature terminal and a replayed surplus result. All
unobserved internal buffer and parser fields remain model state.
This records sampled source conformance, not source execution of
every partition or proof of fairness. The offline pnpm invocation
disables automatic dependency verification.

### Checked results

Everystate 0.4.7, native binary SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.
Each safety and liveness config exhausted its graph separately,
respectively with auto workers and four workers, without symmetry.
Generated/distinct counts and maximum search depths are the same
for safety and liveness for each row.

| Model seam | zero | mixed |
| --- | --- | --- |
| Parser / demand | 464 / 54, depth 7 | 2756 / 198, depth 10 |
| FIFO flush | 65 / 47, depth 20 | 772 / 421, depth 29 |

Coverage below is action distinct/generated as printed, in both configs.
Exploration and final liveness each took less than one reported second.

| Action | zero | mixed |
| --- | --- | --- |
| Slice | 30/436 | 48/2599 |
| Request | 16/20 | 139/146 |
| EOF | 7/7 | 10/10 |
| StartRender | 2/2 | 2/2 |
| RootRow | 3/4 | 3/4 |
| Push | 2/5 | 24/98 |
| Pipe | 3/3 | 6/6 |
| Begin | 3/9 | 15/146 |
| HintDone (empty queue) | 3/5 | 15/45 |
| RegEntry | 6/8 | 40/95 |
| RegDone | 3/5 | 15/45 |
| End | 3/5 | 15/45 |
| Read (logical pair or row) | 18/18 | 285/285 |

Flush `Call` and `HintEntry` are unreachable by the no-hint input,
and `Drain` is unreachable with accepting writes. The five demand
witnesses reach a pending terminal, two pending extras, terminal
still callable after `C`, first demand still possible after EOF,
and a closed no-growth invocation. Controls catch split pairs at
`PairAtomic`, completion at the comma at `FramePrefix`, premature
terminal and repeated items on either surplus path at `OrdinalResults`,
and omission of request fairness at `OwedProgram`.
