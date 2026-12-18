# Same-holder shared native Promises of fresh trees

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

The source argument uses React `f732f2ad70f3`, the revision named by
the source anchors below.

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0159](0159-flight-blob-root-fields.explainer.md) B19 admits exact
native Promises in fresh trees, each at one position. Its B29 names a
shared Promise as open, with its own alias certificate as the first
missing premise.

The existing shared-Promise results are for other inputs.
[LLP 0107](0107-flight-ordinary-certificate.explainer.md) B1 states
the Promise handle identity for its ordinary inputs, and
[LLP 0112](0112-flight-ordinary-end-to-end.explainer.md) B8 describes one
fixed author, the root `[p, p]`. They do not cover a Promise of a
fresh tree of LLP 0159 B19, which no walk of the base input reaches
(LLP 0159 B19 item 6). This LLP gives a separate argument for that fresh
case. It uses LLP 0107 B1 only to state the observation (B7).

This LLP describes, at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`,
a narrow class `MRQ`: a successful exact native Promise of the trees
of `MRF` at several nested slots of one holder. B1–B9 give the class, walk, ledger, framing, client correspondence
and limits. B10 adds the leaf families of LLP 0159 B20–B26 (`MRQD`).
B11–B13 give the distinct root-first, combined and first-home list
cases (`MRQX`, `MRQXD` and `MRQXDE`).
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B36 puts
`MRQXD` in one input with the shared records, arrays, Maps and Sets
and the leaves of its `MRAMXD` (`MRAMQXD`).

This is a source explanation of a proposed extension to arbitrary finite input of `MRQ`,
`MRQD`, `MRQX`, `MRQXD` and `MRQXDE`. It advances all-order coverage coverage for
`MRQ`, `MRQD`, `MRQX`, `MRQXD` and `MRQXDE` only. The all-order coverage coverage requirement is
still unmet. This LLP gives no qualified pass, no cutoff and no
final-tree lift (decoded convergence).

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
The proposed first-home correspondence takes it from the input and would preserve it across schedules. All visits of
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
on `q`. The proposed delivery rule calls a present `f` once with the value of
`q` and no receiver, leaving `g` unused. The count is per registration, not per position: a function
registered once through each of two positions is called twice. Under
path N each `await` at any position is one registration with one J2
(LLP 0161 B5). The proposed reference transfer uses the unchanged premises of LLP 0161 B6 because `MRQ` adds no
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
  depend on the schedule. No certificate for these is given. B11
  describes the case with the first home in the root row and the other
  positions in row 0 or in Promise rows (`MRQX`). B12 adds these to
  `MRQD` (`MRQXD`). B13 describes the case with positions in lists under
  the first-home guard G (`MRQXDE`). A first root-job position with a
  list holder stays open.
- **A shared Promise with the shared nodes of LLP 0159 B29–B33.** The
  unit of a holder then has other ledger steps, and the alias slots of
  LLP 0161 B22–B26 are in the same row. No composition is given
  here. LLP 0159 B36 gives one for the two kinds of B12 (`MRAMQXD`).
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
- **decoded convergence.** LLP 0156 B26 gives the hint inventory of `MRQ`, as a
  subclass of `MRAMQXD` of LLP 0159 B36. No final-tree lift of
  LLP 0162 is given for `MRQ`. The lift is deferred.

No model run checks `MRQ`.

### B10: Leaves of `MRD` with same-holder shared Promises

Prose-only. This section combines the leaves of LLP 0159 B20–B26 with
the shared Promises of B1–B9. It adds no leaf kind, no shared kind and
no holder kind. In this section B1–B10 are sections of this LLP, and
B11–B35 and P1–P4 are those of LLP 0159.

**The class.** Let `MRQD` be `MRD` (B26) with the change of B1 to item
6 of B19, under items 1–4 of B1. So:

1. A Promise node `P` can be at `m ≥ 2` positions. All positions of
   `P` are nested slots of one holder `H` (0, `q′` or `L`). No position
   of `P` is a Promise result. The authored graph is acyclic. `P` is
   exact, fresh and successful.
2. The leaves are those of `MRD`, each with the premises of its
   section: long texts (B20), `undefined` (B21), special numbers at
   value positions (B22) and as Map keys and Set members (B23), BigInt
   values (B24), BigInt keys and members (B25), and fresh valid Dates
   at value positions (B26).
3. Every record, array, Blob, Map, Set, other Promise and Date keeps
   one position. No shared node of B29–B34 is in the input.

Each leaf can be at each position that its section admits, in any
holder, below `P` or beside it. This includes a sibling slot of a
position of `P` in the row of `H`, a slot of the result tree `W` of
`P` or of a list below `W`, the whole result of an unshared Promise,
a leaf Map key of a Map whose values hold two positions of `P`, a leaf
Set member of a Set that holds `P` as a member and below another
member, and the whole result of `P` itself. B19 item 4 lets `W` be any
`V` that is not a Promise, and B20–B26 admit each leaf kind at a
result slot. So `W` can be a long text, `undefined`, a special number,
a BigInt or a valid Date.

**Slots.** A leaf is not a node (B20 item 1). Its parent and key are
its **slot**. Each position of `P` holds `P`, so no leaf is at a
position of `P`. A leaf below `P` is at one slot of `W`, or at the
result slot of `q`. That slot is reachable through each position of
`P`, but it is one slot. A Date that is the whole result of `P` is one
Date at one slot, not a Date at two slots (B28).

**Reduction.** Let `ρ(I)` be the input of `MRD` that has a short
string at each later position of each shared Promise of an input `I`
of `MRQD`, as in B4. Each leaf of `I` is at the same slot in `ρ(I)`.
So `ρ(I)` satisfies item 6 of B19 and the premises of B20–B26. The
argument reads each step of `I` as the step of `ρ(I)` at the same slot,
plus the later visits of B2.

**Server: leaf steps.** The walk of `H` visits each slot of each inline
node once (B2, first home). A leaf step makes no lookup, writes no
dedupe entry and reads no `modelRoot`:

- a long text takes the string branch
  (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`).
  If its last unit is `Z`, the Date test reads the original slot value
  (5256, 5259, 5260), which is the string. The text step
  (`Source packages/react-server/src/ReactFlightServer.js:5265@f732f2ad70f3`)
  calls `serializeLargeTextString`
  (`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`),
  which reserves `t`, queues its pair with two pending units and
  returns `"$t"` (B20);
- `undefined`, a special number and a BigInt return the marker of
  `serializeUndefined` (5282, 4079), `serializeNumber`
  (`Source packages/react-server/src/ReactFlightServer.js:5278@f732f2ad70f3`,
  4061) or `serializeBigInt`
  (`Source packages/react-server/src/ReactFlightServer.js:5377@f732f2ad70f3`,
  4095);
- a nested Date is converted by the `toJSON` test of `resolveModel`
  (`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`)
  before the render, so the string branch returns
  `serializeDateFromDateJSON` (5261, 4089) with no object lookup (B26).

None of these serializers reads `writtenObjects` or calls
`recordUnitReference` (4061–4097, 4332–4337). The other callers of
`recordUnitReference` are the authored ledger steps
(`Source packages/react-server/src/ReactFlightServer.js:1390@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:1446@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:1471@f732f2ad70f3`),
which the class does not have, and the hit arms 4789, 5022, 5044 and
5055. No leaf reaches a hit arm.

So the leaf steps do not change the first visit of `P`, its entry
`{q, $@q}` (5034), or any later visit. Each later visit of `P` takes
the reuse arm (5015–5024) and returns `$@q` with no descent (4636,
3653). It visits no slot of `W`. So no leaf below `P` is visited at a
later position.

**Whole result of `P` (W4).** The value reaction sets the task model of
`q` to `W`
(`Source packages/react-server/src/ReactFlightServer.js:1849@f732f2ad70f3`).
The retry of `q` runs once (B2). It sets `modelRoot` to `W`
(`Source packages/react-server/src/ReactFlightServer.js:7754@f732f2ad70f3`)
and renders `W` with the empty root and the empty key
(`Source packages/react-server/src/ReactFlightServer.js:7711@f732f2ad70f3`).
For each leaf result:

- **long text:** the string branch runs. If the last unit is `Z`, the
  Date test reads the empty root at the empty key, which is
  `undefined`, so it is false. The text step reserves `t` and pushes
  the pair in the retry of `q`, and the render returns `"$t"` (B20,
  W4);
- **`undefined`, a special number or a BigInt:** the render returns the
  marker string (B21, B22, B24);
