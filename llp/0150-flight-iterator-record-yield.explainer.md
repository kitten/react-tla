# Record yield with long text fields of a Flight iterator beside resource hints

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0146](0146-flight-publication-block.explainer.md) B7 and
[LLP 0148](0148-flight-iterator-long-text-return.explainer.md) B10 record
that no admitted producer gave a block of `k ≥ 2` entries that later
regular entries follow. This LLP gives one, at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The single-shot generator
yields one short fresh plain record `y` whose `p ≥ 1` fields hold
strings of Rlong. Later text yields and the done row follow it. The
yield reaction queues `p + 1` regular entries in one job: one text
definition pair for each long field, in field order, and then the
yield row at the stream ID. This is a block of LLP 0146 with
`k = p + 1`, and it is not the last block of the regular word.

B1–B4 give the family, field `h` composition, yield job and client
observation. B5–B8 give the block, pressure, hint and demand arguments.
B9 separates the model profiles from producer admission, and B10
lists the gaps.

Checked credit is limited to the profiles recorded in B9. The general
family correspondence remains open under all-order coverage.

## Behaviour

### B1: Fix the family

Prose-only. Use the family of
[LLP 0144](0144-flight-generator-hints.explainer.md) B1, which includes
the hint site at field `h` of
[LLP 0143](0143-flight-iterator-hints.explainer.md) B1 and the
generator calls before the first suspension, with one change to the
yields. The generator `g` yields, in this order:

1. text strings `t[1], …, t[n]`, with `n ≥ 0`, as in LLP 0143 B1;
2. one record `y`;
3. text strings `u[1], …, u[q]`, with `q ≥ 0`, as in LLP 0143 B1.

Then it returns `undefined`. Each text can be empty and can have any
length. The record `y` satisfies these conditions:

- **Shape.** The shape, key and realm conditions that
  [LLP 0147](0147-flight-iterator-record-return.explainer.md) B1 and
  [LLP 0149](0149-flight-iterator-record-long-fields.explainer.md) B1
  item 1 state for `r`. `y` has `m` own fields in creation order
  `k1, …, km`. Each value is in Rscalar of
  [LLP 0145](0145-flight-iterator-scalar-return.explainer.md) B1 or in
  Rlong of LLP 0148 B1. `f1 < … < fp` are the positions of the long
  values, with `p ≥ 1`.
- **String framing and allocation.** LLP 0149 B1 items 2 and 3 for
  each long value, with the IDs `2, …, p + 1` (B3). These are at most
  `2^31 - 1`, which is the ID bound `1 + R + D` of
  [LLP 0126](0126-flight-iterator-producer.explainer.md) B3 with
  `R = 0` and `D = p`.
- **Freshness.** `y` is fresh: no earlier value of the run, the root
  record, `t[1..n]` and the hint arguments included, is `y` or holds
  `y`. The generator yields `y` once. The expression that gives `y`
  runs no user code, and nothing mutates `y` after the yield.
- **Fixed.** `y` and its values are fixed before any schedule and do
  not depend on flushes, delivery or demand (LLP 0126 B1).

The host premise is LLP 0148 B1 item 6. The hint sites are the
admitted synchronous sites of LLP 0144 B1: the call at field `h` and
the calls before the first suspension. The yield of `y` is after a
suspension, so its job and every later job make no hint call. No hint
key starts with `$`. The pinned ledger flag is on, LLP 0148 B2 gives
the bridge, and the program makes no ledger use.

`R0 = {h: null, sequence: g0}` and `R1 = {sequence: g0}` are as in
LLP 0144 B1, with these yields.

### B2: The base certificate and its composition with field h

