# Flight client row steps refine the abstract delivery steps

**Type:** Explainer
**Status:** Draft
**Systems:** pinned production Flight client decoder

## Intent and status

Close part of the open transfer of
[LLP 0169](0169-flight-scalar-caller-composition.explainer.md) B5 on the
client side. At React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, one
checked step refinement relates three client steps to the abstract
response of [LLP 0165](0165-flight-scalar-data-independence.explainer.md):

- the processing of one whole import row, to `DeliverImp`;
- the processing of one whole regular row, to `DeliverReg`;
- a consumer read of the root or of the Promise field, to no change.

The wake of a pending symbol chunk is the LLP
[0170](0170-flight-reference-release-lemma.explainer.md) statement
projection. The module imports it with `INSTANCE` and binds its handler
fields to the client handler fields, so the LLP 0170 text is the text
that this check runs.

Keep three results apart:

- **Checked step refinement (B3).** From every state of a local
  universe that satisfies the client well-formedness `ClientWF`, each
  client step ends in the abstract step of the mapped start state, with
  the LLP 0165 operators, and `ClientWF` holds again. Each wake starts
  in an admitted LLP 0170 state and keeps `RefReleaseLemma`. B4 gives a
  hand cutoff argument that the universe keeps every violation of any size.
- **Modelled projection (B1–B2).** Each action names one source
  statement or one call. The binding is a hand reading of the pinned
  text. Premises D1, W0, O1, P7 and P8 are not checked.
- **Open transfer (B5).** Producer flush order, byte framing into whole
  rows, the producer steps between deliveries and other kinds are not
  related to the source by this LLP.

This LLP does not close a coverage unit, a producer row or an iterator
cell. It does not give all-order coverage or a whole-source refinement. Status
is Draft.

## Behaviour

### B1: The projected client statements

Prose-only. The module binds one action to each statement or call below.
Line numbers are in `ReactFlightClient.js` at the pin.

| Action | Source | Projection |
| --- | --- | --- |
| `E3745` | `:6001` default case, `:3738-3745` `resolveModel`, `chunks.get(id)`; `:3747-3754` a new resolved chunk | `cs`, `crow`; pops the row |
| `WakeStep` | LLP 0170 actions `L1019`–`L2016` (`:1014-1040`, `:723`, `:2083-2274`, `:2041-2061`, `:2016`) | `hval`, `hdeps` and the wake locals |
| `WakeRet` | return of the wake | the symbol chunk, filled root slots, released owners |
| `D1019` | `:1019` the chunk is `PENDING` | none |
| `D1028` | `:1027-1034` capture the listeners, store the row, parse only with listeners | `fn`, `cs`, `crow` |
| `D1040` | `:1040` `wakeChunkIfInitialized` (`:785`): call or put back the function listeners | `fn` |
| `T325` | `:546` `getRoot` and `getChunk`; `:325-341` `reactPromiseThen` parses a resolved chunk | `cs` |
| `T370` | `:366-389` resolve now, or queue the function listener | `fn` |
| `P1344` | `:1337-1344` `initializeModelChunk`, `beginChunkInitialization` (`:1201`) | `cs`, no handler |
| `P6542` | `:1347` `parseModel`, `:6515` `reviveModel`, `:6542-6552` the own keys in order; an inline value; `:3082-3094` `$@` is `getChunk` | `pv`, `cs` |
| `P2672` | `:3367` default case, `:2664` `getOutlinedModel`, `:2672` `getChunk` (`:1966`) | `cs` |
| `P2695` | `:2695-2698` initialize a resolved symbol chunk (LLP 0170 P1); `:2704`, `:2836-2847` dispatch | `cs`, `cval` |
| `P2821` | `:2821` `createModel` (`:2974`) returns the value | `pv` |
| `P2357` | `:2357-2396` `waitForReference`: one handler dependency, one listener, a null placeholder | `hdeps`, `hval`, `refs`, `pv` |
| `P1237` | `:1348` `completeChunkInitialization` (`:1232-1334`), `initializeBlockedChunk` (`:2016`) | `hval`, `obj`, `cs`, `cval` |

