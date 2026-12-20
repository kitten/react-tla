# Flight registry symbol reservation refines the abstract symbol visit

**Type:** Explainer
**Status:** Draft
**Systems:** pinned webpack Node main production transport (Node webpack)

## Intent and status

Give one checked correspondence between the pinned source and the
abstract scalar producer of
[LLP 0165](0165-flight-scalar-data-independence.explainer.md), for one
narrow step. The step is the registry symbol branch of
`renderModelDestructive` at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`: a written-key hit, or a miss
that reserves a fresh ID and queues one import row.

Keep three results apart:

- **Checked step refinement (B3).** A statement-level projection of the
  branch, from every state of a local universe, ends in the abstract
  `Reserve` and `VisitTok` of LLP 0165 under a stated mapping. B4 gives
  a hand cutoff argument that the universe keeps every violation of any
  size.
- **Modelled projection (B1–B2).** Each model action names one source
  statement. The binding is a hand reading of the pinned text. Premises
  P1–P5 are not checked.
- **Unproved transfer (B5).** The caller of the branch, the other ID
  allocations, the flush, the transport and the client are not related
  to the source by this LLP.

This LLP does not close a producer row or an iterator cell. It does not
give all-order coverage or a whole-source refinement. Status is Draft.

## Behaviour

### B1: The projected source statements

Prose-only. The module binds one action to each statement of the symbol
branch at `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`.

| Action | Source | Projection |
| --- | --- | --- |
| `L5352` | `:5351-5352`, `writtenSymbols.get(value)` | `ws` is a function from symbol values to IDs |
| `L5353` | `:5353-5355`, a hit returns `serializeByValueID(existingId)` | the token is `<<"$", id>>` |
| `L5357` | `:5357`, `value.description` | `name` is the key |
| `L5359` | `:5359-5367`, the non-registry throw | `SymFor(k)` is the registry symbol of `k` |
| `L5369` | `:5370`, `pendingChunks++` | `pend` |
| `L5370` | `:5371`, `nextChunkId++` | `nci` |
| `L5371` | `:5372`, `emitSymbolChunk` | appends `<<id, "$S", key>>` to `imp` |
| `L5373` | `:5373`, `writtenSymbols.set(value, symbolId)` | extends `ws` |
| `L5374` | `:5374`, return `serializeByValueID(symbolId)` | the token |

`emitSymbolChunk` is at
`Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`.
It encodes the row with
`Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`
and `serializeSymbolReference` (`:4039-4041`, `'$S' + name`), and queues
it with `queueImportRow` (`:5580-5582`) on `completedImportChunks`. The
by-value token is
`Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`.

In the pinned file, `:5373` is the only `writtenSymbols.set`. The map is
created empty at `:877`. The other reads are at `:7092-7093` in
`renderDebugModel`, which does not write the map. This LLP does not
prove that `renderDebugModel` is unreachable in production.

### B2: Premises of the projection

Prose-only. These premises are not checked.

- **P1.** `Symbol.for(k)` returns one symbol per key. So, for registry
  symbols, the identity of the `Map` key is equality of keys. The model
  represents a registry symbol by its key.
- **P2.** The block calls no user code and does not yield, so no other
  step runs between `:5351` and `:5374`. This includes the built-in
  `description` getter. The abstract visit is one step.
- **P3.** `id.toString(16)` and the JSON row encoding are injective. The
  model keeps the ID and the key, not their text.
- **P4.** No tee is attached, so `teeWireRow` at
  `Source packages/react-server/src/ReactFlightServer.js:1000@f732f2ad70f3`
  returns at once.
- **P5.** Every existing key in the map is a registry symbol. The
  pinned producer creates an empty map and its only insertion follows
  the registry test. That source invariant is a hand premise here.

### B3: The completed branch is the abstract symbol visit

TLA tree/l4/flight-wire/FlightSymbolReserveRefine.tla#SymbolStepRefines

Start from any state of the universe: a registry symbol `v`, a written
map `ws`, a counter `nci`, a pending count `pend` and an import queue
`imp`. Run the branch. The mapping `AbsSt` sends `nci` to `next`, `ws`
to the pairs `<<key, id>>` of `wr`, and each row of `imp` to an
abstract import row. When the branch returns:

- `AbsSt` of the end state is `Reserve` of the mapped start state, with
  the LLP 0165 operator itself, not a copy.
- The returned token maps to `VisitTok` of the mapped start state.
- `pendingChunks` grew by the number of queued rows.
- No admitted symbol reaches the throw by construction. The model
  identifies each input with its registry lookup. It does not check
  non-registry inputs or the effects of the throw branch.

A start state that cannot reach the return is a deadlock, which the
check reports. Under P2 no other step sees the intermediate states, so
only the end state is compared.

### B4: The universe keeps every step violation

Prose-only. This is the hand bound for the check of B3.
Take a start state of any size where B3 fails. These maps give a
universe state where B3 fails. They are hand readings of the module
text.

1. **Keys.** The branch and `Reserve` test keys only for equality, read
   the entry of `v` and write only that entry. `KeyId` has one witness,
   because `wr` is the graph of the function `ws`. So a violation is at
   the entry of `v`, at one other entry, at the counter or at the queue.
   Keep `v` and at most one other key. The two model values of `Pool`
   give each hit and miss, with and without another key.
2. **IDs.** Actions copy IDs and form `nci + 1`. The hit test compares
   the lookup result with `Undef`, which stays fixed outside the ID
   ranking. After item 1 and item 4, a
   state holds at most five IDs: two map entries, one row, `nci` and
   `nci + 1`. Their dense ranking is injective and keeps order. No ID is
   strictly between `nci` and `nci + 1`, so the ranking keeps the
   successor. So the ranking commutes with each step and keeps the
   violation. It maps into `0 .. 4` with `nci ≤ 3`.
3. **Pending count.** The branch adds one or nothing. The property reads
   only the difference, so `pend` is shifted to `0`.
4. **Queue.** Both sides append one row or none and keep the old rows.
   The property compares the rows one by one and the length difference.
   Keep one old row as a witness. The empty queue is also in the
   universe.

The candidate reduction must retain violations in the checked universe.
A deadlock transfer also requires preservation of enabledness at each
statement, including the hit and miss tests. This broader transfer
remains open. B3 checks all start states in its configured universe,
including states whose reachability has not been established.

### B5: Limits and the open transfer

Prose-only. B3 does not give these results:

- **The caller.** The abstract `Walk` also advances `cur` and adds the
  token to the root row. `Settle` appends the Promise model row. The
  source caller of the branch (the root walk, or the retry of a Promise
  task) is not related to `Walk` or `Settle`.
- **Other allocations.** `nextChunkId` is shared with the root task
  (`Source packages/react-server/src/ReactFlightServer.js:862@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:951@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`)
  and every other outlined task. The abstract start `next = 1` is not
  checked against these.
- **Flush, transport and client.** The import loop at
  `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`,
  the byte stream and the client decode are not related to `DeliverImp`
  or `DeliverReg`. P3 is unchecked.
- **Other kinds.** Inline token kind and width classification are not
  covered. The DEV debug branch is out of scope.

## Boundary contract

A later caller refinement can use B3 as the symbol case of its walk or
retry step. It must discharge P1–P5 and show that the other abstract
fields change as `Walk` or `Settle` change them.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`
  reuses a written registry symbol or reserves one.