Prose-only. **Proposed transfer from LLP 0126 to `R1`.** `y` is a fresh record whose
leaves are scalars and strings, in the domain of LLP 0126 B1. Raw text
is Unicode scalar strings. LLP 0126 B2 gives the block of a model item:
"its definitions in traversal order followed by its model" at the
stream ID. The `n + q` text yields are direct items. The return is
`undefined`, so the return block is `C` alone. LLP 0126 B3 counts
`R = 0`, `D = p` and `J = n + q` direct items out of `n + 1 + q`. So the
maximum ID is `1 + p`, and the pending units are
`3 + (n + 1 + q) + (n + q) + 2p = 4 + 2n + 2q + 2p`. B3 re-derives
these facts from the pinned source.

**Composition with field `h`.** The yield job reads only these values
that the root walk could change:

1. `nextChunkId`, once for each long field. Field `h` reserves no ID
   (LLP 0143 B2 item 1 and B3), and a direct text yield reserves
   none (LLP 0143 B2). So the IDs are `2, …, p + 1` in the runs of `R0`,
   `R` and `R1`.
2. The dedupe map, at `y` and at the wrapper `{'': y}` (B3 step 3).
   `y` is fresh, and the wrapper is a new object of the job, so
   neither has an entry in any of the runs.
3. The row-size counter. The stream frame saves and restores it
   (`Source packages/react-server/src/ReactFlightServer.js:7885@f732f2ad70f3`,
   lines 7885–7889), and it is read only at element and lazy visits
   (LLP 0143 B2 item 2). The walk of `y` makes neither.

The taint test reads only the registry. So the `p + 1` entries of the
yield job are the same in the runs of `R0` and `R`. The base word
`W0` of `R0` is the start row, the root model row with the extra
member `"h":null`, the `n` text pairs, the `p` text definition pairs,
the yield row, the `q` text pairs and `s:C`: `n + p + q + 4` regular
entries. Its push order is fixed by the author.

### B3: The yield job in source order

Prose-only. Let `s = 1` be the stream ID. The progress reaction for
`y` finds the stream task pending and the entry not done. It runs
these steps synchronously, in this order
(`Source packages/react-server/src/ReactFlightServer.js:2072@f732f2ad70f3`,
lines 2072–2080):

1. **Item unit.** It sets the stream task model to `y` and adds one
   pending unit for the yield row.
2. **Direct route.** It calls `tryStreamTask`, which runs
   `tryStreamTaskWithRequest` in `runWithRequest`. That saves the
   row-size counter and calls `emitChunk` on `y` with the stream task
   (`Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`).
   It does not set `modelRoot`, does not create a task and does not
   call `retryTask` or `outlineModel`. `y` is not a string, a server
   reference or a binary value, and there is no tee. So `emitChunk`
   calls `emitModelRowForWire`, which calls `resolveModel` on `y` with
   the new wrapper `{'': y}` as parent and the empty key
   (`Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`,
   line 7685).
3. **Root visit: the dedupe miss.** `resolveModel` finds no `toJSON`
   on `y`, and `renderModel` walks it
   (`Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`).
   The walk takes the object branch with no element case, no client
   or server reference, no temporary reference and no taint entry, as
   in LLP 0147 B3 step 1
   (`Source packages/react-server/src/ReactFlightServer.js:4764@f732f2ad70f3`).
   It reads the dedupe entry of `y`, and `y` is fresh, so there is
   none
   (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).
   `then` is not a function. With no entry the walk does not read
   `modelRoot`, and it takes the parent case: the key is empty, so it
   has no `:`, and the walk reads the entry of the wrapper. The
   wrapper is new, so there is none, and the walk writes no entry
   (`Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`,
   lines 5059–5092). `y` is none of the special kinds, and its
   prototype is `Object.prototype`, so the walk returns `y`
   (`Source packages/react-server/src/ReactFlightServer.js:5094@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5167@f732f2ad70f3`,
   line 5247). This visit walks no field, reserves no ID and pushes
   nothing. The row-size counter is read only at element and lazy
   visits, which are the only places that outline for size
   (`Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`,
   line 4894). So there is **no outline**: `y` gets no task, no ID
   and no dedupe entry, and the yield row is at `s`. This is the
   difference from LLP 0149 B3, where the done reaction outlines the
   return at ID 2 and the visit takes the `modelRoot` case.
