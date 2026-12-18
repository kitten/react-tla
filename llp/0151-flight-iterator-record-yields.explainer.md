# Many record yields with long text fields of a Flight iterator beside resource hints

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0150](0150-flight-iterator-record-yield.explainer.md) describes one
fresh record yield with long text fields. Its B10 leaves two or more
record yields open. This LLP closes that gap for distinct fresh flat
records, at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. The
single-shot generator yields any finite sequence of admitted text
strings and `N ≥ 1` distinct fresh records, in any order, and then
returns `undefined`. Each record `yi` has `pi ≥ 1` long text fields.

The source explanation follows an induction over the items. B3 states the producer state
before each progress reaction and shows that each reaction keeps it.
B4 does the same for the decoder. The step for a record is the job of
LLP 0150 B3 with the IDs moved by the long fields of the earlier
records. The prose induction ranges over finite item and field counts under
B1. B9 lists the recorded model-checking profiles.

B1–B8 give the family, field `h` composition, producer and decoder
correspondence, FIFO transport and demand. B9–B10 give the evidence
and open cases. B11–B13 give the finite flush-to-certificate link
and its concrete consumer through the terminal ordinal `M + 1`.

This LLP advances all-order coverage coverage for this family only. The all-order coverage coverage
requirement is still unmet. This LLP gives no qualified pass and no
cutoff.

## Behaviour

### B1: Fix the family

Prose-only. Use the family of
[LLP 0144](0144-flight-generator-hints.explainer.md) B1, which includes
the hint site at field `h` of
[LLP 0143](0143-flight-iterator-hints.explainer.md) B1 and the
generator calls before the first suspension, with one change to the
yields. The generator `g` yields the items `z[1], …, z[M]`, with
`M ≥ 1`, in this order, and then returns `undefined`. Each item is one
of these:

- a **text item**: a text string as in LLP 0143 B1, which can be empty
  and can have any length;
- a **record item**: a record `yi`, for `i = 1, …, N`, in yield order,
  with `N ≥ 1`.

Let `T = M - N` be the number of text items, and let `a(i)` be the
position of `yi` in the item sequence. Each `yi` satisfies the
**Shape**, **String framing and allocation** and **Fixed** conditions
of LLP 0150 B1 for `y`, with `pi ≥ 1` long values at the field
positions `f(i,1) < … < f(i,pi)`. The IDs of B3 replace the IDs
`2, …, p + 1` of LLP 0150 B1. In addition:

- **Distinct and fresh.** For each `i`, no value before the yield of
  `yi` in the run is `yi` or holds `yi`. This includes the root record,
  the hint arguments, the earlier text items and the earlier records.
  So `yi ≠ yj` for `i ≠ j`. The generator yields each `yi` once. The
  expression that gives `yi` runs no user code, and nothing mutates
  `yi` after its yield.
- **ID bound.** Let `P(a)` be the sum of `pi` over the records before
  item `a`, and `P = P(M + 1)`. Then `1 + P ≤ 2^31 - 1`. This is the ID
  bound `1 + R + D` of
  [LLP 0126](0126-flight-iterator-producer.explainer.md) B3 with
  `R = 0` and `D = P`.

**Scope of the no-user-code premise.** The generator body is user
code. It runs only inside a `next` call, while `g` is not suspended,
and that call is the last step of a reaction (B3). The premise is about
the job of the yield of `yi`: from the reaction start to its last push
no user code runs. The Shape conditions of LLP 0150 B1 give this: each
read that the walk makes on `yi` is an own data property, or it reaches
`Object.prototype`, which has no such property, so no getter, proxy
trap, `toJSON` or `then` runs. The clause "nothing mutates `yi` after
its yield" is stronger than the source explanation needs. The job copies every
field into its rows before the first later user code, and no later job
reads `yi`, because `yi` has no dedupe entry and no later item is `yi`
or holds it.

The host premise is
[LLP 0148](0148-flight-iterator-long-text-return.explainer.md) B1
item 6, and the realm premise is LLP 0148 B1 item 7. The hint sites are
the admitted synchronous sites of LLP 0144 B1: the call at field `h`
and the calls before the first suspension. Every progress reaction runs
after a suspension of `g`, so no reaction makes a hint call. No hint key
starts with `$`. The pinned ledger flag is on, B2 gives the bridge, and
the program makes no ledger use.

`R0 = {h: null, sequence: g0}` and `R1 = {sequence: g0}` are as in
LLP 0144 B1, with these yields.

### B2: The base certificate, field h and the ledger flag

Prose-only. **LLP 0126 certifies `R1`.** Each `yi` is a fresh record
whose leaves are scalars and strings, in the domain of LLP 0126 B1.
Raw text is Unicode scalar strings. LLP 0126 B2 gives the block of a
model item, "its definitions in traversal order followed by its
model", at the stream ID. The `T` text items are direct items. The
return block is `C` alone. LLP 0126 B3 counts `R = 0`, `D = P` and
`J = T` direct items out of `M`. So the maximum ID is `1 + P`, and the
lifetime count of pending units is `3 + M + T + 2P`. B3 re-derives
these facts from the pinned source.

**Composition with field `h`.** By B3 each record job reads only the
three values of LLP 0150 B2 that the root walk could change:
`nextChunkId`, the dedupe map at `yi` and at its new wrapper, and the
row-size counter. A text job reads none of them (LLP 0143 B2). Field
`h` reserves no ID and writes no dedupe entry at any `yi` (LLP 0143 B2
item 1 and B3). So every job pushes the same entries in the runs of
`R0`, `R` and `R1`. The base word `W0` of `R0` is the start row, the
root model row with the extra member `"h":null`, then for each item in
order its text pair or its block of B3, and then `s:C`. It has
`3 + T + N + P` regular entries, and its push order is fixed by the
author.

**Ledger flag bridge.** LLP 0148 B2 gives the steps that the pinned
flag adds. Of its items 2–6, a record job reaches only item 6. Flushes
reach item 7 as before:

1. It creates no task, so it makes no unit (item 2). The stream task
   and its unit were made in the root render.
2. Its walk reuses no dedupe entry (B3), so it does not call
   `recordUnitReference` and does not reach `resolveRunningUnit`. On
   the path of a plain record these calls are only at an entry hit
   (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
   lines 5044 and 5055). The element and thenable cases, at lines 4789
   and 5022, are not taken.
3. It runs inside `runWithRequest`, which sets `currentRequest`, and
   it makes no hint call. So it reads no async storage
   (`Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1175@f732f2ad70f3`).
4. `completeWork` returns before any push (item 6).

On the client the references are `$` followed by the lowercase hex ID
of a text definition (B3). For IDs of 10 or more, the first character
after `$` can be `a` to `f`. The switch of `parseModelString` on the
second character has no case for `0`–`9` or `a`–`f`
(`Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`,
lines 3061–3311). So no reference is the ledger case `$y` of LLP 0148
B2 item 9. With this check, the bridge of LLP 0148 B2 holds for this
family.

### B3: The producer certificate

TLA tree/l4/flight-wire/FlightYieldCertificate.tla#IdsMonotone
TLA tree/l4/flight-wire/FlightYieldCertificate.tla#OwnRefs
TLA tree/l4/flight-wire/FlightYieldCertificate.tla#Debit

Let `s = 1` be the stream ID. For `a = 1, …, M + 1`, let **I(a)** be
this statement about the server state just before the progress
reaction for item `a` (for `a = M + 1`, the done reaction):

1. **IDs.** `nextChunkId` is `2 + P(a)`. Each ID in `2, …, 1 + P(a)`
   is the ID of exactly one pushed regular entry, a text definition
   pair, and these pairs were pushed in ID order. No pushed row refers
   to an ID of `nextChunkId` or more.
2. **Dedupe.** The dedupe map holds the entries that the root task
   wrote, and no others. No `yi` and no object that a job made is a key.
3. **Debt.** `pendingChunks` is the stop unit plus the units of the
   regular entries that are pushed and not yet submitted.
