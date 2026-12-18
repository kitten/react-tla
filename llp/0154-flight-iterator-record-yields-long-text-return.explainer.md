# Record yields of a Flight iterator beside a long text return

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0153](0153-flight-iterator-record-yields-record-return.explainer.md)
proves the record yields of
[LLP 0151](0151-flight-iterator-record-yields.explainer.md) beside a
distinct fresh flat record return. Its B10 leaves a long text return
open. This LLP closes that gap at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea` for the return family Rlong
of [LLP 0148](0148-flight-iterator-long-text-return.explainer.md): a
primitive string of 1024 or more UTF-16 units, with the Unicode, length,
representation, allocation, host and realm conditions of LLP 0148 B1.

B3–B4 derive the long-text definition, outline writer and client
observation from LLP 0151 B3's state I(M + 1). B5–B8 give the
completion and dispatch boundary, the finite block-to-certificate
link, demand, service and hint delay.

B9 distinguishes the prose induction over finite sizes from the
recorded model-checking profiles. All-order coverage remains unmet.

## Behaviour

### B1: Fix the family

Prose-only. Use the family of LLP 0151 B1 with one change. The
generator `g` returns a value `r` in place of `undefined`, after the
last item `z[M]`. `r` is in Rlong: it satisfies items 1–7 of LLP 0148
B1. The realm, host, allocation and string framing premises are those
of LLP 0148 B1 and LLP 0151 B1 together.

**No new admission.** This LLP admits no input that LLP 0148 B11 or
LLP 0151 B10 excludes. A `String` object, a string shorter than 1024
units, a lone surrogate, a UTF-8 length over `2^31 - 1`, a modified
`Date[Symbol.hasInstance]` or `Function.prototype[Symbol.hasInstance]`,
taint entries, authored ledger use and a configuration without
`byteLengthOfChunk` stay outside the family. So do repeated, aliased,
nested and cyclic records, and every dirty or stopped path.

**Equal strings.** `r` can be equal to a text item or to a long record
field. A string never gets a dedupe entry and never reads one (B3). So
equality with an earlier string changes no step, and `r` gets its own
ID.

**ID bound.** `3 + P ≤ 2^31 - 1`. This is the bound `1 + R + D` of
[LLP 0126](0126-flight-iterator-producer.explainer.md) B3 with `R = 1`
and `D = P + 1`. `R0` and `R1` are as in LLP 0151 B1, with this return.

### B2: The base certificate, field h and the ledger flag

Prose-only. **LLP 0126 certifies `R1`.** `r` is a raw text leaf of
Unicode scalar values (LLP 0148 B3). LLP 0126 B2 gives the return block
"the return definitions, outline model and `C`". LLP 0126 B3 counts
`R = 1`, `D = P + 1` and `J = T`. So the maximum ID is `3 + P`, and the
lifetime count of pending units is `6 + M + T + 2P`. B3 re-derives these
facts from the pinned source.

**Composition with field `h`.** The record and text jobs are those of
LLP 0151 B2. The done job reads `nextChunkId`, the row-size counter and
the task context. It reads no dedupe entry. Field `h` reserves no ID
(LLP 0143 B2 item 1). So the done job pushes the same three entries in
the runs of `R0`, `R` and `R1`. The base word `W0` of `R0` is the base
word of LLP 0151 B2 with the text pair and the writer row inserted
directly before `s:C`: `5 + T + N + P` regular entries.

**Ledger flag.** The record and text jobs reach the steps of LLP 0151
B2. The done job reaches the steps of LLP 0148 B2: the outline task gets
a unit and a creator, its retry runs in the unit frame, and
`completeWork` returns before any push. The string walk makes no dedupe
read, so it does not call `recordUnitReference`. On the client every
reference is `$` followed by a lowercase hex ID. For IDs of 10 or more
the first character can be `a` to `f`. LLP 0151 B2 checks that no case
of `parseModelString` is a hex digit. So the bridge of LLP 0148 B2 holds
for this family.

### B3: The producer: the done job

TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QIdsMonotone
TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QReturnRefs
TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QDebit

By the induction of LLP 0151 B3, I(M + 1) holds before the done
reaction. The item steps do not depend on the return. I(M + 1) gives:

1. `nextChunkId` is `2 + P`, and no pushed row refers to an ID of
   `2 + P` or more.
2. The dedupe map holds only the root task entries.
3. `pendingChunks` is the stop unit plus the units of the pushed
   regular entries that are not yet submitted.
4. The stream task is `PENDING` and in the abortable set.

The reaction finds the entry done and the value not `undefined`, so it
calls `outlineModel`
(`Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`).
The steps of LLP 0148 B4 follow in the same order. Only these facts of
that source explanation depend on the state:

- **Shifted ID.** `outlineModel` creates the task with `keyPath` null
  and `implicitSlot` false
  (`Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`,
  lines 4231–4235). `createTask` takes `nextChunkId++`
  (`Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`).
  By item 1 this is `U = 2 + P`. It is larger than every item
  definition ID `2, …, 1 + P`, and different from the stream ID 1 and
  the root ID 0. The task adds one pending unit.
- **No dedupe entry.** `r` is not an object, so `createTaskWithID`
  writes no entry
  (`Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`,
  lines 3505–3514). The map stays as item 2 gives it.
- **modelRoot.** The retry sets `modelRoot` to `r` before the walk
  (line 7754 of
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
  So the stale value that LLP 0151 B3 notes is replaced before the
  walk. The walk takes the string branch
  (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`).
  That branch reads neither `modelRoot` nor the dedupe map. The retry
  then sets `modelRoot` to the result string (line 7778). The done job
  is the last job of the stream, so no later job reads it.