The steps are at
`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`
and
`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`.

**List construction.** A reference on a symbol chunk's list is made by
`P2357` in the parse of an owner row. The root row is an ordinary
owner: its object is `handler.value`. A Promise row whose value is a
pending symbol is an empty-key root owner: the parse passes the wrapper
`{'': value}` with key `''`
(`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`),
and `handler.value` is the null placeholder
(`Source packages/react-client/src/ReactFlightClient.js:2396@f732f2ad70f3`).
These are the two owner kinds of LLP 0170 B1. The wake loads its list,
kinds and outside dependencies from this client state, so the LLP 0170
premises P2 and P4 are checked here, not assumed (`WakeAdmitted`).

**Lazy rows.** A row whose chunk has no listener stays
`RESOLVED_MODEL` and is parsed when it is read (`:325`, `:2695`). The
mapping reads an unparsed row by its parse at the current state: a
reference to an installed symbol is the symbol, and any other reference
is a null placeholder that waits. A later parse is then a stutter. So
the refinement holds for eager and lazy decoding.

**Mapping `AbsCl`.** The producer fields are fixed. `regQ` and `impQ`
are the rows not yet processed. `imps` is the symbol chunks that hold
their row or their symbol. `dec` of the scalar field reads the root
chunk: its unparsed row, or its object field. `dec` of the Promise field
reads the chunk at the Promise ID: its unparsed row, the placeholder of
its blocked handler, or its value. `waits` is the references on the
symbol lists and the waits of the unparsed rows.

### B2: Premises of the client projection

Prose-only. These premises are not checked.

- **D1. IDs.** The root row has ID 0. Promise IDs and symbol IDs are
  distinct and not 0. `$` + hex names only symbol rows and `$@` + hex
  only Promise rows. This is LLP 0169 C2 with the shared counter.
- **W0. Whole rows.** Each row reaches `processFullStringRow` once, as
  the JSON text of the producer encoding in LLP 0168 B1 and LLP 0169 B1.
  The byte stream and the row reader are not modelled.
- **O1. Order.** The client processes the head of the abstract import
  or regular queue, after the root walk. The flush loop at
  `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`
  is not related to this order.
- **P7. Function listeners.** The listeners that a consumer attaches
  with `then` are resolvers that only schedule work. A call of one, at
  `:1040`, at `:389` or in the nested wake at `:2032`, does not reach
  the decoder state in the call. This is LLP 0170 P5 for function
  listeners.
- **P8. Production.** No DEV branch, debug channel, tee (`beginRow`) or
  ledger acts. The profiler push of `_children` (`:2690`, `:3086`)
  changes no projected field.
- **Kinds.** The model has text, JSON null, registry symbols and one
  Promise field. Other inline kinds return a value with no chunk effect
  at `:3045-3270` and are read by hand as text. `$undefined` deletes the
  key (`:6548-6551`) and is excluded. Dates and long text are excluded.

`ClientWF` states the client conditions that B3 needs. They are checked
after each client step:

- **W1.** Symbol chunks have no function listener, are never blocked and
  have no handler. Only a pending symbol chunk has references.
- **W2.** Each reference names a blocked owner, the root or the Promise
  chunk, with the key flag of its row. A waiting root field holds null.
  Each owner has at most one listed reference in the model. A Promise
  owner's count is its listed count; the root's count is its listed
  count plus at most one outside dependency. An owner is blocked exactly
  when its count is positive.
- **W3.** A function listener is on a pending or blocked root or
  Promise chunk. One on the Promise chunk needs the root value.
- **W4.** A parsed root holds the Promise chunk, which then exists.
- **W5.** Queued rows have distinct IDs, the root row is first, and the
  chunk of a queued row is missing or pending.

### B3: Each client step is the abstract step

TLA tree/l4/flight-wire/FlightScalarDecodeCompose.tla#DecodeRefines
TLA tree/l4/flight-wire/FlightScalarDecodeCompose.tla#WakeAdmitted

