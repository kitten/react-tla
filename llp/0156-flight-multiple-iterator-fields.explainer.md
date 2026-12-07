# Several single-shot iterator fields in one Flight root

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

[LLP 0134](0134-flight-producer-word-certificate.explainer.md) admits
at most one iterator field in its joint root. This LLP proves a
certificate for a root with two or more single-shot iterator fields at
React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. Each field holds a
distinct fresh native async generator of the
[LLP 0126](0126-flight-iterator-producer.explainer.md) family. All
outcome trees are fresh and pairwise disjoint, every generator returns,
and each handle has its own reader.

The handles share the request ID counter, the pending counter, the
regular FIFO, the flush and the client response. B2 shows that the jobs
of different handles do not read each other's identity-keyed state.
B3–B7 then compose the per-handle certificates of LLP 0126 over the
shared counters, the word, the flush, the client and service. B8 gives
an abstract model with fault controls. B9 states which results of
LLPs 0151–0155 carry over to a handle, and with which change. B10
states which other families of the LLP 0134 joint root compose with
this class and which stay open. B11 separates proof, family lemmas and
premises.

This is a source proof in prose for every finite number of handles,
items and calls under the premises of B1. This LLP advances Q62
coverage for this class only. The Q62 coverage requirement is still
unmet. This LLP gives no qualified pass and no Q60 cutoff.

## Behaviour

### B1: Fix the class

Prose-only. Render a fresh plain record `R` whose own fields are
`f1, …, fk` with `k ≥ 2`, in the walk order of LLP 0107, and no other
fields. The keys satisfy the key restrictions of
[LLP 0107](0107-flight-ordinary-certificate.explainer.md). Field `fi`
holds a fresh native async generator `gi`. Each `gi` satisfies
LLP 0126 B1 for its own field: a finite list of successful yields
`v(i,1), …, v(i,ni)`, with `ni ≥ 0`, and one successful return `ri`,
which can be `undefined`. The outcomes are ordinary scalars or trees in
the LLP 0107 record, dense array and native binary leaf domain. Text
items and long text use Unicode scalar strings. Add these conditions
across fields:

1. **Distinct and disjoint.** `gi ≠ gj` for `i ≠ j`. Every reference
   identity in every outcome tree is fresh. The identities of the
   trees of `gi` and of `gj` are disjoint for `i ≠ j`, and no tree
   holds `R`, a generator, a Promise or another handle.
2. **Fixed outcomes.** The outcome list of each `gi` is fixed by the
   author. It does not depend on flushes, delivery, client demand or
   the progress of another generator. A generator can wait between its
   steps on anything, so the order of the jobs of different handles is
   free.
3. **No cross-field effects.** The code of `gi` reads and writes no
   outcome of `gj`, calls no method of `gj` and of no handle, makes no
   `react-dom` call, no hint and no Flight API call. Only the producer
   drives each generator, with no arguments.
4. **Readers.** The call program has one reader per handle. Reader `i`
   makes a fixed finite number `ci` of no-argument `next()` calls on
   the handle of `fi`, all on its one cursor. `ci` can exceed
   `ti = ni + 1`. A call can come from a listener of any handle,
   including from a listener of another handle while that handle fills
   a slot.
5. **Profile and bounds.** Use the main-only production profile of
   LLP 0126 B1: no debug destination, tee, temporary references,
   registrations, taint entries, contextual work, custom hooks or other
   producers. The pinned build has the Flight ledger flag on
   ([LLP 0148](0148-flight-iterator-long-text-return.explainer.md)
   B2). The premise is no authored ledger use, and B2 gives the bridge
   for this class. Use a successful Node byte-mode transport with UTF-8
   string decoding and a retained ordinary main response. The ID bound
   `A ≤ 2^31 - 1` of B3 and the LLP 0126 B3 length bound hold, and so
   do the LLP 0126 B4 array bounds for each handle.

Two readers of one handle, a repeatable `X`, a rejecting generator, a
shared or aliased identity across fields or items, a first-seen object
in a yield and any other root field are outside the class (B10).