- **valid Date `d`:** the lookup misses
  (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`),
  because the entry of the Promise is keyed by `P`, and `d` is fresh
  at one slot. `d` has no callable `then`, and the empty root has no
  entry, so no path entry is written (5059–5091). The Date branch
  returns `serializeDate(d)`
  (`Source packages/react-server/src/ReactFlightServer.js:5197@f732f2ad70f3`,
  4083), which calls `d.toJSON()` once (B26, W4).

In each case the render returns a string. The retry sets `modelRoot` to
it
(`Source packages/react-server/src/ReactFlightServer.js:7778@f732f2ad70f3`).
The object test is false
(`Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`),
so the retry writes no dedupe entry and queues one row at `q` with
`stringify` of the string
(`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`).
So the shared `P` has one row at `q`, as an unshared Promise with the
same result. The retry visits no position of `P` (B2).

**Dedupe isolation.** The leaves add no key. The keys are those of
`ρ(I)` and the Promise keys of B2. So LLP 0159 B4 holds.

**Owner slots, IDs and debt.** Each leaf slot has one **owner**: its
container (`R`, a record or array, a list `E` or a Map pair) or the
result slot of one `q`. Each owner is walked once: an inline container
at its one visit, a list by its one list task, and the result slot of
`q` by the one retry of `q`. The later positions of `P` walk no owner.
So each leaf slot is visited once, whatever the number `m` of
positions of a Promise above it. Let `nP` be the number of distinct
Promise nodes (B4) and `nT` the number of long-text slots of the
authored graph, each counted once. Then

`AT = A0 + nP + nC + Σβ (1 + mβ + hβ) + nT ≤ 2^31 - 1`,

with each term counted over nodes or slots, not over positions. A
long-text result of a shared `P` is one slot, with one ID `t` and two
pending units. `undefined`, special numbers, BigInts and Dates reserve
nothing (B21–B26), and the later positions of `P` reserve nothing
(B2). The lifetime pending count adds `2 nT` to the count of B4. The
debt and the zero test at a flush end are those of `ρ(I)` (B20, debt).

**Text pairs before rows.** P4 holds with the holders of `ρ(I)`:

- a long text at a slot of the row of `H`: its pair is pushed in the
  walk of `H`, before the row of `H`;
- a long text at a slot of `W`: its pair is pushed in W2 of the retry
  of `q`, before the row at `q`;
- a long text that is the whole result of `P`: its pair is pushed in
  W4 of the retry of `q`, before the row at `q` (7817);
- a long text in a list below `W` or beside `P`: its pair is pushed
  before the row of that list (P1).

The marker `"$t"` is in one row, the row of the holder of its slot.
`$@q` never names `t`. The row of `H` precedes the row at `q` (P2). The
regular queue is FIFO under every flush cut (LLP 0135 B5), and the
regular loop writes a pair in one step (B20, the pair under cuts). So
each pair precedes the one row that names it, on the wire and at the
client, for every flush cut and byte partition. So at each parse of
the row at `q`, at the first `then` through any position of `P` or at
a late `then` after the end, chunk `t` is `INITIALIZED` (B20, LLP 0161
B13). The normal close does not change it
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).

**Ledger flag.** At each later visit of `P` the running unit is `uH`
(B3), and the visit calls `recordUnitReference(uH, q)`
(`Source packages/react-server/src/ReactFlightServer.js:5022@f732f2ad70f3`).
No leaf step calls `recordUnitReference`, and no leaf step makes an
own-root hit: a nested Date makes no lookup, and a Date result misses.
So, with the flag on:

- the dirty references of `uH` are exactly the IDs of the shared
  Promises of `H`: one ID, or a Set of IDs (B3);
- `uH` is in the dirty list once;
- no long-text ID, list ID or Date adds a dirty unit or a dirty
  reference;
- the declarations stay `null`, so each completion returns at the
  buffered test
  (`Source packages/react-server/src/ReactFlightServer.js:6106@f732f2ad70f3`),
  and nothing is sent or cleared (LLP 0112 B8, buffered edge).

Each call keeps `J1`–`J6` of LLP 0156 B12. The ledger-off build makes
no call and queues the same rows, so J5 holds. The flag adds no ID,
pending unit, row, wait or service dependency.

**Client: allocation.** In one run the client allocates one chunk for
each `q`, by `getChunk` or by the receipt of its row, whichever runs
first, and every `$@q` gets that chunk (B5). It allocates one text
chunk for each long-text slot, made `INITIALIZED` by `resolveText`
(`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`)
at its pair. Each row is parsed once, so each `$D` marker is revived
once to one Date (B26, revival). A Date at the whole result of `P` is
allocated once, in the one parse of the row at `q`, and is kept as the
value of chunk `q`. So the once-only allocation of B19 holds for
`MRQD`.

**Client: revival and R-087.** The parse of the row of `H` revives each
position of `P` to the chunk for `q` (B5). The plain-record branch
deletes a field only when its revived value is `undefined`
(`Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`).
A chunk is an object, so no position of `P` is deleted. This holds
also when the result of `P` is `undefined`: that `undefined` is the
value of chunk `q`, revived at the empty key of the row at `q`
(`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`),
not a record field, so it deletes nothing (B21).

R-087 is applied once to each plain record of the input, in the one
parse of the row of the holder of its slots: a record of the row of
`H` in the parse of `H`, and a record of `W` in the one parse of the
row at `q`. The later positions of `P` do not revive `W` again. So
every position of `P` shows the same chunk, and that chunk has one
value with one R-087 projection. R-087 is not applied to array
indices, list or pair indices, Map keys or values, Set members or
Promise results (B21).

**Readiness.** The markers of `MRQD` are those of `ρ(I)` and `$@q` at
each later position:

- `$@q` is not a readiness edge (LLP 0161 B1). It adds no dependency,
  reference, list entry or self patch (B5);
- `"$t"` is a readiness edge to a text chunk that is `INITIALIZED` at
  each parse of its holder (B20). It never waits;
- `$undefined`, the special-number markers, `$n` and `$D` name no
  chunk
  (`Source packages/react-client/src/ReactFlightClient.js:3243@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`;
  B21–B26).

So the leaves and `$@q` add no wait to any group, and the group counts
are those of `ρ(I)`. No position of `P` needs a ready list, a patch or
an order certificate. A row at `q` whose result is a leaf has a zero
count and completes in its parse (B20–B26). If `H` is a list whose
parse waits on a Blob, each slot of `P` already holds the chunk and
each leaf is in place before the mapper runs (B5, B15).

**Maps and Sets.** `P` is never a Map key: Map keys are short scalars
and leaves (B19, B20, B21, B23, B25). `P` can be a Map value at two
keys, or a Set member and below another member of the same Set (B1).
In both cases the holder is the list task `L`.

- Each leaf Map key and Set member is revived in the parse of the row
  at `L`, before `createMap` or `createSet` runs (B15, B20 P4, B23,
  B25). A long-text key reads an `INITIALIZED` text chunk. So each key
  is fixed before construction.
- A chunk is an object, and a leaf key or member is a primitive, so no
  chunk is SameValueZero to a leaf. Distinct Promises give distinct
  chunks (B7). The leaf keys and members are distinct by SameValueZero
  as authored (B20 item 3, B23, B25). So no key or member collapses:
  each decoded Map has the authored keys in order with the authored
  size, and each decoded Set has the authored members in order with
  the authored size.
- Two Map values that hold the same `P` hold the same chunk. Map
  values have no distinctness rule, so this changes no construction.
- The mapper runs once for each list (B15). The leaves add no wait to
  the list group, so the construction time is that of `ρ(I)`.

**Valid Dates.** Each valid Date of `MRQD` is at one slot. At a nested
slot the observation is that of B26: a native Date with the authored
epoch. At the whole result of `P` the row at `q` holds one `$D`
marker, revived once to one Date with the authored epoch (3248, 6507),
and each registration on chunk `q`, through any position of `P`, gets
that one Date (LLP 0161 B5, B19). Across runs the certified comparison
is kind and epoch, not object identity (LLP 0161 B19). That all
positions of `P` give one Date in a run follows from the Promise
handle identity (B7). It is not a Date identity observation, and this
section adds none.

**Delivery.** Read A1–A7 of LLP 0161 B1 for `MRQD`:

- **A1.** The readiness edges between distinct chunks are those of
  `ρ(I)`, read by LLP 0161 B13–B19 for the leaves. They form the DAG of
  B19 N6. A1 does not restrict `$@`.
- **A2.** `MRQD` has no path reference, because it has no shared node
  of B29–B34. So no path goes to or through a leaf or a deleted field.
- **A3–A6.** As in LLP 0161 B13–B19 at each leaf slot, and as in B6
  for `$@`.
- **A7.** The value of chunk `q` is the decoded result of `P`, a value
  of `MRD` that is not a Promise. A string, `undefined`, a number or a
  BigInt has no callable `then` under A3. A Date has no own `then`,
  and its unmodified prototype chain has none (LLP 0161 B19). A
  record, array, Map, Set or Blob value is as in B6. So no value of a
  chunk is a thenable.

LLP 0161 B2 holds with its `MRQ` exception. The proposed per-registration transfer uses LLP 0161 B5: each registration with a resolve function, through any
position of `P`, calls it exactly once with the value of `q`, which
can be a leaf. B3–B11 of LLP 0161 do not depend on the number of `$@`
markers.

**Observation and completed agreement.** The observation of `MRD`
holds at each slot, and the Promise alias partition of B7 holds at
each Promise position. Take two completed schedules of an input of
`MRQD` with any job order, batch composition, read completion order,
flush cut, byte partition and interleaving of calls. Each decodes the
tree of `MRD`, with the same values, presence, order, R-087 projection
at plain-record fields only, SameValue special numbers and BigInts,
Date kind and epoch at each Date slot, Promise outcomes and Promise
alias partition, modulo renaming of IDs. So LLP 0159 B7 holds for
`MRQD`. DS of B26 is needed only for claims on producer bytes at a
Date slot.

**Reachability and liveness.** These are separate results.

- **Source reachability.** The steps above give, at the pin, the arm
  that each admitted visit takes and the client step that each
  admitted marker takes. This section does not show that a given input
  or schedule occurs, and it runs no probe.
- **Liveness.** It needs normal completion: A2 and A5 of LLP 0161 B1,
  the service of LLP 0159 B8 and B19, the fulfillment of each `P` (B1
  item 3), and the flush service that writes each pair (B20, debt).
  Under these premises the one value reaction of each `P` runs, `q` is
  retried once, its row is written and its pending unit is paid, and
  each pair is written before the close. The leaves and `$@q` add no
  wait, so each group completes as for `ρ(I)`.

Agreement is a claim on completed runs only. It does not give
liveness, and liveness does not give reachability.

**Open obligations.** The proposed B2–B9 transfer to `MRQD` uses the
`MRD` observation, the pinned flag-on build without authored ledger
use and the ledger-off profile of LLP 0134. All-order coverage coverage remains open.

**First missing obligations.** Each case is outside `MRQD`.

- **A Promise at a Promise result, or below its own result.** As in
  B9. A leaf as the whole result of `P` is in `MRQD`.
- **Invalid Dates (B27).** `"$Dnull"` at the whole result of `P` and
  `null` at nested slots need DN read with the shared chunk. Not
  composed here.
- **A Date at two slots (B28).** For example the same Date as the
  whole result of `P` and at another slot, or as the whole results of
  `P` and of another Promise. The B28 observation read with the
  Promise alias partition is not given.
- **Date keys and members, array holes, and other leaves.** Outside
  `MRD` (B20, B21, B26).
- **The shared nodes of B29–B34, `MRAMXD` of B35 included.** The alias
  slots and references of LLP 0161 B22–B28 and their ledger steps
  beside `$@q` are not composed here. LLP 0159 B36 composes them with
  B12 (`MRAMQXD`).
- **A Promise shared across holders, and the other cases of B9.** As
  in B9.
- **decoded convergence.** LLP 0156 B26 gives the hint inventory of `MRQD`, as a
  subclass of `MRAMQXD` of LLP 0159 B36. No final-tree lift of
  LLP 0162 is given for `MRQD`. The renderer identity reads stay
  undeclared. The lift is deferred.

No model run checks `MRQD`.

### B11: Shared Promises from the root into Promise rows

Prose-only. This section admits one kind of Promise sharing across
holders: a shared Promise with its first home in the root row and its
other positions in the root row or in the rows of other Promises. It
adds no leaf kind and no other shared kind. In this section B1–B11 are
sections of this LLP, and B19–B35 and P1–P4 are those of LLP 0159.

**The class.** Let `MRQX` be `MRF` of B19 with the change of B1 to
item 6, under items 2–4 of B1, and with item 1 of B1 replaced by
these items for each shared Promise `P`:

1. **Root first home.** At least one position of `P` has the holder 0,
   and each such position is a nested slot: a field of `R`, or a key
   of a record or an index of an array on a path from `R` that passes
   through no chunk node.
2. **Promise rows.** At least one position of `P` has the holder of
   another Promise `q′`. Each such position is a nested slot of the
   walk W2 of the result `W′` of `q′`: a key of a record or an index of
   an array that is `W′` or is on a path from `W′` that passes through
   no chunk node. No position of `P` is the result of a Promise (B19
   item 4).
3. **No list holder.** No position of `P` has a list task as its
   holder. So no position of `P` is a Map value or a Set member.
4. **Leaves.** The leaves of the input are the short scalars of B19.
   The leaves of B20–B28 are not in `MRQX`.

So `P` has `m ≥ 2` positions. A row can hold more than one position
of `P`: row 0 and each row at a `q′` of item 2. The `q′` of item 2 can
be any Promise of the trees other than `P`, unshared or shared, at any
holder. By item 2 of B1 no `q′` is `P` or below the result of `P`. An
input can have any finite number of shared Promises, each with its own
holders. Every record, array, Blob, Map, Set and unshared Promise keeps
one position, as in item 6. The input has no shared node of B29–B35
and no same-holder shared Promise of B1. For example, `R` can have the
fields `a: P` and `p: Promise⟨{x: P, y: [P]}⟩`.

**First home and root job.** W1 visits the positions of `P` with the
holder 0 in the root job. The first of them in the walk order of W1 is
the **first home** of `P`, so the input fixes it. A position with the
holder `q′` is visited only by W2 of the retry of `q′`. By N2 and P2
of B19 that retry runs in a work batch after the job of the holder of
`q′`, and so, by induction on the nesting of Promises, after the root
job. The proposed first-home correspondence uses that ordering to place the first visit of `P` in the root job and visits in Promise rows after the root job.

**Server: the first visit.** At the first home `P` misses, and the
default arm of B2 runs in the root job. It makes the task `q` with one
ID, one pending unit, one status reaction and one value reaction, and
writes the entry `{q, $@q}` (3512, 5034). The creator of `q` is the
running unit of the root walk, which is the root unit `u0` (B19,
creators). The proposed comparison aligns the first-visit job, reservation of `q` and creator of `q` across schedules.

**Server: no writer replaces the entry.** Take the writers of B2. A
path entry is written only at a miss, on the object arm, which `P`
never reaches. The models of the new tasks are `R`, a Promise at its
first visit, a list `E` and the task array of a Blob. The value
reaction sets the model of a task with no write (1846). A retry writes
the by-value entry of its result (7800), and no result is a Promise.
Each other write at 5034 has another Promise as its key. The other
writers of LLP 0159 B30 are excluded producer writers. So each visit
of `P` after its first home reads `{q, $@q}`
(`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`),
also after the status reaction and the retry of `q` have run.

**Server: later visits.** Take a later visit of `P`, in W1 at the
holder 0 or in W2 of the retry of a `q′`. `P` has the `then` function
of the unmodified prototype. The status reaction writes only the
fields `status` and `value` of `P` (B2). So the thenable arm runs with
the entry. The root task and each Promise task have a `null` key path
and a false implicit slot (B1 scope, B2), so the context test is false
(5006). `modelRoot` is `R` or `null` in W1 and the result `W′` or
`null` in W2 (walk lemma of B19). It is not `P`, because no position of `P` is a result (item
2). So the visit takes the reuse arm (5015) and returns the stored
reference `$@q`
(`Source packages/react-server/src/ReactFlightServer.js:5021@f732f2ad70f3`).
The arm does not call `serializeThenable` and does not read
`P.status`. So the reference is the same whether `P` is pending or
fulfilled, and whether the retry of `q` has run or not. The string
goes into the row of the walk with no descent (4636, 3653). The visit
makes no task, ID, pending unit, reaction, row, path entry or outline,
and it visits no slot of the result `W` of `P`.

**Server: the running unit.** With the flag on, the reuse arm calls
`recordUnitReference` with the running unit and the ID `q` (5022). The
running unit is the current unit when that is not `null`
(`Source packages/react-server/src/ReactFlightServer.js:1176@f732f2ad70f3`).
Each retry sets the current unit to the unit of its own task
(`Source packages/react-server/src/ReactFlightServer.js:7720@f732f2ad70f3`)
and restores the earlier unit on exit
(`Source packages/react-server/src/ReactFlightServer.js:7724@f732f2ad70f3`).
A list retry nested in a walk restores the unit of that walk on exit.
So at a later visit in W1 the running unit is `u0`, and at a later
visit in W2 of `q′` it is the unit `uq′` of `q′`. Each later visit
records `q` on the unit of its own row. The unit does not depend on
the schedule.

**Ledger flag.** The ID `q` is reserved in the root job, before each
call. The ID of `u0` is 0, and the ID of `uq′` is `q′ ≠ q`, so no call
returns at the own-row test (1279). Each call is the step of B3 for
its unit:

- the first call of the request creates the ledger state, with `null`
  declarations, if it is `null`;
- the first call for a unit appends that unit to the dirty list once,
  because its dirty deltas are `null` (1286), and stores the ID;
- a later call with the same ID returns (1291);
- a call with the ID of another shared Promise replaces the number
  with a Set (1294) or adds the ID to the Set once.

The first visit of `P` is a miss and makes no call. Each hit in a walk
of `MRQX` other than a later visit of a shared Promise is an own-root
hit with no call (B19, ledger item 3).
So the dirty references of `u0` are exactly the IDs of the shared
Promises with a later position in row 0, and the dirty references of
`uq′` are exactly the IDs of the shared Promises with a position in
the row at `q′`: one ID, or a Set of IDs. No other unit is dirty. A
Set has no order that a later step reads. Each call keeps `J1`–`J6` of
LLP 0156 B12.

**Buffered.** No authored ledger use occurs, so the declarations stay
`null`. Each completion returns at the test for `null` state or at the
test for `null` declarations
(`Source packages/react-server/src/ReactFlightServer.js:6106@f732f2ad70f3`).
This test comes before the loop over the dirty list. So no unit is
declared, no reference is emitted, no ledger row is queued, and the
dirty list and the dirty references are never read, sent or cleared.
The order of units in the dirty list depends on the order of the
retries of the Promises, but no step reads it. This is the buffered
edge of LLP 0112 B8, with one dirty unit for each row that holds a
later position. The ledger-off build makes no call and returns the
same `$@q`, so J5 holds and both builds queue the same rows. The flag
adds no ID, pending unit, row, wait or service dependency.

**Dedupe isolation.** The new key is `P` with its Promise reference.
The only reads of this entry by another task are the later visits in
the rows at `q′`. These are hits of a Promise reference, not of a path
entry. The walks of the base input and of the handles reach no new
node, so B4 of LLP 0159 holds with this key added.

**Tokens, IDs, debt and order.** Let `ρ(I)` be the input of `MRF`
that has a short string at each later position of each shared Promise
of an input `I` of `MRQX`. Each chunk node is visited once. So the
rows, their IDs, their creators, the charges, `AR`, the lifetime
pending count and P1–P3 of B19 are those of `ρ(I)`, with `nP` the
number of distinct Promise nodes (B4). Only the text of row 0 and of
the rows at the `q′` changes. Each such row holds the JSON string
`"$@q"` at each later position of `P`. It stays a model row with a
newline end and no length header, and the string has no raw newline.
The proposed framing correspondence applies LLP 0100 at the completed-row
boundary (B4). General byte-partition transfer remains open.

The order facts are these:

- **Root row.** P2 holds for the root: row 0 is queued in the root
  job, before the retry of `q`, so row 0 precedes the row at `q`.
- **Rows at `q′`.** No order between the row at `q′` and the row at
  `q` is given. The retries of `q` and `q′` have any order (P1–P3 give
  none), so the row at `q′` can come before or after the row at `q`.
  The argument does not use an order between them.
- **Debt.** The pending unit of `q` is added in the root job and is
  paid only when the row at `q` is written. The response does not
  close while a Promise is pending (B19, tokens, IDs and debt). The pending-unit argument explains the proposed precedence of the row at `q` over close.

**Client: one chunk for `q`.** Take the production client and A1–A7 of
LLP 0161 B1, read for `MRQX` below. The parse of row 0 and the parse
of each row at `q′` revive each `$@q` with `getChunk` for `q` (6515,
3082). `getChunk` returns the chunk in the map for `q`, or makes a
pending chunk and puts it in the map (1966, 1988). The receipt of the
row at `q` resolves the chunk in the map, or makes it and puts it in
the map (3738). The map has no step that removes the chunk for `q`,
and the normal close removes no chunk (1539). So:

- a parse before the receipt of the row at `q` is before the end
  (debt), so the response is not closed, and `getChunk` returns the
  chunk in the map or makes the one pending chunk;
- a parse after that receipt finds the chunk in the map, also after the
  normal close, so `getChunk` does not take its closed branch;
- of the chunks of the domain, the normal close changes only a
  `PENDING` chunk (LLP 0161 B7 item 5), and the chunk for `q` is not
  `PENDING` after the receipt of its row.

So in every order of these parses and that receipt, there is one chunk
object for `q`, and each position of `P`, in row 0 and in each row at
`q′`, holds it. The parse of a row at `q′` reads no path and no value
of chunk 0. Unlike a cross-holder reference of LLP 0161 B23, it does
not need chunk 0 to be `INITIALIZED`.

**Client: readiness.** `$@q` is not a readiness edge (LLP 0161 B1). It
adds no dependency, reference, list entry or self patch (B5). So the
readiness edges and the group counts are those of `ρ(I)`, and the
group lemma of B19 holds unchanged. No position of `P` needs a ready
list, a patch or an order certificate. A chunk is an object, so the
revival deletes no position of `P`. `MRQX` has no `undefined`, so
R-087 is not used.

**Delivery.** Read A1–A7 of LLP 0161 B1 for `MRQX`:

- **A1.** The readiness edges are those of `ρ(I)`, so they form the
  DAG of B19 N6. A1 does not restrict `$@`.
- **A2–A6.** As for `MRF`. `MRQX` has no path reference.
- **A7.** As in B6: the value of `q` is the decoded result of `P`,
  which is not a Promise, and a decoded value has no callable `then`.
  The value of a chunk `q′` holds the chunk for `q` at a nested slot,
  which is not the value of a chunk.

LLP 0161 B2 holds with its `MRQX` exception: the chunk for `q` is named
by one or more `$@` in row 0 and in the row of each `q′` of item 2,
and by no other row. The proposed per-registration transfer uses LLP 0161 B5. Each
registration `then(f, g)` through any position of `P`, in any row, is
a registration on the one chunk for `q`. The proposed per-registration rule calls `f` once with the value of
`q` and no receiver when a resolve function is present, leaving `g`
unused. The count is per
registration, not per position or per row. A registration made
through a row at `q′` before or after the row at `q` arrives gets the
same value. B3–B11 of LLP 0161 do not depend on the number of
markers or of rows that name the chunk.

**Observation.** The observation of B19 holds with the Promise alias
partition of B7, with the positions in the rows at `q′` included. An
equivalent pair of Promise positions holds the one chunk for `q`.
Distinct Promises have distinct tasks and IDs, and so decode to
distinct chunks. This is the Promise handle identity of LLP 0107 B1,
with no new observation.

**Completed agreement.** Take two completed schedules of an input of
`MRQX` with any job order, batch composition, read completion order,
flush cut, byte partition, order of the retries of the Promises and
interleaving of calls. The open LLP 0159 B7 transfer for `MRQX` compares the B19 tree,
values, presence, order, Promise outcomes and Promise alias partition
modulo renaming of IDs.

**Reachability.** This section gives, at the pin, the arm that each
admitted visit takes and the client step that each admitted marker
takes. It does not show that a given input or schedule occurs, and it
runs no probe.

**Liveness.** It needs normal completion: A2 and A5 of LLP 0161 B1,
the service of LLP 0159 B8 and B19, and the fulfillment of each
Promise (B1 item 3). Under these premises the one value reaction of
each `P` runs, `q` is retried once, its row is written, its pending
unit is paid, and the close follows. `$@q` adds no wait and the
buffered ledger edge is never flushed or waited on, so each group
completes as for `ρ(I)`. Liveness does not give reachability, and
agreement does not give liveness.

**Open obligations.** The proposed B2–B8 transfer to `MRQX` concerns
the pinned flag-on build without authored ledger use and the
ledger-off profile of LLP 0134. All-order coverage coverage remains open.

**First missing obligations.** Each case is outside `MRQX`.

- **A first home in a Promise row.** For example `P` only in the
  result trees of two Promises. The job of the first visit, the creator of
  `q` and the reservation of `q` then depend on the order of the
  retries. No certificate indexed by the first retry is given.
- **A position with a list holder.** The first home and the unit of a
  later visit then depend on the place of the outline of the list in
  the walk of its holder, and the row of the list is parsed nested in
  the parse of its holder. Not composed for `$@q` here. B13 describes
  the case under the first-home guard G (`MRQXDE`). A first root-job
  position with a list holder stays open.
- **A shared Promise as the whole result of a Promise.** Excluded by
  B19 item 4, as in B9.
- **The leaves of B20–B28 with `MRQX`.** B12 gives the leaves of
  B20–B26 (`MRQXD`). The leaves of B27 and B28 stay open, as in B10.
- **Same-holder shared Promises of B1 in one input with `MRQX`.** Given
  by B12.
- **The shared records, arrays, Maps and Sets of B29–B32 in one input
  with `MRQX`.** Not composed here. LLP 0159 B36 composes them with
  B12 (`MRAMQXD`).
- **The other cases of B9.** As in B9.
- **decoded convergence.** LLP 0156 B26 gives the hint inventory of `MRQX`, as a
  subclass of `MRAMQXD` of LLP 0159 B36. No final-tree lift of
  LLP 0162 is given for `MRQX`. The renderer identity reads stay
  undeclared. The lift is deferred.

No model run checks `MRQX`.

### B12: Same-holder and root-first shared Promises with the leaves of `MRD`

Prose-only. This section puts the shared Promises of B1 and of B11 in
one input with the leaves of LLP 0159 B20–B26. It adds no leaf kind, no
shared kind and no holder kind. In this section B1–B12 are sections of
this LLP, and B19–B35 and P1–P4 are those of LLP 0159.

**The class.** Let `MRQXD` be `MRD` (B26) with the change of B1 to item
6 of B19, under items 2–4 of B1, where each shared Promise `P` is of
one of two kinds:

1. **Kind S.** `P` satisfies item 1 of B1: all its positions are
   nested slots of one holder `H`, which is 0, a Promise task `q′` or a
   list task `L`.
2. **Kind X.** `P` satisfies items 1–3 of B11: its first home is a
   nested slot of row 0, at least one position is a nested slot of the
   W2 walk of the row of another Promise `q′`, and no position has a
   list holder.
3. **Leaves.** The leaves are those of `MRD`, each with the premises of
   its section, as in item 2 of B10.
4. **One position.** Every record, array, Blob, Map, Set, unshared
   Promise and Date keeps one position. The input has no shared
   record, array, Map or Set: none of the shared nodes of B29–B32,
   also as combined in B33–B35.

No position of a shared Promise of either kind is the result of a
Promise (B19 item 4). A kind S Promise has one holder, and a kind X
Promise has the holder 0 and at least one other holder, so the kinds
are disjoint. A shared Promise with all its positions in row 0 is of
kind S. An input can have any finite number of shared Promises of each
kind. The holder `H` of a kind S Promise can be any task of the input:
row 0, a list, an unshared Promise or a shared Promise of either kind.
The `q′` of item 2 can be any Promise other than `P`, unshared or of
either kind, at any holder. By item 2 of B1 no `q′` is below the result
of `P`. So `MRQ`, `MRQD` and `MRQX` are subclasses of `MRQXD`. For
example, `R` can have the fields `a: P`, `b: [S, S]`, `t` a long text
and `p: Promise⟨{x: P, m: Map⟨1n ↦ T, NaN ↦ T⟩, u: undefined}⟩`, with
`P` of kind X, `S` of kind S in row 0, `T` of kind S in a list, and
`P` fulfilled with a valid Date.

**Reduction.** Let `ρ(I)` be the input of `MRD` that has a short string
at each later position of each shared Promise of an input `I` of
`MRQXD`, of either kind. Each leaf of `I` is at the same slot in
`ρ(I)`, and each Promise of `ρ(I)` is at its first home. So `ρ(I)`
satisfies item 6 of B19 and the premises of B20–B26. The explanation reads
each step of `I` as the step of `ρ(I)` at the same slot, plus the later
visits of B2 and B11.

**First visits by holder.** Each first visit is fixed by the input:

- **Kind S.** The first home is the first position of `P` in the walk
  of `H`, and all visits of `P` are in that one synchronous walk (B2).
- **Kind X.** The first home is the first position of `P` in W1, in the
  root job, and each visit in a row at `q′` is in W2 of the retry of
  `q′` (B11). The induction of B11 needs only this: each Promise task
  is made in a job of its holder, and its retry runs in a later work
  batch (N2 and P2 of B19). This holds for the task of a kind S
  Promise, which is made at its first home in the walk of its holder
  (B2), and for a list task, which is made and retried in the walk of
  its holder. A leaf makes no task: a long text reserves an ID and
  queues a pair (B20). The proposed kind X correspondence uses the root job for the first visit and the post-root work batches for visits in Promise rows.

The first visit of each `P`, of either kind, misses and runs the
default arm of B2. It makes one task `q`, one ID, one pending unit, one
status reaction and one value reaction, and writes `{q, $@q}` (5034).
The creator of `q` is the unit of `H` (kind S) or the root unit `u0`
(kind X).

**Server: later visits.** No writer replaces the entry of `P` (B2,
B11), and the leaves add no key (B10). So each later visit of either
kind reads `{q, $@q}`
(`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).
The context test is false, and `modelRoot` is not `P` (B2, B11). So the
visit takes the reuse arm and returns the stored `$@q`
(`Source packages/react-server/src/ReactFlightServer.js:5021@f732f2ad70f3`),
with no read of `P.status` and no descent into the result `W` of `P`.
A leaf step makes no lookup that hits and calls no
`recordUnitReference` (B10, server: leaf steps). So the leaves do not
change a first visit or a later visit, and each hit other than a later
visit of a shared Promise is an own-root hit with no call.

