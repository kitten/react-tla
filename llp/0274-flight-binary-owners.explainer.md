# Positive native definitions in an ordinary root and an async return outline

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, matrix row 52, pinned webpack Node main production

## Intent and status

Extend LLP 0242 at base `43f4d8a` with a joint positive author that crosses
the ordinary record walk and the successful explicit async-return outline.
Use the same nonempty bytes, width, fixed backing and authored offset as
LLP 0242 B1 for each of its 13 kinds.

## Behaviour

### B1: Allocate by owner and publish before the first definition reference

Author exactly `{ a, b, again: a, seq }` in field order. Allocate `a` and
`b` separately with the same window. The iterable `seq` is distinct from
its iterator. The iterator has no yields and returns a third fresh
window of the same kind and bytes. The public capture holds that return
until the initial root prefix reaches the sink.

| Allocation order | Producer owner | First publication and references |
| --- | --- | --- |
| 0 | Root task | Root model at 0. The alias marker `$0:a` reads the earlier field of this same recipe during initialization. |
| 1 | Definition for field `a` | Binary row at 1, before the root recipe's `$1`. |
| 2 | Definition for field `b` | Binary row at 2, before the root recipe's `$2`. |
| 3 | Sequence task | `3:X\n` before the root recipe's `$3`. The terminal later reuses this ID. |
| 4 | Explicit return outline task | Task registered before the return definition is allocated. Its referring model `4:"$5"\n` follows the definition. |
| 5 | Fresh definition for the return | Binary row at 5, before the outline recipe's `$5`. The terminal `3:C"$4"\n` follows the outline recipe. |

The ordinary walk assigns the two fields producer homes `$0:a` and
`$0:b` before constructor dispatch. The fresh definition allocator
advances the shared counter and queues each header/payload pair before
returning the by-value marker. Repeated `a` uses its registered path.
The done reaction calls the outline writer, which creates a
noncontextual task and immediately retries it. Its own-root dedupe hit
allows rendering the native value, which allocates the separate
definition before the outline model is queued. Only then does the done
reaction queue `C`.

For each kind with tag `K` and byte width `w`, this gives the seven
rows below, with raw bytes after each binary comma. The word has
`82 + 3*w` bytes and highest wire ID 5.

```text
1:Kw,<payload>
2:Kw,<payload>
3:X
0:{"a":"$1","b":"$2","again":"$0:a","seq":"$3"}
5:Kw,<payload>
4:"$5"
3:C"$4"
```

TLA tree/l4/flight-wire/FlightBinaryOwners.tla#OwnerOrder

### B2: Receive definitions at their payload ends

Receipt has arbitrary nonempty FIFO cuts in the published prefix. Each
binary value is installed at its last payload byte. The sequence start
is available at its newline. When root initialization reads `$1` and
`$2`, those definition IDs already hold initialized native values.
When the sequence terminal causes initialization of the outline through
`$4`, the outline recipe has arrived and its `$5` reads an initialized
definition. A partial recipe can reach a cut without causing a lookup.

An early public root listener can wait on chunk 0. An early
`next()` can reserve the sequence controller's first indexed result
cell. The cell is allocated by stream-local index outside the response's
wire-ID lookup. It is resolved by the terminal at handle 3. These are
the possible pre-install pending owners in this envelope. In particular
the outline's producer reservation at 4 does not preallocate a client
chunk at 5. The first demand that traverses the outline follows its
model row. The root's same-recipe path reads the root's existing
initialization at field `a`, which already read definition 1. No
pending binary lookup is required.

TLA tree/l4/flight-wire/FlightBinaryOwners.tla#Receipt

### B3: Service the root and terminal owners

One root demand sees the fields, native prototypes and visible byte
windows from B1, with `a === again` and `a !== b`. One `next()`
after root fulfillment sees `{done: true, value: <return window>}`.
The returned native value has the same type and bytes and a distinct
identity from both root values. Receipt through the return definition
or outline alone leaves an early caller pending. The terminal newline
provides the result. Root and terminal remain available after normal EOF.

TLA tree/l4/flight-wire/FlightBinaryOwners.tla#Service

### B4: Complete under fair service

Weak fairness of publication, FIFO receipt, root and continuing
sequence demand, and EOF gives both observations and normal close.
The safety graph admits prefixes without demand or close. Normal close
requires receipt of the complete word and can precede either demand.

TLA tree/l4/flight-wire/FlightBinaryOwners.tla#Completes