### B2: The jobs of different handles are isolated

Prose-only. A **job** is the root task, or one `progress` reaction of a
generator. Each job runs to its end with no other job inside it. The
root render makes the first `next()` call of each generator
(`Source packages/react-server/src/ReactFlightServer.js:2134@f732f2ad70f3`),
and a native async generator gives its result through a Promise
reaction. So no reaction runs inside the root task. A reaction makes
the next `next()` call only after its emission
(`Source packages/react-server/src/ReactFlightServer.js:2072@f732f2ad70f3`).
The generator code that this call runs is user code of the same
handle. By B1 item 3 it changes no Flight state and no state of
another handle.

The shared server state that a job can read or write is this:

1. **Counters and queues.** `nextChunkId`, `pendingChunks`, the regular
   queue and `flushScheduled`. B3–B5 treat them.
2. **The dedupe map.** The root task writes an entry for `R`. Its walk
   of field `fi` sets the task model to `gi`
   (`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`),
   misses the map, writes the path entry of `gi` below `R`
   (`Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`)
   and reaches the async-fragment route in the unkeyed context
   (`Source packages/react-server/src/ReactFlightServer.js:5185@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:2735@f732f2ad70f3`).
   The stream task copies that model, so its creation writes the
   by-value entry of `gi` at its own ID
   (`Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`).
   An item job walks the wrapper `{'': v}`, which is new, so it writes
   no entry (LLP 0151 B3). A done job with a non-undefined return
   creates an outline task, which writes the entry of `ri` if it is an
   object, and the walk of `ri` writes path entries for its children.
   Every key of the map is therefore `R`, a generator or an object of
   one return tree. By B1 item 1 the walk of a job of handle `i` meets
   no object of another handle, no generator and not `R`. So each
   lookup of such a job either misses, or hits an entry that a job of
   handle `i` wrote. The only hit is the outline root `ri` at its own
   ID, as in LLP 0126 B2.
3. **The model root.** `modelRoot` is one module variable
   (`Source packages/react-server/src/ReactFlightServer.js:4619@f732f2ad70f3`).
   Only a task retry sets it
   (`Source packages/react-server/src/ReactFlightServer.js:7754@f732f2ad70f3`),
   so an item job starts with the value that an earlier job of any
   handle left. The walk reads it only after a dedupe hit
   (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).
   An item job has no hit (item 2), so the stale value is never read.
   The outline task of a return sets it before its walk.
4. **The row size.** `serializedSize` is one module variable
   (`Source packages/react-server/src/ReactFlightServer.js:2852@f732f2ad70f3`).
   A task frame and a stream task frame restore it on exit
   (`Source packages/react-server/src/ReactFlightServer.js:7868@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7885@f732f2ad70f3`).
   Its limit is read only for elements and lazy values
   (`Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`),
   which the class excludes.
5. **Task sets and the abort signal.** Each stream task is in the
   abortable set and has its own abort listener. A done job removes
   only its own task and listener. The cache signal aborts only when
   `pendingChunks` is zero at the end of a flush
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`),
   which B5 excludes while any handle is pending.

**Ledger flag bridge.** Of the steps of LLP 0148 B2, the class reaches
items 1–4 and 6–9, each once per task or job. The number of handles
adds only stream tasks in the root task and outline tasks in done jobs.
These tasks get units and creators (item 2), which reserve no ID and
queue no row. No job reuses a dedupe entry except the outline root at
its own ID, where the walk takes the `modelRoot` branch without
`recordUnitReference`
(`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).
So item 5 is not reached. On the client the rows have the tags `x`,
`T`, `C`, the binary tags of LLP 0107 (`A`, `O`, `o`, `U`, `S`, `s`,
`L`, `l`, `G`, `g`, `M`, `m` and `V`), or are untagged. None is a
ledger tag `K`, `Y`, `Q`, `Z` or `F`
(`Source packages/react-client/src/ReactFlightClient.js:6088@f732f2ad70f3`).
A model string with a leading `$` is a by-value reference `$` plus a
lowercase hex ID, the `$$` escape, or a scalar encoding of LLP 0107
such as `$undefined`, `$NaN` or `$n`. None is the ledger case `$y`
(`Source packages/react-client/src/ReactFlightClient.js:3117@f732f2ad70f3`,
LLP 0151 B2 for hex IDs).

