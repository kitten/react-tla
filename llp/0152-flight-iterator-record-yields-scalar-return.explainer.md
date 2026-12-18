# Record yields of a Flight iterator beside a scalar return

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0151](0151-flight-iterator-record-yields.explainer.md) describes the
yields of distinct fresh records with long text fields between text
items, followed by an `undefined` return. Its B10 leaves record yields
beside a non-undefined return open. This LLP explains the proposed transfer for one return family: the scalar return `r` of Rscalar of
[LLP 0145](0145-flight-iterator-scalar-return.explainer.md), at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.

B3–B4 derive the return writer and client observation from
LLP 0151 B3's state I(M + 1). B5–B8 address completion and dispatch,
the finite block-to-certificate link, demand, service and hint delay.
B11–B14 give the split-consumer check and its safety, mapping and
conditional liveness arguments. LLP 0153 B11 checks the record
counterpart.

B9 distinguishes the prose induction over finite sizes from the
recorded model-checking profiles. All-order coverage remains unmet.

## Behaviour

### B1: Fix the family

Prose-only. Use the family of LLP 0151 B1 with one change. The
generator `g` returns a fixed value `r` of Rscalar (LLP 0145 B1) in
place of `undefined`, after the last item `z[M]`. The return
expression runs no user code, makes no `react-dom` call and no Flight
API call, and its value does not depend on flushes, delivery or demand.

`r` is a primitive. It can equal a scalar field or text item by value.
The done job serializes it at its own writer ID and reads no dedupe
entry (B2–B3). An Rscalar string is shorter than 1024 units, so the
return makes no text definition. A return outside Rscalar stays open
(B10).

The ID bound of LLP 0151 B1 becomes `2 + P ≤ 2^31 - 1`. This is the
bound `1 + R + D` of
[LLP 0126](0126-flight-iterator-producer.explainer.md) B3 with `R = 1`
and `D = P`. The language and realm premises are those of LLP 0145 B1
and LLP 0151 B1. `R0` and `R1` are as in LLP 0151 B1, with this
return.

### B2: The base certificate, field h and the ledger flag

Prose-only. **Proposed transfer from LLP 0126 to `R1`.** The return is a successful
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

The proposed producer correspondence uses I(M + 1) of LLP 0151 B3
as the precondition to the done reaction. The steps for the items do not depend on the return, so they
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

The proposed decoder transfer uses J of LLP 0151 B4 before the
writer row: chunk 1 is the open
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

**C.** The proposed framing transfer uses LLP 0146 B5 to place writer
completion before `s:C`. `s:C` reaches `stopStream`, which calls `close` with the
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
becomes `{done: true, value: r}` (LLP 0145 B4). These cases explain the proposed transfer of
[LLP 0141](0141-flight-observation-service.explainer.md) S3 to the
terminal cell.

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
successor that LLP 0143 B6 item 1 needs, as in LLP 0145 B6. The proposed re-split would partition `W0` and preserve the
regular dispatches at each slice.

**Erasure.** The hint paths do not read or write `nextChunkId` or
`pendingChunks` (LLP 0143 B3, LLP 0144 B4), and they write no dedupe
entry that the done job reads. So `U`, the writer row and the payload
of `s:C` are those of the run of `R0`. With the hint rows erased the
accepted word is `W0`.

**Delay.** After a hint stop, a hint row can fall between an empty text
row and the writer row, or between the writer row and `s:C`, on the
wire (LLP 0146 B5). This changes host write results and the timing of
hint dispatches, not the regular word.

### B9: Source explanation and finite regressions

<a id="b9-proof-and-finite-regressions"></a>

Prose-only. **Induction.** B2–B8 argue in prose for finite `M`, `N ≥ 1`,
`pi ≥ 1` and every `r` of Rscalar, under the bounds and premises of B1.
The argument uses the producer and decoder
induction of LLP 0151 B3 and B4, extended with the done job of B3
in this LLP.
At the recorded bounds, the general argument is prose evidence. Model-checking
evidence covers only the recorded profiles. A broader checked claim
needs a cutoff, and finite acceptance without one needs an explicit
checked-bound ruling for that bound.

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

[`scripts/flight/iterators/yield-return.sh`](../scripts/flight/iterators/yield-return.sh)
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
  direct `C`, and a generator call) with the safety properties of
  LLP 0143, `JobsWhole`, `CloseOrder`, `Refines`, `RetRefines` and nine
  certificate invariants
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
  and `Completes` of LLP 0143 (actual writable close and consumption of
  every modelled wire entry). Controls:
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
supplies no justified bound.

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
  (LLP 0151 B13), the split models of B11 included. LLP 0155 gives
  them in source prose;
- fairness of the certificate on the image of the plain-writer
  composition of LLP 0155 B11 (`FlightSurplusReturn`). LLP 0155 B17
  projects that composition onto the split certificate of B11, with
  `STerminates` on the image, but gives no fairness of the image;
- listener delivery order beyond LLP 0141 B9;
- the other gaps of LLP 0145 B8 and LLP 0151 B10.

### B11: The split consumer

