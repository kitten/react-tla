# Record return with long text fields of a Flight iterator beside resource hints

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

Join [LLP 0147](0147-flight-iterator-record-return.explainer.md) and
[LLP 0148](0148-flight-iterator-long-text-return.explainer.md) at
React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. The generator
returns a short fresh plain record, as in LLP 0147, and `p ≥ 1` of its
fields hold strings of Rlong, as in LLP 0148. The done reaction then
queues `p + 2` regular entries in one job: one text definition pair for
each long field, in field order, the writer row at ID 2 and the done
row. This is a block of
[LLP 0146](0146-flight-publication-block.explainer.md) with
`k = p + 2`.

B1–B4 give the family, field `h` composition, outline pass and
client observation. B5–B8 give the block, pressure, hint and
demand arguments. B9 separates checked profiles from producer
admission, and B10 lists the gaps.

This LLP advances all-order coverage coverage for this family only. It does not close
All-order coverage, give a qualified pass or supply a cutoff.

## Behaviour

### B1: Fix the family

Prose-only. Use the family of LLP 0147 B1, which includes the hint
site at field `h` and the generator calls before the first suspension
of [LLP 0144](0144-flight-generator-hints.explainer.md) B1, with one
change to the field values. The record `r` has `m` own fields, in
creation order `k1, …, km`. Each value `r[ki]` is in Rscalar of
[LLP 0145](0145-flight-iterator-scalar-return.explainer.md) B1 or in
Rlong of LLP 0148 B1. Let `f1 < … < fp` be the positions of the fields
whose value is in Rlong, with `p ≥ 1`. With `p = 0` this is LLP 0147.
Two fields can hold equal strings. They are two slots, and each one
counts. The keys satisfy LLP 0147 B1. The premises below are the
conditions of the family, not consequences.

1. **Realm.** The realm premises of LLP 0147 B1 and LLP 0148 B1
   item 7 hold together. `Object.prototype` has no enumerable property,
   no property with the empty key and no property named `$$typeof`,
   `then`, `toJSON`, `@@iterator`, `Symbol.iterator` or
   `Symbol.asyncIterator`. No built-in constructor that the walk or
   `emitChunk` tests with `instanceof` has an own `Symbol.hasInstance`,
   and `Function.prototype[Symbol.hasInstance]` is the original. The
   taint registry holds no entry.
2. **String framing.** Each long value `r[kfj]` satisfies items 1–3 of
   LLP 0148 B1: a primitive string of 1024 or more UTF-16 units, all
   Unicode scalar values, with UTF-8 length `Lj` at most `2^31 - 1`.
   Any first unit is allowed, `$` included. The IDs `3, …, p + 2` are
   at most `2^31 - 1`, which is the ID bound `1 + R + D` of
   [LLP 0126](0126-flight-iterator-producer.explainer.md) B3 with
   `R = 1` and `D = p`. The client reads row IDs and length fields as
   hex with 32-bit shifts
   (`Source packages/react-client/src/ReactFlightClient.js:6209@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`,
   line 6263).
3. **Allocation.** The host allocates each long value, each header,
   the copy that `resolveModel` makes, the JSON text of the writer row,
   the views of the writes, the decoded strings and the parsed object
   on the client, and the objects of LLP 0148 B2 item 2. This is the
   allocation premise of LLP 0126 B3.
4. **Host.** LLP 0148 B1 item 6: one healthy Node writable in byte
   mode, with request storage and the host `Buffer.byteLength` and
   `TextEncoder`.
5. **Fixed.** `r` and its values are fixed before any schedule, as in
   LLP 0147 B1. The expression that gives `r` runs no user code.

The hint sites are the admitted synchronous sites of LLP 0144 B1: the
call at field `h` and the calls before the first suspension. No hint
call is made after a yield, and no hint key starts with `$`. The
pinned ledger flag is on. LLP 0148 B2 gives the bridge, and the
program makes no ledger use.

`R0 = {h: null, sequence: g0}` and `R1 = {sequence: g0}` are as in
LLP 0147 B1, with return `r`.

### B2: The base certificate and its composition with field h

Prose-only. **LLP 0126 certifies `R1`.** `r` is a fresh record whose
leaves are scalars and strings, in the domain of LLP 0126 B1, and raw
text is Unicode scalar strings by B1 item 2. LLP 0126 B2 gives the
return block "the return definitions, outline model and `C`", with
the definitions in traversal order. LLP 0126 B3 counts `R = 1` and
`D = p`: each long value is one definition, and the keys are not
leaves. So the maximum ID is `1 + R + D = p + 2`, and the pending units
are `3 + n + J + R + 2D = 4 + 2n + 2p`, with `J = n`. B3 re-derives
these facts from the pinned source.

**Composition with field `h`.** The items of LLP 0147 B2 hold, with
one change. The outline now reads `nextChunkId` `p + 1` times: for the
writer ID and for each text ID. Field `h` reserves no ID (LLP 0143 B2
item 1), so the IDs are `2` and `3, …, p + 2` in both runs. The dedupe
entry of `r` is the same in both runs (LLP 0147 B2). A string gets no
dedupe entry and reads none, and the taint test reads only the
registry. So the `p + 2` entries of the done job are the same in the
runs of `R0` and `R`. The base word `W0` of `R0` is the start row, the
root model row with the extra member `"h":null`, the `n` text pairs,
the `p` text definition pairs, the writer row and the done row:
`n + p + 4` regular entries.