Start from any state of the universe that satisfies `ClientWF` and
whose mapped state satisfies the LLP 0165 `WellFormedSt`. Run the
statements of one label. When the step returns:

- `imp`: `AbsCl` is `DeliverImp` of the mapped start state.
- `reg`: `AbsCl` is `DeliverReg` of the mapped start state.
- `read0`, `readP`: `AbsCl` is the mapped start state.
- `ClientWF` holds.

While a wake runs, its start state is admitted by the LLP 0170 `Init`
conditions, with the owner counts equal to the outside dependencies plus
the listed count, and `RefReleaseLemma` holds at every step. A start
state that cannot reach the return is a deadlock, which the check
reports. `DeliverImp`, `DeliverReg`, `WellFormedSt`, `Admitted` and
`RefReleaseLemma` are the LLP 0165 and LLP 0170 operators, not copies.

### B4: Proposed projection of a step violation

Prose-only. These module cases explain a candidate projection into
the B3 universe. For an arbitrary `ClientWF` state that violates B3,
the proposed map must retain the failure in that universe.

1. **Producer fields.** No client statement and neither `DeliverImp`
   nor `DeliverReg` reads or writes `cur`, `walked`, `next`, `wr`, `pid`
   or `settled`, and `AbsCl` copies them. So they are fixed. The
   Promise ID is renamed to 1.
2. **Queues.** A label reads the head of one queue and copies its tail.
   The other queue is copied on both sides, so it is empty in the
   universe. Its `W5` clause survives the step: the step moves a
   missing chunk to pending, or a resolved or blocked chunk forward,
   and no queued row has such a chunk. One tail row is kept as a
   witness for the queue clauses.
3. **Symbol IDs.** A step reads the chunk of its head ID or of the one
   reference in the row it parses. Call it `S1`. The other symbol
   chunks, their lists and the unparsed references to them are not
   written by either side and are copied by the mapping. A reference of
   an owner to another chunk is only a count, the outside dependency.
   So the universe has `S1` and one more ID `S2` for a tail import row.
4. **Slots and owners.** `DeliverImp` and `DeliverReg` act slot by
   slot. `WakeRet` writes each filled slot and each released owner
   pointwise. The fill of each listed slot, the count of each owner,
   the release at zero and the released value are the end conjuncts of
   LLP 0170 B3, which LLP 0170 B4 bounds at every list size. So a
   violation is at one slot and its owner: the root with one field, or
   the Promise chunk. Several fields of one root on one chunk are an
   owner with several references, covered by LLP 0170. Other fields of
   the root are its outside dependency, which takes values 0 and 1. Two
   owners on one list are kept in both orders.
5. **Contents.** The client statements copy text and keys and never
   compare them; `Symbol.for` is modelled by the key. Two contents give
   a wrong copy a distinct witness.
6. **Listeners.** A function listener is a flag. Every chunk status and
   both flags are in the universe, so each test of `:1019`, `:1034`,
   `:2695`, `:1328` and `:366` keeps its value.

The candidate projection beyond the checked universe remains open.
B3 checks all configured `ClientWF` start states, including those
whose reachability has not been established.

**Induction.** At the start of the client, every chunk is missing or
the root is pending (`:546`), so `ClientWF` holds. B3 keeps it over a
client step. A producer step changes only the producer fields and
appends rows. By hand: a Promise row's chunk was never resolved, as one
Promise settles once, and a new symbol ID is above every used ID, so its
chunk is missing. So `W5` survives. The other clauses do not read the
producer fields. `WellFormedSt` of the mapped state is LLP 0165 B6
under this refinement. This step is not checked. No TLAPS proof is
given.

### B5: Limits and the open transfer

The checked projection does not compare listener preservation or a
value passed to a consumer callback. In particular, dropping a listener
at `D1040` or `T370` need not violate the checked property. An abstract
`Done` state also need not make the root ready: an unmodeled outside
dependency can leave it blocked. The general-size invariant and
producer-step induction are hand obligations, not additional checked
results. The finite universe admits at most one reference per owner on
a wake list. Reuse for repeated references within an owner depends on
the separate LLP 0170 argument.