Thus the rows that a job of handle `i` pushes, and the IDs relative to
the counter value at its start, are those of the same job in the
single-field run of `gi` (LLP 0126 B2). Only the absolute IDs differ.

### B3: The shared ID counter

TLA tree/l4/flight-wire/FlightMultiHandle.tla#IdsFresh

The root task has ID 0. Its walk reserves only the stream IDs, so the
stream of `fi` has ID `si = i`
(`Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:2006@f732f2ad70f3`).
After the root task `nextChunkId` is `k + 1`. Each later reservation is
made by a job of one handle, at one of three sites: the outline task of
a non-undefined return
(`Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`),
a long text definition
(`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`)
or a binary definition
(`Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`).
By B2 the count of reservations of a job depends only on its own
outcome. So handle `i` makes `Ri + Di` reservations in all, with `Ri`
and `Di` as in LLP 0126 B3 for `gi`.

Induct on the jobs in any order. Each reservation takes the current
value of the one counter and advances it by one, so the IDs reserved so
far are exactly `1, …, nextChunkId - 1`, and no two reservations share
an ID. The order of jobs decides which handle gets which ID, but not
how many IDs each handle gets. After all jobs the maximum ID is

`A = k + Σi (Ri + Di)`.

Within one handle the reservations are in job order, so the map from
the IDs of the single-field run of `gi` to its IDs here is strictly
increasing. Require `A ≤ 2^31 - 1`. With the length bound of LLP 0126
B3 for each handle, LLP 0100 frames every row.

### B4: The word and its projections

TLA tree/l4/flight-wire/FlightMultiHandle.tla#InstallBeforeRead
TLA tree/l4/flight-wire/FlightMultiHandle.tla#OrdinalOwned

The root task queues the start row of each field during its walk
(`Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`)
and its own model after the walk. So the word begins with the `k` start
rows in field order, then the root model, which refers to each `si`.
Each later job pushes one block of its own handle to the regular
queue. A model item block is its definitions in walk order, then its
model at `si`. A direct item block is one length pair at `si`. The
done block is `C` alone, or the return definitions, the writer row and
`C` (LLP 0126 B2). A block is pushed in one job, so no row of another
owner is inside a block. Blocks of different handles can alternate in
any order that the jobs allow.

The regular queue is FIFO under every flush cut
([LLP 0135](0135-flight-flush-cut.explainer.md) B5), and the class
uses no other queue. So:

1. **Install before read.** Each start row precedes the root model.
   Each definition and writer row precedes the row that refers to it,
   because both are in one block. No row refers to a row of another
   handle, and no row refers to an ID that is not yet reserved.
2. **Ordinals.** The rows at ID `si` are, in order, the item rows of
   `gi` in authored order and then `C`. The `m`-th of them has ordinal
   `m` of handle `i`, and `C` has `ti`. Rows of other handles and their
   definitions between them take no ordinal of handle `i`.
3. **Projection.** Remove from the word every row that is not the
   start row, a block or `C` of handle `i`. The result is the word of
   the single-field run of `gi` without its root model, with the IDs
   renamed by the increasing map of B3.

### B5: Pending units, close, pressure and framing

TLA tree/l4/flight-wire/FlightMultiHandle.tla#NoEarlyClose
TLA tree/l4/flight-wire/FlightMultiHandle.tla#EmptySuccessor

