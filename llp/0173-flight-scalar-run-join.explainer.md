# Flight scalar caller, schedule and decoder steps join along one run

**Type:** Explainer
**Status:** Draft
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

LLPs [0169](0169-flight-scalar-caller-composition.explainer.md),
[0171](0171-flight-scalar-schedule-refinement.explainer.md) and
[0172](0172-flight-scalar-decode-composition.explainer.md) each check
one step kind from the states of a universe. Their boundary contracts
leave the join along one run open. This LLP builds that join at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea` for two fixed profiles.
Both have:

- a plain root object with one scalar field and one Promise field
  (`NF = 1`, `NP = 1`);
- a Promise that is fulfilled early, or that has no status and resolves
  before or after the walk (LLP 0171 B1);
- production, no abort, no tee, no debug channel.

In profile **F**, exactly one of the two slots holds a registry symbol,
and the other holds an inline scalar (text or null). In profile **G**,
both slots hold registry symbols, with equal or distinct keys. One
model checks both profiles. A second model checks profile **H** (B9):
a root object with two registry symbol fields and no Promise
(`NF = 2`, `NP = 0`), with equal or distinct keys.

The join runs the live module texts through `INSTANCE`: the LLP 0171
schedule actions, the LLP 0169 caller statements with the
[LLP 0168](0168-flight-symbol-reserve-refinement.explainer.md) branch,
and the LLP 0172 client statements with the
[LLP 0170](0170-flight-reference-release-lemma.explainer.md) wake. It
adds only a transport, a demand and the commit points of the steps.

Keep these results apart:

- **Checked run refinement in F and G (B4–B6).** Every run of the join maps
  to a run of the [LLP 0165](0165-flight-scalar-data-independence.explainer.md)
  response and to a run of the LLP 0171 schedule. Every run state meets
  the premises of the step checks. A completed run decodes each slot to
  its authored value, and under service and demand every run completes.
- **Stated contracts (B2–B3).** The transport and the demand are
  explicit premises. Only the row text agreement is checked.
- **Observation in F (B7).** No reference waits for a symbol row. The
  LLP 0170 wake is not reached in F.
- **Checked wake in the overapproximate G model (B8).** The witness
  uses two regular writes after import backpressure. Pinned Node
  permits only one, so the trace and its wake mutants do not show a
  source-reached wake.
- **Checked source-legal wake in H (B9).** The flush writes follow the
  Node capacity latch. The first regular row, the root row, reads the
  import that backpressure skipped. The root blocks with the consumer's
  listener, and the drain flush releases it. `WaitCovered`, `WakeExact`
  and run refinement hold on every run of H.

F, G and H are fixed profiles. G and H are not steps toward a Q60
bound: this LLP gives no Q60 bound for the number of fields, Promises
or symbols. It
does not close a coverage unit, a producer row, an iterator cell or
Q62. Status is Draft.

## Behaviour

### B1: The joined run

Prose-only. One join state holds the LLP 0169 caller fields, the LLP
0171 schedule fields that the caller does not hold, the LLP 0172 client
fields, the wire and two demand flags. The actions are:

| Action | Text | Source |
| --- | --- | --- |
| `Sched` | the LLP 0171 actions that move no row content: `RunFirst`, `RunWorkMic`, `RunWorkMac`, `RunOpen`, `RunRes`, `Resolve`, `Pipe`, `Drain`, `RetryRoot`, `EndRetry`, `ImpDone`, `RegDone`, `FlushEnd` | LLP 0171 B1 |
| `BeginWalk`, `CallerStep`, `EndWalk` | one root key, in place of LLP 0171 `WalkField` and `WalkEnd`: the LLP 0169 statements from `R3668`, then the schedule effects of the key | LLP 0169 B1, LLP 0171 B1 |
| `BeginSettle`, `CallerStep`, `EndSettle` | one Promise retry, in place of LLP 0171 `RetryPromise`: the LLP 0169 statements from `T7733` | LLP 0169 B1 |
| `FlushImp`, `FlushReg` | one write of the head row of a queue, with its backpressure result | `:8050-8060`, `:8148-8186` |
| `BeginRow`, `ClientStep`, `EndClient` | the client takes the head row of the wire and runs the LLP 0172 statements from `E3745` | LLP 0172 B1 |
| `BeginRead`, `ClientStep`, `EndClient` | a consumer read, then the LLP 0172 statements from `T325` | LLP 0172 B1 |

The LLP 0171 counters, queues, cursor and task states are not separate
fields. The join reads them from the caller fields: the queue lengths,
the row owners, `nextChunkId`, `pendingChunks`, the cursor, the written
symbols and the Promise task state.

The initial state is the request after its constructor. This is the end
state of the LLP 0169 `create` step, which LLP 0169 B3 checks. The join
starts the schedule with the LLP 0171 `Start` text.

Three ghost fields record the run for B8 and change no other field:
`skip`, the producer IDs that an import write with backpressure left in
the import queue of the current flush; `early`, the skipped IDs that a
regular row of the same flush reads by `'$' + hex`; and `seen`, the
text of each regular row that the client has taken, by chunk ID.

### B2: Transport contract

TLA tree/l4/flight-wire/FlightScalarRunJoin.tla#WireAgrees

The wire is one FIFO sequence of whole rows. A flush write appends the
row to the wire. The client takes the head of the wire. These premises
are not checked:

- **T1. Order and integrity.** The bytes that `writeChunkAndReturn`
  writes for one request reach the client reader in write order, with
  no loss, duplicate or insertion. A write that reports backpressure has
  still written its row
  (`Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
