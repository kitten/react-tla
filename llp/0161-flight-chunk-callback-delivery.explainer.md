# Delivered callbacks on the root, Promise and list chunks of fresh trees

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0160](0160-flight-iterator-callback-delivery.explainer.md) describes
delivered callbacks on successful iterator sites. Its B10 leaves out
the root chunk, the Promise-result chunks and the collection chunks of
[LLP 0159](0159-flight-blob-root-fields.explainer.md). The lists of
these chunks differ from the lists of an iterator cell. They can hold
program functions and initialization references of the client in one
array, and the wake of one chunk can initialize other chunks in the
same synchronous step.

This LLP proposes a benign normal-success delivery correspondence for these chunks, at
React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, production profile,
for every finite input of `MRF` of LLP 0159 B19 under the premises of
B1. B1 fixes the domain. B2 separates the chunks that the program can
hold from the chunks that only the client holds. B3 gives the list
lemma for a model chunk with both kinds of entry. B4 gives transitive
synchronous fulfillment. B5 gives the exact count and argument of each
registration on an exposed chunk. B6 gives one fulfillment per
reference on an internal-only chunk. B7 gives the grant kinds and
their exact boundaries. B8 covers reentry by callbacks that return.
B9 lists the only order facts that hold. B10 separates
schedule-dependent order from observation equality. B11 admits the
same-row aliases of LLPs 0107 and 0117 in the base input and proves
their parser-local patches. B12 gives the limits. B13 reads B1–B11
for the long-text leaves of `MRL` of LLP 0159 B20, B14 for the
`undefined` slots of `MRU` of LLP 0159 B21, B15 for the special
numbers of `MRS` of LLP 0159 B22, B16 for the special-number keys
and members of `MRK` of LLP 0159 B23, B17 for the BigInt values of
`MRI` of LLP 0159 B24, and B18 for the BigInt keys and members of
`MRG` of LLP 0159 B25, B19 for the valid Date values of `MRD`
of LLP 0159 B26, B20 for the invalid Date values of `MRDN` of
LLP 0159 B27, and B21 for the shared valid Dates of `MRDS` of LLP
0159 B28. B22 admits the same-row aliases of the shared records and
arrays of `MRA` of LLP 0159 B29. B23 admits the cross-holder
references of `MRAX` of LLP 0159 B30, from Promise rows into the root
chunk. B24 admits the same-row aliases of the shared Maps and Sets of
`MRM` of LLP 0159 B31, with a list that is ready at its marker. B25
admits the cross-holder references to the shared Maps and Sets of
`MRMX` of LLP 0159 B32, from Promise rows into the root chunk. B26
reads B22 for the leaves of `MRD` in the shared records and arrays of
`MRAD` of LLP 0159 B33. B27 admits the same-row aliases and the
cross-holder references of `MRAMX` of LLP 0159 B34 together. B28
reads B27 for the leaves of `MRD` in `MRAMXD` of LLP 0159 B35. B29
reads B27 and B28 with the shared Promises of LLP 0164 B12 for
`MRAMQXD` of LLP 0159 B36, with a proposed root-first lemma for arbitrary
numbers of `$@` references.

B1–B29 add no model, probe or ruling. B30 checks one mixed pair. It gives no cutoff and no
All-order coverage qualified pass.

## Behaviour

### B1: Fix the domain and the premises

Prose-only. Take an input of `MRF` of LLP 0159 B19, with its base
input and the premises of LLP 0159 B1, B12–B15, B17 and B19. The
**domain** is the set of model chunks of the response: the root chunk
0, each chunk that a row of the root, of a Promise or of a list names,
and each chunk at an ID of the new work of LLP 0159 (`q`, `L` and
`b`), when the row of that chunk is a model row. A registry symbol row
is a model row whose JSON is a string
(`Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`).
A text or binary definition is installed before its first reader
(LLP 0134 B8, LLP 0159 B6), so no parse waits on it and it has no
list. The iterator cells and the stream chunks of the handles are the
domain of LLP 0160, not of this LLP.