**Ledger flag: per-unit union.** Each task retry sets the running unit
to the unit of its own task
(`Source packages/react-server/src/ReactFlightServer.js:7720@f732f2ad70f3`)
and restores the earlier unit on exit
(`Source packages/react-server/src/ReactFlightServer.js:7724@f732f2ad70f3`).
A list retry nested in a walk restores the unit of that walk. So the
running unit at a later visit is the unit of the row that holds the
position: `u0`, `uq′` or `uL`. The ID `q` is not the ID of that unit:
for kind S, `q` is reserved after the ID of `H` (B3); for kind X, `q`
is not 0 and not `q′` (B11). So no call returns at the own-row test
(`Source packages/react-server/src/ReactFlightServer.js:1279@f732f2ad70f3`).
Each call is the step of B3 for its unit. So, with the flag on, the
dirty references of the unit of a row `r` are exactly the union of
these two sets, as one ID or a Set of IDs:

- the IDs of the kind S Promises with the holder `r`;
- the IDs of the kind X Promises with a later position in `r`. For
  `r = 0` this excludes a Promise whose only position in row 0 is its
  first home. For `r = q′` each kind X position is a later one. For
  `r = L` this set is empty.

Each ID is added once, a unit is appended to the dirty list once, at
its first call, and no other unit is dirty. No long-text ID, list ID or
Date adds a dirty unit or a dirty reference. The order of the units in
the dirty list and the order of a Set depend on the order of the
retries, but no step reads them. Each call keeps `J1`–`J6` of LLP 0156
B12.