### B5: Observe the public producer and decoder

Prose-only. Through the stamped production `renderToPipeableStream`,
capture the exact first four rows while the authored gate holds, then
compare the full bytes after release with B1. Replay only those captured
bytes through `createFromNodeStream` on fresh owned chunks using
joined receipt, every single cut, one-byte receipt and cuts at every
header comma and row end. For each partition attach root demand early,
after receipt, or after EOF. Once the root is available, demand
`next()` once. Check actual callbacks at each boundary, with a WeakMap
tracking identity across the root fields and terminal value. Require
zero hidden model steps.

## Boundary contract

The writer model releases one complete logical row per publication step.
Outline reservation is represented with publication of the return
definition. Its earlier source allocation happens in the same
synchronous outline retry. The model represents installed definition
roles at receipt boundaries and compares public observations rather
than reading the decoder's private slots. Model fairness assumes
healthy continuing service. The capture gate tests one producer
schedule. The replays vary FIFO cuts and demand over its authentic word.

## Sources

- LLP 0093's Q18 constructor inventory, LLP 0097 B1 and LLP 0242 B1
  give the constructor tags, aligned window premises and authored bytes.
- `Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5111@f732f2ad70f3`
  cover producer path registration and native dispatch.
  `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`
  cover fresh IDs and byte-window publication.
- `Source packages/react-server/src/ReactFlightServer.js:3505@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5039@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`
  cover task registration, own-root handling and the outlined terminal.
- `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2705@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  distinguish chunk lookup, model resolution, path reads and definition install.
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4216@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`
  cover the separately indexed sequence cells and local terminal.

## Invariants

- INV-BINARY-OWNER-ORDER — TLA tree/l4/flight-wire/FlightBinaryOwners.tla#OwnerOrder
- INV-BINARY-OWNER-RECEIPT — TLA tree/l4/flight-wire/FlightBinaryOwners.tla#Receipt
- INV-BINARY-OWNER-SERVICE — TLA tree/l4/flight-wire/FlightBinaryOwners.tla#Service

## Model

The graph checks allocation order, by-ID recipe prerequisites, the
unique sequence start/terminal ID reuse and separation of pending reader
owners from definition roles. Receipt checks the byte positions where
definitions enter the available set. Public observation checks the
result of address lookup with native kind, exact bytes and identity.
Registered controls advance a return reference ahead of its definition,
reuse the outline ID, reserve a definition instead of a result cell,
install at the comma, settle at the outline, omit the terminal wake,
and remove fairness of continued sequence demand.

## Rulings

**Proposed finite [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) credit for the 13 joint positive authors in
B1–B5.** This adds the explicitly outlined successful async return to
LLP 0242's positive root and direct strong-Promise placements.
Row-wide reservation credit remains open. The remaining obligation is
to match every enabled pre-install name or reservation to its writer
and client owner. This envelope accounts for the root, same-recipe
path, sequence handle and cell, and explicit return outline. LLP 0242
also accounts for the exact single strong-Promise result task.

The remaining owner routes include cross-recipe and nested path
references to values whose producer home was registered in a
different walk, other carrier and constructor-input outlines and
their dependent readers, other Promise/task retry schedules, and
lazy, weak/status and ancillary lookup routes where enabled. Each
needs evidence that its reads target a separate owner or occur after
the corresponding definition install. A lookup holding the actual
fresh definition ID before install would require its own discharge
argument. The pinned binary dispatch can replace a pending map entry,
whereas model resolution services the existing model slot.

Mixed kinds, wider windows, additional items, return shapes and
readers, and backpressure lie outside the bounded evidence. Ordinary
empty definitions remain outside this positive family. The existing
direct empty iterator item evidence has a separate successor-input
premise. There is no Q60 reduction.

## Verification and completion

Use lock-matched stamped React artifacts and native everystate 0.4.7.

```sh
pnpm --config.verify-deps-before-run=false --offline check \
  --only FlightBinaryOwners --only l4/flight-wire/FlightBinaryOwners.alt.cfg \
  --timings --workers 1
pnpm flight binary-owners --mode production -- \
  <stamped-.react-dir> <native-everystate>
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

Both focused configurations exhausted 10,519 distinct states from
381,601 generated states each. The checker caught all seven registered
faults by their intended properties. The public adapter conformed with
zero hidden steps across 3,681 replays for the 13 kinds. LLP reference
and pairing checks passed.