TLA tree/l4/flight-wire/FlightReturnSplitCertificate.tla#SReservation
TLA tree/l4/flight-wire/FlightReturnSplitCertificate.tla#SDoneCell
TLA tree/l4/flight-wire/FlightReturnSplitCertificate.tla#SWriterReady
TLA tree/l4/flight-wire/FlightReturnSplitCertificate.tla#SDefsReady
TLA tree/l4/flight-wire/FlightReturnSplitCertificate.tla#SCellIdentity
TLA tree/l4/flight-wire/FlightReturnSplitCertificate.tla#SListenerLaw
TLA tree/l4/flight-wire/FlightReturnSplitCertificate.tla#STerminates
TLA tree/l4/flight-wire/FlightReturnSplitDemand.tla#RSRefines
TLA tree/l4/flight-wire/FlightReturnSplitDemand.tla#RSMReservation
TLA tree/l4/flight-wire/FlightReturnSplitDemand.tla#RSMDoneCell
TLA tree/l4/flight-wire/FlightReturnSplitDemand.tla#RSMWriterReady
TLA tree/l4/flight-wire/FlightReturnSplitDemand.tla#RSMDefsReady
TLA tree/l4/flight-wire/FlightReturnSplitDemand.tla#RSMCellIdentity

B6 and B7 use the consumer of LLP 0151 B12, whose call attaches a
resolve listener at once. This section carries the split consumer of
[LLP 0153](0153-flight-iterator-record-yields-record-return.explainer.md)
B11 to the scalar return. The modules of B6 and B9 do not change.

**Consumer.** As in LLP 0153 B11. A program calls `next()` for the
ordinals `1, …, M + 1` in order. It can attach a `then` to each
returned cell later, in any order, also to the terminal cell before an
item cell. A call reserves a pending cell with no listener, or returns
the written cell. A `then` with a resolve callback on a pending cell
adds a resolve listener. The first `then` on a resolved cell
initializes it, with or without a resolve callback. A row that resolves
a reserved cell initializes it at once only when it has a resolve
listener. These are the rules of the production client of B4 and
LLP 0153 B4. A development client is not covered.

**Certificate.** `FlightReturnSplitCertificate` extends
`FlightReturnCertificate` of B6. The producer and the transport do not
change. `SDemand` and `SDemandDone` are the calls. `SAttach(c)` and
`SAttachDone` are the attachments. `SReadY` and `SReadC` initialize a
reserved cell at its row only when it has the flag. The difference
from LLP 0153 B11 is the terminal value. The initialization of the
terminal cell, at `C` with a listener or at the first `then` on the
resolved cell, is `Settle` of B6: it reads chunk `U` and sets it to
`"init"`. It reads no definition and makes no object, because `r` is a
scalar (B4). As in LLP 0153 B11, an attachment step is the first `then`
that changes the cell. A `then` with only a reject callback on a
pending cell, a second `then` on a marked cell and a `then` on an
initialized cell are stutters. `SListenerLaw` is the rule of the rows
as a step property, as in LLP 0153 B11.

**Concrete.** `FlightReturnSplitDemand` extends `FlightReturnDemand`.
It adds the split client step `SAbsorb`. This is `Absorb` of B6, except
that the owner row and `C` initialize a reserved cell at once only with
a listener (`Waiting`), and otherwise write a resolved cell. It adds
`SCall`, `SThen(c)`, `SplitSpec` and the transport obligation
`SService`, which is `Service` of B6 with the split client step. The
client, consumer and `DSpec` of B6 are unchanged. Their reserved cells
always have a listener, so `Absorb` and `SAbsorb` agree on them.

**Mapping.** `RS` maps `SplitSpec` to `SSpec` by the mapping `RD` of B6.
`SCall` maps to `SDemand` or `SDemandDone`, and `SThen(c)` to
`SAttach(c)` or `SAttachDone`. Each other step maps as in B6.
`RSRefines` is the refinement. The five `RSM` invariants are the split
invariants under the mapping. B13 gives a prose argument for
`RSRefines` across the admitted profiles.

**Readiness and identity.** The following properties are checked
in the B11 configurations. Their extension to arbitrary admitted
profiles remains open. `SReservation` checks the cell buffer length,
reservation and state constraints, including that a written record
cell with a resolve listener is initialized. The row and attachment
actions account for when a cell without a listener leaves the resolved
state. The terminal cell is pending after the call before
`C`, initialized at `C` with a resolve listener, and otherwise resolved
until a `then` (`SDoneCell`). Chunk `U` is initialized exactly when the
terminal cell is (`SWriterReady`, which is `WriterReady` of B4).
Every definition that a record cell reads is initialized
(`SDefsReady`), and the record cell objects are distinct
(`SCellIdentity`). `SCellIdentity` reads only the item cells. That the
terminal value is `r` and no object is a fact of the actions, not an
invariant: `SReadC` and `SAttachDone` keep `objs` and `bad`. So a model
that refines `SSpec` (`RSRefines` of B13, `SplitRefines` of LLP 0155
B17) makes no certificate object at the terminal cell.

**Obligations.** As in LLP 0153 B11: transport, calls through ordinal
`M + 1`, and weak fairness for each cell’s state-changing attachment.
A pending reject-only `then` leaves that attachment obligation
outstanding. `STerminates` is
`RTerminates` of B7 under all three. `SDrained` is `RDrained` under the
transport alone. B14 gives a prose argument for both properties and their concrete
counterparts across the admitted profiles.