**Buffered.** No authored ledger use occurs, so the declarations stay
`null`, and each completion returns at the buffered test
(`Source packages/react-server/src/ReactFlightServer.js:6106@f732f2ad70f3`),
before the loop over the dirty list. No unit is declared, no reference
is emitted, no ledger row is queued, and the dirty references are never
read, sent or cleared (LLP 0112 B8, buffered edge). The ledger-off
build makes no call and queues the same rows, so J5 holds. The flag
adds no ID, pending unit, row, wait or service dependency.

**Dedupe isolation.** The keys are those of `ρ(I)` and the Promise keys
of B2 and B11. The entry of a kind S Promise is read only in the walk
of its holder. The entry of a kind X Promise is read by other tasks
only at its later visits in the rows at `q′`. So LLP 0159 B4 holds.

**Debt per identity and per slot.** Each distinct Promise node, of
either kind or unshared, reserves once, at its first visit. Each leaf
slot has one owner (B10, owner slots), which is walked once. A later
position of either kind walks no owner, because the reuse arm does not
descend into `W`. So the formula `AT` of B10 holds for `MRQXD`, with
`nP` the number of distinct Promise nodes and `nT` the number of
long-text slots, each counted once, and the lifetime pending count adds
`2 nT` to the count of B4. The pending unit of each `q` is paid only
when the row at `q` is written, and the response does not close while
a Promise or a pair is pending (B19, B20). So each row at `q` and each
pair is written before the close.