4. **Field walk.** `resolveModel` visits the own keys of `y` in
   `for-in` order, which is creation order
   (`Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`).
   The parent of each field is `y`. The scalar and long string
   branches are those of LLP 0149 B3 step 5. The `j`-th long value
   calls `serializeLargeTextString`, which adds one pending unit and
   reserves `tj = nextChunkId++`. `emitTextChunk` adds one pending
   unit and pushes the pair `tj:T<Lj in hex>,` and `y[kfj]` with
   `queueAtomicPair`. The walk returns `"$" + tj` in hex
   (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).
   No other step of the job reads `nextChunkId`, and before the job
   `nextChunkId` is 2 (B2 item 1). So `tj = 1 + j`, and the `j`-th
   pair is the `j`-th push of the job. A string reads and writes no
   dedupe entry.
5. **Yield row.** `emitModelRowForWire` stringifies the copy and
   pushes the row `1:{…}` and LF with `emitModelChunk`
   (`Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`).
   The member of field `kfj` is the key and the JSON string of
   `"$" + tj`. The row adds no pending unit. `tryStreamTask` restores
   the row-size counter.
6. **After the block.** The reaction calls `completeWork`, which with
   no ledger declarations pushes nothing (LLP 0148 B2 item 6), and
   `enqueueFlush`, which only schedules a flush in a later job
   (`Source packages/react-server/src/ReactFlightServer.js:7917@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`).
   Then it calls `iterator.next()`
   (`Source packages/react-server/src/ReactFlightServer.js:2080@f732f2ad70f3`).
   That is the first user code of the job. It resumes `g` after the
   last push of the block. By B1 the rest of `g` makes no hint call
   and no Flight call, so it pushes no regular entry in this job. The
   next entry, `u[1]` or `s:C`, is pushed by a later progress
   reaction (LLP 0126 B2).

