# Long text return of a Flight iterator beside resource hints

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

Extend [LLP 0145](0145-flight-iterator-scalar-return.explainer.md) at
React `f732f2ad70f3334c7631b4cf7da413b0471521ea` from a short scalar
return to a return that is a string of 1024 or more UTF-16 units. The
done reaction then queues three regular entries in one job: a **text
definition** pair at a new ID, the **writer row** at the outline ID
and the done row. This is the block of three that
[LLP 0146](0146-flight-publication-block.explainer.md) B7 named and
left open.

B1 gives the input premises. B2 corrects the ledger configuration of
LLPs 0142–0147 and checks the flag's added steps. B3–B7 give the
field `h` composition, publication block, pressure and client
arguments. B8–B11 address the admitted synchronous hint sites,
demand and service, and the limits of the model shapes.

B12–B13 record the checked finite profiles. The broader family
correspondence remains open under all-order coverage.

## Behaviour

### B1: Fix the family

Prose-only. Use the family of LLP 0145 B1, which includes the hint
site at field `h` of [LLP 0143](0143-flight-iterator-hints.explainer.md)
B1 and the generator calls before the first suspension of
[LLP 0144](0144-flight-generator-hints.explainer.md) B1, with one
change. The generator `g` returns a fixed value `r` with these
properties. Call this set **Rlong**.

1. **Representation.** `r` is a primitive string, not a `String`
   object. Its length `|r|` in UTF-16 units is 1024 or more.
2. **Unicode.** Every unit of `r` is part of a Unicode scalar value:
   `r` holds no lone surrogate. So the UTF-8 encoding of `r` is
   defined without replacement, and decoding it gives `r` again. Any
   first unit is allowed, `$` and U+FEFF included (B7).
3. **Length.** Let `L` be the UTF-8 byte count of `r`, the sum of the
   scalar widths of 1 to 4 bytes. Then `L ≥ |r| ≥ 1024`, and `L` is
   at most `2^31 - 1`. This is the length field bound of
   [LLP 0126](0126-flight-iterator-producer.explainer.md) B3. The
   client accumulates the hex field with 32-bit shifts
   (`Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`,
   line 6263).
4. **Fixed.** `r` is fixed before any schedule, and its value does
   not depend on flushes, delivery or demand (LLP 0126 B1). The body
   computes it with no `react-dom` call and no Flight API call, and the
   expression that gives `r` runs no user code.
5. **Allocation.** The host allocates `r`, the header string, the
   strings and views of the writes, the decoded string on the client
   and the objects of B2 item 2. This is the allocation premise of
   LLP 0126 B3. It is a premise, not a consequence.
6. **Host.** The transport of LLP 0143 B1: one healthy Node writable
   in byte mode. A string chunk that the server hands to it is
   encoded as UTF-8, as for a long text yield of LLP 0143 B1
   ([LLP 0137](0137-flight-sampled-capacity.explainer.md) B2 item 1).
   Node supports request storage, and `AsyncLocalStorage`,
   `Buffer.byteLength` and `TextEncoder` are the host versions.
7. **Realm.** The realm premise of LLP 0145 B1: `Object.prototype` has
   no property with the empty key. In addition `Date` has no own
   `Symbol.hasInstance`, and `Function.prototype[Symbol.hasInstance]`
   is the original. So `x instanceof Date` is the ordinary prototype
   chain test. The taint registry holds no entry: the program makes no
   taint call.

The base input is `R0 = {h: null, sequence: g0}` of LLP 0144 B1, now
with return `r`. `R1 = {sequence: g0}` is the LLP 0126 input. The
language premises are those of LLP 0145 B1, except the JSON
round-trip, which `r` does not need (B7).

### B2: The pinned Flight ledger flag

Prose-only. LLPs 0142–0147 describe their profile as production with
"Flight ledgers off". That is not the pinned build.
[`pnpm build flight`](../scripts/build.sh) builds with
`RELEASE_CHANNEL=experimental`, and `enableFlightLedgers` is
`__EXPERIMENTAL__`. So the flag is **on**, as
[LLP 0112](0112-flight-ordinary-end-to-end.explainer.md) B7 records.
The correct premise is **no authored ledger use**: the program makes no
ledger API call, no model holds ledger data or a ledger total, and no
code uses the unit cache hooks. With the flag on, the families of
LLPs 0142–0151 reach these flag steps, and no other:

1. **Request.** The constructor installs the unit cache hooks and an
   empty ledger queue
   (`Source packages/react-server/src/ReactFlightServer.js:834@f732f2ad70f3`,
   line 869).
2. **Units.** Each task gets a new unit object with its ID and a
   creator unit
   (`Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`,
   lines 3517–3524,
   `Source packages/react-server/src/ReactFlightServer.js:1261@f732f2ad70f3`).
   The first task is the root task, which the constructor creates
   (`Source packages/react-server/src/ReactFlightServer.js:951@f732f2ad70f3`).
   `request.rootUnit` is `null` then, so its unit becomes the **root
   unit**, with creator `null`. Each later task takes as creator the
   running unit if that unit belongs to this request, and otherwise the
   root unit
   (`Source packages/react-server/src/ReactFlightServer.js:1189@f732f2ad70f3`).
   The running unit is `currentUnit` if it is set, and otherwise the
   store of `unitStorage`
   (`Source packages/react-server/src/ReactFlightServer.js:1173@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1175@f732f2ad70f3`).
   This allocates. It reserves no ID and adds no pending unit. Only
   `emitUnitDeclaration` and `declareUnit` read the creator
   (`Source packages/react-server/src/ReactFlightServer.js:5954@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5976@f732f2ad70f3`),
   and only ledger work after the return of item 6 calls them. So the
   choice of creator, and the storage read that can decide it, change
   no ID, pending unit, queue or row.
3. **Start context.** The root unit exists when `startWork` runs. So
   `startWork` stores `captureUnitContext(rootUnit)` as the request
   context
   (`Source packages/react-server/src/ReactFlightServer.js:8276@f732f2ad70f3`,
   lines 8280–8284). `captureUnitContext` is the Node
   `captureRequestContext`, called with the root unit. It captures the
   caller's async context with the root unit, not the request, as the
   store of `requestStorage`
   (`Source packages/react-server/src/forks/ReactFlightServerConfig.dom-node.js:26@f732f2ad70f3`).
   The first pass runs in that context through `runInRequestContext`
   (`Source packages/react-server/src/ReactFlightServer.js:8311@f732f2ad70f3`).
   `performFirstPass` sets `currentUnit` to the root unit around
   `performWork` and restores the earlier value in a `finally` block
   (`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`,
   lines 8295–8303).