**Order.** The rows, their IDs, their creators and P1–P4 are those of
`ρ(I)`. Only the text of the rows that hold a later position changes:
each such position holds the JSON string `"$@q"`, and each row stays a
model row with a newline end and no length header. The proposed framing correspondence uses LLP 0100 at the completed-row
boundary. Its transfer across general byte partitions remains open. The order facts are these:

- **Kind S.** P2: the row of `H` precedes the row at `q`.
- **Kind X.** P2 for row 0 only: row 0 precedes the row at `q`. A row
  at `q′` can come before or after the row at `q`, and the explanation uses
  no order between them (B11).
- **Text pairs.** P4 with the holders of `ρ(I)`. A long text at a slot
  of a row, which can be row 0, the row of `H`, a row at `q′` or a list
  row, has its pair pushed in the walk of that row, before the row. A
  long text in `W` or as the whole result of `P`, of either kind, has
  its pair pushed in the retry of `q`, before the row at `q` (B10). The
  marker `"$t"` is in one row, the row of the holder of its slot, and
  `$@q` never names `t`. The regular queue is FIFO under every flush
  cut (LLP 0135 B5), and the regular loop writes a pair in one step
  (B20). So each pair precedes the one row that names it, on the wire
  and at the client, and chunk `t` is `INITIALIZED` at each parse of
  that row, at each `then` through any position of `P` and at a late
  `then` after the end (B10).

**Client: one chunk for each `q`.** The parse of each row that holds
`$@q` revives it with `getChunk` for `q` (B5). For kind S these are the
row of `H`; for kind X, row 0 and the rows at `q′`. The receipt of the
row at `q` resolves the chunk in the map, or makes it
(`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
The map has no step that removes it, and the normal close changes only
a `PENDING` chunk and removes none
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`;
LLP 0161 B7 item 5). So in every order of these parses and that
receipt, there is one chunk object for each `q`, and each position of
`P` holds it. No parse of a row at `q′` reads a path or a value of
chunk 0 (B11). The client allocates one text chunk for each long-text
slot and revives each `$D` once, in the one parse of its row. A Date
that is the whole result of `P`, of either kind, is allocated once, in
the parse of the row at `q`. So the once-only allocation of B19 holds.

**Client: readiness.** The markers are those of `ρ(I)` and `$@q` at
each later position. `$@q` is not a readiness edge and adds no
dependency, reference, list entry or self patch. `"$t"` is an edge to a
text chunk that is `INITIALIZED` at each parse of its row, so it never
waits. `$undefined`, the special-number markers, `$n` and `$D` name no
chunk (B10). So the group counts are those of `ρ(I)`, and no position
of `P` needs a ready list, a patch or an order certificate.