- **T2. Framing.** The client reader splits the bytes into the same
  whole rows, and each row reaches `processFullStringRow` once. This is
  LLP 0172 W0.
- **T3. Row text.** The text of a written row is the JSON of the LLP
  0169 caller row: the root keys in slot order, `'$' + hex`,
  `'$@' + hex`, a string, `null`, and `'$S' + key` for a symbol row
  (LLP 0168 B1, LLP 0169 B1, C1 and C4). This is a hand reading of the
  producer text.
- **J2. Chunk IDs.** LLP 0172 fixes the Promise at ID 1 and symbols at
  IDs 2 and 3. When the scalar field holds the symbol, the producer
  gives the symbol ID 1 and the Promise ID 2. The join gives the client
  the IDs after the transposition of the Promise ID with 1. The client
  steps copy IDs and test them only for equality, so a run with the
  producer IDs is the renamed run. This is the hand renaming of LLP
  0172 B4 item 1. It is not checked.
- **J5. One response.** No tee, hint row, debug row, error row or
  ledger row is written (LLP 0169 C5, LLP 0172 P8).

The join checks one transport condition: when the client takes a row,
the text that the LLP 0172 module parses (its `EncRow` of the LLP 0165
row) is the T3 text that the producer wrote, after J2.

### B3: Demand contract and commit points

Prose-only. **J3. Demand.** The consumer calls `then` on the root
(`Source packages/react-client/src/ReactFlightClient.js:546@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`)
at any time, and on the Promise field once it holds the root value.
Each read happens at most once. A second read is a no-op for the
projection: after a first read, a chunk is pending or blocked with its
function listener, or it is initialized, and the row is parsed when it
arrives. So it never waits as an unparsed row, and `T370` sets a flag
that is already set. This is a hand reading of the LLP 0172 text. The
function listeners only schedule work (LLP 0172 P7).

**J4. Commit points.** A caller step takes effect when it returns, and
a client step takes effect when it returns. While a step runs, the
mappings read its start state. A producer step runs only when no caller
step is open: JavaScript runs a job to completion (LLP 0169 C3, LLP
0171 B11). This is a premise. The client and the producer share only
the wire, so the join lets each client statement run between any two
producer statements. A flush cannot run during a caller step, so a row
never enters the wire in the middle of a caller step.