4. **Stream task.** The stream task has ID `s`, is `PENDING` and is in
   the abortable set. Its unit and its `abortIterable` listener are
   those of the root render.
5. **Word.** The pushed regular entries, in push order, are the prefix
   of `W0` up to the end of item `a - 1`.
6. **Generator.** `g` is suspended after the yield of `z[a-1]`, or
   before its first yield for `a = 1`, and the reaction for item `a` is
   the next reaction of the stream.

**Base.** I(1) holds after the root task. The root task has ID 0 and
the stream task ID 1, so `nextChunkId` is 2 and `P(1) = 0`
(LLP 0143 B2). The root render queues the start row, makes the first
`next` call and then queues the root model row
(`Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`).
Item 2 holds by definition, and item 3 by LLP 0126 B3.

**Step for a text item.** The reaction finds the task `PENDING` and the
entry not done. It adds the item unit and sends the string directly to
`emitTextChunk` at `s`, which adds the header unit and pushes one pair
(LLP 0143 B2,
`Source packages/react-server/src/ReactFlightServer.js:2072@f732f2ad70f3`).
It reserves no ID and reads and writes no dedupe entry. Then it calls
`next`. So I(a + 1) holds.

**Step for a record item.** Let `a = a(i)` and `b = 2 + P(a)`. The
reaction finds the task `PENDING` (item 4) and the entry not done. It
runs the steps of LLP 0150 B3 in the same order. Only these facts of
that source explanation depend on the state, and I(a) gives each of them:

- the dedupe read misses at `yi`: by item 2 the map holds only root
  task entries, and by B1 no value of the root walk is `yi` or holds
  it. The wrapper `{'': yi}` is new, so its read misses, and the walk
  writes no entry
  (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
  lines 5059–5092);
- `nextChunkId` is `b` before the field walk (item 1), and the walk is
  the only step that reads it. So the `j`-th long field reserves
  `t(i,j) = b + j - 1`
  (`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`);
- the row-size counter is saved and restored around the job, and
  read only at element and lazy visits
  (`Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`);