**Client: R-087.** R-087 is applied once to each plain record, in the
one parse of the row of the holder of its slots: row 0, a row at `q′`,
the row of `H`, a list row or the row at `q`. A later position of
either kind does not revive `W` again. A position of `P` holds a chunk,
which is an object, so the revival does not delete it. An `undefined`
result of `P` is the value of chunk `q`, not a record field, so it
deletes nothing (B10). R-087 is not applied to array indices, list or
pair indices, Map keys or values, Set members or Promise results
(B21).

**Maps and Sets.** Only a kind S Promise can be a Map value or a Set
member, because a kind X Promise has no list holder. Map keys are
leaves or short scalars (B19 item 3), so no Promise is a key. A Set
member is a leaf, a short scalar or a node, and a Promise member is
allowed. The argument of B10 holds unchanged: each key and member is
revived in the parse of the list row, before construction; a chunk is
an object and no chunk is SameValueZero to a leaf or a scalar;
distinct Promises of either kind have distinct IDs and so distinct
chunks, and a native Set holds one Promise at most once; and the leaf
and scalar keys and members are distinct as authored. So each decoded Map and Set has the authored
keys or members, in order, with the authored size. The mapper runs once
for each list (LLP 0159 B15).

**Dates and whole results.** Each valid Date is at one slot. A nested
Date makes no lookup. A Date that is the whole result of `P`, of either
kind, misses, writes no path entry, and is one `$D` in the row at `q`
(B10). Each registration on chunk `q`, through any position of `P` in
any row, gets that one Date. Across runs the certified comparison is
kind and epoch, not object identity (LLP 0161 B19). This adds no Date
identity observation. A leaf as the whole result of a kind X Promise is
read as in B10 for kind S, because the retry of `q` and its row do not
depend on the holders of `P`.

**Delivery.** Read A1–A7 of LLP 0161 B1 for `MRQXD`:

- **A1.** The readiness edges are those of `ρ(I)`, read by LLP 0161
  B13–B19 for the leaves, so they form the DAG of B19 N6. A1 does not
  restrict `$@`.
- **A2.** `MRQXD` has no path reference, because it has no shared
  record, array, Map or Set (item 4).
- **A3–A6.** As in LLP 0161 B13–B19 at each leaf slot, and as in B6
  for `$@`.
- **A7.** The value of each chunk `q` is the decoded result of `P`, a
  value of `MRD` that is not a Promise, so it has no callable `then`
  (B10). A chunk at a nested slot is not the value of a chunk.

LLP 0161 B2 holds with its `MRQXD` exception: the chunk of a kind S
Promise is named by `$@` in the row of its holder only, and the chunk
of a kind X Promise by `$@` in row 0 and in the rows at its `q′` only.
The proposed per-registration transfer uses LLP 0161 B5: each registration with a resolve
function, through any position of `P` in any row, calls it exactly
once with the value of `q`, which can be a leaf, and never calls the
reject function. B3–B11 of LLP 0161 do not depend on the number of
markers or of rows that name a chunk.

**Observation and completed agreement.** The observation of `MRD` holds
at each slot, and the Promise alias partition of B7 holds at each
Promise position of either kind, in every row. Take two completed
schedules of an input of `MRQXD` with any job order, batch composition,
read completion order, flush cut, byte partition, order of the retries
of the Promises and interleaving of calls. The open LLP 0159 B7 transfer for `MRQXD` compares the `MRD` tree,
values, presence, order, R-087 projection at plain-record fields,
SameValue special numbers and BigInts, Date kind and epoch, Promise
outcomes and Promise alias partition modulo renaming of IDs.

**Reachability.** This section gives, at the pin, the arm that each
admitted visit takes and the client step that each admitted marker
takes. It does not show that a given input or schedule occurs, and it
runs no probe.

**Liveness.** It needs normal completion: A2 and A5 of LLP 0161 B1, the
service of LLP 0159 B8 and B19, the fulfillment of each Promise (B1
item 3), and the flush service that writes each pair (B20, debt). Under
these premises the one value reaction of each `P` runs, `q` is retried
once, its row is written and its pending unit is paid, each pair is
written, and the close follows. `$@q`, the leaves and the buffered
ledger edge add no wait, so each group completes as for `ρ(I)`.
Liveness does not give reachability, and agreement does not give
liveness.

**Open obligations.** The proposed B2–B11 transfer to `MRQXD` uses
the `MRD` observation and concerns the pinned flag-on build without
authored ledger use and the ledger-off profile of LLP 0134. All-order coverage
coverage remains open.

**First missing obligations.** Each case is outside `MRQXD`.

- **A shared Promise as the whole result of a Promise.** Excluded by
  B19 item 4, as in B9.
- **A cross-holder position with a list holder, or a first home in a
  Promise row.** As in B11. No certificate for the unit of a later
  visit in a list or for a first visit indexed by the first retry is
  given here. B13 describes a later visit in a list under the first-home
  guard G (`MRQXDE`). A first root-job position with a list holder
  stays open.
- **Invalid Dates (B27) and a Date at two slots (B28).** As in B10.
  Date keys and members and array holes are outside `MRD`.
- **The shared records, arrays, Maps and Sets of B29–B32, also with
  the leaves of B33–B35.** Not in `MRQXD`. LLP 0159 B36 composes them
  with `MRQXD` (`MRAMQXD`), and LLP 0161 B29 gives the client steps.
- **The other cases of B9.** As in B9.
- **decoded convergence.** LLP 0156 B26 gives the hint inventory of `MRQXD`, as a
  subclass of `MRAMQXD` of LLP 0159 B36. No final-tree lift of
  LLP 0162 is given for `MRQXD`. The renderer identity reads stay
  undeclared. The lift is deferred.

No model run checks `MRQXD`.

### B13: Root-first shared Promises with later positions in lists

Prose-only. This section extends kind X of B12 to positions in Map
values, Set members and nested slots of a list. It admits them only
under a first-home guard on the input. It adds no leaf kind, no other
shared kind and no change to kind S. In this section B1–B13 are
sections of this LLP, and B19–B35 and P1–P4 are those of LLP 0159.

**The hazard.** The outline of a Map or Set retries its list task at
once, in the frame of the walk that visits the Map or Set
(`Source packages/react-server/src/ReactFlightServer.js:4350@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4371@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4245@f732f2ad70f3`;
lines 4351 and 4373 of `ReactFlightServer.js` make the call). So a list
of row 0 is walked in the root job, before the later fields of `R`.
For `R = {m: Map⟨1 ↦ P⟩, a: P}` the first visit of `P` is index 1 of
the pair in the walk of the list of `m`, not the field `a`. The miss
then runs in the list frame, and the creator of `q` is the unit of
that list. B11 does not cover this, and the guard G below excludes it.

**Root-job positions.** A position of `P` is a **root-job position**
if the path from `R` to it passes through no Promise node. Its holder
is 0, or a list task whose Map or Set is reached from `R` through
inline nodes and lists only. Each other position is a **deferred
position**: its path passes through at least one Promise node. The
holder of a deferred position is a Promise task `q′`, or a list task
below a Promise.

**Root-job order.** The root job visits the root-job positions in one
synchronous order: W1 in its walk order, with the W3 walk of each list
put in at the visit of its Map or Set (B19, walk lemma, Map or Set
step). Nested lists are put in the same way. The input fixes this
order, as it fixes the walk order of W1 (B11).

**The class.** Let `MRQXDE` be `MRQXD` (B12) with kind X replaced by
kind XE. Kind S, the leaves and item 4 of B12 are unchanged. A shared
Promise `P` is of **kind XE** if:

1. **Root first home.** At least one position of `P` has the holder 0,
   and each such position is a nested slot of row 0, as in B11 item 1.
2. **Other holders.** At least one position of `P` has a holder other
   than 0. Each such position is one of these:
   - a nested slot of W2 of the row of another Promise `q′`, as in B11
     item 2;
   - a nested slot of a list `E` with the task `L`: a Map value (index
     1 of a pair), a Set member, or a key of a record or an index of an
     array on a path from a pair or a member that passes through no
     chunk node.
   No position of `P` is the result of a Promise (B19 item 4). No
   position is a Map key, because each Map key is a short scalar
   (B19 item 3) or a leaf of `MRD`.
3. **First-home guard (G).** The first root-job position of `P` in the
   root-job order has the holder 0. This position is the first home
   `f` of `P`.
4. **Acyclic.** As in B12, item 2 of B1 holds. So no list that holds
   `P` is below the result of `P`.

Two input conditions give G, and an input can use both:

- **G1: root before each list.** Take each Map or Set `M` with the
  holder 0 whose list subtree, through inline nodes and inner lists but
  not through a Promise, holds a position of `P`. The first position of
  `P` with the holder 0 comes before `M` in the walk order of W1. That
  position is not below `M`, so the whole W3 frame of `M` comes after
  it.
- **G2: lists below a Promise.** Each position of `P` with a list
  holder is a deferred position. Then no list position is a root-job
  position, and G follows from item 1.