4. **Retry frame.** `retryTask` sets `currentUnit` to the task unit
   and runs `retryTaskImpl` synchronously inside `unitStorage.run`
   with that unit, then restores `currentUnit`
   (`Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
   `unitStorage` is the same storage object as `requestStorage`
   (`Source packages/react-server/src/ReactFlightServer.js:1168@f732f2ad70f3`).
   `retryTaskImpl` is the same in both settings
   (`Source packages/react-server/src/ReactFlightServer.js:7732@f732f2ad70f3`).
5. **Reused references.** A walk that reuses a dedupe entry calls
   `recordUnitReference`
   (`Source packages/react-server/src/ReactFlightServer.js:1275@f732f2ad70f3`).
   It can create the ledger state and mark the unit dirty. It reserves
   no ID and queues no row.
6. **Completion.** `completeWork` calls `completeLedgerWork`
   (`Source packages/react-server/src/ReactFlightServer.js:7941@f732f2ad70f3`).
   That returns before any push if the ledger state is `null` or holds
   no declarations
   (`Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`,
   lines 6102–6110). Only `ensureLedgerDeclared` and
   `declareLedgerTotal` create declarations
   (`Source packages/react-server/src/ReactFlightServer.js:5864@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5883@f732f2ad70f3`),
   and only the ledger data and total cases of the walk and the ledger
   APIs reach them
   (`Source packages/react-server/src/ReactFlightServer.js:4942@f732f2ad70f3`).
7. **Flush.** The ledger loop runs over an empty queue
   (`Source packages/react-server/src/ReactFlightServer.js:8078@f732f2ad70f3`).
   It writes nothing, samples nothing and does not return early.
8. **Request resolution.** `resolveRequest` returns `currentRequest`
   first
   (`Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`,
   line 1131). The admitted hint sites run inside `runWithRequest`
   (LLP 0144 B2), so they do not reach the flag branch and do not read
   async storage. The flag branch returns `store.request` when the
   store of `unitStorage` is set. Each unit of the family is made by
   `createUnit` with the request of its task (item 2), so a store that
   is the root unit or a task unit of this request gives this request.
   `currentUnit` does not take part: `resolveRequest` does not read
   it. With the flag on, Flight sets the store only to a unit (items 3
   and 4, and the unit cache hooks of item 1, which the family does not
   use) or to `undefined` around `onError`
   (`Source packages/react-server/src/ReactFlightServer.js:5390@f732f2ad70f3`,
   lines 5407 and 5421). It never sets the request itself. So the
   form of P-ALS in LLP 0144 B6 that names the request as the store
   cannot hold in the pinned build, and the matching form is that the
   store is a unit of this request. Which store a later Promise job
   sees, such as a `progress` reaction or a step of `g` after a
   suspension, depends on how the host carries the async context into
   it. The pinned source does not decide that. This LLP does not
   assume that the root unit, or any task unit, reaches those jobs.
   In the families of LLPs 0142–0151 such a job reads the store only
   for the creator of the outline task (item 2), which changes nothing
   that these LLPs derive. A hint call in such a job stays outside the
   family (LLP 0144 B6).
9. **Client.** The row tags `K`, `Y`, `Q`, `Z` and `F` and the model
   string case `$y` take ledger branches
   (`Source packages/react-client/src/ReactFlightClient.js:6088@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:3117@f732f2ad70f3`).
   The rows of the family have the tags `x`, `T`, `C` and `H` or are
   untagged, and each model string with a leading `$` is a by-value
   reference `$1`, `$2` or `$3` (B4). In LLPs 0142–0147 the server
   writes a model string with a leading `$` only as a reference that
   it builds or as the `$$` escape
   (`Source packages/react-server/src/ReactFlightServer.js:4576@f732f2ad70f3`),
   and their references are by-value or Promise references, so none
   is `$y`. In [LLP 0149](0149-flight-iterator-record-long-fields.explainer.md)
   the references are `$2` and `$` followed by the hex ID of a text
   definition, and `y` is no hex digit. In
   [LLP 0150](0150-flight-iterator-record-yield.explainer.md) and
   [LLP 0151](0151-flight-iterator-record-yields.explainer.md) each
   reference is `$` followed by the lowercase hex ID of a text
   definition, and LLP 0151 B2 checks that no case of the switch is a
   hex digit, `a` to `f` included. Hint rows read no chunk
   (LLP 0142 B4). The response ledger state stays `null`, so the close
   step returns at once
   (`Source packages/react-client/src/ReactFlightClient.js:4466@f732f2ad70f3`).

So the IDs, pending units, queues, rows and decoded values are those
that LLPs 0142–0147 derive. Their source steps hold in the pinned
build with this correction. LLP 0107 and LLP 0126 state a
ledgers-disabled profile. Their use in LLPs 0142–0151 relies on this
bridge, for these families only.

### B3: The base certificate and its composition with field h

Prose-only. **LLP 0126 certifies `R1`.** LLP 0126 B1 admits a
successful scalar return, and raw text must be Unicode scalar strings,
which B1 item 2 gives. LLP 0126 B2 gives the return block "the return
definitions, outline model and `C`": long text first emits a
definition and becomes a marker in the model. LLP 0126 B3 counts
`R = 1` and `D = 1`, the return string itself. So the maximum ID is
`1 + R + D = 3`, and the pending units are
`3 + n + J + R + 2D = 6 + 2n`, with `J = n` direct text yields. B4
re-derives these facts from the pinned source.

**Composition with field `h`.** Items 1–4 of LLP 0145 B2 hold with one
change. The outline now reads `nextChunkId` twice: for the writer ID
and for the text ID. Field `h` reserves no ID (LLP 0143 B2 item 1), so
the IDs are 2 and 3 in both runs. The row-size counter is saved and
restored, and a string walk makes no element or lazy visit. A string
model gets no dedupe entry and reads none. The taint test reads only
the registry (B1 item 7). So the three entries are the same in the
runs of `R0` and `R`. The base word `W0` of `R0` is the start row, the
root model row with the extra member `"h":null`, the `n` text pairs,
the text definition pair, the writer row and the done row: `n + 5`
regular entries. Its push order is fixed by the author.

### B4: The three entries, their IDs and the pending units

Prose-only. Let `s = 1` be the stream ID (LLP 0143 B2). The done
reaction sets the stream task to completed. The value is not
`undefined`, so it calls `outlineModel`
(`Source packages/react-server/src/ReactFlightServer.js:2041@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`).
The job runs these steps synchronously, in order:

1. **Outline task.** `outlineModel` creates a task with
   `nextChunkId++`, so `u = 2`, and adds one pending unit. `r` is not
   an object, so no dedupe entry is written. The flag adds a unit
   object (B2 item 2)
   (`Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`,
   lines 3505–3514). `retryTask` runs the retry inside the unit frame
   (B2 item 4) and `runWithRequest`
   (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
2. **Walk.** The retry walks `r` from the shared empty root
   (`Source packages/react-server/src/ReactFlightServer.js:7711@f732f2ad70f3`)
   and reaches the string branch
   (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`).
   The taint test finds no entry
   (`Source packages/react-server/src/ReactFlightServer.js:776@f732f2ad70f3`).
   The walk adds `|r|` to the row-size counter. If `r` ends with `Z`,
   it reads the empty key of the empty root, which gives `undefined`,
   and `undefined instanceof Date` is `false` (B1 item 7). `|r| ≥ 1024`,
   and the Node config defines `byteLengthOfChunk`
   (`Source packages/react-server/src/ReactServerStreamConfigNode.js:306@f732f2ad70f3`),
   so the walk calls `serializeLargeTextString`. The walk does not
   reach `escapeStringValue`.
