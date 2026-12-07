# Record yields of a Flight iterator beside a scalar return

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

[LLP 0151](0151-flight-iterator-record-yields.explainer.md) proves the
yields of distinct fresh records with long text fields between text
items, followed by an `undefined` return. Its B10 leaves record yields
beside a non-undefined return open. This LLP closes that gap for one
return family: the scalar return `r` of Rscalar of
[LLP 0145](0145-flight-iterator-scalar-return.explainer.md), at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.

The done reaction then reserves the next ID `U = 2 + P` for an outline
task, queues the **writer row** of `r` at `U`, and queues `s:C` with a
payload that refers to `U`. B3 derives this from the state I(M + 1) of
LLP 0151 B3. B4 derives the client side: the writer chunk, the terminal
cell in its early and late branches, and its value `r`. B5 separates
four events at the end of the run: the C submission, the server
completion, the actual close of the writable and the client dispatch
of `C`. B6 states a finite checked link from a block and flush model
with a client to a certificate model. B7 gives demand, service and
completion. B8 gives the empty predecessor of the writer row, erasure
and delay.

The proof holds for every finite number of items and fields under the
bounds of B1. The models check fixed sizes only. This LLP advances
Q62 coverage for this family only. The Q62 coverage requirement is
still unmet. This LLP gives no qualified pass and no Q60 cutoff.

## Behaviour

### B1: Fix the family

Prose-only. Use the family of LLP 0151 B1 with one change. The
generator `g` returns a fixed value `r` of Rscalar (LLP 0145 B1) in
place of `undefined`, after the last item `z[M]`. The return
expression runs no user code, makes no `react-dom` call and no Flight
API call, and its value does not depend on flushes, delivery or demand.

`r` is **independently owned**: it is a scalar, so no record yield is
`r` or holds `r`, and `r` holds no record yield. No record field and no
text item is outlined at the writer ID (B3). An Rscalar string is
shorter than 1024 units, so the return makes no text definition. A
return outside Rscalar stays open (B10).

The ID bound of LLP 0151 B1 becomes `2 + P ≤ 2^31 - 1`. This is the
bound `1 + R + D` of
[LLP 0126](0126-flight-iterator-producer.explainer.md) B3 with `R = 1`
and `D = P`. The language and realm premises are those of LLP 0145 B1
and LLP 0151 B1. `R0` and `R1` are as in LLP 0151 B1, with this
return.

### B2: The base certificate, field h and the ledger flag

Prose-only. **LLP 0126 certifies `R1`.** The return is a successful
scalar return in the domain of LLP 0126 B1. LLP 0126 B2 gives the
return block "the outline model and `C`". LLP 0126 B3 counts `R = 1`,
`D = P` and `J = T` direct items out of `M`. So the maximum ID is
`2 + P`, and the lifetime count of pending units is
`4 + M + T + 2P`. B3 re-derives these facts from the pinned source.

**Composition with field `h`.** The record and text jobs are those of
LLP 0151 B2. The done job reads only the four values of LLP 0145 B2:
`nextChunkId`, the row-size counter, the task context and the dedupe
map. Field `h` reserves no ID (LLP 0143 B2 item 1), and the scalar
walk reads no dedupe entry. So the done job pushes the same two
entries in the runs of `R0`, `R` and `R1`. The base word `W0` of `R0`
is the base word of LLP 0151 B2 with the writer row inserted directly
before `s:C`: `4 + T + N + P` regular entries.

**Ledger flag.** The record and text jobs reach the steps of LLP 0151
B2. The done job reaches items 2, 4 and 6 of
[LLP 0148](0148-flight-iterator-long-text-return.explainer.md) B2: the
outline task gets a unit and a creator, its retry runs in the unit
frame, and `completeWork` returns before any push. LLP 0148 B2 item 8
covers the creator read of async storage in a later job: it changes no
ID, pending unit, queue or row. On the client, `"$U"` is `$` followed
by the lowercase hex ID, and LLP 0151 B2 checks that no case of
`parseModelString` is a hex digit. So the bridge of LLP 0148 B2 holds
for this family.

### B3: The producer: the done job