**Service.** Each producer action, each client action and each read is
weakly fair. This covers the LLP 0171 B10 service premise (resolve,
pipe and drain).

### B4: The run refines the response and the schedule

TLA tree/l4/flight-wire/FlightScalarRunJoin.tla#JoinRefines
TLA tree/l4/flight-wire/FlightScalarRunJoin.tla#SchedRefines

`AbsJ` maps a join state to one LLP 0165 state:

- `cur`, `walked`, `next`, `wr`, `pid` and `settled` are the LLP 0169
  mapping `AbsC` of the committed caller fields.
- `impQ` and `regQ` are the rows on the wire, then the rows that the
  producer has queued. A row that a client step has taken and not
  returned is still undelivered. The IDs are renamed back by J2.
- `imps`, `dec` and `waits` are the LLP 0172 mappings of the committed
  client fields.

The initial state maps to `Init0`. Each step of the join is a stutter
or one LLP 0165 `Next` step with the input of the run. The same run,
read through the committed caller fields, is a behaviour of the LLP
0171 `Next`. In particular each caller step, at its return, is the
LLP 0171 `WalkField`, `WalkEnd` or `RetryPromise` step with its guard,
and each flush write is `FlushImp` or `FlushReg`.

### B5: The run meets the step premises

TLA tree/l4/flight-wire/FlightScalarRunJoin.tla#StepPremises

At every state of every run:

- `CallerRefines` of LLP 0169 holds, from the start state of the
  current caller step. So the LLP 0169 C3 queue and phase conditions
  are met along the run, not fixed by a universe.
- Between client steps, `ClientWF` of LLP 0172 holds. This checks the
  LLP 0172 B4 induction for producer steps in F.
- `WakeAdmitted` of LLP 0172 holds at the start of each wake and
  `RefReleaseLemma` of LLP 0170 at each wake step. In F no wake is
  reached, so this conjunct is vacuous there. In G it is reached (B8).
- The LLP 0171 inductive invariant `Inv` holds on the projection.
- `WellFormedSt` of LLP 0165 holds on `AbsJ`.

### B6: Completed runs agree, and every run completes

TLA tree/l4/flight-wire/FlightScalarRunJoin.tla#RunAgrees
TLA tree/l4/flight-wire/FlightScalarRunJoin.tla#EventuallyServed

When `AbsJ` is `Done`, each decoded slot is its authored value. When
the request is closed, the wire is empty and both reads are done, the
abstract state is `Done` and the consumer holds both values: the root
chunk is initialized with the field value, and the Promise chunk is
initialized with the Promise value. Under the B3 service, every run
reaches that state.

### B7: No reference waits in F

TLA tree/l4/flight-wire/FlightScalarRunJoin.tla#NoPlaceholder

In F, no reference waits for a symbol row, and no symbol chunk has a
wait list. The check confirms this. A hand reading of why: the one
symbol is reserved in the same job as the row that reads it, by the
root walk or by the Promise retry. The flush of that job writes the
import queue before the regular queue. A write that reports
backpressure has still written its row. So the symbol row is on the
wire before its reader. Thus the LLP 0172 `WakeStep` and `WakeRet` and
the LLP 0170 wake are not reached in F.

A probe confirms that the observation depends on this order. When
`FlushReg` may also run in the import phase, `NoPlaceholder` fails (the
mutant `join-flush-regular-first`). With the same change,
`JoinRefines`, `StepPremises`, `WireAgrees`, `RunAgrees`, `WaitCovered`
and `WakeExact` still pass.
`SchedRefines` is left out, because the LLP 0171 text forbids that
order. Only the mutant is in the gate. The probe was run by hand. B8
reaches the wake without this order.

### B8: Two imports in one flush in G

TLA tree/l4/flight-wire/FlightScalarRunJoin.tla#WaitCovered
TLA tree/l4/flight-wire/FlightScalarRunJoin.tla#WakeExact
TLA tree/l4/flight-wire/FlightScalarRunJoin.tla#WakeWitness

