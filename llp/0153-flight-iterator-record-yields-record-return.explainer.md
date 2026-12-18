# Record yields of a Flight iterator beside a record return

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0152](0152-flight-iterator-record-yields-scalar-return.explainer.md)
proves the record yields of
[LLP 0151](0151-flight-iterator-record-yields.explainer.md) beside a
scalar return. Its B10 leaves a record return open. This LLP closes
that gap for one return family, at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`: a distinct fresh flat record
`r` whose fields are scalars of Rscalar
([LLP 0145](0145-flight-iterator-scalar-return.explainer.md)) and,
optionally, strings of Rlong
([LLP 0148](0148-flight-iterator-long-text-return.explainer.md)). This
is the return family of
[LLP 0147](0147-flight-iterator-record-return.explainer.md) (no long
field) and [LLP 0149](0149-flight-iterator-record-long-fields.explainer.md)
(`p ≥ 1` long fields), now after the record yields.

B3–B4 derive the return writer and client observation from
LLP 0151 B3's state I(M + 1). B5–B8 address completion and dispatch,
the finite block-to-certificate link, demand, service and hint delay.
B11–B14 give the split-consumer check, its safety and mapping
arguments, and liveness under the stated fairness and full demand.

B9 distinguishes the prose induction over finite sizes from the
recorded model-checking profiles. All-order coverage remains unmet.

## Behaviour

### B1: Fix the family

Prose-only. Use the family of LLP 0151 B1 with one change. The
generator `g` returns a record `r` in place of `undefined`, after the
last item `z[M]`. `r` satisfies the conditions of LLP 0149 B1 for the
return record, with `p ≥ 0` long fields at the positions
`f1 < … < fp` of its `m` fields. With `p = 0` these are the conditions
of LLP 0147 B1. The other fields are in Rscalar. The keys satisfy
LLP 0147 B1. The realm, host, allocation and string framing premises
are those of LLP 0149 B1 and LLP 0151 B1 together.

**Distinct and fresh.** No value before the return in the run is `r`
or holds `r`. This includes the root record, the hint arguments, the
text items and every record yield `yi`. So `r ≠ yi` for each `i`. `r`
holds no record: each field value is a primitive. So `r` holds no
`yi`, and, because each `yi` is flat (LLP 0151 B1), no `yi` holds `r`.
The expression that gives `r` runs no user code, and nothing mutates
`r` after the return.

**Excluded.** A return that is a yielded record, a return that holds a
yielded record or any other object, and every nested shape are outside
the family (B10).

**ID bound.** `2 + P + p ≤ 2^31 - 1`. This is the bound `1 + R + D` of
[LLP 0126](0126-flight-iterator-producer.explainer.md) B3 with `R = 1`
and `D = P + p`. `R0` and `R1` are as in LLP 0151 B1, with this return.

### B2: The base certificate, field h and the ledger flag

Prose-only. **LLP 0126 certifies `R1`.** `r` is a fresh record whose
leaves are scalars and strings, in the domain of LLP 0126 B1. LLP 0126
B2 gives the return block "the return definitions, outline model and
`C`". LLP 0126 B3 counts `R = 1`, `D = P + p` and `J = T`. So the
maximum ID is `2 + P + p`, and the lifetime count of pending units is
`4 + M + T + 2P + 2p`. B3 re-derives these facts from the pinned
source.

**Composition with field `h`.** The record and text jobs are those of
LLP 0151 B2. The done job reads `nextChunkId`, the row-size counter,
the dedupe map at `r` and the task context. Field `h` reserves no ID
(LLP 0143 B2 item 1), writes no dedupe entry at `r`, and `r` is fresh
(B1). So the done job pushes the same `p + 2` entries in the runs of
`R0`, `R` and `R1`. The base word `W0` of `R0` is the base word of
LLP 0151 B2 with the `p` return pairs and the writer row inserted
directly before `s:C`: `4 + T + N + P + p` regular entries.

**Ledger flag.** The record and text jobs reach the steps of LLP 0151
B2. The done job reaches the steps of LLP 0149 B3: the outline task
gets a unit and a creator, its retry runs in the unit frame, and
`completeWork` returns before any push. Its walk takes the `modelRoot`
case of the dedupe entry of `r` and no reuse case, so it does not call
`recordUnitReference` (B3). On the client every reference is `$`
followed by a lowercase hex ID. For IDs of 10 or more the first
character can be `a` to `f`. LLP 0151 B2 checks that no case of
`parseModelString` is a hex digit. So the bridge of LLP 0148 B2 holds
for this family.

### B3: The producer: the done job

TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QIdsMonotone
TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QReturnRefs
TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QDebit

By the induction of LLP 0151 B3, I(M + 1) holds before the done
reaction. The item steps do not depend on the return, so they are
those of LLP 0151 B3. I(M + 1) gives:

1. `nextChunkId` is `2 + P`, and no pushed row refers to an ID of
   `2 + P` or more.
2. The dedupe map holds only the root task entries. No `yi` is a key.
3. `pendingChunks` is the stop unit plus the units of the pushed
   regular entries that are not yet submitted.
4. The stream task is `PENDING` and in the abortable set.

The reaction finds the entry done and the value not `undefined`, so it
calls `outlineModel`
(`Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`).
The steps of LLP 0149 B3 follow in the same order. Only these facts of
that source explanation depend on the state:

- **Shifted ID.** `outlineModel` creates the task with `keyPath` null
  and `implicitSlot` false
  (`Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`,
  lines 4231–4235). `createTask` takes `nextChunkId++`
  (`Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`).
  By item 1 this is `U = 2 + P`. It is larger than every item
  definition ID `2, …, 1 + P`, and different from the stream ID 1 and
  the root ID 0. The task adds one pending unit.
- **Dedupe entry.** `r` is an object and the task is not contextual,
  so `createTaskWithID` writes the entry `r → {U, "$" + hex(U)}`
  (`Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`,
  lines 3505–3514,
  `Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).
  By item 2 and B1, no earlier entry is for `r`. So the map now holds
  the root task entries and this one entry.