- **Text ID.** The string branch runs the taint test
  (`Source packages/react-server/src/ReactFlightServer.js:776@f732f2ad70f3`)
  and adds `|r|` to the row-size counter. That counter is read only in
  object branches, which this walk does not reach. A final `Z` reads the
  empty key of the shared empty root
  (`Source packages/react-server/src/ReactFlightServer.js:7711@f732f2ad70f3`),
  which gives `undefined` by LLP 0148 B1 item 7. `|r| ≥ 1024`, so the
  walk calls `serializeLargeTextString`
  (`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`).
  `nextChunkId` is `U + 1` after the outline task. So the text takes
  `U + 1 = 3 + P`, adds one unit, and `emitTextChunk` adds the header
  unit and pushes the pair `hex(U + 1):T…,` and `r` with
  `queueAtomicPair`
  (`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`).
  The walk returns `"$" + hex(U + 1)`
  (`Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).
- **Writer row.** The result is a string. So the retry calls
  `stringify` on it, with no second walk and no escape, and pushes the
  row `hex(U):"$…"` and LF
  (`Source packages/react-server/src/ReactFlightServer.js:7813@f732f2ad70f3`,
  lines 7817–7818,
  `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`).
  It adds no unit. Then the reaction pushes `s:C` with the payload
  `"$" + hex(U)`, in the same job
  (`Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`).

**Consequences.**

- **Allocation.** The done job reserves `U` and then `U + 1`, each once.
  So the maximum ID is `3 + P`, and `nextChunkId` ends at `4 + P`. In
  push order the text pair comes before the writer row. So the IDs
  increase in reservation order, not in push order.
- **Dedupe.** The done job writes no dedupe entry and reads none. The
  map after the job is the map of item 2.
- **Debt.** The job adds three units: the outline unit, the definition
  unit and the header unit. The lifetime count is `6 + M + T + 2P`. The
  regular loop debits two units for the pair and one for each newline
  row
  (`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
  The stop unit stays owed until `s:C` is submitted.
- **Reference chain.** The pair is the only row at `U + 1`. The writer
  row is the only row at `U` and refers to exactly `U + 1`. `s:C`
  directly follows the writer row and refers to exactly `U`. No other
  row refers to `U` or `U + 1`. So the chain is `C` to `U` to `U + 1`,
  and the push order is definition, then owner, then `C`.

So the pair, the writer row and `s:C` form one publication block of
[LLP 0146](0146-flight-publication-block.explainer.md) with `k = 3`, as
in LLP 0148 B5, after the last item.

### B4: The decoder: the text chunk, the writer chunk and the terminal cell

TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QWriterReady
TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QDefsReady
TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QCellIdentity
TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QDoneCell

By LLP 0151 B4, J holds before the first entry of the done job: chunk 1
is the open stream, the write index is `M`, and the only chunks with an
ID of 2 or more are the initialized item definitions `2, …, 1 + P`.

**Text pair.** The pair at `U + 1` is a `T` row with `L ≥ 1024` body
bytes. The client reads the hex ID and the header, then exactly `L`
bytes, and calls `resolveText`
(`Source packages/react-client/src/ReactFlightClient.js:6209@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6022@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`).
No earlier row has the ID `U + 1` or refers to it (B3). So chunk
`U + 1` is new and initialized with the decoded string, with no
listener
(`Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`).
By LLP 0148 B7 that string is `r`.

**Writer row.** The first byte after `U:` is `"`, so the row is an
untagged model row at its only LF
(`Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`).
No chunk `U` exists, so the client makes a new resolved chunk `U` with
no listener. The row is not at the stream ID, so it changes no iterator
cell.

**C.** By LLP 0146 B5 the client completes the pair, then the writer
row, then `s:C`, in every split. `s:C` reaches `stopStream` and `close`
with the payload `"$U"`
(`Source packages/react-client/src/ReactFlightClient.js:6084@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
`close` writes the terminal cell at the write index `M`, the ordinal
`M + 1`
(`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`).

**Branches.** As in LLP 0153 B4. A call of `next()` reserves a pending
cell with no listener, or returns the written cell
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
Only a `then` with a resolve callback adds a resolve listener; a `then`
with only a reject callback adds none
(`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
lines 375–388).
**Early**: the cell has a resolve listener at the dispatch of `C`.
`close` resolves it
(`Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`),
and it initializes at once, because `resolveModelChunk` initializes only
when a resolve listener is present
(`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
lines 1034–1041).
**Late**: the cell has no resolve listener at `C`. `close` makes a new
resolved cell
(`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`),
or resolves the reserved cell with no resolve listener. Its next
`then`, with or without a resolve callback, initializes it.

**Initialization and value.** In both branches `initializeModelChunk`
parses the terminal cell
(`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
Its member `value` is `"$U"`, a reference
(`Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`).
`getOutlinedModel` reads chunk `U` and, because it is resolved,
initializes it at once
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
In the early branch this is the dispatch of `C`, after the pair and the
writer row. In the late branch it is a `then` after that dispatch. So
chunk `U` is resolved and chunk `U + 1` is initialized at this read.
`JSON.parse` of chunk `U` gives the string `"$" + hex(U + 1)`.
`reviveModel` calls `parseModelString`, and the second character is a
hex digit, which is no case. So the string is a reference, and
`getOutlinedModel` returns the string of the initialized chunk `U + 1`
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
No dependency is pending. So chunk `U` becomes initialized with `r`,
and the terminal cell becomes `{done: true, value: r}`. Premise S3 of
[LLP 0141](0141-flight-observation-service.explainer.md) for the
terminal cell is derived.

**No terminal object.** The value is the string `r`. Strings compare by
value, so this is the observation of `r` in the base input. The return
makes no object other than the result object of the cell, which the
models do not count (LLP 0151 B13). So no record cell object is the
value, and no identity claim is needed.

**Dependency.** Chunk `U` is read only inside the initialization of the
terminal cell, and chunk `U + 1` only inside the initialization of
chunk `U`. So chunk `U` is initialized exactly when the terminal cell
is. Without a `then` on the cell of ordinal `M + 1`, chunk `U` stays
resolved and `r` is not observed. The order of this initialization and
the record cell initializations depends on the `then` attachments, as
in LLP 0153 B4. It does not follow from the order of the calls.

**EOF.** The EOF sweep errors only pending chunks and open controllers
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
Chunk `U` is resolved or initialized, chunk `U + 1` is initialized, and
the stream controller is closed. So a terminal cell first read after
EOF still gives `{done: true, value: r}`.

### B5: Submission, completion, close and dispatch

TLA tree/l4/flight-wire/FlightRecordReturnDemand.tla#QJobsWhole
TLA tree/l4/flight-wire/FlightRecordReturnDemand.tla#QCloseOrder

**Cuts.** By LLP 0146 B2–B4 for the block of B3, the whole block is
queued before a flush submits the pair. A `false` sample after the pair
or after the writer row is a pressure cut, and no close falls inside
the block. LLP 0148 B6 gives the local write conditions of each entry,
with two changes. The pair header is `hex(U + 1):T`, the hex length and
`,`: at least seven bytes. The writer row has
`|hex(U)| + |hex(U + 1)| + 5` bytes, at most 21, so it is staged. The
cuts of the item blocks are those of LLP 0151 B5 and B6.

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
with the actual close. The pair carries its own two units, so the stop
unit is still the last unit owed when `s:C` is submitted. B4 uses only
the dispatch of `C` and the terminal `then`. It does not use the server
completion or the actual close.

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

The models are those of LLP 0153 B6 with `RetText` set and `RetP = 1`.
No new module is needed, because the done job has the shape of a record
return with one long field: one pair at `U + 1`, the writer row at `U`,
which refers to it, and `C`, which refers to `U`. The job adds three
units. The `C` row uses the existing stop unit.
`RetText` changes three things:

- `QReturn` writes no dedupe entry. The mapping gives the dedupe map
  `{0}` after the done job too.
- The initialization of chunk `U` reads the text definition and makes
  no object. `tval` and `tobj` stay 0.
- `QIdsMonotone` and `QWriterReady` state these two facts.

The alternate cfgs `FlightRecordReturnCertificate.alt.cfg` and
`FlightRecordReturnDemand.alt.cfg` are the tree profiles of LLP 0153
with `RetText`. `QRefines` is `QD!QSpec`. `QMWriterReady`,
`QMDefsReady`, `QMCellIdentity` and `QMDoneCell` are the certificate
invariants under the mapping. `QJobsWhole` and `QCloseOrder` are
properties of the concrete model. The direction is from the concrete
model to the certificate.

### B7: Demand, service and completion

TLA tree/l4/flight-wire/FlightRecordReturnCertificate.tla#QTerminates

The return adds no demand. Chunks `U` and `U + 1` are read only inside
the initialization of the terminal cell (B4), and they never have a
listener. Demand and service are the separate premises of LLP 0151 B12.
A demanded ordinal is a call with its `then`. With service and demand
through ordinal `M + 1`, the observed iterator gives the items of
LLP 0151 B8 in order and then `{done: true, value: r}`. The root record
has field `h` equal to `null`. Without a `then` on the cell of ordinal
`M + 1`, `r` is not observed, and complete receipt or EOF does not
change that. A call past `M + 1` gets done with value `undefined` and
does not read chunk `U` ([LLP 0155](0155-flight-iterator-surplus-next.explainer.md) B5–B6, in source prose). The
models have no such call (LLP 0151 B13). The
client hint dispatches are `Hcert` of
[LLP 0144](0144-flight-generator-hints.explainer.md) B3, once each and
in order.

`QTerminates` states that, with service and demand through the terminal
ordinal, the debt reaches zero, every row is read, and every item cell,
the terminal cell, chunk `U` and the text definition are initialized.
`QDrained` states that, under service with no fairness of the terminal
call, every row is read, the text definition is initialized, and chunk
`U` is resolved or initialized. The terminal call can still run under
this spec and initialize the resolved writer through the terminal cell.

### B8: Empty predecessor, hint projection and delay

Prose-only. **Empty predecessor.** In `W0` the entry after an empty text
item is a text pair, pair 1 of an item block (LLP 0151 B7), or, when the
empty text item is the last item, the first entry of the done job. That
entry is the pair at `U + 1`. Its header starts with a hex digit and has
at least seven bytes, so its first byte is never its last byte. Its body
has `L ≥ 1024` bytes. So it is a length row with a nonempty body, the
successor that LLP 0143 B6 item 1 needs (LLP 0148 B8).

**Hint projection.** The admitted hint sites are those of LLP 0143 and
LLP 0144. Their paths do not read or write `nextChunkId` or
`pendingChunks` (LLP 0143 B3, LLP 0144 B4), and they read and write no
dedupe entry. So `U`, `U + 1`, the length `L`, the writer row and the
payload of `s:C` are those of the run of `R0`. With the hint rows erased
the accepted word is `W0`. The client hint dispatches project to
`Hcert` of LLP 0144 B3.

**Delay.** After a hint stop, a hint row can fall between two entries of
the done job on the wire, and `s:C` can be submitted while a hint row is
still queued (LLP 0146 B5). This changes host write results and the
timing of hint dispatches, not the regular word.

### B9: Source explanation and finite regressions

<a id="b9-proof-and-finite-regressions"></a>

Prose-only. **Induction.** B2–B8 argue in prose for finite `M`, `N ≥ 1` and
`pi ≥ 1`, under the bounds and premises of B1. The argument uses the producer and decoder
induction of LLP 0151 B3 and B4, extended with the done job of B3
in this LLP.
At the recorded bounds, the general argument is prose evidence. Model-checking
evidence covers only the recorded profiles. A broader checked claim
needs a cutoff, and finite acceptance without one needs an explicit
checked-bound ruling for that bound.

**Finite regressions.** `pnpm check` runs the two alternate cfgs:

- `FlightRecordReturnCertificate.alt.cfg`: an empty text, a record with
  two fields, an empty text and a record with one field, then the text
  return, so `U = 5` and the text ID is 6. It checks the seven
  certificate invariants of B3 and B4 and, under fairness of the
  terminal call, `QTerminates`.
- `FlightRecordReturnDemand.alt.cfg`: a record with one field, an empty
  text, the text pair at ID 4, the writer row at `U = 3` and `C`, one
  hint call and a consumer that calls `next()` three times. It checks
  `QJobsWhole`, `QCloseOrder`, `QMWriterReady`, `QMDefsReady`,
  `QMCellIdentity`, `QMDoneCell` and `QRefines`.

`record-return.mutants.mjs` has five named faults for this LLP on the
alternate cfgs: a dedupe entry for `r` and the text pair at the writer
ID (`QIdsMonotone`); an object made for the text value
(`QWriterReady`); and, on the concrete model, an object made for the
text value and an early terminal cell that does not read chunk `U`
(`QMWriterReady`).

`pnpm flight record-return -- <new-report-dir> text` runs:

- the certificate on six profiles (the tree, three adjacent records, a
  record first with texts between, one record between two texts,
  one record alone with `U = 3`, and records of three and two fields with `U = 7`) with
  `OwnRefs`, `Reservation` and the seven invariants; `Completes` and
  `QTerminates` with the terminal call, and `Drained` and `QDrained`
  without fairness of the terminal call; a control where `QTerminates`
  fails without that fairness; and five witnesses: the terminal cell
  reserved at debt zero, eager, late, chunk `U` waiting at the end, and
  the text value beside two record cell objects with no new object;
- the concrete model in nine runs (the tree at `Want = 3`, 2 and 0, a
  record last, two records with a text between at `U = 5`, an accepting
  writable with a direct text content and a direct writer row, a direct
  text content, a direct `C`, and a generator call) with every property
  of LLP 0143, `QJobsWhole`, `QCloseOrder`, `Refines`, `QRefines` and
  nine certificate invariants under the mapping;
- fourteen witnesses on the concrete model: the C submission with the
  writable open; the client dispatch of `C` in that state, also with the
  terminal cell initialized there; the actual close before the dispatch
  of `C`, also with a reserved terminal cell; a resolved and a late
  terminal cell; the text value beside a record cell object; chunk `U`
  waiting at the end; every cell and chunk `U` initialized; pressure
  cuts after the pair and after the writer row; and, with seven hint
  calls, a hint row between the pair and the writer row and hint rows
  between an empty text row and the pair;
- completion on the tree profile under `Service` and `Demand` at
  `Want = 3`: `QMTerminates`, `QMDrained`, `QMProducerFair`,
  `QMDoneFair` and `Completes`. Controls: `Want = 2` and `Demand` alone
  each fail `QMTerminates`. `Service` with `Want = 0` keeps
  `QMDrained`, `QMProducerFair` and `Completes`;
- the split consumer `SplitSpec` of LLP 0153 B6 on the tree profile, with
  `QMCellIdentity` and `QMDefsReady`; and the split runs of B11.

The `FlightHintResplit` profile with the pair after empty text rows is
the profile of LLP 0153 B9. The resplit model does not depend on the
return kind, so this LLP does not run it again.

**Limits.** A pass shows only that these finite profiles satisfy the
rules. The largest model ID is 8, and no model encodes an ID as hex
text: the hex IDs rest on the cited source, not on a check. `r`, its
length, its bytes and the JSON text are not modelled: the terminal value
is the prose of B4. A listener is a flag. The concrete IDs, the dedupe
map and the mapping come from the derivation, not from source. The
certificate `closed` is the server completion. EOF is not a model step.
The witnesses are states of finite models, not reachability in admitted
runs. This is not a proof for all admitted sources, not unbounded and
not a TLAPS proof, and it supplies no justified bound.

### B10: Gaps

Prose-only. Each of these stays open:

- every input that B1 excludes, with the gaps of LLP 0148 B11;
- repeated, aliased, nested and cyclic records of LLP 0151 B10, and a
  return that is or holds an object;
- calls past the terminal ordinal and the loop of `close` over extra
  reservations in the models, which stay bounded through `M + 1`
  (LLP 0151 B13). LLP 0155 gives them in source prose;
- listener delivery order and callback delivery in the models
  (LLP 0153 B11). LLP 0155 B8 gives delivery for surplus sites only
  under the premises of LLP 0141 B8;
- the other gaps of LLP 0151 B10, LLP 0152 B10 and LLP 0153 B10.

### B11: The split consumer

TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SReservation
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SDoneCell
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SWriterReady
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SDefsReady
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SCellIdentity
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#STerminates
TLA tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla#SListenerLaw
TLA tree/l4/flight-wire/FlightRecordReturnSplitInduction.tla#SInd
TLA tree/l4/flight-wire/FlightRecordReturnSplitInduction.tla#SIndListenerLaw
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSRefines
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSMReservation
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSMDoneCell
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSMWriterReady
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSMDefsReady
TLA tree/l4/flight-wire/FlightRecordReturnSplitDemand.tla#QSMCellIdentity
TLA tree/l4/flight-wire/FlightRecordReturnSplitRelation.tla#SRel

The split consumer and its certificate are those of LLP 0153 B11, with
`RetText`. The listener rules are those of the production client only.
An attachment step is the first `then` that changes the cell, so it is
not necessarily the first `then` call on that cell. The proposed
extension in LLP 0153 B12 and B13 concerns initialization of the
terminal cell and chunk `U` after the text definition, without an
object for `r`. Checked coverage of the split invariants, `SListenerLaw`,
`QSRefines` and the five `QSM` invariants is limited to the text
configurations listed here and in [R-109](0090-flight.explainer.md#r-109).

The finite completion checks **for the split consumer** use the
certificate. Under the transport, call and attachment obligations
every cell, chunk `U` and the text definition initialize
(`STerminates`), and under transport alone the demand-free completion
holds (`SDrained`). No concrete completion property (`QSMTerminates`,
`QSMFair`, `QSMDrained` or `QSMTransport`) is run with `RetText`. The proposed transfer of LLP 0153 B14 to `RetText` uses the
same transport and fairness cases, with `Want = NItems + 1` for
`QSMTerminates` and `QSMFair`. Those cases do not require an object
from `Settle`. The concrete completion properties remain open. The callbacks are not delivered in the models.

`pnpm check` runs `FlightRecordReturnSplitCertificate.alt.cfg`,
`FlightRecordReturnSplitDemand.alt.cfg` and
`FlightRecordReturnSplitInduction.alt.cfg`. Faults: a `then` on the
resolved terminal cell that does not read chunk `U` (`SWriterReady`); a
close that initializes a reserved terminal cell with no resolve
listener (`SListenerLaw`); a call that attaches a resolve listener
(`QSRefines`); and, as a control of LLP 0153 B12, a step check without
the auxiliary invariant A4 (`SInd`). The `text` section of
the `record-return` Flight case runs the split certificate with
`STerminates`, `SDrained`, a control without the attachment obligation
and four witnesses, the concrete split refinement, and the step check
and the reachable `SInd` and `SIndListenerLaw` on the certificate profile
with `RetText`, and the concrete relation `SRel` of LLP 0153 B13 on the
alternate profile (`text-split-relation`).

<a id="b12"></a>
### B12: Hold a partial text return through the final slice

TLA tree/l4/flight-wire/TracePublicationSource.tla#TextService

Use [LLP 0146 B10](0146-flight-publication-block.explainer.md#b10).
For all four text writers compare answer counts before and after every
return-row final byte. For a T row this includes the partial payload.
The two yields remain the only early answers until the final C byte.
Check the complete ordered answer list on both programs. On eight
separate consumers omit the C newline. The reserved return and surplus
calls remain unanswered at the prefix and then reject with Connection
closed. at EOF. No truncated producer is assumed.

## Boundary contract

**Producer.** LLP 0151 B1 for the items and B1 here for `r`. LLP 0148 B2
and B2 here for the pinned flag.

**Transport.** As in LLP 0152, with the four events of B5 kept apart.

**Client.** As in LLP 0143. The consumer program is fixed and does not
depend on host hint effects.

**Not covered.** B10.

## Sources

- OBSERVED B12, `Source packages/react-client/src/ReactFlightClient.js:4234@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`
  give the outline task, its ID, its unit and no dedupe entry for a
  string.
- `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`
  set `modelRoot`, walk the string and outline it at the next ID.
- `Source packages/react-server/src/ReactFlightServer.js:7813@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`
  push the writer row.
- `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`
  separate a call from its `then`.
- The other cited lines are those of LLPs 0148, 0151, 0152 and 0153.

## Invariants

The done job reserves `U = 2 + P` and then `U + 1`, writes no dedupe
entry, and pushes the text pair at `U + 1`, the writer row at `U`, which
refers to exactly `U + 1`, and `s:C`, which refers to exactly `U`, in
one job that adds three units. The client completes the pair before the
writer row and the writer row before `C`. Chunk `U` is initialized
exactly when the terminal cell is, after the text definition, to the
string `r`, and no object is made for it. The writable closes only
after the C submission, with the destination set. The terminal cell
does not depend on the server completion or the actual close.

## Model

No new module. `FlightRecordReturnCertificate` and
`FlightRecordReturnDemand` of LLP 0153 have the constant `RetText`. With
`RetText` and `RetP = 1` they model this done job (B6). The split
modules of LLP 0153 B11 use the same constant. Both omit the
text, `r`, the byte content of the rows and the dispatcher. B9 lists the
profiles, witnesses, controls and faults. B2–B8 give the prose argument.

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

At bd1b10d8245d, `pnpm flight publication-source` checks the fixed B12 cases. Suppressing all final replies violates `TextService`. These are R-129 observations.

1. **Prose argument.** B2–B8 with the cited lines and LLPs 0126, 0135, 0141,
   0143, 0144, 0146, 0148, 0151, 0152 and 0153.
2. **Regressions.**

   ```sh
   pnpm flight record-return -- <new report dir> text
   ```

   `pnpm check` runs the five alternate cfgs with nine faults: five
   in B9 and four in B11. The `text-split-relation` case uses the
   alternate demand parameters in the standalone runner. Run
   `pnpm check llp-refs` and `pnpm check pairing` on the exact
   committed archive. The pinned production replay of LLP 0155 B18
   uses archive `b6d3ed7e37d7ec1c6e52be8ac3058befa3b3c0d4`,
   whose runbook records the commands for React `f732f2ad70f3`.
3. **Gate grading.** Unchanged.

<!-- Ruling records -->

In the following fixture strings, each `\u002f` denotes one slash.

## Finite verification finite ruling for callbacks on successful record-yield returns

This ruling closes the **attachments and callbacks** cell in each of
LLPs 0152–0154 only
at the terminal ordinal of the four exact programs below. It uses the
author, host and writer ownership of the
[owed-return profiles](0152-flight-iterator-record-yields-scalar-return.explainer.md#checked-bound-ruling-for-llps-01520154) and the selected-cell
callback program of [LLP 0126 B13–B14](0126-flight-iterator-producer.explainer.md#b14-deliver-callbacks-on-a-successful-outlined-return).
It neither changes the earlier bounded completion claim nor equates
settlement with callback invocation.

React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, webpack Node production.
One native async generator yields a fresh `{leaf: '$' + 'a'.repeat(1365)}`
after suspension. There is one component DNS hint for
`https:\u002f\u002fexample.test` and no generator hint. The item text is at ID 2,
the item row at stream 1, the writer at ID 3, and the terminal row is
`1:C"$3"`. One retained reader issues four zero-argument `next()`
calls, in order. Only the ordinal-two cell receives attachments.

| Bounded family cell | Terminal own `value` | Writer at 3 | Optional text at 4 |
| --- | --- | --- | --- |
| LLP 0152 | `42` | `42` | No |
| LLP 0153 | fresh `{leaf: 42}` | `{"leaf":42}` | No |
| LLP 0153 | fresh `{leaf: 'é'.repeat(1366)}` | `{"leaf":"$4"}` | Yes |
| LLP 0154 | `'é'.repeat(1366)` | `"$4"` | Yes |

### Correspondence and scope

The owed-return model supplies the fixed prefix and dependencies, not
callback events. The callback model starts at root acquisition and
steps at each later dispatch (item definition, item, optional return
definition, writer, C), with EOF separate. No dispatch before C can
complete the terminal. At C the iterator controller wraps the ready
reference in an iterator-result recipe. Its dependencies already have
rows, and the admitted reads initialize synchronously without blocking.
With a pending resolve list, the cell initializes before the detached
list wakes. Without a list, it remains a recipe until a later attachment.
See LLPs 0152–0154 B4 and LLP 0160 B2–B7 for the pinned source seams.

The repeated function, distinct marker, and repeated function again
are separate direct registrations. The first execution of the repeated
function registers directly on the same cell and receives the nested
grant before that parent invocation finishes. A separate native
subscription adds an assimilation action and a later reaction. The
model allows action interleavings between atomic dispatches and
attachments, not inside a synchronous wake. Some modeled placements
of external actions and jobs are not Node schedules. The liveness
result assumes weak fairness for root, dispatch, EOF, calls, direct
attachments, subscription and both native jobs. It is not a source
fairness or transport claim.

The source runner reuses the owed-return pinned server capture, asserts
the exact word, and feeds the pinned production client bytewise.
The client probe locates dispatch and EOF, while callbacks are actual
public `then` registrations and native Promise reactions. The callbacks
check the exact result shape, own `value`, one argument, undefined
receiver and shared wrapper identity within the selected cell. Driver
snapshots record phase and observed invocations, not internal
registrations. A microtask fence locates assimilation separately from
reaction. Per word it checks all three direct registrations before C,
registration after writer receipt but before C, deferred registration
after C before EOF, a split list with the later two attachments after
the native reaction, and post-EOF issue and attachment.

No credit is claimed for other authors or payloads, hints, word
generation, arbitrary byte partitions, other sites' delivery, cross-cell
reentry, throwing listeners, rejecting or blocked outcomes, development,
renderer composition or decoded convergence, or a cutoff. In particular this does
not cover the shared text-yield return row of LLPs 0145/0147/0148.

### Reproduction and results

```sh
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks -- --returns <new-model-report-dir>
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks-source --mode production -- --returns \
  <pinned-instrumented-.react-dir> <new-source-report-dir>
```

Everystate 0.4.7, native SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.
Four workers with action coverage, no symmetry. Both configurations
exhaust per word with zero queued states.

| Profiles | Generated / distinct per safety or fairness run | Depth |
| --- | ---: | ---: |
| Scalar and inline record | 1200 / 517 | 17 |
| Long record and long text | 1354 / 573 | 18 |

Each word detects dropped repeated registration, reverse wake, incorrect
argument, displaced nested delivery, premature reaction, omitted reaction
fairness and a wake on writer receipt. Two additional controls witness the
three pending registrations after writer receipt and an unread reserved
recipe after C before EOF. The shared checker registers the long-record
model and all nine controls. The pinned client gives 20 conforming traces
and rejects 12 altered traces (early delivery at the writer, reordered
nested delivery and a dropped registration for each word). The original
24 callback model runs, ten controls and 54 source traces with two
negative controls also pass with no change in the legacy state counts.

See [Checked-bound ruling for LLPs 0152–0154](0152-flight-iterator-record-yields-scalar-return.explainer.md#checked-bound-ruling-for-llps-01520154).