**Checks.** `pnpm check` runs `FlightReturnSplitCertificate.cfg` on the
tree profile of B9 (`U = 5`) with the five invariants, `SListenerLaw`
and `STerminates` under the three obligations: 14,933 distinct states.
It runs `FlightReturnSplitDemand.cfg` on the tree profile of the
concrete model of B9 (`U = 3`, `Want = 3`) with `RSRefines` and the
five `RSM` invariants: 13,748 distinct states, about 57 s.
`return-split.mutants.mjs` has eighteen faults for these two cfgs.
Certificate: a yield row that ignores the resolve listener
(`SReservation`); a `then` on the resolved terminal cell that only sets
the flag (`SDoneCell`); a `then` on the resolved terminal cell that does
not read chunk `U` (`SWriterReady`); a client that drops an item
definition (`SDefsReady`); a `then` that reuses the last object
(`SCellIdentity`); a `then` that leaves a resolved record cell resolved
(`STerminates`); and five faults of `SListenerLaw`: a close that
initializes a reserved terminal cell with no listener, a close that
leaves a reserved terminal cell with a listener resolved, a yield row
that initializes a reserved record cell with no listener, and a `then`
that resolves a reserved record cell or the reserved terminal cell
before its row. Concrete: a call that attaches a resolve listener and a
client close that initializes a reserved terminal cell with no listener
(`RSRefines`); an owner row that ignores the listener
(`RSMReservation`); a reserved terminal cell with a listener left
resolved at `C` (`RSMDoneCell`); a terminal `then` that does not read
chunk `U` (`RSMWriterReady`); a client that drops a definition
(`RSMDefsReady`); and a `then` that reuses the last object
(`RSMCellIdentity`).

[`scripts/flight/iterators/return-split.sh`](../scripts/flight/iterators/return-split.sh)
runs the certificate on four item sequences (the tree, three adjacent
records, one record after a text, and records of three and two fields)
with every split invariant, `SListenerLaw` and `STerminates`, and
`SDrained` under the transport alone. It runs the three controls of
B14 and four witnesses: a listener on the reserved terminal cell before
`C`, an eager and a late terminal cell, and the terminal cell
initialized while a record cell waits for its `then`. It runs
`RSRefines` with the five `RSM` invariants on the tree profile and with
a record last, and the concrete out-of-order witness. The runs of B12,
B13 and B14 are listed there.

**Limits.** As in B9. A listener is a flag. Callback delivery and
listener order are not modelled. Calls past `M + 1` are not modelled.
[LLP 0155](0155-flight-iterator-surplus-next.explainer.md) B17
projects the plain-writer composition of LLP 0155 B11 onto this
certificate, with no fairness of the image (B10). The checks are
finite. B12, B13 and B14 explain the candidate extensions. Their every-size claims remain open.

### B12: Induction for the split certificate

TLA tree/l4/flight-wire/FlightReturnSplitInduction.tla#SInd
TLA tree/l4/flight-wire/FlightReturnSplitInduction.tla#SIndListenerLaw

The general B12–B14 arguments are prose evidence beyond the checked profiles.
The checks cover the profiles each section lists.