**IDs and debits.** The job reserves the IDs `2, …, p + 1` and adds
`1 + 2p` pending units: the item unit and two for each pair. The
lifetime count is `4 + 2n + 2q + 2p`, as in B2. The regular loop
debits two units for each pair and one for each newline row
(`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
So pair `j` carries the two units of `tj`, and the yield row carries
the item unit. The job does not touch the stop unit, which stays owed
until `s:C`. The walk reads each field once. No step calls user code
before step 6: each property read on `y` is an own data property or
reaches `Object.prototype`, which has no such property (B1). The walk
reuses no dedupe entry, so it does not call `recordUnitReference`.

### B4: Client framing, the item cell and its value

Prose-only. **Pairs.** As in LLP 0149 B4: each pair is a `T` row with
a nonempty body, and `resolveText` creates chunk `tj` initialized with
`y[kfj]`
(`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`).
No earlier row and no earlier reference names `tj`, and no later row
has the ID `tj`. So the chunk stays initialized with that string.

**Yield row.** The first byte after `1:` is `{`, which is not a tag,
so the row is untagged and ends at its only LF
(`Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`,
lines 6241–6254). The default case calls `resolveModel` for ID 1
(`Source packages/react-client/src/ReactFlightClient.js:6124@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
The start row `1:x` completed earlier and installed chunk 1 as an
initialized stream chunk with the controller
(`Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
So `resolveModelChunk` finds a chunk that is not pending and passes
the JSON to `enqueueModel`
(`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
lines 1019–1025).

**Item cell versus value.** The `n` text yields each called
`enqueueValue` once, so the write index is `n`, and the cell is
ordinal `n + 1`. `enqueueModel` makes the **item cell** from the JSON
text `{"done":false,"value":` + the row JSON + `}`
(`Source packages/react-client/src/ReactFlightClient.js:4135@f732f2ad70f3`):

- If no reader reserved the cell, it is a new resolved model with no
  listener
  (`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`).
  It initializes later, on demand
  (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
- If a reader reserved it, the cell is a pending chunk. It becomes a
  resolved model, and if a resolve list waits, it initializes at once,
  inside the processing of the yield row
  (`Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  lines 1027–1041).

The **value** of the item has no chunk of its own. Unlike the done
cell of LLP 0149 B4, which reads the writer chunk 2, the item cell
holds the record JSON inline. So the item and its value initialize
together, in one `initializeModelChunk` of the item cell
(`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).

**Initialization.** That call runs at the yield row or later. By B5
every pair completes before the yield row, so each chunk `tj` is
initialized when it runs. `parseModel` calls `JSON.parse` and revives
the result from the wrapper
(`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
The member `done` is `false`. The member `value` is a new plain
object `o` with the members in text order, and `reviveModel` replaces
each member in place. A scalar member is kept as in LLP 0147 B4. A
member `"$" + tj` is a reference, because its second character is a
hex digit and no case of `parseModelString` is a hex digit
(`Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`).
`getOutlinedModel` finds chunk `tj` initialized, with an empty path,
and `createModel` returns its string
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
No dependency is pending, so no handler is created, and the item
cell becomes initialized with `{done: false, value: o}`. Premise S3
of [LLP 0141](0141-flight-observation-service.explainer.md) for this
model item is derived, not assumed. Each chunk `tj` is read once, by
the member of field `kfj`.

**Freshness and identity.** The item cell initializes once. Later
reads return the same `o`. `o` is a new object of that parse, and no
other cell, the root record and the done cell included, holds it. `o`
is not `y`. It has
the keys of `y` in creation order and the prototype
`Object.prototype`. Each scalar member has the value of LLP 0147 B4,
and each long member `o[kfj]` is a string equal to `y[kfj]`. Strings
compare by value, so equal long strings at two fields, which have two
IDs, give equal members. The observation of
[LLP 0107](0107-flight-ordinary-certificate.explainer.md) is the
ordinary data graph, so `o` is the observation of `y`.

**EOF.** Each chunk `tj` is initialized and has no controller, so the
EOF sweep does not change it
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
An item cell first read after EOF still initializes as above.

### B5: The yield block

Prose-only. The `p` pairs and the yield row are a publication block
with `k = p + 1`. The premises of LLP 0146 B1 hold:

1. **One job.** The progress reaction pushes all of them, in this
   order (B3).
2. **No flush.** Between the first and the last push the job runs only
   the rest of the field walk, the rest of `serializeLargeTextString`
   and `emitTextChunk`, `stringify` and `emitModelChunk`. None of them
   is a flush entry point of LLP 0146 B1. `completeWork` and
   `enqueueFlush` run after the last push.
3. **No user code.** B3: the walk calls no user code, and the first
   user code, `iterator.next()`, runs after the last push.
   `callOnAllReadyIfReady` is not called in this job.
4. **Whole entries.** Each pair is one atomic entry with two units.
   The yield row holds the item unit.
5. **Definitions and owner.** Pair `j` is the only row at the fresh ID
   `tj`. No row before it refers to `tj`, and the yield row, the owner,
   refers to it. The owner is at the stream ID `s`, which is not fresh.
   Premise 5 asks freshness only of the definitions.

The proposed LLP 0146 transfer requires whole-block publication
before submission, pressure at interior cuts, no interior close and
client completion of the pairs before the yield row. B9 checks the
listed abstract publication profiles.

**Nonterminal.** The block is not the last block of `W0`: `q` text
pairs and `s:C` follow it, each pushed by its own later progress
reaction (B3 step 6). The stop unit is still owed after the block, so
no flush closes at its end (LLP 0146 B4 item 1 applies with the stop
unit in place of a block unit). So this is an admitted producer of the
nonterminal shape of LLP 0146 B7.

### B6: Cuts at the interior boundaries and after the owner

Prose-only. **Interior.** Apply the local causes of LLP 0148 B6 to each
pair, with `s` the staged count before the pair in the flush that
submits it. A `false` sample after pair `j` is a pressure cut by B5.
It comes from an own write of the pair or from a hint stop before it
in the same flush. The header `tj:T…,` is ASCII with `hj` bytes, at
least 7, and is always staged. The pair is write-bearing at `s`
exactly when `|y[kfj]| ≥ 1366` or `s + hj + Lj ≥ 4096` (LLP 0148 B6).
A direct content leaves `s = 0` for the next entry.

**Owner.** The yield row is one string chunk of `w` UTF-8 bytes and
`u` UTF-16 units, at least 13 bytes: `1:{"k":"$2"}` and LF, with a
one-unit key. It is direct when `3u > 4096`, and then it always
writes. Otherwise it is staged and write-bearing at `s` exactly when
`s + w ≥ 4096`
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:62@f732f2ad70f3`,
[LLP 0137](0137-flight-sampled-capacity.explainer.md) B3). The
boundary after the owner is **not** inside the block. A flush can end
there with a `false` sample and the next entry queued, which is a
pressure cut. It can also end there with an empty queue before the next
reaction pushes, which is an empty-queue cut. Its continuation then
needs the flush that the next reaction schedules. LLP 0146 gives no
claim at this boundary.

**What this does not claim.** These are conditions on one flush. This
LLP does not claim that a run of an admitted producer reaches a given
`s`, a given queue of hint entries or a given order of the next push
and the scheduled flush at a given boundary. The proposed extension uses the direct-write case of LLP 0148 B6 when `|y[kfj]| ≥ 1366`, where a `false` result gives the cut after pair `j`. The model witnesses of B9 show cuts after the
first and second pair, both cuts after the owner, and the next entry
pushed while the whole block is still queued, in finite byte profiles,
not in admitted runs.

### B7: Empty predecessor, erasure, delay and service

Prose-only. **Empty predecessor.** If `t[n]` is empty, its row `E` is
directly before pair 1 in `W0`. Pair 1 starts with the hex digit `2`.
Its header has at least seven bytes, so that byte is never its last.
It is a length row with a nonempty body. Pair 1 is the candidate successor of `E` for the LLP 0143 B6 item 1 transfer (LLP 0146 B5). An empty `u[i]` is followed in `W0` by `u[i + 1]` or `s:C`, as
in LLP 0143 B6.

**Erasure.** LLP 0146 B6 applies with this block. The hint paths do
not read or write `nextChunkId` or `pendingChunks` (LLP 0143 B3,
LLP 0144 B4), and they write no entry of the dedupe map that the walk
of `y` reads (B2). So the IDs, the lengths `Lj` and the payloads are
those of the run of `R0`. The proposed erasure compares the accepted word with `W0` and uses
pair 1 as the successor of `E` in the LLP 0143 B6 re-split.

**Delay.** After a hint stop a hint row can fall between two entries
of the block on the wire, and the yield row can be submitted while a
hint row is still queued (LLP 0146 B5). This changes host write
results and the timing of hint dispatches, not the regular word.

**Service.** As in LLP 0148 B8: every flush with a nonempty queue
submits at least one entry, a later `drain` resumes after each
pressure cut, and each later reaction schedules a flush after its
push. The proposed service correspondence requires close after `s:C` and
delivery of the accepted bytes before EOF.

### B8: Fixed demand and the observation

Prose-only. The yield adds no demand: the client reads each chunk `tj`
only inside the initialization of the item cell. With demand through
ordinal `n + 1 + q + 1` and the service premises of LLP 0126 B4 and
LLP 0141 B11, the observed iterator gives `t[1], …, t[n]`, then
`{done: false, value: o}`, then `u[1], …, u[q]`, then
`{done: true, value: undefined}`, and the root record has field `h`
equal to `null`. Without demand of ordinal `n + 1`, `o` is not
observed. A call past ordinal `n + 1 + q + 1` gets done with value
`undefined` and reads no chunk ([LLP 0155](0155-flight-iterator-surplus-next.explainer.md) B5–B6, in source prose). The
client hint dispatches are `Hcert` of LLP 0144 B3, once each and in
order.

### B9: Model profiles and admitted producers

Prose-only. The model of LLP 0146 omits row content, IDs and the
client cells. A block of this family is a run of `p` pairs and then
one single row, with later entries after it.
`FlightPublicationBlock.alt.cfg`, which `pnpm check` runs, is this
shape with `p = 2` after an empty text yield, with one later text pair
and `s:C`. Its two mutants swap the second pair and the owner, and let
a flush end after a `true` sample. The check script runs `p = 1` and
`p = 2` with `s:C` after the block, with staged, wide, direct and mixed
contents and a direct owner, and the alternate cfg with all properties.
Its witnesses show a cut after each pair, an empty-queue cut and a
pressure cut after the owner, and the next entry pushed while the
whole block is still queued. A split-job control shows that
`BlockWhole` fails without the atomic job.

The shapes `later`, `later-pair` and `nonterminal-model` of the check
script, one or two pairs and then two single rows that a later entry
follows, still have no admitted producer. They are regressions of the
lemma only.

### B10: Gaps

Prose-only. Each of these is outside the family and stays open:

- a record yield beside a non-undefined return, and a yield of the
  same record twice. The walk writes no dedupe entry for `y`, so a
  second yield of `y` walks it again; this LLP does not derive that
  case. Two or more distinct fresh record yields are in
  [LLP 0151](0151-flight-iterator-record-yields.explainer.md);
- nested records or arrays, long strings as keys or array entries,
  binary leaves, and short values outside Rscalar;
- a long value with a lone surrogate, `Lj > 2^31 - 1`, and any value
  that the host cannot allocate;
- hint calls after a yield, hint keys that start with `$`, authored
  ledger use, taint entries, development, profiling, a debug
  destination and the tee;
- rejection, abort, halt and stopped paths of the iterator;
- whole-run reachability of a given staged count, hint queue or push
  order at a boundary (B6).

<a id="b11"></a>
### B11: Wait for the first complete record owner

TLA tree/l4/flight-wire/TracePublicationSource.tla#FirstYield

Use [LLP 0146 B10](0146-flight-publication-block.explainer.md#b10).
Require ordered field references to 2, 3 and 4. No listener may answer
at a partial definition or at the complete third definition. The last
byte of the first record model answers exactly one reserved read.

## Boundary contract

**Producer.** LLP 0144 B1 for the hint sites and the text yields, B1
here for `y`, and LLP 0148 B2 for the pinned flag.

**Transport.** As in LLP 0146 and LLP 0148, with the host premise of
LLP 0148 B1 item 6.

**Client.** As in LLP 0143. The consumer program is fixed and does not
depend on host hint effects.

**Not covered.** B10.

## Sources

- OBSERVED B11, `Source packages/react-client/src/ReactFlightClient.js:1002@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:2072@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`
  send a yield directly to the row emitter and call `next` after it.
- `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`
  give the dedupe miss of a fresh record under a new wrapper.
- `Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`
  limits size outlining to element and lazy visits.
- `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4135@f732f2ad70f3`
  route a model row at a stream ID to the item cell.
- The other cited lines are those of LLPs 0143, 0147, 0148 and 0149.

## Invariants

The yield job pushes the pairs at IDs `2, …, p + 1` in field order and
then the yield row `1:{…}` with the member `"$" + tj` at field `kfj`,
in one job, with `1 + 2p` pending units, no outline and no dedupe entry
for `y`. User code runs only after the last push. The IDs and lengths
are the same in the runs with and without hints. The entries are a
block of LLP 0146 that later regular entries follow. A cut after any
pair is a pressure cut. The client completes every pair before the
yield row, and the item cell initializes to `{done: false, value: o}`,
with `o` the observation of `y`.

## Model

No new module. `FlightPublicationBlock.alt.cfg` and the profiles of B9
are in
[`scripts/flight/iterators/publication-block.sh`](../scripts/flight/iterators/publication-block.sh).
The model omits row content, IDs, the text, the client cells and the
dispatcher. B2–B8 explain the source behavior. Checked credit is limited to
[R-109](0090-flight.explainer.md#r-109), for the alternate publication-block profile, and B9, for the other finite profiles. The every-size extension remains open.

## Rulings

the surplus-read and late-pipe failures each remain one exact
counted FAIL. All-order coverage remains open with no qualified pass. No cutoff
and no proof reuse claim.

## Verification and completion

At bd1b10d8245d, `pnpm flight publication-source` checks the fixed B11 cases. Recording a grant at the third definition violates `FirstYield`. These are R-129 observations.

1. **Source explanation.** B2–B8 with the cited lines and LLPs 0126, 0137, 0141,
   0143, 0144, 0146, 0147, 0148 and 0149.
2. **Regressions.**

   Run the current `publication-block` check in [LLP 0146](0146-flight-publication-block.explainer.md#verification-and-completion).

   `pnpm check` runs the tree profile and the alternate profile with
   their mutants. For the historical publication regression at `9637fccc`,
   use the archive command in [LLP 0146](0146-flight-publication-block.explainer.md#verification-and-completion) with a new report directory.
   In that archive use `pnpm check:llp-refs` and
   `pnpm check:pairing`. The publication checks model the block shape.
   LLP 0151 B14 records the separate shared callback replay for the
   exact one-record word and two additional profiles.
3. **Gate grading.** Unchanged.

<!-- Ruling records -->

## Record yield callback measurements

This checked-bound ruling closes one shared **Attachments and callbacks**
cell in LLPs 0150–0151, only for the following exact programs. The
profile shapes are taken from the earlier finite evidence for
[LLP 0151](0151-flight-iterator-record-yields.explainer.md#finite-verification-bounded-evidence-for-record-yields).
The new observations are on **yields**, not the terminal cell.

| Profile | Authored yields before payload-free C | Calls | Observed ordinal | Selected model dispatch after root |
| --- | --- | ---: | ---: | ---: |
| One record | `{leaf: A}` | 4 | 1 | 2 |
| Adjacent records | `{x: A, y: B}`, `{leaf: D}` | 4 | 2 | 5 |
| Record and text | `{leaf: A}`, `"é"` | 4 | 1 | 2 |

Pinned production webpack Node captures check the authored word
against exact rows and replay bytewise through `createFromNodeStream`.
The five orders per profile are early attachment, pending attachment
after the selected record's last definition, attachment to a written
but unread recipe, split attachment with the native reaction before
the later direct registrations, and calls and attachment after EOF.
Each recorded callback checks the actual successful `{done: false,
value: record}` result, its argument count and receiver, and the same
retained result object by reference, including nested and native
delivery. The repeated function is not a unique registration ID.
J1 is located with a microtask fence and J2 is recorded in the actual
native reaction. These are sampled source schedules, not a source
run of every interleaving.

### Reproduce

```sh
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks -- --record-yields <new-model-report-dir>
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks-source --mode production -- --record-yields <pinned-.react-dir> <new-source-report-dir>
pnpm --config.verify-deps-before-run=false --offline check --only FlightRecordYieldCallbacks \
  --only FlightRecordYieldCallbacks.alt --only record-yield-callbacks-unserved-reaction
```

Everystate 0.4.7 exhausted both safety and liveness on each profile
with the same generated/distinct counts: 1649/686, 1668/689 and
2077/839, in table order. Four named exclusion controls per profile
witness the pending list, deferred recipe, post-EOF native reaction
and split program. Seven faults per profile detect dropping the
repeat, reversing wake order, delivering a wrong label, displacing
nested delivery, a premature native reaction, omitting native reaction
service, and waking at a definition rather than the model row. The
shared alternate mutant registration exercises the missing-reaction
fault on the adjacent profile. The source run accepts 15 traces and
rejects 12 altered traces, covering delivery at a definition, missing
repeat, displaced reentry and reaction inside the wake.

Other ordinals, other callback programs, blocked or failed recipes,
return-writer families, pressure and arbitrary byte partitions,
other builds, composition and decoded convergence are outside this evidence. The
completion check is for this callback program, not a new ruling on
the matrix's owed-completion cell.