TLA tree/l4/flight-wire/FlightReturnCertificate.tla#RIdsMonotone
TLA tree/l4/flight-wire/FlightReturnCertificate.tla#ReturnRefs
TLA tree/l4/flight-wire/FlightReturnCertificate.tla#RDebit

By the induction of LLP 0151 B3, I(M + 1) holds before the done
reaction. The steps for the items do not depend on the return, so they
are those of LLP 0151 B3. I(M + 1) gives these facts:

1. `nextChunkId` is `2 + P`, and no pushed row refers to an ID of
   `2 + P` or more.
2. The dedupe map holds only the root task entries.
3. `pendingChunks` is the stop unit plus the units of the pushed
   regular entries that are not yet submitted.
4. The stream task is `PENDING` and in the abortable set.

**The done job.** The reaction finds the entry done and the value not
`undefined`, so it calls `outlineModel`
(`Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`,
lines 2050–2055). The steps of LLP 0145 B3 follow, with these values:

- **Shifted ID.** `createTask` takes `nextChunkId++`
  (`Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`).
  By item 1 this is `U = 2 + P`. It is larger than every definition ID
  `2, …, 1 + P` of LLP 0151 B3, and different from the stream ID 1 and
  the root ID 0. The done payload is the JSON string of `"$"` followed
  by `U` in lowercase hex
  (`Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).
- **Dedupe.** `createTaskWithID` writes a dedupe entry only for an
  object model
  (`Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`,
  lines 3505–3514). The retry writes one only for an object result
  (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  line 7800). The scalar branches of the walk read no entry (LLP 0145
  B2 item 4). So the job reads and writes no dedupe entry, and item 2
  still holds after it.
- **modelRoot.** The retry sets `modelRoot` to `r` before the walk and
  to the result after it (line 7754 and line 7778). In LLP 0151 B3 the
  record jobs leave `modelRoot` stale and never read it. The walk of a
  scalar does not read it either: the only reads follow a dedupe hit in
  the object case or are in the element case
  (`Source packages/react-server/src/ReactFlightServer.js:4732@f732f2ad70f3`,
  line 4776;
  `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
  lines 5015 and 5039), and a scalar takes neither. The done job is the
  last job of the stream, so no later job of this run reads the value
  that it leaves.
- **Writer row.** The walk of `r` is that of LLP 0145 B3. The retry
  emits the row `U:` (hex) followed by the JSON text of `r` and LF
  (`Source packages/react-server/src/ReactFlightServer.js:7813@f732f2ad70f3`,
  lines 7817–7818,
  `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`).