**Open every-size claim.** The case analysis explains how preservation of
`SInd` and `ListenerStep` could extend the five split invariants and
`SListenerLaw` to arbitrary admitted scalar-return profiles with demand
through `M + 1`. The checked credit is the fixed scalar certificate and
relation configurations in [R-108](0090-flight.explainer.md#r-108).

**The invariant.** `SInd` is the type of the client state, six
auxiliary invariants and the five split invariants. `Word(a)` is the
sequence of rows that the first `a − 1` jobs push: `X` and `M0`, then
for each item `i` in order its job (the `P(i)` pairs of a record and
its `Y` row, or one `V` row), then the return block `W` and `C`.

- A1 `AuxWord`: `wire ∘ q = Word(it)`;
  `nid = 2 + PBefore(it)`, plus 1 after the return block; `dd = {0}`;
  `debt` is the units of `q` plus the stop unit until `C` is pushed;
  and `closed` is `debt = 0`.
- A2 `AuxChunks`: `chunk[d]` is `"init"` exactly when the pair of `d`
  is among the first `rd` rows of the wire.
- A3 `AuxWrite`: `wi` is the number of `V` and `Y` rows among the
  first `rd` rows.
- A4 `AuxWriter`: `wch ≠ "none"` exactly when `W` is among the first
  `rd` rows.
- A5 `AuxCell`: a cell `c ≤ wi` has `rec = c` and the definition IDs of
  item `c`; a cell `c > wi` has `rec = 0` and no IDs.
- A6 `AuxObject`: no cell value is above `objs`, and a cell has a value
  exactly when it is an initialized record cell.

A4 replaces A4 of LLP 0153 B12, which is about `wrefs`. This word has
no return definition, so A2 has no `xch` part.

**Proposed word lemmas.** The prose induction considers the following
equalities. Its every-size extension remains open:

- W1: the IDs of the item pairs are `2, …, 1 + PTotal`, in push order,
  each once. `W` is the only row at `U = 2 + PTotal = MaxId + 1`.
- W2: as in LLP 0153 B12. The `j`-th `V` or `Y` row has the job `j`,
  and a record `Y` row refers to exactly the IDs of the pairs of its
  own job, which come before it.
- W3: every `V` and `Y` row comes before `W`, and `W` comes before `C`,
  which is last. `W` occurs once.

With A1–A3 and the read order: the `Y` row of the next cell `wi + 1`
reads ready IDs; when `C` is read, `wi = NItems` and `W` is read.

**Base.** In `RInit`, `it = 1`, `q = Word(1)`, `debt = 3`, `closed` is
false, no row is read, every chunk is `"none"`, `wi = 0`, there is no
cell, `ri = 0`, the terminal cell does not exist, `wch = "none"`,
`objs = 0` and `bad` is false. Each clause holds.

**Steps.** The proposed induction requires preservation of `SInd`
in each of the following cases. The
cases of LLP 0153 B12 for `QYield` (here `RYield`), `QFlush` (here
`RFlush`), the read of an item pair, the read of a `V` row, `SReadY`,
`SDemand`, `SDemandDone` and `SAttach(c)` hold word for word: they do
not read `wch`, `wrefs`, `xch` or `tval`. These cases change:

- `RReturn` appends `W` at `nid = U` and `C`, which refers to `U`, so
  A1 holds with `it = NItems + 2`. `nid` grows by 1. The two units of
  `W` and `C` replace the stop unit, so the debt grows by 1. `dd` stays
  `{0}`.
- No `ReadRT` step exists.
- `ReadW`: by W3 `W` was not read before, so `wch = "none"` (A4). By
  `SWriterReady` the terminal cell is not initialized. After the step
  `wch = "resolved"` and `W` is read, so A4 and `SWriterReady` hold.
- `SReadC`: every cell row and `W` are read (W3), so `wi = NItems` and
  `wch ≠ "none"` (A4). With `ri ≤ NItems` the terminal cell was
  `"none"` and becomes resolved, and `wch` does not change. With
  `ri = NItems + 1` it was pending. With a listener it initializes and
  `Settle` runs. The terminal cell was not initialized, so
  `wch ≠ "init"` (`SWriterReady`), and `wch ≠ "missing"`. So
  `wch = "resolved"`, and `Settle` makes it `"init"`. No object is
  made and `bad` does not change. With no listener the cell is
  resolved.
- `SAttachDone`: a pending terminal cell gets the flag, which
  `SDoneCell` allows before `C`. A resolved terminal cell exists only
  after `C` is read (`SDoneCell`), so `W` is read (W3) and
  `wch ≠ "none"` (A4). It is not initialized, so, as for `SReadC`,
  `wch = "resolved"`, and the step initializes the cell and chunk `U`
  together. `objs` and `bad` do not change.

**Listener law.** As in LLP 0153 B12. Only `SReadY` and `SReadC` change
a pending record cell or a pending terminal cell, at the row of the
cell, and each initializes it exactly when it has the flag.

**Auxiliary invariants are needed.** The five split invariants alone
are not inductive. `pnpm check` drops each of A2, A3, A4 and the bound
of A6 in turn from the step check, and `SInd` then fails after one
step. A5 is used in `SAttach`. The script drops A5 on two records of one
field each (`NItems = 2`, `Recs = {101, 201}`). From 1,010,960 initial
states the step check finds a resolved record cell with the wrong refs
that a `then` initializes with `bad` set, so `SDefsReady` fails. This
control is not in `pnpm check`.

**Checks.** `pnpm check` runs `FlightReturnSplitInduction.cfg`: three
items, a record with one field, a text and a record with two fields. It
checks `SInd` and `SIndListenerLaw` on one step from 25,908 initial
states. Two faults fail `SIndListenerLaw` on the step: a close that
initializes a reserved terminal cell with no listener, and a `then`
that resolves a reserved record cell. The four controls above are
faults with the property `SInd`. The script runs the step check and the
reachable-state check on four profiles, and the A5 control.

**Limits.** B12 explains certificate safety. B13 describes the proposed transfer to concrete `SplitSpec`. It covers no call past
`M + 1` and no repeated, aliased, nested or cyclic record. It does not
model callback delivery. It gives no cutoff.

### B13: Induction from the concrete split model to the certificate

TLA tree/l4/flight-wire/FlightReturnSplitRelation.tla#SRel

**Open every-size claim.** The case analysis explains the proposed
`RSRefines` mapping and the transport of the five `RSM` invariants and
`ListenerStep` through `RS`. [R-108](0090-flight.explainer.md#r-108)
records `RSRefines` for the fixed scalar split-demand profile.

The following case analysis explains the candidate extension. The general claim remains open. It uses only the
definitions, the `ASSUME` clauses and Lemma W of LLP 0155 B16. It uses
no checked property as a premise.

**Names.** As in LLP 0153 B13: `N` is the number of regular entries
that some flush has submitted, `m = Len(dec)`, a block is one hint
chunk or `Chunks(k)` of one regular entry, and `EntryWord(a, b)` is
`Chunks(a) ∘ … ∘ Chunks(b)`.

**The relation.** `SRel` has three groups.

- R1, the transport: R1⁻ of LLP 0155 B16 (`WordRel`), and the two job
  clauses of this word (`SRelJobs`): inside a record job no entry of
  that job is submitted (`N < JobStart[1]`), and inside the done job,
  `reg = Writer`, the writer row is not (`N < Writer`).
- R2, the read point: `ReadRel` of LLP 0155 B16. `rd` ends a block of
  `wire`, and `dec = ⟨1, …, m⟩` with `m ≤ N`.
- R3, the client (`SRelClient`): R3 of LLP 0153 B13 as it stands:
  `cw` is the number of items whose last entry is at most `m`, plus one
  when `Done ≤ m`; `cr ≤ Want`; `Len(cl) = max(cw, cr)`; a cell
  `c ≤ cw` has the row `ELast(c)` (or `Done` for `c = NItems + 1`); a
  cell `c > cw` has row `0`, is pending and has no value;
  `wst ≠ "missing"`, and `wst = "none"` exactly when `m < Writer`.

**R1⁻ and R2.** The candidate word relation in LLP 0155 B16 supplies the proposed initial and step cases for the loop model. A
`SplitNext` step is a `Next` step with more conjuncts (`JobNext` and
`SClientStep`), or a consumer step that keeps every variable of the
loop model. This restriction of steps is what the proposed R1⁻ and R2 preservation would use. The job
clauses: the first push of a record job takes `reg` to `JobStart[1]`,
and the push of the writer row takes `reg` to `Writer`. Before it,
`N ≤ reg` (R1⁻), so after it `N` is below the new `reg`. Inside a job
only `Push` and `Read` run (`JobNext`), and neither changes `N`.

**Layout lemmas.** L1, L2 and L5 as in LLP 0155 B16 for the plain word:
the item spans are consecutive from entry 3, then `Writer` and
`Done = Writer + 1 = NReg`. No entry is a return definition. `DefId` is
one-to-one from the item definition entries onto `2 … MaxId`, and
`U = MaxId + 1`. The owner of record `a` refers to the `DefId` values
of its own definition entries. Also, as in LLP 0153 B13: L3,
`CRow(k).u = Len(Chunks(k))` for each entry; `Writer` and `Done` are not
pairs, so each has one chunk and one unit. L4,
`CRows(⟨Writer, Done⟩)` is the block that `RReturn` pushes with
`nid = U` and `it = NItems + 1`. L6, `N ≤ YReg`, and `YReg = Writer − 1`
inside the done job.

**Base.** In `DInit`, `reg = 0`, so `YReg = 2`. The image is `RInit`,
and `SRel` holds with every word empty.

**Producer and transport steps.** As in LLP 0153 B13, with the done job
in place of the return block. `Push` inside a job is a stutter. `Push`
that completes a record job is `RYield`. `Push` of `C`, which completes
the done job, is `RReturn`: `YReg` goes from `Writer − 1` to `Done`, so
`YQ` gains the two rows of L4, `YNid` grows by 1, and `YDebt` gains the
two units of L3 and loses the stop unit. `YIt` becomes
`NItems + 2`, and the dedupe map stays `{0}` in both models.
`RegEntry` is `RFlush` with one row. `End`, hint steps and the other
steps of the loop model are stutters.

**Client read steps.** By R1 and R2 the next block of `wire` is
`Chunks(k)` with `k = m + 1 ≤ N`. The cases are by L1:

- `k ≤ 2`, an item definition, a text item and an owner: as in
  LLP 0153 B13. The owner is `SReadY`. `Waiting` is the certificate
  guard `wi < Len(cells) ∧ cells[wi + 1].lis`. Otherwise `Resolve`
  writes the resolved cell that `SReadY` writes.
- `Writer`: `ReadW`. `wst` becomes `"resolved"` from `"none"`.
- `Done`: `SReadC`. Every earlier entry is read, so `cw = NItems` and
  `wst ≠ "none"`. A cell `NItems + 1` exists only when it is reserved
  and pending (R3), so `Waiting` is `tc.st = "pending" ∧ tc.lis`. With
  it the cell initializes and `Settle(wst)`, the same function as
  `Settle(wch)`, runs. With no listener the cell is resolved with
  `rec = NItems + 1` and no listener. `cw` becomes `NItems + 1`.

The proposed relation requires preservation of R2 and R3 at these
steps, using the cases of LLP 0153 B13.

**Consumer steps.** As in LLP 0153 B13. `SCall` is `SDemand` or
`SDemandDone`, and `SThen(c)` is `SAttach(c)` or `SAttachDone`. On a
resolved terminal cell both run `Settle` and change no object and no
`cbad`. A resolved terminal cell exists only after `Done` is read, so
`wst ≠ "none"`, and the candidate R3 preservation case uses the
`Settle` result that avoids `"missing"`.

**Enablement.** As in LLP 0153 B13: each case shows the guard of the
certificate action on the image before the step. The converse does not
hold, so B13 gives no fairness of the image.

**Checks.** `pnpm check` runs `FlightReturnSplitRelation.cfg`: `SRel`
on the 13,748 reachable states of the tree profile, with one fault, an
entry loop that moves one chunk of a pair (`SRel`). The script runs
`SRel` on six profiles. No one-step check from arbitrary `SRel` states
was run.

**Limits.** The finite B13 result relates the configured models.
The wider safety transfer remains open. The link to
the production client and server is the prose of B4, B5 and B11. It
covers no call past `M + 1`, no development client and no callback
delivery. It gives no cutoff and no a pass for all arrival orders.

### B14: Liveness of the split certificate and of the concrete split model

TLA tree/l4/flight-wire/FlightReturnSplitCertificate.tla#STerminates

**Open every-size claim.** These are the proposed obligations for
an admitted profile of B12 and B13 with no call past `M + 1`. R-108
records the finite checks.

1. `STransportSpec` implies `SDrained`.
2. `SFullSpec` implies `STerminates`.
3. `SServiceSpec` implies `RSMDrained` and `RSMTransport`, for every
   `Want` in `0 … NItems + 1`.
4. With `Want = NItems + 1`, `SFairSpec` implies `RSMTerminates` and
   `RSMFair`.
5. With `Want ≤ NItems`, no behaviour of `SplitSpec` satisfies
   `RSMTerminates`. No such behaviour satisfies `RSMFair` under the
   checked reading of `ENABLED` of LLP 0153 B14. Items 1 and 3 still
   hold.

The following reasoning explains the relationship between the two models. The general claim remains open. It uses
the definitions, the `ASSUME` clauses, `SInd` of B12, `SRel` and
`RSRefines` of B13, and the method and the `ENABLED` paragraph of
LLP 0153 B14. R-108 records the finite evidence. The models are the
benign successful runs of B1. B14 makes no claim about the production
server, the host, the production client or callback delivery.

**Part a: the certificate.** The candidate certificate argument adapts T1–T4 of LLP 0153 B14 as follows. `L = Len(Word(NItems + 2))` and
`μ = 3L − Len(wire ∘ q) − Len(wire) − rd`. `RReturn` adds two rows to
`q`. In T2 the disjuncts of `SRead` are `Read` for `X`, `M0`, an item
`T` row or a `V` row, and `SReadY`, `ReadW` and `SReadC` for `Y`, `W`
and `C`. No return pair exists. In T4, `GT` gives that every row is
read, so `wi = NItems`, `W` is read, `wch ≠ "none"` (A4) and
`wch ∈ {"resolved", "init"}` (`SWriterReady`). `SReservation` gives
`Len(cells) = NItems` with each cell resolved or initialized. This is
the body of `SDrained`. The proposed certificate argument uses `μ` under `STransport` for item 1 and `ν` under `SCalls ∧ SHandlers` for item 2. At its end `tc` is initialized, so
`wch = "init"` (`SWriterReady`). Together with `GT`, this identifies the intended `STerminates` goal. No return definition is owed. The argument that each of the
three obligations is needed is that of LLP 0153 B14.

**Part b: the concrete split model.** The candidate concrete argument uses the C0–C6 obligations of LLP 0153 B14 and their plain-word interpretation in LLP 0155 B16 step 2. The changes: the lifted step is `SLift`, and its added
conjunct `SClientStep` can always be met, because each case of
`SAbsorb` and of `Settle` can be met. No read waits for a client, so
`SLift(Read)` is enabled exactly when `rd < Len(wire)` (C1 with R2).
`InJob` is `InBlock ∨ reg = Writer`, and every job ends at or before
`Done = NReg`. The proposed progress argument targets stable `GC = closed ∧ rd = Len(wire)`.

At `GC`, `fl = "idle"` gives `sub = ⟨⟩`, `closed` gives `N = Done`
(R1⁻) and R2 gives `m = N`. So the image has `YClosed`, every row read,
`YReg = Done` and `YIt = NItems + 2`, the intended `GT` goal. The
proposed transfer needs the B12 and `RSRefines` obligations to use
`SInd`. It would use T4 for `SDrained` and T3 for continued
disablement of the four image transport actions.

Item 3 would use progress to `GC` for `RSMDrained`, and `RSRefines` plus disabled image guards after `GC` for `RSMTransport`. This proposed argument does not use `Want`.
Item 4: as in LLP 0153 B14 with `ν'`, under `SCallsC ∧ SHandlersC`. If the measure reaches the goal of all cells initialized and `cr = NItems + 1`, `RSMWriterReady` supplies `wch = "init"` for the intended `STerminates` image. The disabled call and attachment guards at that goal are the proposed basis for transferring `RSMFair`. Item 5: as in LLP 0153
B14. `cr ≤ Want < NItems + 1`, so the image never has
`ri = NItems + 1`. The guard of `SDemand` or `SDemandDone` stays true on
the image, so `RS!SCalls` fails in the checked reading.

**The image of `sub`.** As in LLP 0153 B14, the image can show an
enabled certificate action that no concrete step can take before `End`,
a job end or a drain. Part b does not use the premise of LLP 0153 B13
that rules this out. It uses the eventual disablement at `GC`.

**Checks.** The script runs these cases on the tree profile of B11:
`SFairSpec` at `Want = 3` with `RSMTerminates` and `RSMFair`, which
passes; `SCallSpec`, `SHandlerSpec` and `SUnservedSpec` with
`RSMTerminates`, which each fail; `SServiceSpec` at `Want = 3` and at
`Want = 1` with `RSMDrained` and `RSMTransport`, which pass; and
`SFairSpec` at `Want = 1` with `RSMFair`, which fails, as item 5
states. These runs establish only the listed finite cases. The `ENABLED` probe
of LLP 0153 B14 is not run again.

**Limits.** Each of these is outside B14:

- source liveness: that the production server and host give `SService`,
  that a healthy writable drains (LLP 0135), and that a real consumer
  makes its calls and attachments;
- callback delivery and listener order: a listener is a flag;
- calls past `M + 1`, a development client and the gaps of B10;
- the TLA+ semantics of `ENABLED` under `INSTANCE` beyond the two
  checkers of LLP 0153 B14;
- fairness of the certificate on the image of the plain-writer
  composition of LLP 0155 B11. LLP 0155 B17 gives the projection onto
  the certificate of B11 and the analogue of `SplitTerminates` of
  LLP 0155 B14 for it, but no fairness of the image.

B14 gives no cutoff, no a pass for all arrival orders and no proof reuse claim.

<a id="b15"></a>
### B15: Check all reserved calls through scalar completion

TLA tree/l4/flight-wire/TracePublicationSource.tla#ScalarService

Use [LLP 0146 B10](0146-flight-publication-block.explainer.md#b10).
For the scalar writer require two grants at the writer and five at
completed C on early demand. All pre-demand samples stay empty on late
demand. Both paths deliver exactly the five call positions in order.

## Boundary contract

**Producer.** LLP 0151 B1 for the items and B1 here for `r`. LLP 0148
B2 and B2 here for the pinned flag.

**Transport.** As in LLP 0151, with the four events of B5 kept apart.

**Client.** As in LLP 0143. The consumer program is fixed and does not
depend on host hint effects.

**Not covered.** B10.

## Sources

- OBSERVED B15, `Source packages/react-client/src/ReactFlightClient.js:4234@bd1b10d8245d`.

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
when the terminal cell is. That cell then holds `{done: true, value: r}`.
The writable closes only after the C submission, with the destination set. The
terminal cell does not depend on the server completion or the actual
close. With separate calls and `then` attachments, a reserved cell
initializes at its row only with a resolve listener, and chunk `U` is
still initialized exactly when the terminal cell is.

## Model

`FlightReturnCertificate` extends `FlightYieldCertificate` (LLP 0151)
with the done job, the writer chunk and the terminal readiness.
`FlightReturnDemand` extends `FlightIteratorHintsFlush` (LLP 0143) with
the derived entries of LLP 0151, the writer row, `C`, a client and a
consumer, and maps to `FlightReturnCertificate` (B6). Both omit the
text, `r`, the byte content of the rows and the dispatcher. B9 lists
the profiles, witnesses, controls and mutants. B2–B8 give the prose argument.
`FlightReturnSplitCertificate` and `FlightReturnSplitDemand` are the
split consumer of B11. They extend the two models above, which do not
change. `FlightReturnSplitInduction` extends the split certificate with
`SInd` of B12 and its one-step check. `FlightReturnSplitRelation`
extends `FlightReturnSplitDemand` and `FlightSurplusWordRelation`
(LLP 0155 B16) with the relation `SRel` of B13.

## Rulings

[R-108](0090-flight.explainer.md#r-108) records the exact checked profiles.
The every-size extension remains open.

At the checked bounds, [LLP 0155 B18](0155-flight-iterator-surplus-next.explainer.md#b18-checked-bound-for-a-completed-program-across-the-return-writers)
checks return ownership and joint completion through two surplus calls
for the exact owed programs in its runbook. This adds finite terminal,
surplus and completion evidence only, not callback delivery, arbitrary
wire slicing or composition coverage.

the surplus-read and late-pipe failures each remain one exact counted FAIL. The all-order coverage coverage requirement is
still unmet, with no qualified pass. No cutoff and no proof reuse claim. The
[failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the applicable decisions.

## Verification and completion

At bd1b10d8245d, `pnpm flight publication-source` checks the fixed B15 cases. Dropping the final surplus listener violates `ScalarService`. These are R-129 observations.

1. **Prose argument.** B2–B8 with the cited lines and LLPs 0126, 0135, 0141,
   0143, 0144, 0145, 0146, 0148 and 0151. B12 for the safety
   invariants of the split certificate, B13 for `RSRefines` and B14
   for the liveness of the two split models, with LLPs 0153 and 0155.
2. **Regressions.**

   ```sh
   pnpm flight yield-return -- <new report dir>
   pnpm flight return-split -- <new report dir>
   ```

   `pnpm check` runs the two tree cfgs with their thirteen mutants, the
   two split cfgs of B11 with their eighteen faults, the induction cfg
   of B12 with its four controls and two listener faults, and the
   relation cfg of B13 with its one fault. Run
   `pnpm check llp-refs` and `pnpm check pairing` on the exact
   committed archive. The pinned production replay of LLP 0155 B18
   uses archive `b6d3ed7e37d7ec1c6e52be8ac3058befa3b3c0d4`,
   whose runbook records the commands for React `f732f2ad70f3`.
3. **Gate grading.** Unchanged.

<!-- Ruling records -->

## Checked-bound ruling for LLPs 0152–0154

Support **terminal calls**, **surplus calls** and **completion** for the
exact four-call owed profiles below. The completion cell means writable
close, dispatch and initialized owed results under the stated service
and caller premises. It does not mean application callback delivery.
Do not promote the word/blocks/slicing, attachments/callbacks or
composition/decoded convergence cells from this batch. No general source liveness,
arbitrary byte partitions, cross-reader behavior or cutoff follows.

### Checked profiles

At React `f732f2ad70f3`, use the successful webpack Node production
single-shot family, one root hint and one record item after suspension.
The concrete item is a fresh `{leaf: longString}` with a leading dollar
and 1365 ASCII `a` units. The return is `42`, a fresh `{leaf: 42}`, a
fresh `{leaf: longString}` with 1366 copies of `é`, or that last
string itself. All runs use one root `prefetchDNS` and no generator hint
or consumer reentry. The machine also admits program steps during a
wake, but the paired source traces do not exercise them.

The exact transport parameters come from the existing three owed cfgs
and the explicit overrides in the runner. Common parameters include
`NItems=1`, `Recs={101}`, `NCalls=1`, `Repeats={}`, `NRoot=2`,
`View=8`, `Accepting=FALSE`, `Prefix=Gap=Want=0`, `HBytes={102}`
and no direct entries. Byte sizes are normalized. A Read of a text pair
dispatches a whole row, not a parser step at every byte. Each run has
`Calls=NeedCalls=4` and `NeedThens={1,2,3,4}`.

| Return | Resolved writer | Terminal read IDs | Extra return object |
| --- | --- | --- | --- |
| Scalar | 3, no definitions | 3 | No |
| Inline record | 3, no definitions | 3 | Yes |
| Record with one long field | 3, field at 4 | 3, 4 | Yes |
| Long text | 3, text at 4 | 3, 4 | No |

The four configurations use the existing producer, transport, decoder
and surplus controller, not a replay-only liveness model. B18
`ReturnOwnership` checks concrete read sets in addition to the mapped
controller laws. Both the item and the terminal read their own
definitions when initialized. A surplus reads nothing. Early
reservations are filled by the close loop with undefined, whereas a
call beyond the buffer after close returns an already initialized
undefined result. The model does not equate the wrappers' own keys.

The safety run has no fairness. The completion run adds weak fairness
of the lifted producer, flush, drain, close and read actions, close
loop and wake-end, calls through ordinal four, and each owed
state-changing resolve attachment. A fast result already satisfies
the initialization obligation even though its `then` does not change
modeled state. `CompletedProgram` requires simultaneous completion.
It does not infer progress from the safety invariant or treat arbitrary
user code as fair. Actual writable close, complete dispatch and a
finished client close loop are separate conjuncts.

### Source correspondence

LLPs 0152–0154 B3–B5 give the producer ownership, allocation and client
interpretation of the writer. The first definition is at 2, the writer
at 3, and the close row at stream 1 refers to 3. The optional writer
definition at 4 precedes 3 on the wire. Only the terminal parses that
reference. LLP 0155 B2–B7 gives the source steps for the close loop,
post-close fast path and resolve attachment.

The source runner checks exact captured production bytes and replays
whole rows into the pinned client. For each family there is a mixed
trace with calls 1–3 reserved with readers before the item and call 4
after EOF, and a late trace with all four calls after EOF. Check root
acquisition, literal row dispatch, EOF, payloads, distinct result
objects, and the presence or absence of the surplus wrapper's own
`value` key. Conform the projected controller events against
`FlightSurplusNext`, with the bounded `Then` alternatives named for
the trace checker. `EndWake` denotes return from the synchronous
listener in that projection. It does not observe internal chunk reads
or fit producer timing to the transport model. The eight finite
traces corroborate the source interpretation, not the fairness claim
or equality of callback order, delivery, or side effects.

### Reproduce

Use existing local artifacts. The verified native everystate 0.4.7
binary had SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.

```sh
pnpm --offline --config.verify-deps-before-run=false flight owed-returns -- <new-report-dir> [native-everystate]
pnpm --offline --config.verify-deps-before-run=false flight owed-returns-source --mode production -- <pinned-.react-dir> \
  <new-report-dir> <native-everystate>
```

| Profile | Safety and completion | Generated / distinct in each | Depth |
| --- | --- | ---: | ---: |
| Scalar | PASS | 102252 / 40589 | 50 |
| Inline record | PASS | 102252 / 40589 | 50 |
| Record with one long field | PASS | 140162 / 50337 | 53 |
| Long text | PASS | 140162 / 50337 | 53 |

The positive queues exhausted. In each profile, excluding mixed
completion yields a reachable counterexample, omitting Read fairness
violates joint completion, and charging the writer read to a surplus
cell violates ownership. The runner also keeps the original three
owed configurations and their controls. The three alternate cfgs
register the four-call checks and their controls with the normal suite.
The runner derives the inline record profile from the record alternate
by removing the return definition entry and keeping the record writer.

See [finite verification finite ruling for callbacks on successful record-yield returns](0154-flight-iterator-record-yields-long-text-return.explainer.md#finite-verification-finite-ruling-for-callbacks-on-successful-record-yield-returns).

## Record yield slices

This checked-bound ruling closes one **word/blocks/slicing** cell each in LLPs 0152–0154,
only for the four exact B18 profiles in the
[owed return runbook](0152-flight-iterator-record-yields-scalar-return.explainer.md#checked-bound-ruling-for-llps-01520154) and the bounded cuts
below. The two LLP 0153 profiles share one family cell. This evidence
does not extend the terminal, surplus, attachment/callback, completion
or composition/decoded convergence cells.

For source correspondence, the pinned `processBinaryChunk` retains the
partial ID, tag, length and buffered body slices between invocations.
For the captured tags, adding contiguous bytes to that state without
crossing a row end does not dispatch. At a newline or at exhaustion of
a nonempty length row, it dispatches the assembled body and resets
the framing state, then continues in the same slice if bytes remain.
Thus the future framing state depends on the received prefix, not its
earlier cut pattern. The TLA+ model abstracts body contents to lengths.
The public `createFromNodeStream` replay checks the actual decoded
bodies with the pinned build's row probe. It tests each landmark edge
in a full replay with a contiguous prefix and suffix, then tests
taking every cut in one replay. It checks no premature dispatch,
ordered coalesced dispatch, root acquisition and a separate EOF.
It does not issue new iterator demand or test callback timing.

| Return | Bytes | Landmarks | Source edge replays |
| --- | ---: | ---: | ---: |
| Scalar | 1461 | 42 | 861 |
| Inline record | 1470 | 42 | 861 |
| Record with long field | 4211 | 53 | 1378 |
| Long text | 4202 | 53 | 1378 |

No arbitrary endpoint, malformed byte stream, empty text row, alternate
host pressure schedule, or other author or renderer is certified.

### Reproduce

Use prebuilt pinned React artifacts and everystate 0.4.7. Run the
normal-suite slice check and its registered controls, the normalized
word check, and the pinned source replay.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightRecordYieldSlices
pnpm --config.verify-deps-before-run=false --offline flight owed-returns -- --record-yield-word <new-report-dir> <native-everystate>
pnpm --config.verify-deps-before-run=false --offline flight record-yield-slices-source --mode production -- <pinned-.react-dir> <native-everystate>
```

The byte state graph exhausted at 22,072 generated and 1,330 distinct
states. The normalized graphs exhausted at 102,252 generated and
40,589 distinct states each for scalar and inline record, and 140,162
generated and 50,337 distinct states each for long-field record and
long text.

Forgetting partial text-header state violates the prefix check.
Exclusion controls require reachable cuts in a text header, item or
return payload, a receive that dispatches multiple rows, and a state
with the whole word consumed.