### B3: The outline pass in source order

Prose-only. Let `s = 1` be the stream ID. The done reaction calls
`outlineModel` as in LLP 0147 B3
(`Source packages/react-server/src/ReactFlightServer.js:2041@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`).
The job runs these steps synchronously, in this order:

1. **Outline task.** `outlineModel` creates a task with ID 2, adds one
   pending unit and writes the dedupe entry `r → "$2"`
   (`Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`,
   lines 3505–3514). `retryTask` runs the retry in the unit frame and
   in `runWithRequest` (LLP 0148 B2 item 4).
2. **First root visit.** The retry sets `modelRoot` to `r` and walks
   it from the shared empty root
   (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
   lines 7754 and 7763). As in LLP 0147 B3 step 1, the walk takes the
   object branch and the `modelRoot` case of the dedupe entry, and
   returns `r` itself
   (`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5167@f732f2ad70f3`,
   line 5247). This visit does not walk any field. It reserves no ID
   and pushes nothing.
3. **Emit.** The retry writes the dedupe entry again and calls
   `emitChunk`. `r` is not a string, a server reference or a binary
   value, and there is no tee, so `emitModelRowForWire` calls
   `resolveModel` on `r`
   (`Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`,
   line 7685).
4. **Second root visit.** `resolveModel` finds no `toJSON` on `r`, and
   `renderModel` walks `r` again. Step 2 repeats and returns `r`
   (`Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`).