3. **Text definition.** `serializeLargeTextString` adds one pending
   unit and reserves `t = nextChunkId++ = 3`
   (`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`).
   `emitTextChunk` adds one more pending unit for the header. The
   content chunk is `r` itself
   (`Source packages/react-server/src/ReactServerStreamConfigNode.js:226@f732f2ad70f3`),
   and its byte length is `Buffer.byteLength(r, 'utf8')`, which is
   `L` by B1 item 2. The header is `3:T` followed by `L` in lowercase
   hex and `,`. `queueAtomicPair` pushes the sentinel, the header and
   the content to the regular queue in one call. There is no tee
   (`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
   lines 6592–6598,
   `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`).
   The walk returns `"$3"`
   (`Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).
4. **Writer row.** The result is a string, so the retry calls
   `stringify` and emits the row `2:"$3"` and LF
   (`Source packages/react-server/src/ReactFlightServer.js:7813@f732f2ad70f3`,
   lines 7817–7818,
   `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`).
   The row adds no pending unit. The retry removes the outline task
   from the abortable set. `callOnAllReadyIfReady` does nothing,
   because the stream task is still in the set
   (`Source packages/react-server/src/ReactFlightServer.js:8348@f732f2ad70f3`).
5. **Done row.** The reaction builds `1:C"$2"` and LF, queues it, then
   removes the stream task from the abortable set, calls
   `completeWork` (B2 item 6), schedules a flush and calls
   `callOnAllReadyIfReady`
   (`Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`,
   lines 2061–2068).

The job adds three pending units: the outline unit, the definition
unit and the header unit. The lifetime count is `6 + 2n`, and the IDs
are `s = 1`, `u = 2` and `t = 3`, as in B3. No step calls user code.
The walk of a primitive string reads only the registry, the empty
root and the original `instanceof` test, and calls host functions of
B1 item 6.

### B5: The return block

Prose-only. The text definition pair, the writer row and the done row
are a publication block of LLP 0146 with `k = 3`. The premises of
LLP 0146 B1 hold:

1. **One job.** The done reaction pushes all three, in this order (B4).
2. **No flush.** Between the first and the last push the job runs only
   the rest of `serializeLargeTextString`, the return through
   `renderModelDestructive`,
   `stringify` on a string, `emitModelChunk`, the retry tail,
   `serializeByValueID`, `stringify` and `queueRegularRow`. None of
   them is a flush entry point of LLP 0146 B1. `completeWork` and
   `enqueueFlush` run after the last push.
