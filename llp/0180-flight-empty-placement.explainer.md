# Flight empty binary rows have a role and a later owner row

**Type:** Explainer
**Status:** Draft
**Systems:** pinned webpack Node main production server walk, object streams, regular queue and client parser (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

The [coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix)
row for native ArrayBuffer, typed views and DataView has a second
missing premise: "Prove role and later nonempty input for any
additional empty placement rather than deriving either from EOF".
[LLP 0177](0177-flight-definition-publication.explainer.md) B6 leaves
it open. LLP 0177 B5 argues only the empty own-slot definition that a
later row names.

This LLP addresses that premise at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, for every placement of a
zero-length binary length row on the regular queue in one profile. It
does not use EOF. Keep these results apart:

- **Inventory (B1).** A hand reading of the pinned source. It lists
  the two placements of an empty binary row and the owner of each.
- **Checked step (B2, B3).** An inductive invariant over the server
  push order. It holds for one step from every state of a local
  universe. Nine direct mutants of the live operators fail it.
- **Candidate cutoff argument lift (B4).** A proposed projection of wider step
  violations into the checked universe.
- **Client composition (B5).** The proposed framing correspondence uses
  a later byte to complete the empty row before the owner row completes.
- **Open (B6).** General source correspondence, other profiles, the
  success and transport premises, and the byte-stream role.
- **Producer cuts (B9).** Two current-pin words distinguish definition installation from item delivery.
- **Bounded delivery (B8).** A separate end-to-end observation for
  direct empty ArrayBuffer items and undefined terminal demand in
  one successful iterator, under explicit service premises.

## Behaviour

### B1: Every placement of an empty binary row

Prose-only. Fix the profile of LLP 0177 B1, with these additions:
object-mode `ReadableStream` values and async iterables (`x` and `X`),
whose reads all fulfil and end with `done`. Server references
(`enableFlightObjectReferences`) and byte streams (`r`) are not in the
profile. A run is successful when every task pushes its row and every
stream reaches `done`.

Only `emitTypedArrayChunk`
(`Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`)
queues a binary length row. It queues the header and the bytes as one
atomic pair on the regular queue
(`Source packages/react-server/src/ReactFlightServer.js:6566@f732f2ad70f3`).
It has four callers. Two of them are outside the profile:

1. **Own-slot definition.** `serializeTypedArray`
   (`Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`)
   takes a fresh ID inside a walk. The walk is a task walk of
   `retryTask`
   (`Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`),
   including a root, an outline
   (`Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4245@f732f2ad70f3`)
   and a Blob task
   (`Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`).
   Or it is the item walk of a stream (item 2). The **owner** is that
   walk. Every typed array in a walk takes this path
   (`Source packages/react-server/src/ReactFlightServer.js:5111@f732f2ad70f3`
   and lines 5112 to 5160), also at the root of a task, because
   `renderModelDestructive` returns the reference string. So the
   `emitChunk` call of `retryTask`
   (`Source packages/react-server/src/ReactFlightServer.js:7812@f732f2ad70f3`)
   never receives a typed array. A walk that ends pushes one model row
   at its task ID
   (`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`).
   A walk that suspends keeps its task pending. Its retry walks again
   under the same task ID and pushes that row later.
2. **Stream item.** `serializeReadableStream`
   (`Source packages/react-server/src/ReactFlightServer.js:1872@f732f2ad70f3`)
   and `serializeAsyncIterable`
   (`Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`),
   also through `renderAsyncFragment`
   (`Source packages/react-server/src/ReactFlightServer.js:2735@f732f2ad70f3`),
   create a stream task with a fresh ID and queue its start row. Each
   fulfilled read calls `tryStreamTask` (line 1940,
   `Source packages/react-server/src/ReactFlightServer.js:2074@f732f2ad70f3`).
   That calls `emitChunk` at the stream ID
   (`Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`).
   For an ArrayBuffer, typed array or DataView, `emitChunk`
   (`Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`)
   pushes the pair at the stream ID (lines 7593 to 7655). A string
   item instead uses a length-prefixed T row, possibly empty (line 7574).
   The remaining items are walked and pushed as a model row at the stream ID
   (`Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`).
   The model treats nonbinary items as ordinary item rows without
   tracking their emptiness. This does not change regular-queue order,
   and these items never serve as the nonempty owner-row witness.
   The **owner** is the stream. Each read is serviced only while the
   stream task is pending (line 1918 and line 2037). `done` sets the
   task to completed and queues the C row (lines 1923 and 1924, lines
   2042 and 2045). An iterator return value is outlined first. An
   outline that suspends is a task (item 1).
3. **Byte-stream chunk.** The `b` row of a byte stream (line 1938) is
   not in the profile (LLP 0175 B5).
4. **Debug typed array.** The development outline at line 4455 queues
   a debug pair. Development is not in the profile.

The model row of a task, the start row and the C row are newline
rows. They are never empty. Debug, ledger, hint and import rows carry
no empty binary row in the profile (LLP 0177 B1 item 4).

### B2: Each empty row has one role

`FlightEmptyPlacement.tla` has these live operators:

- `CreateTask`: a root, outline, retry or Blob task takes the next ID
  and starts a walk.
- `Reserve`: an import or other-queue row takes an ID and pushes no
  regular row.
- `QueueDefinition(o, z)`: inside the open walk `o`, a fresh ID and
  its pair. `z` marks an empty pair.
- `PushModel(t)`: the walk of task `t` ends and pushes its model row.
- `OpenStream(o)`: inside the open walk `o`, a stream task takes the
  next ID and pushes its start row.
- `BeginItem(s)` and `EndItem(s)`: the item walk of stream `s`. It can
  queue definitions, then pushes one item row.
- `BinaryItem(s, z)`: a binary item pair at the stream ID.
- `Close(s)`: `done` pushes the C row of stream `s`.

`PlacementRole` states that tasks, definitions and streams have
distinct IDs. A definition ID has exactly one row, so the client
installs a new entry (LLP 0177 B1). A stream has one start row, and
its start precedes the C row when present. Each item row lies between
them, or after the start when still open. So at
the client the item reaches the stream controller
(`Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
and line 3802), not a new entry. An empty definition records its
owner, which is a task or a stream.

TLA tree/l4/flight-wire/FlightEmptyPlacement.tla#PlacementRole

### B3: The owner row comes after each empty row

`EmptyFollowed` states that for each empty row, either its owner is
still open, or the owner's own newline row is later in the word: the
model row of the owner task, or the C row of the owner stream.
`NoEofEmpty` is the drained corollary: with no open walk and no open
stream, every empty row has a later nonempty row.

The proposed lift uses a drained successful run (B1) and requires a
nonempty owner row after each empty binary row. That row would provide
the later nonempty input without relying on EOF.

The initial states are every state with at most three IDs and at most
one item for each stream that satisfies both invariants. The check
takes every step from these states and checks all three properties
after it.

TLA tree/l4/flight-wire/FlightEmptyPlacement.tla#EmptyFollowed
TLA tree/l4/flight-wire/FlightEmptyPlacement.tla#NoEofEmpty

### B4: A step violation at any size maps into the universe

Prose-only. Let `s` satisfy `PlacementRole` and `EmptyFollowed`, let
`s -> s'` be a step, and let `s'` violate a conjunct. The conjunct
fails at a witness set `X` of rows and IDs:

- a set or row-typing conjunct: one row or ID, and for an empty
  definition its owner;
- uniqueness: two rows of one ID, neither an item;
- start, close or item order: one ID, at most one item row;
- `EmptyFollowed`: one empty row and its owner.

So `X` has at most two IDs and at most one item row. Let `a` be the
acting ID: the walk of `QueueDefinition`, `OpenStream` or `PushModel`,
or the stream of an item or close step. `CreateTask` and `Reserve`
have none. Let `K` be the IDs of `X` and `a`. At most three IDs of
`K` exist in `s`. The allocated ID, if any, is new in `s'`.

Project a state to `K`. Keep the sets intersected with `K`. Keep the
rows with an ID in `K`, in their order, but of the item rows keep only
those in `X`. If a kept empty definition has an owner outside `K`,
make it nonempty, with its own ID as owner. Only row typing and
`EmptyFollowed` read the owner. For these two conjuncts the owner of
the row in `X` is an ID of `X`, so the change does not touch the
witness. Rename `K` and `next` to an initial segment by an
order-preserving map. For allocation, map `next` to the successor of
the reduced counter.

1. **The projection keeps the invariant.** Each conjunct is universal
   over at most two rows or IDs. Its existential witness is the start,
   C, model or definition row of an ID that it names, or the owner
   row of a kept empty row. These rows are unique for their ID and
   kind, so they are kept, in the same order.
2. **The projection keeps the step.** The guards read only the
   membership of `a` in `open`, `iw` and `sopen`, and `next`. The
   step appends one row at the end, or changes only those sets. The
   operators compare IDs only for equality and against `next`. The
   acting ID is in `K`. `Reserve` remains `Reserve`. If the new ID is
   removed, `CreateTask`, `QueueDefinition` and `OpenStream` reduce to
   `Reserve` because only the counter advances. Dropping a new
   `BinaryItem` row leaves a stutter. Dropping the new `EndItem` row
   leaves only a deletion from `iw`, which cannot create a violation:
   the only invariant use of `iw` is `iw ⊆ sopen`, and deleting an
   entry preserves that subset. Thus a violating step maps to a real
   step.
3. **The projection keeps the violation.** The failed conjunct has no
   witness among the kept rows of `X`. Deletion, the owner
   normalisation, and renaming do not add one.
4. **The image is in the universe.** The projected `s` has at most
   three IDs, at most one item for each stream, and satisfies both
   invariants. The rows of such a state are, for each ID in its forced
   order, one definition row, or the model row of a finished task, or
   the start row, the items and the C row of a stream. `Universe`
   takes every shuffle of these sequences. `NoEofEmpty` follows from
   the other two by logic, because an owner row is never empty.

The candidate reduction above would extend the checked step beyond
its finite universe to arbitrary sizes, every number of walks,
streams and items and every queue length. Starting at `RealInit`, the proposed induction would require
preservation of the invariants on every model step. The argument
depends on the operator text. A changed operator needs a new argument.

### B5: The owner row completes the empty row first

Prose-only. LLP 0146 B5 gives the regular queue on the wire in push
order, with the rows of other queues erased. Under the FIFO transport
premise every byte of the word arrives in order in nonempty slices.
The parser completes an empty length row at the first byte after its
comma and does not consume that byte
(`Source packages/react-client/src/ReactFlightClient.js:6274@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6312@f732f2ad70f3`,
LLP 0175 B2 and B4, LLP 0143 B6). With B3's proposed later nonempty owner
row, the framing lift would complete the empty row by the first byte
of its owner, before completing the owner row. An intervening hint
or import byte can provide the lookahead (LLP 0143 B6). This explains
the intended ordering. B8 records the separate finite delivery checks.

For a stream item, the proposed completion before the C row would let
the controller receive the empty item before closing. For a
definition, the proposed ordering would install it before parsing a
later row that names it (LLP 0177 B2). If a suspended walk leaves the
empty definition without a name, the candidate bound on completion is
the arrival of the same task's retry row.

### B6: What stays open

Prose-only.

- **Source correspondence.** B1 and the operators of B2 are hand
  readings except for the scoped statement slice in B7. Synchronous
  stream progress and walk nesting are overapproximated by free
  interleaving.
- **Success and transport.** That every task finishes and every
  stream reaches `done` is the success premise of the row. FIFO
  delivery of every byte is the transport premise (W). The lemma
  replaces EOF by these premises. It does not prove them.
- **Other configurations.** Development (debug typed arrays at line
  4455, debug channel), the tee, taint, server references and Flight
  ledgers are not inventoried.
- **Other roles.** Byte-stream `b` chunks, errors, abort and halt.
- **Revival.** The type and window of a zero-length view after
  dispatch stay with LLPs 0097 and 0099.

No producer row closes. All-order coverage is unchanged.

### B7: Direct ArrayBuffer items in successful async iterables

Prose-only. No checker configuration names this rule. The source explanation and
source harness are checked separately.

Scope: pinned main-only Node production, direct native ArrayBuffer items
at an already opened x/X stream, ending in a fulfilled done with undefined
return. No accessor effects, detached or growing buffers, errors, or
callback reentrancy. The binding starts with the producer pending and the
client start row having installed the corresponding initialized stream
entry. The producer step must not be in an item walk. Keep regular FIFO
and stable byte delivery as premises. IDs must survive the parser's
32-bit hex accumulation as the same numeric keys.

The local reduction comes before checking examples:

1. The append reads the current stream ID and buffer view, not the
   preceding queue. Production conversion yields a zero-length view
   for an empty native ArrayBuffer. Dropping the sentinel when
   projecting the pair leaves one item of that ID; the counter and
   stream openness do not change. Done with undefined appends the
   newline C row at that ID and changes pending to completed. The
   queue prefix is an arbitrary frame. This is a statement-boundary
   mapping, not a simulation of scheduling or an allocator proof.
2. Under PlacementRole, each such item in the drained stream has a
   strictly later, nonempty close row. It need not be adjacent. After
   the header comma, the zero-length state has an empty accumulator.
   The loop cannot stash a payload for that row: with input remaining,
   the end index equals the current cursor. If the comma hit the end
   of a slice, the cursor instead waits for another nonempty slice.
   Thus the next step has just two availability classes, no byte yet
   and some byte. The availability inequality is the only use of
   the slice length in this branch. Neither the byte value nor
   the prefix contents affect the empty dispatch. This reduces the
   local timing question without bounding whole streams or transport.
3. By FIFO, the first byte beyond the comma arrives at or before
   the first close byte. The dispatch leaves that byte available for
   the next row, even if it is in a different slice from the comma.
   The A dispatch resolves to the established stream entry and
   invokes enqueueValue before the C row can invoke close.

The source harness executes selected pinned statement bodies after
removing Flow syntax, with the runtime outside the slice supplied as
explicit boundary operations. Its checks are executable correspondence
controls under the preceding reduction, not a verified JS-to-TLA
translator. The statement cases motivate the proposed append and next-byte
correspondence. The source harness tests its concrete append inputs,
a later-close witness and zero cursor advance. It uses shared nonrecursive
operators called by BinaryItem, Close, PlacementRole and Iter.
The direct proof import of the full modules is blocked by tla-ts 0.0.20
(`Expr.Anon: Recursive`). A later close witness is nonempty by the
close-row typing clause of PlacementRole and by the pinned C append.


The archived `FlightEmptyItemProof.tla` states `BinaryAppend`,
`CloseAppend`, `LaterClose` and `NextByte`. At the checked bounds, it is historical
evidence and supplies no every-size credit.

The mixed-word framing before the comma, installation of the stream
controller, FIFO, and progress to done are separate premises. This
does not relate stream items to FlightDefinitionPublication, whose
ID is instead a fresh definition slot. No all-order coverage or coverage change.

### B8: Bounded delivered items and terminal demand

Start after one stream has installed its controller and the root has
handed it to the reader. Use production webpack Node main at the React
pin, x or X with one iterator and stream ID 1. The server emits one or
two direct fresh native empty ArrayBuffers and then fulfills done with
undefined. The exact suffix is one or two copies of `1:A0,` followed
by `1:C\n` (9 or 14 bytes). The reader attaches one non-reentrant
fulfillment listener per call and makes exactly one call per item and
one for the terminal. This extends the B7 statement seam with the
controller's reserved-cell and retained-cell paths.

- TLA tree/l4/flight-wire/FlightEmptyItemDemand.tla#Frame
  checks the exact controller cell prefix and complete-row cursor
  after each slice. At a comma cut the item is not written. Once the
  next byte arrives, the item is written without consuming that byte.
  The terminal is written only at its newline.
- TLA tree/l4/flight-wire/FlightEmptyItemDemand.tla#Outcomes
  checks that settled calls are the common prefix of the demand and
  written ordinals. Each item resolves to a distinct empty native
  ArrayBuffer with done false, represented by its fresh ordinal.
  The last ordinal resolves to done true and undefined. A pending
  call can be woken by a write, and a late call reads a retained cell.
- TLA tree/l4/flight-wire/FlightEmptyItemDemand.tla#Completes
  checks that every required call eventually settles under weak
  fairness of producer emission, nonempty FIFO prefix delivery and
  the next demand call. This is conditional service, not a guarantee
  that React or its host supplies these schedules.

The model keeps a complete-row cursor, not the pinned parser's
intra-header cursor. While a row is partial, the received offset
represents its fixed-byte prefix. At completion the pinned A dispatch
uses the existing controller and the current byte remains available
to parse the next row. Consecutive A rows and A followed by C both use
that same byte-availability rule. The pinned controller writes at its
write index and increments once per row. A next call reads at its own
ordinal and reserves a pending cell if no write has reached it. Closing
fills or retains the terminal recipe, whose undefined decode has no
dependency. Observations are at completed Receive and Demand calls,
not inside synchronous callbacks.

Every legal model schedule interleaves the ordered emissions, any
nonempty contiguous FIFO delivery of already emitted bytes, and the
ordered next calls. A single slice may span multiple emitted rows.
Stutters are allowed. Safety is checked without fairness, so it includes
permanent producer, transport or demand stalls. This is a boundary
schedule space, not a claim that every schedule is reachable in a
particular Node host. Its independent run-level identity and completion
observations have no cutoff argument. B4 reduces a different local
property and B7 supplies only the local next-byte reduction.

The pinned correspondence probe captures actual server bytes, installs
the actual client controller with the unmodified prefix, then feeds the
suffix to the pinned Node client. It maps captured rows to Emit,
byte cuts to Receive and observed next calls to Demand. Actual
fulfillments supply the delivered prefix, with prototype, length,
fresh identity, done and undefined checked before normalization.
Native everystate conformance checks every observed boundary without
hidden steps. The probe deliberately captures before replay and tests
one slice, each two-slice split and all single-byte slices, each with
early, late and mixed demand. This is finite source correspondence,
not a verified source-to-model refinement over all host schedules.

<a id="b9"></a>
### B9: Route a producer empty row at the first successor byte

TLA tree/l4/flight-wire/TraceLengthFrame.tla#OwnerAgreement

Capture a record with an empty ArrayBuffer and a record whose async
generator yields one empty ArrayBuffer and returns. Require these exact
production words, with `\n` denoting one newline.

```text
1:A0,0:{"empty":"$1"}\n
1:x\n0:{"seq":"$1"}\n1:A0,1:C\n
```

Run stock and instrumented clients. Demand the root or the installed
iterator's first item before the comma. At the cut immediately after
the comma neither has settled. End there and the demand rejects with
a connection error. In a fresh run offer just the next byte. The empty
row dispatches without consuming that byte. For a definition the ID is
absent and the client installs a value. The root waits for its referring
row. For an item the ID is fulfilled and the controller takes the value
immediately. Finish the suffix and require the empty ArrayBuffer in the
correct place and a completed next read for the iterator.

The expected role comes from the authored record and exact wire word.
The probe records the branch taken inside `resolveBuffer` on the dispatch
pass. The [parser comparison](0175-flight-length-row-framing.explainer.md#b6)
checks the offsets and emitted row. B9 adds no claim about all placements,
arbitrary pending entries or B8's other demand schedules.

<a id="b10"></a>
### B10: Keep the live controller when shrinking a word

TLA tree/l4/flight-wire/TraceLengthProjection.tla#LiveRoute

Use the [LLP 0175 B7 pairs](0175-flight-length-row-framing.explainer.md#b7).
Record the actual resolveBuffer branch at each empty dispatch on
both sides. Require item after a retained x line, definition without
that line and no such branch on other passes. For the first unpadded
empty pair with a successor, removing the controller line preserves
the local state, offset and parser result at dispatch but exchanges
the item route for a definition. A parser-only projection cannot
preserve owner observations. No stock producer or public value is
claimed for these constructed inputs. B9 remains the producer check.

## Boundary contract

| Boundary | Input | Output or premise |
| --- | --- | --- |
| Server walk and stream progress | A successful run in the profile | Each empty binary row has one role and a later owner row (B2, B3) |
| Regular queue | Push order | Wire order of the regular rows. LLP 0146 B5 |
| Transport and framing | The produced word | Every byte arrives in nonempty slices. Premise. The empty row completes at the next byte (LLPs 0143 B6, 0175 B2) |
| Client chunk table | Completed rows | A definition fills a new entry. An item reaches the open stream controller (B2, B5) |

## Sources

- OBSERVED B10, `Source packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`.

- OBSERVED B9, `Source packages/react-client/src/ReactFlightClient.js:3789@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6566@f732f2ad70f3`
  queue a binary pair.
- `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5111@f732f2ad70f3`
  place a typed array in a walk.
- `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7812@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`
  end a task walk.
- `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4245@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`
  create outline and Blob tasks.
- `Source packages/react-server/src/ReactFlightServer.js:1872@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2735@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2074@f732f2ad70f3`
  open and progress streams.
- `Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`
  emit a stream item.
- `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`
  route a binary row to a new entry or a stream controller.
- `Source packages/react-client/src/ReactFlightClient.js:6274@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6312@f732f2ad70f3`
  complete an empty row at the next byte.

B8 additionally uses:

- `Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`
  for the retained or waiting item cell.
- `Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4171@f732f2ad70f3`
  for publishing and advancing the terminal cell.
- `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  for the next ordinal and pending cell.

## Invariants

- INV-EMPTY-DELIVERY-FRAME — TLA tree/l4/flight-wire/FlightEmptyItemDemand.tla#Frame
- INV-EMPTY-DELIVERY-CALLS — TLA tree/l4/flight-wire/FlightEmptyItemDemand.tla#Outcomes

These apply only to B8. B2 and B3 remain placement premises.

## Model

`FlightEmptyPlacement.tla` holds the live operators, the three
properties, `Universe` and `RealInit`. `W` is the regular queue in
push order. Flushes do not change it (LLP 0146 B5), so the model has
no wire cut. The field `own` is ghost. It records the owner of an
empty definition only.

`Universe` is the initial predicate of the check. Its states are not
all reachable. With `MaxNext = 3` and `MaxItems = 1`, `Bounded`
keeps states with `next > 3` or more than one item per stream out
of the search queue. Everystate 0.4.7 checks invariants on those
successors before applying the queue limit, so steps advancing the
counter past 3 or adding a second item are still checked. The check
has 147,354 distinct states and 1,149,762 generated states, and runs
in about 15 seconds on Everystate 0.4.7. A looser
bound that also expanded the successors did not finish in 180 s, and
was not needed by B4.

Scratch witness runs, not committed, show that the universe has an
empty stream item, an empty definition owned by a task, an empty
definition owned by a stream, and a drained state with an empty row.

The mutants in `tree/l4/flight-wire/empty-placement.mutants.mjs`
change only the live operators:

| Mutant | Fault | Property |
| --- | --- | --- |
| `empty-close-in-item-walk` | `done` is serviced during an item walk | `PlacementRole` |
| `empty-stream-id-reused` | A stream task does not advance the counter | `PlacementRole` |
| `empty-start-not-queued` | The start row is not queued | `PlacementRole` |
| `empty-close-keeps-open` | `done` leaves the stream open | `PlacementRole` |
| `empty-close-drops-row` | `done` queues no C row | `EmptyFollowed` |
| `empty-definition-after-walk` | A finished walk queues another pair | `EmptyFollowed` |
| `empty-model-row-jumps-queue` | A model row goes ahead of its walk's pairs | `EmptyFollowed` |
| `empty-drained-definition-after-walk` | As above, drained | `NoEofEmpty` |
| `empty-drained-close-drops-row` | As above, drained | `NoEofEmpty` |

For B8, the separate safety and liveness configurations use the same
unconstrained graph at each item count. The coverage script runs both
counts. The standard checker verifies the named controls at count two:

| Control | Expected violation |
| --- | --- |
| Dispatch at the comma without a trigger, steal the trigger byte, merge item identity or return null | Frame |
| Drop a pending wake or fail to return a retained result | Outcomes |
| Omit any one of producer, transport or demand weak fairness | Completes |

## Rulings

Pinned React build–source correspondence are unchanged. Cutoff argument governs B4. Historical proof policy is not used. No decoded convergence lift is
made. the surplus-read and late-pipe failures stay the two counted failures.

### Checked-bound ruling for B8

Resolve only direct empty ArrayBuffer item and undefined terminal
delivery with demand in the exact one-stream, one-reader, one- and
two-item B8 profiles and under the B8 schedule and service premises.
Retain both safety invariants, the completion property and all nine
controls. This ruling applies only at the audited finite bound. Exclude other
IDs and mixed rows, larger item counts, multiple handles or readers,
surplus calls, reentrant callbacks, byte streams, typed views, nonempty
buffers, definitions and ordinary own-slot placements, non-undefined
returns, failure, abort, EOF-dependent dispatch, DEV, and host write
backpressure or reachability. Root and start installation, native
buffers, stable bytes and FIFO are premises. This ruling does not
close row 52 or all-order coverage and does not modify the existing placement or
length-framing evidence.

## Verification and completion

At bd1b10d8245d, `pnpm flight length-projection` checks ten routed pairs. Swapping either route violates `LiveRoute`. These are R-129 observations.

Run `pnpm flight length-frame-source` on the current production pin
`bd1b10d8245d`. The in-memory probe and [runner](../scripts/flight/values/length-frame-source.mjs)
check 123,950 passes (1,747 distinct) across 10,240 decoder partitions
and the two producer words at the specified cuts. Changing the saved
length, dropping a retained window, suppressing dispatch and consuming
the successor each fail PassAgreement. Swapping either owner fails
OwnerAgreement. This trace check is separate from the archived runs below.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only l4/flight-wire/FlightEmptyPlacement.cfg
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

The first command runs the model and the nine mutants in about 20 s.
It is a partial check, not a `pnpm check` pass. Completion of the
matrix premise needs a checked link from the JavaScript to the
operators, the other configurations of B6, and the success and
transport premises.

The scoped B7 source check extracts fixed line ranges from React
`f732f2ad70f3`. Use the repository archive before the pin refresh
(`d5a96215^`) and a local React object store containing that commit.
From the archived repository root, run its original launcher:

```sh
pnpm exec node scripts/check-flight-empty-item-source.mjs "$local_react_checkout"
```

The same ranges select different statements at the newer pin.
The separate proof run remains historical beyond the checked profiles.


For B8, use the local pinned React build (with matching `built.sha`)
and everystate 0.4.7:

```sh
pnpm flight empty-demand
pnpm --config.verify-deps-before-run=false --offline check \
  --only l4/flight-wire/FlightEmptyItemDemand.cfg \
  --only l4/flight-wire/FlightEmptyItemDemand.alt.cfg
pnpm flight empty-demand-source --mode production -- <local-.react-dir> <everystate>
```

Each run exhausted its queue, including final liveness, in under a
second per configuration. The one-item graph had 236 generated, 51
distinct, depth 6. The two-item graph had 872 generated, 132 distinct,
depth 8. Coverage below is everystate distinct : generated per action.
No action in either scope was unreachable.

| Items | Init | Emit | Receive | Demand |
| --- | ---: | ---: | ---: | ---: |
| 1 | 1 : 1 | 2 : 21 | 14 : 180 | 34 : 34 |
| 2 | 1 : 1 | 3 : 72 | 29 : 700 | 99 : 99 |

All nine model controls produced the expected violation. The pinned
client and server probe passed 150 traces. The focused standard check
also passed the existing placement, length-run and length-step models
and their 22 controls. The B7 source slice and all four source controls
passed unchanged. No simulation was needed.