Prose-only. B3 does not give these results:

- **Producer flush and framing.** O1 and W0 are premises. The import
  and regular row loops at `:8050` of the server, the byte stream, the
  row reader and its partial rows are not related to the abstract
  queues. LLP 0169 B5 stays open for this part.
- **Producer steps between deliveries.** The `ClientWF` argument for
  them in B4 is a hand reading.
- **Function listeners.** P7 is a premise. Eager, deferred and late
  consumer calls are not modelled, as in LLP 0170 B5.
- **Other kinds and paths.** Dates, long text, `$undefined`, objects,
  arrays, Lazy values, paths, streams, `$w`, repeated Promises,
  cycles, and every error and DEV path are out of scope.
- **Mapping.** The decoded values are read through `AbsCl`. A renderer
  or a consumer observation is not related to them here.

## Boundary contract

A later composition can use B3 for each delivery step of a run, with
LLP 0169 B3 for the producer steps. The run then maps to an LLP 0165 run
with the same labels, if it discharges D1, W0, O1, P7 and P8 and the
B4 induction for producer steps. B3 does not give the transfer of
`CompletedAgrees` to the source and does not close all-order coverage.

## Sources

- `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`
  stores a model row or resolves its pending chunk.
- `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  and
  `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`
  parse a chunk with listeners and wake or put back the listeners.
- `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`
  and
  `Source packages/react-client/src/ReactFlightClient.js:546@f732f2ad70f3`
  read the root and a chunk.
- `Source packages/react-client/src/ReactFlightClient.js:6542@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`
  and
  `Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`
  parse the fields, a Promise reference and an outlined reference.
- `Source packages/react-client/src/ReactFlightClient.js:2697@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2821@f732f2ad70f3`
  and
  `Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`
  initialize a resolved chunk and map its value.
- `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  initializes a blocked chunk.

## Invariants

None. B3 is a step refinement for all-order coverage work, not a pass of the round-trip
invariant.

## Model

`FlightScalarDecodeCompose` has one action per row of B1 and a final
stutter. `A` instantiates `FlightScalarIndependence` with one scalar
field and one Promise field. `R` instantiates `FlightRefRelease` with
`Owners` the chunk IDs, its `hv` and `deps` bound to the client handler
fields and its other variables bound to the wake locals. `WakeStep` runs
its ten statement actions. The history variable `a0` holds the mapped
start state.

The universe is B4: IDs `0 .. 3`, with the root 0, the Promise 1, the
read symbol 2 and a tail import row 3; `Pool = {c1, c2}`; every chunk
status; reference lists of one or two owners in both orders; the
root's outside dependency `0 .. 1`; the root key flag; and the function
listener flags. tla-ts 0.0.10, the former `pnpm check` model checker,
reported 10,420 start states and 47,182 distinct states.

Mutants, each caught by `DecodeRefines` unless named:

- Client statements: the wake return drops a filled root slot; a
  released owner keeps its function listeners; an import row replaces a
  pending symbol chunk; `waitForReference` does not append the
  reference; it does not count the dependency; a resolved symbol chunk
  is waited on; completion ignores the dependencies; `$@` does not
  create the Promise chunk; a new reference loses the `''` key of a
  Promise row; the wake is loaded without the outside dependencies
  (`WakeAdmitted`).
- Imported text: the LLP 0170 wake does not fill the last slot; it
  drops the empty-key update; `DeliverImp` keeps filled waits;
  `DeliverReg` adds no wait for a late reference. So the composition
  binds the live LLP 0165 and LLP 0170 texts.

## Rulings

The existing rules for cutoff argument and all-order coverage apply. This LLP adds no ruling.

## Verification and completion

Run:

```sh
pnpm check --only FlightScalarDecodeCompose
```

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

The first command runs the B3 step check in its configured local
universe and the 14 mutants. B4 explains the open wider projection. B1, D1, W0, O1, P7, P8 and the producer-step
induction are hand readings and premises. B5 stays open. No coverage
unit closes.
