# Flight production synchronous self-iterator drain

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

At React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, the proposed
correspondence maps an authored synchronous self-iterator through
production, framing and retained decoding. The mixed replay in
[LLP 0100](0100-flight-row-completion.explainer.md) observes an ordered
synchronous drain. The source explanation describes the proposed certificate for finite
admitted lists, including sharing across yields and the outer model.
[LLP 0240](0240-flight-sync-iterable-row-bound.explainer.md#rulings)
records checked credit for exact authors. The every-size extension
remains open.

## Behaviour

### B1: Snapshot the yields once, not the return

Prose-only. At the first ordinary field visit the containing task is
registered. The ordinary object walk registers the iterator's parent
path **before** checking the iteration protocol. Neither a previous
dedupe hit nor an earlier special-value branch is reached at this first
visit in the admitted family. The server obtains the sync iterator
method and calls it with the value as receiver. Equality with that
receiver selects `serializeIterator`, not the distinct-iterable fragment
branch. The serializer calls `Array.from(iterator)`; the built-in calls
the same self method again, obtains the next method, and consumes it in
order. There are two server self-method calls and exactly n+1 next
calls for n yields, including n=0. Each not-done result contributes its
value and the first done result contributes nothing. In particular
Array.from does not read that result's value when done is true. It does
not recursively render any yield while calling next. The array contains
the original references in their authored positions. The synchronous
return value is not encoded even if non-undefined. If that object
independently occurs in a yield or ordinary field, that other occurrence
is still serialized normally.

### B2: Materialize the outline without moving the iterator home

Prose-only. `outlineModel` allocates and synchronously retries a fresh
unkeyed task for the ordinary dense snapshot. With root ID 0 its ID is
1 in this placement. The task registers the snapshot at its own ID and
uses the model-root exception to emit the array, not a reference to
itself. The unkeyed array branch keeps its indices. The ordinary walk
extends that address at each first visit and stops at previously
registered identities. Thus a first materialization at index j can be
read later as an ordinary path into ID 1, including from the root tail.
This is not a unit per next call, a stream controller, or a binary or
text direct item at the iterator ID. The whole array emits one ordinary
newline model, after all its auxiliary leaf definitions and before the
root model.

The marker returned to the containing field is `$i1`. Only the fresh
snapshot was registered by the outline task. The original iterator
keeps its first field's ordinary address, here `$0:sequence`. If the
root has a later direct field with the same iterator, its dedupe hit
returns that by-value path, not a second `$i1`. It does not enumerate
again. The two markers have different jobs. One constructs a cursor
from the outline, the other reads the cursor from its destination.
Neither makes the cursor the value stored at outline ID 1.

### B3: Certify each produced word from the authored walk

Prose-only. Count binary identities B and eligible long-text slots L
as in [LLP 0107](0107-flight-ordinary-certificate.explainer.md), adding
the synthetic indices keyed by yield ordinal. Use the reachable
ordinary graph and the fixed yield list, excluding the iterator's
private state and the done result. Count each shared container's own
slots once. Binary first visits are addressable, so each spends one B
token. Long text spends one L token per actually materialized slot
(at least 1024 UTF-16 units). Two indices with equal long text are
two slots, but an alias to a record does not walk its fields again.
The proposed ordered-walk invariant counts one outline reservation,
one root reservation and one reservation per emitted definition.
The selected paths motivate the absence of other reservation sources.
If A = 1 + |B| + |L|, then every ID is at most A. The total main
`pendingChunks` charge over production is 2 + 2(|B| + |L|). The two
model tasks each cost one and each leaf definition costs its reserved
body unit plus one header unit. No charge comes from a return, a
client call, or EOF. Regular flushing debits one per model and two per
atomic header/body pair. Under full successful flush service there is
no residual unit, with no need to infer completeness from EOF.

Require A and each exact binary window or UTF-8 definition length to
be at most 2^31−1. These are parser field representability conditions,
not a bound on model row size or the number of transport slices.
Use immutable aligned binary windows and well-formed outlined text
under the leaf premises in LLP 0107. All rows are on the regular
FIFO. Its occurrence word is the outline definitions, the outline
model, the root-tail definitions and the root model, in that order.
Each definition group follows its own materialization order. The
outline precedes the root even though the root reserved its ID first. JSON models have a terminating newline. The referring
model supplies later nonempty bytes for each zero-byte binary body,
so the parser can dispatch it even with a cut immediately after
its comma. An empty yield list itself produces the nonempty model
`1:[]` with newline. The proposed transfer would use LLP 0100's framing argument to keep
root dispatch after the definitions and to require successor input
for an empty body on the byte-input path. This does not cover arbitrary splits
through the client's string parser.

### B4: Install inputs and publish one retained destination

Prose-only. Before root initialization can look up `$i1`, binary and
text definitions used by ID 1 are installed at their own IDs and the
array model is installed as a resolved recipe. The fresh-ID branches
of resolveText and resolveBuffer store initialized chunks, whereas
resolveModel stores the outline recipe without running its mapper.
No earlier model, user
lookup or handle names a fresh definition or the outline before its
installation. Root demand is different. An early subscription can
already own a pending root chunk, which the ordinary root row resolves
in place. A late subscription instead sees the retained root recipe
or initialized root. Neither route supplies an incomplete snapshot.

The client `i` branch asks `getOutlinedModel` to initialize the recipe
if needed and map its value with `extractIterator`. Rank auxiliary
definitions before the outline and the outline before the root for
foreign reads. The outline has no reference into the enclosing
model. Ordinary local aliases in it are only backward reads of
materialized identities, as in LLP 0107's local patch lemma. In
particular the ready home is the inline shell or already installed
binary value, not a patched placeholder. When the parser finishes
the row, the handler owns that row's chunk, so the direct same-chunk
check releases those references. Each patch writes its own slot
and decrements one debt. No patch depends on a patched source slot.
These are local decode patches for acyclic authored writers, not a
foreign blocked-cycle grant.

At the initialized outline, `extractIterator` invokes the native
array iterator factory. Root revival stores the returned cursor in
`sequence` before it visits later fields. A direct iterator alias
in the root uses the same local patch mechanism just described.
At completion the ready own slot is already the native cursor,
not its marker, and ordinary by-value mapping assigns that exact
reference without calling the factory. No alias path traverses the
cursor. Root paths into the outline instead read its already
initialized own slots. The proposed initialization correspondence requires no foreign debt
for these two rows, one factory call for the defining marker and
retention of that cursor for later observations and alias reads.

The close sweep neither discards resolved model recipes nor overwrites
initialized ordinary values with null controller reason. There is
no iterable controller on these entries. With retained response
or published root, all required inputs survive normal end. Once root
observes successfully, no future transport dispatch is needed for
the drain. Conversely receipt or EOF without root service and actual
next calls is not a completed observation.

### B5: Compare observations after actual complete drains

Prose-only. From the newly constructed cursor at index zero, after
k successful not-done reads, the observed prefix is exactly the
revived array's positions 0 through k−1, in order. The native iterator
increments the cursor once per such call and returns the stored
reference or scalar from that index. The next call at k=n observes
done with undefined value. This terminal is generated by exhausting
the local array, not by forwarding the producer's return or
interpreting a C row. If a second root field aliases the cursor it
does not have a second index. Using that alias does not restart the
drain.

For each ordinary authored allocation associate the unique decoded
object of its first materialization. Inline shells, distinct native
binary definitions and the one iterator construction produce distinct
objects, even at equal contents; aliases copy those references.
For alias reflection, no first materialization of a distinct
authored identity can take the reuse branch, which tests the actual
server object key. No admitted allocation mapper interns by contents.
The proposed reduction follows the slot walk and then the drain
prefix. Its reference comparison would associate each visible read
with its authored home, including repeated yields, nested positions
and ordinary root fields. The target alias partition is equality
of authored identities. Scalar
data, field presence and binary windows follow the ordinary
projection in LLP 0107. The private snapshot, next-result wrappers
and native backing placement are not authored value sites.

For example, let a and b be distinct equal-content records. Yield
a, b, a and then return a separate value. Put the same iterator and
a in later root fields. The first outline slots allocate distinct
shells, the third refers to the first, and the outer fields refer
to the cursor home and the first outline slot respectively. The comparison target has the first and third results sharing with
the outer a, the first and second results distinct, and then
done/undefined. B6 supplies the exact replay profile for this shape.

For the same author, pair the home objects by authored identity,
not cross-response JS equality. The proposed comparison requires
complete early and late drains to agree in order and alias partition.
Current checked credit is the exact B6 profile set. Early means root can be subscribed before
receipt and the drain can run on publication before EOF. Late
includes first root subscription and first drain after normal EOF.
This does not equate elapsed time, read counts of unrelated consumers
or a partly consumed cursor with a newly published one.

### B6: Exhaust the finite synchronous iterator pair

Check six exact webpack Node production authors in the
[profile fixtures](../scripts/flight/iterators/fixtures/sync-iterable-profiles.mjs), three
for each branch. Both have a later direct alias of `sequence`, discard
a nonempty synchronous return, and cover the empty list, the list
`[undefined, -0, "$é"]`, and the list `[a, b, a]` with distinct
equal-content records. The self author has a later field for `a`.
The distinct author of [LLP 0132](0132-flight-sync-distinct-iterable.explainer.md)
has earlier homes for both records. The self outline and root row
sizes in bytes, including LF, are (5, 43), (30, 43) and (27, 54).
The distinct root-only rows are 40, 65 and 84 bytes.

- TLA tree/l4/flight-wire/FlightSyncIterable.tla#Wire checks the branch's
  writer inventory, the ordered snapshot through first done without its
  return, and the exact recipe installations for each received prefix.
- TLA tree/l4/flight-wire/FlightSyncIterable.tla#Publication requires the
  complete input recipes and root demand before the single retained
  cursor or dense array and its alias become observable.
- TLA tree/l4/flight-wire/FlightSyncIterable.tla#Observation compares
  actual read steps in the model with the authored trace. It checks
  order, identity preservation and reflection, and `done/undefined`.
  The self alias remains exhausted on a further read. The distinct
  array supports a fresh complete drain through its alias.
- TLA tree/l4/flight-wire/FlightSyncIterable.tla#Completes requires normal
  EOF and both designated observations under weakly fair service.

<a id="b7"></a>
### B7: Consume one synchronous cursor through three paths

TLA tree/l4/flight-wire/TraceSyncDrains.tla#SelfCursor

At bd1b10d8245d choose 0, 1, 2, 3, 4, 7 or 16 yields from repetitions
of a, undefined, b, a. The prefix owns a and b as separate records
with x equal to one. Follow the iterator with a nested alias and a
direct alias. The two iteration method calls on the source return
the iterator itself. Require one more next call than yields and
trap an attempted read of the terminal value. In the immediate
pipe case no calls precede pipe. In the delayed case all calls do.

Check the entire outline and root bytes. Deliver one byte per write
and demand before receipt or after EOF. Advance once through the
first path. Draining the nested alias must consume the rest of that
same cursor. Both the first path and the direct alias now give no
more values. Compare a and b by identity with the decoded prefix.
Other yield patterns and layouts remain open.

## Boundary contract

Use the main-only nonprofiling production configuration, ordinary
path and value restrictions, binary ownership and successful service
premises of LLP 0107. No ledgers, diagnostics, tee, registration,
custom serialization or contextual work. Take a fresh ordinary root
whose first enumerated field is `sequence`, with one fresh synchronous
self-iterator. Use a stable standard synchronous generator or an ordinary custom
noncallable object that reaches the same branch. For the latter,
require a callable native `Symbol.iterator` returning the object
itself, with a stable synchronous next protocol and no earlier
special-value dispatch. A callable iterator object is not covered,
nor is a legacy-only iterator method sufficient for the
Array.from step. Use native Array.from and unmodified relevant
intrinsics in both realms.
No external enumeration, observable protocol side effects beyond the
private cursor, mutations, reentry or concurrent consumers. In
particular the successful next sequence, including the first done
step, is independent of transport and reader demand.

The fixed yields and ordinary root tail are plain records, dense
arrays and ordinary scalar/binary leaves from LLP 0107. There are no
Promises, other constructors or iterators within those values. The
root tail may additionally contain direct aliases of the iterator.
Ordinary values form a finite acyclic graph, with no edge into the
root or iterator. The first-root-field restriction ensures yields
cannot refer into the still-open root. Safe own keys ensure a first
object visit extends a registered path. The source explanation does not assume
nonaddressable positions dedupe, or that a writer into an open
outline can be read. No lazy, cyclic, canceled or failed writer,
stopped lane, partial/resumed response or malformed input is
covered.

Require representable native arrays (n ≤ 2^32−1 and the same
length bound for each dense input array) and successful allocation
and execution for snapshot, serializer and decoder, including
stack, strings, buffers and native iteration storage. Numeric
wire bounds alone do not guarantee those resources. Use eventual
successful FIFO flush and receipt, normal end, a retained non-partial
response or retained published root as appropriate, successful root
subscription and a single serial actual drain through first done.
Require non-reentrant producer and parser dispatch. No proof of
arbitrary consumer program termination is used.

## Sources

- OBSERVED B7, `Source packages/react-server/src/ReactFlightServer.js:4429@bd1b10d8245d`.
- OBSERVED B7, `Source packages/react-client/src/ReactFlightClient.js:2969@bd1b10d8245d`.

- Method selection, path registration, outline retry and snapshot
  follow `Source packages/shared/ReactSymbols.js:57@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5001@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5168@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4425@f732f2ad70f3`.
- Task charge, registration, model emission and FIFO debit are
  `Source packages/react-server/src/ReactFlightServer.js:3505@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`.
  Leaf headers and model framing are in the same file at 6208–6218
  and 6518–6606.
- The client model install and iterator mapping are at
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3216@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2969@f732f2ad70f3`.
  Node byte input is
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`.
  LLP 0107 supplies the ordinary revival and same-row patch audit.
  The close sweep is at
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`.

## Invariants

In the fixed B6 self-iterator profiles the checker tracks one
snapshot outline, one retained constructor destination, and the
visible reference homes and drain order. Wider source correspondence
remains open.

- INV-SYNC-ITERABLE-WIRE TLA tree/l4/flight-wire/FlightSyncIterable.tla#Wire
- INV-SYNC-ITERABLE-PUBLICATION TLA tree/l4/flight-wire/FlightSyncIterable.tla#Publication
- INV-SYNC-ITERABLE-OBSERVATION TLA tree/l4/flight-wire/FlightSyncIterable.tla#Observation

## Model

The ordered slot walk, queue accounting, row-rank and local patch
argument, and cursor induction in B1–B5 are source evidence. B6 exhausts
the six fixed words under normal, no-pressure FIFO service. The model
splits synchronous snapshot steps for accounting but exposes no
output until the whole snapshot is collected. The outline and root of
a self author are staged in order in one producer job. The distinct
author stages only its root. No producer yield or client read starts
another job.

Each receive advances to any later byte offset in the staged FIFO word.
Row installation is atomic at the LF boundary by the byte-input
framing argument of B3 and LLP 0100, not by modeling byte parser
internals. The decoder maps the fixed recipes to symbolic home
identities, not actual JS allocations. Separate demand, revival,
reads and EOF permit early service, retained roots, and post-EOF
reads. Every nonstuttering transition consumes one of finitely many
steps or advances an irreversible frontier. Weak fairness of their
union rules out stopping at a nonterminal state with enabled work.
This is a meaningful finite bound, not a cutoff. No claim extends
the exhaustive result to other graphs, leaf definitions, protocol
hooks, failed or unbounded authors, configuration variants, or
renderer work.

## Rulings

Finite verification records the six exact [B6 profiles](0131-flight-sync-self-iterator.explainer.md#b6-exhaust-the-finite-synchronous-iterator-pair)
only. Both broader producer rows stay open.

Surplus-read failure remains a counted FAIL with its exact allowance. All-order coverage still has no qualified
pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight sync-drains` checks 28 self deliveries. Restart, duplicate and delayed-enumeration controls violate `SelfCursor`. These are R-129 observations.

The source audit uses exact committed inputs, scoped blobs from the
React pin and static LLP reference and pairing checks. See the
[coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix)
for the remaining producer, decoder and renderer obligations.


The B6 counts and public Node traces are archived evidence at
React `f732f2ad70f3`. Use the repository tree at `d5a96215^`,
before the pin refresh. From that tree, run the original launchers
with a new report directory and the matching stamped React artifacts:

```sh
pnpm exec node scripts/check-flight-sync-iterable.mjs "$report_dir"
NODE_ENV=production pnpm exec node scripts/check-flight-sync-iterable-source.mjs "$react_artifacts"
```

Everystate 0.4.7 generated 28,283 states, with 986 distinct and none
left on the queue. Eleven mutations violate the designated safety or
liveness properties. Nine reachability controls cover producer staging
before pipe, outline retention with pending root demand, partial root
receipt after the outline, and early drain, late root and late drain
for each branch.

The stamped production public Node server and client matched both
the exact byte words and independent observations in 72 sampled
replays. Both immediate and deferred pipe verify server enumeration
counts; whole-word, selected split and bytewise replay exercise early
drain, late subscription and late drain. The self replays also split
at and across the outline boundary. The samples do not exhaust React
execution. The bundle stamp is the pin above. Server SHA-256 is
`4efafce0e79b820c42df284119c95118f525ee57735ddfdcdd34d0b8fd2cf5dc`
and client SHA-256 is
`a0293199f0e02edb1d37e621518cfdad1a90bf83a6521d3c9a4b54ebb5c5b076`.
