# Scalar return of a Flight iterator beside resource hints

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

Extend [LLP 0143](0143-flight-iterator-hints.explainer.md) and
[LLP 0144](0144-flight-generator-hints.explainer.md) at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea` from a generator that
returns `undefined` to a generator that returns one admitted scalar
`r`. The done reaction then queues a **writer row** for `r` at a new
ID and a done row whose payload refers to that ID.

B2 uses [LLP 0126](0126-flight-iterator-producer.explainer.md) for
the hint-free base and extends LLP 0143 B2's field `h` composition
to a scalar return. B3–B7 give the writer, client observation,
pressure, hint erasure and demand arguments.

The result has the two parts of LLP 0143. The decoded observation,
the iterator and its return value included, is that of the base
input. The client hint dispatches are the certified list, once each,
in order. This LLP advances all-order coverage coverage for this family only. It does
not close all-order coverage, give a qualified pass or supply a cutoff.

## Behaviour

### B1: Fix the family

Prose-only. Use the family of LLP 0144 B1, which includes the hint
site at field `h` of LLP 0143 B1 and the generator calls before the
first suspension, with one change. The generator `g` returns a fixed
value `r` that is not `undefined`. Fix `r` before any schedule. Its
value does not depend on flushes, delivery or demand (LLP 0126 B1).
The body computes it with no `react-dom` call and no Flight API call,
and the expression that gives `r` runs no user code. `r` is one of:

- `null`, `true` or `false`;
- a finite number other than `-0`;
- a string of fewer than 1024 UTF-16 units, all Unicode scalar values,
  whose first unit is not `$`.

Call this set **Rscalar**. The base input is
`R0 = {h: null, sequence: g0}` of LLP 0144 B1, now with return `r`.
`R1 = {sequence: g0}` is the LLP 0126 input. The language premises are
those of LLP 0144 B1 and two more. `JSON.stringify` and `JSON.parse`
round-trip every value of Rscalar exactly. The realm has unmodified
intrinsics, and in particular `Object.prototype` has no property with
the empty key (B3).

### B2: The base certificate and its composition with field h

Prose-only. **LLP 0126 certifies `R1`.** LLP 0126 B1 admits a
successful return that is an ordinary scalar, and Rscalar is a subset
of that domain. LLP 0126 B2 gives the return block "the outline model
and `C`". LLP 0126 B3 counts `R = 1` for the return and `D = 0`: a
string of Rscalar is shorter than 1024 units, the yields are direct
text and the root has no leaf. So the maximum ID is `1 + R + D = 2`.
The pending units are `3 + n + J + R = 4 + 2n`, with `J = n` direct
text yields. LLP 0126 B4 says that `C` reads the return model and that
the outline precedes `C`. B3 and B4 below re-derive each of these
facts from the pinned source for Rscalar, because LLP 0126 states them
for the whole ordinary domain without the line-level path.

**Composition with field `h`.** LLP 0143 B2 compares the run of `R0`
with the run of `R1` only up to `s:C` with an empty payload. With
return `r` the done reaction also runs the outline of B3. That outline
reads only these values that the root walk could change:

1. `nextChunkId`, to reserve the writer ID. Field `h` reserves no ID
   (LLP 0143 B2 item 1), so the writer ID is 2 in both runs.
2. The row-size counter. The outline frame saves it and restores it
   (`Source packages/react-server/src/ReactFlightServer.js:7746@f732f2ad70f3`,
   line 7868). It is read only at element and lazy visits (LLP 0143
   B2 item 2), and a scalar walk makes neither.
3. The task context. The outline task has key path `null`, no implicit
   slot and the root format context
   (`Source packages/react-server/src/ReactFlightServer.js:4231@f732f2ad70f3`,
   lines 4231–4245). It does not copy the root task.
4. The dedupe map. A scalar model gets no dedupe entry at task
   creation, and the scalar branches of the walk read no entry
   (`Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`,
   lines 3505–3514).

So the writer row and the done row are the same in both runs. The base
word `W0` of `R0` is the start row, the root model row with the extra
member `"h":null`, the `n` text pairs, the writer row and the done row:
`n + 4` regular entries. Its push order is fixed by the author.

### B3: The writer row, its ID and the done payload

TLA tree/l4/flight-wire/FlightIteratorReturn.tla#WriterWithDone

The done reaction sets the stream task to completed
(`Source packages/react-server/src/ReactFlightServer.js:2041@f732f2ad70f3`).
The value is not `undefined`, so it calls `outlineModel` and builds
the done row `s:C` followed by the JSON string of `$<u>`
(`Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`,
lines 2050–2055,
`Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).