3. **No user code.** B4 for the walk, and LLP 0146 B7 for the retry
   tail and `onAllReady`.
4. **Whole entries.** The pair is one atomic entry with two units. The
   writer row holds the outline unit and the done row the stop unit.
5. **Definitions and owner.** The pair is the only row at the fresh
   ID 3. No row before it refers to ID 3, and the writer row, a later
   entry of the block, refers to it. The writer row is the only row at
   the fresh ID 2. No row before it refers to ID 2, and the done row
   refers to it.

So LLP 0146 B2–B5 give: the whole block is queued before any flush
submits the pair, a cut after the pair or after the writer row is a
pressure cut, no close falls inside the block, and the client
completes the pair, then the writer row, then the done row, in every
byte partition.

### B6: Pressure at both interior boundaries

Prose-only. Apply [LLP 0137](0137-flight-sampled-capacity.explainer.md)
B3 to one flush that submits an entry of the block. Let `s` be the
staged count before the entry. It counts the hint rows and the earlier
regular entries that this flush has staged. The entry samples `false`
if and only if an in-loop write of this flush, up to and including the
entry, returned `false`. A regular entry that samples `false` stops the
loop. So a `false` sample on an entry of the block comes from one of
two **local causes**:

- **Own write.** The entry is write-bearing at `s`, and one of its own
  writes returns `false`. A Node writable can return `false` on any
  write (LLP 0137 B5).
- **Hint stop.** The entry is the first regular entry of a flush whose
  hint loop took a `false` sample (LLP 0143 B7). This needs at least
  one hint entry queued when that flush begins.

By LLP 0146 B3 a `false` sample after the pair or after the writer row
is a pressure cut: the rest of the block is queued, the destination is
cleared and the rest waits for `drain` (LLP 0135 B6).

**The pair and its components.** The loop writes the header with
`writeChunk` and the content with `writeChunkAndReturn`, and samples
once, after the content
(`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
So a write of either component, or an earlier write of the flush,
decides the sample after the pair. There is no sample between the
components. The header `3:T…,` is ASCII with `h` bytes, where `h` is 7
to 12 by B1 item 3, and is always staged. It makes one write exactly
when `s + h ≥ 4096`. The content is direct when `3 · |r| > 4096`, that
is `|r| ≥ 1366`. Then it writes the staged bytes first, if any, and
then `r` itself
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:62@f732f2ad70f3`,
line 67). For `1024 ≤ |r| ≤ 1365` the content is staged, with
`1024 ≤ L ≤ 4095`. It makes at most one write, because its rest fits
in a fresh view (LLP 0137 B3). So the pair is write-bearing at `s`
exactly when `|r| ≥ 1366` or `s + h + L ≥ 4096`.

**The writer row.** The row `2:"$3"` and LF has 7 bytes and is staged.
It is write-bearing at `s` exactly when `s ≥ 4089`. After a direct
content `s` is 0, so in the flush that submits a direct pair the
writer row is never write-bearing. A `false` sample on the writer row
without a write of its own needs the hint stop cause. An earlier
regular entry of the same flush with a `false` sample would have
stopped the loop before the writer row.

**What this does not claim.** These are conditions on one flush.
Whether a run of an admitted producer reaches a flush with a given `s`,
or with a hint entry still queued when an entry of the block heads the
regular queue, depends on the bytes of every earlier row and on the
host results. Whole-run correspondence remains open. The case `|r| ≥ 1366` explains how a flush submitting the pair would write `r` directly (Erasure, B8). If
the host returns `false` on that write, the cut after the pair occurs.
The witnesses of LLP 0146 show cuts at both boundaries in finite byte
profiles of the model, not in admitted runs. The boundary before the
pair is not inside the block: a flush can end there with an empty
queue before the done job runs. After the done row nothing follows in
the regular word (LLP 0146 B5).

### B7: Client framing, the text dependency and the done cell