5. **Field walk.** `resolveModel` visits the own keys of `r` in
   `for-in` order, which is creation order because no key is an array
   index
   (`Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`).
   Each value is a primitive, so it has no `toJSON` test. `renderModel`
   adds the key length to the row-size counter and walks the value.
   - A value in Rscalar takes the scalar branch of LLP 0145 B3 and
     LLP 0147 B3 step 4. It reserves no ID and pushes nothing.
   - The `j`-th long value takes the string branch
     (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`).
     The taint test finds no entry. If the value ends with `Z`, the
     Date test reads `r[kfj]`, an own data property that holds the
     same string, so the test is `false`. `|r[kfj]| ≥ 1024` and the
     Node config defines `byteLengthOfChunk`, so the walk calls
     `serializeLargeTextString`. That adds one pending unit and reserves
     `tj = nextChunkId++`. `emitTextChunk` adds one pending unit for
     the header and pushes the pair `tj:T<Lj in hex>,` and `r[kfj]`
     with `queueAtomicPair`, with no tee
     (`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
     lines 6592–6598,
     `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`).
     The walk returns `"$" + tj` in hex
     (`Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).

   No other step of the walk reads `nextChunkId`, so `tj = 2 + j`. The
   `j`-th pair is the `j`-th push of the job. The copy holds the
   reference string at key `kfj` and the scalar results at the other
   keys, in creation order.
6. **Writer row.** The retry stringifies the copy and pushes the row
   `2:{…}` and LF with `emitModelChunk`
   (`Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`).
   The member of field `kfj` is the key and the JSON string of
   `"$" + tj`. JSON text holds no literal LF. The row adds no pending
   unit. The retry removes the outline task from the abortable set,
   and `callOnAllReadyIfReady` does nothing, because the stream task
   is still in the set
   (`Source packages/react-server/src/ReactFlightServer.js:8348@f732f2ad70f3`).
7. **Done row.** The reaction builds `1:C"$2"` and LF, queues it, then
   removes the stream task, calls `completeWork`, schedules a flush and
   calls `callOnAllReadyIfReady`
   (`Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`,
   lines 2061–2068).

**IDs and debits.** The job reserves the IDs `2, 3, …, p + 2` and
adds `1 + 2p` pending units: the outline unit and two for each pair.
The lifetime count is `4 + 2n + 2p`, as in B2. The regular loop debits
two units for each pair and one for each newline row
(`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
So pair `j` carries the two units of `tj`, the writer row carries the
outline unit and the done row carries the stop unit. The two root
visits and the field walk read each field once. No step calls user
code: each property read on `r` is an own data property or reaches
`Object.prototype`, which has no such property (B1 item 1). The
ledger flag steps are those of LLP 0148 B2. The `modelRoot` case is not
a reuse, so the walk does not call `recordUnitReference`.

### B4: Client framing, initialization and the observation

Prose-only. **Pairs.** Each pair is a `T` row with a nonempty body.
The client reads the hex ID `tj`, the header and then exactly `Lj`
bytes, and calls `resolveText` for `tj` (LLP 0148 B7). No earlier row
and no earlier reference names `tj`, so there is no chunk `tj`.
`resolveText` creates it initialized with the decoded string, which
is `r[kfj]` by B1 item 2
(`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`).
The text is never parsed as JSON, so a leading `$` needs no escape.

**Writer row.** The first byte after `2:` is `{`. The row is untagged
and resolved as a model at its only LF
(`Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`,
lines 6241–6254). Chunk 2 is new and has no listener.

**Initialization.** The done cell reads chunk 2 only when it is
initialized (LLP 0145 B4). By B5 every pair completes before the
writer row, and the writer row before the done row. So at that read
chunk 2 is resolved or initialized, and each chunk `tj` is
initialized. A resolved chunk 2 initializes synchronously.
`JSON.parse` gives a new plain object `o` with the members in text
order. `reviveModel` visits its own keys
(`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
A scalar member is kept as in LLP 0147 B4. A member `"$" + tj` goes to
`parseModelString`
(`Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`).
Its second character is the first hex digit of `tj`, one of `1`–`9`
and `a`–`f`. No case of the switch is a hex digit, so the string is a
reference
(`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`).
`getOutlinedModel` reads `tj` as hex, finds chunk `tj` initialized,
with an empty path, and `createModel` returns its string
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
line 2821,
`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
The string is not `undefined`, so `reviveModel` keeps the member. No
dependency is pending, so no handler is created, and chunk 2 becomes
initialized with `o`. The done cell becomes initialized with
`{done: true, value: o}`. Premise S3 of
[LLP 0141](0141-flight-observation-service.explainer.md) for the done
cell is derived, not assumed. Each chunk `tj` is read once, by the
member of field `kfj`.

**Observation and equality.** `o` is not `r`, as in LLP 0147 B4. It
has the keys of `r` in creation order and the prototype
`Object.prototype`. Each scalar member has the value of LLP 0147 B4.
Each long member `o[kfj]` is a string equal to `r[kfj]`. Strings
compare by value, so `o[ki] === o[kl]` holds exactly when
`r[ki] === r[kl]`, also for two long fields with equal strings that
have two IDs. The done cell holds the same object `o` that chunk 2
holds. The observation of LLP 0107 is the ordinary data graph, not
object identity across the wire, so `o` is the observation of `r`.
The EOF argument of LLP 0145 B4 holds: each chunk `tj` is initialized
and chunk 2 is resolved or initialized, with no controller.

### B5: The return block

Prose-only. The `p` pairs, the writer row and the done row are a
publication block with `k = p + 2`. The premises of LLP 0146 B1 hold:

1. **One job.** The done reaction pushes all of them, in this order
   (B3).
2. **No flush.** Between the first and the last push the job runs only
   the rest of the field walk, the rest of `serializeLargeTextString`
   and `emitTextChunk`, `stringify`, `emitModelChunk`, the retry tail,
   `serializeByValueID`, `stringify` and `queueRegularRow`. None of
   them is a flush entry point of LLP 0146 B1. `completeWork` and
   `enqueueFlush` run after the last push.
3. **No user code.** B3 for the walk, and LLP 0146 B7 for the retry
   tail and `onAllReady`.
4. **Whole entries.** Each pair is one atomic entry with two units. The
   writer row holds the outline unit and the done row the stop unit.
5. **Definitions and owner.** Pair `j` is the only row at the fresh ID
   `tj`. No row before it refers to `tj`, and the writer row, a later
   definition of the block, refers to it. The writer row is the only
   row at the fresh ID 2. No row before it refers to ID 2, and the done
   row, the owner, refers to it.

The proposed LLP 0146 transfer requires whole-block publication,
pressure at interior cuts, no interior close and client completion
in pair, writer and done-row order. B11–B14 record the finite
one- and two-field checks separately.

### B6: Pressure at the interior boundaries

Prose-only. Apply the local causes of LLP 0148 B6 to each entry `e`
of the block except the owner, with `s` the staged count before `e` in
the flush that submits it. A `false` sample after `e` is a pressure
cut by B5. It comes from an own write of `e` or from a hint stop
before `e` in the same flush.

- **Pair `j`.** Its header `tj:T…,` is ASCII with `hj` bytes and is
  always staged. The pair is write-bearing at `s` exactly when
  `|r[kfj]| ≥ 1366` or `s + hj + Lj ≥ 4096` (LLP 0148 B6). A direct
  content leaves `s = 0` for the next entry.
- **Writer row.** It is one string chunk of `w` UTF-8 bytes and `u`
  UTF-16 units. It is direct when `3u > 4096`, and then it always
  writes. Otherwise it is staged and write-bearing at `s` exactly when
  `s + w ≥ 4096`
  (`Source packages/react-server/src/ReactServerStreamConfigNode.js:62@f732f2ad70f3`,
  LLP 0137 B3). It has at least 13 bytes: `2:{"k":"$3"}` and LF,
  with a one-unit key.

A `false` sample on an entry that is not write-bearing at its `s`
needs the hint stop cause: the entry is the first regular entry of a
flush that began with a hint entry queued. As in LLP 0148 B6, these
are conditions on one flush. This LLP does not claim that a run of an
admitted producer reaches a given `s`, or a given queue of hint
entries, at a given boundary. The proposed extension uses the LLP 0148 B6 direct-write case at `|r[kfj]| ≥ 1366`, where a `false` result gives the cut after pair `j`. The model witnesses (B9) show cuts after the first,
second and third entry of a block of four in finite byte profiles,
not in admitted runs.

### B7: Empty predecessor, erasure, delay and service

Prose-only. **Empty predecessor.** If the last yield is an empty text
row `E`, the next regular entry is pair 1. Its first byte is the hex
digit `3`, and its header has at least seven bytes, so that byte is
never its last. It is a length row with a nonempty body, so it
completes at its last body byte in every split. Pair 1 is the candidate successor of `E` for the LLP 0143 B6 item 1 transfer (LLP 0146 B5).

**Erasure.** LLP 0146 B6 applies with this block. The hint paths do
not read or write `nextChunkId` or `pendingChunks` (LLP 0143 B3,
LLP 0144 B4), so the IDs, the lengths `Lj` and the payloads are those
of the run of `R0`. The proposed erasure compares the accepted word with `W0` and uses
pair 1 as the successor of an empty text row for the LLP 0143 B6
re-split.

**Delay.** After a hint stop a hint row can fall between two entries
of the block on the wire, and the done row can be submitted while a
hint row is still queued (LLP 0146 B5). This changes host write
results and the timing of hint dispatches, not the regular word.

**Service.** As in LLP 0148 B8: every flush with a nonempty queue
submits at least one entry, and a later `drain` resumes after each
pressure cut. The proposed service transfer requires close and receipt of accepted
bytes before EOF.

### B8: Fixed demand and the observation

Prose-only. The proposed transfer of LLP 0147 B7 uses `o` of B4. The return adds no
demand: the client reads chunk 2 and each chunk `tj` only inside the
initialization of the done cell. With demand through ordinal `n + 1`
and the service premises of LLP 0126 B4 and LLP 0141 B11, the observed
iterator gives `t[1], …, t[n]` and then `{done: true, value: o}`, and
the root record has field `h` equal to `null`. Without demand of
ordinal `n + 1`, `o` is not observed. The client hint dispatches are
`Hcert` of LLP 0144 B3, once each and in order.

### B9: Model profiles and admitted producers

Prose-only. The model of LLP 0146 omits row content, IDs and the
client cells. A block of this family is a run of `p` pairs, then two
single rows. The check script runs `p = 2`, a block of four, in the
profiles `record-two`, `record-two-wide`, `record-two-direct` and
`record-two-mixed`, and one witness each for a cut after the first,
second and third entry. These have admitted producers: this family
with two long fields.

The same block of four with a later single row after it is the
script profile `nonterminal-model`. No admitted producer gives it
(LLP 0148 B10). It is a regression of the lemma only. The nonterminal
block that `FlightPublicationBlock.alt.cfg` now checks is the yield
block of [LLP 0150](0150-flight-iterator-record-yield.explainer.md),
which has an admitted producer.

### B10: Gaps

Prose-only. Each of these is outside the family and stays open:

- long strings as keys, array entries or values of nested records or
  arrays;
- a long value with a lone surrogate, `Lj > 2^31 - 1`, or `p` with
  `p + 2 > 2^31 - 1`, and any value that the host cannot allocate;
- a long value that is a `String` object, or a short value outside
  Rscalar;
- every open branch of LLP 0147 B8 and LLP 0148 B11 that B1 does not
  admit, including hint calls after a yield, hint keys that start
  with `$`, authored ledger use, taint entries, development,
  profiling, a debug destination and the tee;
- whole-run reachability of a given staged count or hint queue at an
  interior boundary (B6).

### B11: Bounded word, definition chain and field values

The transport reuses the record-return layout and certificate with no
record yields. The done job publishes all definitions, the writer and
the owner before any of them can submit. For the checked one-yield
words, the definition IDs are 3 (and 4 for two fields), with two units
each. The writer at ID 2 references those IDs. Only the stream's done
row references ID 2. The transport erases hints at an entry boundary
and checks the certificate steps, including the close debt.

- `TLA tree/l4/flight-wire/FlightLongFieldsTransport.tla#DefinitionChain`
- `TLA tree/l4/flight-wire/FlightLongFieldsTransport.tla#ReadyChain`

The row-boundary reader extends this layout with ordered writer slots
rather than treating the set of referenced IDs as a field mapping.
Completed definition rows store their individual payloads at their IDs.
The terminal demand reads the resolved writer and materializes its fields
from those definitions. Distinct source values retain their slot and
equal source values remain equal, without collapsing their IDs. The
check compares the completed ordered field/value sequence to the source
record. Payload labels stand for full decoded strings, not byte counts.
A receipt step accepts one whole row. No inference about byte slicing
or UTF-8 decoding is made from this check.

- `TLA tree/l4/flight-wire/FlightLongFieldsReturn.tla#FieldValues`

### B12: Bounded demand and service

The row-boundary consumer makes three zero-argument calls in order
after the root row, each with its reader. The ordinals are the text
item, the explicit done cell with the returned record, and one surplus
done with undefined. The last two are pending if issued before the done
row and readable if issued after it. EOF is not a prerequisite for
either. The writer is not initialized without terminal demand. B12 does not
model callback scheduling or attachment alone. B13 checks these separately.

Transport service owes producer, flush, drain and row read steps.
Row-boundary service owes delivery of every row, the hint and EOF.
Completion of this particular program also owes each of its three
calls. These are separate checks joined by the checked regular word and
the common row layout, not an integrated runtime composition.

- `TLA tree/l4/flight-wire/FlightLongFieldsReturn.tla#OrdinalResults`
- `TLA tree/l4/flight-wire/FlightLongFieldsReturn.tla#OwedProgram`
- `TLA tree/l4/flight-wire/FlightLongFieldsTransport.tla#TransportDone`

### B13: Attach and deliver on the bounded terminal result

For the B11–B12 one-field and distinct/equal two-field words, focus on
ordinal two of a retained single-shot reader with three zero-argument
calls. Text definitions are dispatched before the writer at ID 2.
Its ordered slots reference 3 and, for two fields, 4 even when the
strings are equal. The writer does not fill the selected cell.
The done row installs its return recipe. An attached list triggers
initialization and FIFO delivery in the same dispatch. Without a list,
initialization is deferred until a direct attachment or native
assimilation. EOF is separate from both paths.

Use the callback program of LLP 0126 B13–B15 on that cell only.
The first direct function registers on the cell again synchronously.
The nested callback runs before the first invocation returns. A
distinct marker separates the two registrations of the same function
when both are pending at dispatch. Native assimilation registers
separately from the native reaction. All observed callbacks agree on
the done result and the ordered field payloads. The pinned samples
also check result object identity across invocations. The model treats
synchronous initialization and wake as atomic, and abstracts the
payloads to ordered field labels.

- `TLA tree/l4/flight-wire/FlightLongFieldsCallbacks.tla#LongFieldsDelivery`
- `TLA tree/l4/flight-wire/FlightLongFieldsCallbacks.tla#LongFieldsOrder`
- `TLA tree/l4/flight-wire/FlightLongFieldsCallbacks.tla#LongFieldsBoundary`
- `TLA tree/l4/flight-wire/FlightLongFieldsCallbacks.tla#LongFieldsCompleted`
- `TLA tree/l4/flight-wire/FlightLongFieldsCallbacks.tla#LongFieldsWriterWitness`
- `TLA tree/l4/flight-wire/FlightLongFieldsCallbacks.tla#LongFieldsDeferredWitness`

### B14: Compose the exact three-call programs with the positional renderer

TLA tree/l4/flight-wire/FlightDemandRender.tla#LongFieldReadiness

Apply LLP 0254 B1–B3 to the three exact B11–B13 profiles at the
[complete-row boundary](0149-flight-iterator-record-long-fields.explainer.md#checked-bound-ruling-for-llp-0149).
Keep LLP 0162 B1–B8's default production root, job, write, read and
service premises. The host owes the three calls independently of
settlement and hint effects. It stores the actual chunks returned by
those calls in ordinal order and submits once with the complete stable
array. React uses those chunks directly.

1. **Dispatch.** B11 and the transport certificate give the same
   regular word with or without the inert hint. Each regular entry
   completes at its own row end, including the nonempty text item and
   definitions. At the complete-row boundary, deleting a hint changes
   neither the prefix at any call or registration nor any fill within
   a group. Keep the regular rows grouped as received. A hint-only
   callback projects to an unchanged prefix. A synchronous root grant
   inside a group can issue calls or submit at prefix two. The later
   rows in that group follow before any React job. As in LLP 0254 B1,
   a split at that prefix represents those synchronous operations.
   The model allows every advance to a greater regular prefix, with
   EOF separate after the last row. Transport service owes the hint on
   the hinted side and normal EOF on both sides.
2. **Readiness and demand.** At the item row ordinal one becomes
   readable. Before C, each completed text definition at ID 3 and
   optionally 4 supplies its exact string and writer 2 supplies the
   ordered recipe. Neither definition nor writer fills ordinal two.
   At C the terminal cell gets its recipe and any reserved surplus gets
   the empty done recipe. B4 describes that initializing the terminal
   recipe can resolve writer 2 and substitute all referenced text
   synchronously. This holds for distinct and equal strings because the
   ordered references remain separate even in the equal profile. A
   call after C takes the parked item or terminal site for its ordinal,
   or the undefined fast path for surplus. EOF preserves both
   initialized values and readable recipes. The model uses readiness
   tokens for recipes that may still await their first read, so the
   atomic readers of B12 supply the ordinal values without imposing
   their initialization times on React.
3. **Actual registrations.** For each actual registration, follow its
   captured site and its resolve-list entry as in LLP 0254 B2 and
   LLP 0162 B3. Pending entries are delivered with that site's result
   during its item or C dispatch. Initialization for a waiting list
   and the synchronous wake are one step. A later `then` can parse a
   readable recipe and grant inside that call. For a fulfilled chunk
   `use` can read the value without registering. LLP 0160 B2–B4 gives
   one delivery of the stable result to each `noop`, `onResolution`
   or `settle` entry. The callbacks return normally and have no
   Flight effect, so erasing the other entries preserves the selected
   grant even with repeated attempts. A `settle` grant precedes the
   native reaction. Submitting from the root grant or a later host
   continuation only enqueues React work. This gives LLP 0162 B9
   L1–L3 at every admitted submission point, including after EOF.
4. **Reads and commit.** Use one Suspense boundary per ordinal and the
   LLP 0162 B5–B7 reads of `done`, the item string, and literal keys
   `first`, `middle` and, in the two-field programs, `last` on the
   returned record. The surplus uses literal text. The declared reads
   determine each primary's text from the ordinal result. Earlier
   fulfilled reads stay stable, so final reads and the all-primary
   commit can be collected as in LLP 0254 B3. Flight service owes
   dispatch, EOF and each request. Host service owes submission,
   native reactions and React render and commit service. Under those
   premises the checked system eventually commits the primary tree.
   Actual fallback history and registration multiplicity may vary.

<a id="b15"></a>
### B15: Require separate definitions for the long return fields

TLA tree/l4/flight-wire/TracePublicationSource.tla#LongRecord

Use [LLP 0146 B10](0146-flight-publication-block.explainer.md#b10).
The third record uses ordinal 3. Check the ordered references to 9, a
and b and compare each payload to its own expected field. Equal left
and right strings still have separate IDs. The record itself has the
earlier ID 8.

## Boundary contract

**Producer.** LLP 0144 B1 for the hint sites and the yields, B1 here
for `r`, and LLP 0148 B2 for the pinned flag.

**Transport.** As in LLP 0146 and LLP 0148, with the host premise of
B1 item 4.

**Client.** As in LLP 0147. The consumer program is fixed and does not
depend on host hint effects.

**Not covered.** B10.

## Sources

- OBSERVED B15, `Source packages/react-server/src/ReactFlightServer.js:6617@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5167@f732f2ad70f3`
  create the outline task and visit the record root.
- `Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`
  resolve the fields in order.
- `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`
  outline each long field as a text definition.
- `Source packages/react-client/src/ReactFlightClient.js:6209@f732f2ad70f3`
  reads a hex row ID.
- The other cited lines are those of LLPs 0145, 0147 and 0148.

## Invariants

- INV-LONGRENDERREADY TLA tree/l4/flight-wire/FlightDemandRender.tla#LongFieldReadiness

- INV-LONGDEFINITIONCHAIN — TLA tree/l4/flight-wire/FlightLongFieldsTransport.tla#DefinitionChain
- INV-LONGREADYCHAIN — TLA tree/l4/flight-wire/FlightLongFieldsTransport.tla#ReadyChain

The done job pushes the pairs at IDs `3, …, p + 2` in field order, the
writer row `2:{…}` with the member `"$" + tj` at field `kfj`, and the
done row `1:C"$2"`, in this order, in one job, with `1 + 2p` pending
units. The IDs and lengths are the same in the runs with and without
hints. The entries are a block of LLP 0146. A cut after any entry but
the owner is a pressure cut. The client completes every pair before
the writer row, and each chunk `tj` is initialized at its read. The
done cell initializes to `{done: true, value: o}`, and `o` is the
observation of `r`.

## Model

The original profiles of B9 are in
[`scripts/flight/iterators/publication-block.sh`](../scripts/flight/iterators/publication-block.sh). The model omits row content, IDs, the text, the client cells
and the dispatcher. B2–B8 explain the source behavior. Those source arguments leave the every-size extension open.
B11–B12 add the finite transport and row-boundary checks described in
the [finite verification runbook](0149-flight-iterator-record-long-fields.explainer.md#checked-bound-ruling-for-llp-0149).
The ordinary transport and row-boundary configs both select one long
field. Their alternate configs add service at the same bound. The
standalone runner covers the two-field cases. In the transport model
`Want = 0` disables consumption. The row-boundary model instead owes
three calls under `Fair` and observes payload labels.
B13 has separate [callback evidence](0149-flight-iterator-record-long-fields.explainer.md#finite-verification-finite-ruling-for-callbacks-on-the-llp-0149-long-field-return).
The ordinary and alternate callback configs select the distinct
two-field profile at ordinal two. The standalone runner checks all
three profiles and activates the writer-pending and deferred-recipe
exclusions to witness their named states.

## Rulings

The bounded **Composition and decoded convergence** cell for the three exact
complete-row LLP 0149 programs is satisfied by B14 for the positional
renderer and its declared container observation. The direct transfer
uses the existing read and service premises. Optional decoded convergence lifts
remain frozen.

the surplus-read and late-pipe failures each remain one exact
counted FAIL. All-order coverage remains open with no qualified pass. No cutoff
and no proof reuse claim.

## Verification and completion

At bd1b10d8245d, `pnpm flight publication-source` checks the fixed B15 cases. Reversing the return references violates `LongRecord`. These are R-129 observations.

1. **Source explanation.** B2–B8 with the cited lines and LLPs 0126, 0137, 0141,
   0143, 0144, 0145, 0146, 0147 and 0148.
2. **Regressions.**

   Run the current `publication-block` check in [LLP 0146](0146-flight-publication-block.explainer.md#verification-and-completion).

   `pnpm check` runs the configured profiles with their mutants.
   Use `pnpm check llp-refs` and `pnpm check pairing` in the current
   tree. At `9637fccc`, use the archive command in [LLP 0146](0146-flight-publication-block.explainer.md#verification-and-completion)
   with a new report directory, plus `pnpm check:llp-refs` and `pnpm check:pairing`.
   For the additional B13 model and pinned source runs see the callback
   evidence.
3. **B14 composition.** Use the [model and pinned replay commands](0254-flight-demand-render.explainer.md#long-field-return-composition).
   The ordinary render config selects `hint`. The `--long-fields`
   runner activates `LongFieldReadiness` on all three row layouts,
   and swapped definitions fail it on the distinct word.
   For the recorded React pin, use archive `9637fccc` as in LLP 0254.
   That archive exposes the direct model and source launchers
   `scripts/check-flight-long-fields-return.mjs`,
   `scripts/check-flight-long-fields-return-source.mjs`,
   `scripts/check-flight-iterator-callbacks.mjs` and
   `scripts/check-flight-iterator-callbacks-source.mjs`.
   Invoke the callback launchers with `--long-fields` before the
   positional arguments. The row source launcher also takes the native
   checker path after the report directory. Use `NODE_ENV=production`
   for the source launches.
4. **Gate grading.** Unchanged.

<!-- Ruling records -->

## Finite verification finite ruling for callbacks on the LLP 0149 long-field return

This ruling closes **attachments and callbacks** only at ordinal two of the
[three exact LLP 0149 words](0149-flight-iterator-record-long-fields.explainer.md#checked-bound-ruling-for-llp-0149).
Keep the pinned webpack Node production build, single-shot reader,
one nonempty text yield, two repeated DNS calls producing one hint
row, and three zero-argument calls. Only the terminal cell receives
listeners. This evidence adds no result to the other finite verification cells,
composition or decoded convergence.

[LLP 0149 B13](0149-flight-iterator-record-long-fields.explainer.md#b13-attach-and-deliver-on-the-bounded-terminal-result)
reuses the audited callback machine. The receipt prefix advances
through the item, text definitions, writer and done row. The writer
recipe uses ordered keys `first`, `middle` and optionally `last`,
with references to IDs 3 and 4 and inline null. Both text definitions
remain present in the equal word. The model compares each callback's
materialized ordered slots with an independent expected sequence.
The C row, not the writer, supplies the selected result recipe.

Direct registration is distinct from issuing the call. A pending
registration appends to the list. Dispatch or attachment can initialize
the recipe and synchronously deliver, with nested registration and
delivery inside the first callback. Native subscription, assimilation
and reaction are distinct steps. Synchronous work within one invocation
or wake is atomic in the model. Safety does not assume fairness.
Service adds weak fairness for the modeled external actions and
native jobs. Completion requires EOF, all three calls and all the
selected callbacks, not settlement or delivery at the other two cells.

### Verification of callbacks

```sh
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks -- --long-fields <new-model-report-dir>
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks-source --mode production -- --long-fields \
  <pinned-instrumented-.react-dir> <new-source-report-dir>
```

Everystate 0.4.7 with four workers, action coverage and no symmetry.

| Record | Generated / distinct per safety or service run | Depth |
| --- | ---: | ---: |
| One field | 752 / 349 | 16 |
| Two distinct fields | 850 / 387 | 17 |
| Two equal fields | 850 / 387 | 17 |

All six queues exhausted. Each word detects dropped repeat, reversed
wake, wrong argument, deferred reentry, premature native reaction,
missing reaction fairness and delivery on the writer. The distinct
word also rejects swapped writer references. Exclusion checks witness
the pending list at the writer and the deferred recipe after C before
EOF for each word. The shared checker registers the distinct word
and all ten controls, including the alternate service config.

The pinned server capture checks the exact bytes, including the single
hint row, definition headers, payloads, writer JSON and final done
reference. The bytewise replay verifies actual dispatch and EOF and
uses public `next()`, direct `then` and native Promise reactions.
The five schedules per word cover early attachment, attachment at the
writer with surplus demand after EOF, deferred attachment after C,
direct registrations split around a native reaction, and late demand
and attachment after EOF. Each invocation receives exactly one
argument with undefined receiver, the same iterator result object
with an own `value`, a plain value record with the expected key order,
and the actual full strings. The projection uses those observed field
values. A microtask fence distinguishes assimilation from reaction.
All 15 traces conform. The 15 negative traces alter nested order,
repeat delivery, writer-time delivery, native reaction placement or
one field payload, once per word.

These samples do not exhaust byte partitions or Node schedules.
There is no additional claim about producer or transport progress,
backpressure, other hint programs or return shapes, other ordinals,
cross-cell or cross-reader reentry, exceptions, rejection, development,
or a cutoff.

## Checked-bound ruling for LLP 0149

At the profiles below, support **word, blocks and slicing at the explicit
whole-row boundary**, **calls through the terminal ordinal**, **one surplus
call**, and **completion of the fixed three-call program**. The slicing
part of the first cell does not extend to arbitrary byte partitions.
The [separate callback ruling](0149-flight-iterator-record-long-fields.explainer.md#finite-verification-finite-ruling-for-callbacks-on-the-llp-0149-long-field-return)
covers terminal ordinal two only. [LLP 0149 B14](0149-flight-iterator-record-long-fields.explainer.md#b14-compose-the-exact-three-call-programs-with-the-positional-renderer) closes **Composition and decoded convergence** for the three exact complete-row programs and their positional renderer.
No cutoff, full LLP 0149 coverage or producer row closure follows.

### Exact profile and seam

Use LLP 0149 B1's pinned experimental webpack Node production family with
one successful single-shot handle, root field `h` returning null and one
nonempty text yield `"item"`. The fixed return is a fresh plain record in
creation order `first`, `middle` (null), and optionally `last`. Take
the first string as a leading dollar followed by 1365 ASCII `a` units.
If present, the last string is either the same string or 1366 copies of
`é`. All are Unicode scalar strings and take the direct content path.
The model's two distinct text labels stand for these strings, and the
equal profile uses the same label in both slots. There is no claim about
testing UTF-8 byte lengths, arbitrary fields or cross-wire object identity.

Two admitted short hint calls use the same key and produce one actual hint
row. For one field both calls run at the root hint component. For two
fields the second call also repeats the first and runs in the generator before
its first suspension. Use the host, allocation, flag, inert hint
effects and service premises of LLP 0149. Use an ordinary non-reentering
consumer with no dependency on the hint. Demand is exactly three
zero-argument `next()` calls with readers, in order after acquiring the
root. Calls can straddle any completed row or EOF. The reader is part
of a demand step, not a separate `then` or application callback event.

The exact transport constants are in the runner. Common values are
`View=8`, `Accepting=FALSE`, `Prefix=0`, `Want=0`, `NItems=1`,
`Recs={}`, `RetText=FALSE`, `NCalls=2`, `Repeats={2}`, `NRoot=2`,
`HBytes={102,202}`, `HDirect={}`. Both profiles use the stream start,
root, text item, one or two text definitions, writer and done in that
order. The yield pair and the definition pairs are atomic. With one
field, the block is entries 4–6 and `Gap=0`. With two, it is entries
4–7 and `Gap=1`. The model uses normalized lengths, not actual encoded
lengths or the real 4096-byte view. Its direct definition entries can
take either host result. Extra modeled writes from a normalized
view fill do not establish concrete reachability of a pressure cut.

`FlightLongFieldsTransport` reuses `FlightRecordReturnDemand` and
`FlightRecordReturnCertificate`, checking ID and unit conservation,
definition order, publication, writer/owner references, flush and row
FIFO, erasure and close. `Want=0` disables this transport model's
demand, which is checked independently at the row boundary. Both parts
use `FlightSurplusEntryRows` with no record yields, one text item, the
same writer at ID 2 and the same return definitions. At the interface
one `Receive` is a complete nonempty regular row. The replay admits a
hint before, between or after the regular rows as an observer stutter,
even at placements not exercised by the transport. It preserves real
regular row order without claiming one model step per host callback
or any re-splitting of partial rows. The nonempty item excludes the
special empty-header lookahead.

### Source correspondence

- LLP 0149 B3 identifies the writer allocation, field-ordered text
  allocation and final owner. In the exact profiles the row at ID 2
  carries the ordered keys with references `"$3"` and, if present,
  `"$4"`, with null inline. The final row is `1:C"$2"\n`. A second
  equal string still allocates its own ID and consumes both pair units.
  The checked certificate tracks the reference *set* and the replay
  separately tracks the ordered recipe. It verifies substitution of
  strings at the right keys, not the JSON emitter.
- LLP 0149 B4 supplies the receipt interpretation. A completed text
  definition initializes its chunk without JSON interpretation and
  the writer row resolves a recipe. Only terminal demand initializes
  that writer for the observed return. Re-reading completion does not
  substitute the terminal object into the surplus ordinal.
- LLP 0149 B8 and LLP 0155 describe the controller path. Before close,
  demand may reserve a slot. The item resolves its slot and the close
  row supplies the terminal recipe and undefined to already reserved
  surplus slots. A surplus call made after close uses the undefined
  fast path. At this interface these outcomes coincide for an atomic
  demand with a reader and no reentry. Transport completion checks
  accepted rows, close and hint dispatch tokens, not host effects.
  Replay EOF must follow the full word and may precede any demand.

### Run and interpret

Use the checkout's installed native everystate 0.4.7. An existing local
native binary can be passed as the second argument. No installation,
network or build is required for the model checks.

```sh
pnpm --offline --config.verify-deps-before-run=false flight long-fields-return -- <new-report-dir> [native-everystate]
pnpm --offline --config.verify-deps-before-run=false check llp-refs
pnpm --offline --config.verify-deps-before-run=false check pairing
```

The checker SHA-256 for the verified run was
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.
Safety runs have no fairness. Transport liveness adds the existing
weak service fairness and checks all dispatch and close at
`TransportDone`. Replay liveness adds weak fairness of `Receive`,
`Hint`, `EOF` and `Request`, and checks all three observations and EOF
at `OwedProgram`.

| Profile | Safety and liveness | Generated / distinct | Depth |
| --- | --- | ---: | ---: |
| One-field transport | PASS | 590 / 315 | 32 |
| Two-field transport | PASS | 827 / 430 | 35 |
| One-field replay | PASS | 96 / 48 | 12 |
| Two-field replay, distinct | PASS | 114 / 56 | 13 |
| Two-field replay, equal | PASS | 114 / 56 | 13 |

All positive queues exhausted. All 13 lifted transport actions have
nonzero distinct coverage in both profiles. Replay distinct/generated
coverage for `Receive`, `Hint`, `Request`, `EOF` is 6/36, 7/22,
30/33, 4/4 with one field, and 7/44, 8/26, 36/39, 4/4 with two fields
in either equality profile. The controls reject swapped writer slots
at `FieldValues`, replaying the return on surplus at `OrdinalResults`
and removing owed request fairness at `OwedProgram`. No pressure-cut
check or reachability witness is part of this batch.

### Pinned source replay

With an existing stamped pinned `pnpm flight build` artifact, run:

```sh
pnpm --offline --config.verify-deps-before-run=false flight long-fields-return-source --mode production -- <local-.react-dir> \
  <new-report-dir> <native-everystate>
```

Nine native `everystate conform` traces passed. For each of the three
records, capture the exact production server bytes with the repeated
`prefetchDNS` call and check the literal word, including the single
hint row, both field ID and UTF-8 length where applicable, the ordered
writer JSON and the done reference. Replay that word to the production
client in complete rows. Check actual row dispatch and close probes,
root value and all three observed results. Conform the projections with
all demand early, mixed (terminal requested between the first definition
and the writer, surplus after done), and all demand after EOF.

These traces compare actual payloads before abstracting them to their
labels. They corroborate the row-boundary safety seam, not arbitrary
partitions, backpressure reachability, liveness or callback equivalence.