- `Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`
  queue the import row.
- `Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`
  encodes the by-value token.
- `Source packages/react-server/src/ReactFlightServer.js:1000@f732f2ad70f3`
  hands a row to the tee only when one is attached.

## Invariants

None. B3 is a step refinement for all-order coverage work, not a pass of the round-trip
invariant.

## Model

`FlightSymbolReserveRefine` has one action per statement of B1 and a
final stutter. `A` instantiates `FlightScalarIndependence` with no slots
and uses only its constant operators `Init0`, `Reserve`, `VisitTok`,
`Row` and `Tok`. History variables `a0` and `p0` hold the mapped start
state and the start pending count. The universe is B4: `Pool = {c1, c2}`,
IDs `0 .. 4`, `nci ∈ 0 .. 3`, `pend ∈ 0 .. 1` and a queue of length at
most 1. The key domain is restricted by P5. The model does not assume
that existing IDs are fresh or that the start state is reachable.
The instance uses the scalar operators on opaque keys without checking
key membership in the scalar content domain. A later composition must
supply that mapping.

Mutants, each caught by `SymbolStepRefines`:

- Benign, the decoded model can stay correct: the ID is taken after the
  increment; the written map is not updated, as in the DEV debug branch;
  a hit reserves again.
- Not benign: `pendingChunks` is not counted; the row uses the next ID;
  a hit returns the next ID.
- Abstract side: `Fresh` reserves a written key again. So the mapping
  binds the live LLP 0165 text.

## Rulings

The existing rules for cutoff argument, all-order coverage and executable verification apply. This LLP adds no ruling.

## Verification and completion

Run:

```sh
pnpm check --only FlightSymbolReserveRefine \
  --only symbol-refine-preincrements-id --only symbol-refine-skips-written-set \
  --only symbol-refine-hit-reserves-again --only symbol-refine-skips-pending-count \
  --only symbol-refine-row-uses-next-id --only symbol-refine-hit-returns-next-id \
  --only symbol-refine-abstract-rereserves-written-key
```

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

B3 with B4 is checked for the projection. B1 and P1–P5 are hand
readings and premises. B5 stays open. No coverage unit closes.
