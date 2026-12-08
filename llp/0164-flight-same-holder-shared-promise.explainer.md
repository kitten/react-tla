# Same-holder shared native Promises of fresh trees

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

[LLP 0159](0159-flight-blob-root-fields.explainer.md) B19 admits exact
native Promises in fresh trees, each at one position. Its B29 names a
shared Promise as open, with its own alias certificate as the first
missing premise.

The existing shared-Promise results are for other inputs.
[LLP 0107](0107-flight-ordinary-certificate.explainer.md) B1 states
the Promise handle identity for its ordinary inputs, and
[LLP 0112](0112-flight-ordinary-end-to-end.explainer.md) B8 proves one
fixed author, the root `[p, p]`. They do not cover a Promise of a
fresh tree of LLP 0159 B19, which no walk of the base input reaches
(LLP 0159 B19 item 6). This LLP gives a separate proof for that fresh
case. It uses LLP 0107 B1 only to state the observation (B7).

This LLP proves, at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`,
a narrow class `MRQ`: a successful exact native Promise of the trees
of `MRF` at several nested slots of one holder. B1 fixes the class. B2
gives the server walk: one task and one value reaction at the first
visit, and the same `$@` reference at each later visit. B3 gives the
ledger flag: a buffered dirty-reference set on the unit of the holder.
B4 gives tokens, IDs, debt, order and framing. B5 gives the client
decode under every admitted cut. B6 gives delivery per registration.
B7 gives the observation and completed agreement. B8 keeps
reachability and liveness apart. B9 gives the limits.

This is a source proof in prose for every finite input of `MRQ`. It
advances Q62 coverage for `MRQ` only. The Q62 coverage requirement is
still unmet. This LLP gives no qualified pass, no Q60 cutoff and no
final-tree lift (Q61).

## Behaviour

### B1: Fix the class

Prose-only. Use the grammar, the positions, the holders and the walks
W1–W4 of LLP 0159 B19 and B29. Let `MRQ` be `MRF` of LLP 0159 B19 with
one change to its item 6. A Promise node `P` of a tree can occur at
`m ≥ 2` positions. Call `P` a **shared Promise**. Every record, array,
Blob, Map and Set, and every other Promise, keeps one position, as in
item 6. An input can have any finite number of shared Promises. In
addition:

1. **One holder.** All positions of `P` have one holder `H`: the root
   task 0, a Promise task `q′` or a list task `L`. Each position is a
   nested slot: a field of `R`, a record key, an array index, a Map
   value or a Set member. No position of `P` is the result of a
   Promise (LLP 0159 B19 item 4).
2. **Acyclic.** The authored graph, with an edge from each parent to
   the node at each of its positions, is finite and acyclic. So `P` is
   not below its own result.
3. **Exact, fresh and successful.** `P` satisfies LLP 0159 B19 item 4:
   an exact native Promise of the request realm, with no own property
   before its first visit and unmodified built-ins. It fulfills with a
   value of the grammar that is not a thenable, and it does not
   reject. No authored code changes `P` or reads its fields.
4. **Relaxation.** The parts of item 6 that `MRQ` relaxes are only
   these: `P` has `m` positions, and `P`, its result and the nodes
   below that result are reachable through each position of `P`. The
   other parts stay. Each node is fresh. No node is reachable from the
   base input, an outcome of a handle, a key or a hint argument.

**Scope.** `P` can be at two fields of `R`, at two indices of one
array, at two keys of one record, as the value of two keys of one Map,
as a Set member and below another member of the same Set, or at two
slots of the tree of a Promise result. A native Set cannot hold one
object twice. Positions of `P` in two holders are outside `MRQ`: for
example a root field and a Promise result tree, or the lists of two
collections, or a list and its holder. Shared records, arrays, Maps,
Sets and Blobs (LLP 0159 B29–B33) are not in `MRQ`. Each task of the
new work has a `null` key path and a false implicit slot (LLP 0159
B19). The class has no element, lazy value, server component, hint,
abort or authored ledger use (LLP 0159 B1 item 6).

### B2: The server walk of a shared Promise

Prose-only. Take a shared Promise `P` with the holder `H`.

**First home.** Each node other than `P` has one position, so the walk
of `H` (W1 for 0, W2 for `q′`, W3 for `L`) visits each slot of each
inline node once. It visits each position of `P` once, in its walk
order. The first of these positions is the **first home** of `P`. The
input fixes it, so it is the same in every schedule. All visits of
`P` are in one synchronous walk.

**First visit.** `P` is fresh, so the lookup misses
(`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).
`P` has a `then` function from the unmodified `Promise.prototype`, so
the walk takes the thenable arm
(`Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`)
with no entry, and reads no `modelRoot`. `P` has no own `status`
before its first visit (B1 item 3), and the unmodified prototypes have
none (LLP 0159 B1 item 1), so `P.status` is `undefined`. The switch on
it (1704) matches no case, so `serializeThenable` takes the default
arm
(`Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`).
The request is not aborting (B1). The arm then does these steps, and
only these:

- it makes one task `q` with one ID and one pending unit, in the
  holder job of `P`. Its creator is the unit of `H` (LLP 0159 B19,
  creators). The task model is `P`, an object, with a `null` key path
  and no implicit slot, so the task writes the entry `{q, $q}` of `P`
  (`Source packages/react-server/src/ReactFlightServer.js:3512@f732f2ad70f3`);
- the status is still `undefined`, not a string, so the test for an
  instrumented thenable is true
  (`Source packages/react-server/src/ReactFlightServer.js:1822@f732f2ad70f3`).
  It sets `P.status` to `'pending'` and adds one status reaction
  (1827, 1828). This reaction writes only fields of `P`;
- it adds one value reaction, which sets the model of `q` and pings
  `q`
  (`Source packages/react-server/src/ReactFlightServer.js:1846@f732f2ad70f3`).

Back in the thenable arm, the status is `'pending'`, not
`'pending_weak'`, so the reference is `$@q`
(`Source packages/react-server/src/ReactFlightServer.js:5031@f732f2ad70f3`).
The arm replaces
the entry of `P` with `{q, $@q}`
(`Source packages/react-server/src/ReactFlightServer.js:5034@f732f2ad70f3`)
and returns `$@q`. `P` gets no path entry.

**No writer replaces the entry.** A path entry is written only at a
miss, and only on the object arm, which `P` never reaches. A new task
writes the entry of its model: `R`, a Promise at its first visit, a
list `E` or the task array of a Blob. None of these is `P` after its
first visit. A retry writes the by-value entry of its result (7800),
and no result is a Promise (B1 item 1). Each other write at 5034 has
another Promise as its key. So each later visit of `P` reads
`{q, $@q}`.

**Later visits.** At each later position the lookup hits
(`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`),
and the walk takes the thenable arm with an entry. The test for a key
path or an implicit slot is false (B1)
(`Source packages/react-server/src/ReactFlightServer.js:5006@f732f2ad70f3`).
The walk is of kind
W1–W3 after its own-root hit, so `modelRoot` is `null` (walk lemma of
LLP 0159 B19) and is not `P`
(`Source packages/react-server/src/ReactFlightServer.js:5015@f732f2ad70f3`).
So the visit takes the reuse arm. With the ledger flag on, it calls
`recordUnitReference` with the running unit and the ID `q` (B3). It
returns the stored reference `$@q`
(`Source packages/react-server/src/ReactFlightServer.js:5021@f732f2ad70f3`).
The string goes into the row of `H` with no string step and no descent
(`Source packages/react-server/src/ReactFlightServer.js:4636@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:3653@f732f2ad70f3`).
The arm does not call `serializeThenable` and does not read
`P.status`. So each later visit makes no task, ID, pending unit,
reaction, row, path entry or outline.

**One task and one value reaction.** So `P` has one task `q`, one ID,
one pending unit, one status reaction and one value reaction, all made
at its first visit. The walk of `H` is synchronous, and a native
reaction runs only as a job after it, so each visit of `P` precedes
both reactions. The value reaction runs once, pings `q` once, and the
retry of `q` runs once in a later work batch (LLP 0159 B19 N2). That
retry renders the result `W` of `P` (W4) and, for a record or array,
walks it (W2). `W` is not `P` and `P` is not below `W` (B1 item 2), so
the retry visits no position of `P`.

**Dedupe isolation.** The new key is `P` with its Promise reference.
Each hit of `P` reads the entry that the first visit of the same walk
wrote. No walk of the base input, of a handle or of another holder
reaches `P` (B1). So LLP 0159 B4 holds with this key added.

### B3: The ledger flag: a buffered dirty-reference set

Prose-only. Take the pinned build with the flag on and the premise of
LLP 0159 B1 item 6. LLP 0156 B12 item 4 names the Promise reuse arm
(5021). This section gives its steps in `MRQ`.