- **modelRoot and the root visits.** The retry sets `modelRoot` to `r`
  before the walk (line 7754 of
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
  So the stale value that LLP 0151 B3 notes is replaced before any
  read. The walk takes the object branch. The dedupe read finds the
  entry of `r`, `modelRoot` is `r`, and the reference is
  `serializeByValueID(task.id)`, because the task ID is `U`. So the
  walk sets `modelRoot` to `null` and continues
  (`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`,
  lines 5038–5050), and it returns `r`
  (`Source packages/react-server/src/ReactFlightServer.js:5167@f732f2ad70f3`,
  line 5247). The parent-entry branch at line 5059 is not taken,
  because the entry exists. The retry sets `modelRoot` to `r` again,
  writes the same entry again and calls `emitChunk`
  (`Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`,
  lines 7778 and 7803–7812). `resolveModel` walks `r` from a new
  wrapper, and the second visit repeats the first
  (`Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`,
  line 7685,
  `Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`).
  Each field value is a primitive, so the field walk makes no dedupe
  read and does not read `modelRoot`. No visit is a reuse, so no step
  calls `recordUnitReference`. If an earlier entry had another
  reference, line 5040 would return that reference. B1 excludes that
  case.
- **Field IDs.** `nextChunkId` is `U + 1` after the outline task, and
  only `serializeLargeTextString` reads it in the field walk
  (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
  line 5265,
  `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`).
  So the `j`-th long field reserves `uj = U + j`, adds two units and
  pushes its pair `uj:T…` with `queueAtomicPair`
  (`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`).
  A string writes no dedupe entry, so equal long values in two fields
  get two IDs. The member of field `kfj` is the JSON string of
  `"$" + hex(uj)`.
- **Writer row.** The retry pushes the row `U:{…}` and LF
  (`Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`).
  It adds no unit. Then the reaction pushes `s:C` with the payload
  `"$" + hex(U)`, in the same job
  (`Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`).

**Consequences.**

- **Allocation.** The done job reserves `U` first and then
  `U + 1, …, U + p`, each once, so the maximum ID is `2 + P + p` and
  `nextChunkId` ends at `3 + P + p`. In push order the return pairs
  come before the writer row, so the IDs are increasing in reservation
  order, not in push order: `U` is pushed after `U + 1, …, U + p`.
- **Debt.** The job adds `1 + 2p` units: the outline unit and two for
  each pair. The lifetime count is `4 + M + T + 2P + 2p`. The regular
  loop debits two units for each pair and one for each newline row
  (`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
  The stop unit stays owed until `s:C` is submitted.
- **Roles.** Each return pair is the only row at its ID. The writer row
  is the only row at `U` and refers to exactly `U + 1, …, U + p`. `s:C`
  directly follows the writer row and refers to exactly `U`. No other
  row refers to an ID of the done job. So the order is definition, then
  owner, then `C`: every return pair precedes the writer row that reads
  it, and the writer row precedes `s:C`.
- **Dedupe after the job.** The done job is the last job of the stream,
  so no later job reads the entry of `r` or the value of `modelRoot`.

So the `p` pairs, the writer row and `s:C` form one publication block
of [LLP 0146](0146-flight-publication-block.explainer.md) with
`k = p + 2`, as in LLP 0149 B5, after the last item.

### B4: The decoder: definitions, the writer chunk and the terminal cell

TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QWriterReady
TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QDefsReady
TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QCellIdentity
TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QDoneCell

By LLP 0151 B4, J holds before the first entry of the done job: chunk 1
is the open stream, the write index is `M`, and the only chunks with an
ID of 2 or more are the initialized item definitions `2, …, 1 + P`.

**Return pairs.** Each pair at `uj` is a `T` row with a nonempty body.
The client reads the hex ID and the header, then exactly `Lj` bytes,
and calls `resolveText`
(`Source packages/react-client/src/ReactFlightClient.js:6209@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`).
No earlier row has the ID `uj` or refers to it (B3), so chunk `uj` is
new and initialized with its string, with no listener
(`Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`).

**Writer row.** The first byte after `U:` is `{`, so the row is an
untagged model row at its only LF
(`Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`).
No chunk `U` exists, because no earlier row has the ID `U` or refers to
it. So the client makes a new resolved chunk `U` with no listener. The
row is not at the stream ID, so it changes no iterator cell.

**C.** By LLP 0146 B5 the client completes every return pair, then the
writer row, then `s:C`, in every split. `s:C` reaches `stopStream` and
`close` with the payload `"$U"`
(`Source packages/react-client/src/ReactFlightClient.js:6084@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
`close` writes the terminal cell at the write index `M`, the ordinal
`M + 1`
(`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`).

**Two branches.** As in LLP 0152 B4. A call of `next()` reserves a
pending cell with no listener, or returns the written cell as it is
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`,
lines 4207–4219). Only a `then` with a resolve callback adds a resolve
listener to a pending cell
(`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
lines 375–380). A `then` with only a reject callback adds a reject
listener and no resolve listener (lines 381–388). The production client
does not run the `__DEV__` wrapper of lines 344–364. `resolveModelChunk`
initializes the cell at once only when it has a resolve listener
(`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
lines 1034–1041). **Early**: a call reserved the cell and a `then` with
a resolve callback attached its listener before the dispatch of `C`.
`close` resolves it
(`Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`),
and with the resolve listener it initializes at once. **Late**: `C`
comes first, and `close` makes a new resolved cell with no listener
(`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`).
A later call returns it, and its first `then`, with or without a
resolve callback, initializes it
(`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
lines 333–335). A cell that a call reserved before `C` with no resolve
listener, also one with only reject-only `then` calls, is resolved with
no resolve listener at `C`. Its next `then` initializes it, as in the
late branch.

**Initialization.** In both branches `initializeModelChunk` parses the
terminal cell
(`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
Its member `value` is `"$U"`, a reference
(`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`).
`getOutlinedModel` reads chunk `U` with `parseInt(…, 16)` and, because
chunk `U` is resolved, initializes it at once
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
lines 2672 and 2696–2697). In the early branch the initialization is
the dispatch of `C`, which comes after the writer row and after every
return pair. In the late branch it is the first `then`, which comes
after the dispatch of `C`. So, in both branches,
chunk `U` is resolved and each chunk `uj` is initialized at this read.
The initialization of chunk `U` is that of LLP 0149 B4: `JSON.parse`
gives a new plain object `o` with the keys of `r` in creation order;
`reviveModel` keeps each scalar member, and reads each member
`"$" + hex(uj)` from the initialized chunk `uj` as its string
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
No dependency is pending, so chunk `U` becomes initialized with `o`,
and the terminal cell becomes `{done: true, value: o}`. So premise S3
of [LLP 0141](0141-flight-observation-service.explainer.md) for the
terminal cell is derived.

**Dependency.** Chunk `U` is read only inside the initialization of the
terminal cell, and each chunk `uj` only inside the initialization of
chunk `U`. So chunk `U` is initialized exactly when the terminal cell
is. Without a `then` on the cell of ordinal `M + 1`, chunk `U` stays
resolved and `o` is not made. A call alone does not make it.

**Cross-cell identity.** `o` is made by the parse of chunk `U`. Each
record cell object `oi` is made by the parse of its own item cell
(LLP 0151 B4). So `o` is a new object, and `o ≠ oi` for each `i`, also
when `r` and `yi` have equal contents. This holds in every order of
calls and `then` attachments. The order in which the objects are made
does not follow from the order of the calls. A cell initializes at the
row that resolves it when it has a resolve listener, and otherwise at
its first `then` after that row. So a program that makes all `M + 1` calls first and attaches a
`then` to the terminal cell before the other cells, after `C`, makes `o`
before each `oi` that is still resolved. Each record cell object is made
before `o` only when each call attaches a `then` with a resolve callback
at once, as in
the consumer program of the models (B9, `TerminalLast`), or when the
program attaches every item `then` before the terminal `then`. The
terminal cell and chunk `U` hold the same `o`. Its observation is that
of LLP 0149 B4: `o` is the observation of `r` in the ordinary data
graph of
[LLP 0107](0107-flight-ordinary-certificate.explainer.md), which does not
compare object identity across the wire.

**EOF.** The EOF sweep errors only pending chunks and open controllers
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
Chunk `U` is resolved or initialized, each chunk `uj` is initialized and
the stream controller is closed. So a terminal cell first read after EOF
still gives `{done: true, value: o}`.

### B5: Submission, completion, close and dispatch

TLA tree/l4/flight-wire/FlightRecordReturnDemand.tla#QJobsWhole
TLA tree/l4/flight-wire/FlightRecordReturnDemand.tla#QCloseOrder

**Cuts.** By LLP 0146 B2–B4 for the block of B3, the whole block is
queued before a flush submits its first pair. A `false` sample after a
return pair or after the writer row is a pressure cut, and no close
falls inside the block. LLP 0149 B6 gives the local write conditions of
each entry. The cuts of the item blocks are those of LLP 0151 B5 and
B6.

**Four events.** The four events of LLP 0152 B5 stay apart: the C
submission, which brings the debt to zero
(`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`);
the server completion in the same flush
(`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`);
the actual close, which needs the destination and which a `false`
result in that flush postpones until `drain` and `startFlowing`
(`Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`);
and the client dispatch of `C`, which the pinned source does not order
with the actual close. The done job adds `p` pairs before the writer
row. Each one carries its own units, so the stop unit is still the last
unit owed when `s:C` is submitted. B4 uses only the dispatch of `C` and
the terminal call. It does not use the server completion or the actual
close.

**Service.** Under the healthy writable and service premises of
LLP 0135, as in LLP 0152 B5, a later `drain` resumes after each
pressure cut. So the writable closes after the C submission, and the
reader receives every accepted byte and then EOF.

### B6: The checked link from the block runs to the certificate

TLA tree/l4/flight-wire/FlightRecordReturnDemand.tla#QRefines
TLA tree/l4/flight-wire/FlightRecordReturnDemand.tla#QMWriterReady
TLA tree/l4/flight-wire/FlightRecordReturnDemand.tla#QMDefsReady
TLA tree/l4/flight-wire/FlightRecordReturnDemand.tla#QMCellIdentity
TLA tree/l4/flight-wire/FlightRecordReturnDemand.tla#QMDoneCell

**Certificate.** `FlightRecordReturnCertificate` extends the certificate
of LLP 0151 B9 with the done job of B3 and the client of B4. `QReturn`
writes the dedupe entry of `r`, reserves `nid` for the writer and
`nid + 1, …, nid + RetP` for the return pairs, adds `1 + 2 RetP` units
and queues the pairs, the writer row (kind `W`, refers to the pair IDs)
and `C` (refers to `nid`). The client keeps the return definition chunks
`xch`, the writer chunk `wch`, the IDs that chunk `U` refers to, and the
object `tval` of chunk `U`. `ReadRT` initializes a return definition.
`ReadW` resolves chunk `U`. The early branch of `ReadC` and the terminal
call `QDemandDone` initialize it: it reads each definition that it
refers to and makes one new object. If chunk `U` does not exist then,
it becomes `"missing"`. Here `closed` is the server completion.

**Concrete.** `FlightRecordReturnDemand` extends the loop model of
LLP 0143 B8 with the entries of LLP 0151 B11, then the `RetP` return
pairs, the writer row and `C`, all derived from `NItems`, `Recs` and
`RetP`. The blocks and the done job are each atomic: while a job has
pushed a strict prefix of its entries, only a push or a client read can
run. The client and the consumer are those of LLP 0152 B6, with the
return definition entries and the object of chunk `U`. The loop model
has the actual close, as in LLP 0152 B6. A row that resolves a reserved
cell initializes it only when the cell has a resolve listener. The
consumer of `DSpec` reserves each cell with its listener, so in `DSpec`
this is every reserved cell. `SplitSpec` replaces the consumer with a
split one: `SCall` reserves a cell with no listener or returns the
written cell, and `SThen` is a later `then` on any called cell, in any
order: the first one with a resolve callback on a pending cell, or the
first one on a resolved cell. An earlier reject-only `then` is a
stutter, so `SThen` is not necessarily the first `then` call. B11
links `SplitSpec` to a split certificate. The constant `RetText` is
`FALSE` here. LLP 0154 sets it.

**Mapping.** As in LLP 0152 B6, with these changes. A return pair maps
to the certificate row `T` at `U + j` with the job `NItems + 1`. The
writer row maps to `W` at `U` with the return IDs. While the done job
has pushed a strict prefix, the certificate has not run `QReturn`. The
dedupe map maps to `{0}`, and to `{0, NItems + 1}` after the done job.
`xch` maps from the return definition entries that the client has read,
and `tval` from the concrete object of chunk `U`.

**Checked.** `QRefines` is `QD!QSpec`. `QMWriterReady`, `QMDefsReady`,
`QMCellIdentity` and `QMDoneCell` are the certificate invariants under
the mapping, on every reachable state. `QJobsWhole` and `QCloseOrder`
are properties of the concrete model. The direction is from the
concrete model to the certificate, as in LLP 0151 B11.

### B7: Demand, service and completion

TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QTerminates

The return adds no demand. Chunk `U` and the return definition chunks
are read only inside the initialization of the terminal cell (B4), and
they never have a listener. Demand and service are the separate premises
of LLP 0151 B12. A demanded ordinal is a call with its `then`. With
service and demand through ordinal `M + 1`, the observed iterator gives
the items of LLP 0151 B8 in order and then `{done: true, value: o}`.
The root record has field `h` equal to `null`. Without a `then` on the
cell of ordinal `M + 1`, `o` is not made, and complete receipt or EOF
does not change that. A call past `M + 1` gets done with value
`undefined`, reads no chunk and makes no object beside its result
object ([LLP 0155](0155-flight-iterator-surplus-next.explainer.md) B5–B6, in source prose). The models have no such
call (LLP 0151 B13). The client hint dispatches are `Hcert` of
[LLP 0144](0144-flight-generator-hints.explainer.md) B3, once each and
in order.

`QTerminates` states that, with service and demand through the terminal
ordinal, the debt reaches zero, every row is read, and every item cell,
the terminal cell, chunk `U` and every return definition are
initialized. `QDrained` states that, under service with no fairness of
the terminal call, every row is read, every return definition is
initialized, and chunk `U` is resolved, or initialized if the terminal
call has run. That call can still run there, so `QDrained` does not
state that chunk `U` waits. With no terminal call chunk `U` stays
resolved (B4).

### B8: Empty predecessor, erasure and delay

Prose-only. **Empty predecessor.** In `W0` the entry after an empty text
item is a text pair, pair 1 of an item block (LLP 0151 B7), or, when the
empty text item is the last item, the first entry of the done job. For
`p ≥ 1` that entry is the return pair at `U + 1`. Its header starts with
a hex digit and has at least seven bytes, so its first byte is never its
last byte, and it is a length row with a nonempty body (LLP 0149 B7).
For `p = 0` it is the writer row, a newline row whose body is at least
`{}` (LLP 0147 B6). In both cases it is the successor that LLP 0143 B6
item 1 needs.

**Erasure.** The hint paths do not read or write `nextChunkId` or
`pendingChunks` (LLP 0143 B3, LLP 0144 B4), and they write no dedupe
entry at `r`. So `U`, the IDs `U + j`, the lengths, the writer row and
the payload of `s:C` are those of the run of `R0`. With the hint rows
erased the accepted word is `W0`.

**Delay.** After a hint stop, a hint row can fall between two entries of
the done job on the wire, and `s:C` can be submitted while a hint row is
still queued (LLP 0146 B5). This changes host write results and the
timing of hint dispatches, not the regular word.

### B9: Source explanation and finite regressions

<a id="b9-proof-and-finite-regressions"></a>

Prose-only. **Induction.** B2–B8 argue in prose for finite `M`, `N ≥ 1`,
`pi ≥ 1`, `m ≥ 0` and `p ≥ 0`, under the bounds and premises of B1. The argument uses the producer and decoder
induction of LLP 0151 B3 and B4, extended with the done job of B3
in this LLP.
At the recorded bounds, the general argument is prose evidence. Model-checking
evidence covers only the recorded profiles. A broader checked claim
needs a cutoff, and finite acceptance without one needs an explicit
checked-bound ruling for that bound.

**Finite regressions.** `pnpm check` runs the tree cfgs of two models:

- `FlightRecordReturnCertificate`: an empty text, a record with two
  fields, an empty text and a record with one field, and a return with
  two long fields, so `U = 5` and the return IDs are 6 and 7. It checks
  `QIdsMonotone`, `QReturnRefs`, `QWriterReady`, `QDefsReady`,
  `QCellIdentity`, `QDebit` and `QDoneCell`, and, under fairness of the
  terminal call, `QTerminates`.
- `FlightRecordReturnDemand`: a record with one field, an empty text,
  the return pair at ID 4, the writer row at `U = 3` and `C`, one hint
  call and a consumer that calls `next()` three times. It checks
  `QJobsWhole`, `QCloseOrder`, `QMWriterReady`, `QMDefsReady`,
  `QMCellIdentity`, `QMDoneCell` and `QRefines`.

`record-return.mutants.mjs` has eighteen named faults for this LLP, and
five for LLP 0154 on the alternate cfgs. Certificate: a
return pair at the writer ID and no dedupe entry for `r`
(`QIdsMonotone`); a writer row that refers to `U` itself
(`QReturnRefs`); the return pairs pushed after `C` (`QDefsReady`); a
done job that adds one unit for each return pair (`QDebit`); an early terminal cell that does
not read chunk `U`, and chunk `U` initialized at the writer row
(`QWriterReady`); a terminal object equal to the last object made
(`QCellIdentity`); a terminal call before `C` that gives the done result
at once (`QDoneCell`); and a client that never reads a return pair
(`QTerminates`). Concrete: the done job without its atomic push, and
with the writer row and `C` outside it (`QJobsWhole`); a close when the
debt is zero without the destination (`QCloseOrder`); an early terminal
cell that does not read chunk `U` (`QMWriterReady`); a client that drops
a return definition (`QMDefsReady`); a terminal object equal to the last
object made (`QMCellIdentity`); a reserved terminal cell left resolved
at `C` (`QMDoneCell`); and chunk `U` initialized at the writer row
(`QRefines`).

`pnpm flight record-return -- <new-report-dir> record` runs:

- the certificate on nine profiles (the tree, the tree items with a
  return of scalar fields only and with one long field, three adjacent
  records, a record first with texts between, one record after a text,
  records of three and two fields with three long return fields, and
  one record alone with zero and with one long return field) with
  `OwnRefs`, `Reservation` and the seven invariants above; `Completes`
  and `QTerminates` with the terminal call, and `Drained` and `QDrained`
  without demand; a control where `QTerminates` fails without fairness
  of the terminal call; and five witnesses;
- the concrete model in eleven runs (the tree at `Want = 3`, 2 and 0, a
  return of scalar fields only, a return with two long fields, a text
  then a record, two records with a text between at `U = 5`, an
  accepting writable with a direct return content and a direct writer
  row, a direct return content, a direct `C`, and a generator call)
  with the safety properties of LLP 0143, `QJobsWhole`, `QCloseOrder`,
  `Refines`, `QRefines` and nine certificate invariants under the
  mapping. `TerminalLast` compares modeled allocation numbers when the
  terminal object exists. Every item cell then has a smaller number,
  with zero denoting no object. This ordering check uses the consumer
  program of `DSpec`, which attaches a resolve listener in the call (B4);
- fourteen witnesses on the concrete model: the C submission with the
  writable open and the destination cleared; the client dispatch of `C`
  in that state, also with the terminal cell initialized at `C`; the
  actual close before the dispatch of `C`, also with a reserved terminal
  cell; a resolved and a late terminal cell; the terminal object beside
  a record cell object; a closed run with every row
  read and chunk `U` resolved; a closed run with every cell and chunk
  `U` initialized; pressure cuts after the return pair and after the
  writer row; and, with seven hint calls, a hint row between the return
  pair and the writer row and hint rows between an empty text row and
  the return pair;
- completion on the tree profile under `Service` and `Demand` at
  `Want = 3`: `QMTerminates`, `QMDrained`, `QMProducerFair`,
  `QMDoneFair` and `Completes` of LLP 0143. Controls: `Want = 2`,
  `Service` alone and `Demand` alone each fail `QMTerminates`.
  `Service` with `Want = 0` keeps `QMDrained`, `QMProducerFair` and
  `Completes`;
- `FlightHintResplit` with a return pair after two empty text rows, and
  after one empty text row with three 1-byte hints;
- the split consumer `SplitSpec` on the tree profile and on two records
  with a text between: `QMCellIdentity` and `QMDefsReady` hold, and on
  the tree profile `TerminalLast` fails. In its counterexample the
  terminal object is made before a record cell object. So
  `TerminalLast` is checked only for `DSpec`. B11 lists the split
  certificate runs.

**Limits.** A pass shows only that these finite profiles satisfy the
rules. The largest model ID is 10, and no model encodes an ID as hex
text: the hex IDs rest on the cited source, not on a check. The
field values, keys, `r`, `o` and the JSON text are not modelled: the
terminal value is the prose of B4, and objects are counted, not built.
The number of scalar fields does not change any modelled step. A
listener is a flag. The concrete IDs, the dedupe map and the mapping
come from the derivation, not from source. The certificate `closed` is
the server completion. EOF is not a model step. The witnesses are states
of finite models, not reachability in admitted runs. This is not
unbounded and not a TLAPS proof, and it supplies no justified bound.

### B10: Gaps

Prose-only. Each of these stays open:

- a return that is a yielded record, that holds a yielded record or
  another object, or that an earlier value holds: the dedupe read at
  line 5040 can then return an earlier reference, which this LLP does
  not derive;
- nested records or arrays, in the return or in a yield, and every
  repeated or cyclic record of LLP 0151 B10;
- every return whose walk can reserve another kind of ID, suspend or
  run user code. A long text return beside record yields is
  [LLP 0154](0154-flight-iterator-record-yields-long-text-return.explainer.md);
- calls past the terminal ordinal and the loop of `close` over extra
  reservations in the models, which stay bounded through `M + 1`
  (LLP 0151 B13). LLP 0155 gives them in source prose, and LLP 0155
  B14 projects its record and text compositions, which make them, onto
  the split certificate of B11;
- listener delivery order beyond LLP 0141 B9. B11 checks
  the split consumer for refinement, readiness, identity and completion
  under explicit obligations. It does not model callback delivery: a
  resolve listener is a flag, and no callback is called in the models.
  [LLP 0160](0160-flight-iterator-callback-delivery.explainer.md) B8 reads the flag as the eager grant and explains the proposed
  delivery correspondence. General callback delivery remains open;
- the other gaps of LLP 0149 B10, LLP 0151 B10 and LLP 0152 B10.

### B11: The split consumer

TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SReservation
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SDoneCell
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SWriterReady
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SDefsReady
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SCellIdentity
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#STerminates
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SListenerLaw
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSRefines
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSMReservation
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSMDoneCell
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSMWriterReady
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSMDefsReady
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSMCellIdentity

**Consumer.** A program calls `next()` for ordinals `1, …, M + 1` in
order. It can attach a `then` to each returned cell later, in any
order, also the terminal cell before an item cell. B4 gives the two
steps. A call reserves a pending cell with no listener, or returns the
written cell. A `then` with a resolve callback on a pending cell adds a
resolve listener. The first `then` on a resolved cell initializes it,
with or without a resolve callback. A `then` with only a reject
callback on a pending cell adds no resolve listener. A row that
resolves a reserved cell initializes it at once only when it has a
resolve listener. These are the rules of the production client of B4.
It does not run the `__DEV__` wrapper of lines 344–364. A development
client is not covered.

**Certificate.** `FlightRecordReturnSplitCertificate` extends the
certificate of B6. The producer and the transport do not change.
`SDemand` and `SDemandDone` are the calls. `SAttach(c)` and
`SAttachDone` are the `then` attachments: on a pending cell with no
resolve listener they set the flag, and on a resolved cell they
initialize it. `SReadY` and `SReadC` initialize a reserved cell at its
row only when the flag is set. A reject-only `then` on a pending cell,
a second `then` on a marked cell and a `then` on an initialized cell
change no modelled variable, so they are stutters. So an attachment
step is the first `then` that changes the cell: the first one with a
resolve callback on a pending cell, or the first one of any kind on a
resolved cell. It is not necessarily the first `then` call on that
cell. `SListenerLaw` states the rule of the rows as a step property: a
reserved record cell leaves pending only in the step that reads the `Y`
row of its own item at the write index, and the reserved terminal cell
only in the step that reads `C`. It is then initialized exactly when it
has the flag.

**Mapping.** `FlightRecordReturnSplitDemand` maps `SplitSpec` of B6 by
the mapping of B6. `SCall` maps to `SDemand` or `SDemandDone`, and
`SThen(c)` to `SAttach(c)` or `SAttachDone`. Like the attachment steps,
`SThen(c)` is the first `then` that changes the cell, not necessarily
the first `then` call. Each other concrete step
maps as in B6, and a step that changes no mapped variable is a stutter.
`QSRefines` is the refinement. The five `QSM` invariants are the
certificate invariants under the mapping. B13 gives a prose argument for `QSRefines` across
the admitted profiles. The runs of this section are finite.

**Readiness and identity.** `SReservation` constrains the cell buffer
and its states across orders of calls, rows and attachments,
including that a written record cell with a resolve listener is
initialized. The row and attachment actions keep an unmarked record
cell resolved from its row until a `then`. A terminal call before `C`
reserves a pending cell. At `C` it initializes with a resolve listener
and otherwise becomes resolved
until a `then` (`SDoneCell`); chunk `U` is initialized exactly when the
terminal cell is, after the return definitions (`SWriterReady`,
`SDefsReady`); and `o` is new and differs from each `oi`
(`SCellIdentity`). The order of `o` and the `oi` is not fixed, so
`TerminalLast` of B9 is checked only for `DSpec`.

**Obligations.** Three separate weak fairness obligations. Transport:
the producer, the flush and the client reads. Calls: every `next()`
through ordinal `M + 1`. Attachments: weak fairness for each cell’s
state-changing attachment. A pending cell needs a resolve callback to
mark it. A resolved cell initializes on a `then` with or without a
resolve callback. A reject-only `then` while pending leaves that
attachment obligation outstanding.
`STerminates` is `QTerminates` under all three. Without any one of them
it fails. `SDrained` is `QDrained` under transport alone: the
demand-free completion, with no call or attachment assumed. `QSMFair`
and `QSMTransport` state that the concrete obligations map to those of
the certificate. The models do not deliver callbacks. They state which
cells are initialized, not when a callback runs.

**Checks.** `pnpm check` runs the split certificate on the tree profile
of B9 with the five invariants, `SListenerLaw` and `STerminates` under
all three obligations, and the concrete split model on the tree profile
with `QSRefines` and the five `QSM` invariants. Both are run again on
the alternate cfgs of LLP 0154. `record-return.mutants.mjs` has
twenty-one split faults. Certificate: a yield row that ignores the resolve listener
(`SReservation`); a `then` on the resolved terminal cell that only sets
the flag (`SDoneCell`); a `then` on the resolved terminal cell that
does not read chunk `U` (`SWriterReady`, also on the alternate cfg); a
client that drops a return definition (`SDefsReady`); a `then` that
reuses the last object (`SCellIdentity`); a `then` that leaves a
resolved record cell resolved (`STerminates`); a close that initializes
a reserved terminal cell with no resolve listener (`SListenerLaw`, also
on the alternate cfg); a close that leaves a reserved terminal cell
with a resolve listener resolved, and a yield row that initializes a
reserved record cell with no resolve listener (`SListenerLaw`). These
three pass every state invariant of the certificate, so only
`SListenerLaw` catches them. Two more faults resolve a reserved cell
before its row: a `then` on a reserved record cell, and a `then` on the
reserved terminal cell (`SListenerLaw`). Each also breaks
`SReservation` or `SDoneCell` after the step, and its fault run checks
only `SListenerLaw`. Both passed the earlier `ListenerStep`, which did
not name the row, on the full state graph of the tree profile.
Concrete: a call that
attaches a resolve listener (`QSRefines`, also on the alternate cfg); a
client close that initializes a reserved terminal cell with no resolve
listener (`QSRefines`);
a yield row that ignores the resolve listener (`QSMReservation`); a
reserved terminal cell with a resolve listener left resolved at `C`
(`QSMDoneCell`); a terminal `then` that does not read chunk `U`
(`QSMWriterReady`); a client that drops a return definition
(`QSMDefsReady`); and a `then` that reuses the last object
(`QSMCellIdentity`). The `record` section of
the `record-return` Flight case adds the runs listed there:
more certificate profiles, `SDrained`, the controls, witnesses of
out-of-order attachment, split refinement on two records with a text
between (`Want = 4`), and the concrete completion properties
`QSMTerminates`, `QSMFair`, `QSMDrained` and `QSMTransport`, with controls.
B12 and B13 explain the proposed extensions for certificate safety,
`SListenerLaw` and `QSRefines`.
Checked credit is limited to the listed runs and the R-109 profiles.

The two-record refinement run uses `CacheSpec` and the corresponding
`CacheRefines` and five cached invariants. The initial cache is the
`QS` image. A step reuses the producer image only if `reg`, `Out` and
`closed` are unchanged, and the client image only if its inputs are
unchanged. Each image therefore equals the corresponding `QS` image
after every step. Erasing the cache recovers `SplitSpec`, and each
`SplitSpec` run can be extended by storing those image values.

**Limits.** As in B9. A listener is a flag. Callback delivery and
listener order are not modelled. Calls past `M + 1` are not modelled
here. LLP 0155 B14 maps the surplus compositions of LLP 0155 B11 and
B12, which make them, to this certificate.
The listener rules are those of the production client only. The checks
of this section are finite. B12 explains the certificate invariants,
B13 explains `QSRefines`, and B14 explains the completion conditions.
[R-109](0090-flight.explainer.md#r-109) records the configured checks.
The extension to every admitted profile remains open.

### B12: Induction for the split certificate

TLA tree/l4/flight-wire/FlightRecordReturnSplitInduction.tla#SInd
TLA tree/l4/flight-wire/FlightRecordReturnSplitInduction.tla#SIndListenerLaw

The general B12–B14 arguments are prose evidence beyond the checked profiles.
The checks cover the profiles each section lists.

**Open every-size claim.** The case analysis explains how preservation of
`SInd` and `ListenerStep` could extend `SReservation`, `SDoneCell`,
`SWriterReady`, `SDefsReady`, `SCellIdentity` and `SListenerLaw` to
arbitrary admitted record and text profiles with demand through `M + 1`.
B4 and B11 explain the source correspondence. The fixed certificate
profiles check the split invariants and `SListenerLaw`, and the fixed
one-step profiles check `SInd` and `SIndListenerLaw` over their finite
domains, including unreachable states, under
[R-109](0090-flight.explainer.md#r-109).

**The invariant.** `SInd` is the conjunction of the type of the client
state, six auxiliary invariants and the five split invariants. Here
`Word(a)` is the sequence of rows that the first `a − 1` jobs push:
`X` and `M0`, then for each item `i` in order its job (the `P(i)` pairs
of a record and its `Y` row, or one `V` row), then the return block
(the `RetP` return pairs, `W` and `C`).

- A1 `AuxWord`: `wire ∘ q = Word(it)`, `nid` and `dd` are those of
  `QIdsMonotone`, `debt` is the units of `q` plus the stop unit until
  `C` is pushed, and `closed` is `debt = 0`.
- A2 `AuxChunks`: `chunk[d]` and `xch[d]` are `"init"` exactly when the
  row of `d` is among the first `rd` rows of the wire.
- A3 `AuxWrite`: `wi` is the number of `V` and `Y` rows among the first
  `rd` rows.
- A4 `AuxWrefs`: `wrefs` is `RetIds` once `W` is read, and `{}` before.
- A5 `AuxCell`: a cell `c ≤ wi` has `rec = c` and the definition IDs of
  item `c`; a cell `c > wi` has `rec = 0` and no IDs.
- A6 `AuxObject`: no cell value is above `objs`, and a cell has a value
  exactly when it is an initialized record cell.

**Word lemmas.** These follow from the definition of `Word` by
an induction outline over `a`, with the general claim still open:

- W1: the IDs of the item pairs are `2, …, 1 + PTotal`, in push order,
  each once. The return pairs have the IDs `U + 1, …, U + RetP`, which
  are above `MaxId`.
- W2: the `j`-th `V` or `Y` row has the job `j`. A record `Y` row
  refers to exactly the IDs of the pairs of its own job, and these
  pairs come before it.
- W3: every `V` and `Y` row comes before the return pairs, every return
  pair comes before `W`, and `W` comes before `C`, which is last.

The wire is a prefix of `Word(it)` (A1), and the client reads the wire
in order. So, with A2 and A3: the `Y` row of the next cell `wi + 1`
reads ready IDs; when `C` is read, `wi = NItems` and `W` is read; when
`W` is read, every return pair is read.

**Base.** In `QInit`, `it = 1`, `q = Word(1)`, `debt = 3`, which is the
two queued units and the stop unit, and `closed` is false. No row is
read, every chunk is `"none"`, `wi = 0`, `wrefs = {}` and there is no
cell. `ri = 0`, the terminal cell does not exist, `wch = "none"`,
`objs = tval = 0` and `bad` is false. So each clause of the five split
invariants holds at once.

**Steps.** Each case assumes `SInd` and shows it after the step. The
client state depends only on the first `rd` rows, which a producer step
does not change.

- `QYield` appends the job of item `it` to `q`, so A1 holds with
  `it + 1`, because `PBefore(it + 1) = PBefore(it) + P(it)`. The debt
  grows by the units of the job. It stays positive, so `closed` stays
  false. `it ∉ dd` holds, because `dd = {0}`.
- `QReturn` appends the return block. `nid = U`, so the pair IDs and
  the refs of `W` are those of `Word`. The two units of `W` and `C`
  replace the stop unit, so the debt grows by `1 + 2·RetP`. `dd`
  becomes `RetDd`.
- `QFlush` moves a nonempty prefix of `q` to the wire. `wire ∘ q` does
  not change. The debt loses the units of the prefix, and `closed`
  becomes `debt = 0`, as A1 requires.
- A read of an item pair: its ID is in `2 … MaxId` and was not read
  before (W1, A2). So `bad` stays false, and A2 holds for `rd + 1`.
- A read of a `V` row: it is for cell `wi + 1` (W2, A3). A reserved
  cell `wi + 1` is pending (`SReservation`) and becomes initialized;
  otherwise a new initialized cell with no listener comes after the
  other cells. A text cell has no value (A6). `SReservation` holds with
  `wi + 1`.
- `ReadRT`: the ID is in `RetIds` and was not read before (W1, A2).
- `ReadW`: every return pair is read (W3). Before, `W` was not read, so
  `wch = "none"`, the terminal cell is not initialized and `tval = 0`.
  After, `wch = "resolved"` and `wrefs = RetIds` (A4).
- `SReadY`: the row is for record cell `c = wi + 1`, refers to
  `CellRefs(c)` and its pairs are read (W2, A2), so `bad` stays false.
  A pending cell with a listener initializes to the value `objs + 1`.
  Each value is at most `objs` (A6, `SCellIdentity`), so the value is
  new. A pending cell with no listener, or a new cell, is resolved. A
  new cell has `c > ri`: then `Len(cells) = wi < NItems`, and
  `Len(cells)` is at least `ItemRi`, so `ri ≤ wi`.
- `SReadC`: every cell row and `W` are read (W3), so `wi = NItems` and
  `wch ≠ "none"`. With `ri ≤ NItems` the terminal cell was `"none"` and
  becomes resolved. With `ri = NItems + 1` it was pending. With a
  listener it initializes and reads chunk `U`. Then `wch = "resolved"`,
  because the terminal cell was not initialized and `wch` is not
  `"missing"`. Every ID in `wrefs` is a return ID with an initialized
  chunk (A4, `SWriterReady`), so `bad` stays false. A record return
  makes the new value `objs + 1`. With no listener the cell is
  resolved.
- `SDemand`: if cell `ri + 1` exists, it is written, because
  `Len(cells)` is the larger of `wi` and `ri`. It does not change, and
  its clauses for `c ≤ ri` are weaker. Otherwise a pending cell with no
  listener and no row is appended at `ri + 1 > wi`.
- `SDemandDone`: a terminal cell that does not exist becomes pending
  with no listener. A resolved one stays resolved. `ItemRi` stays
  `NItems`.
- `SAttach(c)`: a pending cell has `c > wi`, and no clause limits its
  listener flag. A resolved cell is a written record cell (text cells
  are initialized at their row). It initializes to the new value
  `objs + 1`, and its IDs `CellRefs(c)` (A5) are ready, because its `Y`
  row was read (W2, A2).
- `SAttachDone`: a pending terminal cell gets the flag, which
  `SDoneCell` allows before `C`. A resolved terminal cell initializes
  as in `SReadC`, and its flag stays false.

**Listener law.** Only `SReadY` and `SReadC` change the state of a
pending record cell or of a pending terminal cell, and each initializes
it exactly when it has the flag. `SAttach` and `SAttachDone` only set
the flag of a pending cell. A `V` row changes only text cells (W2).
`SReadY` reads the `Y` row at `rd + 1` and changes only the cell
`wi + 1`. By W2 and A3 that row is the `(wi + 1)`-th cell row, so its
job is `wi + 1`, which is the item of the cell. `SReadC` reads `C`. So
each exit from pending is at the row of the cell, as `ListenerStep`
requires.

**Auxiliary invariants are needed.** The five split invariants alone
are not inductive. Each of A2, A3, A4 and the bound of A6 is used in
the steps above. `pnpm check` drops each of them in turn from the step
check, and `SInd` then fails after one step. In scratch runs at three
items with one record of two fields, the first conjunct to fail was
`SDefsReady` for A2, A3 and A4, and `SCellIdentity` for the bound of
A6. A5 is used in `SAttach`. A control that drops A5 did not finish on
the profile of the step check in the memory of one run. On two records
of one field each and a return of scalar fields only (`NItems = 2`,
`Recs = {101, 201}`, `RetP = 0`) the step check without A5 fails
`SDefsReady`. From 1,313,680 initial states it finds a resolved record
cell with the wrong refs that a `then` initializes with `bad` set,
after 1,841,268 distinct states and about 100 s. An audit run found
this control first. The `record` section of the script runs it as
`split-ind-no-cell-frame`. It is not in `pnpm check`.

**Checks.** `pnpm check` runs `FlightRecordReturnSplitInduction.cfg`:
three items, a record with one field, a text and a record with two
fields, with one long return field. It checks `SInd` and
`SIndListenerLaw`, the step rule of `SListenerLaw`, on one step from
43,490 initial states. The alternate cfg is the same profile with
`RetText`. The five controls of the paragraph above are faults in
`record-return.mutants.mjs`, one of them on the alternate cfg. One more
fault, a close that initializes a reserved terminal cell with no
resolve listener, fails `SIndListenerLaw` on the step, and so does a
`then` that resolves a reserved record cell before its row. The
`record` section of the `record-return` Flight case runs the
step check, and `SInd` and `SIndListenerLaw` on the reachable states,
on the four profiles of B11, and the control of A5. The `text`
section runs them on the text profile of LLP 0154.

**Limits.** B12 explains certificate safety. B13 describes the proposed transfer to concrete `SplitSpec`. It says nothing about
`STerminates`, `SDrained` or other liveness. B14 gives a prose argument for these. B13 covers no
call past `M + 1` and no repeated, aliased, nested or cyclic record,
and it does not model callback delivery. It gives no cutoff: it
does not claim that a check at one size represents another size.

### B13: Induction from the concrete split model to the certificate

TLA tree/l4/flight-wire/FlightRecordReturnSplitRelation.tla#SRel

**Open every-size claim.** The case analysis explains the proposed
`QSRefines` mapping and the transport of the five `QSM` invariants and
`ListenerStep` through `QS`. [R-108](0090-flight.explainer.md#r-108)
records the configured split-demand checks, and
[R-109](0090-flight.explainer.md#r-109) records the fixed `SRel` check.

The following case analysis explains the candidate extension. The general claim remains open. It uses only the
definitions and the `ASSUME` clauses. It uses no checked property of
LLP 0143 or of B6 as a premise.

**Names.** `N` is the number of regular entries that some flush has
submitted: `Len(RIds(wire ∘ sub))`. `m = Len(dec)` is the number of
regular entries that the client has read. A block is one hint chunk,
or `Chunks(k)` of one regular entry `k`. `EntryWord(a, b)` is
`Chunks(a) ∘ … ∘ Chunks(b)`. The concrete step that pushes the last
entry of a job completes the job. The other pushes of a job are inside
the job.

**The relation.** `SRel` has three groups.

- R1, the transport: `wire` and `sub` are words of blocks; the regular
  entries of `wire ∘ sub` are `1, …, N` in order; `N ≤ reg` and
  `rq = EntryWord(N + 1, reg)`; with no running flush `sub` is empty;
  `closed` implies `N = Done`; inside a record job no entry of that job
  is submitted (`N < JobStart[1]`), and inside the done job no return
  entry is (`N < RetStart`).
- R2, the read point: `rd` ends a block of `wire`, and
  `dec = RIds(SubSeq(wire, 1, rd))`. So `dec = ⟨1, …, m⟩` and
  `m ≤ N`.
- R3, the client: `cw` is the number of items whose last entry is at
  most `m`, plus one when `Done ≤ m`; `cr ≤ Want`;
  `Len(cl) = max(cw, cr)`; a cell `c ≤ cw` has the row `ELast(c)`
  (or `Done` for `c = NItems + 1`); a cell `c > cw` has row `0`, is
  pending and has no value; `wst ≠ "missing"`, and `wst = "none"`
  exactly when `m < Writer`.

**Layout lemmas.** These follow from the definitions of `EStart`,
`ItemWidth`, `DefId`, `CRow` and `Chunks`, using the proposed item-index induction. The extension beyond
the configured profiles remains open.

- L1: the spans of the items are consecutive from entry 3. A text item
  `a` is the one entry `EStart(a) = ELast(a)`, in `RPair`. A record `a`
  has `P(a) ≥ 1` definition entries in `RPair` and then the owner
  `ELast(a)`, not in `RPair`. Then come the `RetP` return entries in
  `RPair`, `Writer` and `Done = NReg`. Entries 1 and 2 are not in
  `RPair`.
- L2: the item definition entries up to `ELast(a)` number
  `PBefore(a + 1)`. So the `j`-th definition entry of record `a` has
  `DefId = 2 + PBefore(a) + j − 1`, and `DefId` is one-to-one from the
  item definition entries onto `2 … MaxId`. `RetId` is one-to-one from
  the return entries onto `RetIds`, which are above `MaxId`.
- L3: `CRow(k).u = Len(Chunks(k))` for each entry `k ≤ Done`.
- L4: `CRows(⟨EStart(a), …, ELast(a)⟩)` is the job that `Yield` pushes
  for item `a` with `nid = 2 + PBefore(a)`: `Pairs(a, nid)` and the `Y`
  row with `Ids(a, nid)`, or one `V` row. `CRows(⟨RetStart, …, Done⟩)`
  is the block that `QReturn` pushes with `nid = U` and `it = RObj`.
- L5: for an owner `k` of record `a`, `CRow(k).refs` is
  `{DefId(n) : n ∈ OwnDefs(k)}`. With L2, `Ready(CRow(k).refs)` under
  `DChunk` holds exactly when `OwnDefs(k) ⊆ chk`, which is
  `ReadyC(k)`. For a text entry both are true.
- L6: let `YReg` be as in the mapping. Then `N ≤ YReg`. Outside a job,
  `YReg = reg` when `reg ≥ 2`. After the last entry of item `a − 1`,
  `YIt = a` and `YNid = 2 + PBefore(a)`.

**The image.** By R1, `YWire = CRows(⟨1, …, N⟩)`,
`YQ = CRows(⟨N + 1, …, YReg⟩)`, `YDebt` is the units of `YQ` (L3) plus
the stop unit while `YReg < Done`, and `YClosed` holds exactly when
`N = Done`. By R2 the certificate read index is `m`, and the next
certificate row is `CRow(m + 1)`. By R3, `Min(cw, NItems)` is `cw`
before `C` is read, `DCells` and `DDone` show the rows of the cells,
and `DWrefs` is `RetIds` exactly when `wst ≠ "none"`.

**Base.** In `DInit`, `reg = 0`, so `YReg = 2`. `YIt = 1`, `YNid = 2`,
`YDd = {0}`, `YQ` is the `X` and `M0` rows, `YDebt = 3`, `YWire` is
empty and `YClosed` is false. The client is empty, `alloc = 0`,
`cbad` is false and `wst = "none"`. This is `QInit`. `SRel` holds:
every word is empty, `N = m = cw = cr = 0`, and `m < Writer`.

**Producer and transport steps.** A step inside a job can only be
`Push` or `Read` (`JobNext`).

- `StartRender`, `Call`, `Pipe`, `Drain`, `HintDone` and `RegDone`
  change no mapped variable. They keep `SRel`: `sub` changes only at
  `Begin`, `HintEntry`, `RegEntry` and `End`.
- `RootRow` takes `reg` from 0 to 1 or from 1 to 2 (`NRoot = 2`).
  `YReg` stays 2, so this is a stutter. `rq` gains `Chunks(reg + 1)`.
- `Push` inside a job, or into a record or done job, does not change
  `YReg`, so it is a stutter. `rq` gains one block. R1 holds: when the
  job starts, `N ≤ reg = JobStart[1] − 1`, and no step inside the job
  changes `N`.
- `Push` that completes a job is `QYield` (item `a`) or `QReturn`.
  `N` does not change, and `YReg` grows by the whole job. With L4 and
  L6, `YQ` gains the certificate job, and `YIt`, `YNid`, `YDebt` and
  `YDd` change as the certificate requires. `YIt = a ≤ NItems` and
  `a ∉ {0} = YDd` for a record, or `YIt = NItems + 1` for the return.
  `YWire`, `YClosed` and the client do not change.
- `Begin` needs no running flush, so `sub` is already empty (R1).
- `HintEntry` appends one hint block to `sub`. `RIds` does not change.
  This is a stutter. Hint rows are erased by the mapping.
- `RegEntry` is outside a job. By R1 the head of `rq` is
  `Chunks(N + 1)`, so `Width = Len(Chunks(N + 1))` and the entry moves
  whole. `N + 1 ≤ reg ≤ YReg` (L6). This is `QFlush` with `n = 1`:
  `YQ` is not empty, and `YClosed` is false because `N < Done`. The
  debt loses `CRow(N + 1).u` (L3). The new `YClosed` is `N + 1 = Done`.
  This holds exactly when the new debt is zero, because each entry has
  at least one unit. This step is the C submission when `N + 1 = Done`.
- `End` appends `sub` to `wire`. `wire ∘ sub` does not change, so
  `YWire` and `YQ` do not change. When `End` sets `closed`, `reg = NReg
  = Done` and `rq` is empty, so `N = Done` by R1, and `YClosed` was
  already true. So the actual close is a stutter.
- `Read` of a hint chunk adds to `disp` only. This is a stutter.

**Client read steps.** `Read` of a regular lead chunk: by R1 and R2 the
next block of `wire` is `Chunks(k)` with `k = m + 1 ≤ N`. A header is
followed by its own content, so `dec` gains `k` and not 0, and `rd`
moves past the block. The certificate row is `CRow(k)`, and
`rd < Len(wire)` holds in the image. The cases are by L1:

- `k ≤ 2`: `Absorb` changes nothing. In the certificate this is `Read`
  of `X` or `M0`, which changes only `rd`.
- An item definition: `Read` of a `T` row. `DChunk` gains `DefId(k)`.
  `k ∈ chk` exactly when that chunk was initialized (L2), so `cbad` and
  `bad` change together.
- A text item `a`: `cw = a − 1 < NItems` (R3), so `Min(cw, NItems) = cw`
  and `cw < Len(cl)` exactly when `wi < Len(cells)`. `Read` of the `V`
  row: the cell `a` initializes with `rec = a`; a reserved cell keeps its
  listener, its value 0 and its empty refs.
- An owner of record `a`: `SReadY`. `Waiting` is the certificate guard
  `wi < Len(cells) ∧ cells[wi + 1].lis`. Each branch sets the same state,
  refs (L5), `rec` and value `alloc + 1 = objs + 1`, and `cbad` changes
  as `bad` does (L5).
- A return definition: `ReadRT`. `DXch` gains `RetId(k)`.
- `Writer`: `ReadW`. `wst` becomes `"resolved"` from `"none"`, and
  `DWrefs` becomes `RetIds`.
- `Done`: `SReadC`. Every earlier entry is read, so `cw = NItems` and
  `wst ≠ "none"`. By R3 a cell `NItems + 1` exists only when it is
  reserved and pending, so `Waiting` is `tc.st = "pending" ∧ tc.lis`.
  With it, the cell initializes and `Settle` runs. `Settle` is the same
  in both models, because `wst = "resolved"` implies `DWrefs = RetIds`
  and `RetDefs ⊆ chk` is `∀ d ∈ RetIds : DefReady(d)` (L2). With no
  listener, the cell is resolved with `rec = RObj` and no listener, as a
  new cell when `Len(cl) = NItems`. `cw` becomes `NItems + 1`, and
  `Min(cw, NItems)` stays `NItems`.

In each case R2 and R3 hold after the step: `cw` grows exactly at an
item's last entry and at `Done`, and the cell `cw + 1` gets its row.

**Consumer steps.** They change no variable of the transport.

- `SCall` is the call of ordinal `cr + 1 ≤ Want ≤ NItems + 1`. For
  `cr < NItems` it is `SDemand`: by R3, `cr < Len(cl)` exactly when
  `ri < Len(cells)`, and a new cell is `NoHandler` in the image. For
  `cr = NItems` it is `SDemandDone`: the terminal cell exists exactly
  when `C` was read, and it then does not change; otherwise it is
  appended as pending with no listener. R3 holds with `cr + 1`.
- `SThen(c)` needs `c ≤ cr ≤ Len(cl)`. For `c ≤ NItems` it is
  `SAttach(c)`: `c ≤ ri` and `c ≤ Len(cells)`, and the cases are the
  same. A resolved cell `c` has `c ≤ cw` (R3), so its row is `ELast(c)`
  and not `Done`; its refs and `ReadyC` agree by L5. For
  `c = NItems + 1` it is `SAttachDone`, with `ri = NItems + 1`. Its row
  is `0` or `Done` (R3), so a resolved cell is the branch that runs
  `Settle`. The `OTHER` case is not a step in either model.
- R3 holds: `SThen` changes only the state, the listener and the value
  of one called cell, and only `Settle` changes `wst`, after `C` is read.

**Abstract and derived enablement.** Each case shows that the guard of
the certificate action is true of the image of the state before the
concrete step. That is the actual abstract enablement of a step that
happened. It is not the converse. A certificate action can be enabled
on the image when no concrete step that maps to it is enabled: `QYield`
during a partial job, `QFlush` with no destination or inside a job,
`SDemand` past `Want`. So B13 gives no fairness of the image.

**Kinds of evidence.** As in B12. B4 and B11 give source
correspondence. B13 outlines the proposed induction. The
every-size claim remains open. The bounded checks are separate: `pnpm check` runs
`FlightRecordReturnSplitRelation.cfg` (`SRel` on the 18,180 reachable
states of the tree profile of B11) with one fault, an entry loop that
moves one chunk of a pair (`SRel`). The `record` section of
the `record-return` Flight case runs `SRel` on six profiles
and the `text` section on one. The bounded runs of `QSRefines` are
those of B11. No one-step check from arbitrary `SRel` states was run, because
the concrete state has too many variables for a finite domain in this
iteration.

**Limits.** B13 is a safety result. It does not give `QSMTerminates`,
`QSMFair`, `QSMDrained` or `QSMTransport`. These need a premise that is
not proved: for each certificate action with a fairness obligation,
when that action stays enabled on the image, some concrete step under
`Service`, `SCallsC` or `SHandlersC` eventually maps to it. B14 gives a prose argument for
them without that premise, by eventual disablement on the image. B13
relates two models. It does not relate the concrete
model to the production client or server, which is the prose of B4,
B5 and B11. It covers no call past `M + 1`, no development client and
no callback delivery. It gives no cutoff and no a pass for all arrival orders.

### B14: Liveness of the split certificate and of the concrete split model

TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#STerminates

**Open every-size claim.** Fix an admitted profile, as in B12 and B13, with `RetText`
`FALSE` or `TRUE`. The consumer makes no call past `M + 1`.

1. `STransportSpec` implies `SDrained`.
2. `SFullSpec` implies `STerminates`.
3. `SServiceSpec` implies `QSMDrained` and `QSMTransport`, for every
   `Want` in `0 … NItems + 1`.
4. With `Want = NItems + 1`, `SFairSpec` implies `QSMTerminates` and
   `QSMFair`.
5. With `Want ≤ NItems`, no behaviour of `SplitSpec` satisfies
   `QSMTerminates`. No such behaviour satisfies `QSMFair` under the
   checked certificate-enablement reading described below. Items 3
   and 1 still hold.

The following reasoning explains the relationship between the two models. The general claim remains open. It uses
the definitions, the `ASSUME` clauses, `SInd` of B12 and `SRel` and
`QSRefines` of B13. Checked credit comes from the listed profiles. The models
are the benign successful runs of B1: they have no error, abort or
rejected write. A false host result only postpones a write, and the
argument considers the choices in `Rets`. B14 makes no claim about the
production server, the host, the production client or callback
delivery.

**Method.** Each part uses this pattern, or a short chain of it. A
measure in `Nat` does not increase on any step of the spec and decreases
on each step of a named set of fair actions. In every state that is not
the goal, one action of that set is enabled, and its enablement depends
only on variables that only steps of that set change. Suppose that the
goal never holds. Then the measure is eventually constant. After that
point no step of the set occurs, so those variables are constant and
that action stays enabled forever with no step. This breaks its weak
fairness. The contradiction explains the proposed progress criterion. Each application below requires a stable goal. Steps of other actions, also
infinitely many, do not change this argument, because they do not change
the measure or the enablement. This is the interleaving with the calls
and the attachments.

**ENABLED.** In this section `ENABLED ⟨A⟩_v` of a certificate action `A`
at an image state is read in the certificate: some certificate state `t`
makes the image state and `t` an `A` step that changes `v`. The two
checkers read a fairness conjunct of an instantiated spec in this way,
as far as a probe shows. The probe (`enabled-image` in the `record`
section) maps an abstract counter to the constant 0 of a model that only
stutters. Its property `P0`, the instantiated spec with weak fairness of
the increment, fails on tla-ts 0.0.10, and a scratch run on Nix TLC 2.19
also fails it. If `ENABLED` were the enablement of a concrete step with
that image, `P0` would hold. The parts below use only one fact:
`ENABLED ⟨A⟩_v` implies the guard of `A`, the conjuncts of `A` with no primed
variable, on the image. This holds in both readings and suffices for
items 1–4 and the `QSMTerminates` part of item 5. The `QSMFair` part
of item 5 also needs an enabled certificate successor and is stated
only for the checked reading.

#### Part a: the certificate

Let `L = Len(Word(NItems + 2))`, the number of rows of the whole word,
and let `GT` be `closed ∧ rd = Len(wire)`.

- T1, **measure.** `μ = 3L − Len(wire ∘ q) − Len(wire) − rd`. By A1,
  `wire ∘ q = Word(it)` with `it ≤ NItems + 2`, and `rd ≤ Len(wire)`.
  So `μ ∈ Nat`. A `QYield` step adds at least one row to `q`, a
  `QReturn` step adds `RetP + 2` rows, a `QFlush` step moves at least
  one row to `wire`, and an `SRead` step adds one to `rd`. So each of
  these four decreases `μ`. `SDemand`, `SDemandDone`, `SAttach(c)` and
  `SAttachDone` keep `it`, `q`, `wire`, `closed` and `rd`. So no step
  increases `μ`.
- T2, **enablement.** Assume `SInd` and not `GT`. If `it ≤ NItems`,
  `QYield` is enabled: `dd = {0}` (A1), so `it ∉ dd`, and `it` changes.
  If `it = NItems + 1`, `QReturn` is enabled. If `it = NItems + 2`, `C`
  is pushed, so `debt = Units(q)` (A1). Every row has `u ≥ 1`. If
  `q ≠ ⟨⟩`, then `debt > 0`, so `closed` is false and `QFlush` with
  `n = 1` is enabled. If `q = ⟨⟩`, then `debt = 0` and `closed` holds,
  so `rd < Len(wire)`. Then one disjunct of `SRead` is enabled for the
  row `wire[rd + 1]`: `Read` for `X`, `M0`, an item `T` row or a `V`
  row, whose job is not `RObj`; `ReadRT` for a return pair, whose ID is
  in `RetIds` (W1); `SReadY`, `ReadW` and `SReadC` for `Y`, `W` and
  `C`. Each of them changes `rd`. The guard of each of the four actions
  reads only `it`, `dd`, `q`, `closed`, `wire` and `rd`, and only the
  four actions change these variables.
- T3, **stability.** Only `QFlush` changes `closed` and `wire`, and it
  needs `¬closed`. So `GT` is stable. In a `GT` state `C` is pushed, so
  `it = NItems + 2` (A1), and `q = ⟨⟩`. So the guards of `QYield`,
  `QReturn`, `QFlush` and `SRead` are false in every later state.
- T4, **the drained state.** Assume `SInd` and `GT`. Then
  `wire = Word(NItems + 2)` and every row is read. A3 gives
  `wi = NItems`, A2 gives `xch[d] = "init"` for each `d ∈ RetIds`, and
  `W` is read, so `wch ≠ "none"` and, by `SWriterReady`,
  `wch ∈ {"resolved", "init"}`. `SReservation` gives
  `Len(cells) = NItems`, because `ItemRi ≤ NItems`, and each cell
  `c ≤ wi` is resolved or initialized. This is the body of `SDrained`.

**Item 1.** `STransport` is weak fairness of the four actions of T2.
The measure `μ` explains the proposed progress from `STransportSpec` to `GT`, where T4 identifies the `SDrained` goal. No call or attachment is assumed.

**Item 2.** Assuming the progress to `GT` in item 1, T3 leaves only `SDemand`, `SDemandDone`, `SAttach(c)` and `SAttachDone` steps
change the state after that. Let
`ν = (NItems + 1 − ri) + |{c ∈ 1 … NItems : cells[c].st ≠ "init"}| +
(IF tc.st = "init" THEN 0 ELSE 1)`. After `GT`, `wi = NItems`, so no
item cell is pending (`SReservation`), and `C` is read, so `tc` is
resolved while `ri ≤ NItems`, and resolved or initialized after that
(`SDoneCell`). So, after `GT`:

- if `ri < NItems`, `SDemand` is enabled. It appends no cell, because
  `ri < Len(cells)`;
- if `ri = NItems`, `SDemandDone` is enabled and keeps `tc`;
- if `ri = NItems + 1` and some cell `c ≤ NItems` is resolved,
  `SAttach(c)` is enabled and initializes it;
- if `ri = NItems + 1`, every item cell is initialized and `tc` is
  resolved, `SAttachDone` is enabled and initializes `tc`.

Each of these steps decreases `ν` by one, and their guards read only
`ri`, `cells` and `tc`. The pending branches of `SAttach(c)` and
`SAttachDone` cannot run after `GT`. The proposed progress argument uses `ν` and `SCalls ∧ SHandlers` to target `ri = NItems + 1` with every item cell and `tc` initialized. There `SWriterReady` gives
`wch = "init"`, and T4 gives the return definitions. Together with `GT`, those conditions identify the proposed `STerminates` goal.

**Schedules illustrated by the finite fairness controls.** Without
`STransport`: make every call, then a `then` on every called cell, then
stutter. No action of `SCalls` or `SHandlers` is enabled at the end,
because each cell is pending with a listener, and `closed` stays false.
Without `SCalls`: make no call. `SAttach(c)` needs `c ≤ ri` and
`SAttachDone` needs `ri = NItems + 1`, so `SHandlers` is never enabled,
and `ri = 0`. Without `SHandlers`: run the transport to `GT`, then make
every call. `C` is read with `ri ≤ NItems`, so `tc` is resolved and stays
resolved. The finite controls of B11 fail at these places.

#### Part b: the concrete split model

The concrete steps are the steps of `SplitSpec`. The fairness is
`Service` and, in item 4, `SCallsC` and `SHandlersC`. Each concrete
state below satisfies `SRel` (B13), and its image under `QS` satisfies
`SInd` (B12 and `QSRefines`).

- C0, **independence.** `SCall` and `SThen(c)` steps keep every
  variable of `vars`. `ClientStep` can always be met, because each case
  of `Absorb` and of `Settle` can be met. So the enablement of each
  conjunct of `Service` depends only on `vars`. The calls and the
  attachments do not enable or disable a transport step, and the
  transport steps do not change `cl` or `cr` except through `Read`.
- C1, **frames.** `rendering` implies `Idle`: `StartRender` needs
  `Idle`, and `Begin` needs `¬rendering`. `InJob` implies `Idle`: the
  first `Push` of a job needs `Idle`, and inside a job only `Push` and
  `Read` run (`JobNext`). By R1, `Idle` implies `sub = ⟨⟩`, `rq` is
  `EntryWord(N + 1, reg)` and `wire` is a word of blocks. By R2, `rd`
  is at the end of a block. So `Lift(Read)` is enabled exactly when
  `rd < Len(wire)`, and `RegEntry` takes a whole block.
- C2, **every flush ends.** Assume `fl ≠ "idle"`. Then `rendering` is
  false and no `Push`, `Call`, `RootRow`, `Pipe`, `Drain` or `Begin` can
  run. So only the flush steps change `fl`, `hq` and `rq`. Let
  `φ = 3 + Len(hq) + Len(rq)` in `"hint"`, `2 + Len(rq)` in `"reg"`, `1`
  in `"end"` and `0` in `"idle"`. In each state of a flush exactly one
  flush action is enabled: `HintEntry` or `HintDone`, `RegEntry` or
  `RegDone`, or `End`. Each decreases `φ`, also a step with a false
  sample, which moves to the next loop. The flush measure targets `fl = "idle"`.
- C3, **render.** At `DInit`, `StartRender` is enabled, and no other
  service action can disable it (`Begin` needs a queued row). While
  `rendering` holds, `Call` and `RootRow` are enabled one at a time, in
  the order of the guards with `Gap`, and only `Call` and `RootRow`
  change `pc`, `reg` and `rendering`. The measure is
  `(NCalls + 1 − pc) + (NRoot − reg)` and one for `StartRender`. So a
  state with `¬rendering`, `reg = NRoot` and `pc > NCalls` comes, with
  the hint queue of every call.
- C4, **producer.** Suppose that `reg < NReg` stays constant after C3.
  Then no `Push` and no `Call` runs, so `hq` and `rq` do not grow. A
  flush begins only with a queued chunk (`reg < NReg`), and it submits
  at least one chunk: `HintDone` needs `hq = ⟨⟩` and `RegDone` needs
  `rq = ⟨⟩`, and a step with a false sample submits its chunk. So only
  finitely many flushes begin, and the last one ends (C2). After that
  `Idle` holds, and `Lift(Push)` is enabled forever: `¬rendering`,
  `pc > NCalls` and `NRoot ≤ reg < NReg`. This breaks
  `WF(Lift(Push))`. Growth of `reg` across jobs is the proposed route to `reg = NReg`. This covers
  the partial pushes: inside a job only `Push` and `Read` run, `fl`
  stays `"idle"`, and `Push` stays enabled until the job is complete.
  Each completing push is the image step `QYield` or `QReturn` (B13).
- C5, **the actual close.** After `reg = NReg`, `InJob` is false in
  every state, because every job ends at or before `Done = NReg`. So the
  guards `¬InJob` of `Service` are true. Suppose that `closed` never
  holds. A flush that begins with `hq = rq = ⟨⟩` has no entry, keeps
  `dest` and ends with `closed' = dest ∧ reg = NReg ∧ rq = ⟨⟩`, which is
  true. So every flush begins with a queued chunk and submits at least
  one, and no step adds one. So only finitely many flushes begin, and
  `Idle` holds forever after the last one. If `piped` stays false,
  `Lift(Pipe ∧ ¬InJob)` is enabled forever. If `dest` stays false,
  `Lift(Drain ∧ ¬InJob)` is enabled forever. Otherwise `dest` becomes
  true and stays true, because only an entry sets it false, and then
  `Lift(Begin ∧ ¬InJob)` is enabled forever. Each case breaks a
  conjunct of `Service`. This case targets `closed` under the service premises. This covers the retained
  suffix: an entry with a false sample is submitted, the flush ends
  with `dest` false and the rest of `hq` and `rq` kept, `Drain` sets
  `dest`, and a later `Begin` resumes. It covers the C submission with
  a false sample: `End` does not close, and a later empty flush closes.
  The order of the false samples does not matter.
- C6, **read to the end.** `End` sets `fl = "idle"`, and after
  `closed` no `Begin` runs. So `wire` is constant. By C1 `Lift(Read)`
  stays enabled while `rd < Len(wire)`, and only `Read` changes `rd`.
  The read case explains the proposed progress to stable `GC = closed ∧ rd = Len(wire)`.

**The image of `GC`.** At `GC`, `Idle` gives `sub = ⟨⟩`, `closed` gives
`N = Done` (R1), and R2 gives `m = Len(RIds(wire)) = N`. So the image
has `YClosed`, `Len(dec) = Len(YWire)`, `YReg = Done` and
`YIt = NItems + 2`: the image satisfies `GT`. It satisfies `SInd`. So T4
gives the body of `SDrained` on the image, and T3 makes the guards of
the four transport actions false on the image in every later state.

**The image of `sub` and the concrete read.** Before `GC` the image can
show a row that no concrete step can read. `YWire` holds the entries in
`sub` of a running flush, so `SRead` can be enabled on the image while
`Read` cannot read that entry before `End`. C2 gives `End`. In the same
way `QYield` is enabled on the image during the render, during a flush
and during a partial job, and `QFlush` is enabled on the image while
`dest` is false. So the image does not satisfy, state by state, the
premise of B13 that some concrete step is enabled when an image action
is enabled. Part b does not use that premise. It uses the eventual
disablement at `GC`.

**Item 3.** C3 to C6 use only `Service`. The proposed argument targets progress from `SServiceSpec` to `GC`, whose image supplies the `QSMDrained` goal. For `QSMTransport`:
`QS!SSpec` is `QSRefines` (B13). For each of the four transport
actions, the guard is false on the image from `GC` on, so its `ENABLED`
is false in both readings, which explains the proposed weak-fairness transfer without using `Want`.

**Item 4.** Let `Want = NItems + 1`. After `GC`, no `Read` runs, so only
`SCall` and `SThen(c)` change `cl` and `cr` (C0). At `GC`,
`cw = NItems + 1` (R3), so `Len(cl) = NItems + 1` and each cell has its
row. Under `QS`, `QSMReservation` and `QSMDoneCell` give that each item
cell is resolved or initialized and that the terminal cell is resolved
while `cr ≤ NItems`, and resolved or initialized after that. Let
`ν' = (Want − cr) + |{c ∈ 1 … NItems + 1 : cl[c].st ≠ "init"}|`.
`SCall` is enabled while `cr < Want` and appends no cell. `SThen(c)`
with `c ≤ cr` is enabled on a resolved cell and initializes it. Each
step decreases `ν'` by one. `SHandlersC` has a conjunct for each
`c ∈ 1 … Want`, so for every cell. Using `SCallsC ∧ SHandlersC`, the candidate measure targets `cr = NItems + 1` and initialization of every cell. Its image has `ri = NItems + 1`, every item cell and the
terminal cell initialized, `wch = "init"` (`QSMWriterReady`) and the
image of `GC`. These conditions identify the target state for `QSMTerminates`. In that state and after it, the guards of `SDemand`,
`SDemandDone`, `SAttach(c)` and `SAttachDone` are false on the image:
`ri = NItems + 1`, and each `CASE` has only its `OTHER` branch. The proposed `QSMFair` transfer combines these guard conditions with the transport obligation in item 3.

**Item 5: lower `Want`.** With `Want ≤ NItems`, `cr ≤ Want < NItems + 1`
in every state. The image cannot meet the `ri = NItems + 1` conjunct. This is the obstruction illustrated by the finite `QSMTerminates` control. `cr` does not decrease, so it
is eventually a constant `k ≤ NItems`. After that, the guard of
`SDemand` (`k < NItems`) or of `SDemandDone` (`k = NItems`) is true on
the image forever, and that action can change `ri` in the certificate.
This describes why the checked lower-demand control can keep an image call enabled without taking it, violating `QS!SCalls` and hence `QSMFair`.
Even a concrete consumer that uses all of its demand can stop at
`cr = Want`, where `SCall` is disabled. The transport still completes
under the premises of items 1 and 3. Full-demand transfer needs
`Want = NItems + 1` exactly.

**Checks.** The `record` section adds three cases. `enabled-image` is
the probe of the `ENABLED` paragraph and fails `P0`, as expected.
`split-service-one` runs `SServiceSpec` at `Want = 1` with `QSMDrained`
and `QSMTransport`, and passes. `split-fair-low` runs `SFairSpec` at
`Want = 1` with `QSMFair`, and fails it, as item 5 states: its trace
ends closed, with every row read and `cr = 1`, and stutters. The
earlier runs of B11 (`split-fair`, `split-service`, the controls) are
regressions. They establish only the stated finite cases.

**Missing lemmas and limits.** Each of these is outside B14:

- source liveness: that the production server and host give `Service`,
  that a healthy writable drains (LLP 0135), and that a real consumer
  makes its calls and attachments. These are premises, not results;
- callback delivery and listener order: a listener is a flag (B10);
- calls past `M + 1`, a development client, and the gaps of B10;
- the TLA+ semantics of `ENABLED` under `INSTANCE` beyond the two
  checkers: B14 uses only the implication to the guard;
- a pointwise version of the premise of B13. The paragraph on `sub`
  shows that it is false state by state.

B14 gives no cutoff, no a pass for all arrival orders and no proof reuse claim.

<a id="b15"></a>
### B15: Check record returns with and without field definitions

TLA tree/l4/flight-wire/TracePublicationSource.tla#RecordService

Use [LLP 0146 B10](0146-flight-publication-block.explainer.md#b10).
For both record writers keep two reserved reads answered through all
additional definitions and the writer. C wakes the return and the two
surplus listeners. Late service gives the same five positions after
EOF.

## Boundary contract

**Producer.** LLP 0151 B1 for the items and B1 here for `r`. LLP 0148 B2
and B2 here for the pinned flag.

**Transport.** As in LLP 0152, with the four events of B5 kept apart.

**Client.** As in LLP 0143. The consumer program is fixed and does not
depend on host hint effects.

**Not covered.** B10.

## Sources

- OBSERVED B15, `Source packages/react-client/src/ReactFlightClient.js:4234@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`
  give the outline task, its ID, its unit and the dedupe entry of `r`.
- `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`
  set `modelRoot`, visit the record root at the task ID `U` and emit the
  object result.
- `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`
  outline each long field at the next ID.
- `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  reads chunk `U` and initializes it at the terminal read.
- The other cited lines are those of LLPs 0147, 0149, 0151 and 0152.

## Invariants

The done job writes the dedupe entry of `r`, reserves `U = 2 + P` and
then `U + 1, …, U + p`, and pushes the `p` return pairs, the writer row
at `U`, which refers to exactly those IDs, and `s:C`, which refers to
exactly `U`, in one job, with `1 + 2p` units. The client completes every
return pair before the writer row and the writer row before `C`. Chunk
`U` is initialized exactly when the terminal cell is, after every return
definition, to a new object `o` that no item cell holds. The order in
which `o` and the record cell objects are made depends on the `then`
attachments, not on the calls alone. A reserved cell initializes at its
row only with a resolve listener. The writable
closes only after the C submission, with the destination set. The
terminal cell does not depend on the server completion or the actual
close.

## Model

`FlightRecordReturnCertificate` extends `FlightYieldCertificate`
(LLP 0151) with the done job, the return definitions, the writer chunk
and the terminal object. `FlightRecordReturnDemand` extends
`FlightIteratorHintsFlush` (LLP 0143) with the derived entries of
LLP 0151, the return pairs, the writer row, `C`, a client and a
consumer, and maps to `FlightRecordReturnCertificate` (B6).
`FlightRecordReturnSplitCertificate` and `FlightRecordReturnSplitDemand`
are the split consumer of B11. All four omit
the text, `r`, the byte content of the rows and the dispatcher. B9 lists
the profiles, witnesses, controls and faults. B2–B8 give the prose argument. The
modules of LLPs 0151 and 0152 are unchanged. The four modules have the
constant `RetText`, which is `FALSE` in this LLP and `TRUE` in
LLP 0154. `FlightRecordReturnSplitInduction` extends the split
certificate with `SInd` of B12 and its one-step check.
`FlightRecordReturnSplitRelation` extends `FlightRecordReturnSplitDemand`
with the concrete relation `SRel` of B13.

## Rulings

At the checked bounds, [LLP 0155 B18](0155-flight-iterator-surplus-next.explainer.md#b18-checked-bound-for-a-completed-program-across-the-return-writers)
checks return ownership and joint completion through two surplus calls
for the exact owed programs in its runbook. This adds finite terminal,
surplus and completion evidence only, not callback delivery, arbitrary
wire slicing or composition coverage.

the surplus-read and late-pipe failures each remain one exact counted FAIL. The all-order coverage coverage requirement is
still unmet, with no qualified pass. No cutoff and no proof reuse claim. The
[failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the applicable decisions.

## Verification and completion

At bd1b10d8245d, `pnpm flight publication-source` checks the fixed B15 cases. Advancing at a return definition violates `RecordService`. These are R-129 observations.

1. **Prose argument.** B2–B8 with the cited lines and LLPs 0126, 0135, 0141,
   0143, 0144, 0146, 0147, 0148, 0149, 0151 and 0152. B12 for the
   safety invariants of the split certificate. B13 for `QSRefines`. B14
   for the liveness of the split certificate and of the concrete split
   model under its stated fairness.
2. **Regressions.**

   ```sh
   pnpm flight record-return -- <new report dir> record
   ```

   `pnpm check` runs the two tree cfgs with their eighteen faults, the
   two split cfgs of B11 with their eighteen faults, the induction
   cfg of B12 with its four controls and two listener faults, and the
   relation cfg of B13 with its one fault. The `record` section adds the
   three cases of B14. Run
   `pnpm check llp-refs` and `pnpm check pairing` on the exact
   committed archive. The pinned production replay of LLP 0155 B18
   uses archive `b6d3ed7e37d7ec1c6e52be8ac3058befa3b3c0d4`,
   whose runbook records the commands for React `f732f2ad70f3`.
3. **Gate grading.** Unchanged.

<!-- Ruling records -->

See [Checked-bound ruling for LLPs 0152–0154](0152-flight-iterator-record-yields-scalar-return.explainer.md#checked-bound-ruling-for-llps-01520154) and [finite verification finite ruling for callbacks on successful record-yield returns](0154-flight-iterator-record-yields-long-text-return.explainer.md#finite-verification-finite-ruling-for-callbacks-on-successful-record-yield-returns).