- **Units.** The outline task adds one pending unit, and the writer row
  adds none. `s:C` holds the stop unit. So the lifetime count is
  `4 + M + T + 2P`. The regular loop debits one unit for each of the
  two newline rows
  (`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
  The stop unit stays owed until `s:C` is submitted, so `pendingChunks`
  is at least 1 after the writer row is submitted and before `s:C` is.
- **Order.** The reaction queues `s:C` after the outline returns, in
  the same synchronous job, with no flush and no user code between the
  pushes (LLP 0145 B3,
  `Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`).

So the writer row and `s:C` form one publication block of
[LLP 0146](0146-flight-publication-block.explainer.md) with `k = 2`,
after the last item. The writer row is the only row at `U`, and `s:C`
is the only row that refers to `U`.

### B4: The decoder: the writer chunk and the terminal cell

TLA tree/l4/flight-wire/FlightReturnCertificate.tla#WriterReady
TLA tree/l4/flight-wire/FlightReturnCertificate.tla#RDoneCell

By LLP 0151 B4, J holds before the writer row: chunk 1 is the open
stream, the write index is `M`, and the only chunks with an ID of 2 or
more are the initialized definitions `2, …, 1 + P`.

**Writer row.** The client reads the hex row ID
(`Source packages/react-client/src/ReactFlightClient.js:6209@f732f2ad70f3`).
The first byte after `U:` is the first JSON byte, which is no tag
(LLP 0145 B4). So the row is a model row at `U`. No chunk `U` exists,
because no earlier row has the ID `U` or refers to it (B3). So
`resolveModel` makes a new resolved chunk with no listener
(`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
The row is not at the stream ID, so it changes no iterator cell and
not the write index.

**C.** By LLP 0146 B5 the client completes the writer row before `s:C`
in every split. `s:C` reaches `stopStream`, which calls `close` with the
payload `"$U"`
(`Source packages/react-client/src/ReactFlightClient.js:6084@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
`close` writes the terminal cell at the write index `M`, which is the
ordinal `M + 1`, as the JSON `{"done":true,"value":"$U"}`
(`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`).

**Two branches.** As in LLP 0151 B13:

- **Early.** A call reserved the cell before the dispatch of `C`.
  `close` resolves it
  (`Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`).
  With a listener, it initializes at once
  (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
- **Late.** `C` comes first, and `close` makes a new resolved cell with
  no listener
  (`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`).
  A later call returns it, and its first `then` initializes it
  (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).

**Initialization and value.** In both branches
`initializeModelChunk` parses the cell
(`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
The member `value` is `"$U"`. Its second character is a hex digit, so
it is a reference (LLP 0151 B2,
`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`).
`getOutlinedModel` reads the ID with `parseInt(…, 16)`, so it reads
chunk `U`
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
In the early branch the dispatch of `C` comes after the writer row. In
the late branch the call comes after the dispatch of `C`. So chunk `U`
exists in both branches, resolved or already initialized, never
pending. A resolved chunk `U` initializes to `r`, and the terminal cell
becomes `{done: true, value: r}` (LLP 0145 B4). So the readiness
premise S3 of [LLP 0141](0141-flight-observation-service.explainer.md)
for the terminal cell is derived, as in LLP 0145 B4.

**Dependency.** Chunk `U` is read only inside this initialization. So
chunk `U` is initialized exactly when the terminal cell is. Without a
call of ordinal `M + 1`, chunk `U` stays resolved and `r` is not
observed.

**EOF.** The EOF sweep errors only pending chunks and open controllers
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
Chunk `U` is resolved or initialized, and the stream controller is
closed. So a terminal cell first read after EOF still reads chunk `U`
and gives `r` (LLP 0145 B4, LLP 0151 B13 fact 5).

### B5: Submission, completion, close and dispatch

TLA tree/l4/flight-wire/FlightReturnDemand.tla#JobsWhole
TLA tree/l4/flight-wire/FlightReturnDemand.tla#CloseOrder

**Cuts.** By LLP 0146 B2–B4 for the block of B3, the whole block is
queued before a flush submits the writer row. A `false` sample after
the writer row is a pressure cut, and no close falls between the two
rows. The cuts inside and between the record blocks are those of
LLP 0151 B5 and B6.

**Four events.** The end of the run has four events. They are
different steps, and the source does not order all of them:

1. **C submission.** The regular loop submits `s:C`. It decrements
   `pendingChunks` for the entry before the write
   (`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
   The stop unit is the last unit owed (B3), so the debt is zero after
   this entry.
2. **Server completion.** After the loops, the same flush finds
   `pendingChunks` equal to 0 and aborts the cache signal
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`,
   LLP 0143 B7).
3. **Actual close.** The flush closes the writable only if the
   destination is still set
   (`Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`).
   A `false` result in the flush that submits `s:C` clears the
   destination: the result of the write of `s:C` itself
   (`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`,
   lines 8180–8183), or of a hint row before it after a hint stop
   (LLP 0143 B7). Then the close waits for `drain`, which calls
   `startFlowing` (LLP 0135 B6). `startFlowing` sets the destination
   again and flushes
   (`Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`).
   That flush has empty regular queues and a zero debt, so it closes.
4. **C dispatch.** The client dispatches `s:C` when it processes the
   bytes of the row. A `false` result does not reject the chunk: under
   the healthy writable premise the writable accepts it and delivers
   the accepted bytes in order (LLP 0135 B7). The pinned source has no step
   that makes the dispatch wait for the actual close, and none that
   makes the close wait for the dispatch.

So the C submission and the server completion are in the same flush.
The actual close is in that flush or in a later one. The client
dispatch of `C` can come before or after the actual close. B4 uses
only the dispatch of `C` and the terminal call. It does not use the
server completion or the actual close, and it does not assume that the
client reads `C` only after the close.

**Service.** Under the healthy writable and service premises of
LLP 0135, as in LLP 0151 B7, a later `drain` resumes after each
pressure cut. So the writable closes after the C submission, and the
reader receives every accepted byte and then EOF.

### B6: The checked link from the block runs to the certificate

TLA tree/l4/flight-wire/FlightReturnDemand.tla#RetRefines
TLA tree/l4/flight-wire/FlightReturnDemand.tla#RWriterReady
TLA tree/l4/flight-wire/FlightReturnDemand.tla#RDoneCell

**Certificate.** `FlightReturnCertificate` extends the certificate of
LLP 0151 B9 with the done job of B3 and the client of B4. `RReturn`
reserves `nid`, adds one unit and queues the writer row (kind `W`) at
`nid` and then `C`, which refers to `nid`. The client keeps the writer
chunk `wch`. `ReadW` resolves it. The early branch of `ReadC` and the
terminal call `RDemandDone` initialize it with the terminal cell. If it
does not exist then, it becomes `"missing"`. Here `closed` is the
server completion: the debt reaches zero when `C` is accepted.

**Concrete.** `FlightReturnDemand` extends the loop model of LLP 0143
B8 with the entries of LLP 0151 B11, then the writer row and `C`. The
blocks and the done job are each atomic: while a job has pushed a
strict prefix of its entries, only a push or a client read can run.
The client and the consumer are those of LLP 0151 B12 and B13, with the
writer chunk `wst`. The loop model has the actual close: `End` closes
only with the destination set, a `false` sample on the last entry
clears it, and a later `Drain` and an empty flush close. The client
read does not depend on the close.

**Mapping.** `RD` maps as `YD` of LLP 0151 B12. The writer row maps to
the certificate row `W` at `U`, and `C` to the row `C` that refers to
`U`. While the done job has pushed only the writer row, the
certificate has not run `RReturn`. The certificate `closed` maps to
the C submission (or the actual close, which comes after it by
`CloseOrder`). `wch` maps from `wst`.

**Checked.** `RetRefines` is `RD!RSpec`. `RWriterReady` and
`RDoneCell` are `WriterReady` and `DoneCell` under the mapping, on
every reachable state. `JobsWhole` and `CloseOrder` are properties of
the concrete model. The direction is from the concrete model to the
certificate, as in LLP 0151 B11.

### B7: Demand, service and completion

TLA tree/l4/flight-wire/FlightReturnCertificate.tla#RTerminates

The return adds no demand. Chunk `U` is read only inside the
initialization of the terminal cell (B4), and it never has a
listener. Demand and service are the separate premises of LLP 0151
B12. With service and demand through ordinal `M + 1`, the observed
iterator gives the items of LLP 0151 B8 in order and then
`{done: true, value: r}`. The root record has field `h` equal to
`null`. Without demand of ordinal `M + 1`, `r` is not observed, and
complete receipt or EOF does not change that. A call past `M + 1` gets
a done result with value `undefined` and does not read chunk `U`
([LLP 0155](0155-flight-iterator-surplus-next.explainer.md) B5–B6, in source prose). The models have no such call. The client hint dispatches are `Hcert` of
[LLP 0144](0144-flight-generator-hints.explainer.md) B3, once each and
in order.

`RTerminates` states that, with service and demand through the
terminal ordinal, the debt reaches zero, every row is read, and every
item cell, the terminal cell and chunk `U` are initialized.

### B8: Empty predecessor, erasure and delay

Prose-only. **Empty predecessor.** In `W0` the entry after an empty
text item is a text pair, pair 1 of a block (LLP 0151 B7), or now the
writer row, when the empty text item is the last item. The writer row
starts with the hex digits of `U` and `:`, so its first byte is never
its last byte. It is a newline row with a nonempty body. So it is the
successor that LLP 0143 B6 item 1 needs, as in LLP 0145 B6. The re-split
is a partition of `W0`, and each slice completes the same regular rows
in the same order.

**Erasure.** The hint paths do not read or write `nextChunkId` or
`pendingChunks` (LLP 0143 B3, LLP 0144 B4), and they write no dedupe
entry that the done job reads. So `U`, the writer row and the payload
of `s:C` are those of the run of `R0`. With the hint rows erased the
accepted word is `W0`.

**Delay.** After a hint stop, a hint row can fall between an empty text
row and the writer row, or between the writer row and `s:C`, on the
wire (LLP 0146 B5). This changes host write results and the timing of
hint dispatches, not the regular word.

### B9: Proof and finite regressions

Prose-only. **Proof.** B2–B8 hold for every finite `M`, `N ≥ 1`,
`pi ≥ 1` and every `r` of Rscalar, under the bounds and premises of B1.
The induction of LLP 0151 B3 and B4, with the done job of B3, is the
argument. The models do not supply it.

**Finite regressions.** `pnpm check` runs the tree cfgs of two models:

- `FlightReturnCertificate`: an empty text, a record with two fields,
  an empty text and a record with one field, so `U = 5`. It checks
  `RIdsMonotone`, `ReturnRefs`, `WriterReady`, `RDebit` and `RDoneCell`
  and, under fairness of the terminal call, `RTerminates`.
- `FlightReturnDemand`: a record with one field, an empty text, the
  writer row at `U = 3` and `C`, one hint call and a consumer that
  calls `next()` three times. It checks `JobsWhole`, `CloseOrder`,
  `RWriterReady`, `RDoneCell` and `RetRefines`.

`yield-return.mutants.mjs` has thirteen mutants, one or more for each
property. Certificate: the writer at ID 2 (`RIdsMonotone`), a dedupe
entry for the return (`RIdsMonotone`), `C` that refers to ID 2
(`ReturnRefs`), `C` before the writer row (`ReturnRefs`), no writer unit
(`RDebit`), an early terminal cell that does not read chunk `U`
(`WriterReady`), a terminal call before `C` that gives the done result
at once (`RDoneCell`), and a client that never reads the writer row
(`RTerminates`). Concrete: the done job without its atomic push
(`JobsWhole`), a close when the debt is zero without the destination
(`CloseOrder`), an early terminal cell that does not read chunk `U`
(`RWriterReady`), a reserved terminal cell left resolved at `C`
(`RDoneCell`), and a writer row that the client ignores (`RetRefines`).

[`scripts/check-flight-yield-return.sh`](../scripts/check-flight-yield-return.sh)
runs:

- the certificate on six item sequences (the tree, three adjacent
  records, a record first with texts between, one record after a text,
  records of three and two fields, and one record alone) with
  `OwnRefs`, `DefsReady`, `CellIdentity`, `Reservation` and the five
  invariants above; `Completes` and `RTerminates` with the terminal
  call, and `Drained` and `RDrained` without demand; a control where
  `RTerminates` fails without fairness of the terminal call; and four
  witnesses;
- the concrete model in eight runs on six profiles (the tree at
  `Want = 3`, 2 and 0, a text then a record, two records with a text
  between at `U = 5`, an accepting writable with a direct writer row, a
  direct `C`, and a generator call) with every property of LLP 0143, `JobsWhole`,
  `CloseOrder`, `Refines`, `RetRefines` and nine certificate invariants
  under the mapping;
- twelve witnesses: the C submission with the writable open and the
  destination cleared; the client dispatch of `C` in that state, also
  with the terminal cell initialized at `C`; the actual close before
  the dispatch of `C`, also with a reserved terminal cell; a resolved
  and a late terminal cell; a closed run with every row read and chunk
  `U` resolved; a closed run with every cell and chunk `U` initialized;
  a pressure cut between the writer row and `C`; and, with seven hint
  calls, a hint row between the writer row and `C` and hint rows
  between an empty text row and the writer row;
- completion on the tree profile under `Service` and `Demand` at
  `Want = 3`: `RTerminates`, `RDrained`, `RProducerFair`, `RDoneFair`
  and `Completes` of LLP 0143 (the actual close and EOF). Controls:
  `Want = 2`, `Service` alone and `Demand` alone each fail
  `RTerminates`. `Service` with `Want = 0` keeps `RDrained`,
  `RProducerFair` and `Completes`;
- `FlightHintResplit` with the writer row after two empty text rows,
  and after one empty text row with three 1-byte hints.

**Limits.** A pass shows only that these finite profiles satisfy the
rules. The largest model ID is 7, so no model encodes a hex letter.
The value `r` and the JSON text are not modeled: the terminal value is
the prose of B4. A listener is a flag, as in LLP 0151 B13. The
concrete IDs and the mapping come from the derivation, not from
source. The certificate `closed` is the server completion: it does not
model the actual close, and the concrete model does. EOF is not a model
step. The witnesses are states of finite models, not reachability in
admitted runs. This is not unbounded and not a TLAPS proof, and it
supplies no Q60 bound.

### B10: Gaps

Prose-only. Each of these stays open:

- record yields beside a return outside Rscalar: every value whose walk
  can write a dedupe entry, reserve another ID, suspend or run user code.
  [LLP 0153](0153-flight-iterator-record-yields-record-return.explainer.md)
  derives a distinct fresh flat record return of
  [LLP 0147](0147-flight-iterator-record-return.explainer.md) and
  [LLP 0149](0149-flight-iterator-record-long-fields.explainer.md), and
  [LLP 0154](0154-flight-iterator-record-yields-long-text-return.explainer.md)
  a long text return of
  [LLP 0148](0148-flight-iterator-long-text-return.explainer.md);
- a return that is or holds a yielded record, and every repeated or
  nested record of LLP 0151 B10;
- calls past the terminal ordinal and the loop of `close` over extra
  reservations in the models, which stay bounded through `M + 1`
  (LLP 0151 B13). LLP 0155 gives them in source prose;
- listener delivery order beyond LLP 0141 B9;
- the other gaps of LLP 0145 B8 and LLP 0151 B10.

## Boundary contract

**Producer.** LLP 0151 B1 for the items and B1 here for `r`. LLP 0148
B2 and B2 here for the pinned flag.

**Transport.** As in LLP 0151, with the four events of B5 kept apart.

**Client.** As in LLP 0143. The consumer program is fixed and does not
depend on host hint effects.

**Not covered.** B10.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`
  give the outline task, its ID, its unit and the order of the done
  job.
- `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4732@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`
  set and read `modelRoot` and the dedupe map.
- `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`
  debit, complete, close and resume.
- `Source packages/react-client/src/ReactFlightClient.js:6209@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  read the hex ID and make and read chunk `U`.
- The other cited lines are those of LLPs 0145 and 0151.

## Invariants

The writer row is the only row at `U = 2 + P`, after every definition,
and `s:C` directly follows it and is the only row that refers to `U`.
The done job writes no dedupe entry and adds one unit. The client
reads the writer row before `C`, and chunk `U` is initialized exactly
when the terminal cell is, to `{done: true, value: r}`. The writable
closes only after the C submission, with the destination set. The
terminal cell does not depend on the server completion or the actual
close.

## Model

`FlightReturnCertificate` extends `FlightYieldCertificate` (LLP 0151)
with the done job, the writer chunk and the terminal readiness.
`FlightReturnDemand` extends `FlightIteratorHintsFlush` (LLP 0143) with
the derived entries of LLP 0151, the writer row, `C`, a client and a
consumer, and maps to `FlightReturnCertificate` (B6). Both omit the
text, `r`, the byte content of the rows and the dispatcher. B9 lists
the profiles, witnesses, controls and mutants. The proof is B2–B8.

## Rulings

Q1–Q65 and R-088 are unchanged. Q64 and Q65 each remain one exact
counted FAIL. The Q62 coverage requirement is still unmet, with no
qualified pass. No Q60 cutoff and no Q66 claim. The
[decision index](../docs/decisions.md) names the next question.

## Verification and completion

1. **Proof.** B2–B8 with the cited lines and LLPs 0126, 0135, 0141,
   0143, 0144, 0145, 0146, 0148 and 0151.
2. **Regressions.**

   ```sh
   sh scripts/check-flight-yield-return.sh <new report dir>
   ```

   `pnpm check` runs the two tree cfgs with their thirteen mutants. Run
   `pnpm check:llp-refs` and `pnpm check:pairing` on the exact
   committed archive. No runtime, wire or boundary probe is part of
   this LLP.
3. **Gate grading.** Unchanged.