Under item 1, G holds if and only if G1 holds. G2 is the case with no
such `M`. Examples: `{a: P, m: Map⟨1 ↦ P⟩}` and
`{a: P, m: Map⟨1 ↦ Set⟨{x: P}⟩⟩}` satisfy G1.
`{p: Promise⟨Map⟨1 ↦ P⟩⟩, a: P}` satisfies G2 in either field order.
`{m: Map⟨1 ↦ P⟩, a: P}` and `{s: Set⟨P⟩, a: P}` do not satisfy G and
are not in `MRQXDE`.

A kind S Promise has one holder and a kind XE Promise has at least
two, so the kinds are disjoint. Kind X of B12 is kind XE with no list
position: then G holds by item 1. So `MRQXD` is a subclass of
`MRQXDE`, and so are `MRQ`, `MRQD` and `MRQX` (B12). `MRQXDE` has no
shared record, array, Map or Set (item 4 of B12), so no structural
alias of B29–B35 is in the same input.

**Reduction.** For the structural and accounting comparison, let
`ρ(I)` replace each later position of each shared Promise of either
kind by a short string. This is a comparison of slots and counts, not
a claim of successful allocation or execution of replacement rows.

**Distinctness count (also for B12).** Choose replacement strings
globally distinct and different from the short strings in the fresh
trees. There are at most `2^31` rows that hold these slots, by the
B19/B20 ID bound, including row 0. Each serialized model row has at
most `2^53 - 1` UTF-16 units by the representable-string premise
(LLP 0128 B3). Each short string slot and each later Promise position
contributes at least one unit in its holder's row, in disjoint spans.
So the number of forbidden strings plus the number needed is less
than `2^84`. Six-unit strings drawn from U+4E00 through U+8DFF alone
give `(2^14)^6 = 2^84` candidates. These are well-formed short strings
and none starts with a dollar sign. Thus the replacements can be
chosen without collisions. A native Set holds
`P` at most once, a leaf of `MRD` is not a short string, and a node is
not a string. So each Set of `ρ(I)` keeps its size and order, and its
scalar members stay distinct by value (B19 item 3). Each leaf of `I` is
at the same slot in `ρ(I)`, and each Promise of `ρ(I)` is at its first
home. So the comparison preserves the structural and leaf premises
of B19 and B20–B26. The explanation reads each step of `I` as the step of `ρ(I)` at the same
slot, plus the later visits below.