Prose-only. **Pair.** The client reads the `T` header and then exactly
`L` bytes as the row, flushes the string decoder at the end of the row
and resets the row state (LLP 0143 B4, which admits text pairs of any
length). The row goes to `resolveText` for ID 3
(`Source packages/react-client/src/ReactFlightClient.js:6022@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`).
No earlier row and no earlier reference names ID 3, so there is no
chunk 3. `resolveText` creates chunk 3 initialized with the decoded
string
(`Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`).
By B1 item 2 and the decoder of LLP 0126 B3, which joins a scalar cut
between slices and keeps a leading U+FEFF, the decoded string is `r`.
The text is never parsed as JSON and never revived. So a leading `$`
needs no escape, and none is added.

**Writer row.** The first byte after `2:` is `"`, byte 34. It is no
length tag and no newline tag, so the row is untagged and resolved as
a model at its only LF
(`Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`,
lines 6241–6254). No earlier row reads ID 2, so chunk 2 is new and has
no listener. Nothing initializes it at its row.

**Done row.** As in LLP 0145 B4. Only ordinal `n + 1` refers to ID 2,
and a surplus call observes done with value `undefined`.

**Dependency.** The done cell reads chunk 2 only when it is initialized
(LLP 0145 B4). By B5 the pair completes before the writer row and the
writer row before the done row. So at that read chunk 2 is resolved or
initialized, and chunk 3 is initialized. A resolved chunk 2 initializes
synchronously
(`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
`JSON.parse` gives the string `"$3"`. `reviveModel` sees a leading `$`
and calls `parseModelString`
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`).
The second character `3` is no case, so the string is a reference
(`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`).
`getOutlinedModel` finds chunk 3 initialized, with an empty path. Its
value `r` is a string, not a lazy wrapper, and `createModel` returns it
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
line 2821,
`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
No dependency is pending, so no handler is created. Chunk 2 becomes
initialized with `r`, and the done cell with `{done: true, value: r}`.
The text dependency is never pending at any read: chunk 3 is created
initialized and is complete before the first reference to it. So
premise S3 of [LLP 0141](0141-flight-observation-service.explainer.md)
for the done cell is derived for Rlong, not assumed.

**EOF.** Chunk 3 is initialized and chunk 2 is resolved or initialized,
with no controller. So the EOF argument of LLP 0145 B4 holds: a done
cell first read after EOF still gives `r`.

**Observation.** The value is the string `r`. Strings compare by
value, so this is the observation of the base input.

### B8: Empty predecessor, erasure, delay and service

Prose-only. **Empty predecessor.** If the last yield is an empty text
row `E`, the next regular entry is the pair. Its first byte is the hex
digit `3`, and its header has at least seven bytes, so that byte is never
its last. The pair is a length row with a nonempty body, so it
completes at its last body byte in every split. The pair is the candidate successor of `E` for the transfer described in LLP 0143 B6 item 1 (LLP 0146 B5). The pair itself is never empty, because `L ≥ 1024`.

**Erasure.** LLP 0146 B6 applies with this block. The hint paths do not
read or write `nextChunkId` or `pendingChunks` (LLP 0143 B3,
LLP 0144 B4), so the IDs 2 and 3, the length `L` and the payloads are
those of the run of `R0`. The hints add at most one scheduled flush and
no task. Close is B5. The proposed erasure compares the accepted word with `W0` and uses
the pair as the successor in the LLP 0143 B6 re-split when the final
text row is empty.

**Delay.** After a hint stop a hint row can fall between two entries
of the block on the wire, and the done row can be submitted while a
hint row is still queued (LLP 0146 B5). This changes host write
results and the timing of hint dispatches, not the regular word.

**Service.** Under the healthy writable, configuration, no-throw and
service premises of LLP 0135, every flush with a nonempty queue
submits at least one entry, and a later `drain` resumes after each
pressure cut. The proposed service transfer from LLP 0145 B5 requires close and
receipt of the accepted bytes before EOF.

### B9: Fixed demand, service and the observation

Prose-only. The proposed transfer of LLP 0145 B7 takes `r` in Rlong. The return adds no
demand: the client reads chunks 2 and 3 only inside the initialization
of the done cell. With demand through ordinal `n + 1` and the service
premises of LLP 0126 B4 and LLP 0141 B11, the observed iterator gives
`t[1], …, t[n]` and then `{done: true, value: r}`, and the root record
has field `h` equal to `null`. Without demand of ordinal `n + 1`, `r`
is not observed. The client hint dispatches are `Hcert` of LLP 0144 B3,
once each and in order.

### B10: Model shapes and admitted producers

Prose-only. The model of LLP 0146 checks finite shapes. Only some of
them come from an admitted producer of this round:

| Shape | Admitted producer |
|-------|-------------------|
| `k = 1`, followed by later entries | a direct text yield (LLP 0143) |
| `k = 1`, last | an undefined return (LLP 0143) |
| `k = 2`, last | a scalar or record return (LLPs 0145 and 0147) |
| `k = 3`, pair first, last | a long text return (this LLP), or a record return with one long text field (LLP 0149) |
| `k = p + 2`, `p ≥ 2` pairs first, last | a record return with `p` long text fields (LLP 0149) |
| `k = p + 1`, `p ≥ 1` pairs and then one single row, followed by later entries | a record yield with `p` long text fields ([LLP 0150](0150-flight-iterator-record-yield.explainer.md)) |
| `k = 3`, three single rows | none |
| `k ≥ 2` with a single row before the owner, followed by later entries | none |

Every admitted return block of two or more entries is the last block
of the regular word. A block of `k ≥ 2` that later entries follow
comes from a model item yield with definitions, which LLP 0143 B1 does
not admit. LLP 0150 admits one such yield: its block is `p` pairs and
the yield row. The profiles `later` and `later-pair`, a pair and two
single rows that a later entry follows, have no admitted producer and
are regressions of the lemma only.

### B11: Gaps

Prose-only. Each of these is outside the family and stays open:

- strings with a lone surrogate, where the encoder replaces the unit
  and the observation changes;
- `L > 2^31 - 1`, and strings that the host cannot allocate;
- long strings as array entries or keys, and as record fields outside
  the family of [LLP 0149](0149-flight-iterator-record-long-fields.explainer.md);
- authored ledger use, taint entries, a configuration without
  `byteLengthOfChunk`, development, profiling, a debug destination and
  the tee;
- a modified `Date[Symbol.hasInstance]`,
  `Function.prototype[Symbol.hasInstance]` or `Object.prototype`;
- every open branch of LLP 0145 B8, LLP 0146 B9 and LLP 0147 B8 that
  B1 does not admit.

### B12: Check the bounded direct-text yield and return seam

TLA tree/l4/flight-wire/FlightTextYieldTextBound.tla#TextYieldReturnSeam
TLA tree/l4/flight-wire/FlightTextYieldTextBound.tla#BoundedCompletion
TLA tree/l4/flight-wire/FlightTextYieldTextBound.tla#BoundedOwnership
TLA tree/l4/flight-wire/FlightTextYieldTextBound.tla#ExcludeMixedRoute
TLA tree/l4/flight-wire/FlightTextYieldTextBound.tla#ExcludeReservedRoute

The profile has two direct-to-stream text yields, one nonempty and one
empty. The third call is terminal, and initialization of its cell reads
the return writer at ID 2, then its text definition at ID 3.
Neither item nor either surplus cell reads a return chunk.
The safety and fairness bounds are the same as in LLP 0145 B9, with
the additional return text pair at regular entry 5. LLP 0145 gives
the historical model and production commands.
`BoundedOwnership` checks the mapped controller laws.
`BoundedCompletion` checks joint transport and owed-site completion.
The two exclusion properties support the mixed and delayed-attachment
reachability controls. The
[bounded check and pinned replay](0145-flight-iterator-scalar-return.explainer.md#finite-verification-finite-ruling-for-llps-0145-0147-and-0148)
give the exact inputs, service premises and limits of this evidence.

### B13: Bounded byte slicing for this return profile

Use the shared word and byte landmark check of LLP 0145 B10. It checks
this exact return profile, including the empty direct-text row and its
successor. It extends no controller or composition claim. Prose-only.

<a id="b14"></a>
### B14: Distinguish a long scalar return from a JSON string

TLA tree/l4/flight-wire/TracePublicationSource.tla#TextWriter

Use [LLP 0146 B10](0146-flight-publication-block.explainer.md#b10).
Use 1,023 or 1,024 copies of s, 4,097 copies of x or 1,023 copies of s
followed by a lone high surrogate. Only the second and third cases
allocate a T row at 9. The last value uses inline JSON and preserves
the last code unit. Split before the last payload byte of each T row.
This is the current pin only. R-157 retains the separate release
behaviour.

## Boundary contract

**Producer.** LLP 0144 B1 for the hint sites and the yields, B1 here
for `r`, admission D for the joined program, and B2 for the pinned
flag.

**Transport.** As in LLP 0143 and LLP 0146, with the host premise of B1
item 6.

**Client.** As in LLP 0143. The consumer program is fixed and does not
depend on host hint effects.

**Not covered.** B11.

## Sources

- OBSERVED B14, `Source packages/react-server/src/ReactFlightServer.js:6617@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:834@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1261@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1168@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7732@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:1275@f732f2ad70f3`
  are the ledger flag steps of request, task and retry.
- `Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5864@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5883@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4942@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8078@f732f2ad70f3`
  complete and flush ledger work.
- `Source packages/react-client/src/ReactFlightClient.js:6088@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3117@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4466@f732f2ad70f3`
  are the client ledger branches.
- `Source packages/react-server/src/ReactFlightServer.js:776@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:226@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:306@f732f2ad70f3`
  outline a long string as a text definition.
- `Source packages/react-client/src/ReactFlightClient.js:6022@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`
  install the text chunk and parse the reference to it.
- The other cited lines are those of LLPs 0143, 0145 and 0146.

## Invariants

The done job pushes the text definition pair at ID 3, the writer row
`2:"$3"` and the done row `1:C"$2"`, in this order, in one job, with
three pending units. The IDs and the length field are the same in the
runs with and without hints. The three entries are a block of
LLP 0146. A cut after the pair or after the writer row is a pressure
cut. The client completes the pair before the writer row, and chunk 3
is initialized at every read. The done cell initializes to
`{done: true, value: r}`. The pinned ledger flag changes no ID, pending
unit, queue or row of the family.

## Model

B12 adds the bounded controller composition. The tree profile of `FlightPublicationBlock`
(LLP 0146) is this block: an empty text yield, then a text definition
pair, a writer row and the owner. Two profiles vary the content of the
pair: `long-wide`, where it overflows the staged view, and
`long-direct`, where it is a direct chunk. The witnesses of LLP 0146
show a pressure cut after the pair and after the writer row with the
rest of the block queued, in finite byte profiles of the model. They
do not show that an admitted run reaches either cut (B6).

The model omits row content, IDs, the text, the client cells and the
dispatcher. It does not model B2. B2–B9 explain the source behavior. Checked credit is limited to
B12 and B13, for the bounded controller and slicing checks. The every-size extension remains open.

## Rulings

the surplus-read and late-pipe failures each remain one exact
counted FAIL. All-order coverage remains open with no qualified pass. No cutoff
and no proof reuse claim.

## Verification and completion

At bd1b10d8245d, `pnpm flight publication-source` checks the fixed B14 cases. Inventing a definition for the lone-surrogate case violates `TextWriter`. These are R-129 observations.

1. **Source explanation.** B2–B9 with the cited lines and LLPs 0112, 0126, 0135,
   0137, 0141, 0143, 0144, 0145 and 0146.
2. **Regressions.**

   Run the current `publication-block` check in [LLP 0146](0146-flight-publication-block.explainer.md#verification-and-completion).

   LLP 0146 gives the archive invocation and the model and mutant
   scope. Run the LLP reference and pairing checks listed in LLP 0142.
   B12 adds the bounded production wire and controller replay.
3. **Gate grading.** Unchanged.

<!-- Ruling records -->

See [finite verification finite ruling for LLPs 0145, 0147 and 0148](0145-flight-iterator-scalar-return.explainer.md#finite-verification-finite-ruling-for-llps-0145-0147-and-0148) and [finite verification finite ruling for terminal callbacks after two direct text yields](0147-flight-iterator-record-return.explainer.md#finite-verification-finite-ruling-for-terminal-callbacks-after-two-direct-text-yields).