A **reference** is an initialization reference of the client: the
object that `waitForReference` makes, with a handler, a parent, a key,
a mapper and a path
(`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
A **program function** is a function that the program, or a job of the
host for the program, passes to `then`.

A **readiness edge** from `H` to `t` is a marker in the row of `H`
that revives through `getOutlinedModel` with the ID `t`: a plain `$`
reference, a path reference, `$B`, `$Q` or `$W` (2664). Only a
readiness edge can make a parse wait. The marker `$@` **names** chunk
`t` as a handle. It returns the chunk and adds no dependency and no
list entry (3082), so it is not a readiness edge.

The premises are these:

- **A1, acyclic readiness.** The readiness edges between distinct
  chunks form a finite DAG. The only readiness edges from a row to its
  own ID are the same-row aliases of B11. For the new work this is N6
  and U2 of LLP 0159 B19, with no same-row alias, for `MRA` the
  same-row aliases of B22, for `MRAX` also the edges from rows at
  `q` to chunk 0 of B23, for `MRM` the same-row aliases of B24,
  for `MRMX` the edges from rows at `q` to chunk 0 of B25, for
  `MRAD` the edges of B26, for `MRAMX` the edges of B27, and for
  `MRAMQXD` the edges of B29.
  For the base input it is the rank induction of LLP 0134 B8 and the
  backward model order of LLP 0107, and its same-row aliases are those
  of B11. A1 does not restrict `$@`. The relation that also has the `$@` edges need not be
  acyclic: a Promise result can refer by a path to its first copy in
  the root (LLP 0107 B1 and Model), while the root names that Promise
  by `$@`.
- **A2, normal success.** No chunk of the domain becomes `ERRORED` or
  `HALTED`. No parse throws, no read fails, no Promise rejects, and the
  response is not a partial stream and is not aborted. Each path of a
  reference names own data fields (LLP 0107), so no `fulfillReference`
  throws.
- **A3, unmodified intrinsics and access.** The intrinsics of
  LLP 0160 B1 (IN) and `Map`, `Set`, `Blob`, `Array.prototype` and
  `Object.prototype` of the client are unmodified. So no parse and no
  mapper runs a function of the program. The program does not read or
  write a field of a chunk or of the response. It acts on a chunk only
  through `then`, directly or through `catch`, `finally` or `await`.
- **A4, normal service.** The domain NS of LLP 0141 B6: every program
  function returns normally, and the program is finite.
- **A5, service and delivery.** The service of LLP 0159 B8 and B19 for
  each read step, fulfillment, ping and batch, the service of the base
  class, and complete FIFO delivery of the response to the client.
- **A6, no reentrant input.** P4 of LLP 0155 B1: no program step gives
  bytes to the response, ends it or reports an error to it while a
  client step runs.
- **A7, path N.** H1 and H3 of LLP 0141 B7. H2 holds for the value of
  each exposed chunk: no decoded value of the class is a function, so
  under A3 no callable `then` is reachable from it.

The client is the production client. The development wrapper of
`then`, profiling, debug rows, the tee rows of `beginRow` and authored
ledger use are outside the domain.

### B2: Exposed and internal-only chunks

Prose-only. A chunk is **exposed** when the program can hold it, and
**internal-only** when only the client holds it.

1. **The root.** `createFromNodeStream` returns `getRoot`, which
   returns chunk 0
   (`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:94@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:546@f732f2ad70f3`).
   So chunk 0 is exposed from the start, before any row arrives.
2. **Promise chunks.** The marker `$@` revives to the chunk object
   itself, at its slot
   (`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`).
   So each chunk that a `$@` names is exposed. The program holds it
   only after it receives a value from which the chunk is reachable.
3. **Outlined targets.** The markers `$B`, `$Q` and `$W`, a plain
   `$` reference and a path reference revive through
   `getOutlinedModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   The slot gets the mapped value or the placeholder `null`, never the
   chunk. A reference holds its handler, parent, key, mapper and path,
   not the chunk (2328). So a chunk that no `$@` names and that is not
   chunk 0 is internal-only. The program never calls `then` on it.
4. **No client `then`.** The client calls `then` on a chunk only in
   `createElement`, `loadServerReference`, `resolveModule`,
   `startReadableStream` and the development rows. The class has no
   element, server reference, client module, readable stream or
   development row (LLP 0107, LLP 0134 B7), so none of these runs.

So a program function is an entry only of a list of an exposed chunk,
and a reference is an entry only of a list of a chunk that is the
target of a readiness edge. A self reference of B11 is an entry only
during the parse of its own chunk. Naming by `$@` adds no entry.

**The new work.** In the fresh trees of LLP 0159 B19, each `L` and each
`b` is the target of one readiness edge, from its one use (U2), so it
is internal-only. Each Promise chunk `q` of a fresh tree is named only
by one `$@` in the row of its holder, which is not a readiness edge.
The exception is a same-holder shared Promise of `MRQ` of
[LLP 0164](0164-flight-same-holder-shared-promise.explainer.md): its
chunk is named by one or more `$@` in the row of its one holder, and
by no other row (LLP 0164 B1, B2 and B6). A root-first shared Promise
of `MRQX` (LLP 0164 B11) is named by one or more `$@` in row 0 and in
the rows of other Promises, and by no other row. In `MRQXD`
(LLP 0164 B12) each shared Promise is of one of these two kinds, and
its chunk is named as for its kind, also when the leaves of LLP 0159
B20–B26 are in the same input. In `MRAMQXD` (LLP 0159 B36, B29)
the chunk of each shared Promise is named as for its kind in
`MRQXD`, beside the references of B27, which add no `$@`. In
`MRQXDE` (LLP 0164 B13) the chunk of a kind XE Promise is also named
by `$@` in the rows of lists, and by no other row. A1 is
unchanged,
because it does not restrict `$@`.
No row of the new work has a readiness edge to chunk 0 or names it,
except the cross-holder references of `MRAX` (B23), which find
chunk 0 `INITIALIZED` and add no entry to its resolve list.
No row of the base input names an ID of the new work, because these
IDs are fresh (LLP 0159 B19, dedupe isolation). So in the new work the
list of `L` or `b` holds at most one reference and no function, and
the list of a `q` holds only program functions.

**Mixed lists are conditional.** A list holds both kinds of entry only
if all of these hold: the base input exposes a chunk `c` and has a
readiness edge to `c` from the row of another chunk `H`, the program
registers on `c`, and the parse of `H` runs while `c` is `PENDING` or
`BLOCKED`. This LLP does not show that an input and a schedule of the
domain reach such a list, and it does not exclude one. The proposed
B3–B5 transfer needs to cover both mixed and homogeneous lists.

### B3: The list lemma for a model chunk

Prose-only. Fix a chunk `c` of the domain. While `c` is `PENDING` or
`BLOCKED`, its **resolve list** is the array in `c.value` and its
**reject list** is the array in `c.reason`, or none when the field is
`null`. A **recipe** is a chunk in `RESOLVED_MODEL`, whose row has
arrived and which no parse has read.

**M1, entries.** An entry goes on a list of `c` only in three ways:

- `then(f, g)` on a `PENDING` or `BLOCKED` `c` appends `f` to the
  resolve list if `f` is a function, and `g` to the reject list if
  `g` is a function. It makes a new array when the field is `null`
  (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:365@f732f2ad70f3`).
  On a recipe it first parses `c`. On an `INITIALIZED` `c` it calls
  `f(c.value)` at once and adds nothing.
- `waitForReference` appends one new reference to the resolve list
  and the same object to the reject list of its target, which is
  `PENDING` or `BLOCKED` (2328, 2664). It runs in the parse of another
  chunk along a readiness edge (A1), or in the parse of `c` itself for
  a same-row alias of `c`. Call the second kind a **self reference**
  (B11).
- The restoration of M3 puts back the arrays that a step detached.

The walk of `fulfillReference` adds a reference only at a lazy wrapper
on a path, and the class has no lazy value. A recipe has no list: its
fields hold the JSON and a response holder, and no step above adds to
a recipe.

**M2, detachment.** `c` leaves `PENDING` only by the fill of its model
row, `resolveModelChunk`, which `resolveModel` calls when the chunk
exists
(`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
The fill reads both fields into locals and writes `RESOLVED_MODEL`, the
JSON and a response holder before it calls a function. Each parse
starts with `BLOCKED`, `value = null` and `reason = null`
(`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
`c` leaves `BLOCKED` for `INITIALIZED` only by `initializeBlockedChunk`
(`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`),
from `completeChunkInitialization` at the end of a parse with no
dependency
(`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`)
or from `initializeChunkIfUnblocked` at the last release
(`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
The last release can be the last self patch of B11, inside the
completion of the parse of `c`.
It reads `c.value` into a local and writes `INITIALIZED`, the value and
the reason before it calls a function. So after a detachment, no
`then` and no wait reaches the detached arrays.

**M3, restoration on a block.** A fill with a resolve list parses `c`
at once (1014). By A1 the only references that are added to `c`
during its own parse are its self references, and by A3 no program
function runs in it. The completion detaches them, puts nothing back
and fulfills each of them (B11 S3). So at the end of the parse
`c.value` and `c.reason` are `null` (1232). Two cases follow.

- The parse ends `INITIALIZED`. `wakeChunkIfInitialized` dispatches the
  detached resolve array (M4)
  (`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`).
- The parse ends `BLOCKED`. `wakeChunkIfInitialized` first scans each
  reference of the detached array with `resolveBlockedCycle`
  (`Source packages/react-client/src/ReactFlightClient.js:758@f732f2ad70f3`).
  The scan follows the handler chunk of the reference and the
  references on its list, and it returns a handler only if it reaches
  `c` again. No list outside a parse holds a self reference (B11 S3),
  so that is a cycle of readiness edges between distinct chunks
  through `c`, which A1 excludes. So the scan changes nothing. The step then writes the detached
  resolve array itself back into `c.value`, and the reject array into
  `c.reason`. A later `then` or wait appends to that same array.

A fill with no resolve list parses nothing. It drops the reject list,
and `c` stays a recipe. A parse of a recipe, by `then` or nested in
another parse by `getOutlinedModel`, starts with `c.value` `null`. If
it ends `BLOCKED`, the next entry makes a new array. So a blocked
chunk has at most one resolve array, with its entries in the order in
which they were added.

**M4, dispatch.** Every call of a function entry and every
`fulfillReference` of a reference entry of a list of `c`, other than a
self reference, is made by `wakeChunk`
(`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`)
on that array, after `c` is `INITIALIZED` with the value `v`. Two steps
call it in the domain: `wakeChunkIfInitialized` after a fill whose
parse ends `INITIALIZED`, and `initializeBlockedChunk` when the stored
array is not `null`. The cycle path of 785 does not run (A1). The
cycle branch of 1232 runs exactly for the self references, and it
fulfills them before `c` is `INITIALIZED` (B11 S3).
`wakeChunk` visits the entries in array order. It calls a function
entry as `f(v)`, with one argument and no receiver, and it ignores the
return value. It passes a reference entry to `fulfillReference` with
`v` and `c`
(`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
The array is detached, so its length does not change during the loop.

**M5, drop.** `rejectChunk`
(`Source packages/react-client/src/ReactFlightClient.js:743@f732f2ad70f3`)
and `rejectReference` do not run, because no chunk errors and no
`fulfillReference` throws (A2). Each step of M2 overwrites `c.reason`,
so the reject array is dropped with no call. A reference on it is the
same object as on the resolve list. The proposed service condition
would check one fulfillment and no rejection for that object.

**M6, one initialization.** `resolveModelChunk` fills only a `PENDING`
chunk (1014), and each ID has one model row (LLP 0159 B5). A recipe is
parsed by its first `then` or first `getOutlinedModel`, which moves it
to `BLOCKED`. `initializeChunkIfUnblocked` acts only on a `BLOCKED`
chunk, and no step leaves `INITIALIZED`. When the last self patch
initializes `c` inside the completion, the completion returns at once,
because `c` is no longer `BLOCKED` (1232). This gives the cases for
the proposed single parse, initialization and at-most-once dispatch
conditions.

### B4: Transitive synchronous fulfillment

Prose-only. In this section a reference entry of a dispatched array
is never a self reference (M4).

**W, no wake inside a parse.** A parse calls only client
functions and, through the mappers, the constructors of A3. A nested
parse of a recipe ends with `c.value` `null` (M3), so its
`initializeBlockedChunk` wakes nothing. `getOutlinedModel` on another
state reads or waits and wakes nothing. The completion of a parse,
outer or nested, can run `fulfillReference` for its own self
references and, at the last of them, `initializeBlockedChunk` on its
own chunk. That chunk then holds no array (B11 S3), so this wakes
nothing either. The proposed W condition excludes `wakeChunk` inside a parse and
allows `fulfillReference` there only for a self reference. A wake runs in a row dispatch after the parse of the fill has
returned, or inside another wake. A program function runs inside a
wake or inside its `then`, after the parse of that `then` has returned.
Those cases motivate the proposed condition that a wake has no active parse.

**The step.** Take `fulfillReference(r, v, t)` in the wake of `t`. Let
`h` be the handler of `r`, made by the parse of a chunk `H ≠ t`.

1. The mapper runs once on `v` and the result goes into the slot: the
   parent at the key, or, at the empty key, also `h.value` when it is
   the placeholder `null` (2083). For the new work these are claims 5
   and 7 of LLP 0159 B15.
2. Then `h.deps` decreases by one and `initializeChunkIfUnblocked`
   runs
   (`Source packages/react-client/src/ReactFlightClient.js:2273@f732f2ad70f3`).
   By W the parse of `H` has ended, so it has recorded `h.chunk = H`
   and `h.value` (1232).
3. If no dependency is left, `H` is still `BLOCKED` (M6, A2). So
   `initializeBlockedChunk` makes `H` `INITIALIZED` with `h.value` and
   dispatches its stored resolve array (M4). This wake is nested in
   `fulfillReference`, which is nested in the wake of `t`.

So the dispatch of one row can initialize a tree of chunks. Call it
the **chain** of that row. The chain runs depth first. In each wake the
entries run in array order, and all the work of a reference entry, with
its slot, its decrement and the wake of its holder, ends before the
next entry of the same array. The proposed termination check would combine the M6 initialization,
M4 dispatch and B6 fulfillment obligations with acyclicity (A1) and
returning program functions (A4).

**State at a call.** When the wake of `H` calls `f(v)`:

- `H` is `INITIALIZED` and `v` is its value, with every waiting slot
  and every same-row alias slot filled, because `h.deps` is zero
  (B11 S4);
- each chunk that the chain initialized below `H` is `INITIALIZED`;
- each entry of the array of `H` before `f` has run with all its work,
  and no entry after `f` has run.

**Chains of the new work.** In the new work each `L` and each `b` has
at most one reference entry and no function (B2). So a chain that
starts at a row at `b` of the new work is linear: `b`, then lists
`L1, …, Lk` with `k ≥ 0`, and then at most one holder `H` that is chunk
0 or a chunk `q`. It stops at the first chunk with a dependency left.
This is the release chain of LLP 0159 B19. If it reaches `H`, the wake
of `H` is the last step of the chain that calls a function: after it
returns, the loop of each `Li` and of `b` has no further entry, and
each `fulfillReference`, `wakeChunkIfInitialized` and
`resolveModelChunk` returns. The array of a `q` of the new work holds
only program functions (B2). If `H` is chunk 0 and its array also holds
references of the base input, their chains run at their positions
in the array, as above.

### B5: Exact count and argument per registration on an exposed chunk

Prose-only. Let `H` be an exposed chunk of the domain: chunk 0, or a
chunk that a `$@` names. Let `vH` be its value. Let `ρ = then(f, g)` be
a path-D registration on `H`, made at any time.

**Proposed delivery obligation.** Under B1:

1. if `f` is a function, `f` is called exactly once by `ρ`, as
   `f(vH)`, with no receiver;
2. `g` is never called by `ρ`;
3. if `f` is not a function, `ρ` gets no call. If `H` is a recipe at
   `ρ`, then `ρ` still parses `H`.

The count is per registration. A function that is registered twice on
`H` is called twice.

*Explanation.* The proposed readiness argument uses the rank of A1.
A parse waits on its
own chunk only for its self references, which its completion
discharges (B11 S4). Otherwise it waits only on the target of a
readiness edge of its row. That chunk is `PENDING`, and its row arrives
by A5 and is parsed at the fill, because the wait is on its list; or it
is `BLOCKED` after its own parse. In both cases it has a lower rank, so
it is a candidate for earlier initialization in the rank argument. M4
describes dispatch of its array, which would fulfill the wait. Removing
the last dependency leads to the B4 initialization path for the holder
(LLP 0159 B8 and B19, LLP 0134 B8). Now `H` is parsed: a recipe by its
first `then`, and a `PENDING` chunk with a resolve list at its fill
(1014).

Take the state of `H` at `ρ`. If `H` is `INITIALIZED`, M1 calls `f`
once and returns. If `H` is a recipe, M1 parses it first. If the parse
ends `INITIALIZED`, M1 calls `f` once in the same `then`. If it ends
`BLOCKED`, M1 appends `f`. If `H` is `PENDING` or `BLOCKED`, M1 appends
`f`. The array that holds `f` is detached once (M2). The step
dispatches it at once (M4), or puts it back (M3), and then
`initializeBlockedChunk` dispatches it once (B4). Each earlier entry
returns: a function by A4, a reference when its chain ends (B4). So the
loop reaches `f`. After the dispatch the array is in no field, so `f`
is not called again through `ρ`. No other step calls `f` through `ρ`
(M1, M4). By M5 `g` is never called.

**The argument.** M6 describes the proposed single write of `H.value`.
It uses the parse result or `h.value` at the last release (2041).
This is the candidate common `vH` for registrations on `H`. For chunk 0 it is the decoded
root record. For a `q` it is the decoded result: for the new work a
record or array, a Blob, a Map or Set, or a short scalar (LLP 0159
B19), and for the base input a value of LLP 0134. No slot of `vH`
that waited holds the placeholder at any grant (B4, LLP 0159 B15 claim
6).

**Path N.** Under A7, a job J1 calls `then` on `H` with two resolve
functions, so J1 is a path-D registration, and the claim gives one call
of its resolve function with `vH` (LLP 0160 B5). By H2 the native
promise fulfills with `vH`, and by H3 one job J2 runs the code after
the `await` or the reaction. J2 never runs inside a client step.

### B6: One fulfillment per reference, and internal-only chunks

Prose-only. Let `t` be a chunk of the domain and `r` a reference on its
list, other than a self reference. The proposed result is exactly one
fulfillment of `r`. B11 S3 and S4 explain the corresponding case for
a self reference. The non-self-reference cases are:

- `waitForReference` puts `r` in exactly one resolve array of `t`, the
  live one (M1). That array is detached once and is put back as the
  same array or dispatched (M2, M3).
- `t` reaches `INITIALIZED`, as in the argument in B5. The array is then
  dispatched once (M4, M6), and `fulfillReference` runs once for `r`.
- The reject twin of `r` is dropped (M5).

If `t` is internal-only, its lists hold only references (B2), and it
calls no program function itself. A program function that runs in the
wake of `t` belongs to an exposed chunk that the chain of `t`
initializes (B4).

For the new work: a `b` has one reference if its model is missing at
the parse of its holder, and none if the use is inline. An `L` has one
reference if its parse ends with a dependency, and none if the use is
inline. A `b` leaves `PENDING` by its fill, and its parse ends
`INITIALIZED` (U4 of LLP 0159 B15). An `L` leaves `BLOCKED` at its last
release (LLP 0159 B15 claims 2, 3 and 5, B19 N3). In both cases the
mapper of the one reference runs once, so each Blob, Map and Set is
made once (LLP 0159 B15 claim 7).

### B7: Grant kinds and exact boundaries

Prose-only. The **grant** of a registration is the step in which its
function is called. Fix an exposed chunk `H` and a registration with
`f`.

- **Eager.** The resolve list of `H` is not `null` at the fill of its
  row, and the parse of the fill ends `INITIALIZED`. The grant is in
  the dispatch of the row of `H`, after the parse, in
  `wakeChunkIfInitialized` (M3, M4).
- **Deferred.** The parse of `H`, in its fill or in a first `then`,
  ends `BLOCKED`, and `f` is on the array of `H` at its release. The
  grant is in the chain of the row that removes the last dependency of
  `H` (B4): a row at some `b`, or, for the root, a late writer of the
  base input (LLP 0159 B6).
- **Late.** `H` is `INITIALIZED` at the `then`, or the `then` parses a
  recipe and the parse ends `INITIALIZED`. The grant is inside that
  `then` call, after the parse and before the call returns.

**Boundaries.**

1. **Row dispatch.** Every eager and deferred grant is inside the
   dispatch of one row, and no parse is active (B4 W). Row dispatch is
   not reentrant (A6), so no fill and no `close` of an iterator
   controller is active: the grant is at a step boundary of every
   controller (LLP 0159 B6). An iterator cell is never a holder or a
   target of a chunk of this domain (LLP 0156 B10 item 3), so no chain
   of this domain starts in an iterator fill.
2. **Before EOF.** Each row is dispatched in a data callback of the
   Node stream
   (`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`).
   The end callback closes the response
   (`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:144@f732f2ad70f3`),
   and it comes after the last data event
   ([LLP 0093](0093-flight-wire.explainer.md), concrete delivery). So
   every eager and deferred grant comes before EOF.
3. **After its own row.** An eager grant is inside the dispatch of the
   row of `H`, after the parse of `H`. A late grant needs a recipe or an
   `INITIALIZED` `H`, which exists only after the row of `H` is
   dispatched (3738). A deferred grant is in a later row dispatch. So
   no grant on `H` comes before the row of `H` is dispatched and `H` is
   parsed. A late grant can be inside a later part of the same
   dispatch, when a callback that the dispatch wakes makes the `then`.
4. **Late grants and other steps.** A late grant is inside the `then`
   call of the program, wherever that call is made: inside a row
   dispatch, a fill or a `close` of an iterator controller, when a
   callback that runs there makes it, or in a job. It has no order with
   other rows or with EOF.
5. **EOF changes no chunk of the domain.** By A5 every row of the
   domain is dispatched before EOF, so no chunk of the domain is
   `PENDING` at EOF. The close step errors only `PENDING` chunks, and
   it calls the reason of an `INITIALIZED` chunk only when that reason
   is not `null`
   (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   A chunk of the domain is initialized with the reason `null`
   (1232) or with the reason of a handler that `waitForReference` made,
   which is `null` (2328). So a late grant after EOF, and the parse
   that its `then` starts, act as before EOF.

**Allocation.** The parse of `H` makes the container of its row. At
the empty key of a whole-result use, the release makes the value and
sets `h.value` before `H` is initialized (LLP 0159 B15 claim 5). So
`vH` exists before every grant on `H`. A `then` with no `f` on a recipe
can make `vH` with no call.

### B8: Reentry by callbacks that return

Prose-only. A function granted by B7 can call `then` on any exposed
chunk that it holds, and `next()` on any reader of any handle. By A4
each such call returns.

- A `then` on `H` during the wake of `H` acts at once (M1). It is a
  nested call, not an entry of the running array, which is detached.
- A `then` on a `BLOCKED` chunk appends to its live array. That array
  is dispatched at its release, which can be later in the same chain.
- A `then` on a recipe parses it inside the callback. By W that parse
  wakes nothing. It can add references to the lists of `PENDING` or
  `BLOCKED` chunks, along the readiness edges of A1. It adds to its
  own list only its self references, and its completion removes and
  fulfills them (B11). It would end `INITIALIZED` for an immediate grant or `BLOCKED` for a
  deferred grant.
- A `next()` gets the site of its ordinal (LLP 0160 B6).

The callback cases explain the proposed B5 and B6 correspondence for registrations and references made inside a returning callback. Each dispatch loop ends, because each
array is fixed and each entry returns. This covers only callbacks that
return. It does not cover a callback that throws or reentrant input.

### B9: Proposed order conditions

Prose-only. Under B1 the proposed comparison uses these order conditions:

1. **One array.** The entries of one resolve array of `H` run in array
   order, in one loop. The functions of the array run in registration
   order, and the references between them run at the positions where
   their waits were added.
2. **Immediate grant.** A registration on an `INITIALIZED` `H` is
   granted before its `then` returns. So call order on one chunk is not
   registration order in general.
3. **Depth first.** All the work of a reference entry, with any chunk
   that it initializes and the wake of that chunk, ends before the next
   entry of its array (B4).
4. **Allocation and completion first.** `vH` is made before every
   grant on `H`, and every waiting slot of `vH` is filled before it
   (B4, B7). In a chain of the new work, `b` and every list below `H`
   are `INITIALIZED` before the first grant of that chain.
5. **Rows and EOF.** Eager and deferred grants follow the order of the
   rows that contain them, and they come before EOF (B7).
6. **Own row.** No grant on `H` comes before the row of `H` is
   dispatched and `H` is parsed (B7).
7. **Exposure.** A registration on a chunk that a `$@` names is made
   only after the program has received, in some grant, a value from
   which that chunk is reachable (B2).
8. **Jobs.** For path N, J2 runs after J1 and after the step that
   calls the resolve function (LLP 0141 B9 item 4).
9. **Self patches.** The self patches of a chunk run in the
   completion of its parse, in revival order. They come after the
   whole revival of its row, before every fill of a waiting slot of
   that chunk, before the chunk is `INITIALIZED` and so before every
   grant on it and every read of it by another row (B11 S4).

Nothing else is ordered. In particular there is no order between the
root and a Promise chunk apart from fact 7, because `$@` adds no
dependency to the root (3082). There is no order between a late grant
and a row other than the row of its own chunk, between a late grant and
EOF, between grants on different exposed chunks apart from facts 3 and
7, between path D and path N, or between these grants and the grants of
LLP 0160. The order of grants is not part of any compared observation.

### B10: Schedule-dependent order and observation equality

Prose-only. Take an input of the domain and two completing schedules,
as in LLP 0159 B7. Assume that the program is fixed before the
schedule, and that each call and each registration that it makes
depends only on the values that it has received, not on timing, row
dispatch, EOF or the order of its callbacks.

**Pairing.** A registration is named by the program, not by the trace:
by the exposed chunk, given as its position in the input (the root, or
one Promise of the tree or of the base input), and by its index in the
sequence of registrations of the program. It is not named by the ID of
the chunk, because the IDs that a Promise retry reserves can depend on
the order of the retries (LLP 0159 B3, B5). It is not named by its
position in the trace, because the interleaving differs. The proposed
induction must pair the named registrations and carry the B5 call counts
across the paired schedules. The value comparison asks whether each call
gets the value at the same position with the same decoded observation and
alias partition (LLP 0159 B7 and B19). Same-row aliases would need to name
the same targets in both schedules (B11 S6).

The schedules need not agree on the grant kind (B7), the step of a
grant, the step that makes `vH`, the ID of a chunk, which row ends a
chain, or the order of grants across chunks (B9). These are schedule
facts. The proposed delivery comparison extends the observation of LLP
0159 B7 and leaves post-rejection service, the surplus-read and late-pipe failures unchanged.

### B11: Parser-local self references of same-row aliases

Prose-only. This section admits benign sharing inside one row of the
base input and explains the proposed preservation of B3–B10. It adds no cyclic
authored object.

**S1, the class.** The server walk of a task `H` registers an object
that has no dedupe entry at the entry of its parent plus the property
name, when the parent has an entry and the name has no colon
(`Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`).
A later visit of that object returns the entry
(`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
When the entry starts at `$H`, the later visit writes a **same-row
alias** `$H:k1:…:kn` with `n ≥ 1` into the row of `H`. The domain
admits exactly the aliases that LLP 0107 (Model, installation and
publication) and LLP 0117 (item 3) admit: the path starts at the value
of the row of `H` and goes only through inline own slots, with no
alias, constructor or deleted field on it, and it ends at an earlier
inline record or array shell or at an installed binary slot of the
same row. In this domain the rows with such aliases are rows of the
base input: the root row, the rows of its strong Promise results and
the rows of its collection lists. The new work of LLP 0159 B19 has
none, because its trees are fresh and singly held. The path has at
least one inline own slot, so the value of a row with such an alias is
an inline record or array.

**S2, the parse.** Let the row of `H` have `s ≥ 1` same-row aliases and
let the parse of `H` add `e ≥ 0` waits on other chunks. Each parse
starts with `initializingHandler` `null` and with `H` `BLOCKED` and
no arrays (1205). A nested parse saves and restores
`initializingHandler`
(`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`),
so each wait of the parse of `H` counts on one handler `hH`, and the
aliases of a nested chunk count on the handler of that chunk. The
revival visits the row in a fixed order
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
At each alias, `getOutlinedModel` finds `H` `BLOCKED` and calls
`waitForReference` (2664, 2328). This appends a self reference `ri`
with the handler `hH` to a new resolve array of `H` and the same
object to a new reject array, adds one to `hH.deps` and leaves the
placeholder `null` in the alias slot. By A1 no nested parse waits on
`H`, and by A3 no program function runs. So at the end of the
revival the resolve array of `H` is exactly `r1, …, rs` in revival
order, and `hH.deps` is `s + e`.

**S3, the completion.** `completeChunkInitialization` (1232) runs with
`hH` not errored (A2). It records `hH.value` and `hH.chunk = H`,
detaches both arrays and sets both fields of `H` to `null`. For each
`ri`, `resolveBlockedCycle` returns `hH` at its first test, because
`ri.handler.chunk` is `H`, and it reads no list (758). So each `ri` is
cyclic and its reject twin is removed. The deferred group of the
documented scan is empty, so nothing is put back on `H` and the reject
array is dropped. Then `fulfillReference` runs for each `ri` in
revival order with the value of the row (2083). The path goes through
own data slots and meets no lazy value, so the walk does not throw.
The mapper returns the target unchanged
(`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`),
and the step writes it into the alias slot. The key is not empty and
not `__proto__` (LLP 0107), so `hH.value` is unchanged. No parent is
an element tuple (LLP 0107, LLP 0133), so the element branch does not
run. Each patch reads only shells and binary slots that the revival
allocated, never an alias slot and never a slot that waits, and it
writes only its own slot. So the order of the patches does not change
the value. A self reference is on a list only from its alias in the
revival to the completion of the same parse. So no list holds a self
reference outside a parse.

**S4, accounting and publication.** `hH.deps` grows only during the
parse of `H`: the parse restores the previous handler when it ends,
and every later parse starts with no handler (1337, 1205). Each self
patch removes one dependency, once. Each wait on another chunk is
removed once, at the wake of its target (B6). So `hH.deps` reaches
zero exactly once, and `initializeChunkIfUnblocked` then initializes
`H` once with `hH.value` and the reason `null` (2041, 2016).

- If `e = 0`, the last self patch initializes `H` inside the
  completion. `H` holds no array, so nothing is woken, and the
  completion returns because `H` is not `BLOCKED` (1232).
- If `e > 0`, `H` stays `BLOCKED` with no array after the patches, and
  the last wake of an external target initializes it, as in B4.

A wake does not run inside a parse (B4 W), so every self patch of `H`
comes before every fill of a waiting slot of `H`. `H` is `INITIALIZED`
only after its last patch. So no grant and no read by another row
gets the partial value of LLP 0107.

**S5, detachment and restoration.** The array of self references is
detached once, at the completion, and is never put back or
dispatched. A fill detaches the array `L0` of `H` before the parse
(1014). If the parse ends `INITIALIZED`, `L0` is dispatched (M4). If it
ends `BLOCKED`, the scan of 785 reads only the references of `L0` and
the lists outside the parse. The handler chunk of a reference of `L0`
is a chunk whose parse ended before the fill, not `H`. These lists
hold no self reference (S3), so the scan reaches `H` only through a
cycle of readiness edges between distinct chunks, which A1 excludes.
So `L0` goes back as the same array (M3). A first `then` and a nested
parse start with no array, and after the completion `H` still has
none, so the next entry makes a new array.

**S6, proposed transfer.** S2–S5 explain the self-reference cases for
extending the B3–B10 obligations to these aliases. The transfer requires
the program and other rows to read `vH` after all self patches. Each
alias slot could then be compared to its first home using the partition
of LLP 0107 B3 and the observation of LLP 0159 B7. Reachability of
particular inputs and schedules remains open.

### B12: Limits

Prose-only. This LLP does not cover:

- a callback that throws, reentrant input, a program that reads or
  writes a field of a chunk or of the response, or modified
  intrinsics;
- rejection of any chunk, a failed read, a rejecting Promise, an error
  or halt of a chunk, a partial stream, abort and EOF before every row
  of the domain;
- a cycle of readiness edges between distinct chunks, a cyclic
  authored object, the cycle path of 785, and a cycle step of 1232
  for a reference that is not a self reference of B11;
- a same-row path that goes through a Map, Set or Blob slot, a path
  that ends at a Map or Set slot other than those of B24 and B25 or at
  a Blob slot, a `$@` slot, a handle slot, a deleted field or another alias
  slot, same-row aliases in the new work other than those of B22 and
  B24, references across holders other than those of B23 and B25, and
  malformed or forged rows;
- the development wrapper of `then`, profiling, debug rows, the tee and
  authored ledger use;
- the cases outside `MRF` that LLP 0159 B10, B12–B14, B17 and B19 list,
  other than the long texts of `MRL`, which B13 admits, the
  `undefined` slots of `MRU`, which B14 admits, and the special
  numbers of `MRS`, which B15 admits,
  and lazy values, elements, server references, client modules and
  readable streams;
- iterator cells and stream chunks, which are the domain of LLP 0160;
- a time bound, concrete reachability of a schedule, a cutoff or a
  a pass for all arrival orders.

### B13: Long-text leaves of `MRL`

Prose-only. B1 takes the inputs of `MRF`. This section reads B1–B11
for an input of `MRL` of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B20, with the
premises of that section and with A1–A7 read as below. Each input of
`MRF` is an input of `MRL` with no long text, so for those inputs the
section repeats B1–B11.

**The text chunks.** Each long-text slot of the trees gives one text
pair at a fresh ID `t`, and only the row of its holder names `t`, by
the plain reference `"$t"` (LLP 0159 B20). The proposed correspondence requires the
pair to precede the holder across flush cuts and byte partitions (P4 and the pair under
cuts in LLP 0159 B20). Under the proposed order, the `T` row would encounter an absent
chunk at `t` and take the `resolveText` branch that creates an `INITIALIZED` chunk with
`ℓ` and reason `null`. It calls no function and wakes nothing
(`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`).
The proposed readiness correspondence requires that text definition to be installed
before its first reader. By B1 it is not in the domain, and it has no list. A row at a
`q` whose result is a long text is the model row `q:"$t"` (LLP 0159
B20), so chunk `q` is in the domain as in B1.

**Readiness edges.** `"$t"` is a plain `$` reference, so it is a
readiness edge from its holder `H` to `t` (B1). The proposed readiness transfer requires `t` to be `INITIALIZED` when the holder `H` parses (LLP 0159 B20, groups and readiness).
`getOutlinedModel` then maps it with `createModel`, which returns `ℓ`,
and it calls no `waitForReference`
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
Those are the cases for the proposed absence of a parse wait or list entry on that edge. The
row of `t` is never parsed, so no readiness edge leaves `t`, and `t`
is not the ID of `H`.

**The premises for `MRL`.**

- **A1.** The new edges end at chunks with no outgoing edge, so the
  readiness edges between distinct chunks still form a finite DAG.
  They add no edge from a row to its own ID, and a long text has no
  identity, so it adds no same-row alias (N5 and N6 of LLP 0159 B20).
- **A2.** No chunk `t` changes after `resolveText`. The decode of each
  `T` row is the read of LLP 0159 B20 under the stable in-order
  delivery of LLP 0126 B3, and it gives `ℓ`. No reference is made for
  `"$t"`, so no `fulfillReference` runs for it.
- **A3.** The use of `"$t"` calls `createModel` only. The value is a
  string, so the test of a `then` key that is a function is false. No
  constructor runs.
- **A5.** The service of LLP 0159 B20 writes every pair before close,
  and complete FIFO delivery gives each pair to the client before the
  row of its holder.
- **A7.** A long text is a primitive string, as a short string of
  `MRF` is. The H2 proposal uses the same primitive-string case.

A4 and A6 do not read a value of the class.

**B2–B11 for `MRL`.**

- **B2.** Chunk `t` is internal-only. Its ID occurs only in the one
  `"$t"` of its holder row, and no `$@` names it. Its marker revives
  to the string, not to the chunk. So the program never holds chunk
  `t` and never calls `then` on it. The chunks at `q`, `L` and `b` are
  exposed or internal-only as in B2.
- **B3.** The proposed transfer compares each chunk against the M1–M6 obligations. A `"$t"` adds no
  entry (above). A parse of a row at `q` with a long-text result
  makes no handler and ends `INITIALIZED` in its own completion
  (`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`).
- **B4.** A `T` row wakes nothing, so it starts no chain. A `"$t"`
  adds no link to a chain. So the chains of B4, and the release chains
  of the new work, are those of the same input with each long text
  read as a value that is present at the parse.
- **B5.** The proposed delivery correspondence uses the cases of B5. For a `q` of the new work, `vH`
  can also be a long text, the decoded result of LLP 0159 B20. For
  chunk 0, `vH` is the decoded root record with its long-text slots.
- **B6.** No reference targets a chunk `t`. Chunk `t` calls no
  function.
- **B7.** The proposed grant correspondence uses the B7 kinds and boundaries. A grant on a `q` with a
  long-text result is eager or late, never deferred, because its parse
  ends `INITIALIZED`. For item 5, each chunk `t` is `INITIALIZED` with
  the reason `null`, so the close step does not change it
  (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
  A parse after EOF finds chunk `t`, because its pair precedes the row
  that names it.
- **B8 and B9.** A `then` on a recipe at a `q` with a long-text result
  parses it and grants at once. The candidate order correspondence uses the B9 cases, and the
  text rows add no grant. A long text is a value, not an allocation,
  so fact 4 is unchanged.
- **B10.** Registrations are named by position, not by ID, so the IDs
  `t`, which can depend on the order of the retries, do not enter the
  pairing. The proposed comparison requires equal decoded values at each position in the two schedules
  (LLP 0159 B20, observation).
- **B11.** The same-row aliases of the base input are unchanged. An
  alias path ends at a shell or a binary slot, never at a string slot.
  The trees of the new work have no alias.

**Claim.** B2–B11, the Boundary contract guarantee and the invariants
of this LLP are the proposed obligations for inputs of `MRL` of LLP 0159 B20 under B1,
with A1–A7 read as above. The text chunks are outside the domain:
each is installed before its first reader, has no list and changes no
other chunk.

The limits of B12 hold for `MRL`, with the cases beyond B20 of
LLP 0159 in place of the cases outside `MRF`.

### B14: `undefined` slots of `MRU`

Prose-only. B1 and B13 take the inputs of `MRF` and `MRL`. This
section reads B1–B11 for an input of `MRU` of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B21, with the
premises of that section and with A1–A7 read as below. Each input of
`MRL` is an input of `MRU` with no `undefined` slot, so for those
inputs the section repeats B13.

**The marker.** Each `undefined` slot of the trees is the string
`"$undefined"` in the row of its holder (LLP 0159 B21). It is read in
the one parse of that row. `parseModelString` takes case `u` and
returns `undefined` with no chunk lookup, no handler, no reference
and no entry
(`Source packages/react-client/src/ReactFlightClient.js:3243@f732f2ad70f3`).
It does not revive through `getOutlinedModel`, so it is not a
readiness edge, and it is not `$@`, so it names no chunk (B1). Then
`reviveModel` acts by the kind of the parent: the plain-record branch
deletes the field
(`Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`),
and the array branch writes `undefined` back to the index of an
array, a list or a pair
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
Both are writes to the fresh value that `JSON.parse` made for the row,
in the same parse, and they call no function.

**The chunk at `q` with an `undefined` result.** A row at a `q` whose
whole result is `undefined` is the model row `q:"$undefined"`
(LLP 0159 B21). So chunk `q` is in the domain, as in B1. Its parse
revives the root at the empty key to `undefined` and deletes nothing
(6507). It makes no handler, so `completeChunkInitialization` makes
chunk `q` `INITIALIZED` with the value `undefined` and the reason
`null`
(`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).

**No fill writes a deleted key.** A slot that waits holds the
placeholder `null` of `getOutlinedModel`, not `undefined`, so the
revival does not delete it, and a fill writes only its own slot
(LLP 0159 B15). A `$@` slot holds its chunk, so it is not deleted
either. No plain or path reference of the class names a chunk `q`: a
`q` is named only by one `$@` (B2). So no mapped value is `undefined`
and no reference writes a key that the revival deleted.

**The premises for `MRU`.**

- **A1.** The marker adds no edge. `undefined` has no identity in the
  walk and gets no dedupe entry (N5 and N6 of LLP 0159 B21), so it
  adds no same-row alias. The readiness edges between distinct chunks
  are those of the same input with each `undefined` slot removed.
- **A2.** Case `u` does not throw. A path of a reference names own
  data fields (LLP 0107). The server writes a path entry only for an
  object, so no path ends at an `undefined` slot, and no path goes
  through a deleted field, because each step of a path goes from an
  object to a slot that holds an object or the target.
- **A3.** The deletion removes an own data field of an object that
  `JSON.parse` made, so it calls no setter and no function of the
  program. A3 keeps `Object.prototype` and `Array.prototype` of the
  client unmodified.
- **A5.** The proposed service transfer uses LLP 0159 B8 and B19, with
  LLP 0159 B21 supplying the `MRU` case. The `undefined` step adds no row
  or pair. The comparison still requires every row to be written before
  close and delivered in FIFO order.
- **A7.** `undefined` is not a function and has no property. The proposed H2 argument concerns a value with `undefined` slots and for a chunk `q` whose
  value is `undefined`: no callable `then` is reachable from it.

A4 and A6 do not read a value of the class.

**B2–B11 for `MRU`.**

- **B2.** The marker names no chunk. A `q` whose whole result is
  `undefined` is named by one `$@`, so it is exposed. The chunks at
  `q`, `L` and `b` are exposed or internal-only as in B2. The deletion
  removes no `$@` slot, so it hides no exposed chunk.
- **B3.** The proposed transfer compares each chunk against the M1–M6 obligations. The marker adds no
  entry. A parse of a row at `q` with an `undefined` result makes no
  handler and ends `INITIALIZED` in its own completion (1232).
- **B4.** The marker adds no link to a chain, and the deletion and the
  write back call nothing. So the chains of B4, and the release chains
  of the new work, are those of the same input with each `undefined`
  slot read as a value that is present at the parse.
- **B5.** The proposed delivery correspondence uses the cases of B5. For a `q` whose whole result is
  `undefined`, the proposed check would require one call with argument
  `undefined` for each path-D resolve registration
  (`Source packages/react-client/src/ReactFlightClient.js:368@f732f2ad70f3`).
  For a holder with `undefined` slots, `vH` is the decoded value of
  LLP 0159 B21: each `undefined` field of a plain record is absent,
  and each `undefined` array index, Map key, Map value and Set member
  is kept.
- **B6.** No reference targets a chunk through the marker, and no
  reference writes a deleted key (above).
- **B7.** The proposed grant correspondence uses the B7 kinds and boundaries. A grant on a `q` whose
  whole result is `undefined` is eager or late, never deferred,
  because its parse ends `INITIALIZED`. A holder with `undefined`
  slots keeps its Blob and list uses, so a grant on it takes the forms
  of B7. For item 5, a chunk `q` with the value `undefined` has the
  reason `null`, so the close step does not change it
  (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
  The marker makes no chunk, so a parse after EOF looks up no ID for
  it.
- **B8 and B9.** A `then` on a recipe at a `q` with an `undefined`
  result parses it and grants at once. The candidate order correspondence uses the B9 cases, and
  the marker adds no grant. `undefined` is a value, not an allocation,
  so fact 4 is unchanged.
- **B10.** Registrations are named by position. The proposed comparison requires equal decoded values by position and matching record-field deletions (LLP 0159 B21, observation). A registration is on
  a chunk at a `$@` slot or on chunk 0, and the deletion never removes
  such a slot.
- **B11.** The same-row aliases of the base input are unchanged. An
  alias path ends at a shell or a binary slot, never at an `undefined`
  slot, and it goes through no deleted field (A2 above). The trees of
  the new work have no alias.

**Claim.** B2–B11, the Boundary contract guarantee and the invariants
of this LLP are the proposed obligations for inputs of `MRU` of LLP 0159 B21 under B1,
with A1–A7 read as above. The marker adds no chunk, edge, entry or
reference. The proposed delivery check for a registration on a `q`
with an `undefined` result expects `undefined` as the argument.

The limits of B12 hold for `MRU`, with the cases beyond B21 of
LLP 0159 in place of the cases outside `MRF`. An array hole is among
them.

### B15: Special numbers of `MRS`

Prose-only. B14 takes the inputs of `MRU`. This section reads B1–B11
for an input of `MRS` of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B22, with the
premises of that section and with A1–A7 read as below. Each input of
`MRU` is an input of `MRS` with no special number, so for those inputs
the section repeats B14.

**The marker.** Each special number of the trees is a value at a value
position: a field of `R`, the value at a record key, an array index, a
Map value or a whole Promise result. It is the string `"$-0"`,
`"$Infinity"`, `"$-Infinity"` or `"$NaN"` in the row of its holder
(LLP 0159 B22). It is read in the one parse of that row.
`parseModelString` takes case `I`, `-` or `N` and returns the number
with no chunk lookup, no handler, no reference and no entry
(`Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`).
It does not revive through `getOutlinedModel`, so it is not a
readiness edge, and it is not `$@`, so it names no chunk (B1). Then
`reviveModel` writes the number back. The number is not `undefined`,
so the plain-record branch writes it to the field
(`Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`),
and the array branch writes it to the index of an array or to index 1
of a pair
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
Both are writes to the fresh value that `JSON.parse` made for the row,
in the same parse, and they call no function. No field is deleted.

**The chunk at `q` with a special-number result.** A row at a `q` whose
whole result is a special number is the model row `q:"$-0"`,
`q:"$Infinity"`, `q:"$-Infinity"` or `q:"$NaN"` (LLP 0159 B22). So chunk
`q` is in the domain, as in B1. Its parse revives the root at the empty
key to the number (6507). It makes no handler, so
`completeChunkInitialization` makes chunk `q` `INITIALIZED` with that
value and the reason `null`
(`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).

**No reference writes a special-number slot.** A slot that waits holds
the placeholder `null` of `getOutlinedModel`, and a fill writes only
its own slot (LLP 0159 B15). A special-number slot holds its number
from the parse and never waits. No plain or path reference of the
class names a chunk `q`: a `q` is named only by one `$@` (B2). So no
mapped value is a special number, and no reference writes a
special-number slot.

**The premises for `MRS`.**

- **A1.** The marker adds no edge. A special number has no identity in
  the walk and gets no dedupe entry (N5 and N6 of LLP 0159 B22), so it
  adds no same-row alias. The readiness edges between distinct chunks
  are those of the same input with each special number removed.
- **A2.** The cases `I`, `-` and `N` do not throw. A path of a
  reference names own data fields (LLP 0107). The server writes a path
  entry only for an object, so no path ends at a special-number slot,
  and no path goes through one.
- **A3.** The write back sets an own data field or element of an
  object that `JSON.parse` made, so it calls no setter and no function
  of the program. A3 keeps `Object.prototype` and `Array.prototype` of
  the client unmodified. The language fixes the globals `Infinity` and
  `NaN` that the cases read (LLP 0159 B22 item 4).
- **A5.** The proposed service transfer uses LLP 0159 B8 and B19, with
  LLP 0159 B22 supplying the `MRS` case. The special-number step adds no
  row or pair. The comparison still requires every row to be written
  before close and delivered in FIFO order.
- **A7.** A special number is a primitive, not a function and not an
  object. Under A3 its prototype is the unmodified `Number.prototype`,
  which has no `then`. The proposed H2 argument concerns a value with special-number
  slots and for a chunk `q` whose value is a special number: no
  callable `then` is reachable from it.

A4 and A6 do not read a value of the class.

**B2–B11 for `MRS`.**

- **B2.** The marker names no chunk. A `q` whose whole result is a
  special number is named by one `$@`, so it is exposed. The chunks at
  `q`, `L` and `b` are exposed or internal-only as in B2.
- **B3.** The proposed transfer compares each chunk against the M1–M6 obligations. The marker adds no
  entry. A parse of a row at `q` with a special-number result makes no
  handler and ends `INITIALIZED` in its own completion (1232).
- **B4.** The marker adds no link to a chain, and the write back calls
  nothing. So the chains of B4, and the release chains of the new
  work, are those of the same input with each special number read as
  a value that is present at the parse.
- **B5.** The proposed delivery correspondence uses the cases of B5. For a `q` whose whole result is a
  special number `z`, the proposed check would require one call with
  argument `z` for each path-D resolve registration
  (`Source packages/react-client/src/ReactFlightClient.js:368@f732f2ad70f3`).
  For a holder with special-number slots, `vH` is the decoded value of
  LLP 0159 B22: each special-number field, index and Map value is kept,
  with a value that is SameValue to the authored value.
- **B6.** No reference targets a chunk through the marker, and no
  reference writes a special-number slot (above).
- **B7.** The proposed grant correspondence uses the B7 kinds and boundaries. A grant on a `q` whose
  whole result is a special number is eager or late, never deferred,
  because its parse ends `INITIALIZED`. A holder with special-number
  slots keeps its Blob and list uses, so a grant on it takes the forms
  of B7. For item 5, such a chunk `q` has the reason `null`, so the
  close step does not change it
  (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
  The marker makes no chunk, so a parse after EOF looks up no ID for
  it.
- **B8 and B9.** A `then` on a recipe at a `q` with a special-number
  result parses it and grants at once. The candidate order correspondence uses the B9 cases, and
  the marker adds no grant. A special number is a value, not an
  allocation, so fact 4 is unchanged.
- **B10.** Registrations are named by position. The proposed comparison pairs rows entering the same revival cases
  and requires SameValue at each paired decoded position (LLP 0159 B22, observation).
- **B11.** The same-row aliases of the base input are unchanged. An
  alias path ends at a shell or a binary slot, never at a
  special-number slot (A2 above). The trees of the new work have no
  alias.

**Claim.** B2–B11, the Boundary contract guarantee and the invariants
of this LLP are the proposed obligations for inputs of `MRS` of LLP 0159 B22 under B1,
with A1–A7 read as above. The marker adds no chunk, edge, entry or
reference, and no field is deleted. The proposed delivery check for a registration on a `q` with a
special-number result expects that number as the argument.

The limits of B12 hold for `MRS`, with the cases beyond B22 of
LLP 0159 in place of the cases outside `MRF`. A BigInt and an array
hole are among them. B16 reads `NaN` and the infinities as Map keys and
Set members, and B17 reads BigInt values.

### B16: Special-number keys and members of `MRK`

Prose-only. B15 takes the inputs of `MRS`. This section reads B1–B11
for an input of `MRK` of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B23, with the
premises of that section and with A1–A7 read as B15 reads them. Each
input of `MRS` is an input of `MRK` with no special-number key or
member, so for those inputs the section repeats B15.

**The marker at a key or a member.** A Map key or a Set member that is
`NaN`, `Infinity` or `-Infinity` is the string `"$NaN"`,
`"$Infinity"` or `"$-Infinity"` at index 0 of a pair or at an index of
the list in the row at `L` (LLP 0159 B23). No key or member is
negative zero (LLP 0159 B23 item 2). The marker is read in the one
parse of that row. `parseModelString` takes case `I`, `-` or `N` with
no chunk lookup, no handler, no reference and no entry
(`Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`),
and the array branch writes the number back to the index (6531–6532). So
the marker adds no readiness edge and names no chunk. The list group of
`L` keeps only the dependencies of its Blob and list uses.

**The construction.** The mapper of `L` runs once, after the list group
has no dependency (LLP 0159 B13). `createMap` and `createSet` pass the
list to `new Map` and `new Set`
(`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`).
A3 keeps `Map`, `Set` and `Array.prototype` of the client unmodified,
so these calls run no function of the program. The keys and members
are distinct by SameValueZero (LLP 0159 B23 item 3), so each `set` or
`add` adds one entry or member, and no entry replaces another.

**No reference writes a key or a member.** A key is a scalar (LLP 0159
B19 item 3), so index 0 of a pair never waits. A special-number member
holds its number from the parse and never waits. A fill writes only
its own slot, which holds the placeholder `null` (LLP 0159 B15). So no
reference writes a special-number key or member.

**The premises for `MRK`.** The proposed transfer uses A1, A2, A3, A5 and A7 as read in B15, with the key and member slots added. In addition:

- **A1.** The marker at a key or a member adds no edge. The collection
  is one allocation with no same-row alias (LLP 0159 B13).
- **A2.** The cases `I`, `-` and `N` do not throw. The server writes a
  path entry only for an object, so no path ends at a special-number
  key or member, and no path goes through one.
- **A7.** The decoded Map or Set has the unmodified `Map.prototype` or
  `Set.prototype` under A3, which has no `then`. A key or a member that
  is a special number has the unmodified `Number.prototype`. So no
  callable `then` is reachable from them.

**B2–B11 for `MRK`.** The proposed transfer uses the readings of B15, with these additions.

- **B3 and B4.** The marker adds no entry and no link to a chain. The
  parse of the row at `L` and the release of `L` are those of the same
  input with each key and member present at the parse.
- **B5.** For a holder of a collection, `vH` is the decoded value of
  LLP 0159 B23: each decoded Map and Set has the authored keys and
  members in the same order, and each special-number key or member is
  SameValue to the authored value.
- **B6.** No reference targets a chunk through the marker, and no
  reference writes a key or a member (above).
- **B7.** A grant on a holder of a collection takes the forms of B7,
  because the holder keeps its list use. The marker makes no chunk.
- **B10.** The proposed comparison pairs the revival of `L` and construction
  from its list. It requires SameValue for each decoded key and member
  in the two schedules.
- **B11.** An alias path ends at a shell or a binary slot, never at a
  key or member slot (A2 above).

**Claim.** B2–B11, the Boundary contract guarantee and the invariants
of this LLP are the proposed obligations for inputs of `MRK` of LLP 0159 B23 under B1,
with A1–A7 read as above. The marker at a key or a member adds no
chunk, edge, entry or reference, and the proposed construction obligation is one addition per key or
member.

The limits of B12 hold for `MRK`, with the cases beyond B23 of
LLP 0159 in place of the cases outside `MRF`. A BigInt, an array hole
and a collection whose entries a host adds by other steps are among
them. B17 reads BigInt values, and B18 reads BigInt keys and members.

### B17: BigInt values of `MRI`

Prose-only. B16 takes the inputs of `MRK`. This section reads B1–B11
for an input of `MRI` of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B24, with the
premises of that section and with A1–A7 read as below. Each input of
`MRK` is an input of `MRI` with no BigInt, so for those inputs the
section repeats B16.

**The marker.** Each BigInt of the trees is a value at a value
position: a field of `R`, the value at a record key, an array index, a
Map value or a whole Promise result. It is never a Map key or a Set
member. It is the string `"$n"` followed by its decimal text in the row
of its holder (LLP 0159 B24). It is read in the one parse of that row.
`parseModelString` takes case `n` and returns `BigInt` of the decimal
text, with no chunk lookup, no handler, no reference and no entry
(`Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`).
It does not revive through `getOutlinedModel`, so it is not a
readiness edge, and it is not `$@`, so it names no chunk (B1). Then
`reviveModel` writes the BigInt back. A BigInt is not `undefined`, so
the plain-record branch writes it to the field
(`Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`),
and the array branch writes it to the index of an array or to index 1
of a pair
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
Both are writes to the fresh value that `JSON.parse` made for the row,
in the same parse, and they call no function of the program. No field
is deleted.

**The chunk at `q` with a BigInt result.** A row at a `q` whose whole
result is a BigInt is the model row `q:"$n…"` (LLP 0159 B24). So chunk
`q` is in the domain, as in B1. Its parse revives the root at the empty
key to the BigInt (6507). It makes no handler, so
`completeChunkInitialization` makes chunk `q` `INITIALIZED` with that
value and the reason `null`
(`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).

**No reference writes a BigInt slot.** A slot that waits holds the
placeholder `null` of `getOutlinedModel`, and a fill writes only its
own slot (LLP 0159 B15). A BigInt slot holds its BigInt from the parse
and never waits. No plain or path reference of the class names a chunk
`q`: a `q` is named only by one `$@` (B2). So no mapped value is a
BigInt, and no reference writes a BigInt slot.

**The premises for `MRI`.**

- **A1.** The marker adds no edge. A BigInt has no identity in the walk
  and gets no dedupe entry (LLP 0159 B24), so it adds no same-row
  alias. The readiness edges between distinct chunks are those of the
  same input with each BigInt removed.
- **A2.** Case `n` does not throw: the global `BigInt` is the
  built-in (LLP 0159 B24 item 4), and it parses the decimal text that
  the server wrote (LLP 0159 B24 facts 1 and 2), under the size premise
  of LLP 0159 B24 item 5. The server writes a path entry only for an
  object, so no path ends at a BigInt slot, and no path goes through
  one.
- **A3.** The write back sets an own data field or element of an
  object that `JSON.parse` made, so it calls no setter and no function
  of the program. A3 keeps `Object.prototype` and `Array.prototype` of
  the client unmodified, and LLP 0159 B24 item 4 keeps the global
  `BigInt`.
- **A5.** The proposed service transfer uses LLP 0159 B8 and B19, with
  LLP 0159 B24 supplying the `MRI` case. The BigInt step adds no row or
  pair. The comparison still requires every row to be written before
  close and delivered in FIFO order.
- **A7.** A BigInt is a primitive, not a function and not an object.
  Under A3 its prototype is the unmodified `BigInt.prototype`, which
  has no `then`. The proposed H2 argument concerns a value with BigInt slots and for a
  chunk `q` whose value is a BigInt: no callable `then` is reachable
  from it.

A4 and A6 do not read a value of the class.

**B2–B11 for `MRI`.** The proposed transfer uses the readings of B15, with the BigInt in
place of the special number:

- **B2.** The marker names no chunk. A `q` whose whole result is a
  BigInt is named by one `$@`, so it is exposed.
- **B3 and B4.** The proposed transfer compares each chunk against the M1–M6 obligations. The marker
  adds no entry and no link to a chain, and the write back calls
  nothing. A parse of a row at `q` with a BigInt result makes no
  handler and ends `INITIALIZED` in its own completion (1232).
- **B5.** For a `q` whose whole result is a BigInt `n`, the proposed correspondence takes `vH` to be `n`, under which each path-D registration with a resolve function gets one call with
  the argument `n`
  (`Source packages/react-client/src/ReactFlightClient.js:368@f732f2ad70f3`).
  For a holder with BigInt slots, `vH` is the decoded value of
  LLP 0159 B24: each BigInt field, index and Map value is kept, with a
  value that is SameValue to the authored value.
- **B6.** No reference targets a chunk through the marker, and no
  reference writes a BigInt slot (above).
- **B7.** A grant on a `q` whose whole result is a BigInt is eager or
  late, never deferred, because its parse ends `INITIALIZED`. A holder
  with BigInt slots keeps its Blob and list uses, so a grant on it
  takes the forms of B7. For item 5, such a chunk `q` has the reason
  `null`, so the close step does not change it
  (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
  The marker makes no chunk, so a parse after EOF looks up no ID for
  it.
- **B8 and B9.** A `then` on a recipe at a `q` with a BigInt result
  parses it and grants at once. The candidate order correspondence uses the B9 cases, and the
  marker adds no grant. A BigInt is a value, not an allocation of the
  walk, so fact 4 is unchanged.
- **B10.** Registrations are named by position. The proposed comparison pairs rows entering the same revival cases
  and requires SameValue at each paired decoded position (LLP 0159 B24, observation).
- **B11.** The same-row aliases of the base input are unchanged. An
  alias path ends at a shell or a binary slot, never at a BigInt slot
  (A2 above). The trees of the new work have no alias.

**Claim.** B2–B11, the Boundary contract guarantee and the invariants
of this LLP are the proposed obligations for inputs of `MRI` of LLP 0159 B24 under B1,
with A1–A7 read as above. The marker adds no chunk, edge, entry or
reference, and no field is deleted. The proposed delivery check for a registration on a `q` with a
BigInt result expects that BigInt as its argument.

The limits of B12 hold for `MRI`, with the cases beyond B24 of
LLP 0159 in place of the cases outside `MRF`. A BigInt Map key or Set
member, an array hole and a collection whose entries a host adds by
other steps are among them. B18 reads BigInt keys and members.

### B18: BigInt keys and members of `MRG`

Prose-only. B17 takes the inputs of `MRI`. This section reads B1–B11
for an input of `MRG` of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B25, with the
premises of that section and with A1–A7 read as B16 and B17 read them.
Each input of `MRI` is an input of `MRG` with no BigInt key or member,
so for those inputs the section repeats B17.

**The marker at a key or a member.** A Map key or a Set member that is
a BigInt is the string `"$n"` followed by its decimal text, at index 0
of a pair or at an index of the list in the row at `L` (LLP 0159 B25).
It is read in the one parse of that row. `parseModelString` takes case
`n` and returns `BigInt` of the decimal text, with no chunk lookup, no
handler, no reference and no entry
(`Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`),
and the array branch writes the BigInt back to the index (6531–6532).
So the marker adds no readiness edge and names no chunk. The list
group of `L` keeps only the dependencies of its Blob and list uses.

**The construction.** The mapper of `L` runs once, after the list group
has no dependency (LLP 0159 B13). `createMap` and `createSet` pass the
list to `new Map` and `new Set`
(`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`).
A3 keeps `Map`, `Set` and `Array.prototype` of the client unmodified,
so these calls run no function of the program.
`CanonicalizeKeyedCollectionKey` keeps a BigInt unchanged, and the
keys and members are distinct by SameValue (LLP 0159 B25 items 2 and
3). So each `set` or `add` adds one entry or member, and no entry
replaces another.

**No reference writes a key or a member.** A key is a scalar, so index
0 of a pair never waits. A BigInt member holds its BigInt from the
parse and never waits. A fill writes only its own slot, which holds
the placeholder `null` (LLP 0159 B15). So no reference writes a BigInt
key or member.

**The premises for `MRG`.** The proposed transfer uses A1, A2, A3, A5 and A7 as read in B17, with the key and member slots added. In addition:

- **A1.** The marker at a key or a member adds no edge. The collection
  is one allocation with no same-row alias (LLP 0159 B13).
- **A2.** Case `n` does not throw at a key or a member, as at a value
  position (B17). The server writes a path entry only for an object, so
  no path ends at a BigInt key or member, and no path goes through one.
- **A7.** The decoded Map or Set has the unmodified `Map.prototype` or
  `Set.prototype` under A3, which has no `then`. A BigInt key or member
  has the unmodified `BigInt.prototype`, which has no `then`. So no
  callable `then` is reachable from them.

**B2–B11 for `MRG`.** The proposed transfer uses the readings of B17, with these additions.

- **B3 and B4.** The marker adds no entry and no link to a chain. The
  parse of the row at `L` and the release of `L` are those of the same
  input with each key and member present at the parse.
- **B5.** For a holder of a collection, `vH` is the decoded value of
  LLP 0159 B25: each decoded Map and Set has the authored keys and
  members in the same order, and each BigInt key or member is SameValue
  to the authored value.
- **B6.** No reference targets a chunk through the marker, and no
  reference writes a key or a member (above).
- **B7.** A grant on a holder of a collection takes the forms of B7,
  because the holder keeps its list use. The marker makes no chunk.
- **B10.** The proposed comparison pairs the revival of `L` and construction
  from its list. It requires SameValue for each decoded key and member
  in the two schedules.
- **B11.** An alias path ends at a shell or a binary slot, never at a
  key or member slot (A2 above).

**Claim.** B2–B11, the Boundary contract guarantee and the invariants
of this LLP are the proposed obligations for inputs of `MRG` of LLP 0159 B25 under B1,
with A1–A7 read as above. The marker at a key or a member adds no
chunk, edge, entry or reference, and the proposed construction obligation is one addition per key or
member.

The limits of B12 hold for `MRG`, with the cases beyond B25 of
LLP 0159 in place of the cases outside `MRF`. An array hole and a
collection whose entries a host adds by other steps are among them.
B19 reads valid Date values.

### B19: Valid Date slots and results of `MRD`

Prose-only. Take LLP 0159 B26 with A1–A7 of B1 as follows. The
client's case `D` allocates a Date from a conforming ISO string and
returns it without an edge, handler, entry or listener. A1 has the
same readiness graph as with `null` in those positions; no alias
uses a Date. A2 is the total decode under the intrinsic and
allocation premises of LLP 0159 B26, with no reference path going
to or through a Date. A3 applies to the same own data writes as B17,
with the Date intrinsics of LLP 0159 B26. A5 is the service argument
there, with no extra debt. For A7, a Date has no own `then` and its
unmodified prototype chain has none. In particular a native
resolution with the Date itself does not assimilate it. A4 and A6
are unchanged.

The proposed transfer of B2–B11 would use the cases of B17–B18 with these slot facts. The
marker exposes no new chunk and never waits. A record field or
index, including the Map pair's value index, is ready after its
parse step and no reference writes it. A containing holder still
waits for its other slots when required. The whole-result row at
`q` is exposed by the existing `$@`; the empty-key revival
completes initialization with its Date and reason `null`, with no
handler (B17). A grant there is eager or late, never deferred;
a parse after EOF performs no Date-marker lookup. The proposed delivery check expects each registration to receive the
retained value of that initialized chunk, and
path N takes its usual resolution job. The proposed comparison uses kind and epoch across runs and reuse of
the existing allocation within a run. The close and reference arguments of B7–B11
are unchanged. The limits of B12 apply with the cases outside
LLP 0159 B26. This does not add a Date-valued iterator outcome.

### B20: Invalid Date slots and results of `MRDN`

Prose-only. Take LLP 0159 B27 with A1–A7 of B1 read as in B19. A
nested invalid Date reaches the client as plain `null`. So at a
record field, an array index or the Map pair's value index, A1–A7
and B2–B11 are those of a `null` leaf of B1, with no Date and no
case `D`. At `q` the row is the marker `"$Dnull"`. A2 is the total
decode under the premises of LLP 0159 B27 with its host premise DN,
which makes `Date.parse("null")` return normally. `new Date` of a
Number does not throw. For A7, the Date has no own `then` and its
unmodified prototype chain has none. A1 and A3–A6 are as in B19.

The proposed transfer of B2–B11 would use the whole-result case of B19. The existing `$@`
exposes the row at `q`. The empty-key revival completes
initialization with its Date and reason `null`, with no handler. A
grant there is eager or late, never deferred. The proposed delivery check expects each registration to receive the
retained value of that initialized chunk. The proposed comparison at `q` uses Date kind and `TimeClip(P)` from
LLP 0159 B27 across runs and allocation reuse within a run. The
close and reference arguments of B7–B11 are unchanged. The limits of
B12 apply with the cases outside LLP 0159 B27. This does not add a
Date-valued iterator outcome.

### B21: Shared valid Date slots and results of `MRDS`

Prose-only. Take LLP 0159 B28 with A1–A7 of B1 read as in B19. Each
slot of a shared Date is a Date position of B19, with its own marker
in its own holder row or at its own `q`. Case `D` decodes each marker
with no edge, handler, entry or listener, so A1 has the readiness
graph of `null` at those positions, and no alias uses a Date. A2–A7
are as in B19, read at each slot.

The proposed transfer of B2–B11 would apply the cases of B19 at each slot. A nested slot is
ready after its parse step, and no reference writes it. Each
whole-result slot is the result of its own Promise, so its row is at
its own `q` and its own `$@` exposes it. The empty-key revival
completes the initialization of that chunk with its Date and reason
`null`, with no handler. A grant there is eager or late, never
deferred. The proposed delivery check expects the retained value for each
registration on a chunk, paired by slot across runs. The comparison
is Date kind and epoch. The close and reference
arguments of B7–B11 are unchanged. The limits of B12 apply with the
cases outside LLP 0159 B28. This does not add a Date-valued iterator
outcome.

### B22: Same-row aliases of the shared nodes of `MRA`

Prose-only. Take LLP 0159 B29 with A1–A7 of B1 as follows. The
readiness edges between distinct chunks are those of `MRF` for the
input with a short string at each later position of a shared node,
because the rows have the same uses (LLP 0159 B29). So they form the
DAG of N6 of LLP 0159 B19. The only new edges are the aliases
`$H:k1:…:kn` from the row of `H` to `H` itself. So A1 holds, with
these aliases as same-row aliases of B11. A2 holds: each path names
own data fields of first-home shells. A3–A7 are unchanged, because
the decoded values are those of B1 with more references to the same
records and arrays.

**S1 of B11.** Each alias is in the class of B11 S1. The path starts
at the value of the row of `H`, which is a record or an array: the
root record at 0, a list at `L`, or a record or array result at `q`.
It goes only through first-home slots of records, arrays and pairs,
so through no alias, constructor, Blob, `$@`, handle or deleted
field, and it ends at the inline shell of the shared node. The new
rows of LLP 0159 B19 with such aliases are thus admitted beside the
base rows of B11 S1. The hex ID starts with a digit or a lowercase
letter from `a` to `f`, and no tagged case of `parseModelString`
takes such a byte, so the alias reaches the reference case
(`Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`,
2664).

**Readiness at the alias.** Each parse of `H` starts with `H`
`BLOCKED` and no handler (1205): the root and each `q` in its fill or
at its first `then`, and each list chunk `L` nested in the parse of
its holder, at its one marker. So `getOutlinedModel` finds `H` `BLOCKED`
at each alias and calls `waitForReference` (2328), as in B11 S2. A
nested parse in the parse of `H` is the parse of a chunk that the row
of `H` names by a readiness edge between distinct chunks. Such a row
has no readiness edge to `H`, by the DAG above, and a nested row at a
list chunk of `MRA` has only the aliases of its own ID. So no nested parse waits
on `H`, and the nested handler is saved and restored (1337). U2 of LLP 0159 B19 holds
with one change: the row of `H` names `H` only by these aliases, and
each list ID is still named once, in the row of its holder.

**S2–S5 of B11.** The proposed transfer considers `s ≥ 1` aliases and
`e ≥ 0` waits on other chunks. A wait is a Blob use whose model at `b` is missing or
a collection use whose list chunk ends its parse with a dependency
(LLP 0159 B19, group lemma).
The completion writes the shell of the shared node into each alias
slot, in revival order, before `H` is `INITIALIZED`. If `e = 0`, `H`
is initialized in that completion. Then the value of a list chunk `L`,
its list `E`, is a ready input of its mapper, which reads the patched
list `E`, so a Map value or a Set member at an alias slot is the
shell itself. If `e > 0`, the last wake of a missing `b` or of a
waiting inner list chunk initializes `H`, and each such wake fills a
slot of a first-home shell or of a list `E`. No
wake writes an alias slot. A slot that waits can be inside the shared
node. It is filled once, in the one shell, so each position of the
shared node sees the filled slot. The release chain of LLP 0159 B19
is unchanged.

**B2–B11.** The proposed transfer uses the self references of B11. The root
and the `$@` chunks are exposed, the list chunks and Blob chunks are
internal-only. The proposed delivery obligations are one call per resolve
registration on an exposed chunk with its value after self patches,
and one fulfillment per reference. The proposed correspondence uses only the order cases of B9. A model row is
parsed only when it is complete
([LLP 0100](0100-flight-row-completion.explainer.md)), so the proposed B10 comparison would allow different parse steps
across byte partitions. It would compare the LLP 0159 B29 observation
and alias partition. The limits of B12 apply with the cases outside LLP 0159
B29.

### B23: Cross-holder references of `MRAX`

Prose-only. Take LLP 0159 B30 with A1–A7 of B1 as follows.

**Edges.** The rows of `MRAX` have the readiness edges of `MRA` (B22)
and one more kind. A **cross-holder reference** is the string
`$0:k1:…:kn` in a row at `q`, at a nested slot or as the whole row
(LLP 0159 B30). It revives through `getOutlinedModel` with the ID 0,
so it is a readiness edge from `q` to chunk 0. No row has a readiness
edge to a chunk `q`: each `q` is named only by one `$@` (B2), and `$@`
is not a readiness edge. The readiness edges out of chunk 0 and out of
each list chunk and Blob chunk go to list chunks, Blob chunks and the
base input (LLP 0159 B19, U2). So no cycle of readiness edges between
distinct chunks uses an edge from `q` to 0, and A1 holds. A2 holds:
each path names own data fields of first-home shells. A3–A7 are
unchanged, because the decoded values are those of B22 with more
references to the same records and arrays.

**Proposed root-first condition.** At each parse of a row at a chunk
`q` of the new work, the check would require chunk 0 to be
`INITIALIZED`.

Source cases. A row at `q` is parsed in its fill only when `q` has a resolve
list (M3), or at the first `then` on the recipe (M1). The other parse
paths of the client do not reach `q`:

- a readiness edge parses its target nested
  (`Source packages/react-client/src/ReactFlightClient.js:2697@f732f2ad70f3`),
  and no readiness edge targets `q`;
- a lazy wrapper is parsed when it is read
  (`Source packages/react-client/src/ReactFlightClient.js:516@f732f2ad70f3`)
  or met on a path
  (`Source packages/react-client/src/ReactFlightClient.js:2110@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2199@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2716@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2806@f732f2ad70f3`),
  and no lazy wrapper has `q` as its payload, because `q` is named
  only by one `$@` (B2);
- debug rows, development getters and console rows parse their
  chunks only under `__DEV__`
  (`Source packages/react-client/src/ReactFlightClient.js:1138@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2943@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5351@f732f2ad70f3`).
  An I/O info row parses its chunk at
  `Source packages/react-client/src/ReactFlightClient.js:5437@f732f2ad70f3`,
  or at `Source packages/react-client/src/ReactFlightClient.js:5441@f732f2ad70f3`
  for a chunk that exists, only under the profiling flag, not under
  `__DEV__` (`Source packages/react-client/src/ReactFlightClient.js:6047@f732f2ad70f3`).
  That flag is `__PROFILE__`
  (`Source packages/shared/ReactFeatureFlags.js:236@f732f2ad70f3`). The
  production client of B1 is the `NODE_PROD` bundle of the webpack
  Node client. That entry has only the bundle types `NODE_DEV` and
  `NODE_PROD` (`Source scripts/rollup/bundles.js:504@f732f2ad70f3`),
  and `NODE_PROD` is not a profiling bundle type
  (`Source scripts/rollup/build.js:290@f732f2ad70f3`). So that bundle
  sets `__DEV__` and `__PROFILE__` to false
  (`Source scripts/rollup/build.js:438@f732f2ad70f3`,
  `Source scripts/rollup/build.js:439@f732f2ad70f3`). So it has none of
  these parses, and a `D`, `J` or `W` row is a malformed row (B12);
- a stream parses its own chunks
  (`Source packages/react-client/src/ReactFlightClient.js:4014@f732f2ad70f3`),
  which are in the domain of LLP 0160, and `q` is a model chunk.

So no nested parse reads `q`, and the client calls `then` on no chunk
of the class (B2 item 4). So each parse of `q`
follows a `then` on `q` by the program, and the program holds `q`
before that call. The program holds `q` only after it receives a
value from which `q` is reachable (B2 item 2). Under A3 the program
gets a value of the response only as the argument of a resolve call,
and each such call passes the value of an `INITIALIZED` exposed chunk
(M1, M4). List chunks and Blob chunks are internal-only, so they pass
no value to the program, and no value of the base input reaches an ID
of the new work (B2). A chunk `q′` of the new work passes a value only
after the program holds it. So the first value that the program gets
from which a chunk `q` of the new work is reachable is the value of
chunk 0, and chunk 0 is
`INITIALIZED` at that call. No step leaves `INITIALIZED` (M6). The proposed root-first condition would carry that state forward to
each parse at `q`.

**The read.** At a cross-holder reference, `parseModelString` takes the
reference case
(`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`),
because the hex ID 0 is a digit (B22). `getOutlinedModel` (2664) finds
chunk 0 `INITIALIZED`, so it parses nothing and walks the path from
the value of chunk 0
(`Source packages/react-client/src/ReactFlightClient.js:2705@f732f2ad70f3`).
At each key `ki` the current value is a decoded record or array at a
first home, made by the parse of row 0:

- it is not a lazy wrapper, because its prototype is the unmodified
  `Object.prototype` or `Array.prototype` (A3) and it has no own
  `$$typeof` field (LLP 0107 keys);
- it has the own data field `ki`, because the decoded record keeps the
  keys of the authored record and the decoded array its indices
  (LLP 0159 B19, observation), and `MRAX` has no deleted field.

So the test for a plain record or array with an own field passes and
the step reads the field
(`Source packages/react-client/src/ReactFlightClient.js:2783@f732f2ad70f3`).
After `n` steps the value is the decoded `X` at its first home. It is
not a lazy wrapper, so the mapper runs once
(`Source packages/react-client/src/ReactFlightClient.js:2821@f732f2ad70f3`)
and returns `X` unchanged, because `X` is not a function (2974). The
slot gets `X`. The read adds no handler, dependency or reference, and
no entry to a resolve list of chunk 0. Chunk 0 is `INITIALIZED`, so
every slot of `X` and of the nodes below it holds its final value
(B4, state at a call).

**Groups.** The proposed group correspondence uses LLP 0159 B19 for rows at `q`
with a cross-holder reference adding no dependency. A row at `q` that
is the reference alone revives at the empty key of its wrapper to `X`,
creates no handler and completes in its parse with the value `X`, as a
row with a short scalar result. A record or array result of `q` keeps
the Blob and list waits of its own row, and the release chain of
LLP 0159 B19 is unchanged.

**B2–B11.** The proposed transfer uses B22. The resolve list of chunk 0 gets
no reference from the new work, so its entries are those of B2. The
resolve list of each `q` holds only program functions. The proposed delivery check expects one call per resolve
registration on `q` with its value, using the allocation of `X` at
cross-holder positions or as the whole result. A model
row is parsed only when it is complete
([LLP 0100](0100-flight-row-completion.explainer.md)), and the parse
of `q` waits for a call of the program, so the proposed comparison in B10 would allow different parse steps
and require the same value across byte partitions. The proposed comparison uses the observation of LLP 0159 B30,
including its alias partition and Promise results.

**Reachability and liveness.** The lemma and the read are source
steps for the admitted class. They do not show that a given input or
schedule occurs. Liveness is that of B4 and LLP 0159 B19: the
cross-holder reference adds no wait, so each chunk `q` that the
program subscribes to completes when its row has arrived and its own
Blob and list waits are released. The limits of B12 apply with the
cases outside LLP 0159 B30.

### B24: Same-row aliases of the shared collections of `MRM`

Prose-only. Take LLP 0159 B31 with A1–A7 of B1 as follows. The
readiness edges between distinct chunks are those of `MRF` for the
input with a short string at each later position of each shared node
and shared collection, because the rows have the same uses
(LLP 0159 B31). So they form the DAG of N6 of LLP 0159 B19. The only
new edges are the aliases `$H:k1:…:kn` from the row of `H` to `H`
itself, so A1 holds as in B22. A2 holds: each path names own data
fields of first-home shells and ends at the first-home slot of a
shared collection. A3–A7 are unchanged, because the decoded values are
those of B22 with more references to the same collections.

**S1 of B11, with one more target.** Each path starts at the value of
the row of `H` and goes only through first-home slots of records,
arrays, lists `E` and pairs, so through no alias, constructor, Blob,
`$@`, handle or deleted field. No path passes through a collection,
because no server entry has a collection as its parent (LLP 0159 B31).
The path ends at the first-home slot of the shared collection `Y`,
which holds the `$Q` or `$W` marker of the list chunk `L` of `Y`. This
adds one target to B11 S1: a slot whose marker revives to a collection
in the parse of `H`. The alias reaches the reference case as in B22
(3045, 2664).

**Ready list at the marker.** The row at `L` precedes the row of `H`
(LLP 0159 B19), and a model row is parsed only when it is complete
([LLP 0100](0100-flight-row-completion.explainer.md)). Chunk `L` is
internal-only and is named only by its one marker (B2). Its row
arrives before the row of `H` is complete, so no parse has met the
marker, and the fill finds no resolve list and parses nothing (1014).
So `L` is a recipe at the parse of `H` (LLP 0159 B19). So at the marker,
`getOutlinedModel` finds `L` with a resolved model and parses it
nested (2697), with the handler of `H` saved and restored (1337). Each
use in the row at `L` is one of these:

- the marker of an inner list, which ends `INITIALIZED` at its parse,
  by induction on depth;
- a same-row alias of `L`, which the completion of the parse of `L`
  patches (B11, B22, with `e = 0` for `L`);
- `$@`, which is not a use.

By item 2 of LLP 0159 B31 no Blob is a use in these rows. So the parse
of `L` adds no wait and ends `INITIALIZED` in its completion (B11 S4).
`getOutlinedModel` then takes the initialized branch with the empty
path. The mapper runs once (2821), and it is `createMap` or
`createSet` (3175, 3180), which returns a new Map or Set `Y′` from the
list (2891, 2898). The revival writes `Y′` into the first-home slot.
The marker adds no handler, dependency or reference. So after the
revival the first-home slot holds `Y′`, and it is not a slot that
waits.

**S2–S5 of B11.** Each alias meets `H` `BLOCKED` and adds a self
reference, as in B22. In the completion, `fulfillReference` walks the
path through own fields
(`Source packages/react-client/src/ReactFlightClient.js:2175@f732f2ad70f3`),
and its last step reads the first-home slot, which holds `Y′`. `Y′` is
not a lazy wrapper: the unmodified client constructor made it, it has
no own property, and its prototype chain is the unmodified
`Map.prototype` or `Set.prototype` and `Object.prototype` (A3), so it
has no `$$typeof` field. The mapper of the alias returns `Y′` unchanged
(2974), and the step writes it into the alias slot
(`Source packages/react-client/src/ReactFlightClient.js:2215@f732f2ad70f3`,
2221). The key is not empty and not `__proto__`, and no parent is an
element tuple, as in B11 S3. Each patch reads only shells, binary
slots and the first-home slots of ready collections, never an alias
slot and never a slot that waits. Those cases motivate an S3 check of patch-order independence and
S4–S5 checks with `s ≥ 1` aliases and `e ≥ 0` waits of `H` on other
chunks. Each such wait is a Blob or
list wait outside every shared collection.

If `H` is a list chunk, the mapper of `H` reads the patched list
`E` of `H` (B22). So a Map value or a Set member at an alias slot is
`Y′` itself.

**B2–B11.** The proposed transfer uses B22. The list chunk of each shared
collection gets no reference and has no resolve list. The proposed delivery obligations are one call per resolve
registration on an exposed chunk with its value after self patches,
and one fulfillment per reference. The proposed B10 comparison would allow different parse steps under
byte splits and require the row at `L` to be complete at each parse of
`H`. It would compare the LLP 0159 B31 observation and alias partition.

**Outside.** A list of a shared collection that can be `BLOCKED` at
its marker is not in this section. Its first-home slot waits at the
parse of `H`, and S4 puts each self patch of `H` before each fill of a
waiting slot of `H`. So S3 does not apply to that patch, and no order
certificate is given.

**Reachability and liveness.** The steps above are source steps for
the admitted class. They do not show that a given input or schedule
occurs. Liveness is that of B4 and B22 under A2: the list of a shared
collection adds no wait, so each chunk completes when its row has
arrived and its own Blob and list waits are released. The limits of
B12 apply with the cases outside LLP 0159 B31.

### B25: Cross-holder references to the shared collections of `MRMX`

Prose-only. Take LLP 0159 B32 with A1–A7 of B1 as follows.

**Edges.** The rows of `MRMX` have the readiness edges of `MRA` (B22)
and the cross-holder references `$0:k1:…:kn` in rows at `q`, at a
nested slot or as the whole row (LLP 0159 B32). Each such reference is
a readiness edge from `q` to chunk 0. As in B23, no row has a
readiness edge to a chunk `q`, and the readiness edges out of chunk 0
and out of each list chunk and Blob chunk go to list chunks, Blob
chunks and the base input. The list chunk `L` of a cross-holder
collection `Y` is named once, by its marker at the first home in
row 0. So no cycle of readiness edges between distinct chunks uses an
edge from `q` to 0, and A1 holds. A2 holds: each path names own data
fields of first-home shells and ends at the first-home slot of `Y`. A3
holds for `Y′`, the decoded `Y`: the unmodified client constructor
made it, it has no own property, and its prototype chain is the
unmodified `Map.prototype` or `Set.prototype` and `Object.prototype`.
So `Y′` has no `$$typeof` field and no callable `then`, and H2 of A7
holds for it. A4–A7 are unchanged otherwise, because the decoded
values are those of B22 with more references to the same collections.

**Ready list at the marker in row 0.** Take B24, ready list at the
marker, with `H` = 0. The row at `L` precedes row 0 (LLP 0159 B19),
and a model row is parsed only when it is complete
([LLP 0100](0100-flight-row-completion.explainer.md)). Chunk `L` is
internal-only and is named only by its one marker (B2). So `L` is a
recipe at the parse of row 0, and at the marker `getOutlinedModel`
parses it nested (2697), with the handler of chunk 0 saved and
restored (1337). Each use in the row at `L` is the marker of an inner
list, which ends `INITIALIZED` by induction on depth, a same-row alias
of `L`, which the completion of the parse of `L` patches (B11, B22,
with `e = 0` for `L`), or `$@`, which is not a use. By item 4 of
LLP 0159 B32 no Blob is a use in these rows. So the parse of `L` adds
no wait and ends `INITIALIZED` in its completion (B11 S4). The mapper
runs once (2821), and it is `createMap` or `createSet` (3175, 3180),
which returns the new collection `Y′` from the list (2891, 2898). The
revival writes `Y′` into the first-home slot. The marker adds no
handler, dependency or reference.

Row 0 holds no alias of `Y` (LLP 0159 B32 item 1). A self patch of
chunk 0 writes only its own alias slot (B11 S3), and a wake fills only
a slot that waits (B22). The first-home slot of `Y` is neither. So
from the revival of row 0 on, the first-home slot holds `Y′`, and
when chunk 0 is `INITIALIZED` it still holds `Y′`.

**Root-first lemma.** The proposed root-first correspondence uses B23 for rows at `q` of
`MRMX`. Its argument uses only that each `q` is named by one `$@` (B2),
the parse paths of the client and the exposure of the chunks, and
`MRMX` keeps all three premises. The proposed transfer would require
the same initialization of chunk 0 at each parse at `q`.

**The read.** At a cross-holder reference, `parseModelString` takes
the reference case (3367), as in B23. `getOutlinedModel` (2664) finds
chunk 0 `INITIALIZED`, so it parses nothing and walks the path from
the value of chunk 0 (2705). At each key `ki` the current value is a
decoded record or array at a first home, made by the parse of row 0.
It is not a lazy wrapper, and it has the own data field `ki`, as in
B23. So the test for a plain record or array with an own field passes
and the step reads the field (2783). After `n` steps the value is the
content of the first-home slot of `Y`, which is `Y′`. No step reads a
field of `Y′`. `Y′` has no `$$typeof` field (A3 above), so the loop for
a lazy target does not run
(`Source packages/react-client/src/ReactFlightClient.js:2796@f732f2ad70f3`).
The mapper runs once (2821) and returns `Y′` unchanged, because `Y′`
is not a function (2974). The slot gets `Y′`. The read adds no
handler, dependency or reference, and no entry to a resolve list of
chunk 0 or of `L`. It does not reach chunk `L`.

**Nested slot and whole result.** The explanation considers each of these separately.

- **Nested slot.** The read runs in the revival of the row at `q`, at
  the slot of the reference, and writes `Y′` into that slot. It adds
  no dependency, so the group of `q` keeps only the Blob and list
  waits of its own row (LLP 0159 B19, group lemma).
- **Whole result.** The row at `q` is the JSON string `"$0:k1:…:kn"`.
  It revives at the empty key of its wrapper to `Y′`, creates no
  handler and completes in its parse with the value `Y′`, as a row
  with a short scalar result (B23, groups).

The release chain of LLP 0159 B19 is unchanged.

**B2–B11.** The proposed transfer uses B23 and B24. The resolve list of
chunk 0 gets no reference from the new work, so its entries are those
of B2. The list chunk of each cross-holder collection gets no
reference and has no resolve list. The resolve list of each `q` holds
only program functions. The proposed delivery check expects one callback with the value of
`q` and no receiver for each path-D resolve registration. Its expected
value holds `Y′` in the slot or as the whole result. The check also
requires no reject callback, no call without a resolve function, one
resolve call and one J2 for path N, and one fulfillment per reference.
The proposed B10 comparison would allow parse timing to vary with
the byte partition and require equal values, with the row at `L`
complete at each parse of row 0. It would compare the LLP 0159 B32
observation, alias partition and Promise results.

**Outside.** These cases are not in this section, and it makes no
claim on them:

- a list of `Y` that can be `BLOCKED` at its marker. The first-home
  slot then holds the placeholder `null` after the revival of row 0,
  and only the wake of `L` fills it. No argument is given that this fill
  writes `Y′` into the slot that a read reaches before chunk 0 is
  `INITIALIZED`;
- a same-row alias of `Y` in row 0 beside a read, and two references
  to `Y` in one row at `q`;
- a path into the list `E` of `Y`, a path through `Y′`, cycles, and
  hostile or malformed rows.

**Reachability and liveness.** The steps above are source steps for
the admitted class. They do not show that a given input or schedule
occurs. Liveness is that of B4 and B23 under A2: the list of a
cross-holder collection and each reference add no wait, so each chunk
`q` that the program subscribes to completes when its row has arrived
and its own Blob and list waits are released. The limits of B12 apply
with the cases outside LLP 0159 B32.

### B26: Leaves of `MRD` in the same-row aliases of `MRAD`

Prose-only. Take LLP 0159 B33 with A1–A7 of B1 as follows.

- **A1.** The readiness edges between distinct chunks are those of the
  input `ρ(I)` of `MRD` of LLP 0159 B33, read by B13–B19 for the
  leaves, so they form the DAG of N6 of LLP 0159 B19. The only edges
  from a row to its own ID are the aliases of B22. A `"$t"` is an edge
  to a text chunk that is `INITIALIZED` at every parse of its holder
  (B13). The other leaf markers name no chunk (B14–B19).
- **A2.** Each alias path names own data fields of first-home shells
  (B22). No path goes to or through a leaf, a Date or a deleted field
  (B14, B19). A deleted field held `undefined`, and each alias slot
  holds the placeholder `null` until the completion, so the revival
  deletes no alias slot and no key of a path.
- **A3–A7.** These are as in B13–B19 at each leaf slot and as in B22
  for the aliases.

The proposed transfer of B2–B11 uses B22 with `e` the wait count of
`ρ(I)` and B13–B19 at each leaf slot. Each leaf is revived once, in the parse of
the row of its own holder: in the one first-home shell for a leaf of
the row of `H`, or in the row at `L` or at `q` for a leaf below a list
or a Promise under the shared node. It adds no wait, so the completion
of the parse of `H` writes the shell of the shared node, with its
leaves in place, into each alias slot before `H` is `INITIALIZED`. A
Date at the whole result of a Promise below the shared node is as in
B19. The proposed comparison uses the observation of LLP 0159 B33. The limits of B12 apply with the cases outside
LLP 0159 B33.

### B27: References of `MRAMX`

Prose-only. Take LLP 0159 B34 with A1–A7 of B1 as follows.

**Edges.** The readiness edges are those of B22–B25 together: list
markers, Blob markers, same-row aliases (self edges), and cross-holder
references from a row at `q` to chunk 0. Each list chunk is named once,
by its marker at the first home. No other row has a readiness edge to
a chunk `q` (the self edges of a row at `q` are allowed): each `q` is
named by one `$@`, which is not a readiness edge (3082). The edges out
of chunk 0 and out of each list chunk and Blob chunk go to list chunks,
Blob chunks and the base input. So no cycle of
readiness edges between distinct chunks uses an edge from `q` to 0,
and A1 holds. A2 holds: each path names own data fields of first-home
records and arrays (LLP 0159 B34, path lemma). A3 holds for each `Y′`
as in B25.

**Ready lists.** For each shared Map or Set `Y` with its first home in
the row of `H` (0, `q` or `L`), the row at its list precedes the row of
`H`, and the parse of the list at its one marker ends `INITIALIZED`
(B24 with that `H`, and B25 for `H` = 0). The mapper runs once (2821),
and the revival writes `Y′` into the first-home slot.

**First-home slots are stable.** In each row, the slots on a
first-home path and the first-home slot at its end are never written
after the revival:

- a self patch writes only its own alias slot (B11 S3), and an alias
  slot is never on a path (LLP 0159 B34, path lemma);
- a wake fills only a slot that waits (B22). A slot that waits holds a
  Blob or the marker of a list that can be `BLOCKED`. A parent on a
  path is a record or an array, and the end slot of a path holds a
  record, an array or a ready list. So no slot that waits is on a path.

**Same-row patch order.** In row 0 there can be same-row aliases of
same-holder nodes (B22), of same-holder collections (B24), and of
cross-holder nodes and collections at their later root positions. Each
self patch reads only first-home slots, which hold their final values
from the revival on (above). So the order of the self patches among
themselves and against the fills does not change a value that a self
patch reads, and B11 S4 puts all self patches before chunk 0 is
`INITIALIZED`. The same holds in each row at `q` and at `L` for the
aliases of the nodes and collections with that holder.

**Proposed root-first condition.** At each parse of a row at `q`, the
check would require chunk 0 to be `INITIALIZED`. The argument in B23 uses only that each `q` is named by
one `$@`, the parse paths of the client and the exposure of the
chunks. `MRAMX` keeps all three. For a nested Promise, the program
holds `q2` only after it receives the value of its holder, so the
induction describes the proposed extension. General coverage remains open.

**The reads.** Under the proposed root-first condition,
`getOutlinedModel` would take its `INITIALIZED` branch (2705) and walk
the path. Each step reads an own field of a plain record or array at a
first home (2783), and the end slot holds `Z′`. No step reads a field
of a Map or a Set. If `Z′` is a Map or a Set, it has no `$$typeof`
field, so the loop for a lazy target does not run (2796), and the
mapper returns it (2821). The read adds no handler, dependency,
reference or resolve-list entry, and it does not reach a list chunk.

**Several references in one row at `q`.** Each read is synchronous and
independent: it reads only chunk 0, which does not change, and writes
only its own slot. The proposed multi-read check expects each of the `k ≥ 2` slots to
receive its `Z′` independently of read order and add no dependency. The same-row aliases in the row at `q`, of nodes with the
holder `q`, read only first-home slots of that row, never a slot that
a cross-holder read wrote (path lemma). So the group of `q` keeps only
the Blob and list waits of its own row and its self patches (B22). A
row at `q` that is a whole cross-holder result is the reference alone
(LLP 0159 B34, whole-result lemma) and completes in its parse with
`Z′`.

**Proposed alias and delivery comparison over admitted cuts.**
Complete-row parsing ([LLP 0100](0100-flight-row-completion.explainer.md)),
list-before-holder order and root-first initialization supply the
cases for the comparison. It would allow the parse step to vary with
byte partitions, batches, read completion order and flush cuts, and
would require equal decoded values (B10). For path D it would check
one resolve call per registration on `q` with the value of `q` and no
reject call. For path N it would check one resolve call and one J2
using the non-callable `then` premise. The candidate comparison uses
the order cases of B9 and the authored partition of LLP 0159 B34.

**Outside.** No claim is made on a list that can be `BLOCKED` at a
first-home marker, a path into a list `E` or through `Y′`, a reference
into a row other than its own row or row 0, shared Blobs and Promises,
cycles, and hostile or malformed rows.

**Reachability and liveness.** The steps above are source steps for
the admitted class. They do not show that a given input or schedule
occurs. Liveness is that of B4 and B23 under A2. The limits of B12
apply with the cases outside LLP 0159 B34.

### B28: Leaves of `MRD` in `MRAMX`

Prose-only. Take LLP 0159 B35 with A1–A7 of B1 as follows.

- **A1.** The readiness edges between distinct chunks are those of B27
  for the shared nodes and those of B13–B19 for the leaves. A `"$t"`
  is an edge to a text chunk that is `INITIALIZED` at each parse of its
  holder, and a text chunk has no edge out (B13). The other markers
  name no chunk (B14–B19). No row other than `q` has a readiness edge
  to `q`. The only edges into `q` are the self edges of the same-row
  aliases in the row at `q` (B22). So the DAG of B27 is unchanged.
- **A2.** Each path names own data fields of first-home records and
  arrays (LLP 0159 B34, path lemma). No path goes to or through a leaf
  or a deleted field. A first-home key, an alias slot and a
  cross-holder reference slot never revive to `undefined` (LLP 0159
  B35). So R-087 deletes no key of a path and no alias slot.
- **A3–A7.** As in B13–B19 at each leaf slot, and as in B27 for the
  shared nodes.

The proposed transfer of B2–B11 uses B27 and B13–B19 at each leaf
slot. Each leaf is
revived once, in the parse of the row of its holder. It adds no wait.
So each list of a shared collection is still ready, each self patch
writes the shell with its leaves in place before its holder is
`INITIALIZED`, and each cross-holder read sees chunk 0 with its leaves
and deletions done. A leaf at a whole result is as in B13–B19. The proposed comparison uses the observation of LLP 0159 B35. The
limits of B12 apply with the cases outside LLP 0159 B35.

### B29: Shared Promises in `MRAMQXD`

Prose-only. Take LLP 0159 B36 with A1–A7 of B1 as follows. This
section reads B27 and B28 with the shared Promises of kind S and kind X
of [LLP 0164](0164-flight-same-holder-shared-promise.explainer.md)
B12. A chunk `q` can now be named by several `$@`, in one row or in
several rows: the row of its holder for kind S, and row 0 and the rows
at other Promises for kind X. Each `$@q` can be in a first-home shell
of a shared node, in a list row of a shared Map or Set, or at an
ordinary slot.

**Edges.** The readiness edges are those of B28: list markers, Blob
markers, text edges, the self edges of the same-row aliases, and the
cross-holder references from a row at `q` to chunk 0. `$@q` names its
chunk and is not a readiness edge (3082), for any number of `$@q` in
any number of rows. So the only edges into a chunk `q` are the self
edges of the aliases in the row at `q`, and the DAG of B27 is
unchanged. A1 holds. A2 holds: each path names own data fields of
first-home records and arrays, and no path goes to or through a `$@`
slot, a leaf, a deleted field, an alias slot, a read slot or a slot
that waits (LLP 0159 B36, path lemma). A3 holds for each decoded Map
and Set as in B25. A7 holds: the value of each chunk `q` is a leaf, an
unshared node or a decoded cross-holder node `Z′`, none of which has a
callable `then` (B25, LLP 0164 B12). A chunk at a nested slot is not
the value of a chunk. A4–A6 are as in B28.

**One chunk for each `q`.** Each `$@q` revives with `getChunk` for `q`
(3082, 1966, 1988), and the receipt of the row at `q` resolves the
chunk in the map or makes it (3738). The map has no step that removes
it, and for the chunks of the domain the normal close changes only a
`PENDING` chunk (1539, B7 item 5). The row at `q` arrives before the
end (LLP 0159 B36, debt), so the proposed correspondence uses the branches where `getChunk`
reuses an existing entry or creates one before close. The check would
require one chunk object for `q` across parse and receipt orders. A
cross-holder read returns `Z′` from the value of chunk 0. It makes no
chunk, and each `$@q` slot inside `Z′` holds the chunk that the parse
of row 0 put there. The proposed identity check would require each position of a shared
Promise, including a cross-holder read, to hold the same chunk for `q`.

**Proposed root-first condition for repeated `$@`.** The check would
require chunk 0 to be `INITIALIZED` at each parse of a row at a new
Promise chunk `q`, for both shared kinds and for unshared Promises. Here `q ≠ 0`: chunk 0 is the root chunk, not a
Promise chunk of the new work.

B23 describes this when each `q` is named by one `$@`. The argument below
does not use the number of `$@`. It uses the parse paths of the client,
the edges above and the exposure of the chunks.

1. **Parse paths.** A model chunk is parsed only at these sites: in
   `then` on a recipe (325, with the call at 335); at the fill of its
   row when it has a resolve list (1014, with the call at 1038); at
   the read of a lazy wrapper (516); at a readiness edge to it (2697);
   at a lazy wrapper met on a path (2110, 2199, 2716, 2806); at the
   development debug and getter steps (1138, 2943); at a console row or
   an I/O info row (5351, 5437, 5441); and in a stream, on its own
   chunks (4014).
2. **No edge from another row.** By the edges above, no row other than
   the row at `q` has a readiness edge to `q`. A self edge of the row
   at `q` runs only in the parse of `q`, while `q` is `BLOCKED`, and
   does not parse `q` (B11 S2). So 2697 never parses `q`, and no
   `waitForReference` from another row puts a reference on the resolve
   list of `q`.
3. **No lazy wrapper of `q`.** `$@q` returns the chunk itself (3082),
   not a wrapper. The client makes a lazy wrapper only for a `$L`
   marker and for an element, and the class has no lazy value and no
   element (B2 item 4, LLP 0164 B1). So 516, 2110, 2199,
   2716 and 2806 never read `q`.
4. **No development, profiling or stream parse.** As in B23: the
   production bundle has no `__DEV__` and no profiling step, so 1138,
   2943, 5351, 5437 and 5441 do not run, and a stream parses only its
   own chunks, while `q` is a model chunk. The tee, with its rows of
   `beginRow` and its entry points at 6141 and 6155, is outside the
   domain (B1): at the pin only the turbopack Node client imports the
   tee module. No production Flight file of `react-server-dom-webpack`
   (no file outside its `__tests__` folders) imports it or names a tee.
   Only its test files call `tee`, as a method of a test stream.

So each parse of `q` is the call at 335 or at 1038. At 335 the
program is in a call of `then` on `q`. At 1038 the resolve list of `q`
is not empty, and by item 2 and B2 item 4 each entry is a program
function. So each parse
of `q` follows a `then` on `q` by the program, and the program holds
`q` before that call.

5. **Exposure through a delivered value.** Under A3 the program does
   not read a field of a chunk or of the response, so it gets a chunk
   of the response in two ways only: chunk 0 from `getRoot` (B2 item
   1), and a chunk that is reachable from a value that a resolve call
   gives to it. Each resolve call passes the value of an `INITIALIZED`
   exposed chunk (M1, M4). List, Blob and text chunks are
   internal-only and pass no value to the program, and no value of the
   base input reaches an ID of the new work (B2). The `$@q` slots are
   in row 0, in rows at Promises, in list rows and in shells of shared
   nodes, and a cross-holder read in a row at `q″` gives a node of
   chunk 0. In each case the chunk `q` is reachable only from the
   value of chunk 0 or from the value of a Promise chunk of the new
   work.

Take the first resolve call that gives the program a value from which
a Promise chunk of the new work is reachable. Before that call the
program holds no such chunk, so it has made no `then` on one, and no
such chunk has passed a value. So that call passes the value of
chunk 0, which is `INITIALIZED` at that call. No step leaves
`INITIALIZED` (M6). The proposed argument carries that state forward
to each later parse at `q` without using the number of `$@q` markers or
rows. A check of that safety condition would leave service and
reachability separate.

**Ready lists and first-home slots.** The proposed transfer applies
the B27 conditions with the Promise slots added. A `$@q` in a list row is not a use, so the parse of each list of
a shared Map or Set still ends `INITIALIZED` at its one marker, and the
mapper runs once (2821). A `$@q` slot gets its chunk at the revival. It
is not a slot that waits, not an alias slot and not on a path. So each
first-home slot on a path keeps its value from the revival on, each
self patch reads only first-home slots, and B11 S4 puts all self
patches of a row before that row is `INITIALIZED`. A Map value or a Set
member that is a chunk is in the list before the mapper runs.

**The reads.** Under the proposed root-first condition,
`getOutlinedModel` would find chunk 0 `INITIALIZED` and walk the path
from its value (2705). Each step reads an own field of a
plain record or array at a first home (2783), and the end slot holds
`Z′`. No step reads a `$@` slot. The read adds no handler, dependency,
reference or resolve-list entry, and it parses no chunk. A late parse
of a recipe `q` after the end finds chunk 0 in the map, so `getChunk`
does not take the closed branch. In one row at `q` the reads, the
`getChunk` calls of the `$@` markers and the self references are
independent: each read and each `getChunk` is synchronous and writes
only its own slot. So their order changes no value. A row at `q` that
is a whole cross-holder result is the reference alone and completes in
its parse with `Z′`.

**R-087 and Sets.** A first-home key, an alias placeholder `null`, a
read slot and a `$@` slot never revive to `undefined`, so R-087 deletes
no key of a path, no alias slot and no Promise slot (LLP 0159 B36). The
members of each decoded Set are distinct: primitives as authored,
chunks by Promise identity, and nodes by allocation (LLP 0159 B36).

**Proposed delivery.** The transfer uses B2 with its `MRQXD` exception: the chunk of a kind
S Promise is named by `$@` in the row of its holder only, and the chunk
of a kind X Promise by `$@` in row 0 and in the rows at its `q′` only.
A cross-holder read returns a node that holds the chunk, so a value of
a Promise chunk can make the chunk of a Promise of row 0 reachable, but
the read names no chunk and adds no entry. The resolve list of each
`q` holds only program functions outside its own parse. The proposed check expects
one call with the chunk value and no receiver per exposed path-D
resolve registration, including on chunk 0 and each `q` position. It
requires no reject call, no call without a resolve function, one
resolve call and one J2 per path-N registration, and one fulfillment
per reference. The count is per registration, with the order
conditions of B9.

**Proposed correspondence over cuts.** A model row is parsed only
when complete ([LLP 0100](0100-flight-row-completion.explainer.md)).
List-before-holder order and a `then` after chunk 0 initializes
supply the readiness cases. The comparison would require byte
partitions, batches, read completion order and flush cuts to
preserve the parsed value while allowing the parse step to vary.

**Reachability, liveness and agreement.** The source cases propose a
service check under A2 and A5 using B4 and B23. Once a subscribed
chunk's row arrives and its own Blob and list waits release, the
check would require the chunk to complete. The proposed agreement
check would compare the LLP 0159 B36 observation across completed
runs. Reachability of those runs remains a separate obligation.

**Outside.** No claim is made on a list that can be `BLOCKED` at a
first-home marker, a cross-holder position with a list holder, a first
home in a Promise row, a path into a list `E` or through `Y′`, a shared
Blob, a shared Promise as a whole result, cycles, and hostile or
malformed rows. The limits of B12 apply with the cases outside
LLP 0159 B36.

<a id="b30"></a>
### B30: Compare Map completion and a two-dependency wake

TLA tree/l4/flight-wire/TraceMixedCallbacks.tla#HolderWake

On [LLP 0156 B48](0156-flight-multiple-iterator-fields.explainer.md#b48)
register two root listeners and reenter from the first. The Map
list holds a Blob whose completion at row 6 permits root delivery.
Check its text and the shared child handle. Register the same
function twice through that handle with a listener between them
that registers again. Both Blob texts must be p and q. The second
definition at row 17 permits delivery. Add a final listener after
EOF. Require the exact sequence in each build. In development both
reentries follow the original listeners. In production they occur
inside the first root and middle child callbacks respectively.
The private list is observed through its Map and the root callback.
The trace does not enumerate internal initialization references.

## Boundary contract

**Premises.** B1: an input of `MRF` of LLP 0159 B19 with A1–A7, in the
production client. B13: an input of `MRL` of LLP 0159 B20 with A1–A7
read for it. B14: an input of `MRU` of LLP 0159 B21 with A1–A7 read
for it. B15: an input of `MRS` of LLP 0159 B22 with A1–A7 read for
it. B16: an input of `MRK` of LLP 0159 B23 with A1–A7 read for it.
B17: an input of `MRI` of LLP 0159 B24 with A1–A7 read for it. B18:
an input of `MRG` of LLP 0159 B25 with A1–A7 read for it. B19:
an input of `MRD` of LLP 0159 B26 with A1–A7 read for it. B20: an
input of `MRDN` of LLP 0159 B27 with A1–A7 read for it, under DN.
B21: an input of `MRDS` of LLP 0159 B28 with A1–A7 read for it.
B22: an input of `MRA` of LLP 0159 B29 with A1–A7 read for it.
B23: an input of `MRAX` of LLP 0159 B30 with A1–A7 read for it.
B24: an input of `MRM` of LLP 0159 B31 with A1–A7 read for it.
B25: an input of `MRMX` of LLP 0159 B32 with A1–A7 read for it.
B26: an input of `MRAD` of LLP 0159 B33 with A1–A7 read for it.
B27: an input of `MRAMX` of LLP 0159 B34 with A1–A7 read for it.
B28: an input of `MRAMXD` of LLP 0159 B35 with A1–A7 read for it.
B29: an input of `MRAMQXD` of LLP 0159 B36 with A1–A7 read for it.

**Proposed boundary obligations.** The general delivery check would
require one call per exposed path-D resolve registration with the
chunk value and no receiver, no reject call, no call for a
registration without a resolve function, one resolve call and one J2
per path-N registration, and one fulfillment without rejection per
reference. The alias checks would require each admitted self reference
to be fulfilled once in parse completion before initialization.
The B23 and B25 cross-holder checks would require reading initialized
chunk 0 without adding a reference. The B24 and B25 collection checks
would compare the collection identity with its allocation at the
first home. The B26, B27 and B28 comparisons would use the shared
node reached by patch or root read and check its leaf content where
applicable. The B29 check would require a single chunk per shared
Promise ID, initialized chunk 0 at each Promise parse and one call per
registration. These proposed checks use the order cases of B9.

## Sources

- OBSERVED B30, `Source packages/react-client/src/ReactFlightClient.js:2664@bd1b10d8245d`.
- OBSERVED B30, `Source packages/react-client/src/ReactFlightClient.js:723@bd1b10d8245d`.

- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:94@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:546@f732f2ad70f3`
  return the root chunk.
- `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:365@f732f2ad70f3`
  are `then` and its state branches.
- `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  revive a Promise chunk and an outlined value.
- `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2273@f732f2ad70f3`
  add, fulfill and count a reference.
- `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`
  fill, parse and complete a model chunk.
- `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`
  initialize a blocked chunk.
- `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:743@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:758@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`
  wake, reject, scan for a cycle and put back a list.
- `Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`
  queue a registry symbol as a model row.
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`,
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:144@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
  read the Node stream, close the response at its end and settle the
  chunks at close.
- `Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`
  register an object at its parent path and reuse that entry.
- `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`
  save and restore the handler, revive a row in order and map an
  alias to its target.
- `Source packages/react-client/src/ReactFlightClient.js:3243@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`
  decode `undefined` and delete an `undefined` record field (B14).
- `Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`
  decode a special number and write it back to a record field (B15).
- `Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`
  construct a Map or a Set with special-number keys or members (B16).
- `Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`
  decodes a BigInt (B17), also at a key or a member (B18).
- `Source packages/react-client/src/ReactFlightClient.js:2705@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2783@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2821@f732f2ad70f3`
  read the path of an initialized chunk through own fields and map
  its target once (B23).
- `Source packages/react-client/src/ReactFlightClient.js:2175@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2215@f732f2ad70f3`
  step a self reference through own fields and map its target (B24).
- `Source packages/react-client/src/ReactFlightClient.js:2796@f732f2ad70f3`
  tests the target of a path for a lazy wrapper (B25).
- `Source packages/react-client/src/ReactFlightClient.js:5441@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6047@f732f2ad70f3`
  parse an I/O info row only under the profiling flag (B23).
- `Source scripts/rollup/bundles.js:504@f732f2ad70f3` and
  `Source scripts/rollup/build.js:290@f732f2ad70f3` give the webpack
  Node client only the bundle types `NODE_DEV` and `NODE_PROD`, which
  are not profiling bundle types (B23).
- `Source packages/react-client/src/ReactFlightClient.js:2697@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:516@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4014@f732f2ad70f3`
  are parse paths that do not reach a chunk `q` (B23).
- LLPs 0093, 0107, 0117, 0133, 0134, 0141, 0155, 0156, 0159 and 0160
  give the delivery relation, the order of readiness edges, the
  admitted same-row aliases, the service, the path-N premises and the
  release chains that this LLP composes.

## Invariants

Prose-only. The proposed B1 invariant would require one detachment
per resolve array, at most one reinsertion of the same array, and at
most one dispatch in array order with the chunk value. The source
cases track program functions only on exposed chunks and references
only on targets of readiness edges. They explain the proposed
self-reference lifetime, from the parse of its chunk to fulfillment
at completion.

The service obligation is one resolve call per path-D registration
with a resolve function on an exposed chunk, one fulfillment per
reference, no reject call, and eager or deferred grants inside row
dispatch at controller step boundaries before EOF. The general
correspondence remains open.


## Model

B30 uses TraceMixedCallbacks. The abstract model of LLP 0141 checks the list rules for one
cell with no `BLOCKED` state and no reference entry. No model run checks
the chunks of this LLP.

## Rulings

the surplus-read and late-pipe failures each remain one exact
counted FAIL. All-order coverage is closed with no qualified pass, and its coverage
requirement is not met. No cutoff and no proof reuse.

## Verification and completion

At bd1b10d8245d, `pnpm flight mixed-callbacks` checks both builds. Early root, early child and lost registration violate `HolderWake`. These are R-129 observations.

1. **Source explanation.** B2–B11 and B13–B29 with the cited lines and LLPs.
2. **Checks.** Run `pnpm check llp-refs` and `pnpm check pairing` on
   the exact committed archive. The mixed replay above covers B30 only.
3. **Gate grading.** Unchanged.