**Server: first visit and creator.** Kind S is as in B12. For kind XE:
each list task is made and retried in the frame of the walk of its
holder (4245,
`Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
Each Promise retry runs in a work batch after the job of its holder
(N2 and P2 of B19). By induction on the nesting of Promises, every
deferred position is visited after the root job ends. Every root-job
position is visited in the root job, in the root-job order. By G the
first of them is `f`. The proposed first-visit correspondence uses `f` in the root job.

At `f` the walk is W1. Each list frame that ran before `f` restored the
running unit on exit
(`Source packages/react-server/src/ReactFlightServer.js:7724@f732f2ad70f3`).
So the running unit at `f` is the root unit `u0`. `P` misses and takes
the default arm of B2. It makes one task `q`, one ID, one pending unit,
one status reaction and one value reaction, and writes `{q, $@q}`
(3512, 5034). With the flag on, the creator of `q` is the current unit
for the request, which is `u0`
(`Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:1189@f732f2ad70f3`).
The proposed comparison aligns the first-visit job, reservation of `q` and its creator across schedules.

**Server: no writer replaces the entry.** As in B11 and B12. A list
task writes the by-value entry of its list `E` (3512, 7800), and each
pair and each record or array below it gets a path entry. None of
these has `P` as its key. The thenable arm returns before the path
write (5059), so `P` never gets a path entry. The value reaction writes
no entry (1846), and no result is a Promise.

**Server: later visits in a list.** Take a later visit of `P` in W3 of
a list `L`: at a root-job position after `f` (G), or at a deferred
position after the root job. The list task has a `null` key path and a
false implicit slot
(`Source packages/react-server/src/ReactFlightServer.js:4234@f732f2ad70f3`,
line 4235 of `ReactFlightServer.js`). So the context test is false
(`Source packages/react-server/src/ReactFlightServer.js:5006@f732f2ad70f3`).
`modelRoot` is `null` at each W3 visit (B19, walk lemma), so the
current-root test (5015) is false. The visit takes the reuse arm
(`Source packages/react-server/src/ReactFlightServer.js:5021@f732f2ad70f3`)
and returns the stored reference `$@q`
(`Source packages/react-server/src/ReactFlightServer.js:5024@f732f2ad70f3`).
It does not read `P.status`. It makes no task, ID, pending unit,
reaction, row, path entry or outline, and visits no slot of the result
of `P`. The later visits in W1 and W2 are those of B11. A list frame
restores the unit of the enclosing walk on exit (7724), so a later
visit in W1 after a list frame still has the running unit `u0`.

**Server: running unit and ledger.** With the flag on, the reuse arm
calls `recordUnitReference` with the running unit (5022, 1176). In W3
of `L` the running unit is the unit `uL` of `L`
(`Source packages/react-server/src/ReactFlightServer.js:7720@f732f2ad70f3`),
and its ID is `L`. `L` and `q` are distinct IDs from `nextChunkId`
(`Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`).
So no call returns at the own-row test (1279), and each call is the
step of B3 for `uL`. With the flag on, the dirty references of the
unit of a row `r` are the union of these two sets, as one ID or a Set
of IDs:

- the IDs of the kind S Promises with the holder `r`;
- the IDs of the kind XE Promises with a later position in `r`. For
  `r = 0` this excludes a Promise whose only position in row 0 is its
  first home. For `r = q′` and `r = L` each kind XE position is a later
  one.

No other unit is dirty. The declarations stay `null`, so each
completion returns at the buffered test (6106), and no ledger row is
queued. The ledger-off build makes no call and returns the same `$@q`.
So J1–J6 of LLP 0156 B12 hold and both builds queue the same rows.

**Dedupe isolation.** The keys are those of `ρ(I)` and the Promise keys
of B2 and B11. The entry of a kind XE Promise is read by other tasks
only at its later visits in the rows at `q′` and in the rows at lists.
These are hits of a Promise reference. So LLP 0159 B4 holds.

**Tokens, IDs, debt and order.** Each chunk node is visited once. The
rows, IDs, creators, charges, `AR`, the lifetime pending count, `AT`
of B10 and P1–P4 are those of `ρ(I)`. The leaf steps, owner slots, text
pairs, R-087 and Dates are as in B12, because each leaf is at the same
slot and a later position walks no owner. Only the text of the rows
that hold a later position changes. Each such row holds the JSON
string `"$@q"` at each later position, and LLP 0100 supplies the proposed framing interpretation (B4).

- **Root-job list.** The row at `L` is queued in the root job, before
  row 0 (P1). The row at `q` is queued in the retry of `q`, after the
  root job (P2). So the row at `L` precedes row 0, and row 0 precedes
  the row at `q`.
- **Deferred list.** The row at `L` precedes the row of its holder
  (P1). No order between the row at `L` and the row at `q` is given,
  and the explanation uses none.
- **Debt.** As in B11: the row at `q` is written before the close.

**Client: one chunk for `q`.** Each row at `L` is parsed once, nested
in the parse of its holder (B19, U1). The revival of each `$@q` in it
calls `getChunk` for `q`
(`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
A parse before the receipt of the row at `q` is before the close
(debt), so `getChunk` returns the chunk in the map or makes the one
pending chunk. A parse after that receipt finds the chunk in the map,
also after the normal close. Of the chunks of the domain, the normal
close changes only a `PENDING` chunk (LLP 0161 B7 item 5). So each
position of `P`, in row 0, in a row at `q′` or in a row at `L`, holds
the one chunk for `q`. The parse of a list row reads no path and no
value of chunk 0.

**Client: readiness.** `$@q` is not a readiness edge and adds no
dependency (LLP 0161 B1, B19 group lemma). So the parse of each list
ends with a dependency exactly when it does for `ρ(I)`, and the group
counts are those of `ρ(I)`. The `$@` adds no wait to a list, to its
outer list or to its holder.

**Client: Maps and Sets.** `createMap` and `createSet` build the
collection from the parsed list
(`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`).

- **Map.** The keys are those of `ρ(I)`, distinct as in B12. The chunk
  for `q` can be the value at more than one key. Map values need not
  be distinct, so the Map keeps all its entries, in order.
- **Set.** `P` is at most one member of a Set. Each other member
  decodes to a short scalar, to a leaf value of `MRD`, to a node made
  in this parse, or to the chunk of another Promise, which has another
  ID and so another chunk. None of these is the chunk for `q`. So the
  decoded Set has the size and order of the authored Set.

**Delivery.** A1–A7 of LLP 0161 B1 are read as in B12. A7: the chunk
for `q` at a Map value or a Set member is not the value of a chunk.
LLP 0161 B2 holds with its `MRQXDE` exception: the chunk of a kind XE
Promise is named by one or more `$@` in row 0, in rows at `q′` and in
rows at lists, and by no other row. Each registration `then(f, g)`
through any position of `P`, also through `Map.get` or a Set
iteration, is a registration on the one chunk for `q`. The proposed delivery rule calls a present `f` once with the value of
`q` and no receiver, leaving `g` unused. The count is per
registration, not per position or per row.

**Observation and agreement.** The observation of `MRD` holds with the
Promise alias partition of B7, with the list positions included. This
is the Promise handle identity of LLP 0107 B1, with no new observation.
The open comparison for `MRQXDE` requires agreement on this observation
across completed schedules, modulo renaming of IDs.

**Reachability and liveness.** As in B12. No probe is run, and no
input or schedule is shown to occur.

**Open obligations.** The proposed transfer of B2–B9, B10–B12 and the
`MRD` observation to `MRQXDE` concerns the pinned flag-on build without
authored ledger use and the ledger-off profile of LLP 0134. The all-order coverage
obligation remains open for these profiles.

**First missing obligations.** Each case is outside `MRQXDE`.

- **A first root-job position with a list holder** (G fails), for
  example `{m: Map⟨1 ↦ P⟩, a: P}`. The first visit is then in a list
  frame of the root job, with the creator `uL`. No certificate is
  given.
- **No position with the holder 0**, for example `P` only in lists or
  only in Promise rows. As in B11 and B12.
- **A shared Promise as the whole result of a Promise.** Excluded by
  B19 item 4.
- **Shared records, arrays, Maps and Sets in the same input.** No
  composition with `MRAMXD` of LLP 0159 B35 or with `MRAMQXD` of its
  B36 is given for kind XE.
- **Hints.** LLP 0156 B26 covers `MRAMQXD`, and `MRQXDE` is not a
  subclass of it. No hint claim is made for kind XE.
- **The other cases of B9 and B12.** As there.
- **decoded convergence.** No final-tree lift of LLP 0162 is given for `MRQXDE`. The
  renderer identity reads stay undeclared. The lift is deferred.

No model run checks `MRQXDE`.

<a id="b14"></a>
### B14: Check concrete shared Promise owners and references

TLA tree/l4/flight-wire/TraceSharedPromise.tla#FirstVisit
TLA tree/l4/flight-wire/TraceSharedPromise.tla#LedgerReferences
TLA tree/l4/flight-wire/TraceSharedPromise.tla#SharedReads

In the production Node build at bd1b10d8245d use one pending
Promise twice in a record, twice in a Map list, twice in another
Promise result, or first in the root then twice in each of the
latter two holders. Use left and right with a one-element array on
the right. In the combined layout settle the two Promises in both
orders. Render each with and without an enclosing bit ledger capture.
The build flag stays fixed. The capture makes no ledger write.

During task creation check the creator ID and one-unit increase of
pendingChunks for this exact Promise. Record the holder and row ID
at each recordUnitReference call. Check the emitted references and
one delivered definition against stock bytes in a separate process.
The Map list can appear before the root on the wire even though
the root owns creation. Compare repeated holder edges with the
deduplicated F rows. The capture total is false. Demand before input
and after EOF. Require the same handle and answer object at every
site. The state walk accumulates the expected set of holder IDs as
it visits references. It does not model internal scheduling or other
holders, ledger writes, cycles or arbitrary sharing.

## Boundary contract

**Premises.** An input of `MRQ` (B1), of `MRQX` (B11), of `MRQXD`
(B12, with the premises of LLP 0159 B20–B26) or of `MRQXDE` (B13,
with the same premises and the first-home guard G) with the
premises of LLP 0159 B1,
B12–B15, B17 and B19, in the pinned build with the ledger flag on or in
the ledger-off profile of LLP 0134, and the production client with
A1–A7 of LLP 0161 B1 read for `MRQ` (B6) or for `MRQX` (B11).

**Proposed correspondence.** The first-visit rule assigns one task,
ID, pending unit, status reaction and value reaction to each shared
Promise.
Each later visit returns the same `$@q`. With the flag on, it records
`q` once in the buffered dirty references of the unit of its holder,
and no ledger row is sent. Each position decodes to the same chunk, and
the delivery obligation calls each registration with a resolve
function once, with that chunk's value. The proposed completed-pair
comparison uses the LLP 0159 B19 observation and the Promise handle
alias partition of LLP 0107 B1.
For an input of `MRQD` (B10), with the premises of LLP 0159 B20–B26,
each leaf slot is visited once, each long-text pair precedes the one
row that names it, the leaves add no wait and no ledger reference, and the proposed completed-pair comparison uses `MRD` with the same
alias partition. For an input of `MRQX` (B11), the first visit of each
shared Promise is in the root job. Each later visit, in row 0 or in
the row of another Promise, returns the same `$@q` and, with the flag
on, records `q` in the buffered dirty references of the unit of its
own row. Each position decodes to the one chunk for `q`, whatever the
order of the rows at `q` and at the other Promises. The candidate completed-pair comparison uses the LLP 0159 B19
observation with the same alias partition. For an input of `MRQXD` (B12), each first visit is fixed:
in the walk of the holder for a kind S Promise and in the root job for
a kind X Promise. With the flag on, the buffered dirty references of
the unit of each row are the union of the IDs of the kind S Promises of
that row and of the kind X Promises with a later position in it. Each
leaf slot is visited once, each long-text pair precedes the one row
that names it, and the proposed completed-pair comparison uses `MRD` with the same
alias partition. LLP 0159 B36 explains the proposed combination of `MRQXD` in one input with `MRAMXD` (`MRAMQXD`). For an input of
`MRQXDE` (B13), the first visit of each kind XE Promise is at its root
first home in the root job, with the creator `u0`. Each later visit in
a list returns the same `$@q` and, with the flag on, records `q` in
the buffered dirty references of the unit of that list. Each position
in a list row decodes to the one chunk for `q`, and the proposed completed-pair comparison uses `MRD` with the same
alias partition.

## Sources

- OBSERVED B14, `Source packages/react-server/src/ReactFlightServer.js:1699@bd1b10d8245d`.
- OBSERVED B14, `Source packages/react-server/src/ReactFlightServer.js:3490@bd1b10d8245d`.
- OBSERVED B14, `Source packages/react-server/src/ReactFlightServer.js:1275@bd1b10d8245d`.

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
- `Source packages/react-server/src/ReactFlightServer.js:1176@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7720@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7724@f732f2ad70f3`
  give the running unit of a later visit in `MRQX`: the unit of the
  task whose retry runs the walk.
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
- `Source packages/react-server/src/ReactFlightServer.js:4350@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4371@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4245@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4234@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1189@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5024@f732f2ad70f3`
  give the nested list retry, its null key path, the IDs, the creator
  of a Promise task and the return of the reuse arm (B13).
- `Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`
  build a Map or Set from its parsed list (B13).
- LLPs 0100, 0107, 0112, 0134, 0156, 0159 and 0161 give the framing,
  the observation, the fixed `[p, p]` witness, the ledger bridge, the
  fresh trees and the delivery that this LLP composes.

## Invariants

For B1–B13 the proposed invariants require one task, ID and pending unit per shared Promise, and a dedupe entry with its Promise reference from the end of its first visit. Subsequent holder walks would return that reference. With the flag on, the ledger obligations are to record the shared-Promise IDs of each holder on its unit, list the unit once and keep declarations `null`. The decoding obligation maps every position of a shared Promise to the chunk for its ID. For `MRQX` the proposed first visit is in the root job, with later visits recording the ID on their own row units. For `MRQXD` the proposed dirty references contain the recorded IDs of both kinds. For `MRQXDE` the proposed kind XE first visit is at the root first home, with a later list visit recording the ID on the list unit. General source correspondence remains open.

## Model

TraceSharedPromise checks B14. No model checks the general class.

## Rulings

The same-holder composition is a source explanation. General producer-to-observation correspondence for these shared-Promise programs remains open.

the surplus-read and late-pipe failures each remain one
exact counted FAIL. All-order coverage is closed with no qualified pass, and its
coverage requirement is not met. No cutoff and no proof reuse. B7 applies
the Promise handle identity of LLP 0107 B1 and the observation of
LLP 0159 B19, and adds no ruling and no observation. `MRQ` has no
`undefined`, so R-087 is not used for `MRQ`. B10 applies R-087 to
`MRQD` at plain-record fields only. `MRQX` has no `undefined`, so
R-087 is not used for `MRQX`. B12 applies R-087 to `MRQXD` at
plain-record fields only, and B13 to `MRQXDE` in the same way. Decoded convergence
for `MRQ`, `MRQD`, `MRQX`, `MRQXD` and `MRQXDE` is deferred.

## Verification and completion

At bd1b10d8245d, `pnpm flight shared-promises` checks ten captures, twenty demand programs and 64 states. Duplicate task, extra pending unit, wrong creator and missing use violate `FirstVisit`. Repeated edge and changed total violate `LedgerReferences`. Split handle and lost result violate `SharedReads`. These are R-129 observations.

Keep three results apart.

1. **Checked abstract rules.** B14 checks the four fixed layouts only.
2. **Source correspondence.** B2–B8 and B10–B13 with the cited source lines and
   family LLPs. Run `pnpm check llp-refs` and `pnpm check pairing` on
   the exact committed archive. B14 adds a current replay for the named layouts.
3. **Gate grading.** Unchanged. This LLP adds no gate row and no pass.