A late pipe can accumulate two imports in G. The root job queues
symbol ID 1 and the root row, which references ID 1 and Promise ID 2.
The later retry queues symbol ID 3 and the Promise row that reads it.
Neither flush writes without a destination.

At pipe, if the write of import 1 reports backpressure, import 3 stays
queued. The pinned Node capacity latch remains false for the flush.
The regular loop writes the root row and stops. On drain, import 3
precedes the Promise row. Thus the G shape does not exercise a pending
symbol reference in pinned Node.

The LLP 0171 schedule overapproximates this case. Its regular loop can
write both the root and Promise rows before import 3. In that model
trace the consumer subscribes after getting the root, the Promise
blocks on ID 3, and a drain delivers the symbol and wakes the Promise.
The source-faithful probe forced the regular write to stop after the
first row whenever import backpressure had already set the destination
to null. It passed the existing checks plus no-wait and no-wake
invariants. This is a finite probe, not a checked source refinement.

The join checks three properties on every run of F and G:

- **`WaitCovered`.** Every wait in `AbsJ` is for a producer ID whose
  import row is in `AbsJ.impQ`: queued at the producer, on the wire, or
  taken by a client step that has not returned. This is the run
  invariant that the earlier draft named for `NF = 2`, checked here at
  `NF = 1` and in B9 at `NF = 2`.
- **`WakeExact`.** At the start of each wake, the list holds each owner
  once. Its owners are exactly the blocked chunks whose delivered row
  text reads the symbol by `'$' + hex`. The slots that wait for the
  symbol in `AbsJ` are exactly the slots of these owners and of the
  chunks whose row is stored unparsed and reads the symbol. An unparsed
  row has no listener; its parse later finds the symbol installed. This
  is the precise list admission. The
  LLP 0170 `Admitted` condition is checked in `StepPremises` (B5).
- **`WakeWitness`.** A positive reachability control. `WakeSeen` is a
  wake start in G where an import write with backpressure skipped this
  import, a regular row of the same flush read it, and an owner in the
  list is blocked, has a dependency and holds the consumer's function
  listener. `WakeWitness` is `WakeProbe => ~WakeSeen` with `WakeProbe`
  false, so the gate check is vacuous. The mutant
  `join-wake-witness-probe` sets `WakeProbe` to true and is caught, so
  `WakeSeen` is reachable only in the overapproximate model.

A run with one import in a flush cannot give the order. A pipe before
the first job flushes import 1 in that job. If that write reports
backpressure, the Promise job has no destination, and the drain
flushes import 3 before the Promise row. In G with equal keys, the
Promise retry reuses ID 1 and queues no import.

The transport premises of B2 and the limitation on witness
reachability stay explicit.
J2 renames the Promise ID 2 to client ID 1, so the client sees the
symbols at IDs 2 and 3, as LLP 0172 D1 assumes.

### B9: A source-legal wake in H

TLA tree/l4/flight-wire/FlightScalarRunWake.tla#JoinRefines
TLA tree/l4/flight-wire/FlightScalarRunWake.tla#SchedRefines
TLA tree/l4/flight-wire/FlightScalarRunWake.tla#StepPremises
TLA tree/l4/flight-wire/FlightScalarRunWake.tla#WireAgrees
TLA tree/l4/flight-wire/FlightScalarRunWake.tla#RunAgrees
TLA tree/l4/flight-wire/FlightScalarRunWake.tla#EventuallyServed
TLA tree/l4/flight-wire/FlightScalarRunWake.tla#NodeCapacity
TLA tree/l4/flight-wire/FlightScalarRunWake.tla#WaitCovered
TLA tree/l4/flight-wire/FlightScalarRunWake.tla#WakeExact
TLA tree/l4/flight-wire/FlightScalarRunWake.tla#WakeWitness