- `modelRoot` is stale: `retryTaskWithRequest` set it last, for the
  root task
  (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  lines 7754 and 7778), and `tryStreamTaskWithRequest` does not set it.
  The job never reads it. Its only reads follow a dedupe hit, in the
  element case or the object case
  (`Source packages/react-server/src/ReactFlightServer.js:4732@f732f2ad70f3`,
  line 4776;
  `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
  lines 5015 and 5039). The job takes no element case, and by the first
  item above its dedupe reads miss. So the stale value has no effect.

So the job pushes the pairs `t(i,1):T…` to `t(i,pi):T…` in field
order, and then the yield row `1:{…}`, whose member at field `f(i,j)`
is the JSON string of `"$" + t(i,j)` in hex
(`Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`).
It adds `1 + 2pi` pending units, writes no dedupe entry and leaves the
task `PENDING`. Its first user code is the `next` call after the last
push
(`Source packages/react-server/src/ReactFlightServer.js:2072@f732f2ad70f3`,
line 2080). So I(a + 1) holds with `P(a + 1) = P(a) + pi`.

**Step for the return.** The done reaction pushes `s:C`, which holds
the stop unit, marks the task `COMPLETED` and removes it from the
abortable set (LLP 0143 B2,
`Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`).

**Proposed consequences.** The source induction considers the
following consequences of `I(a)`. The general induction claim
remains open beyond the configured bounds:

- **Monotonic IDs.** The record jobs reserve the IDs `2, …, 1 + P` in
  push order, each once. Block `i` has the IDs
  `Di = {2 + P(a(i)), …, 1 + P(a(i)) + pi}`. These sets are disjoint
  and increasing in `i`. Equal long strings in two fields or two
  records get two IDs, because a string has no dedupe entry.
- **Disjoint roles.** Each definition is the only row at its ID, a fresh
  ID of `Di`. Each owner is a yield row at `s`, which is never fresh.
  The owner of block `i` refers to exactly the IDs `Di` and to no ID of
  another block. No other row refers to an ID of `Di`. Text pairs and
  `s:C` refer to no ID.
- **Debit.** The lifetime count is `3 + M + T + 2P`, as in B2. The
  regular loop debits two units for each pair and one for each newline
  row
  (`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
  The stop unit stays owed until `s:C` is submitted, so `pendingChunks`
  is at least 1 at the end of every block and every text pair.

### B4: The decoder certificate

TLA tree/l4/flight-wire/FlightYieldCertificate.tla#DefsReady
TLA tree/l4/flight-wire/FlightYieldCertificate.tla#CellIdentity

Take the accepted regular rows in order (B5). Let **J(r)** be this
statement about the client just before it processes the `r`-th row
after the start row:

1. **Stream.** Chunk 1 is the initialized stream chunk with the
   controller of `startAsyncIterable`, which is not closed
   (`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
2. **Cells.** The write index is the number of item rows already
   processed: text pairs at `s` and yield rows. The cell at each
   smaller ordinal holds the item of that ordinal.
3. **Definitions.** For each processed text definition pair at ID `t`,
   chunk `t` exists and is initialized with its string, with no
   listener. No other chunk with an ID of 2 or more exists.

J holds for the first row after the start row. A text definition pair
at `t` makes chunk `t` with `resolveText`. By B3 no earlier row has the
ID `t`, and no earlier row refers to it, so no reference created chunk
`t` as a pending chunk before
(`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`).
A text item at `s` calls `enqueueValue`, which writes the next cell and
increments the write index
(`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
line 4106). The row `s:C` calls `close`.

A yield row of block `i` reaches `enqueueModel`, as in LLP 0150 B4,
and makes the item cell at ordinal `a(i)` from the row JSON
(`Source packages/react-client/src/ReactFlightClient.js:4135@f732f2ad70f3`):

- If no reader reserved that cell, it is a new resolved model with no
  listener, and it initializes later on demand.
- If a reader reserved it, it was a pending chunk with the reader's
  listener. It becomes a resolved model and initializes at once,
  inside the processing of the yield row.

In both branches `initializeModelChunk` runs at the yield row or later.
By B5 every pair of block `i` was processed before the yield row. By
item 3 each chunk of `Di` is initialized then, and stays initialized:
no later row has an ID of `Di`, and the EOF sweep does not change an
initialized chunk
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
The JSON refers only to the IDs `Di` (B3). So `getOutlinedModel` finds
each chunk initialized and returns its string, and no handler is
created
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
The read adds no listener to a definition chunk. So J holds again.

**Per-cell freshness and identity.** Each record cell initializes once,
to `{done: false, value: oi}`. Later reads return the same `oi`. `oi`
is a new plain object of that parse, with the keys of `yi` in creation
order and the prototype `Object.prototype`. Its scalar members are
those of [LLP 0147](0147-flight-iterator-record-return.explainer.md)
B4, and its member at field `f(i,j)` is a string equal to the long value
of `yi` at that field. No other cell holds `oi`, so `oi ≠ oj` for `i ≠ j`,
also when `yi` and `yj` have equal contents. The observation of
[LLP 0107](0107-flight-ordinary-certificate.explainer.md) is the
ordinary data graph, so `oi` is the observation of `yi`. Premise S3 of
[LLP 0141](0141-flight-observation-service.explainer.md) is derived for
each record item.

### B5: The blocks, FIFO across blocks, partial flush and drain

TLA tree/l4/flight-wire/FlightPublicationBlocks.tla#BlocksWhole
TLA tree/l4/flight-wire/FlightPublicationBlocks.tla#BlocksInteriorPressure
TLA tree/l4/flight-wire/FlightPublicationBlocks.tla#BlocksNoClose
TLA tree/l4/flight-wire/FlightPublicationBlocks.tla#OwnersAfterDefs
TLA tree/l4/flight-wire/FlightPublicationBlocks.tla#BlocksInOrder

**Each block.** For each `i`, the `pi` pairs and the yield row of B3
are a publication block of
[LLP 0146](0146-flight-publication-block.explainer.md) with
`k = pi + 1`. Premises 1–5 of LLP 0146 B1 hold as in LLP 0150 B5, with
the definitions at `Di`: one job, no flush and no user code between the
pushes, whole entries, and fresh definitions that only the owner refers
to. So LLP 0146 B2–B5 hold for each block: the whole block is queued
before any flush submits its first pair, a cut after any pair is a
pressure cut, no close falls inside it, and the client completes its
pairs in order and then its owner.

**FIFO across blocks.** Each entry outside the blocks is pushed by its
own reaction. The regular loop submits the queue in push order, each
entry once, and the writable accepts the submitted sequences of all
flushes in order
([LLP 0135](0135-flight-flush-cut.explainer.md) B3). So, with the rows
of the other queues erased, the accepted word is a prefix of `W0`, and
the client completes the regular rows in push order (LLP 0146 B5). In
particular it completes the whole of block `i` before any entry of
block `i + 1`.

**Partial flush and drain.** The reaction for item `a + 1` runs in a
later job than the reaction for item `a`. It can run while entries of
earlier blocks are still queued, after a pressure cut and before the
`drain`. Then the queue holds a suffix of the earlier entries and then
the whole new block. The first flush after the `drain` submits them in
that order, and it can submit the end of one block and entries of the
next. By LLP 0146 B2 for block `i + 1`, the whole of block `i + 1` is
queued whenever a flush submits any of its entries.

**Close.** The stop unit is owed until `s:C` is submitted (B3). So no
flush closes at the end of a block or of a text pair, and LLP 0146 B4
item 1 applies with the stop unit in place of a block unit.

### B6: Cuts at the interior boundaries and between blocks

Prose-only. **Interior.** LLP 0150 B6 applies to each pair of each
block. The header `t:T<L in hex>,` has at least seven ASCII bytes,
because `L ≥ 1024` needs three hex digits. It is always staged. With
`s'` the staged count before the pair in the flush that submits it, the
pair is write-bearing exactly when `|yi[…]| ≥ 1366` or
`s' + h + L ≥ 4096`
([LLP 0137](0137-flight-sampled-capacity.explainer.md) B3). A `false`
sample after a pair is a pressure cut by B5.

**Owners and the boundary between blocks.** Each yield row is one string
chunk, and LLP 0150 B6 gives its write conditions. The boundary after
an owner is not inside a block. A flush can end there with a `false`
sample and the next entry queued, which is a pressure cut. It can also
end there with an empty queue before the next reaction pushes, which
is an empty-queue cut. Its continuation then needs the flush that the
next reaction schedules
(`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`).

**What this does not claim.** These are conditions on one flush. This
LLP does not claim that a run of an admitted producer reaches a given
staged count, hint queue or order of the next push and the scheduled
flush at a given boundary. The proposed extension uses the LLP 0148 B6 direct-write case for values of at least 1366 units, where a `false` result gives the cut after the pair.
The witnesses of B9 are states of finite models, not reachability in
admitted runs.

### B7: Empty predecessor, erasure, delay and service

Prose-only. **Empty predecessor.** Let `E` be the row of an empty text
item. In `W0` the entry after `E` is one of these: a text pair, pair 1
of a block, or `s:C`. Pair 1 of block `i` is at a hex ID with at least
one digit, and its header has at least seven bytes, so its first byte
is never its last byte. It is a length row with a nonempty body. So,
for an empty text item before any record, between two records or after
the last record, the next entry is the candidate successor for the LLP 0143 B6 item 1 transfer (LLP 0146 B5).

**Erasure.** LLP 0146 B6 applies with every block. The hint paths do
not read or write `nextChunkId` or `pendingChunks` (LLP 0143 B3,
LLP 0144 B4), and they write no dedupe entry at any `yi` (B2). So the
IDs, the lengths and the payloads are those of the run of `R0`. With
the hint rows erased the accepted word is `W0`, and the re-split of
LLP 0143 B6 holds with this successor for each empty text row.

**Delay.** After a hint stop, a hint row can fall between two entries
of a block or between two blocks on the wire, and an owner can be
submitted while a hint row is still queued (LLP 0146 B5). This changes
host write results and the timing of hint dispatches, not the regular
word.

**Service.** As in LLP 0148 B8: every flush with a nonempty queue
submits at least one entry, a later `drain` resumes after each
pressure cut, and each reaction schedules a flush after its push. So
the request closes after `s:C`, and the reader receives every accepted
byte and then EOF.

### B8: Demand, listeners and completion

TLA tree/l4/flight-wire/FlightYieldCertificate.tla#Completes
TLA tree/l4/flight-wire/FlightYieldCertificate.tla#Reservation

The yields add no demand. A definition chunk is read only inside the
initialization of its own item cell (B4), and it never has a listener.
An item cell has a listener only when the consumer reserved it before
its row. With demand through ordinal `M + 1` and the service premises
of LLP 0126 B4 and LLP 0141 B11, the observed iterator gives the items
in order: each text item as LLP 0143 gives it, each record item as
`{done: false, value: oi}`, and then `{done: true, value: undefined}`.
The root record has field `h` equal to `null`. The cells always run to
the larger of the write and read indexes. A cell past the write index
is pending with a listener. A written cell that no reader reached is a
resolved record or an initialized text, with no listener. A written cell
that a reader reached is initialized (`Reservation`). Without demand of
ordinal `a(i)`, `oi` is not observed. A call past ordinal `M + 1`
gets done with value `undefined` and reads no chunk
([LLP 0155](0155-flight-iterator-surplus-next.explainer.md) B5–B6, in source prose). The client hint dispatches are
`Hcert` of LLP 0144 B3, once each and in order.

### B9: Source explanation and finite regressions

<a id="b9-proof-and-finite-regressions"></a>

Prose-only. **Induction.** B2–B8 argue in prose for finite `M`, `N ≥ 1` and
`pi ≥ 1`, in any order of text and record items, under the bounds and
premises of B1. The argument uses the producer and decoder
induction of B3 and B4.
At the recorded bounds, the general argument is prose evidence. Model-checking
evidence covers only the recorded profiles. A broader checked claim
needs a cutoff, and finite acceptance without one needs an explicit
checked-bound ruling for that bound.

**Finite regressions.** `pnpm check` runs the tree cfgs of three models:

- `FlightPublicationBlocks` extends the loop model of LLP 0143 B8 with
  several blocks. A cfg authors only the item sequence, as `NItems` and
  `Recs` of `FlightYieldJobs`, and the byte sizes. The entries, the
  pairs and the blocks are derived from the items (B11). Its tree cfg
  is two record yields, with `p1 = 2` and `p2 = 1`, after an empty text
  yield and with an empty text yield between them. It checks the five
  properties of B5, `YieldRefines` and the five mapped certificate
  invariants of B11.
- `FlightYieldCertificate` is a job-level model of B3 and B4 with IDs,
  debt, dedupe entries, item cells, the terminal cell and demand. A
  flush accepts any nonempty prefix of whole rows. Its tree cfg is a
  text item, a record with two fields, a text item and a record with one
  field. It checks the five invariants of B3 and B4, `Reservation`,
  `DoneCell` (B13) and `Completes`.
- `FlightYieldDemand` adds a consumer and a client to
  `FlightPublicationBlocks` (B12). Its tree cfg is a record with two
  fields, a text item and a record with one field, one hint call and a
  consumer that calls `next()` four times, the last time for the
  terminal ordinal (B13). It checks `DemandRefines`, `DReservation`,
  `DDefsReady`, `DCellIdentity` and `DDoneCell`.

`yield-induction.mutants.mjs` has thirty-four mutants, one or more for each
property: the second block without its own atomic job, a flush that
stops on `true`, a close without the destination, the second owner
before its pair, the first owner swapped with the first pair of the
second block, IDs that restart at 2 in each block, a dedupe entry written for
a record, a reference to a definition of an earlier block, a missing
header unit, the owner before its pairs, two cells that share one
object, and a yield row that the client never reads. Four more are
checked against `YieldRefines` (B11): the return pays the stop unit when
`s:C` is pushed, the decoder writes a record into a cell with the wrong
ordinal, a definition pair carries one unit, and the source closes
before the return. Five more change the loop model and are checked
against the mapped certificate invariants (B11): definitions of two
blocks pushed in swapped order, the second owner pushed before its
pair, a close before the return, a client that reads a pair twice, and
a client that can skip any regular row that it reads, any number of
times. That last control fails `YCellIdentity` because a skipped item
row moves the ordinals of the later cells. One more is checked against
`Reservation`: a reserved cell with no listener. Seven more are checked
against the demand model (B12), and five more against the terminal
cell (B13).

[`scripts/flight/iterators/yield-induction.sh`](../scripts/flight/iterators/yield-induction.sh)
runs every property of LLP 0143 and the block properties on two
adjacent records, a record first, three records, wide and direct
contents, direct owners, an accepting writable, generator calls and
free hint sizes. It runs the certificate on three adjacent records, a
record first with texts between, one record and records of three and
two fields. Its witnesses are model states: a pressure cut inside the
second block, the second block pushed while the first is partly or
wholly queued, one flush across both blocks, an empty-queue cut and a
pressure cut after the first owner, hint rows between an empty text row
and the second block, and the second record cell initialized at its row
or resolved for later demand. Split-job controls show that
`BlocksWhole` and `YieldRefines` fail without the atomic jobs. Every
block profile also checks `YieldRefines` and the mapped certificate
invariants of B11. The tree, the adjacent and the three profiles check
`YieldFair` and `YDrained` of B11, with two controls that must fail
each. The five certificate profiles of the script with fairness
(`cert-main` to `cert-wide`) also check `Drained` and `Reservation`. The
certificate tree cfg in `pnpm check` checks `Completes` and not
`Drained`. The script also runs the profiles, witnesses, controls and
mutants of B12 and B13.

A pass shows only that these finite profiles satisfy the rules. It is
not a reduction for every number of blocks or every block length. The
witnesses are not reachability in admitted runs, and the cut conditions
of B6 stay conditional.

### B10: Gaps

Prose-only. Each of these is outside the family and stays open:

- a yield of the same record twice, a record that holds another record,
  and cycles. The walk writes no dedupe entry for `yi`, so a repeated
  record is walked again; this LLP does not derive that case;
- record yields beside a record or long text return.
  [LLP 0152](0152-flight-iterator-record-yields-scalar-return.explainer.md)
  derives the scalar return of Rscalar, with the outline task at the
  ID `2 + P`, and
  [LLP 0153](0153-flight-iterator-record-yields-record-return.explainer.md)
  a distinct fresh flat record return, and
  [LLP 0154](0154-flight-iterator-record-yields-long-text-return.explainer.md)
  a long text return of Rlong;
- nested records or arrays, long strings as keys or array entries,
  binary leaves, and short values outside Rscalar;
- a long value with a lone surrogate, a length over `2^31 - 1`, more IDs
  than the bound of B1, and any value that the host cannot allocate.
  No model encodes an ID as text: the lowercase hex IDs of B2 and the
  header lengths of B6 and B7 rest on the cited source, not on a check,
  and the largest model ID is 6;
- hint calls after the first suspension (the P-ALS sites of LLP 0144
  B6), hint calls that LLP 0144 B1 excludes, hint keys that start with
  `$`, authored ledger use, taint entries, development, profiling, a
  debug destination and the tee;
- rejection, abort, halt and stopped paths of the iterator, and the
  Rejecting X producers;
- whole-run reachability of a given staged count, hint queue or push
  order at a boundary (B6).

### B11: The checked link from the blocks to the certificate

TLA tree/l4/flight-wire/FlightPublicationBlocks.tla#YieldRefines
TLA tree/l4/flight-wire/FlightPublicationBlocks.tla#YIdsMonotone
TLA tree/l4/flight-wire/FlightPublicationBlocks.tla#YOwnRefs
TLA tree/l4/flight-wire/FlightPublicationBlocks.tla#YDebit
TLA tree/l4/flight-wire/FlightPublicationBlocks.tla#YDefsReady
TLA tree/l4/flight-wire/FlightPublicationBlocks.tla#YCellIdentity

**Derived blocks.** Before this section was added, each cfg of
`FlightPublicationBlocks` entered `NReg`, `RPair` and the block spans
by hand, separately from the items of `FlightYieldCertificate`. Now
both models read the same authored item sequence, `NItems` and `Recs`
of `FlightYieldJobs`. `FlightPublicationBlocks` derives from it the
entries in push order: the start row, the root model row, then for
each item its text pair, or the `pi` pairs and the yield row of its
record, then `s:C`. The cfg substitutes `NReg` and `RPair` of the loop
model with `JobNReg` and `JobRPair`, and `Spans` is a definition, so
no cfg can enter a block. So the shape of each block (its pairs, then
its owner, one block for each record) holds by construction. No check
tests a block of another shape. A cfg still enters the byte sizes of the
entries. An ASSUME requires a size for each derived entry and a
nonempty content for each definition.

**Direction.** The check is a refinement from the block and flush
model (concrete) to the certificate model (abstract). `YieldRefines`
is `Y!Spec`, the safety spec `Init /\ [][Next]_vars` of
`FlightYieldCertificate` under a mapping of the concrete state. So
each concrete step maps to one certificate step or to a stutter. The
other direction is not checked: the certificate has behaviours that
no block run has, for example a flush that stops on a `true` sample.
So the decoder results of the certificate apply to the block runs, and
the block properties of B5 do not apply to the certificate.

**Mapping.**

- **Jobs.** While a job has pushed a strict prefix of its block, the
  certificate has not run that job: its queue and `it` stop before the
  block. The last push of a block is the certificate `Yield` of that
  record. The push of a text pair is a `Yield` of a text item, and the
  push of `s:C` is `Return`. The root rows are in the certificate's
  initial queue, so the concrete root render is a stutter.
- **Ordinal roles.** Entry `k` maps to a certificate row from the
  derived sequence: its item ordinal, its kind (`V`, `T`, `Y` or `C`),
  and its ID. The definition ID counts the definitions pushed before
  it, from 2. The owner refers to the IDs of its own block. The
  certificate `Yield` builds its rows from `nid` and `P(it)`, so a
  check step compares the two numberings and the item ordinals. `CRow`
  and `DefId` read constant tables of `CRowOf` and `DefIdOf` over the
  entries `1 .. JobNReg`, equal to them by definition. The checker then
  computes each row once and not in every mapped step.
- **Reservation and debit.** `nid` maps to 2 plus the definitions of
  finished jobs. The loop model has no debt variable, so the mapped
  debt is derived. It is the chunks of the entries that finished jobs
  pushed and no flush has submitted, plus one stop unit until `s:C` is
  pushed. A pair has two chunks and a single row one. The mapped queue
  is derived from the same entries, so the equation of `Debit` holds
  under the mapping by construction. The content is in the steps: the
  certificate `Yield` adds `1 + 2pi` per record and `Flush` debits the
  `u` units of each row. A check step compares that change with the
  change of the derived debt.
- **Hint erasure.** Hint rows are erased. A hint step is a stutter, so
  the certificate has no hint, staged byte or capacity state.
- **Flush and pressure.** The certificate wire is the regular entries
  that a flush has submitted, also before its `End`. Each `RegEntry`
  maps to a certificate `Flush` of one row. A flush that stops after a
  `false` sample, an empty-queue cut and a later `drain` are stutters.
  The certificate `Flush` accepts any nonempty prefix, so it needs no
  assumption about pressure. The concrete profiles allow `false` host
  results except where `Accepting` is set.
- **Close.** The certificate closes when `s:C` is submitted. The
  mapping is also closed when the loop model closes, so a close before
  `s:C` is submitted is a certificate step that does not exist.
- **Decoder.** `rd` maps to the regular rows that the client has
  processed. The chunks and the cells are derived from those rows. The
  dedupe map is the constant `{0}`, because the loop model has no
  dedupe state.
- **Demand erased.** `ri` and `objs` map to `0`. `bad` maps to a
  definition row that the client has read twice. With no reserved
  cell, that is the only cause of `bad` in the certificate. The mapped
  cells take their state, references and listener flag from the kind of
  each row, so their shape holds by construction. The loop
  model has no consumer, so a check covers only the branch of B4 where
  no reader reserved a cell. Under this mapping the reserved branch is
  covered only by the certificate model alone. B12 covers it under a
  second mapping, with a consumer. The terminal cell of B13 maps to a
  resolved cell once the client has read `s:C`, and does not exist
  before that.

**Mapped invariants.** The tree cfg and every block profile of the
script also check `YIdsMonotone`, `YOwnRefs`, `YDebit`, `YDefsReady`
and `YCellIdentity`. Each is the certificate invariant of B3 or B4
(`Y!IdsMonotone` and so on), evaluated on the mapped state of every
reachable block state. So these results do not depend on the
refinement argument. Some parts have little content under this
mapping. The equation of `YDebit` compares two derived terms; its
close conjunct has content. `YDefsReady` covers only a reused ID.
`YCellIdentity` finds no initialized record cell, so only its ordinal
part has content: the order in which the client reads the item rows.
One concrete mutant of the loop model fails each of them (B9).

**Fairness.** `YieldFair` is `Y!FiniteProducerFair`, which conjoins
the mapped safety spec with eventual permanent producer quiescence.
On the finite certificate every nonstuttering transition advances
one bounded counter. On the resulting constant suffix, weak fairness
of `Yield`, `Return`, `Flush` and `Read` requires each action to be
disabled. The quiescence guards use the certificate's own enabledness
from the mapped state. This is checked under `BlocksFairSpec`.
Demand is erased in this mapping.

**Demand-free completion.** `YDrained` is `Y!Drained`. Eventually the
mapped request is closed, the client has read every accepted row, and
each of the `NItems` authored items has its cell, resolved or
initialized. It asserts no demand and no observer service. It is
checked directly under `BlocksFairSpec`, not derived from `YieldFair`.
`Completes` of B8 needs full demand and initialized cells, so it does
not transfer to the block runs of this section. B12 checks it on block
runs with a consumer, under explicit demand and service premises. The
script checks `YieldFair` and `YDrained` on the tree, the
adjacent and the three profiles. Two controls fail each of them while
`YieldRefines` holds: the spec without fairness, and a client that
never reads `s:C`. These runs take minutes, so only the script runs
them.

**Fault controls.** The split-job controls run the loop model without
the atomic jobs, and `YieldRefines` fails at a flush that submits the
first pair of a block before its owner is pushed. Four mutants are
checked against `YieldRefines`, and each fails it. One changes the
concrete model. **Early close**: the loop model closes when the queues
are empty before the return. Three change the abstract side, the
certificate. They show that the check compares the two models at that
point. They are not faults of the block model. **Stop debt**: the
return debits the stop unit when `s:C` is pushed, not when it is
submitted. **Wrong cell ordinal**: the decoder stores the record of a
yield row in a cell with the wrong ordinal. **Pair units**: a
definition pair carries one unit in the certificate.

**Limits.** This is a check of finite profiles, not a proof. It does
not show that I(a) or J(r) is inductive for every state, and no
bounded induction check from arbitrary starting states is part of this
LLP. It covers no unbounded number of items and is not a TLAPS proof.
It supplies no justified bound. The concrete IDs, the item ordinals and
the dedupe map of the mapping come from the derivation, not from
source. So the check links two models. It does not link either model
to the pinned source. That link is the prose of B3 and B4.

### B12: Bounded demand on the block runs

TLA tree/l4/flight-wire/FlightYieldDemand.tla#DemandRefines
TLA tree/l4/flight-wire/FlightYieldDemand.tla#DReservation
TLA tree/l4/flight-wire/FlightYieldDemand.tla#DDefsReady
TLA tree/l4/flight-wire/FlightYieldDemand.tla#DCellIdentity

**Consumer and client.** `FlightYieldDemand` extends
`FlightPublicationBlocks` with a consumer and an iterator client. The
consumer program calls `next()` `Want` times, for the ordinals
`1 .. Want`, with `0 ≤ Want ≤ NItems + 1`. The call of ordinal
`NItems + 1` is the terminal call of B13. The client has its own state:
the cells, each with its status, the entry that was written into it, its
object and its listener flag; the write index; the read index; the
count of objects made; the set of definition entries that are
initialized; and a flag that records a record cell initialized before
one of its definitions, or a definition read twice. The client changes
this state when the loop model's `Read` appends a regular entry, and
the consumer changes it at each call. The mapping reads this state. It
does not compute it from the decoded entries. The role of an entry
(definition, text pair or owner) and the definitions of an owner (the
other entries of its block) come from the derived job sequence of B11,
not from row content.

**Mapping.** `YD` maps the producer, the transport and the wire as in
B11. The certificate client comes from the concrete client: `chunk`
from the initialized definition entries through their IDs; each cell
from a client cell, with the record ordinal and the references of the
certificate row of its entry; and `wi`, `ri`, `objs` and `bad` from the
write index, the read index, the object count and the flag. A consumer
call is a certificate `Demand` step. So a check step compares the
readiness test of the client, over entries, with that of the
certificate, over IDs; the ordinal of each written cell with its item;
and the object of each initialized record cell with the certificate
count.

**Checked.** `DemandRefines` is `YD!Spec`. `DReservation`, `DDefsReady`
and `DCellIdentity` are `YD!Reservation`, `YD!DefsReady` and
`YD!CellIdentity`, checked on every reachable state. Under this mapping
they have content in both branches of B4: a reserved record cell that
initializes at its row (eager), and a resolved record cell that
initializes at its read (lazy). The tree cfg is a record with two
fields, a text item and a record with one field, one hint call and
`Want = 4`, and the script also runs it at `Want = 3`. The script also
runs the items of the tree cfg of `FlightPublicationBlocks` with one
hint call at `Want = 5`, `Want = 4` and `Want = 2`.

**Demand-free profiles.** `FlightPublicationBlocks`, its cfg and its
profiles do not change. With `Want = 0` the client state is a function
of the decoded entries. The script checks that the distinct state
count is then equal to that of `FlightPublicationBlocks` on the same
constants (2716 distinct states on the tree cfg).

**Demand and service.** These are two separate premises. `Service` is
the weak fairness of `BlocksFairSpec`, for the same actions with the
client step. `Demand` is weak fairness of the consumer call. `Want`
sets how many calls the program makes, and `Demand` says that each of
these calls occurs. The script checks, on the tree cfg:

- with `Service`, `Demand` and `Want = NItems` or `Want = NItems + 1`:
  `DCompletes` (`YD!Completes`), `DDemandFair` (`YD!FiniteFairSpec`, the
  mapped fairness of the item calls), `DDrained` and `DProducerFair`;
- with `Service`, `Demand` and `Want = 2`: `DDrained` and
  `DProducerFair` hold, and `DCompletes` and `DDemandFair` each fail;
- with `Service` and `Want = 0`: `DDrained` and `DProducerFair`;
- with `Service` and no `Demand`, and with `Demand` and no `Service`:
  `DCompletes` fails while `DemandRefines` holds.

As in B11, `DProducerFair` uses the mapped finite producer quiescence
predicate. `DDemandFair` uses `YD!FiniteFairSpec`, which adds
`ri >= NItems` on the constant suffix to disable mapped item demand.
`DDoneFair` adds the stronger `ri > NItems` condition for terminal
demand. These guards express enabledness in the abstract certificate
even when the concrete program has already issued all its calls.

**Witnesses.** Each is a reachable model state of the tree cfg: a
reserved record cell, an eager and a lazy record initialization, a
resolved record cell that waits, a reserved text cell, two objects, and
a closed run with every row read and every item cell read and
initialized.

**Faults.** Seven mutants are checked against the tree cfg, and each
fails its property. `DReservation`: a reserved cell with no listener,
and a read of a resolved cell that does not initialize it. `DCellIdentity`:
an owner row that ignores a reserved cell and appends a new one, and a
client that gives every record the same object. `DDefsReady`: a client
that initializes a reserved record cell at the first definition of its
block, and a loop model that pushes the second owner before its pair.
`DemandRefines`: a consumer that calls `next()` once more than its
bound, past the terminal ordinal (`demand-call-past-terminal`).

**Limits.** Each call is one atomic step for the next ordinal, in
ordinal order. A call does not wait for an earlier result to settle,
so several calls can be outstanding at once. The consumer calls at most
`NItems + 1` times. `DCompletes` covers the item cells and the close;
B13 covers the terminal ordinal. A listener is a flag; no
scheduling of `then` callbacks is modeled. Objects are counted, not
built, so their content is the prose of B4. The text values are not
modeled. This is a check of finite profiles. It is not unbounded, not a
TLAPS proof and not a link to source. It supplies no justified bound and no
All-order coverage qualified pass.

### B13: The terminal ordinal on the block runs

TLA tree/l4/flight-wire/FlightYieldCertificate.tla#DoneCell
TLA tree/l4/flight-wire/FlightYieldDemand.tla#DDoneCell

**Source.** These facts come from the pinned blobs at
`f732f2ad70f3`:

1. **Server.** The done reaction of an `undefined` return queues
   `s:C` with no payload
   (`Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`,
   lines 2044–2045). Later, a flush submits it and the request closes
   (B3, B7). The request close is a server step.
2. **Client dispatch of C.** The client dispatches the row `s:C` to
   `stopStream`
   (`Source packages/react-client/src/ReactFlightClient.js:6084@f732f2ad70f3`).
   That function calls `close` on the controller with `"$undefined"`
   for the empty row
   (`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`,
   line 4255). This is a client step at the read of the row. It is
   different from the server close and from EOF.
3. **close.** `close` sets the `closed` latch and writes the terminal
   cell at the write index
   (`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`).
   After the `M` item rows, the write index is `M`, so this is the cell
   of ordinal `M + 1`. If no call reserved that cell, `close` makes a
   new resolved cell with the JSON
   `{"done":true,"value":"$undefined"}`
   (`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`).
   If a call reserved it, `close` resolves the reserved cell
   (`Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`).
   When the cell has a listener, it initializes at once
   (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   Then `close` increments the write index. Its loop over extra reserved
   cells does nothing unless a call past `M + 1` was made.
4. **next.** Each call of `next()` is synchronous and takes the next
   read index
   (`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
   lines 4199–4219). If that index equals the buffer length and the
   controller is not closed, the call pushes a new pending cell. In all
   other cases it returns the cell at the index and increments the
   index. The call does not wait for an earlier result. So several calls
   can be outstanding at once. A fresh `{done: true, value: undefined}`
   that is not a buffer cell comes only from a call at the buffer length
   after `close`. Because `close` always writes the cell of ordinal
   `M + 1`, only a call past `M + 1` can get one.
5. **EOF.** After `s:C`, EOF reaches `close(response)`
   (`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`)
   or `reportGlobalError`
   (`Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`).
   Both visit only the entries of `response._chunks`
   (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   The iterator cells are not entries there. For the stream chunk,
   `close` and `error` of the controller return at the `closed` latch.
   So EOF after `s:C` changes no iterator cell.

So the terminal call has two branches. **Early**: the call comes
before the client dispatches `s:C`. It reserves the cell of ordinal
`M + 1` as a pending cell. The dispatch of `s:C` resolves it, and it
initializes at once when it has a listener (eager). **Late**: the
client dispatches `s:C` first. The cell is resolved, with no listener.
A later call returns it, and its first `then` initializes it
(`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`)
(lazy). In both branches the result is `{done: true, value: undefined}`.
The server close is not a condition in either branch.

**Certificate.** `FlightYieldCertificate` has a terminal cell `tc` with
a status, the ordinal of the row written into it and a listener flag.
The certificate `Read` of `C` resolves it, or initializes it when a
call reserved it. `DemandDone` is the terminal call: it needs the read
index at `NItems`, so it comes after the item calls. It reserves the
cell, or initializes the resolved cell, and sets the read index to
`NItems + 1`. `DoneCell` states that the terminal cell follows from two
facts alone: whether the client has read `C`, and whether the terminal
call was made. Once `C` is read, every item cell is written. The
server close is not a condition. `Terminates` states that the request
closes, every row is read, and every item cell and the terminal cell
are initialized. `DoneFairSpec` is `FairSpec` with weak fairness of
`DemandDone`. `FairSpec`, `ProducerFair` and `Drained` do not change.
`Reservation` now reads the read index only up to `NItems`, and
`Completes` now reads `ri ≥ NItems`, because the read index can count
the terminal call. These two changes keep the item claims as they
were.

**Concrete terminal cell.** The client of `FlightYieldDemand` keeps the
terminal cell in its own cell array, at ordinal `NItems + 1`. Two steps
change it, by the same buffer rule as the item cells: the client read
of the entry `C`, as `close` at the write index, and the consumer call
of ordinal `NItems + 1`. `YD` maps `tc` from this cell, the item cells
from the cells `1 .. NItems`, `wi` from the write index up to `NItems`,
and `ri` from the call count. So `DemandRefines` compares each change
of the concrete terminal cell with the certificate `Read` of `C` or
`DemandDone`. A call past the terminal ordinal has no certificate step.
`DDoneCell` is `YD!DoneCell`, checked on every reachable state.

**Checked.** The tree cfg (three items, `Want = 4`) checks
`DemandRefines`, `DReservation`, `DDefsReady`, `DCellIdentity` and
`DDoneCell`. The script checks the same properties at `Want = 3` (no
terminal call), and on four items at `Want = 5` and `Want = 4`. The
certificate tree cfg checks `DoneCell`, and the five certificate
profiles of the script check it too. Under `DoneFairSpec`, three
certificate profiles check `Completes` and `Terminates`. Under
`FairSpec`, `Terminates` fails.

**Demand and service.** These are the premises of B12. The script
checks:

- three items: with `Service`, `Demand` and `Want = 4`, the script
  checks `DCompletes`, `DDrained`, `DTerminates` and `DDoneFair`.
  The finite-suffix predicate of `DDoneFair` implies the weaker
  suffix predicates of `DDemandFair` and `DProducerFair`.
  `DDoneFair` also includes mapped safety. The script checks that its
  constants match the independent `DemandRefines` check under `DSpec`.
- three items: with `Service`, `Demand` and `Want = 3`, `DCompletes`,
  `DDemandFair`, `DDrained` and `DProducerFair` hold, and `DTerminates`
  and `DDoneFair` each fail;
- three items: with `Service` and no `Demand`, and with `Demand` and
  no `Service`, `DTerminates` fails while `DemandRefines` holds;
- four items, with no hint call and an accepting writable: with
  `Service`, `Demand` and `Want = 5`, the six properties of the first
  item hold; with `Want = 4`, `DTerminates` fails. The four-item tree
  profile with a hint call and `false` samples has too many states for
  a practical liveness check, so its terminal runs check safety only.

**Witnesses.** Each is a reachable state of the three-item tree cfg: a
terminal cell reserved before `C` is read; a reserved terminal cell
while the server has closed the request and the client has not read
`C`; a reserved terminal cell initialized at the read of `C` (early); a
resolved terminal cell after `C` with no call; a terminal cell
initialized by a call after `C` (late); all four calls outstanding with
no cell settled; and a closed run with every row read and every cell
initialized, the terminal cell too. The certificate tree cfg has
witnesses of a reserved, an early and a late terminal cell.

**Faults.** Five mutants, each on its tree cfg:

- `cert-done-before-c` (`DoneCell`): the certificate terminal call
  before `C` gives the done result at once;
- `cert-done-unsettled` (`DoneCell`): the certificate read of `C`
  leaves a reserved terminal cell pending;
- `done-early-before-c` (`DDoneCell`): the concrete terminal call
  before `C` gives the done result at once;
- `done-missing-settlement` (`DemandRefines`): the concrete client read
  of `C` leaves a reserved terminal cell pending;
- `done-settled-at-close` (`DDoneCell`): the concrete client settles a
  reserved terminal cell at the server close, before it reads `C`.

The script also runs `done-missing-settlement` as a liveness control:
`DTerminates` fails under `Service` and `Demand` with `Want = 4`.

**Limits and audit notes.**

- **Calls.** "Atomic" means that a `next()` call and its reservation or
  read are one step. A call does not wait for an earlier result, so
  several calls can be outstanding. The model has no call past the
  terminal ordinal. So it does not cover the loop of `close` over extra
  reservations or the fresh done result of an extra call, and this LLP
  claims nothing about them. LLP 0155 explains the surplus cases,
  under its premises. The model still has no such call.
- **Listeners.** A reserved cell has the listener flag set, as in B12.
  This stands for a `then` that the caller attached before the cell
  was resolved. In a run where the caller attaches `then` only after
  the dispatch of `C`, the reserved cell resolves with no listener and
  initializes at that `then`. The model does not have that order as a
  separate case. "Settled" means the cell state. No listener delivery,
  wake order or callback is modeled. [LLP 0160](0160-flight-iterator-callback-delivery.explainer.md) B8 reads the flag as the
  eager grant and explains the delivery cases. Its general delivery claim remains open.
- **Values.** The model does not count the terminal result object in
  `objs`, and it does not model the `undefined` value. These come from
  the source facts above.
- **EOF.** EOF is not a model step. EOF is the state where the request
  is closed and the client has read every accepted row. The EOF
  argument is source fact 5 above, not a check.
- **Scope.** This is a check of finite profiles: three items, and four
  items with a lighter profile for liveness. It is not unbounded and
  not a TLAPS proof. It is not a link to source. The source facts are
  prose. It supplies no justified bound and no a pass for all arrival orders.

### B14: Callback delivery at a selected record yield

The [bounded callback evidence](0150-flight-iterator-record-yield.explainer.md#record-yield-callback-measurements)
covers one selected record-yield site per program in the shared
LLP 0150/0151 attachment and callback cell. Definitions for that
record are already dispatched when its model row writes the cell.
Before the model row, a reserved cell stays pending. After the
model row, the cell holds a resolved recipe until an independent
attachment initializes it, unless an earlier attachment already
caused eager initialization and delivery.
TLA tree/l4/flight-wire/FlightRecordYieldCallbacks.tla#RecordBoundary.

The three direct registrations are independent even when the first
and last use the same function. The pending list detaches, and its
direct entries run in registration order. The nested registration
on the initialized cell runs before the first callback returns.
The native reaction follows the grant to the assimilating resolver
and cannot run inside the synchronous wake.
TLA tree/l4/flight-wire/FlightRecordYieldCallbacks.tla#RecordDelivery.
TLA tree/l4/flight-wire/FlightRecordYieldCallbacks.tla#RecordOrder.

Under weak service for the modeled actions, the bounded calls and
EOF occur and the selected callback program finishes.
TLA tree/l4/flight-wire/FlightRecordYieldCallbacks.tla#RecordCallbacksCompleted.
The default safety profile is `one-record` at ordinal one. The
alternate service profile is `adjacent-records` at ordinal two.
The standalone callback runner checks safety and fair completion
for both words and `record-text` at ordinal one. It activates four
exclusion controls per profile. The expected violations witness a
pending list at the last definition, a written unattached recipe,
a native reaction after EOF, and a native reaction between the
first direct wake and later attachments. The ordinary safety
config leaves `Witness = "off"` through the module definition.
TLA tree/l4/flight-wire/FlightRecordYieldCallbacks.tla#RecordWitness.

<a id="b15"></a>
### B15: Preserve field positions across the second record

TLA tree/l4/flight-wire/TracePublicationSource.tla#NextYield

Use [LLP 0146 B10](0146-flight-publication-block.explainer.md#b10).
The second record uses the same three field positions with references
to 5, 6 and 7. Its model completion advances the grant count from one
to two on early demand. Reusing the corresponding field of the first
yield would preserve the string content.

## Finite verification bounded evidence for record yields

**checked-bound ruling.** The following checks close the listed dimensions only for the
listed finite profiles, at their modeled seams. They do not establish
a cutoff. The two record shapes with two and one long definition
fields exercise a multi-pair job, the next job's shifted IDs, and
distinct item objects. The single-record profiles also exercise the
LLP 0150 family. Use the exact generated configs from
[the check runner](../scripts/flight/iterators/record-yield-bound.mjs).
The lists below describe shapes, not a Cartesian product.

| Checks | Exact profile basis |
| --- | --- |
| Blocks safety and service | `FlightPublicationBlocks.cfg`: empty text, record (2), empty text, record (1). Pressure enabled, four hint calls including a repeat. Also the same profile with `HDirect = {2}` and `Gap = 1`, so a fresh call is direct and the last call occurs in the generator before suspension. |
| Terminal safety and completion | `FlightYieldDemand.cfg`: record (2), nonempty text, record (1), one hint, pressure enabled, four calls. Also two adjacent records (2, 1), one hint, accepting writes, three calls (the runner specifies the replacement byte lengths). |
| Surplus safety | `FlightSurplusYield.cfg` and `FlightSurplusYield.alt.cfg`: record (1), alone or followed by nonempty text, one hint, pressure enabled, at most four calls. |
| Owed program safety and completion | `FlightSurplusYieldOwed.cfg`: record (1), one hint, pressure enabled, three calls. Also the accepting adjacent-record profile with four calls. One surplus ordinal in each, a `then` owed on every site, no others. |

**Transport scope.** B3 and B11 give the server correspondence. A
flush cannot run inside a `Push` job, but reads of previously accepted rows
may interleave. A pair is one regular entry at the capacity sample, and the whole accepted regular
word is the hint erasure at close. The runner checks the block and
mapped certificate invariants, `Refines` and `YieldRefines`, together
with staging, pair atomicity, FIFO and safe close. The fresh-direct
profile witnesses a hint stop with a remaining hint and one regular
entry submitted. Its `NoHintStop` and `HintsFirst` antecedents are
false, so the priority guarantee is only for the short-hint and
accepting profiles. The decoded word is observed at whole-row/pair
boundaries. Normalized lengths and the eight-unit view exercise the
staging rules, not literal Node buffer sizes or encoded text and IDs. Neither arbitrary byte frame partitions nor re-splitting
an empty text row across erased frames is checked. B7 remains the
source argument for the empty predecessor rule.

**Demand and arrival scope.** B4 and B12–B13 pair item and terminal
states with the pinned client parse, dispatch of payloadless `C`,
and indexed `next()`. `DemandRefines` and the four demand invariants
check the bounded client, through ordinal `NItems + 1`. Its eager
listener is part of the reservation abstraction, not an independent
attachment. The surplus product instead checks `SurplusRefines`,
`DispatchReady`, `MappedLaws` and the owed program's
`SurplusRelation` (LLP 0155 B11 and B16). It allows independent
attachments, reentrant calls in wakes, and the close loop. Each
transport read dispatches at most one row and waits for `SC!Idle`.
Producer service may run while the client is busy, but another row
cannot dispatch then. This is not a claim about arbitrary native
chunk arrivals during a wake. The two client products are separate
checks over the producer model, not a refinement between the products.
Neither product directly checks runtime source traces.

**Fairness scope.** Finite verification runner checks the transport model's
`Completes` (server close and receipt of the full submitted word),
`YieldFair` and `YDrained` under `BlocksFairSpec` without demand.
The certificate's separate `Completes` also requires initialized
item cells, under its own demand premise. `DFairSpec` keeps both weak transport
service and weak fairness of the bounded call. It gives
`DCompletes`, `DDrained`, `DTerminates` and `DDoneFair`. The last
checks the existing finite-suffix formulation of the mapped weak
fairness (B12–B13 and `FlightYieldCertificate`). Its safety conjunct
is also checked directly under `DSpec` on the same constants. The
`OFairSpec` checks keep each transport obligation, the close loop
and wake end obligations, the owed call bound, and separate weak
fairness of each owed `then`. `OwedCalls` and `OwedThens` assert calls
and settled sites, not callback invocation. EOF is represented by
close plus consuming the submitted word, not a separate action. There
is no fairness of external network arrival, callbacks or host code.

**Verification.** Run the following with the installed native
everystate 0.4.7 (SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`
on the checked host).

```sh
pnpm flight record-yield-bound -- <new-report-dir>
```

Each positive graph exhausted. The numbers are generated / distinct
states. Safety and liveness on the same constants reached the same
graph sizes. The jobs, ordered fields and call ordinals are
distinguished, so no symmetry set is used.

| Profile | Generated / distinct | Depth |
| --- | ---: | ---: |
| Blocks | 9,446 / 4,248 | 51 |
| Blocks with hint pressure | 23,391 / 10,584 | 61 |
| Demand, record/text/record | 51,078 / 18,376 | 52 |
| Demand, adjacent records | 6,875 / 2,818 | 45 |
| Surplus, one record | 65,330 / 27,806 | 43 |
| Surplus, record/text | 183,872 / 70,078 | 49 |
| Owed, one record | 15,815 / 6,432 | 39 |
| Owed, adjacent records | 143,415 / 56,198 | 55 |

In the record/text/record probe that checked the mapped weak fairness
conjuncts individually, exploration reached all 18,376 states within
one reported second but final liveness exceeded the probe budget.
The bounded verdict uses the equivalent finite-suffix check documented
in the certificate, with no change to concrete fairness or constants.
On that run the final liveness pass took less than one reported second
after exploration. The per-action
coverage probe distributes the existing `BlocksNext` guard over its
disjuncts, reaches the same graph sizes, and reports the following
distinct/generated counts in the checker's discovery order.

| Action | Distinct/generated | Action | Distinct/generated |
| --- | ---: | --- | ---: |
| StartRender | 2/10 | Call | 2/10 |
| RootRow | 3/20 | Push | 52/4,878 |
| Pipe | 6/30 | Begin | 35/4,943 |
| HintEntry | 5/25 | HintDone | 35/1,481 |
| RegEntry | 174/4,568 | RegDone | 35/1,481 |
| End | 67/2,977 | Drain | 49/2,920 |
| Read | 3,868/13,692 | Consume | 14,042/14,042 |

None of those actions is unreachable in this demand profile. With
accepting writes the pressure sample and ensuing drain are unreachable
by construction.

The runner reuses 34 yield-induction controls, 10 surplus-dispatch
controls and six owed-program controls at their authored constants.
The action faults are checked against the named refinement, not
accepted on parser or evaluation errors. The controls include a split
job, second owner before its definition, wrong ordinal and object
reuse, settlement at server close, row arrival during a wake, missing
owed surplus call and missing owed surplus attachment. Their witness
variants reach early, terminal, late, reentrant and loop-wake states,
and all three surplus routes (loop, late and fast). Separate
witnesses reach a pressure cut inside a record block, the direct hint
stop, and the three terminal cases listed below. Removing transport
service, demand service or the terminal call fails `DTerminates` on
the adjacent-record profile. None of these runs use simulation.

**Disposition.** Finite verification transport and controller evidence proposes
four bounded ledger cells, with no credit outside these profiles.
The exact callback and renderer programs have separate evidence in
B14 and LLP 0267.

- **Word, blocks and slicing** at the submitted row/pair seam only.
  Arbitrary receipt partitions, empty-row re-splitting and raw bytes
  remain open.
- **Calls through the terminal ordinal** for the two demand profiles,
  including reservation after server close but before client `C`,
  and eager and late initialization.
- **Surplus calls past it** for the surplus products, including retained
  reservations through the close loop and fresh fast-path results.
- **Completion** for transport drain, terminal completion and the two
  stated owed programs under their respective fairness.
- **Attachments and callbacks** and **Composition and decoded convergence** remain
  open. The model checks flags and settled sites, not delivery or a
  renderer. The B10 exclusions still apply. No other hint sizes,
  record widths or orderings, call or attachment bounds, distinct
  EOF event, return writer, or a pass for all arrival orders is inferred.

## Boundary contract

**Producer.** LLP 0144 B1 for the hint sites and the text items, and B1
here for the records. LLP 0148 B2 and B2 here for the pinned flag.

**Transport.** As in LLP 0146 and LLP 0148, with the host premise of
LLP 0148 B1 item 6.

**Client.** As in LLP 0143. The consumer program is fixed and does not
depend on host hint effects.

**Not covered.** B10.

## Sources

- OBSERVED B15, `Source packages/react-client/src/ReactFlightClient.js:1002@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:2072@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`
  send each yield directly to the row emitter and call `next` after it.
- `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`
  give the dedupe miss and the ID of each long field.
- `Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:1175@f732f2ad70f3`
  are the only readers of async storage that the bridge needs.
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4135@f732f2ad70f3`
  write the item cells in order.
- `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`
  decodes a reference with a hex ID.
- The other cited lines are those of LLPs 0143, 0146, 0148 and 0150.

## Invariants

The source explanation proposes the following invariants for the
general profile. Before a reaction, the expected `nextChunkId` is 2
plus the long fields of the earlier records. The dedupe map would hold
only root task entries, and the debt would equal the stop unit plus
the queued units. A record job would push its pairs at the next IDs
in field order, then its yield row at the stream ID referring to
those IDs. The proposed transfer to LLP 0146 requires disjoint,
increasing definition ID sets and block completion in push order.
The candidate client observation requires each record cell to
initialize once, after all its definitions, to a fresh record
observation. R-109 records the finite checks, and the general extension
remains open.

## Model

`FlightYieldJobs` holds the authored item sequence. `FlightPublicationBlocks`
extends `FlightIteratorHintsFlush` with the blocks `Spans` derived from
it, each pushed by one job, and maps its state to
`FlightYieldCertificate`, the job-level model of the producer and
decoder certificate (B11). `FlightYieldDemand` adds a bounded consumer
and a client with its own cells and maps to the certificate with
demand (B12), through the terminal ordinal (B13).
Both omit the text, the byte content of the rows and the dispatcher, and
the certificate model also omits hints and the staged view. B9 lists the
profiles, witnesses, controls and mutants. B2–B8 give the prose argument.

## Rulings

[R-109](0090-flight.explainer.md#r-109) records the configured
`FlightPublicationBlocks` checks. The every-size extension remains open.

the surplus-read and late-pipe failures each remain one exact
counted FAIL. The all-order coverage coverage requirement is still unmet, with no
qualified pass. No cutoff and no proof reuse claim.

## Verification and completion

At bd1b10d8245d, `pnpm flight publication-source` checks the fixed B15 cases. Borrowing the first record’s right definition violates `NextYield`. These are R-129 observations.

1. **Prose argument.** B2–B8 with the cited lines and LLPs 0126, 0135, 0137,
   0141, 0143, 0144, 0146, 0147, 0148 and 0150.
2. **Regressions.**

   ```sh
   pnpm flight yield-induction -- <new report dir>
   ```

   `pnpm check` runs the three induction tree cfgs with their
   thirty-four mutants. The archived equivalents at `9637fccc`
   use `pnpm exec sh scripts/check-flight-yield-induction.sh` and
   `pnpm exec node scripts/check-flight-record-yield-bound.mjs` with
   fresh report directories, plus `pnpm check:llp-refs` and
   `pnpm check:pairing`. For B14 in that archive run the direct
   `scripts/check-flight-iterator-callbacks.mjs` and
   `scripts/check-flight-iterator-callbacks-source.mjs` entry points
   with `pnpm exec node` and `--record-yields` before the positional
   arguments. The source launcher needs `NODE_ENV=production` and
   the matching React artifacts described in the callback evidence.
   The induction and finite verification transport verdicts are model checks. The
   B14 production samples observe the separate callback boundary.
3. **Gate grading.** Unchanged.