The pending counter is shared. The root task adds one unit for itself
and, for each field, one unit when it creates the stream task, which
pays for `C`, and one for the start row
(`Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`).
Each job adds the units of its block before it pushes the block, as in
LLP 0126 B3. The flush debits one unit per newline row and two per
length pair
(`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
So the lifetime count is `1 + Σi (2 + ni + Ji + Ri + 2Di)`, with the
terms of LLP 0126 B3 per handle.

**No early close.** At every point, `pendingChunks` is the units of the
queued rows plus one unit for each handle whose `C` is not yet written.
The `C` of handle `i` is queued only by the done job of `gi`
(`Source packages/react-server/src/ReactFlightServer.js:2041@f732f2ad70f3`).
So while any handle still owes a job, `pendingChunks ≥ 1`. The response
closes and the cache signal aborts only at a flush end with
`pendingChunks = 0`
(`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
That is after the last `C` of every handle is written. In particular
no abort listener of a pending handle runs.

**Pressure.** Every job calls `enqueueFlush`
(`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`).
The flag `flushScheduled` is shared, so a job of one handle can find a
flush already scheduled by another. That flush writes the whole queue
as it is then, and a later job schedules again. A false write result
stops the regular loop and detaches the destination, and the drain
resumes it (LLP 0135). None of this changes the queue order. So the
written word is the queue word for every cut, pressure and drain, under
the healthy writable of LLP 0135.

**Empty rows.** An empty direct text item of handle `i` is a length
pair with an empty payload. The `C` of the same handle is later in the
word and is not empty. An empty binary definition has its referring
model later in the same block. So every empty row has a later nonempty
row on the main endpoint. LLP 0100 then gives the same row sequence for
every byte partition, as in LLP 0126 B3. Rows of other handles between
them change nothing.

### B6: The client controllers and cursors

TLA tree/l4/flight-wire/FlightMultiHandle.tla#CursorAgrees
TLA tree/l4/flight-wire/FlightMultiHandle.tla#CompletedAgrees

The start row `si:x` calls `startAsyncIterable` with ID `si`
(`Source packages/react-client/src/ReactFlightClient.js:6079@f732f2ad70f3`).
Each call makes its own buffer, closed latch and write index in its own
closure
(`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`)
and installs one handle at `si`
(`Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`).
For a single-shot handle the installed value is the result of one
factory call, with its own read index
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
A later row at `si` routes to that controller only: a model through
`enqueueModel`
(`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`),
a text or binary value through `enqueueValue`
(`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`)
and `C` through `close`
(`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
The IDs `si` are distinct, so no row of handle `j` reaches the
controller of handle `i`.

So the controller of handle `i` sees exactly the rows of the B4
projection, in order. Its definitions are installed before use (B4
item 1). The reader of handle `i` calls only its own cursor. Thus the
LLP 0126 B4 induction holds for each handle as it is, including the
growth reservations, the latch at `C`, the close loop that gives each
reserved extra done with `undefined`, and the fast path after the
latch. Call `m` of reader `i` gets item `m` of `gi` for `m ≤ ni`, the
return `ri` at `ti`, and done with `undefined` for `m > ti`.

**Cross-handle calls.** A fill of handle `j` can wake a listener that
calls `next()` on handle `i`. Row dispatch is not reentrant, so no
fill of handle `i` is running then. The controller of handle `i` is
at a step boundary of LLP 0126 B4, and the call is an ordinary call at
that boundary. A call on handle `j` from such a listener is the
same-handle case of LLP 0126 B4. No call on one handle changes the
buffer, the latch, the write index or the read index of another.

For a completed run the observation is the root with its `k` handles,
and for each reader its calls and their outcomes. It is fixed by the
author and the program, so any two completed runs agree.

### B7: Demand, service and completion

TLA tree/l4/flight-wire/FlightMultiHandle.tla#EventuallyCompletes

Under complete FIFO delivery, the producer runs every job, because each
generator has a finite outcome list and B1 item 2 makes its steps
independent of the client. Each flush writes what is queued, and the
drain service resumes a detached destination. So every row reaches the
client. The root model reads only installed handles. Each reader's
calls are served, and each reserved slot is filled by its item or by
the close loop of its own handle. Under service of demand, grants and
calls, every run completes with the observation of B6. Complete
receipt alone gives no demand, and EOF grants nothing (LLP 0126 B4).

### B8: The abstract model

Prose-only. `FlightMultiHandle` has `k` handles, one shared ID counter,
one shared pending counter and one regular queue. The root walk
reserves the stream IDs and queues the start rows and then the root.
Each reaction of one handle is one atomic step that reserves and
pushes its whole block. A write moves the queue head to the wire, and
the close test can follow any write, which covers every flush cut and
drain. The client dispatches the wire in order. It routes items and
`C` by ID to a per-handle buffer with a write index and a latch, and
each reader has its own cursor with growth reservations, the close
loop and the fast path.

The main profile has two handles: a record item and an empty text
item with a record return, beside a text item with a scalar return,
and calls `4` and `3`, one surplus call each. The alt profile has
three handles: a record item with an `undefined` return, no item with a
long text return, and an empty text item with an `undefined` return,
with one surplus call each. The zero profile has two handles with no
items and `undefined` returns. Witnesses show that a row of another
handle can fall between two rows of one handle, and that a surplus call
can reserve a slot before `C`.

Fault controls break one cross-handle fact each: one shared cursor, one
shared write index, a stream task without its own stop unit (the
response then closes before a handle has produced), a definition that
does not advance the counter, the root before the start rows, a
definition after its item, an item with another ordinal, a missing `C`
and a close loop that leaves a reserved extra pending.

The model omits the definitions of nested trees and binary leaves,
real lengths and bytes, the dedupe map and the model root of B2, the
abort signal, listeners and wakes, initialization of models, EOF and
the ledger flag. These are covered by B2–B7 and the family LLPs. A pass
shows only that the finite profiles satisfy the rules. It is not a Q60
bound, and its traces are not claimed concretely reachable.

### B9: Reuse of LLPs 0151–0155 for one handle

Prose-only. Let `gi` be the generator of one of the families of
[LLPs 0151](0151-flight-iterator-record-yields.explainer.md)–[0154](0154-flight-iterator-record-yields-long-text-return.explainer.md)
in the form `R1`, with no hint call, so with no field `h` and no call
before the first suspension that emits a hint. Its outcomes are in the
LLP 0126 domain (LLP 0151 B2), so `gi` is admitted by B1.

- **Carries over, renamed.** The job steps of LLP 0151 B3 and of the
  done jobs of LLPs 0152–0154 B3, with `nextChunkId` at the start of
  each job in place of `2 + P(a)` and `2 + P`. The block contents, the
  definition and writer order, the dedupe facts for the objects of
  `gi` and the decoder facts of their B4 hold through the projection of
  B4 and the increasing ID map of B3. The hex IDs stay lowercase, so
  the check of LLP 0151 B2 still holds.
- **Does not carry over.** Exact IDs such as `U = 2 + P`, the statement
  that `nextChunkId` is `2 + P(a)` before item `a`, the statement that
  the dedupe map holds only the entries of the root task (outline tasks
  of other handles add entries for their own return trees), the debt
  equation
  with one stop unit, the whole-word statements of `W0` and the
  composition with field `h`. Here the debt has one stop unit per
  pending handle (B5), and the word is a merge (B4).
- **LLP 0155.** Its B2–B7 are client source facts about one
  controller and its reader, so they hold per handle by B6. Its B8
  delivery holds per handle under the LLP 0141 B8 premises. Its B10
  model and the B11–B13 results are about one controller with abstract
  chunk names, within their stated profiles. They apply to each handle
  as they are and give nothing across handles.

### B10: Composition with other families of the joint root

Prose-only. B2 names every shared server state. A family composes with
this class only when its jobs touch that state in the same way.

- **Promises, collections, Dates and registry symbols of LLP 0134.**
  These compose, under the LLP 0134 joint domain and premises, with
  its iterator item replaced by `k ≥ 1` fields of this class. A
  Promise or collection job is a task retry, which sets `modelRoot`
  before its walk and restores the row size. Its walk reaches no
  iterator identity, by the disjointness premise of LLP 0134, and no
  iterator job reaches a base key or registry key, since outcome trees
  are fresh, disjoint and free of symbols. So the LLP 0134 B8 token
  induction holds with one private key set per handle, the joint DAG
  has outcome edges per handle, and the root waits for all `k` handles,
  whose start rows precede it (B4). Symbols are import rows, which have
  no order edge with regular rows in LLP 0134. There is no E. The
  inherited profile and premises are those of LLP 0134, including its
  ledger profile. This LLP does not give the B2 ledger bridge for
  Promise, collection, Date or symbol walks.
- **Hints.** Open. A generator can emit a hint before its first
  suspension, in the root walk (LLP 0144). With several generators the
  hint sites of different fields share one hint queue and one key set.
  The first missing premise is an inventory of the hint queue across
  generators, with key deduplication between fields and its order
  against the regular queue.
- **Repeatable `X`, Ordinary Rejecting X and rejecting generators.**
  Open with `k ≥ 2`. The first missing premise is a per-reader call
  program across several handles for `X`, and an order fact for E
  against the regular rows of other handles.
- **Shared or aliased identities across fields, and first-seen objects
  in yields.** Open. B2 item 2 fails: a job could hit an entry that a
  job of another handle wrote, and read a stale `modelRoot`.

### B11: Proof, family lemmas and premises

Prose-only.

- **Proved here.** The job isolation of B2 and its ledger bridge, the
  shared counter of B3, the word, install order and ordinals of B4,
  the stop units and early close, pressure and empty rows of B5, the
  per-handle routing and cross-handle calls of B6, the projection used
  in B9, and the composition argument of B10.
- **Taken from family LLPs.** The single-field certificate of LLP 0126
  B2–B4, the frame lemmas of LLP 0100, the flush cut of LLP 0135, the
  ledger steps of LLP 0148 B2, the family steps of LLPs 0151–0155 within
  B9, and the LLP 0134 B8 inductions within B10.
- **Assumed.** Successful allocation, stable storage and
  representable IDs and lengths, the healthy writable of LLP 0135,
  complete FIFO delivery, and service of demand, grants and calls. They
  restrict the proof, not Q62's legal schedules.

## Boundary contract

The covered class is B1, and the composed class is the first item of
B10. Every other input is open, as in LLP 0134 B7. The open items of
B10 name the first missing premise of the known cases. The list is not
complete.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2006@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`
  create one stream task per field and queue its start row.
- `Source packages/react-server/src/ReactFlightServer.js:2041@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2072@f732f2ad70f3`
  are the done and item jobs.
- `Source packages/react-server/src/ReactFlightServer.js:4619@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7754@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2852@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`
  are the module state that jobs share.
- `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  closes the response at zero pending units.
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6079@f732f2ad70f3`
  make one controller per start row.

## Invariants

Each reservation takes a fresh ID of the one counter. The word has each
start row before the root, each definition before its reader, and the
rows at `si` are the items of `gi` and then `C`. The response does not
close while a handle owes a row. Each reader's call `m` gets the
certified outcome of its own handle at `m`.

## Model

`FlightMultiHandle` (B8). The omissions are listed in B8.

## Rulings

Q1–Q65 and R-088 are unchanged. Q64 and Q65 keep their counted FAILs
and allowances. Q62 remains open with no qualified pass. No Q66. The
[decision index](../docs/decisions.md) names the next question and the
counted failures.

## Verification and completion

Keep three results apart.

1. **Checked abstract rules.** Run
   `sh scripts/check-flight-multi-handle.sh <new report dir>` for the
   main, alt and zero profiles and the two witnesses. `pnpm check`
   runs the fault controls in
   `tree/l4/flight-wire/multi-handle.mutants.mjs`. A pass shows only
   that the finite profiles satisfy the rules.
2. **Source correspondence.** B2–B7 and B9–B10 with the cited source
   lines and family LLPs. No model run checks it. Run
   `pnpm check:llp-refs` and `pnpm check:pairing` on the exact
   committed archive.
3. **Gate grading.** Unchanged. This LLP adds no gate row and no pass.