A source-legal wake needs a first regular row that reads a skipped
import. Profile H gives one: the root walk queues symbol ID 1 for the
first field and symbol ID 2 for the second field, then the root row
`{"a":"$1","b":"$2"}` at ID 0. With distinct keys, the flush holds two
imports and one regular row.

**The join.** `FlightScalarRunWake` has the B1 shape with no Promise
and no demand on a Promise. It uses these live texts through
`INSTANCE`:

- the LLP 0165 response with `NF = 2`, `NP = 0`, for `AbsJ` and
  `JoinRefines`;
- the LLP 0169 root walk with the LLP 0168 branch. The LLP 0169 module
  now takes the shape as constants `NF` and `NP`; its configuration
  keeps `NF = 1`, `NP = 1`;
- the LLP 0171 schedule with `NF = 2`, `NP = 0`. Its `ASSUME` now
  admits `NP = 0`; its configurations are unchanged;
- the LLP 0172 client statements that do not read the root shape, and
  the LLP 0170 wake.

Four LLP 0172 statements read the root shape. The join states them
again for two fields, each with one change: the row entry `E3745`
parses the two-field row text; `P2357` also records the key of the
reference (`:2372`), which is the slot of the field; `P1237` builds the
root object from both parsed fields; and `WakeRet` fills the field of
each reference key (`:2221`). These four are not LLP 0172 text. The
run refinement checks them. No IDs are renamed, because there is no
Promise.

**Node capacity.** The flush writes follow the pinned Node stream
configuration:

- `beginWriting` sets the capacity latch at each flush
  (`Source packages/react-server/src/ReactServerStreamConfigNode.js:56@f732f2ad70f3`).
- `writeToDestination` clears it when `destination.write` returns
  false, and nothing sets it again before the next flush
  (`Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`).
- `writeChunkAndReturn` returns the latch
  (`Source packages/react-server/src/ReactServerStreamConfigNode.js:203@f732f2ad70f3`).

So after one write reports backpressure, every later write of the same
flush reports it too. The import loop breaks after that write, and the
regular loop writes one row and breaks
(`Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
The join enforces the latch: a write after backpressure has the result
false. `NodeCapacity` checks that, within one flush, no write reports
capacity after backpressure, and that at most one regular row follows
an import that reported backpressure.

A write reports backpressure only when it calls `destination.write`.
In the witness, the first import does so with a key of more than 1365
UTF-16 code units: such a string goes to the destination directly
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:67@f732f2ad70f3`).
A full view is the other route
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:100@f732f2ad70f3`).
The root row is short. It stays in the view, and its write returns the
latch. `completeWriting` writes the view in the `finally` block of the
flush, so the root row reaches the destination after the import
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:211@f732f2ad70f3`).
The key length and the Writable result are not model fields. This is a
hand reading at the pinned commit. The model lets any write report
backpressure first, so its safety checks also cover runs that a full
view gives.

**Checked properties.** On every run of H:

- **`JoinRefines`, `SchedRefines`, `StepPremises`, `WireAgrees`,
  `RunAgrees`, `EventuallyServed`.** These are the B4–B6 checks for H.
  `StepPremises` includes `CallerRefines` of LLP 0169, `WakeAdmitted`
  of LLP 0172 with the LLP 0170 lemma, the LLP 0171 `Inv` and
  `WellFormedSt`. It does not include `ClientWF`, which is stated for
  one field and one Promise.
- **`WaitCovered`.** Every mapped wait is for an import row that is
  queued at the producer, on the wire, or taken by a client step that
  has not returned.
- **`WakeExact`.** At the start of each wake, the list holds one
  reference for each field of the blocked root whose delivered text
  reads the symbol, and no other reference. The mapped waits for the
  symbol are those fields and the fields of an unparsed root row that
  read it.
