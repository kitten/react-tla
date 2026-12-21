# Flight row completion and acyclic value composition

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node transport and client (Node webpack)

## Intent and status

**Coverage.** Only the cited finite profiles earn checked credit. See the
[scope of the source arguments](0099-flight-wire-value-eof.explainer.md#intent-and-status).

Use one completion interface for ordinary text and binary definitions,
direct values, and outlined constructor inputs. The source argument is
at `f732f2ad70f3334c7631b4cf7da413b0471521ea`. React 19.3.1 is a
black-box cross-check. This composes [LLP 0093](0093-flight-wire.explainer.md)
with the
[collection](0096-flight-wire-collections.explainer.md),
[binary](0097-flight-wire-binary.explainer.md),
[constructor](0098-flight-wire-constructors.explainer.md)
and [EOF](0099-flight-wire-value-eof.explainer.md) leaves inside a
successful acyclic fragment. It does not make all producer words or all
delivery orders members of that fragment.

## Behaviour

### B1: A frame produces one complete occurrence

An ordinary length row dispatches its declared byte window once. A
model row dispatches at its newline. A zero-length length row whose
comma is the last byte of a slice dispatches on the next nonempty input
without consuming that input's first byte. One transport slice can
complete several rows. A direct item needs no following model to supply
its value. The sequence still needs its own terminal.

TLA tree/l4/flight-wire/FlightRowCompletion.tla#Framed

### B2: The graph commits a value only after its prerequisites

Framing can retain input without publishing a semantic value. Commit
consumes a completed occurrence and the ready values of all required
writers. References use the published allocation, not an equal copy.
A constructor allocates at its destination, not at the address of the
input array it consumes.

TLA tree/l4/flight-wire/FlightRowCompletion.tla#Ready
TLA tree/l4/flight-wire/FlightRowCompletion.tla#Identity

### B3: Completed values persist and finite required work can drain

Given full admissible delivery, demand, successful external settlements
and service of enabled work, there is a unique normal result up to
renaming retained allocations. End does not supply a row, satisfy an
unpaid edge, or invalidate an already committed ordinary value.

TLA tree/l4/flight-wire/FlightRowCompletion.tla#Progress
TLA tree/l4/flight-wire/FlightRowCompletion.tla#Completes
TLA tree/l4/flight-wire/FlightRowCompletion.tla#Retained

<a id="b4"></a>
### B4: Check root readiness against completed row dependencies

TLA tree/l4/flight-wire/TraceValueArrival.tla#RowDependency

Compare ordered row IDs from the production parser at each write with
boundaries derived from the independently specified row bytes. Add one
successor byte for the empty definition. Use `FlightRowReady!CanCommit`
on the fixed graph. A direct root needs definition 1. The Map root
needs outline 1, which needs binary 2. Two passes over non-root inputs
suffice at this depth. A demand must publish the root exactly once when
ready, and the Map entry and the second field must share one Uint8Array.

For the captured Map, bytes precede outline and root. In a separate
decoder-only word, move the root first. An early read blocks until
the outline arrives, then resolves. In a second constructed word,
place the direct root before its binary definition. A subscriber to
the pending chunk remains blocked through the EOF observation. The
binary resolver replaces the pending chunk without waking its listener.
A first demand after EOF obtains the value from the installed entry.
This is a negative result for extending graph readiness to arbitrary
orders. It is not a producer counterexample or a nontermination proof.
Keep the installation premise of [LLP 0177](0177-flight-definition-publication.explainer.md).

## Boundary contract

| Boundary | Input | Output or premise |
|---|---|---|
| Producer | Authored immutable values and successful settlement | Legal ordered occurrences with a role and an immutable payload. A particular producer path must justify those roles and normal EOF. |
| Framer | In-order partition of that byte word | `Complete(occurrence, payload)` once. The occurrence key includes an ordinal for a reused sequence ID. |
| Revival | Completed occurrence, ready writer slots | `Ready(site, value)` once. A site is a logical destination, such as a row result, written own slot, or item ordinal. |
| Identity | Site, local allocation or reference | A fresh allocation per retained constructor site. Alias reads reuse their target's allocation. Compare allocation relations, not addresses between responses. |
| Consumer | Ready value and its own ordering and lifecycle premises | Value observation or enqueue. A stream handle, its items and its terminal are distinct observations. |

Map several sites to one row when a local revival produces them together.
Conversely, map several frames to one public sequence without identifying
the frames. Producer handle publication is not a dependency on the
eventual value of a handle stored as data. A strong read of a result is.
Do not infer graph edges by scanning every string that resembles a marker.
The graph is defined by local revival and destination writers, not by the
observed delivery or by a particular callback order.

## Sources

- OBSERVED B4, `Source packages/react-client/src/ReactFlightClient.js:1014@bd1b10d8245d`
  and `Source packages/react-client/src/ReactFlightClient.js:3789@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  allocate definitions. `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`
  emit text bytes and binary windows.
- `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`
  dispatches direct values when its argument still has the relevant native
  kind. The ordinary retry first performs the destructive model pass at
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`.
  `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`
  passes the object-stream task's item directly instead.
- `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`
  retains parser state. `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`
  dispatches binary tags or decodes the retained string fragments.
  `Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`
  chooses aligned reuse or copying.
- `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  install a value or pass it to a controller. The model path uses
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`.
- `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  selects an outline or waits for its target.
  `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`
  records the destination and dependency.
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  performs the later write.
  `Source packages/react-client/src/ReactFlightClient.js:3175@f732f2ad70f3`
  selects the constructor for its outline.
- `Source packages/react-client/src/ReactFlightClient.js:3980@f732f2ad70f3`
  orders object-stream effects behind the pending tail.
  `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`
  implements async iteration slots.
  `Source packages/react-client/src/ReactFlightClient.js:6324@f732f2ad70f3`
  treats byte enqueue differently from ordinary complete dispatch.
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  separates input from end.
  `Source packages/react-client/src/ReactFlightClient.js:6570@f732f2ad70f3`
  closes the response without advancing framing.

## Invariants

- INV-WIRE TLA tree/l4/flight-wire/FlightRowCompletion.tla#Framed
- INV-WIRE TLA tree/l4/flight-wire/FlightRowCompletion.tla#Ready
- INV-WIRE TLA tree/l4/flight-wire/FlightRowCompletion.tla#Identity
- INV-WIRE TLA tree/l4/flight-wire/FlightRowCompletion.tla#Progress
- INV-WIRE TLA tree/l4/flight-wire/FlightRowCompletion.tla#Retained

## Model

### Framing and routing refinement

Fix a complete benign byte word with representable parser IDs and lengths,
stable storage, successful native allocation, and no application or
diagnostic callback that mutates the input or published values. For text
require a Unicode scalar string on the raw UTF-8 path. JSON-escaped
inline strings use LLP 0099's separate code-unit argument.

Here representable means that every row ID and declared byte length
is a nonnegative integer in the parser's signed 32-bit range (LLP 0097).
For valid hexadecimal digits, write the mathematical prefix fold as
$p_0=0$, $p_{i+1}=16p_i+d_i$, with $0\le d_i\le15$. Prefixes are
nondecreasing, so if the final field value is at most $2^{31}-1$,
every prefix and every shifted term $16p_i$ is in range. At each digit
the four-bit shift is then exact, and combining the low digit bits adds
$d_i$ without overlap. The proposed induction tracks the exact saved value even when
a slice ends between digits. Explicit zero and the empty ID spelling
used for time origin both leave the accumulator at zero. Remaining
length decreases only by consumed bytes of that payload. No such
length is accumulated for a newline row. This is an applicability
condition on each whole word, including framing of semantically silent
rows. It is independent of successful producer drain.

Induct on consumed bytes and parser steps. ID and length state retain the
digit fold, and tag state selects length or newline. Payload buffering
retains exactly the consumed slices in order. For a length row each
partial step subtracts precisely the consumed byte count. For a newline
row the first delimiter closes the word and is skipped once. On full
dispatch the current slice supplies exactly the missing suffix, after
which reset starts the next occurrence. An empty payload may require
another loop iteration but consumes zero payload bytes. The following
nonempty input premise is necessary for a split at its comma. Streaming
UTF-8 decoding carries an unfinished code point across retained slices,
then the final slice flushes that decoder, so changing slice boundaries
does not change the text. Binary dispatch applies LLP 0097: ArrayBuffer
is copied into exact storage, views use aligned single-slice reuse or a
merged copy, and the observed native kind, size and ordered window do not
depend on the physical backing offset. Element interpretation requires
common endianness.

Installation is role-sensitive. A fresh outlined text or binary ID gets
an initialized entry. The source explanation uses definition installation before
any lookup that would create a live wait on that ID. Do **not** replace
this premise with a generic claim that text/buffer resolution wakes
previous listeners: those branches install a new chunk in the ID table.
The corresponding referring model uses the installed value. The same
decoder supplies a direct result if the target is a fresh ordinary ID,
and supplies a direct **item** when the ID already owns a stream
controller. The direct-item refinement is reachable here. No evidence
here makes an arbitrary ordinary root or Promise a direct ordinary
length-row producer, or establishes a normal EOF theorem for a final
direct empty value. In the replays, a same-ID stream terminal follows
the empty direct item and the referring model follows the empty outlined
definition. LLP 0099 describes that latter edge for its direct authored
Uint8Array root and Promise placements, not for every producer.

### Inductive graph composition

Fix a finite graph of the required sites, oriented from consumer to
writer. Require a unique writer for each required destination, no cycles,
and a fixed local operation at each site. Ordinary model input can arrive
before its model dependency. On the initialized path a lookup reads the
already committed slot. On the pending **model** path the handler records
the unfilled destination and updates it on successful wake. Publication
follows the last required write. Restrict paths to fixed data properties
on initialized objects, with no lazy cursor migration, shell reads or
effects. These are the premises under which the model initialization
steps refine a commit. EOF may precede demand when all required rows are
retained and no external service is needed. Successful model dispatch
is not a proof that all of those premises hold.

Assign each site the maximum length of a dependency path starting there.
At rank zero, framing and the local leaf rule determine its value and
allocation class. At higher rank, the proposed induction would use matching ordered arguments and incoming alias relations at lower ranks. The local operation preserves those arguments at their specified
destinations and either reuses an identity or creates the site's fresh
identity. Define normal form by this recursion, before any execution.
The proposed schedule comparison would relate each reachable commit to that normal form and use it to compare the decoded projections of two completing schedules. A duplicated commit, a read
through an unwritten destination or a constructor that fails its local
contract invalidates the argument. This is not a scheduling theorem
about reordering producer bytes.

For progress, after delivery and any required external operations, an
uncommitted required subgraph has a sink with ready prerequisites.
Service it and repeat. With finite delivery, monotone one-shot commits
and eventual service, this motivates the proposed drain of the
demanded closure beyond the configured profiles. Before delivery
and service the rank alone says nothing about when data arrives. Neither
the grammar nor the source explanation requires the caller to demand unrelated sites.

The local Map and Set rule is LLP 0096's prefix induction with preservation
and reflection of SameValueZero, including retained key/member allocations.
Blob consumes type and ordered parts and FormData appends ordered entries
including duplicate keys, as in LLP 0098. Use string-only FormData entries
for the full authored observation here. A synchronous built-in iterator
operates over its ready ordered outline, with fresh cursor state for the
constructor occurrence. The comparison is its single drain, not arbitrary
interleavings of aliases to a mutable cursor. Nest these local steps as
graph nodes rather than checking every outer constructor against every
possible child tag. The proposed cross-constructor identity relation requires both
selected slots resolve to the same established allocation. Repeating an
outline's constructor marker is not itself an identity certificate.

### Downstream consumers and remaining closure

| Consumer | Candidate correspondence | Missing premise |
|---|---|---|
| Object stream | Ready direct items and acyclic model items plug into LLP 0094's ordered tail and terminal rules. A direct enqueue still waits behind an earlier blocked item. | Extend producer/dispatcher coverage to mixed blocked item schedules, return-like metadata and broader legal placements. Current replay has direct items and a scalar model item, not every mixed tail. |
| Byte stream | Ordinary completed values can be separate dependencies of models that also retain a byte-stream handle. | Compose LLP 0094's byte-prefix and BYOB relation with its own controller state. A `b` slice is not an ordinary row commit. Need proof of cross-channel scheduling and terminal interactions. |
| Async iterator | The ordinary result certificate can supply an item or return model in LLP 0094's indexed-call rule. | Prove item/return dependency service for mixed generated sequences, queued calls and boundary terminal timing. A synchronous iterator outline does not prove this. |
| Client module / bound reference | Their already ready values could be prerequisites if supplied with stable allocation and readiness certificates. Ordinary model arguments use the same graph. | Prove preload/require success and binding, argument waits, and identity under the Node webpack manifest. The main wire's completion is insufficient. See LLP 0099's source inventory. |
| Debug sideband | LLP 0095's guarded independent diagnostics can be projected out where no required application slot depends on them. | Prove the guards for any new shared dependency and coordinate endpoint close and debug work. Main EOF does not discharge an independently served debug dependency. |

Next, certify more producer role/installation obligations (especially
direct result and final empty placements), then extend the ordered
consumers with their lifecycle premises. Treat cycles and lazy migration
using the writer-before-read and listener/debt arguments from LLP 0093, not a
topological induction through live shell slots. General legal delivery
and decoded convergence, module/reference/debug service, and final-tree
correspondence remain separate closure work.

### Bounded execution

The TLA fixture uses two token plans over five occurrences: text, binary,
constructor input, root and a direct item. One plan has a model dependency
arrive after the root frame. This is an abstract receive/commit case, not a
claim that a transport can permute bytes or put a fresh length definition
behind a live ordinary lookup. A symbolic value records constructor inputs,
identity and leaf width. It does not execute UTF-8, native constructors,
the React scheduler, controller tails, or an authored graph generator.

The cursor tests slice grouping and exact dispatch thresholds. Commit,
end, demand and observation can interleave. Positive progress is finite
(cursor, number of commits and one-shot bits strictly increase), making
weak fairness of the combined next relation sufficient in this fixture.
With explicit bounds the main profile uses width 2 and a slice cap of 1. Alt uses
width 5 and a cap of 4. The standalone zero profile uses width 0 and
removes the slice cap. Here a slice ending at the binary header leaves
the empty value undispatched. Advancing into the next row completes
the value. In either positive-width profile the plan with an early
root frame reaches a complete root blocked on its entries. After the
prerequisites arrive and commit, demand can observe the root before
`End`. `Retained` checks that an observed root stays in the ready set
across that transition and rejects loss of any committed row. Each legal
slice endpoint, available commit, end, demand and observation must be
selectable. Every step advances one operation. End requires the final
cursor, and only an actual demand permits observation. The readiness
interface in FlightRowReady takes a caller graph and a set of completed
sites. It uses neither cap nor cursor. Mutants check prefix dispatch,
early empty dispatch, ignored dependency, copied alias, erasure at EOF,
slice bounds and the ordering of end, demand and observation.
The normal-form oracle is separate from the transition's selected inputs.

## Rulings

Earlier assumptions and standing rulings are unchanged. Backing-buffer projection continues to distinguish
the view's byte window and identity from backing placement. Neither ordinary-record projection
nor R-087 licenses another identity or field loss. No new equivalence
waiver is used for File name or lastModified. Decoded convergence governs the separate final-tree implication.

## Verification and completion

Run `pnpm flight value-arrival` at `bd1b10d8245d`. Each of 82 combinations
of word, stopping point and demand time runs on the stock and instrumented
clients. Both must agree on root status, demand count and outcome.
The runner ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/values/value-arrival.mjs`) checks 431 samples
and compares 89 distinct loop passes to [Iter](0175-flight-length-row-framing.explainer.md#b6).
Early publication, duplicate notification, dispatch at the empty comma
and early fulfillment of the blocked read violate RowDependency. Mistaking
either failure cause for the other violates TerminalOutcome. R-129 covers
these observations only.

### Earlier checks

Run the standalone checker and harness only:

```sh
pnpm flight row-completion -- "$report_dir"
NODE_ENV=development pnpm exec node harness/flight/flight-row-completion.mjs pin
NODE_ENV=production pnpm exec node harness/flight/flight-row-completion.mjs pin
NODE_ENV=development pnpm exec node harness/flight/flight-row-completion.mjs release
NODE_ENV=production pnpm exec node harness/flight/flight-row-completion.mjs release
```

The model checker runs main and alt and the mutant in
`tree/l4/flight-wire/row-completion.mutants.mjs`. It drops weak fairness
in alt and violates `Completes`. The standalone checker has no fairness
control.

The complete captures compare both settlement orders, three in-order
partitions and live versus first demand after EOF, against separately
authored native values. They check shared DataView allocation through
Map and Set, distinction of equal-window views, large text across UTF-8
cuts, Blob bytes and type, duplicate FormData keys, and an ordered
synchronous iterator. In every live replay a cut at the mixed result's
model newline checks that its Promise remains unfulfilled until the
outstanding Blob outline is delivered. Direct stream items include UTF-8 and empty text,
ArrayBuffer, Uint16Array, DataView and empty Uint8Array, with a captured
same-ID terminal. The replays never manufacture, truncate or permute
protocol bytes.

Prior normal EOF evidence (LLP 0099 follow-up) covers 208 schedules and
six mutants, at the Node Writable boundary only. Its SHA256SUMS digest
is `a94055bb684c023a605b23bbfa1c1e8c7ff6acea93c9a457224d6d87e7b02d71`.
The composition does not extend that producer-boundary audit to other
sinks, interrupted input or general producer terminal states.