- **ID and counter.** `outlineModel` creates a task with
  `nextChunkId++` and adds one pending unit
  (`Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`,
  line 3504). By B2, `u = 2`, so the payload is `"$2"`. The task enters
  the abortable set, and its retry removes it again before the outline
  returns.
- **Walk.** The retry runs synchronously with the request set
  (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
  It walks `r` from the shared empty root
  (`Source packages/react-server/src/ReactFlightServer.js:7711@f732f2ad70f3`).
  `null` returns `null`
  (`Source packages/react-server/src/ReactFlightServer.js:4760@f732f2ad70f3`).
  A boolean returns itself, and a number goes to `serializeNumber`
  (`Source packages/react-server/src/ReactFlightServer.js:5274@f732f2ad70f3`,
  lines 5274–5280), which returns a finite number other than `-0`
  unchanged
  (`Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`).
  A string adds its length to the row-size counter. If it ends with
  `Z`, the walk reads the empty key of the empty root to test for a
  Date. Under the realm premise of B1 that read gives `undefined`. A
  string shorter than 1024 units is not outlined, and a string whose
  first unit is not `$` is returned unchanged
  (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
  lines 5254–5271,
  `Source packages/react-server/src/ReactFlightServer.js:4576@f732f2ad70f3`).
  No branch reserves an ID or calls user code.
- **Writer row.** The result is not an object, so the retry calls
  `stringify` and emits one model row
  (`Source packages/react-server/src/ReactFlightServer.js:7813@f732f2ad70f3`,
  lines 7817–7818). The row is `2:` followed by the JSON text and LF
  (`Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`).
  JSON text holds no literal LF. The row adds no pending unit. Its unit
  is the one that the outline task added.
- **Order.** The done reaction queues the done row after the outline
  returns, then removes the stream task from the abortable set and
  schedules a flush
  (`Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`,
  lines 2061–2068). It is one synchronous job, and JavaScript runs a
  job to completion. So no other job runs between the two pushes: no
  scheduled flush, no `pipe` or `drain` handler and no Promise
  reaction. The job itself calls no flush entry point between the
  pushes. It runs only the rest of the outline retry,
  `serializeByValueID`, `stringify` on a string and `queueRegularRow`.
  `enqueueFlush` runs after the second push and only schedules
  (LLP 0143 B3). No user code runs between the pushes either. The walk
  of `r` calls none (Walk above). The retry tail calls
  `callOnAllReadyIfReady`, which runs `onAllReady` only with an empty
  abortable set
  (`Source packages/react-server/src/ReactFlightServer.js:8348@f732f2ad70f3`),
  and the stream task leaves that set only after the done row is
  queued (line 2062).

So every flush that submits the writer row finds the done row queued.
[LLP 0146](0146-flight-publication-block.explainer.md) states this
argument as a lemma for a block of regular entries, and LLP 0146 B7
lists this block as one of its uses.
The writer row is always directly before the done row in the regular
queue. The lifetime pending count is `4 + 2n`, as in B2.

### B4: Client framing, dependency and observation

TLA tree/l4/flight-wire/FlightIteratorReturn.tla#WriterBeforeDone

**Framing.** The first byte after `2:` is the first JSON byte: `n`,
`t`, `f`, `"`, a digit or `-`. None of them is a length tag or a
newline tag
(`Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`,
lines 6241–6254). So the row is untagged, ends at its only LF and is
resolved as a model
(`Source packages/react-client/src/ReactFlightClient.js:6124@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
No earlier row reads ID 2, so the client creates a new chunk with the
JSON text and no listener. The done row has tag `C` and closes the
stream controller with the payload `"$2"`
(`Source packages/react-client/src/ReactFlightClient.js:6084@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`,
line 4255).

**Done versus surplus.** Close sets the closed latch and writes the
done cell at the write index, which is ordinal `n + 1`
(`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`).
The cell is the JSON text `{"done":true,"value":"$2"}`, as a new
recipe or as a fill of a reserved cell
(`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`).
Every reserved cell after it gets `"$undefined"`
(`Source packages/react-client/src/ReactFlightClient.js:4176@f732f2ad70f3`),
and a call at the closed boundary gets a fresh done chunk with value
`undefined`
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
So only ordinal `n + 1` refers to ID 2. A surplus call never observes
`r`. A surplus result and the done result differ only as
iterator-result wrappers. Those wrappers are not named allocations
(LLP 0126 B1), so their object shapes are not part of the
observation.

**Dependency.** The done cell reads ID 2 only when it is initialized
(`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`):
at the done row if a resolve list waits on it, or later on demand.
`parseModel` revives the object
(`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
The value `"$2"` has the second character `2`, which is no case of
`parseModelString`, so it is a reference
(`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`).
`getOutlinedModel` gets chunk 2
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
The writer row completes before the done row (B6). So chunk 2 is a
resolved model or already initialized, never pending, blocked or
errored. A resolved chunk 2 initializes: `JSON.parse` gives `r`, and
`reviveModel` returns a scalar or a string without a leading `$`
unchanged
(`Source packages/react-client/src/ReactFlightClient.js:6527@f732f2ad70f3`).
The path is empty, and `createModel` returns `r` for the key `value`
(`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
No dependency is pending, so no handler is created and the done cell
becomes initialized with `{done: true, value: r}`
(`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
The member `value` is kept, because `r` is not `undefined`.

So the premise S3 of LLP 0141 for the done cell, successful
initialization to an initialized state, is derived here for Rscalar.
It is not assumed.

**EOF.** The normal EOF sweep errors only pending chunks and open
stream controllers
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
Chunk 2 is resolved or initialized with no controller, and the stream
controller has its closed latch. So a done cell first read after EOF
still reads chunk 2 and gives `r`.

### B5: Pressure cuts and service

TLA tree/l4/flight-wire/FlightIteratorReturn.tla#WriterWithDone

The writer row and the done row are separate regular entries. The
regular loop samples after each entry (LLP 0135 B4). So a false sample
on the writer row stops the loop with the done row still queued. By
B3 that cut is a pressure cut: the queue is never empty there. The
destination is cleared, and the done row waits for `drain`. After hint
stops, hint rows can also fall between the two rows, and both rows can
be submitted while a hint row is still queued. The model reaches all
three states (Model).

The close test reads `pendingChunks`
(LLP 0143 B7). The writer unit and the stop unit are both owed until
their rows are submitted. So no flush closes between the two rows. The
close after a hint stop of LLP 0143 B7 holds without change: the entry
that the regular loop submits after a hint stop can be the writer row
or the done row, and close still needs the destination.

Under the healthy writable, configuration, no-throw and service
premises of LLP 0135, every flush with a nonempty queue submits at
least one entry and a later `drain` resumes. So the request closes and
the reader receives every accepted byte and then EOF.

### B6: Erasure and the empty text successor

Prose-only. LLP 0143 B6 applies with the base word `W0` of B2. Its
four premises hold:

1. **Counters.** The hint paths do not read or write `nextChunkId` or
   `pendingChunks` (LLP 0143 B3, LLP 0144 B4). So the writer ID is 2
   in the run of `R` and in the run of `R0`, and the done payload is
   the same `"$2"`.
2. **Scheduler.** The hints add at most one scheduled flush and no
   task. The done reaction does not depend on flushes.
3. **Close.** B5.
4. **Transport.** The writer row is a regular newline row. It is
   queued in the regular FIFO, so it reaches the reader in push order,
   once, before the done row.

So with the hint rows erased the accepted word is `W0`.

**Empty text successor.** In LLP 0143 B6 item 1 the successor of an
empty text row `E` was the next yield or the done row. Now the regular
row after the last yield is the writer row `2:…`. The proposed correspondence uses the B3 writer row queued after the yields as the candidate successor of the final `E`.
Its first byte `b` is the hex digit `2`, followed by `:`, so `b` is
never its last byte. The writer row is a newline row with a nonempty
body, so it completes at its LF in both splits. So items 1–4 of
LLP 0143 B6 hold with the writer row as the row after the last `E`.
The re-split is a partition of `W0`, and each slice completes the same
regular rows in the same order. In particular the writer row completes
before the done row in every split, which B4 uses.

**Not preserved.** As in LLP 0143 B6: parser state between slices,
byte slices, host write results and the timing of hint dispatches.

### B7: Fixed demand, service and the observation

Prose-only. **Demand.** The consumer program is fixed before any
schedule and does not depend on host hint effects (LLP 0143 B1 and
B9). The return adds no demand: the server makes no `next` call after
the done reaction, and the client reads chunk 2 only inside the
initialization of the done cell, not by a consumer call. So the demand
of the run of `R` is the demand of the run of `R0`, in the same
positions between slices (LLP 0143 B6).

**Service.** The service premises are those of LLP 0126 B4 and
LLP 0141 B11 for the yields and the done cell. The writer row adds no
premise: its chunk needs no listener, and S3 for the done cell is
derived in B4.

**Observation.** With demand through ordinal `n + 1` and those service
premises, the observed iterator gives `t[1], …, t[n]` and then
`{done: true, value: r}`, and the root record has field `h` equal to
`null`. Without demand of ordinal `n + 1`, `r` is not observed, and
complete receipt or EOF does not change that. Surplus demand observes
done with value `undefined` (B4). The client hint dispatches are
`Hcert` of LLP 0144 B3, once each and in order, and before the start
row under the accepting writable or the byte bound (LLP 0143 B5).

### B8: Open branches

Prose-only. Each of these is outside the family and stays open:

- Returns outside Rscalar: `-0`, `NaN`, the infinities, strings that
  begin with `$`, strings of 1024 units or more (they add a text
  definition and a second reference; [LLP 0148](0148-flight-iterator-long-text-return.explainer.md) derives this
  return), objects, arrays, binary leaves,
  Blob (LLP 0127), Date, symbols, bigints, elements and every other
  value whose walk can reserve an ID, suspend or run user code.
- A return expression or a body step after the first suspension that
  makes a hint call (LLP 0144 B6, P-ALS), and every other open branch
  of LLP 0143 B10 and LLP 0144 B7.
- Rejecting X, other rejections, abort, cancellation and stopped
  paths.
- Development, profiling, authored ledger use, a debug destination and
  the tee. The ledger flag itself is on in the pinned build, and
  LLP 0148 B2 checks the steps that it adds.
- Security, runtime, build, wire and boundary probes.

### B9: Check the bounded direct-text yield and return seam

TLA tree/l4/flight-wire/FlightTextYieldScalarBound.tla#TextYieldReturnSeam
TLA tree/l4/flight-wire/FlightTextYieldScalarBound.tla#BoundedCompletion
TLA tree/l4/flight-wire/FlightTextYieldScalarBound.tla#BoundedOwnership
TLA tree/l4/flight-wire/FlightTextYieldScalarBound.tla#ExcludeMixedRoute
TLA tree/l4/flight-wire/FlightTextYieldScalarBound.tla#ExcludeReservedRoute

The profile has two direct-to-stream text yields, one nonempty and one
empty. The third call is terminal, and initialization of its cell reads
the return writer at ID 2.
Neither item nor either surplus cell reads a return chunk.
The read-set guard applies once a cell initializes. The primary
profile explores up to five calls and state-changing resolve
attachments without fairness. The alternate owes all five calls
and attachments with transport and controller service.
`BoundedOwnership` checks the mapped controller laws.
`BoundedCompletion` checks joint transport and owed-site completion.
The two exclusion properties support the mixed and delayed-attachment
reachability controls. The
[bounded check and pinned replay](0145-flight-iterator-scalar-return.explainer.md#finite-verification-finite-ruling-for-llps-0145-0147-and-0148)
give the exact inputs, service premises and limits of this evidence.

### B10: Bound byte slicing for the shared direct-text yield words

Use only the exact profiles of LLPs 0145 B9, 0147 B9 and 0148 B12.
The normalized transport submits a text header and its content as one
entry. The pinned byte stream can cut inside that entry or receive
several entries in one slice. At the admitted byte landmarks, preserve
the dispatch prefix and the partial framing state. The empty direct
text row waits for a later byte even at its complete publication
boundary. On that byte it dispatches without consuming the successor's
first ID digit.

The [slicing evidence](0145-flight-iterator-scalar-return.explainer.md#text-yield-slices)
defines the landmarks and witnesses. The latter cover a partial
header, each nonempty text body role, a pending empty row and both
successor roles, coalesced dispatch and receipt of the full word.
The two empty-row offsets are 4193 (pending) and 4194 (dispatched),
with successor ID 2 for scalar and record, and ID 3 for long text.
`ExcludeSliceWitness` deliberately fails only in the corresponding
witness profiles; the default witness setting disables those guards.
The model exhausts paths over landmarks. The production replay
checks each landmark edge with a prefix and suffix and an all-cuts
path. This evidence covers framing and dispatch at the given byte
bound.

- TLA tree/l4/flight-wire/FlightTextYieldSlices.tla#SlicePrefix
- TLA tree/l4/flight-wire/FlightTextYieldSlices.tla#ExcludeSliceWitness

<a id="b11"></a>
### B11: Keep the scalar return distinct from its close

TLA tree/l4/flight-wire/TracePublicationSource.tla#ScalarOwner

Use [LLP 0146 B10](0146-flight-publication-block.explainer.md#b10).
For the scalar author the model at ID 8 is exactly the number 42. No
return definition intervenes. Require one terminal value at call three
and no value on either extra call.

## Boundary contract

**Producer.** LLP 0144 B1 for `E`, `S`, `d1..dk` and the yields, B1
here for `r`, admission D for the joined program, and the language
premises of B1.

**Transport.** As in LLP 0143. The B6 projection uses the counter,
scheduler, close and transport facts listed there.

**Client.** As in LLP 0143. The consumer program is fixed and does not
depend on host hint effects.

**Not covered.** B8.

## Sources

- OBSERVED B11, `Source packages/react-server/src/ReactFlightServer.js:6249@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:2041@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`
  build the done row and order it after the writer.
- `Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4231@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`
  create the outline task, its ID and its pending unit.
- `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7746@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7711@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7813@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`
  retry the outline and emit the writer row.
- `Source packages/react-server/src/ReactFlightServer.js:4760@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5274@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4576@f732f2ad70f3`
  walk a scalar.
- `Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6124@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6084@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`
  frame and dispatch the writer and done rows.
- `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4176@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  write the done cell and the surplus cells.
- `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6527@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  initialize the done cell from chunk 2.
- `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
  settles chunks at EOF.

## Invariants

The writer row has ID 2 in the runs with and without hints, and the
done payload is `"$2"`. No flush submits the writer row before the
done row is queued, so a cut between them is a pressure cut. The
client completes the writer row before the done row in every split.
Only the done cell refers to ID 2, and it initializes to
`{done: true, value: r}`. Surplus cells get done with `undefined`.
With the hint rows erased, the accepted word is the base word, and
the decoded observation is that of the base input.

## Model

`FlightIteratorReturn` extends `FlightIteratorHintsFlush`
(LLP 0143 B8). Its last two regular entries are the writer row and the
done row. `RetSpec` allows only a push or a client read while the done
job is between its two pushes, so the job is atomic. Every behaviour of
`RetSpec` is a behaviour of `Spec` of LLP 0143 with the same
constants. The model does not rely on that: the check script checks
every property of LLP 0143, `Completes` under `RetFairSpec` included,
at the return profiles. The tree configuration checks `WriterWithDone`
and `WriterBeforeDone`. The tree profile is the main profile of
LLP 0143 with a writer row before the done row.

The check script runs every property of LLP 0143 and the two return
properties on five profiles: tree, no yields, an accepting writable
with a direct hint row and a direct writer row, `Gap = 2` (LLP 0144)
and free hint sizes. Four witnesses show a regular stop on the writer
row with the done row queued, a hint row between the writer row and
the done row, hint rows between an empty text pair and the writer row,
and both rows submitted while a hint row is still queued. The control
`splitjob` shows that `WriterWithDone` fails under `FairSpec`, where a
flush can run between the two pushes. `FlightHintResplit` runs with
the writer row after two empty text rows, and after one empty text
row with three 1-byte hint rows. Two mutants break one property each.

The model omits the content of rows, the scalar, the JSON text, the
client cells and the dispatcher. B2–B7 explain the source behavior. Checked credit is limited to
[R-109](0090-flight.explainer.md#r-109), for the scalar writer and terminal pair. The every-size extension remains open.

## Rulings

the surplus-read and late-pipe failures each remain one exact
counted FAIL. All-order coverage remains open with no qualified pass. No cutoff
and no proof reuse claim. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) names the
next question.

## Verification and completion

At bd1b10d8245d, `pnpm flight publication-source` checks the fixed B11 cases. Replacing 42 by zero violates `ScalarOwner`. These are R-129 observations.

1. **Source explanation.** B2–B7 with the cited lines and LLPs 0126, 0135, 0141,
   0143 and 0144.
2. **Regressions.**

   ```sh
   pnpm flight iterator-return -- <new report dir>
   ```

   For the `9637fccc` archive, use
   `pnpm exec sh scripts/check-flight-iterator-return.sh <new report dir>`.
   The six-entry tree checks that the done row is queued before writer
   submission and decoded after its writer. The writer-cut witness
   submits the writer with the done row still queued. The split-job
   control submits the writer before the done push.
   `pnpm check` runs the tree profile with its two mutants. Run the LLP
   reference and pairing checks listed in LLP 0142. B9 adds the separate bounded production wire and
   controller replay.
3. **Pinned return evidence for LLPs 0145, 0147 and 0148.** In the
   `9637fccc` archive, with lock-matched dependencies and the instrumented
   production build whose source HEAD, `built.sha` and `flight.sha`
   all match that archive's `react.sha`, use the following entry points.
   Each model run takes a fresh report directory.

   ```sh
   pnpm exec node scripts/check-flight-owed-returns.mjs --text-yields "$s17_model_reports" "$s17_everystate"
   NODE_ENV=production pnpm exec node scripts/check-flight-owed-returns-source.mjs "$s17_artifacts" "$s17_replay_reports" "$s17_everystate" --text-yields
   pnpm check --only FlightTextYieldSlices
   pnpm exec node scripts/check-flight-owed-returns.mjs --text-yield-word "$s17_word_reports" "$s17_everystate"
   NODE_ENV=production pnpm exec node scripts/check-flight-record-yield-slices-source.mjs "$s17_artifacts" "$s17_everystate" --text-yields
   ```

   Here `s17_artifacts` is the stamped `.react` directory and
   `s17_everystate` is the native everystate 0.4.7 executable. The shared
   evidence links in B9 and B10 identify the inputs and expected verdicts.
   The native controller traces cover reservation, post-EOF calls and
   delayed attachment. The ownership invariant checks modeled read sets;
   the replay checks bytes, results and projected controller actions.
4. **Gate grading.** Unchanged.

<!-- Ruling records -->

In the following fixture strings, each `\u002f` denotes one slash.

## Finite verification finite ruling for LLPs 0145, 0147 and 0148

This ruling closes three bounded cells of the shared iterator-family row at the
exact profiles below. The cells are terminal calls, surplus calls and
completion. It does not close a producer row or the whole iterator
family. Word/blocks/slicing and composition/decoded convergence stay open. The
[separate callback ruling](0147-flight-iterator-record-return.explainer.md#finite-verification-finite-ruling-for-terminal-callbacks-after-two-direct-text-yields)
covers only terminal ordinal three.
There is no cutoff claim.

### Profiles and properties

Use React `f732f2ad70f3`, webpack Node production, one native async
generator and one reader of its single-shot iterator. The root component
issues `prefetchDNS('https:\u002f\u002fexample.test')`. The generator issues
`prefetchDNS('https:\u002f\u002fsecond.test')` before its first suspension, then
yields `'é'.repeat(2048)` (4096 bytes) and the empty string. There are no
record items. Both yields use the stream's text rows at ID 1.

| LLP | Authored return | Writer 2 | Terminal parse reads |
| --- | --- | --- | --- |
| 0145 | `42` | `2:42` | 2 |
| 0147 | fresh `{leaf: 42}` | `2:{"leaf":42}` | 2 |
| 0148 | `'é'.repeat(1366)` | `2:"$3"` after text pair 3 | 2, 3 |

All three profiles use `1:C"$2"`. The first two ordinals yield the
items, ordinal three initializes the terminal result, and ordinals four
and five are surplus. The safety checks enumerate all modeled orders
up to five `next()` calls and state-changing resolve attachments with
no fairness. `TextYieldReturnSeam` pins stream and writer IDs and
concrete read sets. `BoundedOwnership` also checks ordered outcomes,
writer-object ownership, distinct result objects and the controller
cursor, close and wake laws. A reserved surplus is filled by the close
loop and reads no chunk. It initializes either in the loop with an
attached resolve listener or at a later attachment. An unreserved
post-close surplus initializes on the fast path, also without a read.

In each alternate configuration, `BoundedCompletion` adds weak
fairness of the producer, flush, drain and read steps, the client
close loop and wake end, calls through ordinal five, and each owed
state-changing resolve attachment. It requires joint actual writable
close, dispatch of the two hints and the complete regular word,
finished client close loop, initialized writer and all five
initialized results. This is not a claim of application callback
delivery or progress without those premises.

### Model and source seam

The three `FlightTextYield*Bound` modules reuse the existing surplus
producer/transport/controller composition. The checked cfgs set
`NItems=2`, `Recs={}`, `NCalls=2`, `Gap=1`, `Repeats={}`,
`NRoot=2`, `Accepting=FALSE`, `View=8`, `HDirect={}`,
`RDirect={3}`, `Prefix=Want=0`, `Calls=NeedCalls=5` and
`NeedThens={1,2,3,4,5}`. Entry 3 has a direct content chunk and entry
4 has zero-length content. Only LLP 0148 has a return definition
pair. A write-bearing entry can sample either host return because
`Accepting=FALSE`. Byte sizes are normalized and the FIFO decoder consumes a text
pair in one Read. The model separates writable close from decoding
`C` and does not check byte partitioning or real Node pressure-cut
reachability. In particular, the empty entry in pinned React needs
lookahead into the next row before it dispatches.

LLP 0145 B3–B5, LLP 0147 B3–B5 and LLP 0148 B4–B7 describe the pinned
allocation, wire and terminal parse. LLP 0155 B2–B7 describes the
controller steps shared with the other return families. The production
runner checks exact captured bytes, then replays them to the pinned
client. It checks the literal dispatched rows, root acquisition, EOF,
distinct chunks and wrappers, payloads and whether each surplus wrapper
has its own `value` key. It checks that the empty row does not dispatch
at the end of its header, then feeds the first byte of the following row
and checks that only the empty row dispatches.

For each return, three projected traces conform to `FlightSurplusNext`.

- Reserve and attach through ordinal four before the yields, then call
  ordinal five after EOF.
- Make all calls after EOF.
- Reserve through ordinal four before the yields, but defer its
  attachment until after EOF. Then call ordinal five.

`EndWake` marks return from the synchronous listener in the projection.
These observations check the controller seam, not the internal read-set
instrumentation or a transport-step bisimulation.
The model admits program steps during a wake, but these pinned traces
have no reentry. Other authored values, per-byte delivery, other hint
programs, other reader counts, exceptions, and arbitrary callback code
are not covered by the bounded ruling.

### Reproduce

Use existing lock-matched artifacts and the stamped React production
build. The model runner uses native everystate 0.4.7, separate safety
and liveness runs, and `-coverage 1`. Safety uses `-workers auto`.
The verified native binary SHA-256 was
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.

```sh
pnpm --config.verify-deps-before-run=false --offline flight owed-returns -- --text-yields <new-report-dir> <native-everystate>
pnpm --config.verify-deps-before-run=false --offline flight owed-returns-source --mode production -- <pinned-.react-dir> \
  <new-report-dir> <native-everystate> --text-yields
```

All six positive queues exhausted.

| Profile | Safety and completion | Generated / distinct in each | Depth |
| --- | --- | ---: | ---: |
| Scalar | PASS | 343069 / 124196 | 56 |
| Inline record | PASS | 343069 / 124196 | 56 |
| Long text | PASS | 499893 / 163982 | 59 |

All nine pinned production traces conformed.

All 18 controls produced the expected named violation, six per profile.
The shared controls exclude a mixed complete program or the reserved
late-attachment route as negated reachability checks. Fault controls
remove the terminal's writer read, assign it to a surplus, remove Read
fairness or stop owing the terminal attachment. Safety and completion
are registered separately with the tree suite and the controls name the
configuration they mutate.

See [finite verification finite ruling for terminal callbacks after two direct text yields](0147-flight-iterator-record-return.explainer.md#finite-verification-finite-ruling-for-terminal-callbacks-after-two-direct-text-yields).

## Text yield slices

This checked-bound ruling closes one bounded word/blocks/slicing cell shared by
LLPs 0145, 0147 and 0148. Use only the three existing five-call profiles
of the [direct-text yield bound](0145-flight-iterator-scalar-return.explainer.md#finite-verification-finite-ruling-for-llps-0145-0147-and-0148), with
React `f732f2ad70f3`, webpack Node production and one reader. This check
does not extend terminal, surplus, callback, completion or decoded convergence claims.

The public `createFromNodeStream` replay checks decoded row bodies
in addition to IDs, tags and order, using the row probe in the pinned
production build. Each increasing pair of landmarks is replayed as
an edge with a contiguous prefix and suffix. A separate replay takes
every cut. In each replay the checks include the exact newly
dispatched rows after every slice, root acquisition and separate
EOF. No new iterator demand is issued. The model exhausts paths,
whereas native replay checks the exact bytes and dispatch on edges
and the all-cuts path, not every partition as a separate replay.

| Return | Bytes | Landmarks | Native edges | Normalized generated / distinct |
| --- | ---: | ---: | ---: | ---: |
| Scalar | 4206 | 48 | 1128 | 343069 / 124196 |
| Inline record | 4215 | 48 | 1128 | 343069 / 124196 |
| Long text | 6947 | 59 | 1711 | 499893 / 163982 |

This does not certify arbitrary byte endpoints, alternate words,
malformed input, other authors, renderers or Node pressure schedules.

### Reproduce

Use lock-matched dependencies, the pinned instrumented production build
and native everystate 0.4.7.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightTextYieldSlices
pnpm --config.verify-deps-before-run=false --offline flight owed-returns -- --text-yield-word <new-report-dir> <native-everystate>
pnpm --config.verify-deps-before-run=false --offline flight record-yield-slices-source --mode production -- <pinned-.react-dir> <native-everystate> --text-yields
```

All three normalized graphs exhausted. The slicing graph exhausted at
20,761 generated and 1,171 distinct states.

The three fault mutants forget a partial header, dispatch the empty row
on its comma, or swallow the successor ID byte. Each violates
`SlicePrefix`. The independent exclusion controls each violate
`ExcludeSliceWitness`. They witness a partial length header, interior
item and return payloads, the empty header without an available successor,
the first successor byte of each role, coalesced dispatch, and receipt of
the whole word.