- **`WakeWitness`.** A positive reachability control, as in B8.
  `WitnessSeen` holds at the end of a wake, before it returns, when:
  an import write reported backpressure with this import still queued;
  the root row of that flush read the import; the root chunk was
  blocked, with the consumer's function listener, when the drain
  started; the drain flush wrote the import; and the wake released the
  root with each listed field filled. The mutant
  `wake-witness-probe` is caught, so `WitnessSeen` is reachable under
  the Node latch.

The witness trace has distinct keys. Pipe comes before the first job.
The first flush writes import 1 with backpressure, then the root row
with the latched result false. The client installs symbol 1, stores
the root row, then the consumer reads the root. The parse finds
symbol 2 pending, so the root is blocked with one dependency and the
listener. The drain flush writes import 2. Its wake fills the second
field, releases the root and calls the listener.

With equal keys, the second field reuses ID 1, and no import is
skipped. In the wider family, two Promise retries in one work snapshot
are another source of a skipped import. H does not check them.

### B10: Limits

Prose-only. The join does not give these results:

- **Sizes.** F, G and H are fixed profiles. No bound relates them to
  more fields, more Promises or repeated keys. The live LLP 0172 module
  states its root shape for one field and one Promise, so H states four
  of its statements again (B9).
- **Contents.** The contents are the model values of
  `Pool = {c1, c2}`. The join text copies contents and tests them only
  for equality, as in LLP 0165 B6 item 1. Each input of F has at most
  two contents, of different kinds. Each input of G or H has two symbol
  keys, equal or distinct, and the pool covers both cases. This is a hand
  reading for the content dimension in F and G.
- **Transport.** The wire is FIFO (T1). The Node latch is modelled in
  H only. The Writable result and the byte sizes are not modelled (B9).
- **Premises.** T1, T2, T3, J2, J3, J4 and J5, and the premises of LLPs
  0168–0172 that this LLP does not discharge, stay open: LLP 0168
  P1–P5, LLP 0169 C1, C2, C4–C6, LLP 0172 D1, P7 and P8.
- **Kinds.** Dates, long text, `$undefined`, objects, arrays, rejected
  or weak Promises, aborts and every DEV path are out of scope.

## Boundary contract