**Running unit.** The retry of `H` sets the running unit to the unit
`uH` of `H`
(`Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
The nested retry of each list task restores the earlier unit on exit
(`Source packages/react-server/src/ReactFlightServer.js:7724@f732f2ad70f3`).
So at each later visit of `P` in the walk of `H`, the running unit is
`uH`.

**Calls.** Each later visit calls `recordUnitReference(uH, q)`. The ID
`q` was reserved at the first visit, after the ID of `H`, so `q` is
not the ID of `uH`, and the call
(`Source packages/react-server/src/ReactFlightServer.js:1275@f732f2ad70f3`)
does not return at the own-row test
(`Source packages/react-server/src/ReactFlightServer.js:1279@f732f2ad70f3`).

- The first call of the request creates the ledger state with `null`
  declarations and `null` forwarded totals, if it is `null`.
- The first call for `uH` finds no dirty reference. The dirty deltas
  of `uH` are `null`, because no authored ledger use writes a ledger
  entry, so it appends `uH` to the dirty list once
  (`Source packages/react-server/src/ReactFlightServer.js:1286@f732f2ad70f3`)
  and stores `q` as the dirty reference.
- A later call with the same `q` returns at the test for a repeated
  reference
  (`Source packages/react-server/src/ReactFlightServer.js:1291@f732f2ad70f3`).
- A call with the ID `q2` of a second shared Promise of `H` replaces
  the number with a Set of both IDs
  (`Source packages/react-server/src/ReactFlightServer.js:1294@f732f2ad70f3`).
  A later call with an ID in
  that Set returns (1299), and a new ID is added once (1302).

In `MRQ` every other hit is an own-root hit with no call (LLP 0159
B19, ledger item 3). So the dirty references of `uH` are exactly the
IDs of the shared Promises of `H`: one ID, or a Set of IDs. Each ID is
reserved, and `uH` is in the dirty list once. So each call is the
`recordUnitReference` step of LLP 0156 B12 and keeps `J1`–`J6`: J3
already admits one ID or a set of IDs.

**Buffered.** No authored ledger use occurs, so the declarations stay
`null`. Each completion returns at the test for `null` state or at the
test for `null` declarations
(`Source packages/react-server/src/ReactFlightServer.js:6106@f732f2ad70f3`).
So no unit is declared, no reference is emitted, no ledger row is
queued, and the dirty list and the dirty references are never sent or
cleared. This is the buffered edge of LLP 0112 B8, for any holder 0,
`q′` or `L`, and for a set of IDs.

**Ledger-off.** The ledger-off build makes no call and returns the same
`$@q`. So J5 holds, both runs queue the same rows, and the client gets
the word of the ledger-off build. The flag adds one dirty unit for
each holder of a shared Promise and one dirty reference for each
shared Promise, and no ID, pending unit, row, wait or service
dependency. The successful allocation premise of LLP 0156 B12 covers
the retained state.

### B4: Tokens, IDs, debt, order and framing

Prose-only. Each Promise node reserves once (B2), so the charges, `AR`
and the lifetime pending count of LLP 0159 B19 hold with `nP` the
number of distinct Promise nodes, whatever their number of positions.
This is the charge of LLP 0107: one result-task ID for each distinct
native Promise identity. The rows, their IDs, their creators and the
facts P1–P3 of LLP 0159 B19 are those of the input of `MRF` with a
short string at each later position of each shared Promise. In
particular P2 holds: the row of `H` is queued in the holder job, before
the retry of `q`, so it precedes the row at `q`.

Only the text of the row of `H` changes. It holds the JSON string
`"$@q"` at each position of `P`. It stays a model row with a newline
end and no length header, and the string has no raw newline. So
LLP 0100 frames the word under every byte partition, as in LLP 0159
B5. The ID `q` can change between schedules, as other IDs can. The
first home and the number of positions do not change.

### B5: Client decode under every admitted cut

Prose-only. Take the production client and the premises A1–A7 of
LLP 0161 B1, read for `MRQ` in B6.

**Revival.** The parse of the row of `H` revives each position of `P`
from the string `$@q`. `reviveModel` sends the string to
`parseModelString`, and its `@` case calls `getChunk` for `q` and
returns the chunk
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`).
`getChunk` returns the chunk in the map for `q`, or makes a pending
chunk and puts it in the map
(`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1988@f732f2ad70f3`).
The receipt of the row at `q` resolves the chunk in the map, or
makes it and puts it in the map
(`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
So in every order of the parse of `H` and the receipt of the row at
`q`, there is one chunk object for `q`, and each position of `P` holds
it.

**No closed branch.** The response closes only at its end. The row at
`q` arrives before the end (B4 and A5). Of the chunks of the domain,
the normal close changes only a `PENDING` chunk (LLP 0161 B7 item 5),
and it removes no chunk from the map
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
So at a parse of `H` after the end, the chunk for `q` is still in the
map, and `getChunk` does not take its closed branch.

**No readiness edge.** `$@` is not a readiness edge (LLP 0161 B1). It
adds no dependency, no reference, no list entry and no self patch. So
the group lemma of LLP 0159 B19 holds unchanged: each `$@` adds no
wait. No position of `P` needs a ready list, a patch or an order
certificate. If `H` is a list whose parse waits on a Blob, each slot of
`P` already holds the chunk, and the mapper reads these slots after
the last release (LLP 0159 B15). The revival deletes a field only when
its value is `undefined` (6551). A chunk is an object, so no slot of
`P` is deleted. The profiling path of the `@` case is outside the
production client (LLP 0161 B1).

**Admitted cuts.** A model row is parsed only when it is complete
(LLP 0100). Take any job order, batch composition, read completion
order, flush cut and byte partition of LLP 0159 B7. The row of `H` and
the row at `q` are the same in all of them, and the revival above does
not depend on when the row at `q` arrives. So the decode is complete
under every admitted cut, with the same chunk at each position of `P`.

### B6: Delivery per registration

Prose-only. Read A1–A7 of LLP 0161 B1 for `MRQ`:

- **A1.** The readiness edges are those of the `MRF` input of B4, so
  they form the DAG of LLP 0159 B19 N6. A1 does not restrict `$@`.
- **A2–A6.** As for `MRF`.
- **A7.** A7 says that the value of each exposed chunk is not a
  thenable. The value of `q` is the decoded result of `P`, and that
  result is not a Promise (LLP 0159 B19 item 4). A decoded value is a
  value of LLP 0159 B19 or a chunk at a nested slot, so no decoded
  value is a function, and under A3 the value of each chunk has no
  callable `then`. A chunk at a nested slot is a thenable, but it is
  not the value of a chunk.

LLP 0161 B2 holds with its `MRQ` exception: each chunk `q` of a shared
Promise is named by `m` markers `$@` in the row of its holder, not one.
Naming is not a readiness edge, so the list of `q` still holds only
program functions. B3–B11 of LLP 0161 do not depend on the number of markers.

**Per registration.** LLP 0161 B5 gives the count for each
registration `then(f, g)` on `q`. Every position of `P` holds the same
chunk (B5), so a registration through any position is a registration
on `q`. So each registration with a resolve function `f` calls `f`
exactly once, with the value of `q` and no receiver, and never calls
`g`. The count is per registration, not per position: a function
registered once through each of two positions is called twice. Under
path N each `await` at any position is one registration with one J2
(LLP 0161 B5). LLP 0161 B6 holds unchanged, because `MRQ` adds no
reference.

### B7: Observation and completed agreement

Prose-only. The observation of LLP 0159 B19 holds with one addition: a
shared Promise decodes to one chunk, and each of its positions holds
that chunk. The chunk fulfills with the decoded result of `P`, once
(LLP 0161 B5).

**Alias partition.** Two Promise positions are equivalent when they
hold the same authored Promise. Two positions hold the same decoded
chunk exactly when they are equivalent:

- an equivalent pair holds the chunk for `q` (B5);
- distinct Promises have distinct tasks and IDs (B2), and the client
  keys chunks by ID, so they decode to distinct chunks. A chunk is not
  a decoded record, array, Blob, Map or Set (LLP 0159 B19, once-only
  allocation).

This is the Promise handle identity of LLP 0107 B1 and its boundary
contract: every handle occurrence for a Promise names the same slot.
It is no new observation.

**Completed agreement.** Take two completed schedules of an input of
`MRQ` with any job order, batch composition, read completion order,
flush cut, byte partition and interleaving of calls. Each decodes the
tree of LLP 0159 B19, with the same values, presence, order, Promise
outcomes and alias partition, modulo renaming of IDs. So LLP 0159 B7
holds for `MRQ`, and the decoded tree corresponds to the authored
tree, with the alias partition included.

### B8: Reachability and liveness

Prose-only. These are separate results.

- **Source reachability.** B2–B5 give the arm that each admitted visit
  takes at the pin and the client step that each admitted marker
  takes. This LLP does not show that a given input or schedule occurs,
  and it runs no probe.
- **Liveness.** It needs normal completion: A2 and A5 of LLP 0161 B1,
  the service of LLP 0159 B8 and B19, and the fulfillment of each `P`
  (B1 item 3). Under these premises the one value reaction runs, `q`
  is retried once, its row is written, and its pending unit is paid. A
  shared Promise adds no wait to any group (B5). So each group
  completes as in LLP 0159 B19.

### B9: Limits

Prose-only. Each case is outside `MRQ`. The second part names its
first missing premise.

- **A Promise shared across holders.** For example a root field and a
  Promise result tree, two Promise result trees, or a list and its
  holder. The job of the first visit, the creator of `q`, the unit
  that records the dirty reference and P2 for the later holder can
  depend on the schedule. No certificate for these is given.
- **A shared Promise with the shared nodes of LLP 0159 B29–B33.** The
  unit of a holder then has other ledger steps, and the alias slots of
  LLP 0161 B22–B26 are in the same row. No composition is given.
- **A rejecting Promise, a thenable that is not a native Promise, a
  Promise with a `status` field before its first visit, a weak
  thenable, or a Promise resolved with a thenable.** The error path of
  `q`, the other arms of 1807 and 5006, or a cited assimilation fact.
- **A Promise in a context with a key path or an implicit slot.** The
  arm at 5006 makes a new task at each visit. The class has no
  element or server component.
- **A Promise at a Promise result, or below its own result.** Excluded
  by LLP 0159 B19 item 4 and B1 item 2.
- **Abort, invalid inputs and crafted words.** The aborting branch of
  the default arm, inputs that break B1, and words that the server does
  not make. No claim is made for them.
- **Hints and Q61.** No hint inventory of LLP 0156 and no final-tree
  lift of LLP 0162 is given for `MRQ`. The lift is deferred.

No model run checks `MRQ`.

## Boundary contract

**Premises.** An input of `MRQ` (B1) with the premises of LLP 0159 B1,
B12–B15, B17 and B19, in the pinned build with the ledger flag on or in
the ledger-off profile of LLP 0134, and the production client with
A1–A7 of LLP 0161 B1 read for `MRQ` (B6).

**Guarantee.** Each shared Promise makes one task, one ID, one pending
unit, one status reaction and one value reaction, at its first visit.
Each later visit returns the same `$@q`. With the flag on, it records
`q` once in the buffered dirty references of the unit of its holder,
and no ledger row is sent. Each position decodes to the same chunk, and
each registration on that chunk with a resolve function is called once
with its value. Completed schedules agree on the observation of
LLP 0159 B19 with the Promise handle alias partition of LLP 0107 B1.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5006@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5015@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5021@f732f2ad70f3`
  give the lookup, the thenable arm, its context test and its reuse
  arm.
- `Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1822@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1846@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3512@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5031@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5034@f732f2ad70f3`
  give the first visit: the task, the reactions, the reference and
  the entry.
- `Source packages/react-server/src/ReactFlightServer.js:4636@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3653@f732f2ad70f3`
  put the reference in the row with no descent.
- `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7724@f732f2ad70f3`
  set and restore the running unit.
- `Source packages/react-server/src/ReactFlightServer.js:1275@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1279@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1286@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1291@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1294@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6106@f732f2ad70f3`
  record and buffer the dirty references.
- `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1988@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`
  revive `$@` to the one chunk for its ID.
- `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
  keeps that chunk at the normal close.
- LLPs 0100, 0107, 0112, 0134, 0156, 0159 and 0161 give the framing,
  the observation, the fixed `[p, p]` witness, the ledger bridge, the
  fresh trees and the delivery that this LLP composes.

## Invariants

Prose-only. Each shared Promise has one task, one ID and one pending
unit. Its dedupe entry is its Promise reference from the end of its
first visit. Each later visit is in the walk of its holder and returns
that reference. With the flag on, the dirty references of a unit are
the IDs of the shared Promises of its holder, the unit is in the dirty
list once, and the declarations stay `null`. Each position of a shared
Promise decodes to the one chunk for its ID.

## Model

No model. No model run checks the class of this LLP.

## Rulings

Q1–Q65, R-087 and R-088 are unchanged. Q64 and Q65 each remain one
exact counted FAIL. Q62 is closed with no qualified pass, and its
coverage requirement is not met. No Q60 cutoff and no Q66. B7 applies
the Promise handle identity of LLP 0107 B1 and the observation of
LLP 0159 B19, and adds no ruling and no observation. `MRQ` has no
`undefined`, so R-087 is not used. Q61 for `MRQ` is deferred.

## Verification and completion

Keep three results apart.

1. **Checked abstract rules.** None. This LLP has no model.
2. **Source correspondence.** B2–B8 with the cited source lines and
   family LLPs. Run `pnpm check:llp-refs` and `pnpm check:pairing` on
   the exact committed archive. No build, model, runtime, wire or
   boundary probe is part of this LLP.
3. **Gate grading.** Unchanged. This LLP adds no gate row and no pass.