For inputs of F and G, a later result can use B4 to replace a run of
the pinned source, under B2, B3 and B10, by a run of the LLP 0165
response. B6 gives `CompletedAgrees` for those runs. B8 gives
`WaitCovered` and `WakeExact` for the runs of G. B9 gives the B4–B6
results, `WaitCovered` and `WakeExact` for the runs of H, with the Node
latch. This is not a transfer of Q62 coverage. It does not hold for any
input outside F, G and H.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:8001@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`
  and
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  flush the import rows, then the regular rows, and keep the local
  destination after backpressure.
- `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`
  retries a snapshot of the pinged tasks, then flushes.
- `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`
  attaches the destination at `pipe` and flushes the queued rows.
- `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`
  stores or resolves a model row.
- `Source packages/react-client/src/ReactFlightClient.js:546@f732f2ad70f3`
  and
  `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`
  read the root and a chunk.

## Invariants

None. B4–B6, B8 and B9 are run checks in F, G and H for Q62 work, not
a pass of the round-trip invariant.

## Model

The run starts after request creation and depends on LLP 0169 for
creation. WireAgrees compares model encodings, not bytes captured from
React. Its import half is by construction from one row representation.


`FlightScalarRunJoin` instantiates `FlightScalarIndependence` (LLP
0165) for its operators and again with `AbsJ` for the refinement,
`FlightScalarCallerCompose` (LLP 0169, with LLP 0168) on the live
caller fields and on the committed caller fields,
`FlightScalarDecodeCompose` (LLP 0172, with LLP 0170) on the live
client fields and on the committed client fields, and
`FlightScalarSchedule` (LLP 0171) with its counters read from the
committed caller fields. The join text is the transport, the demand,
the commit points, the schedule effects at the end of a walk or retry
step, and the B1 ghost fields.

The configuration takes every input of F and G with `Pool = {c1, c2}`,
every Promise mode and resolve state, both key flags of the root field,
every backpressure result and every interleaving: 96 initial states.
The tla-ts TLC of `pnpm check` reports 534,408 distinct states at depth
113, with the temporal properties. The B7 probe, with the safety
properties of B4–B6, `WaitCovered` and `WakeExact`, and without
`SchedRefines`, reports 1,435,432 distinct states at depth 115 and
passes; `NoPlaceholder` alone fails in it. An earlier form of
`WakeExact` compared the mapped waits with the list only. The probe
found an unparsed Promise row that waits in the mapping and correctly
has no listener, so B8 counts unparsed rows.

Mutants, each caught by the property named:

- `JoinRefines`: the mappings read a caller step before it returns; they
  read a client step before it returns; the client sees the producer
  IDs without J2.
- `SchedRefines`: a flush write does not count down `pendingChunks`; the
  retried task stays in the snapshot; an early Promise field is not
  pinged.
- `WireAgrees`: the newest write reaches the client first.
- `StepPremises`: the consumer reads the Promise field before it holds
  the root.
- `NoPlaceholder`: the flush writes a regular row before the import
  rows.
- `WakeWitness`: the probe is on (positive control, B8).
- `WakeExact`: the LLP 0172 wake starts with an empty list.
- `WaitCovered`: the LLP 0172 wake keeps the list of the delivered
  symbol.
- `EventuallyServed`: the client is not fair.
- Live texts: the LLP 0171 `FlushImp` keeps `pendingChunks`
  (`SchedRefines`); the LLP 0169 Promise token names the next ID
  (`JoinRefines`); the LLP 0172 parse reads a string as null
  (`RunAgrees`); the LLP 0165 `DeliverImp` installs no key
  (`JoinRefines`). So the join binds the live texts.

`FlightScalarRunWake` checks H (B9). Its configuration takes the four
inputs of H with `Pool = {c1, c2}` and every backpressure result that
the Node latch allows. The field keys are not `''` (premise C1 of LLP
0169), so the client flag `fe` is false. The tla-ts TLC of `pnpm check`
reports 14,768 distinct states at depth 89, with the temporal
properties. The two shared edits keep the earlier checks:
`FlightScalarCallerCompose` takes `NF` and `NP` as constants, set to 1
in its configuration and in `FlightScalarRunJoin`, and
`FlightScalarSchedule` admits `NP = 0`.

Mutants of `FlightScalarRunWake`, each caught by the property named:

- `JoinRefines`: the mappings read a caller step before it returns; the
  LLP 0168 branch does not record the written symbol; the LLP 0165
  `DeliverImp` installs no key.
- `SchedRefines`: a flush write does not count down `pendingChunks`, in
  the join and in the LLP 0171 `FlushImp`.
- `WireAgrees`: the newest write reaches the client first.
- `NodeCapacity`: the regular write ignores the latch.
- `StepPremises`: the row entry counts the listed references as outside
  dependencies; the LLP 0170 wake does not count down the owner's
  dependencies.
- `RunAgrees`: the root object takes its fields in reverse order; the
  LLP 0172 parse of a symbol row gives null.
- `EventuallyServed`: the client is not fair.
- `WakeWitness`: the probe is on (positive control, B9).
- `WakeExact`: the wake starts with an empty list.
- `WaitCovered`: the wake keeps the list of the delivered symbol.

## Rulings

None. This LLP uses Q60, Q62 and Q67 as ruled.

## Verification and completion

Run:

```sh
pnpm check --only FlightScalarRunJoin
pnpm check --only FlightScalarRunWake
pnpm check:llp-refs
pnpm check:pairing
```

The first command runs the F and G module and its 17 mutants. The
second runs the H module and its 15 mutants. B4–B6 and B8 are checked
in F and G, B7 in F, and B9 in H. B2 and B3 are premises except the
checked row text, and B9 adds the Node latch for H. B10 stays open. No
coverage unit closes.
