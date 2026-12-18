# Several single-shot iterator fields in one Flight root

**Type:** Explainer
**Status:** Active
**Systems:** webpack Node main Flight transport and client at React `f732f2ad70f3` (Node webpack)

## Intent and status

Executable evidence covers fixed authors, caller programs and service
assumptions. Claims outside those bounds, including every-size claims,
remain open beyond the checked profiles. Verification and completion gives current
model checks and the matching historical checkout.

[LLP 0134](0134-flight-producer-word-certificate.explainer.md) admits
at most one iterator field in its joint root. This LLP describes a
certificate for a root with two or more single-shot iterator fields at
React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. Each field holds a
distinct fresh native async generator of the
[LLP 0126](0126-flight-iterator-producer.explainer.md) family. All
outcome trees are fresh and pairwise disjoint, every generator returns,
and each handle has its own reader.

The handles share the request ID counter, the pending counter, the
regular FIFO, the flush and the client response. B2 shows that the jobs
of different handles do not read each other's identity-keyed state.
B3–B7 compose the per-handle LLP 0126 certificates over the shared
counters, word, flush, client and service.

- B8 gives the abstract model, B9 the per-handle reuse of LLPs 0151–0155,
  and B10–B12 the mixed-root composition, source premises and ledger flag
  bridge. [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
  extends B10 and B12 to successful repeatable `X` fields.
- B13–B26 cover hints before the first suspension, from shared keys across
  generators to mixed roots, Blob leaves and fresh or shared trees.
- B27–B34 cover development root families. B35–B39 add valid outcome Dates
  to specific production and development roots.
- B40–B47 give the bounded checks for selection, initialization, slicing,
  callback delivery and the serviced render relay.

The source cases explain a proposed extension to arbitrary finite
handle, item and call counts under B1. Checked credit is limited to
the recorded profiles. All-order coverage remains unmet.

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
   the progress of another generator. A generator may wait for service
   between steps. B7 requires producer service, and the model ranges
   over job merges that preserve each generator's own order.
3. **No cross-field effects.** The code of `gi` reads and writes no
   outcome of `gj`, calls no method of `gj` and of no handle, makes no
   `react-dom` call, no hint and no Flight API call. Only the producer
   drives each generator, with no arguments. B13 widens this item for
   hint calls before the first suspension, and B14 does so in the
   mixed roots.
4. **Readers.** The call program has one reader per handle. Reader `i`
   makes a fixed finite number `ci` of no-argument `next()` calls on
   the handle of `fi`, all on its one cursor. `ci` can exceed
   `ti = ni + 1`. A call can come from a listener of any handle,
   including from a listener of another handle while that handle fills
   a slot. The caller supplies and services those calls after acquiring
   the root and reader. The observed result belongs to the site that made
   the call, regardless of which handle's listener issued it.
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
shared or aliased identity across fields or items, an identity first
introduced by a yield and then read by reference, and any other root
field are outside the class (B10). Fresh yielded trees are in the class.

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
   A model item walks its value with a fresh serializer holder
   (LLP 0151 B3). On this route a fresh container has no ordinary
   address to reuse. Direct text and binary items skip that walk.
   A done job with a non-undefined return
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
   Only a task retry gives it a value: the task model
   (`Source packages/react-server/src/ReactFlightServer.js:7754@f732f2ad70f3`),
   or a resolved model after a component or lazy value
   (`Source packages/react-server/src/ReactFlightServer.js:7778@f732f2ad70f3`),
   which the class excludes. A walk only clears it to `null`, when it
   meets the current root at a hit
   (`Source packages/react-server/src/ReactFlightServer.js:5015@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5039@f732f2ad70f3`).
   So an item job starts with the value that an earlier job of any
   handle left: an object of a finished walk, or `null`. The walk
   reads it only after a dedupe hit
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

The proposed job projection compares the pushed rows and relative
IDs with the corresponding single-field job in LLP 0126 B2.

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

`IdsFresh` compares reserving row records in the queue and written word.
If two installer records carry the same ID, they must be equal. The set
of written or queued reservation IDs is contiguous after the root
walk, stays within `A`, and reaches `A` when every producer job is done.
The equality test is on row records. Counting duplicate identical
occurrences would require a separate position-based predicate.

The proposed accounting uses the reservation step that takes and
advances the shared counter. It requires the reserved IDs to be
exactly `1, …, nextChunkId - 1`, without reuse. The order of jobs decides which handle gets which ID, but not
how many IDs each handle gets. After all jobs the maximum ID is

`A = k + Σi (Ri + Di)`.

Within one handle the reservations are in job order, so the map from
the IDs of the single-field run of `gi` to its IDs here is strictly
increasing. Require `A ≤ 2^31 - 1`. The proposed framing transfer uses LLP 0100 under the per-handle
length premise of LLP 0126 B3.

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

The proposed word projection uses the regular FIFO cases of
[LLP 0135](0135-flight-flush-cut.explainer.md) B5. Its conditions are:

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

`InstallBeforeRead` tests references of written rows. `OrdinalOwned`
counts written item and terminal rows with the same stream ID up to and
including the checked row. These checks use the fixed whole-row FIFO
transition. They leave the per-handle source projection as a separate
correspondence obligation.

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

**No early close.** The proposed pending-account relation compares `pendingChunks` with
the queued row units plus one unit per handle whose `C` is still owed.
The `C` of handle `i` is queued only by the done job of `gi`
(`Source packages/react-server/src/ReactFlightServer.js:2041@f732f2ad70f3`).
So while any handle still owes a job, `pendingChunks ≥ 1`. The response
closes and the cache signal aborts only at a flush end with
`pendingChunks = 0`
(`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
That is after the last `C` of every handle is written. In particular
no abort listener of a pending handle runs. `NoEarlyClose` tests
nonnegative debt and, at modeled close, an empty queue and no producer
job owed. The full pending-account equation above is a source argument.

**Pressure.** Every job calls `enqueueFlush`
(`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`).
The flag `flushScheduled` is shared, so a job of one handle can find a
flush already scheduled by another. That flush writes the whole queue
as it is then, and a later job schedules again. A false write result
stops the regular loop and detaches the destination, and the drain
resumes it (LLP 0135). None of this changes the queue order. The open transport transfer requires the written word to preserve
the queue order across pressure cuts and drains.

**Empty rows.** An empty direct text item of handle `i` is a length
pair with an empty payload. The `C` of the same handle is later in the
word and is not empty. An empty binary definition has its referring
model later in the same block. So every empty row has a later nonempty
row on the main endpoint. The proposed framing transfer applies the empty-successor cases of
LLP 0100 and LLP 0126 B3. `EmptySuccessor` covers the empty direct text
item in main and alternate. Once it enters the written word, the same
handle either owes `C` or has that `C` queued or written later. The
manual zero profile contains no empty length pair. B43 checks actual
empty-text dispatch for the fixed main word at byte landmarks.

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

The proposed per-handle correspondence requires controller `i` to
see its B4 projection in order, with definitions installed before use. The reader of handle `i` calls only its own cursor. The proposed per-handle argument uses the cases of LLP 0126 B4: growth reservations, the latch at `C`, resolution of reserved extras to done with `undefined`, and the fast path after the latch. Its outcome target for call `m` of reader `i` is item `m` of `gi` for `m ≤ ni`, return `ri` at `ti`, and done with `undefined` for `m > ti`.

**Cross-handle calls.** A fill of handle `j` can wake a listener that
calls `next()` on handle `i`. Row dispatch is not reentrant, so no
fill of handle `i` is running then. The controller of handle `i` is
at a step boundary of LLP 0126 B4, and the call is an ordinary call at
that boundary. A call on handle `j` from such a listener is the
same-handle case of LLP 0126 B4. No call on one handle changes the
buffer, the latch, the write index or the read index of another.

For a completed run the observation is the root with its `k` handles,
and for each reader its calls and their outcomes. The proposed comparison takes its observation from the author and program and compares completed runs with it.

`CursorAgrees` permits a pending selection and otherwise requires the
certified outcome tag at every issued ordinal. `CompletedAgrees`
requires that tag at every designated site once all prescribed calls
have issued and none is pending. Main and alternate reach the checks on
reserved and fast surplus selections. In zero, the first reader issues
no calls and the second reader reaches both its terminal and surplus.

### B7: Demand, service and completion

TLA tree/l4/flight-wire/FlightMultiHandle.tla#EventuallyCompletes

Assume service of each finite producer computation and of flush and
drain, complete FIFO delivery, and service of the specified caller
program. Independence from client demand makes producer progress
possible under those premises. Complete receipt supplies no call or
grant. A source-level observation of a lazy model also needs its
initializer or observer (LLP 0126 B4 and B41).

`EventuallyCompletes` is `<>Completed`. `Spec` gives weak fairness to
the aggregate producer action (root walk, some handle's reaction, or
head write), to dispatch, and to each handle's call action. Finite
producer work means aggregate service cannot keep choosing other
advances indefinitely. The completion predicate requires the bounded
calls and nonpending outcome tags. Its formula contains no test for
writable finish, EOF or initialization. B41 checks those obligations
for its own exact programs.

### B8: The abstract model

Prose-only. `FlightMultiHandle` has `k` handles, one shared ID counter,
one shared pending counter and one regular queue. The root walk
reserves the stream IDs and queues the start rows and then the root.
Each reaction of one handle is one atomic step that reserves and
pushes its whole block. A write moves the queue head to the wire and
tests for zero debt. The model can stop writing between any two whole
rows. B5's source argument is needed to project physical flush cuts and
drain onto those steps. The client dispatches the wire in order. It routes items and
`C` by ID to a per-handle buffer with a write index and a latch, and
each reader has its own cursor with growth reservations, the close
loop and the fast path.

The main profile has two handles: a record item and an empty text
item with a record return, beside a text item with a scalar return,
and calls `4` and `3`, one surplus call each. The alt profile has
three handles: a record item with an `undefined` return, no item with a
long text return, and an empty text item with an `undefined` return,
and calls `3`, `2` and `2`. So the first two handles have one surplus
call each, and the third has none. The zero profile has two handles
with no items and `undefined` returns, and calls `0` and `2`, so only
the second handle has a surplus call. Witnesses show that a row of
another handle can fall between two rows of one handle, and that a
surplus call can reserve a slot before `C`. The ordered vectors are
per-handle limits. Calls on different handles can interleave after
the root, unlike the fixed global call order in B41–B45. The maximum
reserved IDs after root are 6, 6 and 2 respectively. The first seven
invariants in B3–B6 and `EventuallyCompletes` run in all three
profiles. Only main and alt configure B40's two invariants.

Fault controls break one cross-handle fact each: one shared cursor, one
shared write index, a stream task without its own stop unit (the
response then closes before a handle has produced), a definition that
does not advance the counter, the root before the start rows, a
definition after its item, an item with another ordinal, a missing `C`
and a close loop that leaves a reserved extra pending.

The model omits the definitions of nested trees and binary leaves,
real lengths and bytes, the dedupe map and the model root of B2, the
abort signal, listeners and wakes, initialization of models, EOF and
the ledger flag. B2–B7 and the family LLPs explain proposed transfers for these
model omissions. A pass
shows only that the finite profiles satisfy the rules. It is not a cutoff argument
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
- **LLP 0155.** Its B2–B7 cases explain the proposed per-handle transfer in B6.
The separate B8 delivery transfer requires the LLP 0141 B8 premises. Its B10
  model and the B11–B13 results are about one controller with abstract
  chunk names, within their stated profiles. They supply local
  evidence for each handle. Transport, mixed allocation and cross-handle
  caller or listener schedules still need the correspondence of B4–B7.

### B10: Composition with other families of the joint root

Prose-only. The B2 isolation argument must be re-established when a
new family touches shared server state. For `M`, this requires ordering
the extra producer rows and checking both directions of the identity
partition below. Treat caller service and root readiness as separate
premises. A fulfilled Promise or an installed handle supplies no
iterator demand.

- **Promises, collections, Dates and registry symbols of LLP 0134,
  with ledgers off.** Let the **mixed input** `M` be an input of the
  LLP 0134 joint covered domain whose iterator field is replaced by
  `k ≥ 1` fields of this class. So `M` has no repeatable `X`, no
  rejection and no hint, and every Promise of `M` fulfills. Add these
  premises to those of LLP 0134:
  1. **Host.** Each Promise is a native Promise of the realm, with
     unmodified built-ins and no `status` field set before its
     discovery, so the walk takes the default thenable arm
     (`Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`).
     Each Date is a valid native Date with the native `toJSON`, so a
     slot that holds it gets `$D` and an ISO string (LLP 0133 B1).
  2. **Bounds.** Let `AM` be the LLP 0134 B8 total of the ordinary
     part, the tokens of `P`, `B`, `L`, `C` and `S`, plus
     `k + Σi (Ri + Di)` for the handles (B3). Require
     `AM ≤ 2^31 - 1`, so every row ID is a lowercase hex number of at
     most eight digits. Require that every length of a text or binary
     definition is at most `2^31 - 1`, as in LLP 0134 B8. LLP 0100
     then frames every row.
  3. **Disjointness in both directions.** Call the root walk outside
     the fields `fi`, every Promise retry and every collection outline
     the **ordinary part**. No walk of the ordinary part reaches a
     generator or an outcome object of a handle. No item or done job
     of a handle reaches `R`, an object of the ordinary part, a
     Promise, a collection, a Date, a symbol or an outcome object of
     another handle. Each generator is held only by its field `fi`.
     B35 restates this item, and B2, for valid Dates in the item and
     return trees of a handle. B36 reads that restatement on the
     development roots of B28–B34, and B37 on the ordinary part of `M`
     and the root Blob fields of LLP 0159 B1. B38 reads it with `k = 1`
     beside a nonempty ordinary part and no root Blob field, and B39
     with `k = 1` and root Blob fields, with or without a nonempty
     ordinary part.

  Two kinds of identity must be kept apart here. An outcome object is
  **fresh**: its generator allocates it, and no other authored value
  holds it. Objects of the ordinary part can be **shared across
  families**: an ordinary field, a Promise result and a collection
  list can all reach one Promise, binary leaf or container
  (LLP 0134 B8). Item 3 allows that sharing inside the ordinary part
  and forbids it across the boundary to the handles.

  A Promise job is a ping batch. Its retry sets `modelRoot` before
  its walk and restores the row size. A collection is not a job of
  its own. The walk that reaches it creates its outline task and
  retries that task at once, inside the same job
  (`Source packages/react-server/src/ReactFlightServer.js:4346@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`).
  That walk is the root walk, a Promise retry or the outline of an
  enclosing collection, so a nested collection gives nested outline
  frames. Each frame restores `currentUnit` and the row size on exit,
  but not `modelRoot`. An outline leaves `modelRoot` at `null`,
  because its walk meets its own list as the current root.
  The enclosing walk then reads `modelRoot` only at a later hit. The
  joint graph is acyclic, so that hit is not the enclosing root, and
  the test is false both with `null` and with the earlier value.

  By item 3 the keys of the dedupe map are `R`, the generators, the
  objects of the ordinary part and the objects of the return trees of
  each handle (B2 item 2). Each walk hits only keys of its own part. The proposed composition uses B2 and the LLP 0134 B8 token argument
  with one private key set per handle. Its joint DAG has outcome edges
  per handle, and the root’s readiness target requires all `k` start
  rows before the root (B4).
  Symbol definitions use the import queue. LLP 0134 imposes no
  blanket order between import and regular rows. Any read of a
  definition still needs its own dependency and release case. There
  is no E.

  This item uses the LLP 0134 profile, which has Flight ledgers off.
  The pinned build has the flag on (B1 item 5). Without a bridge the
  item is a result about the ledger-off profile only. The B2 bridge
  covers only the walks of this class, not the walks of the ordinary
  part. B12 gives the bridge for `M`. Every other mixed input of
  LLP 0134 stays a ledger-off result until a bridge covers it.
- **Hints.** Covered by B13 for the class of B1 with public hint
  calls that each generator makes before its first suspension, under
  admission D. B13 gives the inventory of the hint queue across
  generators: one key set in field order, no ID, debt or regular row,
  priority under the premises of LLP 0143 B5, erasure and the
  per-handle observation. B14 covers the same calls in the mixed
  input `M`, in `MX` of LLP 0157 and in `MB` of LLP 0158 (`MH`, `MXH`
  and `MBH`), with the relaxed execution premise EH and a new ledger
  bridge for the hint step. Calls after a suspension, Blob root fields,
  a field `h` and the other limits of B13 and B14 stay open.
- **Successful repeatable `X`.** Covered by
  [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
  for its mixed input `MX`, with any finite number of readers per `X`
  field.
- **Blob leaves in iterator outcomes.** Covered by
  [LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) for
  benign public Blob leaves with at least two iterator fields, by its
  B12 with one iterator field and no ordinary part, and by its B14
  with one iterator field beside an ordinary part. An item job then
  makes Blob tasks, and LLP 0158 B9 extends item 3 of B12 for them.
- **Blob leaves at root fields.** Covered by
  [LLP 0159](0159-flight-blob-root-fields.explainer.md) for a fresh
  unshared Blob held directly by a root field or as the whole result
  of an unshared native Promise held directly by a root field, and by
  its B12 at the end of fresh nested record and dense array paths
  below such a field or result. Its B13 covers Blob values of a fresh
  Map and Blob members of a fresh Set held directly by a root field,
  its B14 such collections at the end of those paths, its B17 such
  a collection as the whole result of a Promise, and its B19 fresh
  trees of records, arrays, Blobs, Maps, Sets and fulfilled native
  Promises at any depth.
- **Ordinary Rejecting X and rejecting generators.** Open with
  `k ≥ 2` or beside other fields. The first missing premise is an
  order fact for E against the regular rows of other handles.
- **Shared or aliased identities across fields, and objects first seen
  in yields and subsequently referenced.** Open. B2 item 2 fails: a job could hit an entry that a
  job of another handle wrote, and read a stale `modelRoot`.

### B11: Source explanation, family lemmas and premises

<a id="b11-argument-family-lemmas-and-premises"></a>

Prose-only.

- **Explained in prose.** The job isolation of B2 and its ledger bridge, the
  shared counter of B3, the word, install order and ordinals of B4,
  the stop units and early close, pressure and empty rows of B5, the
  per-handle routing and cross-handle calls of B6, the projection used
  in B9, the composition argument of B10 with ledgers off, the
  ledger flag bridge of B12 for the mixed input, the hint steps of
  B13, the relaxed bridge and hint steps of B14 for the mixed
  roots, and the development transfer of B27, its Blob fields in
  B28 and B29, its Dates in B30 and B31 and its registry symbols in
  B32–B34, and the Dates in outcomes of B35 with the restated B10
  item 3 and B2, and their join with the root families of B28–B34 in
  B36, and in production with the ordinary part of `M` and the root
  Blob fields of LLP 0159 B1 in B37, and with one single-shot field
  beside a nonempty ordinary part of `M` in B38, and with one
  single-shot field and root Blob fields in B39.
- **Taken from family LLPs.** The single-field certificate of LLP 0126
  B2–B4, the frame lemmas of LLP 0100, the flush cut of LLP 0135, the
  ledger steps of LLP 0148 B2, the family steps of LLPs 0151–0155 within
  B9, the LLP 0134 B8 inductions within B10, the Date and symbol
  steps of LLP 0133 within B10 and B12, and the hint certificate,
  framing, priority, re-split and close of LLPs 0142–0144 within B13,
  and the development certificates of LLP 0126 B5–B9 and LLP 0113
  B1–B2 within B27–B29, and the Blob steps of LLP 0158 B2–B9,
  LLP 0159 B2–B9 and the timing row of LLP 0163 B7 within B28,
  B29 and B31, the Date steps of LLP 0159 B26 within B30 and B31, and
  the symbol steps of LLP 0133 B2–B4 and the flush cut of LLP 0135 B2
  within B32–B34, and the Date steps of LLP 0159 B26 within B34, and
  the Date steps of LLP 0126 B10 and B11, the language facts of
  LLP 0159 B26 and the parse count of LLP 0130 B16 within B35–B39,
  and the Date allocations of LLP 0133 B1 and B4 within B37–B39, the
  Blob steps of LLP 0159 B2–B9 within B37 and B39, and the joint
  domain and agreement of LLP 0134 within B38 and B39.
- **Assumed.** Successful allocation, stable storage and
  representable IDs and lengths, the healthy writable of LLP 0135,
  complete FIFO delivery, and service of demand, grants and calls. For
  B10 and B12 also native Promises, valid native Dates, the bound on
  `AM` and synchronous Node request storage with no external async
  hook. For B13 also KH1–KH5. For B14 also the premises of its base
  class, KH1–KH5 as B14 reads them and EH. For B27 also DN, AH, MS,
  the stack bound S, finite clocks in `MD-P` and the bound on
  `AM' + Δ`. For B28 also the Blob premises of LLP 0159 B1, HD, SB,
  FT in `MDB-P` and the bound on `AMB + Δ`. For B29 also the premises
  of B28, direct fulfillment, DI, DN for the Promise jobs, SB for the
  Promises, FT for each `q` and NL in `MDBQ-P`, and the bound on
  `AMBQ + Δ`. For B30 and B31 also the Date premises of LLP 0159 B26,
  and DS only for byte claims. For B32 also the host premise of its
  input item 3 and the bound on `AM' + |S| + Δ`. For B33 also the
  premises of B28, B29, B31 and B32, NL in `MDSBQ-P` as a premise only,
  and the bound on `AMBQ + |S| + Δ`. For B34 also the premises of
  B30 and B32, DS only for byte claims, and the bound on
  `AM' + |S| + Δ`. For B35 also the Date premises of LLP 0159 B26 for
  each outcome Date, DS only for byte claims, and in `MDT` and `MDT-P`
  the premises of B27. For B36 also the premises of its class of
  B28–B34 and of B35, one occurrence for each Date of the request, NL
  as a premise only, and DS only for byte claims. For B37 also the
  premises of `ME` or `MRE`, the Date premises of LLP 0159 B26 for
  each outcome Date with one slot each, and DS only for byte claims.
  For B38 also the premises of `ME1`, the Date premises of LLP 0159
  B26 for each outcome Date with one slot each, and DS only for byte
  claims. For B39 also the premises of `MRE1` or `MR1`, the Date
  premises of LLP 0159 B26 for each outcome Date with one slot each,
  and DS only for byte claims. They restrict the argument, not all-order coverage's
  legal schedules.

### B12: The ledger flag bridge for the mixed input

Prose-only. Take the mixed input `M` of B10 with its premises, in the
pinned build with the Flight ledger flag on. Add the premise of
**no authored ledger use** of LLP 0148 B2. No model holds ledger data
or a ledger total. The rest of the premise is about executions, not
about which code is lexically part of the request:

- **Execution under this request.** Call an execution **under this
  request** when `resolveRequest` would return this request, or the
  running unit would be a unit of this request
  (`Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1175@f732f2ad70f3`).
  The first holds when `currentRequest` is this request, or it is
  `null` and the async store holds a unit of this request. The second
  holds when `currentUnit` is a unit of this request, or it is `null`
  and the async store holds a unit of this request.
- **No cache, ledger or React call under this request.** No execution
  under this request calls a function that React `cache` wraps, a
  ledger API, a hint, or another React or Flight API. This covers
  code that is not part of the request: library code, and callbacks
  that inherit the async store from a frame of this request, such as
  timers and Promise reactions that a generator, a method function or
  a Promise executor creates. The async dispatcher and its unit cache
  hooks are one module-wide object for every request
  (`Source packages/react-server/src/ReactFlightServer.js:834@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1436@f732f2ad70f3`),
  so the code that calls `cache` does not decide which request it
  reaches. The running unit decides it. A miss reserves an ID on the
  request of the running unit
  (`Source packages/react-server/src/ReactFlightServer.js:1463@f732f2ad70f3`),
  and a hit records a reference only for a running unit of the same
  request as the entry.
- **Code of the request elsewhere.** A call of a `cache` wrapped
  function by code of this request in an execution that is not under
  this request does not reach this request. With no running unit the
  miss hook only applies the function. With the unit of another
  request it reserves on that request. This premise does not restrict
  such calls, and this LLP makes no claim about the other request.

B1 item 3 states the premise for the generators. For Promise executors
and all other code it is part of this premise. As in LLP 0112 B7, Node
request storage is supported, `run` and context capture are
synchronous and schedule no job, and no external async hook acts on
the request or its units. This is a source explanation. No model
checks it.

**Flag steps that `M` reaches.**

1. **Request.** The constructor installs the unit cache hooks on the
   async dispatcher and an empty ledger queue. The ledger state and
   the root unit start `null`
   (`Source packages/react-server/src/ReactFlightServer.js:834@f732f2ad70f3`).
2. **Units.** Each task gets a new unit with the ID of the task
   (`Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1261@f732f2ad70f3`).
   The first task gets the root unit. The creator is the running unit
   if it belongs to this request, and otherwise the root unit
   (`Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1189@f732f2ad70f3`).
   The other sites that make a unit are the cache miss hook, which
   also reserves an ID
   (`Source packages/react-server/src/ReactFlightServer.js:1463@f732f2ad70f3`),
   ledger data
   (`Source packages/react-server/src/ReactFlightServer.js:1361@f732f2ad70f3`)
   and a forwarded ledger total
   (`Source packages/react-server/src/ReactFlightServer.js:6154@f732f2ad70f3`).
   `M` reaches none of them.
3. **Contexts.** `currentUnit` is one module variable. Each frame that
   sets it restores it in a `finally` block, so every job starts with
   `null`. The frames are these:
   - **First pass.** `startWork` captures the caller's context with
     the root unit as the store, and `performFirstPass` sets
     `currentUnit` to the root unit around the root walk
     (`Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`).
   - **Ping and work.** A Promise found by any walk gets a task in
     the default arm, whose creator is the unit of the walking task.
     The arm adds two native reactions. The value reaction sets the
     task model and calls `pingTask`, which reads no unit. It
     schedules `performWork` in the captured context
     (`Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:8311@f732f2ad70f3`).
     `performWork` retries each pinged task, then completes the work
     and flushes
     (`Source packages/react-server/src/ReactFlightServer.js:7896@f732f2ad70f3`).
   - **Retry.** `retryTask` sets `currentUnit` to the task unit and
     runs the retry inside `unitStorage.run` with that unit
     (`Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
     A collection outline is such a retry inside the walk that
     reaches it, and a nested collection nests one more frame (B10).
     So in the root walk, a Promise retry and every collection
     outline, the running unit is `currentUnit`, the unit of that
     task, and no read of the async store takes place.
   - **Iterator jobs.** An item job makes no task. A done job with a
     non-undefined return makes one outline task in a Promise
     reaction, where `currentUnit` is `null`. Its creator comes from
     the async store. The pinned source does not fix the store in
     that reaction, and this LLP does not assume that a unit reaches
     it (LLP 0148 B2 item 8). Whatever the store holds, the creator is
     a unit of this request. The outline retry then runs in its own
     frame.
   - **Cache.** Only React `cache` calls the unit cache hooks
     (`Source packages/react/src/ReactCacheImpl.js:135@f732f2ad70f3`).
     By the premise no execution under this request calls a wrapped
     function, so no hook reads a unit of this request.
   - **Request resolution.** The flag branch of `resolveRequest`
     (`Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`)
     serves hints and the cache dispatcher. By the premise no
     execution under this request emits a hint or makes a React call,
     so no step of `M` reaches the branch for this request.
   Only `emitUnitDeclaration` and `declareUnit` read a creator, and
   item 5 shows that they do not run.
4. **Alias references.** A walk that meets an object or Promise with
   an entry takes one of three arms. The Promise arm, the arm for a
   current root that has another reference, and the plain object arm
   each call `recordUnitReference` with the running unit before they
   return the existing reference
   (`Source packages/react-server/src/ReactFlightServer.js:5021@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5043@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5054@f732f2ad70f3`).
   The element arm is excluded, since `M` has no element. In `M` these
   arms run only in the ordinary part: at a second visit of a shared
   object, Promise, binary leaf or collection, and in a Promise retry
   whose result already has an entry. By B10 item 3 the walks of the
   handles reach no such arm. The one hit of a handle is its return
   outline root, which takes the branch for the current root without
   a call. A registry symbol that is already written returns its ID
   from `writtenSymbols` and calls no ledger code
   (`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`).
   A Date never gets a dedupe entry, so no walk hits one
   (LLP 0133 B1).
5. **Completion and flush.** Every completion calls
   `completeLedgerWork`, which returns before any work when the
   ledger state is `null` or has no declarations
   (`Source packages/react-server/src/ReactFlightServer.js:7941@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`).
   The ledger loop of a flush runs over the ledger queue
   (`Source packages/react-server/src/ReactFlightServer.js:8078@f732f2ad70f3`).
   Only `emitLedgerChunk` pushes to that queue
   (`Source packages/react-server/src/ReactFlightServer.js:5859@f732f2ad70f3`),
   and only declarations, ledger totals and the loop of
   `completeLedgerWork` past its two tests call it.
6. **Walk cases.** The ledger data and total cases of the walk
   (`Source packages/react-server/src/ReactFlightServer.js:4942@f732f2ad70f3`)
   read `$$typeof`. The key restrictions of LLP 0107 forbid a
   `$$typeof` field, and the built-ins are unmodified, so no value of
   `M` reaches these cases.

**Inductive invariant.** Let `J` be the conjunction of these facts:

- **J1.** The ledger state is `null`, or it has `null` declarations
  and `null` forwarded totals.
- **J2.** The ledger queue is empty.
- **J3.** Each unit is the unit of one task and has the ID of that
  task. Its totals are `null`, it is not declared, and its dirty
  deltas are `null`. Its dirty references are `null`, one ID or a set
  of IDs, and each is an ID that is already reserved.
- **J4.** A unit is in the dirty list exactly when its dirty
  references are not `null`, and then it is there once.
- **J5.** These fields, which the ledger-off build also has, are equal
  in the two builds: the ID counter, the pending counter, the import,
  hint, debug, regular and error queues, the dedupe map, the written
  symbols, the task sets, the status and model of each task,
  `modelRoot`, the row size, the flush flag and the destination. J5
  does not include the request context or the value of the async
  store. Both builds have them, but they differ by design.
- **J6.** The request context and the async store are related, not
  equal. `startWork` captures the caller's context with the root unit
  as the store in the pinned build, and with the request as the store
  in the ledger-off build
  (`Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`).
  Work that Flight schedules runs in that context
  (`Source packages/react-server/src/ReactFlightServer.js:8311@f732f2ad70f3`).
  Only the pinned build runs each retry inside `unitStorage.run` with
  the task unit
  (`Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
  So in every frame that the source fixes, the pinned store is a unit
  of this request where the ledger-off store is the request. In an
  iterator reaction the source fixes the store in neither build
  (B12 item 3), and J6 claims nothing there. Each build reads its own
  store only through `resolveRequest`, and the pinned build also
  through `resolveRunningUnit`. By the premise and items 3–4, no step
  of `M` reaches such a read for this request, except the creator
  read of a new task. That read writes only the creator field of the
  new unit.

Consider the pinned run and the ledger-off run of `M` with the same
order of jobs and flushes. The flag steps schedule no job (items 2–3
and the host premise), so the proposed correspondence compares the same jobs. The base case
starts with empty ledger state and queue and flag-only fields (item 1).
The following cases describe the proposed preservation of `J`:

- **A new task** makes a clean unit with the task ID (J3). Its creator
  read changes nothing.
- **A context frame** changes only `currentUnit` and the async store,
  and restores both on exit, so it keeps J6. It changes no field of
  J5. Only the running unit and request resolution read them. The
  running unit feeds only a creator and `recordUnitReference`. Request
  resolution is not reached for this request (item 3).
- **`recordUnitReference`** returns at once for a `null` unit or a
  reference to the unit's own row
  (`Source packages/react-server/src/ReactFlightServer.js:1275@f732f2ad70f3`).
  Otherwise it can create the ledger state with `null` declarations
  and `null` forwarded totals (J1). It appends the unit to the dirty
  list only when the dirty references and the dirty deltas are both
  `null`, and the deltas are always `null` (J3), so J4 holds. It adds
  the entry ID, which a task or definition reserved earlier (J3). It
  changes no counter, queue or dedupe entry. The arm then returns the
  same reference as in the ledger-off build (J5).
- **A completion** returns at the first or the second test by J1.
- **A flush** finds the ledger queue empty by J2. It writes nothing,
  samples no write result, keeps the destination and does not return
  early.
- **Every other step** is code of both builds. Its conditions read no
  ledger field, so it acts in the same way on equal fields (J5).
  Items 2, 3 and 6 name the flag code that is not reached.

**Consequences to check.** Preserving J5 would match the IDs, pending
units and row queues along the coupled jobs and flush decisions. The
argument depends on J1–J4 keeping reference bookkeeping inert at
publication and on the execution and host premises above.
The close test reads only the pending counter, so the response closes
at the same flush. By J2 the ledger loop is never a stop point, so a
false write result would stop the same loop as in the ledger-off build.
The resulting comparison would have no additional drain or service
dependency and would deliver the same client word. It has no ledger row tag `K`, `Y`, `Q`, `Z` or `F`
(`Source packages/react-client/src/ReactFlightClient.js:6088@f732f2ad70f3`),
because only `emitLedgerChunk` makes such rows. It has no `$y` model
string
(`Source packages/react-client/src/ReactFlightClient.js:3117@f732f2ad70f3`),
because only a ledger total makes it. The `$D` of a Date, the `$S` row
of a symbol, the `$Q` and `$W` of a collection and the `$@` of a
Promise take their own cases. Only ledger branches create the client
ledger state, so it stays `null`, and the close step returns at once
(`Source packages/react-client/src/ReactFlightClient.js:4466@f732f2ad70f3`).
The resulting open comparison would match the waits, grants and observations of B10 and LLP 0134 to the ledger-off build, including Date materialization per slot and symbol identity by registry key (LLP 0133).

The dirty list and the dirty references are never sent or cleared.
They hold at most one entry per unit and one ID per reuse hit, and
the successful allocation premise covers them.

These source cases explain the proposed correspondence for B10 item 1 on `M`. These cases
stay open, each with its first missing premise:

- **Authored ledger use,** including ledger data, a ledger total, a
  call to `addToLedger` and a call of a `cache` wrapped function. A
  declaration makes `completeLedgerWork` emit unit rows, and a cache
  miss reserves an ID. LLP 0112 B12–B13 covers one capture family
  only.
- **Hints after a suspension.** The store of a later Promise job is
  not fixed by the source, and this LLP does not assume it. B14
  relaxes the premise of this section only for hint calls in a
  generator body before its first suspension, which run in the root
  task.
- **Rejection,** of a Promise or a generator, and Ordinary Rejecting
  X. The error path runs `onError` in its own frame and queues E.
  No bridge exists for it.
- **Repeatable `X`.** It is outside `M` (B10). LLP 0157 B8 extends
  this bridge to its successful `X` fields.
- **Aliases across iterator outcomes** and first-seen objects in
  yields. An item job could reach an arm of item 4 with a running
  unit taken from the async store.
- **A stopped writable,** abort, taint and the other lanes that
  LLP 0134 excludes: debug, development, profiling, timing, replay,
  split endpoints, tee and temporary references.

### B13: Hints before the first suspension of several generators

Prose-only. B1 item 3 excludes every hint. This section admits one
kind: public hint calls that each generator makes in its body before
it first suspends, with admission D of
[LLP 0142](0142-flight-ordinary-hints.explainer.md) B1. Each such call
runs in the root task (step 1). The open source argument considers
finite handle, hint and item counts under KH1–KH5. The certificate
counts accepted new keys across the common request. A call dropped by
the public API or deduplicated by the request adds no entry.

**The class `KH`.** Take an input `R` of B1 with generators
`g1, …, gk`. An input `RH` of `KH` has the same fields, keys and
order, with field `fi` holding a fresh native async generator `hi`.
The body of `hi` is the body of `gi` with a finite program
`d(i,1), …, d(i,ki)` of calls, `ki ≥ 0`, added before its first
suspension, that is before its first `await`, `yield`, `yield*` or
`for await`. `hi` has the yields and the return of `gi`. Call `R` the
**base input** of `RH`. Add these premises to those of B1, with B1
item 3 read for `hi` as stated in KH2:

- **KH1. Calls.** Each `d(i,j)` is a call of `prefetchDNS`,
  `preconnect`, `preload`, `preloadModule`, `preinit` or
  `preinitModule` from the `react-dom` package, with fixed arguments,
  as in LLP 0142 B1. It does not throw, and the body does not use its
  result. Load one copy of `react-dom` under the `react-server`
  condition and one Flight server binding, as in LLP 0142 B1.
- **KH2. No other call.** Apart from these calls, B1 item 3 holds for
  `hi`: no other `react-dom` call, no other hint, no Flight API call,
  and no call on another generator or handle. After its first
  suspension `hi` makes no `react-dom` call.
- **KH3. Admission D.** No string in a hint model of the joined
  program `d(1,1), …, d(1,k1), …, d(k,1), …, d(k,kk)` begins with `$`
  (LLP 0142 B1 and B2).
- **KH4. Language.** The ECMAScript async generator protocol of
  [LLP 0144](0144-flight-generator-hints.explainer.md) B1: a `next`
  call on a generator that has not started runs its body
  synchronously, inside that call, up to its first suspension.
- **KH5. Client and consumer.** Each dispatcher method of the client
  returns normally, does not throw and runs no code of this response,
  as in the Boundary contract of
  [LLP 0143](0143-flight-iterator-hints.explainer.md). The call
  program of B1 item 4 is fixed before any schedule and does not
  depend on host hint effects (LLP 0143 B1 and B9).

The profile of B1 item 5 applies. In particular there is no tee, no
debug destination and no authored ledger use.

1. **Context and the pending test.** The first pass runs `performWork`,
   which runs the root task inside `runWithRequest`
   (`Source packages/react-server/src/ReactFlightServer.js:7896@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1146@f732f2ad70f3`).
   The walk of field `fi` creates the stream task, queues the start
   row `si:x` and makes the first `next` call of `hi`
   (`Source packages/react-server/src/ReactFlightServer.js:2006@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:2030@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:2134@f732f2ad70f3`).
   The class has no abort, and the cache signal aborts only at a flush
   end with `pendingChunks = 0` (B5). No flush runs inside the root
   task (LLP 0143 B8), so the signal is not aborted then. By KH4 the calls `d(i,1..ki)` run
   inside that `next` call, so inside the root task, with
   `currentRequest` set. `resolveRequest` returns it at its first
   line and reads no async store
   (`Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`,
   LLP 0148 B2 item 8). The root task is in the abortable set until
   its model row is queued
   (`Source packages/react-server/src/ReactFlightServer.js:7822@f732f2ad70f3`),
   so `hasPendingTask` holds at every call
   (`Source packages/react-server/src/ReactFlightServer.js:2140@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1125@f732f2ad70f3`).
   So every call with a new key queues exactly one hint row. No call
   of `KH` runs in a `progress` reaction or after an `await`, so the
   missing premise P-ALS of LLP 0144 B6 is not used.
2. **One key set in the actual order.** All calls test and add keys
   in the one hint set of the request
   (`Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:41@f732f2ad70f3`,
   LLP 0142 B2). The root walk visits the fields in the walk order of
   LLP 0107. The first `next` call of `hi` returns before the walk
   reaches field `f(i+1)`, and by KH2 no body calls another generator.
   So the calls run in the order of the joined program of KH3: all
   calls of `h1`, then all calls of `h2`, and so on, each body in its
   own call order. Let `Hcert` be the certificate of LLP 0142 B2 for
   that list. A call of `hj` whose key a call of `hi` with `i < j`
   used queues nothing, also when the arguments differ (the key `K` of
   LLP 0142 B2 is not injective). A call is never a duplicate of a
   call of a later field. A key is a string of the arguments alone, so
   `Hcert` is fixed before any schedule. The order of the later jobs
   of different handles is free (B1 item 2), but it does not change
   `Hcert`, because every call runs in the root task.
3. **IDs, debt and regular blocks.** The hint path pushes only to the
   hint queue
   (`Source packages/react-server/src/ReactFlightServer.js:5848@f732f2ad70f3`).
   It reads and writes neither `nextChunkId` nor `pendingChunks`. It
   makes no task and no dedupe entry, and it reads neither
   `modelRoot` nor the row size. `emitHint` calls `completeWork`,
   whose ledger step returns at once (item 6 below), and
   `enqueueFlush`, which schedules at most one flush and pings no task
   (`Source packages/react-server/src/ReactFlightServer.js:7917@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`,
   LLP 0143 B3). The hint loop of a flush debits no pending unit
   (`Source packages/react-server/src/ReactFlightServer.js:8065@f732f2ad70f3`).
   So at the end of the root task the run of `RH` and the run of `R`
   have the same regular queue (the `k` start rows and then the root
   model), the same counters, task sets and dedupe map. The run of
   `RH` also has `Hcert` in the hint queue and can have one more
   scheduled flush. Nothing reads the queues inside the root task, so
   the order of the pushes there is not observable. Each call returns
   `undefined`, does not throw and is not used (KH1). So each `hi`
   then continues as `gi`, and each later job of handle `i` pushes the
   block of the same job of `R`, with the IDs that the counter gives
   at its start. The proposed B2–B5 transfer compares the jobs, blocks, counters and flushes of `RH` with those of `R`: stream
   IDs `si = i`, the maximum ID `A`, the lifetime count of pending
   units, no early close, the blocks and their projections. The hints
   add no ID, no pending unit and no regular row.
4. **Framing.** A hint row is one chunk of the hint queue. A text or
   binary length pair is pushed behind the atomic sentinel
   (`Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:6566@f732f2ad70f3`,
   LLP 0143 B2), and the regular loop writes it as one entry
   (`Source packages/react-server/src/ReactFlightServer.js:8154@f732f2ad70f3`).
   The hint loop runs only before the regular loop of a flush. So no
   hint byte is inside a pair or a newline row, and every hint row
   starts with an empty row state on the client (LLP 0143 B4). A hint
   row is `:H`, its code and its JSON: it has an empty ID field and the
   tag `H` (`Source packages/react-server/src/ReactFlightServer.js:5848@f732f2ad70f3`,
   line 5854), and the hint case of the client ignores the row ID
   (`Source packages/react-client/src/ReactFlightClient.js:6013@f732f2ad70f3`).
   By KH3 no string of its model begins with `$`, so its dispatch
   reads, writes and registers on no chunk (LLP 0142 B4). So it changes no controller,
   buffer, latch, write index or read index of any handle.
5. **Priority and pressure.** A flush can run before the root task.
   `startWork` queues the first pass as a microtask
   (`Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`),
   and a `pipe` call before it runs `startFlowing`, which flushes at
   once (`Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:210@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`).
   That prompt flush finds every queue empty and writes no byte. The
   root task is still pending
   (`Source packages/react-server/src/ReactFlightServer.js:951@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`),
   so `pendingChunks` is 1, and the flush neither aborts the cache
   signal nor closes. No flush runs inside the root task. So when the
   first flush after the root task starts, which is the first flush
   that can submit a byte, all of `Hcert` is in the hint queue, which
   is one FIFO, and each hint row is submitted once in push order
   (LLP 0135 B2 and B3). Under the accepting writable or the
   byte bound of LLP 0143 B5, computed for the joined `Hcert`, the
   client dispatches every hint before it reads `s1:x`, so before it
   installs any handle and before the root model. The import loop is
   empty, and binary and text pairs are only in the regular loop, so
   the proposed hint-order correspondence uses the argument of LLP 0143 B5. With neither premise
   a hint row can follow regular rows of any handle, and which rows
   it follows depends on host write results. The flag
   `flushScheduled` is shared by the hint path and the jobs of all
   handles. A false write in the hint loop clears the destination,
   and the drain resumes it. None of this changes the order of the
   regular queue (B5). **Close after a hint stop.** As in LLP 0143 B7,
   the regular loop after a hint stop can submit the last `si:C`,
   so that `pendingChunks` is 0 while hint rows are still queued. The
   cache signal then aborts, but every handle has written its `C` and
   removed its abort listener (B5), so no listener of a pending
   handle runs. The destination is cleared, so nothing closes. The
   next flush submits the rest of the hint rows and then closes. So
   EOF follows every hint row and every regular row.
6. **Context and ledger flag.** The hint path reaches only items 6
   and 8 of LLP 0148 B2, which the class already reaches (bridge of
   B2). The ledger state stays `null`, because item 5 is not reached
   (B2), so `completeLedgerWork` returns at its first test
   (`Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`).
   Request resolution returns `currentRequest` (step 1), so no hint
   call reads the async store, and the store that a later job sees
   does not matter for `KH`. `emitHintChunk` calls `teeWireRow`, which
   writes nothing without a tee
   (`Source packages/react-server/src/ReactFlightServer.js:1000@f732f2ad70f3`),
   and `enqueueFlush` first calls `closeTeeIfComplete`, which returns
   at once (LLP 0143 B3). The scheduled flush runs in the captured
   context, and its ledger loop finds an empty queue (LLP 0148 B2
   item 7). On the client the tag `H` is not a ledger tag, and by KH3
   no hint string is `$y`. The proposed B2 bridge for `RH` would add no ID, pending unit or row and would match the queued hint rows across builds.
7. **Erasure with an empty successor.** Take a completed run of `RH`.
   By step 4 its accepted bytes are whole rows. Remove the hint rows.
   The rest is the regular word `w0` of the run, which has the facts
   of B3–B5 by step 3. The client treats every length tag alike: after
   the comma it waits for the body, and it tests for an empty body
   only at the start of the next loop pass, which needs a next byte
   (`Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:6272@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:6206@f732f2ad70f3`).
   So an empty text item and an empty binary definition each complete
   at the first byte after their header, as an empty text row does in
   LLP 0143 B6. The proposed **re-split** adapts LLP 0143 B6 with "empty
   length row" in place of "empty text row" and one change in its
   item 1. **Successor existence:** every empty row has a later
   nonempty regular row (B5): the `C` of the same handle for an empty
   text item, and the referring model of the same block for an empty
   binary definition. So the regular row after an empty row `E` exists,
   and in a completed run its first byte is delivered. That row can
   belong to another handle. Items 2–4 of that re-split use only that
   every regular row has a hex ID and a colon before its tag, that
   different empty rows have different next rows, and step 4. The proposed re-split transfer uses those premises. It requires slices that concatenate to `w0` and match the order of regular-row completions in the run of `RH`.
8. **Per-handle observation.** In the run of `RH` the client completes
   the rows of `w0` in order, with hint dispatches between them. By
   step 4 a hint dispatch changes no state of any controller or cursor,
   and by KH5 it runs no code of this response. So no call of the
   program runs inside a hint dispatch, and by KH5 no call depends on
   one. The proposed B6 transfer for `RH` uses this controller correspondence: the controller of handle `i`
   sees exactly the projected rows of step 3, and call `m` of reader
   `i` gets item `m` of `gi` for `m ≤ ni`, the return `ri` at `ti` and
   done with `undefined` after it, also for cross-handle calls. The proposed service transfer uses B7 and the close case in step 5. The proposed comparison assigns completed runs of `RH` the observation of `R`: the root with its `k` handles and, for each
   reader, its calls and their outcomes. Step 7 describes the corresponding slice comparison to check.
9. **The dispatch list.** The proposed dispatch correspondence requires exactly the `Hcert` of step 2, once per entry and in order (step 5 and
   LLP 0143 B7). Its position against the regular rows is fixed only
   under a premise of step 5.

**Host effects.** As in LLP 0143 B9, this section makes no claim
about what a host does with a dispatch. Two completed runs can differ
in the time of each dispatch against the rows and in the host effects
of the hints. This section does not decide whether INV-WIRE or decoded convergence
includes them. [LLP 0162](0162-flight-final-tree-lift.explainer.md)
B20 carries `KH` to the final tree of the container under host
premises, with no claim on host effects.

**Limits.** Each of these stays open:

- **Calls after a suspension.** A call in a `progress` reaction or
  after an `await` of a body needs P-ALS of LLP 0144 B6, which the
  pinned source does not decide (LLP 0148 B2 item 8).
- **Malformed and other calls.** A call that throws, a call whose
  arguments run code, a body that uses a result, a hint string that
  begins with `$` (LLP 0142 B9) and any other dispatcher or method.
  A call whose arguments the public function drops is admitted: it
  reaches no method and queues nothing (LLP 0142 B2).
- **Other roots.** The mixed input `M` with hints, `X` fields
  (LLP 0157) and Blob leaves in iterator outcomes (LLP 0158): covered
  by B14, with a relaxed execution premise and a new check of the hint
  path. Blob root fields (LLP 0159), the variants of LLP 0158 B12–B14
  and a field `h` beside the handles stay open (limits of B14).
- **Rejection,** abort and the other open items of B10.
- **Runtime evidence.** No runtime, wire or boundary probe is part of
  this section.

### B14: Hints before the first suspension in the mixed roots

Prose-only. B13 admits hints only in the class `KH`, which has no
ordinary part, no `X` field and no Blob leaf. The execution premise of
B12 forbids every hint under this request. LLP 0157 B8 and LLP 0158
B9 use the same premise. So B12 and its extensions do not apply to a
mixed input with hints, and B13 step 6 reads only the bridge of B2.
This section relaxes the premise of B12 for the admitted hint calls.
The proposed comparison first matches ledger-on and ledger-off runs
with hints. The separate comparison to the hint-free base uses the
erased word and its re-split. The latter can change which flushes
occur and how rows are grouped, so it compares completed observations
under the same demand and service premises.

**The classes `MH`, `MXH` and `MBH`.** Let `B` be an input of the
mixed input `M` of B10, of `MX` of
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B1 or of `MB` of
[LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) B1, with
the premises of that class. The **generator** of an iterator field
`fi` of `B` is `gi`: the generator that the field holds, or for an
`X` field the generator that the method of `Ii` returns. An input
`BH` of `MH`, `MXH` or `MBH` has the fields, keys, order, iterables,
generators and outcomes of `B`, except that the body of each `gi` can
have a finite program `d(i,1), …, d(i,ki)` of calls, `ki ≥ 0`, before
its first suspension, as in `KH` of B13. Call `B` the **base input**
of `BH`. Take KH1–KH5 of B13 for each generator, read as follows:

- **KH2.** Apart from these calls, the premises of the base hold for
  `gi`: B1 item 3 with B10 item 3, and LLP 0157 B1 item 4 for an `X`
  field. The method function of each `Ii` makes no hint.
- **KH3.** The joined program lists the calls of the generators in
  the walk order of the iterator fields among all fields of `R`.
- **KH5.** The call program is that of the base: one reader for each
  single-shot field (B1 item 4) and, for an `X` field, the factory
  calls and `next()` calls of LLP 0157 B1 item 5. It is fixed before
  any schedule and does not depend on host hint effects.

The base keeps `k ≥ 1` for `M` and `MX` and `k ≥ 2` for `MB`. The
inputs of LLP 0158 B12–B14, `MX1` of LLP 0157 B12 and the inputs of
LLP 0159 are not in these classes. B15 treats those of LLP 0158
B12–B14 and `MX1`.

**EH. The relaxed execution premise.** Keep the premise of no
authored ledger use of B12, with its first and third items and its
host premise. Replace its second item by this one. No execution under
this request calls a function that React `cache` wraps, a ledger API,
or a React or Flight API other than a hint. The only hint calls under
this request are the calls `d(i,j)`, each in the body of `gi` before
its first suspension. So the ordinary part, each Promise executor and
reaction, the method function of each `Ii`, the host read code of each
Blob, timers, library code and each generator after its first
suspension make no hint. For `MB`, LLP 0158 B1 item 5 already gives
this for host read code.

1. **Where each call runs.** `startWork` queues the first pass, which
   sets `currentUnit` to the root unit and runs `performWork`
   (`Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`).
   `performWork` runs the root task inside `runWithRequest`, and
   `retryTask` runs it in the frame of the root unit
   (`Source packages/react-server/src/ReactFlightServer.js:7896@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1146@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
   The root walk visits the fields of `R` in walk order. For a
   single-shot field it creates the stream task, queues the start row
   and makes the first `next` call of `gi`
   (`Source packages/react-server/src/ReactFlightServer.js:2006@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:2134@f732f2ad70f3`).
   For an `X` field it first calls the method of `Ii` once and then
   takes the same steps for `gi` (LLP 0157 B2). By KH4 the calls
   `d(i,1..ki)` run inside that first `next` call. So every hint call
   runs in the root task, with `currentRequest` set. The walks of the
   ordinary part in the root task make no hint (EH). A collection
   outline is a nested frame that restores `currentUnit` on exit
   (B10), and a Promise retry runs in a later batch (B12 item 3). The
   Blob work of `MB` starts only in item jobs and in outline retries
   of done jobs (LLP 0158 B2), so not in the root task. The root task
   is in the abortable set until its model row is queued
   (`Source packages/react-server/src/ReactFlightServer.js:7822@f732f2ad70f3`),
   so `hasPendingTask` holds at every call
   (`Source packages/react-server/src/ReactFlightServer.js:2140@f732f2ad70f3`).
   So every call with a new key queues exactly one hint row. No call
   runs in a `progress` reaction or after an `await`, so P-ALS of
   LLP 0144 B6 is not used.
2. **The hint step under the flag.** In both builds `resolveRequest`
   returns `currentRequest` at line 1130
   (`Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`).
   So no hint call reads the async store or a unit. The dispatcher
   method reads and writes the hint key set of the request
   (`Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:41@f732f2ad70f3`).
   `emitHint` tests `hasPendingTask`, pushes the row to the hint queue
   and calls `teeWireRow`, which writes nothing without a tee
   (`Source packages/react-server/src/ReactFlightServer.js:5848@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1000@f732f2ad70f3`).
   Then it calls `completeWork` and `enqueueFlush`
   (`Source packages/react-server/src/ReactFlightServer.js:7917@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`).
   In the pinned build `completeWork` calls `completeLedgerWork`
   (`Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`).
   In `M` the ledger state can exist when a hint call runs: an alias
   arm of the ordinary part (B12 item 4) earlier in the root walk can
   create it with `null` declarations. So by J1 the function returns
   at its first or its second test, not only at the first test as in
   B13 step 6. In the ledger-off build `completeWork` does nothing.
   `enqueueFlush` first calls `closeTeeIfComplete`, which returns at
   once (LLP 0143 B3). It then reads `flushScheduled`, the pinged list
   and the destination, and it can schedule one flush in the request
   context
   (`Source packages/react-server/src/ReactFlightServer.js:8311@f732f2ad70f3`).

   **The bridge.** Add the hint key set to the fields of J5. Both
   builds have it. Compare the pinned run and the ledger-off run of
   `BH` with the same order of jobs and flushes, as in B12. A hint
   call is code of both builds. Its conditions read its fixed
   arguments, `currentRequest` and fields of J5 only: the key set, the
   abortable set and the pinged list, which are task sets of J5, the
   flush flag and the destination. It writes the key set,
   the hint queue and possibly the flush flag, in the same way in both
   builds, so J5 holds. It writes no ledger field, no unit, no
   `currentUnit` and no store, so J1–J4 and J6 hold. Its scheduled
   flush is a flush step of B12: the ledger queue is empty by J2, and
   the flush schedules no job. By EH no other execution under this
   request makes a hint. The other steps of `BH` are the steps of B12
   for `M`, with those of LLP 0157 B8 for `X` fields and of LLP 0158
   B9 for Blob work. None of them reads the key set. Only the hint
   loop of a flush reads the hint queue, and that loop is code of
   both builds. These step cases explain the proposed preservation of `J` and the intended transfer of B12 to `BH`: the flag adds no ID, pending
   unit, row, wait or service dependency, both builds queue the same
   hint rows, and the client gets the same word. On the client the tag
   `H` is not a ledger tag, and by KH3 no hint string is `$y`.
3. **The inventory.** All calls use the one key set of the request
   (LLP 0142 B2). The first `next` call of `gi` returns before the
   walk leaves field `fi`, and by KH2 and EH no other code makes a
   hint. So the calls run in the order of the joined program of KH3.
   Let `Hcert` be the certificate of LLP 0142 B2 for that list. It is
   fixed before any schedule, and a call is never a duplicate of a
   call of a later field (B13 step 2). The hint path pushes only to
   the hint queue. It reads and writes neither `nextChunkId` nor
   `pendingChunks`, makes no task, no dedupe entry and no
   `writtenSymbols` entry, pushes no import row, and reads neither
   `modelRoot`, the row size nor `currentUnit` (B13 step 3). So at the
   end of the root task the runs of `BH` and of `B` have the same
   import and regular queues, counters, task sets, pinged list, dedupe
   map, written symbols, units and ledger state. The run of `BH` also
   has `Hcert` in the hint queue and its keys in the key set, and it
   can have one more scheduled flush. Each call returns `undefined`
   and is not used (KH1), so each `gi` continues as in `B`. No later
   job makes a hint (EH). So each later job of `BH` (a Promise batch,
   an item or done job, a Blob read step or a Blob batch) pushes the
   rows of the same job of `B`, with the IDs and units that the
   counters give at its start. A flush moves rows and debits units. It
   does not change what a job pushes. The proposed transfer across job orders and flush cuts uses these base cases: B3–B5 and
   B10 for `M`, LLP 0157 B3 for `X` fields and LLP 0158 B5 for Blob
   work. The preservation obligation for `BH` includes the ID bound
   (`AM`, or `AB` for `MB`), the lifetime pending count, no early
   close, the blocks and their projections, and the empty successors.
   The hints add no ID, no pending unit, no import row and no regular
   row.
4. **Framing.** A hint row is one chunk of the hint queue. A text or
   binary length pair is one entry of the regular loop (B13 step 4).
   An import row is a newline row with a hex ID and a colon
   (`Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`,
   which returns the row at line 4105 of that file),
   and the import loop runs before the hint loop
   (`Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
   So the accepted bytes are whole rows. Every hint row starts with an
   empty row state on the client, has an empty ID field and the tag
   `H`, and by KH3 reads, writes and registers on no chunk
   (LLP 0142 B4). So it changes no chunk of the ordinary part, no
   Promise, collection, Date or symbol chunk, no Blob chunk and no
   controller, buffer, latch, write index, cursor or read index of any
   handle.
5. **The initial queue, later batches, pressure and close.** The
   prompt flush of a `pipe` before the root task writes no byte
   (B13 step 5). At the end of the root task all of `Hcert` is in the
   hint queue, and no later job adds a row to it (EH). The first pass
   flushes right after the root task
   (`Source packages/react-server/src/ReactFlightServer.js:7896@f732f2ad70f3`,
   lines 7900–7910). Every later flush (the flush of a Promise batch
   or a Blob batch, a flush that an iterator job or a hint call
   schedules, and the flush of `startFlowing` after a drain) runs the
   import loop, then the hint loop over the hint rows that are left,
   then the ledger loop, which is empty by J2, then the regular loop
   and the error loop, which is empty in these classes (LLP 0134 B1
   item 3). The hint queue is one FIFO, so each hint row is submitted
   once, in push order (LLP 0135 B2 and B3).

   **Pressure.** A false write in a loop clears the destination and
   ends that loop. Each later loop of the same flush still submits at
   most one entry (LLP 0134 B1 item 3). So a hint row can follow import
   rows and regular rows of any owner, and which rows it follows
   depends on host write results. The flag `flushScheduled` is shared
   by the hint path, the batches and the iterator jobs. None of this
   changes the order inside the import queue or inside the regular
   queue (B5, LLP 0135 B5).

   **Priority.** Under the accepting writable, the first flush with a
   destination after the root task submits its import rows, then all
   of `Hcert`, and then regular rows. So the client dispatches every
   hint before it reads a regular row: before the start row of any
   handle, the root model and every row of the ordinary part. Import
   rows of that flush can come before the hints. The byte bound of
   LLP 0143 B5 assumes an empty import loop, which fails when `B` has
   a registry symbol. Replace it by this bound: each import row and
   each hint row has at most 1365 UTF-16 units, and all import rows of
   `B`, with eight-digit IDs, and all rows of `Hcert` hold at most
   4095 UTF-8 bytes together. There is one import row for each
   registry key of `S` (LLP 0134 B8), so the bound is fixed by the
   input. The first flush that holds a hint row starts with some of
   these import rows and then all of `Hcert`. By the LLP 0137 B3
   corollary these entries sample `true` for every sequence of host
   results, so the same order follows. With neither premise a hint
   row can follow regular rows of any owner.

   **Close after a hint stop.** The close test reads `pendingChunks`,
   which counts import and regular rows and the terms of the base, and
   no hint row
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
   As in B13 step 5 and LLP 0143 B7, the regular loop after a hint
   stop can submit the last regular row, so that `pendingChunks` is 0
   while hint rows are still queued. The cache signal then aborts.
   At that point every handle has written its `C` and removed its
   abort listener (B5), every Promise task is done, and every Blob
   task is retried and has removed its abort listener (LLP 0158 B5).
   So the abort reaches no listener of a pending task. The destination
   is cleared, so nothing closes. The next flush submits the rest of
   the hint rows and then closes. So EOF follows every row.
6. **Erasure with an empty successor.** Take a completed run of `BH`.
   By step 4 its accepted bytes are whole rows. Remove the hint rows.
   The rest is the word `w0` of the run: its import rows in push order
   and its regular rows in push order, each row once and each pair
   adjacent, merged at the cuts of the run. The proposed erasure would use these base order cases from LLP 0135 B5:
   LLP 0134 B8 for `M`, with LLP 0157 B3 for `X` fields and the order
   facts O1–O4 of LLP 0158 B3 for Blob work. Applying that certificate to `w0` remains open. The proposed re-split adapts B13 step 7 with one change: the row after an empty length row `E` is the
   next row of `w0`, which can be an import row. That row exists,
   because every empty length row of `B` has a later nonempty regular
   row: B5 for the handles, LLP 0134 B2 for the ordinary part,
   LLP 0157 B3 for `X` fields and LLP 0158 B5 for empty Blob windows.
   Every import row and every regular row has a hex ID and a colon
   before its tag or payload (step 4), so the moved byte is never the
   last byte of its row. Items 2–4 of the re-split use only this fact,
   that different empty rows have different next rows, and step 4. The resulting re-split obligation is that its slices concatenate to `w0` and match import and regular completions in order in each slice.
7. **The observation.** In the run of `BH` the client completes the
   rows of `w0` in order, with hint dispatches between them. By step 4
   a dispatch changes no chunk, controller or cursor, and by KH5 it
   runs no code of this response. So no call of the program runs
   inside a dispatch, and by KH5 no call depends on one. The proposed comparison of `BH` with its base uses B10 and B12 with LLP 0134
   B5 for `M`, LLP 0157 B5 and B7 for `MX`, and LLP 0158 B7 for `MB`.
   The proposed comparison assigns completed runs of `BH` the certified observation of `B`:
   the root, the ordinary part with its aliases, Promise results,
   collections, Dates and symbols, the handles, each reader's calls
   and their outcomes, and each Blob with its bytes and type. Service
   is that of the base (B7, LLP 0157 B6 or LLP 0158 B8), with step 5
   for close. Step 6 describes the corresponding slice comparison to check.
8. **The dispatch list.** The proposed dispatch correspondence requires exactly `Hcert` in completed runs, once each and in order (step 5 and
   LLP 0143 B7). Its position against the other rows is fixed only
   under a premise of step 5.

**Host effects and decoded convergence.** As in B13, this section makes no claim
about what a host does with a dispatch.
[LLP 0162](0162-flight-final-tree-lift.explainer.md) B21 proposes carrying `MH`
to the final tree for the container, with no claim on host effects.
Its B22 and B23 propose the same comparisons for `MXH` and `MBH`, with
the added premise SI of stable input for `MBH`. Its B24 proposes a comparison for the
classes of B15, and its B25 for `MRFH` of B16.

**Limits.**

- **Blob root fields.** B15 reads this section for the inputs of
  LLP 0158 B12–B14 and `MX1`, and B16 for `MRF` of LLP 0159 B19, whose
  root walk creates Blob tasks, gets readers, adds abort listeners and
  starts reads in the root task beside the hint calls. The inputs of
  LLP 0159 outside `MRF` stay open, as in B16.
- **A field `h` beside the handles.** The order of the key set
  between the hint site of LLP 0143 at field `h` and the generator
  bodies, as in LLP 0144 B3 for one handle.
- **Other hint sites.** A hint in the method function of an `X` field
  or in other code that runs in the root task: the order of KH3 for
  that call. A hint in code that runs outside the root task, such as
  a Promise reaction or a generator after its first suspension: P-ALS
  of LLP 0144 B6.
- **The other limits of B13,** and the open items of B10 and B12:
  malformed calls and `$` strings, rejection, aliases across outcomes,
  authored ledger use, a stopped writable and the excluded lanes.
- **Runtime evidence.** No runtime, wire or boundary probe is part of
  this section.

### B15: Hints before the first suspension with one iterator field or several Blob leaves in one return

Prose-only. B14 leaves out the inputs of LLP 0158 B12–B14 and `MX1`
of LLP 0157 B12, because its classes keep `k ≥ 2` for `MB` and need
another field for `MX`. This section reads the steps of B14 against
the arguments of those sections. It describes a proposed extension to
arbitrary finite numbers of calls, items, readers and Blob windows. No model
checks it. The one-field transfer uses the same ordered hint inventory.
Several Blob leaves still need their own definition and completion
dependencies. A smaller handle count supplies no Blob read service.

**The classes.** Let `B` be an input of `MX1` of LLP 0157 B12, of
`MB1` of LLP 0158 B12 or of `MB1+` of LLP 0158 B14, with the premises
of that section. Write **W13** for the widening of LLP 0158 B13: the
return of a field can hold any finite number `p ≥ 2` of Blob leaves.
An input `BH` of `MX1H`, `MB1H` or `MB1+H` has the base input `B` and
the hint programs of B14, with `k = 1`. An input of `MBH`, `MB1H` or
`MB1+H` with W13 has a base input of `MB`, `MB1` or `MB1+` with W13.
KH1–KH5 and EH hold as B14 reads them. For `MX1` the method function
of `I1` makes no hint (KH2), and by EH and LLP 0158 B1 item 5 the
host read code of each Blob makes none.

**The zero-Blob corollary.** An input of `MB1` whose field is an `X`
field and that has no Blob leaf is an input of `MX1` (LLP 0158 B12
item 4). So `MX1H` is the part of `MB1H` with an `X` field and no
Blob leaf, and the proposed transfer would use the steps below with their Blob clauses vacuous. An input of `MB1` with a single-shot field and no Blob leaf
is `M` with `k = 1` and an empty ordinary part, and an input of
`MB1+` with no Blob leaf is `M` with `k = 1` or `MX` (LLP 0158 B12
item 4 and B14). With hints these inputs are in `MH` or `MXH` of B14
already.

**Proposed transfer.** The following cases adapt steps 1–8 of B14 to `MX1H`, `MB1H`
and `MB1+H`, and of `MBH`, `MB1H` and `MB1+H` with W13. The base facts
are those of LLP 0157 B12 for `MX1`, LLP 0158 B12 for `MB1`, LLP 0158
B14 for `MB1+` and LLP 0158 B13 for W13, in place of LLP 0157 B1–B8
and LLP 0158 B1–B9.

*Explanation.* The steps of B14 with these readings.

1. **Where each call runs.** `startWork`, `performFirstPass`,
   `performWork` and `retryTask` run the root task as in B14 step 1,
   in the frame of the root unit with `currentRequest` set
   (`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7896@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1146@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
   For `MX1` and `MB1`, `R` has one own field. The root walk visits
   it: for an `X` field it calls the method of `I1` once (LLP 0157 B2
   and B12 item 1), and then it creates the stream task, queues the
   start row and makes the first `next` call of `g1`, in which the
   calls `d(1,1..k1)` run (KH4). No other code runs in the root task.
   For `MB1+` the walk also visits the ordinary part, before or after
   the field, with a nested frame for each collection outline that
   restores `currentUnit` on exit (B10). The ordinary part makes no
   hint (EH). The Blob work starts only in item jobs and in outline
   retries of done jobs (LLP 0158 B2, B12 item 1 and B14 item 1).
   With W13 the done job outlines the return in a task `u` and retries
   `u` in the frame of its unit, and the `p` Blob tasks start in that
   retry (LLP 0158 B13). So no Blob task, reader or read starts in the
   root task. The root task is in the abortable set until its model row
   is queued
   (`Source packages/react-server/src/ReactFlightServer.js:7822@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:2140@f732f2ad70f3`).
   So every hint call runs in the root task, with `currentRequest`
   set, while `hasPendingTask` holds, and queues exactly one hint row
   for a new key.
2. **The hint step under the flag.** `resolveRequest` returns at
   line 1130 as in B14 step 2. Only the test of `completeLedgerWork`
   changes with the ordinary part:
   - **No ordinary part (`MX1`, `MB1`).** In the run of `B` no alias
     arm of B12 item 4 runs: the hits of the one handle are its return
     outline root and the roots of its Blob retries, which take the
     branch of the current root and make no call (LLP 0158 B12 item 7
     and B9 item 4, LLP 0157 B12 item 5). Among the steps that B12
     admits, the only step of these classes that can create the ledger
     state is `recordUnitReference`, and among those steps only these
     arms call it. Its other callers are `outlineLedgerData` and the
     hit and the reentrant miss of the unit cache hooks
     (`Source packages/react-server/src/ReactFlightServer.js:1390@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:1446@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:1471@f732f2ad70f3`).
     The execution premise of B12 excludes them: no model holds ledger
     data, and no execution under this request calls a function that
     React `cache` wraps. The ledger data and total sites of B12 items
     2 and 6 are not reached. So the ledger state is `null` at
     every step, and every completion returns at the first test of
     `completeLedgerWork`
     (`Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`,
     with its first test at line 6103 of that file).
   - **An ordinary part (`MB1+`).** An alias arm of the ordinary part
     that runs before the field in walk order can create the ledger
     state with `null` declarations. So a completion returns at the
     first or the second test, as in B14 step 2 (LLP 0158 B14 item 6).
   - **W13.** The retry of `u` hits only its own root, which takes the
     branch of the current root with no call, and each Blob retry
     hits only its own root (LLP 0158 B13 and B9 item 4). No arm is
     added.

   The proposed bridge adapts B14 step 2 by requiring the hint step to preserve `J` with the hint key set in J5, and the other steps of `BH` are the steps
   of LLP 0158 B9 by LLP 0158 B12 item 7, B13 and B14 item 6, and the
   steps of LLP 0157 B8 by LLP 0157 B12 item 5. None of them reads the
   key set. The proposed transfer of B12 to `BH` relies on preserving `J` in those cases.
3. **The inventory.** With one field the joined program of KH3 is
   `d(1,1), …, d(1,k1)`, and `Hcert` is the certificate of LLP 0142
   B2 for that list. The clause of B13 step 2 about the calls of a
   later field is vacuous. The candidate inventory transfer uses the rest of B14 step 3: at
   the end of the root task the runs of `BH` and `B` have the same
   queues, counters, task sets, pinged list, dedupe map, written
   symbols, units and ledger state, and each later job of `BH` pushes
   the rows of the same job of `B`. The later jobs are the item and
   done jobs of the one handle, the retry of `u` with W13, the Blob
   read steps and batches, and for `MB1+` the Promise batches of the
   ordinary part. The proposed transfer across job orders and flush cuts uses these base cases: LLP 0158 B5 by its B12 item 4, its B13 (the
   counts sum over the leaves of the return) and its B14 item 3, and
   LLP 0157 B3 by its B12 item 2. The preservation obligation for `BH` includes the bound `AB`, or `AX` with no Blob leaf, the lifetime
   pending count, no early close, the blocks and their projections,
   and the empty successors.
4. **Framing.** The proposed framing transfer uses B14 step 4. It names no second
   field.
5. **The initial queue, later batches, pressure and close.** The candidate transfer uses B14 step 5, with the byte bound over the import rows of `B`. At
   a close after a hint stop the one handle has written its `C` and
   removed its abort listener (B5, or LLP 0157 B3 for an `X` field),
   every Promise task of the ordinary part of `MB1+` is done, and every
   Blob task is retried and has removed its abort listener (LLP 0158
   B5 by its B12 item 4 and B14 item 3, and with W13 each of the `p`
   tasks of the return, LLP 0158 B13). So the abort reaches no
   listener of a pending task, and EOF follows every row.
6. **Erasure with an empty successor.** The proposed transfer uses B14 step 6. The
   certificate of `B` uses only the order facts O1–O4 of LLP 0158 B3,
   which LLP 0158 B12 item 2 keeps with one chain of iterator jobs,
   with LLP 0157 B3 for an `X` field and LLP 0134 B8 for the ordinary
   part of `MB1+`. Each empty length row has a later nonempty regular
   row: B5 for a single-shot handle, LLP 0157 B3 for an `X` field,
   LLP 0158 B5 for an empty Blob window, also with W13, and LLP 0134
   B2 for the ordinary part. That next row of `w0` is a row of the
   same handle, another empty row, an import row, or for `MB1+` a row
   of the ordinary part.
7. **The observation.** The proposed comparison for `BH` uses the base observation:
   LLP 0157 B5 by its B12 item 3 for `MX1`, and LLP 0158 B7 by its
   B12 item 6, B13 and B14 item 5. Service is that of the base
   (LLP 0157 B6 or LLP 0158 B8), with step 5 for close.
8. **The dispatch list.** The dispatch correspondence to establish is exactly one dispatch per `Hcert` entry in order, using the cases of B14 step 8.

**Host effects and decoded convergence.** As in B14, this section makes no claim
about what a host does with a dispatch.
[LLP 0162](0162-flight-final-tree-lift.explainer.md) B24 proposes carrying these
classes to the final tree for the container, with no claim on host
effects.

**Limits.**

- **Blob root fields with hints.** B16 covers `MRF` of LLP 0159 B19.
- **A hint in the method function of an `X` field, other hint sites
  and a field `h`.** As in the limits of B14.
- **The other limits of B14.**

### B16: Hints before the first suspension with Blob root fields and fresh trees

Prose-only. B14 and B15 leave out the inputs of
[LLP 0159](0159-flight-blob-root-fields.explainer.md). In those inputs
the root walk itself starts Blob work beside the hint calls. This
section reads the steps of B14 against the argument in LLP 0159 for the
class `MRF` of its B19. It is a source explanation of a proposed extension to arbitrary finite
number of fields, calls, items, readers, nodes and Blob windows. No
model checks it.

**The class `MRFH`.** Let `B` be an input of `MRF` of LLP 0159 B19,
with the premises of that section. Its base input `B0` (LLP 0159 B1)
is an input of `M`, `MX`, `MX1`, `MB`, `MB1` or `MB1+`, with W13 of
B15 where it applies. An input `BH` of `MRFH` has the fields, keys,
order, trees, iterables, generators and outcomes of `B`, except that
the body of the generator `gi` of each iterator field of `B0` can
have a finite program `d(i,1), …, d(i,ki)` of calls, `ki ≥ 0`, before
its first suspension, as in B14. Call `B` the **base input** of `BH`.
KH1–KH5 hold as B14 reads them, with `B` in place of the base input
there. KH3 lists the calls in the walk order of the iterator fields
among all fields of `R`, the tree fields included. Add this premise:

- **KR. Hint arguments.** No argument of a call `d(i,j)` is a node of
  a tree or reaches one (LLP 0159 B19 item 6).

**EH for `MRFH`.** The candidate transfer uses B14’s EH premises for `B`. So the
only hint calls under this request are the calls `d(i,j)`. In
particular these make no hint: the root walk at a tree field, each
list outline and its nested frame, each retry of a Promise task `q`,
each Promise of a tree with its executor and reactions, and the host
read code of each Blob of a tree. For host read code, LLP 0159 B1
item 4 with LLP 0158 B1 item 5 already gives this: it calls no React
API and does not enter Flight synchronously. The walk runs no
authored code at a Promise of a tree (LLP 0159 B19 item 4), and EH
covers the code that settles it.

**Overlap.** With zero new fields `B` is `B0`, and `BH` is an input of
`MH`, `MXH`, `MBH`, `MX1H`, `MB1H` or `MB1+H`, with W13 where it
applies (B14, B15). So `MRFH` contains these classes, and for them the
steps below repeat B14 and B15. A tree with no Blob can also be part
of the ordinary part of an input of these classes, and then both
readings apply. An input with a Blob in a tree is in none of these
classes, because they have Blob leaves only in iterator outcomes.

**Proposed transfer.** The following cases adapt steps 1–8 of B14 to `MRFH`, with the
base facts of LLP 0159 B2–B9 and B19 for `B` in addition to the base
facts of B14 and B15 for `B0`.

*Explanation.* The steps of B14 with these readings.

1. **Where each call runs.** `startWork`, `performFirstPass`,
   `performWork` and `retryTask` run the root task in the frame of the
   root unit with `currentRequest` set, as in B14 step 1
   (`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7896@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1146@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
   The root walk visits the fields of `R` in walk order (W1 of
   LLP 0159 B19).
   - **An iterator field.** The walk takes the steps of B14 step 1 or
     B15 step 1 for `B0`. The calls `d(i,1..ki)` run inside the first
     `next` call of `gi` (KH4). An iterator field is a field of `R`,
     not a node of a tree. So the walk visits it in the frame of the
     root task itself, never inside a list frame.
   - **A tree field.** The walk does the work of LLP 0159 B19 at
     holder 0, that is at each node of the tree that the path from `R`
     reaches through no other chunk node. For each such Blob node
     `serializeBlob` creates the Blob task, gets the reader, tests the cache signal, adds the abort
     listener and calls `read` once
     (`Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:4564@f732f2ad70f3`).
     For each such Map or Set node the walk outlines the list and retries
     the list task at once, in a nested frame that sets `currentUnit`
     and the async store to the unit of the list and restores both on
     exit
     (`Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`,
     7713). That frame can do the same Blob, list and Promise work at
     its holder. For each such Promise node the walk creates the Promise
     task and calls `then` of the exact native Promise, which runs no
     authored code (LLP 0159 B19 item 4).

   The read result, the Promise reactions and the item jobs settle in
   later jobs. So in the root task no `progress` step, no Promise
   reaction, no ping of a new task and no retry of a Blob or Promise
   task runs. Host read code that runs inside `getReader` or `read`
   makes no hint and does not enter Flight (EH, LLP 0158 B1 item 5).
   No flush runs inside the root task. A nested list retry calls no
   flush, and it ends with `callOnAllReadyIfReady`, which does nothing
   while the root task is in the abortable set
   (`Source packages/react-server/src/ReactFlightServer.js:7822@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:8348@f732f2ad70f3`).
   The cache signal aborts only at a flush end with zero pending units (LLP 0159 B5), so it is not aborted when
   `serializeBlob` tests it in the root task. So every hint call runs
   in the root task, with `currentRequest` set, while `hasPendingTask`
   holds (7822,
   `Source packages/react-server/src/ReactFlightServer.js:2140@f732f2ad70f3`),
   and queues exactly one hint row for a new key. No call runs in a
   `progress` step or after an `await`, so P-ALS of LLP 0144 B6 is not
   used.
2. **The hint step under the flag.** `resolveRequest` returns at line
   1130 as in B14 step 2
   (`Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`).
   The new work makes no step that creates the ledger state. Each hit
   of the new work is an own-root hit that takes the branch of the
   current root with no call of `recordUnitReference`
   (`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   A miss, a path entry and the thenable arm of a fresh Promise make
   no ledger call, and a short scalar takes no lookup (LLP 0159 B9
   item 2 and the ledger flag of B19, item 3). Among the steps that
   B12 admits, `recordUnitReference` is the only creator of the ledger
   state (B15 step 2). So only an alias arm of the ordinary part of
   `B0` can create it. A completion then returns at the first test of
   `completeLedgerWork` when `B0` has no ordinary part (`MX1`, `MB1`,
   also with W13), and at the first or the second test otherwise
   (`Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`,
   B14 and B15 step 2).

   **The bridge.** Add the hint key set to the fields of J5, as in
   B14 step 2. The hint step keeps `J`: its conditions read its fixed
   arguments, `currentRequest` and fields of J5 only, and it writes the
   key set, the hint queue and possibly the flush flag, in the same way
   in both builds. It writes no ledger field, no unit, no `currentUnit`
   and no store. So it changes no creator: each task of the new work
   reads its creator from `currentUnit` when it is created (LLP 0159
   B19, Creators), and the hint step does not write it. The other
   steps of `BH` are the steps of LLP 0159 B9 with the additions of
   its B19 (creators, frames, hits and client) over the bridge of the
   base class (B12, LLP 0157 B8, LLP 0158 B9, with the readings of B15
   step 2 for `MX1`, `MB1`, `MB1+` and W13). None of them reads the key
   set. Only the hint loop of a flush reads the hint queue, and that
   loop is code of both builds. These step cases explain the proposed preservation of `J` and the intended transfer of B12: the flag adds no ID, pending
   unit, row, wait or service dependency, both builds queue the same
   hint rows, and the client gets the same word. On the client the
   tag `H` is not a ledger tag, and by KH3 no hint string is `$y`.
3. **The inventory.** The calls use the one key set of the request
   and run in the order of the joined program of KH3: the first `next`
   call of `gi` returns before the walk leaves field `fi`, and by KH2
   and EH no other code makes a hint. `Hcert` is the certificate of
   LLP 0142 B2 for that list, fixed before any schedule. The hint path
   pushes only to the hint queue. It reads and writes neither
   `nextChunkId` nor `pendingChunks`, makes no task, no dedupe entry
   and no `writtenSymbols` entry, pushes no import row, and reads
   neither `modelRoot`, the row size nor `currentUnit` (B13 step 3).
   It calls no method of a Blob or a reader, adds and removes no
   listener of the cache signal, registers on no Promise, and reads no
   Blob, list or Promise task. So the work of LLP 0159 in the root task
   is the same in the runs of `BH` and `B`: the same Blob tasks,
   readers, `read` calls and abort listeners, the same list outlines
   with their rows at `L`, and the same Promise tasks with their `then`
   calls, with the same IDs and creators, because the hint path changes
   no counter and no `currentUnit`. Each call returns `undefined` and
   is not used (KH1), so each `gi` continues as in `B`. So at the end
   of the root task the runs of `BH` and `B` have the same import and
   regular queues, counters, task sets, pinged list, dedupe map,
   written symbols, units, ledger state, pending reads, abort listeners
   and Promise reactions. The run of `BH` also has `Hcert` in the hint
   queue and its keys in the key set, and it can have one more
   scheduled flush.

   **Deferred pings.** A read that the root task starts settles in a
   later job. Its done step removes the abort listener of its Blob and
   then calls `pingTask` (lines 4521–4523 of `ReactFlightServer.js`,
   in `serializeBlob` at 4496). `pingTask` pushes
   the task to the pinged list, and when the list was empty it writes
   the flush flag and schedules `performWork`: as a microtask while
   the request is opening and as a work task after
   (`Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3446@f732f2ad70f3`).
   The reaction of a Promise of a tree pings its task in the same way.
   These steps read the pinged list, the status and the destination,
   and they write the flush flag, which the hint path also writes. So
   a flush that a hint schedules can run before or after a ping, and a
   ping can write the flag before that flush runs. A ping changes only
   when a batch runs, and a flush moves rows and debits units. Neither
   changes what a job pushes. No later job makes a hint (EH). So each
   later job of `BH` pushes the rows of the same job of `B`, with the
   IDs and units that the counters give at its start: a Promise batch
   with its retries of `q` and their nested list frames, an item or
   done job, a Blob read step and a Blob batch.

   The proposed transfer across job orders, batch compositions, read completion orders and flush cuts uses the cases of LLP 0159: B3 uses only
   O1–O4 of LLP 0158 B3, B5 describes the token and debt accounting cases at job boundaries, and B19 describes the token, ID, debt and P1–P3 publication obligations. The preservation obligation for `BH` includes the bound `AR` of
   LLP 0159 B19, the lifetime pending count, no close while a Blob is
   read or a Promise is pending, the blocks and their projections, and
   the empty successors. The hints add no ID, no pending unit, no
   import row and no regular row.
4. **Framing.** The proposed transfer uses B14 step 4. The new rows are model rows at
   `b`, `q` and `L`, `o` part pairs and `T` pairs of long types, each
   with a hex ID and a colon (LLP 0159 B5). A hint row reads, writes
   and registers on no chunk. So it changes no Blob chunk, type or part
   definition, list chunk, Promise chunk at `q` or chunk of the base,
   and no handler or dependency count of the root group, a list group
   or a Promise group (group lemma of LLP 0159 B19).
5. **The initial queue, later batches, pressure and close.** The candidate transfer uses B14 step 5. No flush runs inside the root task (step 1). So at
   the end of the root task all of `Hcert` is in the hint queue, and
   the first pass flushes right after it, before any read step of a
   Blob that the root walk starts. The trees hold no registry symbol,
   so they add no import row, and the byte bound of B14 step 5 counts
   the import rows of `B0`. Under the accepting writable the client
   dispatches every hint before every regular row: the root row, each
   row at `L` and `q` and each Blob block.

   **Close after a hint stop.** When `pendingChunks` is 0 at a flush
   end, every Promise task and every list task is done, every handle
   has written its `C`, and every Blob task is retried (LLP 0159 B5
   and the debt of B19). The done step of each Blob removes its abort
   listener before its ping (step 3). So the abort reaches no listener
   of a pending task, and EOF follows every row, as in B14 step 5.
6. **Erasure with an empty successor.** The proposed transfer uses B14 step 6. The
   certificate of `B` uses O1–O4 of LLP 0158 B3, the publication facts
   P1–P3 of LLP 0159 B19 and the token inductions of LLP 0134 B8, all
   facts of push order in the regular queue, which every flush cut
   keeps (LLP 0135 B5). The empty length rows of the new work are
   empty Blob windows, and the model at `b` follows each one in its
   block (LLP 0159 B5). So each empty length row has a later nonempty
   regular row. The next row of `w0` can be an import row or a row of
   any owner.
7. **The observation.** A dispatch changes no chunk, group or
   controller (step 4), and by KH5 it runs no code of this response.
   The proposed comparison requires the late root grant of LLP 0159 B6 and the group, release-chain and allocation cases of LLP 0159 B19 to match those of `B`. The proposed comparison assigns completed runs of `BH` the certified observation of
   `B`: LLP 0159 B7 with the additions of its B12–B14, B17 and B19,
   over the observation of `B0`. Service is that of LLP 0159 B8 and
   B19, with step 5 for close.
8. **The dispatch list.** The dispatch correspondence to establish is exactly one dispatch per `Hcert` entry in order, using the cases of B14 step 8.

**Disjointness.** The hint path and the Blob work share scheduling
state. The hint path reads the size of the abortable set and the
length of the pinged list, and it writes the flush flag. The argument
uses the live root task for the pending test and deferred Blob pings
for the job boundary.
It reads and writes no other entry of the isolation list of LLP 0159
B4 and B19: no dedupe entry, `modelRoot`, row size, task, cache
signal listener or context. The new work does not read the key set or
the hint queue. By KR and LLP 0159 B19 item 6, no hint argument is a
node of a tree. A ping and a hint write the shared flush flag, and
step 3 shows that this changes only when a flush runs.

**Host effects and decoded convergence.** As in B14, this section makes no claim
about what a host does with a dispatch.
[LLP 0162](0162-flight-final-tree-lift.explainer.md) B25 proposes carrying
`MRFH` to the final tree for the container, through a slice transfer
`ST-F` for the root, list and Promise groups of LLP 0159 B19 over the
re-split of step 6, with SIP for the part rows of the Blobs of the
trees and no claim on host effects.

**Limits.**

- **Inputs outside `MRF`.** As in LLP 0159 B10 and the list beyond
  B19 of that LLP. B17 reads this section for the long texts of
  `MRL` of LLP 0159 B20.
- **Other hint sites.** A hint in the host read code of a Blob is
  outside LLP 0158 B1 item 5. A hint in the executor or a reaction of
  a Promise of a tree, or in a generator after its first suspension,
  runs outside the root task and needs P-ALS of LLP 0144 B6. A hint in
  the method function of an `X` field and a field `h` are as in the
  limits of B14.
- **The other limits of B14.**

### B17: Hints before the first suspension with long-text leaves

Prose-only. B16 reads `MRF` only. This section reads B16 for the
class `MRL` of LLP 0159 B20, whose trees can hold long texts at every
position, Map keys and whole Promise results included. It is a source
explanation for every finite number of fields, calls, nodes and
long-text slots. No model checks it.

The transfer needs the definition/holder order even at a pressure cut
inside the surrounding queue. A longer payload can change a physical
cut while preserving that dependency in the word.

**The class `MRLH`.** Let `B` be an input of `MRL` of LLP 0159 B20,
with the premises of that section. An input `BH` of `MRLH` is `B` with
the hint programs of B16: the generator `gi` of each iterator field of
the base input `B0` can make the calls `d(i,1), …, d(i,ki)`, `ki ≥ 0`,
before its first suspension. Call `B` the base input of `BH`. KH1–KH5
and KR hold as B16 reads them, with `B` in place of the input of `MRF`
there. A long text is a leaf, not a node (LLP 0159 B20 item 1), so KR
is not changed by it: a hint argument can be a string equal to a long
text of a tree, because strings have no identity in the walk.

**EH for `MRLH`.** The candidate transfer uses B14’s EH premises for `B`. The
long-text step of LLP 0159 B20 runs no authored code: the taint test
finds no entry, the Date test reads an own data field that holds a
string with `Date` unmodified, and `serializeLargeTextString` reads
only the counters and the host byte length
(`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`).
So it makes no hint, and the only hint calls under this request are
the calls `d(i,j)`.

**Overlap.** Each input of `MRF` is an input of `MRL` with `nT = 0`
(LLP 0159 B20). So `MRLH` contains `MRFH`, and for `nT = 0` the steps
below repeat B16.

**Proposed transfer.** The following cases adapt steps 1–8 of B14 to `MRLH`, with the
base facts of LLP 0159 B20 for `B` in addition to those of B16.

*Explanation.* The steps of B16 with these readings for the long-text
slots.

1. **Where each call runs.** The candidate transfer uses B16 step 1. The long-text step
   runs in the walk of the holder job of its slot (P4 of LLP 0159
   B20): in the root walk for holder 0, in the nested frame of a list
   for holder `L`, and in the retry of `q` for holder `q`, which is a
   later job. It calls `emitTextChunk` and `queueAtomicPair` only.
   With no tee these push one sentinel, one header and one content to
   the regular queue and do nothing else
   (`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`).
   So it makes no task, no ping, no flush and no scheduled work, and
   it does not change where a hint call runs. Each hint call still
   runs in the root task, with `currentRequest` set, while
   `hasPendingTask` holds, and no flush runs inside the root task.
2. **The hint step under the flag.** The candidate transfer uses B16 step 2. The
   long-text step makes no lookup, no dedupe entry and no ledger call,
   and it reads no `currentUnit` (LLP 0159 B20, ledger flag). So it
   creates no ledger state, and the tests of `completeLedgerWork` that
   a completion reaches are those of B16. The proposed preservation of `J` uses this case: the
   hint step reads no field that the long-text step writes, and the
   long-text step reads neither the key set nor the hint queue.
3. **The inventory.** The candidate transfer uses B16 step 3, with the text pairs added.
   The hint path reads and writes neither `nextChunkId` nor
   `pendingChunks`, reads neither `modelRoot` nor the row size, and
   pushes only to the hint queue (B13 step 3). The long-text step
   reads only its slot `c[k]`, the taint registry, the row size, the
   two counters and the host byte length of `ℓ` (LLP 0159 B20). The
   hint path writes none of these. So at each long-text visit of the
   root task the counters have the same values in the runs of `BH`
   and `B`, and the visit reserves the same ID `t`, adds the same two
   pending units and pushes the same pair at the same place of the
   regular queue. At the end of the root task the runs of `BH` and `B`
   have the same regular queue with its pairs, the same counters and
   the same other state of step 3 of B16. The run of `BH` also has
   `Hcert` in the hint queue and its keys in the key set.

   **Deferred pings and later jobs.** A pair has no task and no ping.
   So the deferred pings of step 3 of B16 are unchanged. No later job
   makes a hint (EH). Each later job of `BH` pushes the rows and pairs
   of the same job of `B`, with the IDs and units that the counters
   give at its start: the retry of a `q` with a long-text result
   pushes its pair in W4 before the row `q:"$t"`, and a nested list
   frame pushes the pairs of its list before the row at `L`.

   **Order and debt.** P4 of LLP 0159 B20 is a fact of push order in
   one job, and the hint path pushes nothing to the regular queue. The proposed P4 transfer requires each pair to precede its holder row in post-order through nested outline frames. The two units
   of each pair are in the debt of LLP 0159 B20 from its push to the
   flush that writes it. The proposed transfer would retain `AT`, the lifetime pending count with `2 nT` added, and the other LLP 0159 B20 base obligations for `BH`. The hints add no ID, no pending unit, no
   import row, no regular row and no pair.
4. **Framing.** The proposed transfer uses B16 step 4. A text pair is a regular entry
   with the hex ID `t`, a colon, the length tag `T`, the hex length
   `Lℓ`, a comma and then exactly `Lℓ` bytes (LLP 0159 B20). A hint
   row registers on no chunk, so it changes no chunk `t` and no group.
5. **The initial queue, later batches, pressure and close.** The candidate transfer uses B16 step 5, with these readings for the pairs.
   - **No hint inside a pair.** The hint loop and the regular loop are
     different loops of a flush, and a pair is wholly in the regular
     queue. In the regular loop a pair is one step: the loop writes
     the header and then the content, and tests the write result
     only after the content
     (`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`,
     lines 8154–8180). So a false write in the regular loop falls
     before the sentinel or after the content.
   - **Pressure.** After a false write each later loop of the same
     flush still submits at most one entry (B14 step 5). When the
     regular loop of such a flush meets a sentinel, its one entry is
     the whole pair. After a hint stop the rest of the hint queue is
     written by a later flush, before the regular rows of that flush.
     So a hint row can come before or after a whole pair, and a pair
     can be the first regular entry after a hint stop, but no hint row
     falls between a header and its content.
   - **Priority.** Under the accepting writable, or under the byte
     bound of B14 step 5, which counts only import and hint rows, the
     client dispatches every hint before it reads a regular row, each
     pair included.
   - **Close after a hint stop.** The close test reads `pendingChunks`,
     which counts the two units of each pair (step 3). So when it is 0
     at a flush end, every pair is written, in addition to the facts of
     B16 step 5, and EOF follows every row and every pair.
6. **Erasure with an empty successor.** The proposed transfer uses B16 step 6. Remove
   the hint rows from the accepted bytes. No hint row is inside a pair
   (step 5), so each pair stays adjacent in `w0`, and `w0` has the
   regular entries in push order. The certificate of `B` uses P1–P4
   of LLP 0159 B19 and B20 in addition to the facts of B16 step 6, all
   facts of push order that every flush cut keeps (LLP 0135 B5).
   `Lℓ ≥ 1024`, so a pair is never an empty length row, and the empty
   length rows of `w0` are those of B16 step 6.
7. **The observation.** The proposed transfer uses B16 step 7, with the leaf rule of
   LLP 0159 B20: the proposed comparison uses the certified observation of `B`, LLP 0159 B7 with the additions of its B12–B14,
   B17, B19 and B20.
8. **The dispatch list.** The proposed correspondence uses B16 step 8 to match one dispatch per entry in certificate order.

**Disjointness.** The disjointness case uses B16 as a proposed comparison. In addition, the
long-text step reads no state that the hint path writes (step 3), and
the hint path reads none that the long-text step writes: the counters,
the regular queue and the row size. With no tee, the tee pair counter
that `queueAtomicPair` advances is read by no step of this request
(LLP 0159 B20).

**Host effects and decoded convergence.** As in B16, this section makes no claim about
what a host does with a dispatch.
[LLP 0162](0162-flight-final-tree-lift.explainer.md) B26 proposes carrying
`MRLH` to the final tree for the container, through `ST-F` with the
text chunks added, and puts the hint-free inputs of `MRL` in its set
`D`.

**Limits.**

- **Inputs outside `MRL`.** As in the list beyond B20 of LLP 0159.
  B18 reads this section for `undefined` of `MRU` of LLP 0159 B21.
- **Other hint sites.** As in the limits of B16.
- **The other limits of B14.**

### B18: Hints before the first suspension with `undefined` slots

Prose-only. B16 and B17 read `MRF` and `MRL` only. This section reads
B17 for the class `MRU` of LLP 0159 B21, whose trees can hold
`undefined` at every own slot: a field of `R`, the value at a record
key, an array index, a Map key, a Map value, a Set member and the
whole result of a Promise. It is a source explanation for every
finite number of fields, calls, nodes, long texts and `undefined`
slots. No model checks it.

Match the undefined observation at its declared slot kind. In
particular R-087 applies at the plain-record holder. The array,
collection and whole Promise-result cases use the corresponding
observations of LLP 0159 B21.

**The class `MRUH`.** Let `B` be an input of `MRU` of LLP 0159 B21,
with the premises of that section. An input `BH` of `MRUH` is `B` with
the hint programs of B16: the generator `gi` of each iterator field of
the base input `B0` can make the calls `d(i,1), …, d(i,ki)`, `ki ≥ 0`,
before its first suspension. Call `B` the base input of `BH`. KH1–KH5
and KR hold as B17 reads them, with `B` in place of the input of `MRL`
there. `undefined` is a leaf, not a node (LLP 0159 B21 item 1). KR
restricts only the nodes of the trees, so `undefined` does not change
it.

**EH for `MRUH`.** The candidate transfer uses B14’s EH premises for `B`. The
`undefined` step of LLP 0159 B21 runs no authored code. The value is
not an object, so the `toJSON` test of `resolveModel` stops at its
`typeof` conjunct, before it reads `value.toJSON`. The test runs, but
it reads no property of the value
(`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`),
and there is no tee. `renderModel` adds the length of the key to the
row size
(`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`).
`renderModelDestructive` writes the task model and returns the marker
by the `undefined` branch
(`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5283@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4079@f732f2ad70f3`).
The retry of a `q` whose whole result is `undefined` takes the same
branch and queues the row `q:"$undefined"`
(`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`).
So the step makes no hint, and the only hint calls under this request
are the calls `d(i,j)`.

**Overlap.** Each input of `MRL` is an input of `MRU` with no
`undefined` slot (LLP 0159 B21). So `MRUH` contains `MRLH` and
`MRFH`, and for those inputs the steps below repeat B17 and B16.

**Proposed transfer.** The following cases adapt steps 1–8 of B14 to `MRUH`, with the
base facts of LLP 0159 B21 for `B` in addition to those of B16 and
B17.

*Explanation.* The steps of B17 with these readings for the `undefined`
slots.

1. **Where each call runs.** The candidate transfer uses B17 step 1. The `undefined` step
   runs in the walk of the holder job of its slot: in the root walk for
   holder 0, in the nested frame of a list for holder `L`, and in the
   retry of `q` for holder `q`, which is a later job. Beyond the walk
   functions it calls only `serializeUndefined`, which returns a
   constant. So it makes no
   task, no ping, no flush and no scheduled work, and it does not
   change where a hint call runs. Each hint call still runs in the
   root task, with `currentRequest` set, while `hasPendingTask` holds,
   and no flush runs inside the root task.
2. **The hint step under the flag.** The candidate transfer uses B17 step 2. The
   `undefined` step makes no lookup, no dedupe entry and no ledger
   call, and it reads no `currentUnit` (LLP 0159 B21, ledger flag). So
   it creates no ledger state, and the tests of `completeLedgerWork`
   that a completion reaches are those of B16. The proposed preservation of `J` uses this case:
   the hint step reads no field that the `undefined` step writes, and
   the `undefined` step reads neither the key set nor the hint queue.
3. **The inventory.** The candidate transfer uses B17 step 3, with the `undefined` slots
   added. The `undefined` step reads only its slot `c[k]` and the
   length of `k`. The slot is an own data slot (LLP 0159 B21 item 3),
   so the read runs no getter. The step writes only the task model,
   the row size and slot `k` of the fresh copy that `resolveModel`
   builds for the holder row
   (`Source packages/react-server/src/ReactFlightServer.js:3657@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`).
   The hint path reads and writes none of these: it reads neither
   `modelRoot`, the row size nor `currentUnit` (B13 step 3), it reads
   the abortable set only for its size and pushes only to the hint
   queue (2140), and no hint argument reaches the copy, which no
   authored code can reach. So at each `undefined` visit of the root
   task the runs of `BH` and `B` write `"$undefined"` at the same slot
   of the same holder row. The step adds no ID, no pending unit, no
   row and no pair. So at the end of the root task the runs of `BH`
   and `B` have the regular queue, the pairs, the counters and the
   other state of step 3 of B17. The run of `BH` also has `Hcert` in
   the hint queue and its keys in the key set.

   **Deferred pings and later jobs.** An `undefined` slot has no task
   and no ping, so the deferred pings of B16 step 3 are unchanged. No
   later job makes a hint (EH). Each later job of `BH` pushes the rows
   and pairs of the same job of `B`: the retry of a `q` whose whole
   result is `undefined` pushes the row `q:"$undefined"`, and the
   retry of a `q` with `undefined` slots pushes its row with the marker
   at those slots.

   **Order and debt.** `undefined` is in none of the sets `P`, `B` and
   `L` of the LLP 0107 charge table, and it adds no term to the debt
   (LLP 0159 B21). So P1–P4 of LLP 0159 B19 and B20, the bound `AT` and
   the lifetime pending count of LLP 0159 B20 are candidate preservation obligations for `BH`. The hints add no ID, no pending unit, no import row,
   no regular row and no pair.
4. **Framing.** The proposed transfer uses B17 step 4. The marker is a JSON string in
   the row of its holder, so it adds no row kind and no length tag. The
   row `q:"$undefined"` is an untagged model row with a hex ID and a
   colon (LLP 0159 B21). A hint row registers on no chunk, so it
   changes no chunk `q` and no group.
5. **The initial queue, later batches, pressure and close.** The candidate transfer uses B17 step 5. The `undefined` step adds no entry to a queue and no
   pending unit. So the pressure facts, the priority facts and the
   close facts are those of B17.
6. **Erasure with an empty successor.** The proposed transfer uses B17 step 6. The
   `undefined` step adds no row, so `w0` has the regular entries of
   B17 step 6 in push order, with the same pairs and the same empty
   length rows. The certificate of `B` uses the facts of B17 step 6
   with the publication facts of LLP 0159 B21, which are facts of push
   order that every flush cut keeps (LLP 0135 B5).
7. **The observation.** The proposed transfer uses B17 step 7, with the leaf rule of
   LLP 0159 B21: the proposed comparison uses the certified observation of `B`, LLP 0159 B7 with the additions of its B12–B14,
   B17 and B19–B21. R-087 applies only to own enumerable string-keyed
   `undefined` fields of plain records. The client deletes such a
   field in the parse of its holder row
   (`Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`),
   and a hint row reads, writes and registers on no chunk. These parse cases explain the proposed correspondence of field deletions between `BH` and its re-split.
8. **The dispatch list.** The proposed correspondence uses B16 step 8 to match one dispatch per entry in certificate order.

**Disjointness.** The disjointness case uses B17 as a proposed comparison. In addition, the
`undefined` step reads no state that the hint path writes (step 3),
and the hint path reads none that the `undefined` step writes: the
task model, the row size and the slots of the copy.

**Host effects and decoded convergence.** As in B16, this section makes no claim about
what a host does with a dispatch.
[LLP 0162](0162-flight-final-tree-lift.explainer.md) B27 proposes carrying
`MRUH` to the final tree for the container, through `ST-F` with the
`undefined` slots read, and puts the hint-free inputs of `MRU` in its
set `D`.

**Limits.**

- **Inputs outside `MRU`.** As in the list beyond B21 of LLP 0159. An
  array hole is first: it needs an observation rule for holes. B19
  reads this section for the special numbers of `MRS` of LLP 0159 B22.
- **Other hint sites.** As in the limits of B16.
- **The other limits of B14.**

### B19: Hints before the first suspension with special numbers

Prose-only. B16–B18 read `MRF`, `MRL` and `MRU` only. This section
reads B18 for the class `MRS` of LLP 0159 B22, whose trees can hold
the special numbers negative zero, `NaN`, `Infinity` and `-Infinity`
at every value position: a field of `R`, the value at a record key, an
array index, a Map value and the whole result of a Promise. In `MRS`
a special number is never a Map key or a Set member. B20 reads the
class `MRK`, where `NaN` and the infinities can be. It is a source explanation of a proposed extension to arbitrary finite number of fields, calls, nodes, long texts,
`undefined` slots and special numbers. No model checks it.

The proposed value comparison uses SameValue, which distinguishes
`-0` from `0` and matches `NaN` to itself.

**The class `MRSH`.** Let `B` be an input of `MRS` of LLP 0159 B22,
with the premises of that section. An input `BH` of `MRSH` is `B` with
the hint programs of B16: the generator `gi` of each iterator field of
the base input `B0` can make the calls `d(i,1), …, d(i,ki)`, `ki ≥ 0`,
before its first suspension. Call `B` the base input of `BH`. KH1–KH5
and KR hold as B18 reads them, with `B` in place of the input of `MRU`
there. A special number is a leaf, not a node (LLP 0159 B22 item 1).
KR restricts only the nodes of the trees, so the special numbers do
not change it.

**EH for `MRSH`.** The candidate transfer uses B14’s EH premises for `B`. The
special-number step of LLP 0159 B22 runs no authored code. The value
is not an object, so the `toJSON` test of `resolveModel` stops at its
`typeof` conjunct, before it reads `value.toJSON`. The test runs, but
it reads no property of the value
(`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`),
and there is no tee. `renderModel` adds the length of the key to the
row size
(`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`).
`renderModelDestructive` writes the task model and returns the marker
by the number branch and `serializeNumber`
(`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5278@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`).
That function calls `Number.isFinite`, which is unmodified (LLP 0159
B19 item 5), and compares the value with `0` and the global
`Infinity`, which the language fixes (LLP 0159 B22 item 4). The retry
of a `q` whose whole result is a special number takes the same branch
and queues the row `q:"$-0"`, `q:"$Infinity"`, `q:"$-Infinity"` or
`q:"$NaN"`
(`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`).
So the step makes no hint, and the only hint calls under this request
are the calls `d(i,j)`.

**Overlap.** Each input of `MRU` is an input of `MRS` with no special
number (LLP 0159 B22). So `MRSH` contains `MRUH`, `MRLH` and `MRFH`,
and for those inputs the steps below repeat B18, B17 and B16.

**Proposed transfer.** The following cases adapt steps 1–8 of B14 to `MRSH`, with the
base facts of LLP 0159 B22 for `B` in addition to those of B16–B18.

*Explanation.* The steps of B18 with these readings for the special
numbers.

1. **Where each call runs.** The candidate transfer uses B18 step 1. The special-number
   step runs in the walk of the holder job of its slot: in the root
   walk for holder 0, in the nested frame of a list for holder `L`, and
   in the retry of `q` for holder `q`, which is a later job. Beyond the
   walk functions it calls only `serializeNumber`, which calls the
   built-in `Number.isFinite` and returns a constant string. So it
   makes no task, no ping, no flush and no scheduled work, and it does
   not change where a hint call runs. Each hint call still runs in the
   root task, with `currentRequest` set, while `hasPendingTask` holds,
   and no flush runs inside the root task.
2. **The hint step under the flag.** The candidate transfer uses B18 step 2. The
   special-number step makes no lookup, no dedupe entry and no ledger
   call, and it reads no `currentUnit` (LLP 0159 B22, ledger flag). So
   it creates no ledger state, and the tests of `completeLedgerWork`
   that a completion reaches are those of B16. The proposed preservation of `J` uses this case:
   the hint step reads no field that the special-number step writes,
   and the special-number step reads neither the key set nor the hint
   queue.
3. **The inventory.** The candidate transfer uses B18 step 3, with the special numbers
   added. The special-number step reads only its slot `c[k]` and the
   length of `k`. The slot is an own data slot (LLP 0159 B22 item 3),
   so the read runs no getter. The step writes only the task model,
   the row size and slot `k` of the fresh copy that `resolveModel`
   builds for the holder row
   (`Source packages/react-server/src/ReactFlightServer.js:3657@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`).
   The hint path reads and writes none of these (B18 step 3). So at
   each special-number visit of the root task the runs of `BH` and `B`
   write the same marker at the same slot of the same holder row. The
   step adds no ID, no pending unit, no row and no pair. So at the end
   of the root task the runs of `BH` and `B` have the regular queue,
   the pairs, the counters and the other state of step 3 of B18. The
   run of `BH` also has `Hcert` in the hint queue and its keys in the
   key set.

   **Deferred pings and later jobs.** A special number has no task and
   no ping, so the deferred pings of B16 step 3 are unchanged. No later
   job makes a hint (EH). Each later job of `BH` pushes the rows and
   pairs of the same job of `B`: the retry of a `q` whose whole result
   is a special number pushes its one model row, and the retry of a
   `q` with special-number slots pushes its row with the markers at
   those slots.

   **Order and debt.** A special number is in none of the sets `P`,
   `B` and `L` of the LLP 0107 charge table, and it adds no term to the
   debt (LLP 0159 B22). So P1–P4 of LLP 0159 B19 and B20, the bound
   `AT` and the lifetime pending count of LLP 0159 B20 are candidate preservation obligations for `BH`. The hints add no ID, no pending unit, no
   import row, no regular row and no pair.
4. **Framing.** The proposed transfer uses B18 step 4. The marker is a JSON string in
   the row of its holder, so it adds no row kind and no length tag. The
   row at a `q` whose whole result is a special number is an untagged
   model row with a hex ID and a colon (LLP 0159 B22). A hint row
   registers on no chunk, so it changes no chunk `q` and no group.
5. **The initial queue, later batches, pressure and close.** The candidate transfer uses B18 step 5. The special-number step adds no entry to a queue and
   no pending unit. So the pressure facts, the priority facts and the
   close facts are those of B18.
6. **Erasure with an empty successor.** The proposed transfer uses B18 step 6. The
   special-number step adds no row, so `w0` has the regular entries of
   B18 step 6 in push order, with the same pairs and the same empty
   length rows. The certificate of `B` uses the facts of B18 step 6
   with the publication facts of LLP 0159 B22, which are facts of push
   order that every flush cut keeps (LLP 0135 B5).
7. **The observation.** The proposed transfer uses B18 step 7, with the leaf rule of
   LLP 0159 B22: the proposed comparison uses the certified observation of `B`, LLP 0159 B7 with the additions of its B12–B14,
   B17 and B19–B22, with SameValue for each special number. The client
   decodes each marker by its case in the parse of its holder row and
   writes the number back
   (`Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`),
   and a hint row reads, writes and registers on no chunk. These parse cases explain the proposed correspondence of decoded special numbers at each slot in `BH` and its re-split.
8. **The dispatch list.** The proposed correspondence uses B16 step 8 to match one dispatch per entry in certificate order.

**Disjointness.** The disjointness case uses B18 as a proposed comparison. In addition, the
special-number step reads no state that the hint path writes (step 3),
and the hint path reads none that the special-number step writes: the
task model, the row size and the slots of the copy.

**Host effects and decoded convergence.** As in B16, this section makes no claim about
what a host does with a dispatch.
[LLP 0162](0162-flight-final-tree-lift.explainer.md) B28 proposes carrying
`MRSH` to the final tree for the container, through `ST-F` with the
special numbers read, and puts the hint-free inputs of `MRS` in its
set `D`.

**Limits.**

- **Inputs outside `MRS`.** As in the list beyond B22 of LLP 0159. B20
  reads `NaN` and the infinities as Map keys and Set members
  (`MRKH`), B21 reads BigInt values (`MRIH`), and B22 reads BigInt
  keys and members (`MRGH`). An array hole stays outside.
- **Other hint sites.** As in the limits of B16.
- **The other limits of B14.**

### B20: Hints before the first suspension with special-number keys and members

Prose-only. B19 reads `MRS` only. This section reads B19 for the class
`MRK` of LLP 0159 B23, whose Maps can have the keys `NaN`, `Infinity`
and `-Infinity`, and whose Sets can have these members. No key and no
member is negative zero (LLP 0159 B23 item 2). It is a source explanation of a proposed extension to arbitrary finite number of fields, calls, nodes and leaves. No
model checks it.

Use the actual native Map and Set inventories. The special-number
keys and members here are already values in those inventories, after
native collection normalization.

**The class `MRKH`.** Let `B` be an input of `MRK` of LLP 0159 B23,
with the premises of that section. An input `BH` of `MRKH` is `B` with
the hint programs of B16, as in B19. KH1–KH5 and KR hold as B19 reads
them, with `B` in place of the input of `MRS` there. A key or a member
that is a special number is a leaf, not a node, so KR does not change.

**EH for `MRKH`.** EH holds as B19 reads it. At a key or a member the
walk takes the same special-number step: the `toJSON` test stops at
its `typeof` conjunct, and the number branch calls `serializeNumber`
(`Source packages/react-server/src/ReactFlightServer.js:5278@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`),
with the built-ins of LLP 0159 B19 item 5. `Array.from` of the Map or
Set uses the unmodified built-ins of LLP 0159 B13 item 4. So the step
runs no authored code and makes no hint.

**Overlap.** Each input of `MRS` is an input of `MRK` with no
special-number key or member. So `MRKH` contains `MRSH`, and for those
inputs the steps below repeat B19.

**Proposed transfer.** The following cases adapt steps 1–8 of B14 to `MRKH`, with the
base facts of LLP 0159 B23 for `B` in addition to those of B16–B19.

*Explanation.* The steps of B19, with these readings at the keys and
members.

1. **Where each call runs.** The step at a key or a member runs in the
   walk of the list `E`, in the nested frame of `L` inside the holder
   job of the collection. It makes no task, ping, flush or scheduled
   work, so each hint call still runs in the root task.
2. **The hint step under the flag.** As in B19 step 2. The step makes
   no lookup, dedupe entry or ledger call.
3. **The inventory.** The step reads only its slot, index 0 of a pair
   or an index of `E`, and the length of the index key. Both are own
   data elements of fresh arrays that `Array.from` and the Map iterator
   made. It writes only the task model, the row size and that slot of
   the copy of the row at `L`. So the runs of `BH` and `B` write the
   same marker at the same slot of the same row at `L`, and the step
   adds no ID, pending unit, row or pair.
4. **Framing.** The marker is a JSON string in the row at `L`, so it
   adds no row kind and no length tag.
5. **The initial queue, later batches, pressure and close.** As in B19
   step 5.
6. **Erasure with an empty successor.** As in B19 step 6, with the
   publication facts of LLP 0159 B23.
7. **The observation.** The proposed comparison assigns completed runs of `BH` the certified observation of `B`, LLP 0159 B7 with the additions of its B12–B14,
   B17 and B19–B23, with each special-number key and member compared
   by SameValue and each collection in the authored order and size. Because a hint row reads, writes and registers on no chunk, the proposed re-split comparison would match the collections constructed by the two runs.
8. **The dispatch list.** The proposed correspondence uses B16 step 8 to match one dispatch per entry in certificate order.

**Disjointness.** The disjointness case uses B19 as a proposed comparison. The hint path reads
and writes no list `E`, pair or row at `L`.

**Host effects and decoded convergence.** As in B16, this section makes no claim about
what a host does with a dispatch.
[LLP 0162](0162-flight-final-tree-lift.explainer.md) B29 proposes carrying
`MRKH` to the final tree for the container, and puts the hint-free
inputs of `MRK` in its set `D`.

**Limits.**

- **Inputs outside `MRK`.** As in the list beyond B23 of LLP 0159. B21
  reads BigInt values (`MRIH`), and B22 reads BigInt keys and members
  (`MRGH`). An array hole stays outside.
- **Other hint sites.** As in the limits of B16.
- **The other limits of B14.**

### B21: Hints before the first suspension with BigInt values

Prose-only. B19 and B20 read `MRS` and `MRK` only. This section reads
B20 for the class `MRI` of LLP 0159 B24, whose trees can also hold
BigInt values at every value position: a field of `R`, the value at a
record key, an array index, a Map value and the whole result of a
Promise. A BigInt is never a Map key or a Set member. It is a source
explanation for every finite number of fields, calls, nodes and
leaves. No model checks it.

BigInt comparison is by the decoded value at its own holder. The
BigInt decimal text is inline in that holder, while its length can
affect the byte premise for priority.

**The class `MRIH`.** Let `B` be an input of `MRI` of LLP 0159 B24,
with the premises of that section. An input `BH` of `MRIH` is `B` with
the hint programs of B16, as in B19. KH1–KH5 and KR hold as B20 reads
them, with `B` in place of the input of `MRK` there. A BigInt is a
leaf, not a node (LLP 0159 B24 item 1), so KR does not change.

**EH for `MRIH`.** EH holds as B20 reads it. The BigInt step of
LLP 0159 B24 runs no authored code. The value is not an object, so the
`toJSON` test of `resolveModel` stops at its `typeof` conjunct, before
it reads `value.toJSON`
(`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`).
`renderModel` adds the length of the key to the row size
(`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`).
`renderModelDestructive` writes the task model and takes the BigInt
branch, which runs the taint test when the flag is on and returns the
marker of `serializeBigInt`
(`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5377@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4095@f732f2ad70f3`).
The taint test finds no entry, and `toString` is the unmodified
`BigInt.prototype.toString` (LLP 0159 B24 item 4). The retry of a `q`
whose whole result is a BigInt takes the same branch and queues the row
`q:"$n…"`
(`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`).
So the step makes no hint, and the only hint calls under this request
are the calls `d(i,j)`.

**Overlap.** Each input of `MRK` is an input of `MRI` with no BigInt
(LLP 0159 B24). So `MRIH` contains `MRKH`, and for those inputs the
steps below repeat B20.

**Proposed transfer.** The following cases adapt steps 1–8 of B14 to `MRIH`, with the
base facts of LLP 0159 B24 for `B` in addition to those of B16–B20.

*Explanation.* The steps of B20, with these readings for the BigInt values.

1. **Where each call runs.** The BigInt step runs in the walk of the
   holder job of its slot: in the root walk for holder 0, in the nested
   frame of a list for holder `L`, and in the retry of `q` for holder
   `q`, which is a later job. Beyond the walk functions it calls only
   the taint test and `serializeBigInt`, which reads the built-in
   `toString` and returns a string. So it makes no task, no ping, no
   flush and no scheduled work, and each hint call still runs in the
   root task, with `currentRequest` set, while `hasPendingTask` holds,
   and no flush runs inside the root task.
2. **The hint step under the flag.** As in B19 step 2. The BigInt step
   makes no lookup, no dedupe entry and no ledger call, and it reads no
   `currentUnit`. The hint step reads no field that the BigInt step
   writes, and the BigInt step reads neither the key set nor the hint
   queue. The taint test reads only the taint registry, which the hint
   path does not write.
3. **The inventory.** The BigInt step reads only its slot `c[k]`, the
   length of `k` and, with the flag on, the taint registry. The slot is
   an own data slot (LLP 0159 B24 item 3), so the read runs no getter.
   The step writes only the task model, the row size and slot `k` of
   the fresh copy that `resolveModel` builds for the holder row
   (`Source packages/react-server/src/ReactFlightServer.js:3657@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`).
   So at each BigInt visit of the root task the runs of `BH` and `B`
   write the same marker at the same slot of the same holder row. The
   step adds no ID, no pending unit, no row and no pair. Each later job
   of `BH` pushes the rows and pairs of the same job of `B`. A BigInt
   is in none of the sets `P`, `B` and `L` of the LLP 0107 charge table
   and adds no term to the debt (LLP 0159 B24). So P1–P4 of LLP 0159
   B19 and B20, the bound `AT` and the lifetime pending count of
   LLP 0159 B20 are preservation obligations for `BH`.
4. **Framing.** The marker is a JSON string with no escape in the row
   of its holder, so it adds no row kind, no length tag and no line
   feed (LLP 0159 B24 fact 4). The row at a `q` whose whole result is a
   BigInt is an untagged model row with a hex ID and a colon.
5. **The initial queue, later batches, pressure and close.** As in B19
   step 5. The BigInt step adds no entry to a queue and no pending unit.
6. **Erasure with an empty successor.** As in B19 step 6, with the
   publication facts of LLP 0159 B24.
7. **The observation.** The proposed comparison assigns completed runs of `BH` the certified observation of `B`, LLP 0159 B7 with the additions of its B12–B14,
   B17 and B19–B24, with SameValue for each BigInt. The client decodes
   each marker by case `n` in the parse of its holder row
   (`Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`),
   and a hint row reads, writes and registers on no chunk. These parse cases motivate the proposed comparison of BigInt values at corresponding slots in the two runs.
8. **The dispatch list.** The proposed correspondence uses B16 step 8 to match one dispatch per entry in certificate order.

**Disjointness.** The disjointness case uses B20 as a proposed comparison. In addition, the
BigInt step reads no state that the hint path writes (step 3), and the
hint path reads none that the BigInt step writes: the task model, the
row size and the slots of the copy.

**Host effects and decoded convergence.** As in B16, this section makes no claim about
what a host does with a dispatch.
[LLP 0162](0162-flight-final-tree-lift.explainer.md) B31 proposes carrying
`MRIH` to the final tree for the container, and puts the hint-free
inputs of `MRI` in its set `D`.

**Limits.**

- **Inputs outside `MRI`.** As in the list beyond B24 of LLP 0159. B22
  reads BigInt Map keys and Set members (`MRGH`). An array hole stays
  outside.
- **Other hint sites.** As in the limits of B16.
- **The other limits of B14.**

### B22: Hints before the first suspension with BigInt keys and members

Prose-only. B21 reads `MRI` only. This section reads B20 and B21 for
the class `MRG` of LLP 0159 B25, whose Maps can also have BigInt keys
and whose Sets can also have BigInt members. It is a source explanation of a proposed extension to arbitrary finite number of fields, calls, nodes and leaves. No
model checks it.

The key and member transfer also needs collection order and size, as
in B20. Equal-looking number and BigInt keys remain different keys.

**The class `MRGH`.** Let `B` be an input of `MRG` of LLP 0159 B25,
with the premises of that section. An input `BH` of `MRGH` is `B` with
the hint programs of B16, as in B21. KH1–KH5 and KR hold as B21 reads
them, with `B` in place of the input of `MRI` there. A BigInt key or
member is a leaf, not a node, so KR does not change.

**EH for `MRGH`.** The proposed transfer uses the B21 reading of EH. `Array.from` of the Map or
Set uses the unmodified built-ins of LLP 0159 B13 item 4. At a key or a
member the walk takes the BigInt step of B21: the `toJSON` test stops
at its `typeof` conjunct
(`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`),
and the BigInt branch runs the taint test when the flag is on and
returns the marker of `serializeBigInt`
(`Source packages/react-server/src/ReactFlightServer.js:5377@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4095@f732f2ad70f3`),
with the built-in `toString` of LLP 0159 B24 item 4. So the step runs
no authored code and makes no hint.

**Overlap.** Each input of `MRI` is an input of `MRG` with no BigInt
key or member. So `MRGH` contains `MRIH`, and for those inputs the
steps below repeat B21.

**Proposed transfer.** The following cases adapt steps 1–8 of B14 to `MRGH`, with the
base facts of LLP 0159 B25 for `B` in addition to those of B16–B21.

*Explanation.* The steps of B21, with the readings of B20 at the keys and
members.

1. **Where each call runs.** The step at a key or a member runs in the
   walk of the list `E`, in the nested frame of `L` inside the holder
   job of the collection. It makes no task, ping, flush or scheduled
   work, so each hint call still runs in the root task.
2. **The hint step under the flag.** As in B21 step 2. The step makes
   no lookup, dedupe entry or ledger call. The taint test reads only
   the taint registry, which the hint path does not write.
3. **The inventory.** The step reads only its slot, index 0 of a pair
   or an index of `E`, the length of the index key and, with the flag
   on, the taint registry. The slot is an own data element of a fresh
   array that `Array.from` and the Map iterator made
   (`Source packages/react-server/src/ReactFlightServer.js:4346@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4371@f732f2ad70f3`).
   It writes only the task model, the row size and that slot of the
   copy of the row at `L`
   (`Source packages/react-server/src/ReactFlightServer.js:3660@f732f2ad70f3`).
   So the runs of `BH` and `B` write the same marker at the same slot
   of the same row at `L`, and the step adds no ID, pending unit, row
   or pair.
4. **Framing.** The marker is a JSON string with no escape in the row
   at `L`, so it adds no row kind, no length tag and no line feed
   (LLP 0159 B24 fact 4).
5. **The initial queue, later batches, pressure and close.** As in B21
   step 5.
6. **Erasure with an empty successor.** As in B21 step 6, with the
   publication facts of LLP 0159 B25.
7. **The observation.** The proposed comparison assigns completed runs of `BH` the certified observation of `B`, LLP 0159 B7 with the additions of its B12–B14,
   B17 and B19–B25, with each BigInt key and member compared by
   SameValue and each collection in the authored order and size. A
   hint row reads, writes and registers on no chunk, which is the source basis for the proposed preservation of collections
   under re-splitting.
8. **The dispatch list.** The proposed correspondence uses B16 step 8 to match one dispatch per entry in certificate order.

**Disjointness.** The disjointness of B20 and B21 holds. The hint path
reads and writes no list `E`, pair or row at `L`, and the BigInt step
at a key or a member reads no state that the hint path writes.

**Host effects and decoded convergence.** As in B16, this section makes no claim about
what a host does with a dispatch.
[LLP 0162](0162-flight-final-tree-lift.explainer.md) B32 carries
`MRGH` to the final tree for the container, and puts the hint-free
inputs of `MRG` in its set `D`.

**Limits.**

- **Inputs outside `MRG`.** As in the list beyond B25 of LLP 0159. An
  array hole stays outside. B23 reads valid Date values (`MRDH`),
  B24 invalid Date values (`MRDNH`), and B25 shared valid Dates
  (`MRDSH`).
- **Other hint sites.** As in the limits of B16.
- **The other limits of B14.**

### B23: Hints before the first suspension with valid Date values

Prose-only. `MRDH` is an input `B` of LLP 0159 B26 (`MRD`) with the
hint programs of B16 under B22's KH1–KH5 and KR. KR also applies to
the new Date objects. Take DS of LLP 0159 B26 for both producer runs.
The Date walks use only unchanged built-ins, read the own slot and
time value, and may read the taint registry and dedupe table as in
LLP 0159 B26. They do not call authored code, run a hint, reserve a
task, or get a dedupe entry. These visits motivate the proposed EH transfer.

The eight steps of B14 extend from B22 as follows. In the root job,
a Date visit is inline, including visits of synchronous list frames.
It changes the task model, the resolved slot and the size counter as
in LLP 0159 B26, none of which the hint path reads or changes. The
Date step reads no hint key, queue or dispatch state. The ledger flag
does not add a reference or change the creator. After the root job,
the same Promise reactions and retries run, including the terminal
Date retry. The hint calls stay before first suspension. Under DS
the same logical holder positions get the same bytes, and the
corresponding inventories push the same main rows and pairs in the
same jobs for the matched job order. The Date adds neither a row nor
a pair nor pending debt. Pressure may change the cuts and flush
boundaries, so apply B22's queue and erasure argument to the actual
rows, including the empty-successor condition. This is an inventory
and re-split argument, not execution of an erased server schedule.

The proposed observation compares completed runs with LLP 0159 B26.
Hint models cannot enter the Date decoder (KH3), create a chunk, or
write a Date slot. The re-split keeps the same Date kind and epoch at
each corresponding position. The dispatch list is B16 step 8. LLP
0162 B47 carries only the container and does not equate hint host
effects. The limits beyond LLP 0159 B26 and B16 still apply.

### B24: Hints before the first suspension with invalid Date values

Prose-only. `MRDNH` is an input of LLP 0159 B27 (`MRDN`) with the
hint programs of B16 under B22's KH1–KH5 and KR, read as in B23. KR
also applies to the new invalid Dates. A nested invalid Date visit
calls only the built-in `toJSON` and then takes the `null` step of
LLP 0159 B19. A whole-result visit takes the terminal Date retry of
B23 with the marker `"$Dnull"`. Neither visit reads a hint key, queue
or dispatch state, calls authored code, runs a hint, reserves a task
or gets a dedupe entry. These visits motivate the proposed EH transfer and the eight-step
B14 correspondence as in B23.

The language facts of LLP 0159 B27 fix the bytes at each invalid
Date slot. So the byte inventory needs no DS for these slots. DS
still applies to the valid Dates of `MRD`. The corresponding
inventories push the same main rows and pairs in the same jobs for
the matched job order. An invalid Date adds neither a row nor a pair
nor pending debt. Apply B22's queue and erasure argument to the
actual rows, including the empty-successor condition. This is an
inventory and re-split argument, not execution of an erased server
schedule.

The proposed observation compares completed runs with LLP 0159 B27 under
DN. Hint models cannot enter the Date decoder (KH3), create a chunk,
or write a slot. LLP 0162 B48 carries only the container and does
not equate hint host effects. The limits of LLP 0159 B27 and B16
still apply.

### B25: Hints before the first suspension with shared valid Dates

Prose-only. `MRDSH` is an input of LLP 0159 B28 (`MRDS`) with the
hint programs of B16 under B22's KH1–KH5 and KR, read as in B23. KR
applies to each shared Date: no hint argument is such a Date or
reaches one. Each slot of a shared Date takes the step of B23 for a
Date at that slot. By LLP 0159 B28 no step gets or reads a dedupe
entry for the Date, so a visit of one slot does not change the step
at another slot, in the root job or in a later job. Thus EH extends
to these visits, and the eight steps of B14 extend as in B23.

Take DS per slot, as LLP 0159 B28 reads it. Under DS each logical
holder position gets the same bytes in the two producer runs. The
corresponding inventories push the same main rows and pairs in the
same jobs for the matched job order. A repeat of a Date adds neither
a row nor a pair nor pending debt. Apply B22's queue and erasure
argument to the actual rows, including the empty-successor condition.
This is an inventory and re-split argument, not execution of an
erased server schedule.

The proposed observation compares completed runs with LLP 0159 B28: Date
kind and epoch at each slot, with no identity observation. Hint
models cannot enter the Date decoder (KH3), create a chunk, or write
a Date slot. LLP 0162 B49 carries only the container and does not
equate hint host effects. The limits of LLP 0159 B28 and B16 still
apply.

### B26: Hints before the first suspension with shared nodes and Promises

Prose-only. `MRAMQXDH` is an input `B` of LLP 0159 B36 (`MRAMQXD`)
with the hint programs of B16 under B22's KH1–KH5 and KR, read as in
B23, and with DS per Date slot as B23 reads it. KR applies to each
shared record, array, Map, Set and Promise: no hint argument is such a
node or reaches one (LLP 0159 B19 item 6, LLP 0164 B1 item 4). It is
a source explanation of a proposed extension to arbitrary finite number of fields, calls,
nodes, Promises, positions and leaves. No model checks it. In this
section B34, B35 and B36 are sections of LLP 0159.

**Subclasses.** LLP 0159 B36 states that `MRAMXD` and `MRQXD` are
subclasses of `MRAMQXD`. LLP 0159 B35 states that `MRAD`, and `MRAX`,
`MRM` and `MRMX` with the leaves of `MRD`, are subsets of `MRAMXD`,
and `MRAMXD` is `MRAMX` with those leaves. B34 is the union of the
shared kinds of `MRA`, `MRAX`, `MRM` and `MRMX`. LLP 0164 B12 states
that `MRQ`, `MRQD` and `MRQX` are subclasses of `MRQXD`. So an input
of any of these classes with the hint programs of B16 under the
premises above is an input of `MRAMQXDH`, and B26 covers it with no
other premise. `MRDH` (B23) is the case with no shared node. `MRDSH`
(B25) and `MRDNH` (B24) are not covered by B26, because `MRAMQXD` has
each Date valid and at one slot.

**EH for `MRAMQXDH`.** By the first-home facts of LLP 0159 B36, each
authored slot is visited once, in the walk of its holder, at the first
visit of its parent. A later position returns a string and the walk
does not descend into it. So each step at a slot is the step of
`ρ(I)` at that slot, which B16–B23 admit. The steps of a later
position that bear on EH are listed here. The list is not exhaustive:
each other test of the visit is a test of the first visit of the same
node, which B36 admits. The listed steps are the `toJSON` test
(`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`),
the taint test (lines 4993–4994 of `ReactFlightServer.js`), the lookup
(`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`),
the `then` Get
(`Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`)
and one arm of B36: the plain hit arm
(`Source packages/react-server/src/ReactFlightServer.js:5057@f732f2ad70f3`),
the current-root arm
(`Source packages/react-server/src/ReactFlightServer.js:5043@f732f2ad70f3`)
or the reuse arm
(`Source packages/react-server/src/ReactFlightServer.js:5021@f732f2ad70f3`),
which returns the stored reference
(`Source packages/react-server/src/ReactFlightServer.js:5024@f732f2ad70f3`).
A shared record or array has no `then` (B36, LLP 0159 B19 item 6),
and a shared Promise reads the unmodified `Promise.prototype.then`
(LLP 0164 B1 item 3). The arms call only `resolveRunningUnit`,
which returns the unit that the retry set
(`Source packages/react-server/src/ReactFlightServer.js:1176@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7720@f732f2ad70f3`),
and `recordUnitReference`. So no step at a later position runs
authored code, makes a hint, makes a task, pings or schedules work,
which is the proposed EH preservation case under B22.

**Proposed transfer.** The following cases adapt steps 1–8 of B14 to `MRAMQXDH`, with
the base facts of LLP 0159 B36 for `B` in addition to those of
B16–B23.

*Explanation.* The steps of B23, with these readings.

1. **Where each call runs.** The calls `d(i,j)` run inside the first
   `next` of `gi`, at a field of `R`, in the root task (B16 step 1).
   By B36 each Promise retry, shared or not, runs after the root job,
   and each list retry is a nested frame of its holder job. A later
   position makes no task, ping, flush or scheduled work. The root
   task stays in the abortable set until its row is queued
   (`Source packages/react-server/src/ReactFlightServer.js:7822@f732f2ad70f3`),
   so `hasPendingTask` holds
   (`Source packages/react-server/src/ReactFlightServer.js:1125@f732f2ad70f3`)
   and `emitHint` queues one row for each new key
   (`Source packages/react-server/src/ReactFlightServer.js:2140@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:2145@f732f2ad70f3`,
   `Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:41@f732f2ad70f3`).
   No call runs after an `await`, so P-ALS of LLP 0144 B6 is not used.
2. **The hint step under the flag.** This step changes the reading of
   B16 step 2. B16 says that only an alias arm of the ordinary part of
   `B0` can create the ledger state. In `MRAMQXD` the later visits of
   B36 also call `recordUnitReference`. A call with an ID that is not
   the ID of its unit passes the own-row test
   (`Source packages/react-server/src/ReactFlightServer.js:1279@f732f2ad70f3`)
   and creates the state (lines 1282 and 1198–1203 of
   `ReactFlightServer.js`). For example, a kind S Promise with the
   holder 0 at two slots of a tree field before an iterator field in
   walk order creates it before the hint calls run. A later hint call
   then reaches `completeWork` (line 2149) and `completeLedgerWork`
   (`Source packages/react-server/src/ReactFlightServer.js:7941@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`).
   That call passes the first test (line 6103) and returns at the
   buffered test, because the declarations are `null`
   (`Source packages/react-server/src/ReactFlightServer.js:6106@f732f2ad70f3`).
   The only writers of the declarations are lines 5871 and 5912, in
   `ensureLedgerDeclared` and `ensureLedgerTotalDeclared`. They are
   reached only from `outlineLedgerData` (line 4944), from
   `serializeLedgerTotal` (lines 4952 and 6183) and from
   `emitLedgerDeltas` (line 6133, after the buffered test). The first
   two need authored ledger use, which B12 and EH exclude. So the
   declarations stay `null` also when a later visit has created the
   state, and a hint completion reads two fields and writes nothing.
   It does not read or change the dirty list, a dirty reference or a
   Set. A completion returns at the first or the second test (6103,
   6106). This replaces the corresponding sentence of B16 step 2.

   **The bridge.** Add the hint key set to the fields of J5, as in B16
   step 2. The hint step reads and writes no `currentUnit` and no unit
   (`Source packages/react-server/src/ReactFlightServer.js:5848@f732f2ad70f3`
   and the dispatcher above). A hint row has no holder and no creator,
   its ID field is empty (line 5854), and the client ignores its ID
   (`Source packages/react-client/src/ReactFlightClient.js:6013@f732f2ad70f3`).
   So the running unit at each later visit, and so each call
   `recordUnitReference(u, x)` of the B36 list, is the same in the
   runs of `BH` and `B`
   (`Source packages/react-server/src/ReactFlightServer.js:1275@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5022@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5054@f732f2ad70f3`).
   The dirty references of each unit are the B36 union in both runs:
   one reserved ID or a Set of reserved IDs, which can hold 0. The
   only difference between the runs is the read-only return of each
   hint completion. These cases explain the proposed preservation of `J`, with `J1`–`J6` read as in B36. The order of the dirty
   list and of a Set can differ between runs (B36), and no step reads
   it.
3. **The inventory: sequence, charge and debt.** The hint path reads
   and writes neither `nextChunkId` nor `pendingChunks`, makes no task,
   dedupe entry, path entry or `writtenSymbols` entry, and reads
   neither `modelRoot`, the row size nor `currentUnit` (B13 step 3,
   B16 step 3). The later visits of B36 read the dedupe map and
   `modelRoot`, and the hint path writes neither. So at the end of the
   root job the runs of `BH` and `B` have the same queues, counters,
   tasks, entries, units, dirty references and reactions: one path
   entry for each shared node at its first home, and `{q, $@q}` for
   each shared Promise. The run of `BH` also has `Hcert` in the hint
   queue, its keys in the key set, and possibly one more scheduled
   flush. The bound `AT = AR + nT ≤ 2^31 - 1` and the lifetime pending
   count of B36 are those of `B`. The hints add no ID, pending unit,
   import row, regular row or pair, and the hint loop debits no unit
   (`Source packages/react-server/src/ReactFlightServer.js:8065@f732f2ad70f3`).
   No later job makes a hint (EH), and a ping changes only when a
   batch runs (B16, Deferred pings). So each later job of `BH` pushes
   the rows and pairs of the same job of `B` for the matched job
   order, with the same IDs. This is an inventory claim, not a run of
   an erased server.
4. **Framing.** The rows of `MRAMQXD` are model rows, `T` pairs and
   Blob `o` pairs with a hex ID and a colon. Each reference (`$0:…`,
   `$H:…`, `$@q`) is a JSON string with no raw newline (B36, Order and
   FIFO). A hint row reads, writes and registers on no chunk (KH3, B13
   step 4). So it changes no chunk 0, Promise chunk, list chunk, Blob
   chunk, text chunk, alias placeholder, self patch or ready list.
5. **Queue, pressure and close.** As in B16 step 5. All of `Hcert` is
   queued in the root job, and no flush runs inside it. So under the
   accepting writable each hint precedes row 0, each list row, each
   row at `q` and each pair. At `pendingChunks = 0` every Promise
   task, one for each distinct Promise, every list task, handle and
   Blob task is done. A later position adds no task or listener, so
   the abort after a hint stop reaches no listener of a pending task,
   and EOF follows every row.
6. **Erasure and re-split with an empty successor.** Take a completed
   run of `BH`. By step 4 its accepted bytes are whole rows. Remove
   the hint rows; the rest is the regular word `w0`. By B36 the rows,
   IDs, creators and P1–P4 are those of `ρ(I)`, and only the text of
   each row that holds a later position changes, with no new length
   tag. So the empty length rows of `w0` are the empty Blob windows of
   `ρ(I)`, each with the model at `b` later in its block (B16 step 6).
   The long-text pairs and their one marker row are those of B17 under
   P4. The re-split of LLP 0143 B6 with the empty-successor item of
   B13 step 7 supplies the candidate argument for the actual rows. The transfer requires slices that concatenate to `w0` and match the order of regular-row completions in the run of `BH`. Under DS each Date slot
   has the same bytes in both producer runs. Re-split equality is a
   statement about `w0` and its slices, not the execution of an erased
   server schedule.
7. **Dependencies, root exposure and observation.** A hint dispatch
   changes no chunk (step 4), and by KH5 it runs no code of this
   response. So the parse sites of LLP 0161 B29 are unchanged: no hint
   adds a readiness edge into `q` or a lazy wrapper of `q`. The proposed transfer requires chunk 0 to be `INITIALIZED` at each
   eligible Promise-row parse, in both the actual and re-split client
   runs. It would preserve first-home slot values, self patches before
   chunk initialization, list readiness at each marker and revival of
   each `$@q` to its chunk for `q`. R-087 applies at plain-record fields only, as in B36.
   The observation the proposed transfer would preserve from `B` to completed runs of `BH` is the `MRD` observation, the node alias partition of LLP 0159
   B34 and the Promise alias partition of LLP 0164 B7, with DS for
   Dates, modulo the renaming of IDs. This is completed agreement
   only. Liveness and reachability stay apart, as in B36.
8. **The dispatch list.** As in B16 step 8: exactly `Hcert`, once
   each, in order.

**Disjointness.** The hint path reads the size of the abortable set
and the length of the pinged list, and writes the key set, the hint
queue and the flush flag. The work of B36 reads and writes the dedupe
map, `modelRoot`, the units and the ledger state, and reads neither
the key set nor the hint queue. In addition to the scheduling overlap,
a hint completion can read ledger state at 6103 and 6106. The
declaration premise in step 2 keeps that completion read-only.

**Host effects and decoded convergence.** As in B16, this section makes no claim about
what a host does with a dispatch. No LLP 0162 lift is given for
`MRAMQXD` or `MRAMQXDH`: the renderer identity reads stay undeclared,
and the lift stays deferred. No new observation and no ruling.

**Limits.**

- **Inputs outside `MRAMQXD`.** As in the list of LLP 0159 B36:
  cross-holder positions with a list holder, first homes in a Promise
  row, lists that can be `BLOCKED` at a first-home marker, shared
  Blobs, shared Promises as whole results, and the Dates of LLP 0159
  B27 and B28 and Date keys and members.
- **Other hint sites.** As in the limits of B16. A hint after a
  suspension needs P-ALS of LLP 0144 B6.
- **Authored ledger use.** It can write the declarations, so a hint
  completion can pass 6106 and run `emitLedgerDeltas`. The bridge of
  step 2 is then the first missing premise.

### B27: Development mixed roots `MD` and `MD-P`

Prose-only. B27 proposes carrying LLP 0126 B5–B9 over to a narrow
subclass of `M` with `k ≥ 2`. The source argument couples the main
controller to a separate development debug inventory. This depends
on the chosen build profile and the assumptions on diagnostics and
main service below.

**Inputs.** An input of `MD` or `MD-P` is an input `M` of B10 with
`k ≥ 2` fields that satisfy B1 items 1–5, with these restrictions:

1. **Ordinary part.** The ordinary part of B10 item 3 holds only
   LLP 0107 records, dense arrays, scalars, text and native binary
   leaves, which is the domain of LLP 0113 B1. It holds no Promise,
   Map, Set, Date, registry symbol, Blob, thenable or hint call. So
   there is no Promise retry and no collection outline. The leaves of
   LLP 0107 include every JS number, so `-0`, `NaN` and `±Infinity`,
   and also BigInt and `undefined`, with R-087 for own `undefined`
   record fields. So these values are already in `MD` and `MD-P` at
   each position where B27 admits an LLP 0107 leaf. Each is a
   primitive, so the development conversion check of server item 2
   skips it (it needs `typeof` `object`).
2. **No alias.** The walks visit each authored identity once. So no
   node is shared inside the ordinary part either. This is stricter
   than `M`.
3. **Returns.** No return `ri` is an array.
4. **`MD`.** The conditional development profile of LLP 0126 B5
   item 1, with profiling and ledgers off and the fixed server and
   client options of that item, under DN, AH, MS and S of LLP 0126
   B5. DN covers the root task and every job of every handle.
5. **`MD-P`.** The unpatched default `NODE_DEV` bundles of the
   webpack Node server and client, under LLP 0126 B9 items 1–6. Item 3
   is read as the execution premise of B12 for this `k`, and item 4
   covers every job of every handle.

`MD` uses a conditional flag profile. `MD-P` targets the unpatched
default development bundle at `f732f2ad70f3` under its own premises.
A build with the repository patch is outside both profiles.

**Server.**

1. **Jobs.** The shared state of B2 applies. Development adds the
   debug queue, the debug pending counter, `canEmitDebugInfo`, the
   console wrapper and the map of the async hook. The retry frame
   `retryTaskWithRequest` saves and restores `canEmitDebugInfo`
   (lines 7742 and 7866 of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`),
   and so does the stream frame `tryStreamTaskWithRequest` (lines 7879
   and 7891 of
   `Source packages/react-server/src/ReactFlightServer.js:7885@f732f2ad70f3`).
   `retryTask` at line 7713 only sets the unit frame and calls the retry
   frame.
   Only the component render, an array fragment with `_debugInfo` and
   the element and lazy arms read it (lines 2416, 2717, 4819 and 4922
   of `ReactFlightServer.js`). The input reaches none of them. Flight
   reads no state of the hook (LLP 0126 B6 item 3, LLP 0126 B9 "No
   forwarding"). So B2 holds for each handle, and each stream task
   takes the steps of LLP 0126 B6 items 1–4 for its own field.
2. **Captures.** Let `P` count the authored record identities in
   `R`, in the ordinary part, in the model items of all handles and in
   every non-undefined `ri`. By LLP 0113 B1 a record reaches the
   development checks at most twice, so there are at most `2P`
   captures. LLP 0113 B2 gives `Δ = 2P × (4S + 7)`, as in LLP 0126 B7.
   The checks pass for admitted records. The count keeps the warning
   branches anyway, as LLP 0126 B6 does.
3. **IDs and lengths.** The root walk reserves the stream IDs in field
   order, so `si` increases with `i`. Ordinary definitions and
   diagnostic IDs can come between them, so `si = i` holds only when
   no such reservation precedes field `fi`. The increasing map of B3
   holds for each handle. Let `AM'` be `k + Σi (Ri + Di)` plus the
   number of text and binary definitions of the ordinary part. The
   largest reserved ID is at most `AM' + Δ`. For `MD-P`, `N` and the
   absent timing rows reserve none (T = G = 0). Require
   `AM' + Δ ≤ 2^31 - 1`. The main length bound is that of LLP 0126 B7,
   with `H` the largest length of a text or binary definition of the
   ordinary part or of a handle. Require it to be at most
   `2^31 - 1`. Diagnostic rows add no empty length frame (LLP 0126
   B7). An empty binary definition of the ordinary part precedes the
   root model, which refers to it.
4. **Word and order.** The regular queue holds the word of B4, with
   the ordinary rows of the root task before the root model. The
   debug queue holds `N` (`MD-P` only) and then the diagnostic rows in
   push order. Captures of different handles can alternate. Main is
   the merge of LLP 0126 B6 under LLP 0135. A capture of the root task
   is queued before every `C`. A capture of a job of handle `i` is
   queued before the done job of handle `i` queues `C_i`. It precedes
   `C_i` on main unless an in-loop write returns `false`. It can
   follow the `C` of another handle, and after a `false` write it can
   follow the last `C`. A W row has an empty ID field, so the client
   reads its ID as 0, but the W case does not pass that ID on (client
   item 1). Every other diagnostic row is at a fresh diagnostic ID. No
   diagnostic payload names 0, an `si`, an ordinary definition ID or a
   return definition ID in a model.
5. **`MD-P`: `N`, timing and forwarding.** The request has one `N`
   row, not one per handle. It is the first entry of the debug queue,
   and the import, hint and ledger queues are empty (no symbol, no
   hint, J2 of B12). So `N` is the first row on main, as in LLP 0126
   B9. The tasks are the root task, `k` stream tasks and at most `k`
   return outlines. Each is made with `timed` false. A stream task is
   never retried, and each outline is retried synchronously. Text and
   binary definitions of the ordinary part and of the handles make no
   task. No step reaches `pingTask`, `deferTask`, a thenable path, the
   Blob path, a component render, `forwardDebugInfo`, an error or an
   abort. So, as in LLP 0126 B9, no timing `D` row is queued and no
   regular unit is added. With default intrinsics no generator, record
   or dense array of the input has `_debugInfo` (LLP 0126 B5). So
   nothing is forwarded and no async-sequence lookup runs.
6. **`MD-P`: ledgers.** B12 applies to the input with this `k`: items
   1–6 and the invariant `J`. With no alias, no walk reaches an arm of
   B12 item 4. The only hits are `R` and each return root at its own
   ID, which take the current-root branch with no call. So every dirty
   reference stays `null` and the dirty list stays empty. The two
   development reads of LLP 0126 B9 also hold. The debug serializer
   test of `$$typeof` is false. A warning runs in a retry or stream
   frame, which sets `currentRequest`
   (`Source packages/react-server/src/ReactFlightServer.js:1146@f732f2ad70f3`),
   so `resolveRequest` returns at line 1130. A call by the hook only
   reads the store.
7. **Debt and close.** The regular units are the lifetime count of B5
   plus the units of the ordinary definitions. The debug units are
   those of the captures, plus one for `N` in `MD-P`. The root task
   queues the ordinary rows and the root model before any done job
   runs, and no row of a handle follows its `C`. So the last regular
   row is the last `C`, and no capture is queued after it. The
   development branch at lines 8239–8245 keeps main open while debug
   units are pending
   (`Source packages/react-server/src/ReactFlightServer.js:8231@f732f2ad70f3`).
   The drain service of LLP 0135 B6 ends the debug debt, and EOF
   follows every diagnostic row (LLP 0126 B7).

**Client.**

1. **Routing.** B6 is unchanged. In `MD-P` the `N` row only sets the
   time origin
   (`Source packages/react-client/src/ReactFlightClient.js:6026@f732f2ad70f3`).
   A W row has an empty ID field and a payload. The W case calls
   `resolveConsoleEntry` with the payload only, not with the ID
   (line 6055 of
   `Source packages/react-client/src/ReactFlightClient.js:6026@f732f2ad70f3`).
   That call returns before it parses the payload, because replay is
   off
   (`Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3`).
   So a W row reads no chunk, also not chunk 0. No `D` or `J` row
   arrives.
2. **Debug writes on values.** `addAsyncInfo` and the move of chunk
   entries write `_debugInfo` of a value only when the value is an
   array, has an async-iterator method, or is an element or a lazy
   value
   (`Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:675@f732f2ad70f3`).
   The chunk values here are the record `R` at 0, the handle at each
   `si`, a result object `{done, value}` at each cell, a string or a
   binary view at each definition, and `ri` at each return outline,
   which is not an array. Records have no `$$typeof` key and no
   symbol key (LLP 0107). So the entries stay on the chunks, except
   the entries of each handle. These go to `_debugInfo` of the handle,
   and their number depends on the schedule. Inline dense arrays of
   the ordinary part and of the items are never a chunk value, so
   nothing is written to them. No decoded authored value differs from
   production.
3. **Eager root.** If the root row arrives after the IO-start timer,
   chunk 0 initializes at its row (LLP 0126 B8). Its parse reads only
   the `k` installed handles and the definitions installed before it
   (B4 item 1). There is no Promise and no alias outline. So the value
   is the production value.
4. **Retention.** The client keeps a count of pending chunks
   (`Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:578@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
   `getRoot` adds one for chunk 0. Each start row adds one. The root
   row removes one, after all `k` start rows (B4). Each `C` removes
   one in `stopStream`, which sets no timer. A reserved cell adds one,
   and a model fill or a close-loop fill of it removes one. A direct
   fill removes none (LLP 0126 B8). So the count is at least one from
   `getRoot` to the last `C`, and every regular row of every handle is
   processed with a strong reference to the response. After the last
   `C`, main carries only diagnostic rows and EOF (server item 7). A
   diagnostic row has no reader, so dropping it after a collection
   changes no authored value. In `MD-P`, the 100 ms timer of LLP 0126
   B9 changes only debug data.
5. **Callbacks.** The development `then` moves each listener to a
   fresh native wrapper Promise
   (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   The wrapper value is a result object or `R`. Neither has `then`
   (LLP 0107). Under MS each resolve function gets one call, in a
   later job. So a listener of handle `j` that calls `next()` on
   handle `i` runs outside every row step, at a step boundary of every
   controller. This is a case of the cross-handle calls of B6. Call
   `m` of reader `i` gets item `m` for `m ≤ ni`, `ri` at `ti`, and
   done with `undefined` after `ti`.
6. **Completed agreement.** The proposed transfer requires the B4 item 3 projection for each
   handle on the regular rows. The outcomes of each reader are
   fixed by the author and the program. Those are the prerequisites for the proposed equality of completed runs on the authored projection of B6. The `_debugInfo` of each handle, the
   debug fields of chunks, `_children`, `_timeOrigin`,
   `_pendingInitialRender` and the timers are outside that projection.
   B27 makes no ruling on whether a comparison includes them.
7. **Liveness.** The open transfer of B7 uses MS and the drain
   service of LLP 0135 B6 for the debug residue. The independent timer
   operations in the source motivate outcome preservation. This is apart from item 6, which
   is about completed runs only.

**Proposed transfer.** Under these premises, the open B2–B7 correspondence concerns `MD` and `MD-P`, with
the merged main word of server item 4 (`N` first in `MD-P`), the
bounds of server item 3, the debt of server item 7, and the routing,
retention and agreement of each handle. No ID, debt unit or row of a
handle depends on another handle, except by the order of the shared
counters and queues. No new observation and no ruling.

**Limits.**

- **Array returns.** A dense-array `ri` gets a `_debugInfo` property
  (LLP 0126 B8). That property is the first missing fact, and there
  is no ruling.
- **Other families in development.** Promises, collections, Dates,
  symbols, Blobs, hints and aliases in a development mixed root are
  open. B27 does not check their development steps. B28 and B29 add
  root Blob fields, and B30 adds valid Dates at ordinary slots. B31
  adds those Dates beside the Blob fields, and B32 adds registry
  symbols at ordinary slots. B33 adds those symbols beside the Blob
  fields, with or without the Dates. B34 adds the symbols and the
  Dates together with no Blob field.
- **Other profiles.** Replay, a debug channel, a `startTime` option,
  the patched build, authored console calls, authored ledger use,
  failure and abort are open, as in LLP 0126 B9.
- **Renderer lift.** No LLP 0162 lift to development. `RJ` of LLP 0162
  B3 is the first missing fact.

### B28: Development mixed roots with direct root Blob fields, `MDB` and `MDB-P`

Prose-only. B28 proposes adding the direct root Blob fields of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B1 to the roots
`MD` and `MD-P` of B27. It is a source explanation at the pin for
every finite number of handles, Blob fields, windows, items, calls and
ordinary nodes. It reads committed source only. It uses no build,
probe, model or gate, and it adds no runtime evidence. No model checks
it.

**Inputs.** An input of `MDB` is an input of `MD`, and an input of
`MDB-P` is an input of `MD-P`, with `n ≥ 1` more own fields of `R`
under these terms:

1. **Direct fields only.** Each new field holds one Blob `β`
   directly: the Direct case of LLP 0159 B1 item 1. No field holds a
   Promise, and no Blob is anywhere else in the input. B27 input
   item 1 holds for the ordinary part without the new fields. The new
   keys satisfy the key restrictions of LLP 0107 and take any
   positions in the walk order of `R`.
2. **Blob premises.** Items 2–5 of LLP 0159 B1 hold for each `β`:
   a benign public Blob, one occurrence with no sharing, the host read
   premise with view identities disjoint from each other and from
   every authored object, and `1 + mβ ≤ 2^32 - 1`. In `MDB-P` item 6
   of LLP 0159 B1 also holds.
3. **HD: host reads in development.** Each read step of each `β`
   runs host code only. That code makes no console call, calls no
   React API and does not enter Flight synchronously. DN of B27 names
   authored code and the jobs of the root and the handles, so HD is a
   separate host prerequisite for the read steps. AH covers the async
   resources of the reads.
4. **SB: Blob service.** Each read list is finite (LLP 0158 B1
   item 5). Each read step, each ping and each work batch of each Blob
   task runs, as LLP 0159 B8 assumes.
5. **FT: finite timing, `MDB-P` only.** For each Blob task, the value
   `timestamp - timeOrigin` that `emitTimingChunk` writes is a finite
   number. `markOperationEndTime` passes as `timestamp` the clock read
   at line 7796 when it is larger than the task time, and otherwise
   the task time, which `serializeBlob` initializes with a clock read
   (lines 7554–7558 and 4506). Item 6 of LLP 0126 B9 makes each clock
   read finite. A difference of two finite numbers can still be
   outside the finite range, so FT is a separate prerequisite.

Each premise names a finite set of steps or values. None is a ruling.

**Server.**

1. **Root walk.** The root walk visits each `β` once, as in the
   Direct case of LLP 0159 B2. Development adds two checks on this
   path. The conversion check of `resolveModel` compares `R[f]` with
   the value after `toJSON` (lines 3584–3631 of
   `ReactFlightServer.js`). `β` has no `toJSON`, because
   `Blob.prototype` is unmodified, so the two values are the same
   object and the check does nothing. The record checks of `R`
   (lines 5213–5240) read the prototype, the property descriptors and
   the symbol keys of `R`, not the field values. A Blob field is an
   own enumerable data property, so `R` passes them as in B27. `β`
   takes the Blob branch before the record checks
   (`Source packages/react-server/src/ReactFlightServer.js:5163@f732f2ad70f3`).
   `serializeBlob` creates the task with null debug fields
   (`Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`).
   The development part of task creation calls the constant
   environment name (line 3549). In `MDB-P` the task time is a clock
   read (lines 4505–4507). So the root walk adds no capture, no row
   and no debug unit for `β`. `P` is the count of B27, and
   `Δ = 2P × (4S + 7)` does not change.
2. **Blob retry.** The read steps, the ping, the batch and the retry
   are those of LLP 0158 B2. The retry frame sets `canEmitDebugInfo`
   and restores it (lines 7758 and 7866 of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   The model `[β.type]` with the windows is an array that
   `serializeBlob` made. It has no `_debugInfo`, so the development
   arm of `renderFragment` forwards nothing (line 2714). The
   environment check (line 7786) finds the constant name. Each element
   reaches the conversion check with itself: a string, or an ordinary
   `Uint8Array` with no `toJSON`. So the retry adds no capture. `emitChunk`
   then walks the array, queues the definitions and queues the model at
   `b`
   (`Source packages/react-server/src/ReactFlightServer.js:7812@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`).
   - **`MDB`.** Profiling is off, so the ping does not set `timed` and
     the retry queues no timing row. The queued block is that of
     LLP 0158 B2: the optional type definition, the window definitions
     in reader order and the model at `b`.
   - **`MDB-P`.** The ping sets `timed` (line 3436 of
     `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`).
     The retry marks the end time at line 7796
     (`Source packages/react-server/src/ReactFlightServer.js:7794@f732f2ad70f3`),
     before `emitChunk` at line 7812. `emitTimingChunk` returns at
     once unless the profiler timer and the performance track are on
     (line 7503). Both are on in this bundle (B27 input item 5,
     LLP 0126 B9 item 1,
     `Source packages/shared/ReactFeatureFlags.js:242@f732f2ad70f3`).
     With no debug destination, `emitTimingChunk` adds one regular
     unit and queues one regular `D` row at `b`, with no new ID
     (`Source packages/react-server/src/ReactFlightServer.js:7498@f732f2ad70f3`).
     So the queued block is the `D` row at `b`, the optional type
     definition, the window definitions and the model at `b`. This is
     the timing row of LLP 0163 B7. The Blob task does not fail and is
     not aborted, and no other caller of LLP 0126 B9 "No timing `D`
     row" is reached: there is no component, no thenable forwarder and
     no `_debugInfo` to forward. So each Blob has exactly one timing
     row, at its own ID. By FT the payload is `{"time":x}` with a
     finite `x`: ASCII, no LF and no length field.
3. **Per-Blob counts.** For a Blob `β` with `mβ` windows, with
   `hβ = 1` when its type takes the long-text branch and `hβ = 0`
   otherwise:

   | Quantity | `MDB` | `MDB-P` |
   | --- | --- | --- |
   | New IDs | `1 + mβ + hβ` | `1 + mβ + hβ` |
   | Regular units over the lifetime | `1 + 2(mβ + hβ)` | `2 + 2(mβ + hβ)` |
   | Debug units | 0 | 0 |
   | Captures | 0 | 0 |
   | Timing rows | 0 | one `D` row at `b` |
   | Length fields | one per window and per long type | the same; the `D` row has none |

   The regular units are those of LLP 0159 B5, plus the timing row in
   `MDB-P`. The flush writes the timing row as one entry and removes
   its unit (line 8174 of
   `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
4. **IDs and lengths.** Let `AMB = AM' + Σβ (1 + mβ + hβ)`, with `AM'`
   of B27 server item 3. The largest reserved ID is at most
   `AMB + Δ`. Require `AMB + Δ ≤ 2^31 - 1`. The root walk reserves the
   `b` of a field and the stream IDs in walk order, so `si = i` need
   not hold (LLP 0159 B5). The main length bound is that of B27, with
   `H` also over the windows and long types of the Blobs. Require it
   to be at most `2^31 - 1`, and the length bounds of LLP 0128 B3. An
   empty window is a length pair with an empty payload, and the model
   at `b` follows it in its block.
5. **Queued blocks and the main word.** The regular queue holds the
   word of B27 and the Blob blocks. Each block is pushed in one
   synchronous retry, so it is contiguous in the regular queue. By
   LLP 0159 B3 it follows the root job, and so the root row. It can
   come before or after any block of any handle and any `C`, and two
   Blob blocks can come in any order. The debug queue holds `N` in
   `MDB-P` and then the captures of B27, in push order. Blob work
   queues nothing on it. Main is the merge of LLP 0135 of the two
   queues. So the regular rows of a block keep their order on main,
   and in `MDB-P` the `D` row at `b` precedes the definitions and the
   model at `b`. Diagnostic rows can come between the rows of a block.
   The last regular row is the last `C` or the model at some `b`.
   Every capture is queued before the last `C` is queued (B27 server
   item 4). That is queue order, not wire order. After a write that
   returns `false`, the debug residue can follow the last `C` and the
   last regular row on main (LLP 0135 B2 item 2). B28 makes no claim
   that a diagnostic row precedes either of them on main.
6. **`MDB-P`: `N`, forwarding and ledgers.** Blob work queues no
   import, hint or ledger row, so `N` is first on main as in B27
   server item 5. The Blob path reaches no forwarder and no
   async-sequence lookup. For the ledger flag, B12 applies with items
   1, 2, 4 and 5 of LLP 0159 B9 for the new fields: the root unit is
   the creator of each Blob task, the own-root hit of each retry takes
   the current-root branch with no call, and the Blob steps are those
   of LLP 0158 B9. Item 3 of LLP 0159 B9 does not apply, because there
   is no Promise. So every dirty reference stays `null`. The two
   development reads of B27 server item 6 stay. The timing row is
   made by string concatenation, not by the debug serializer.
7. **Debt and close.** The regular units are those of B27 plus the
   per-Blob units of item 3. The debug units are those of B27. While a
   Blob is read, its task is not retried, so the regular count is at
   least one (LLP 0159 B5). The cache signal aborts only at a regular
   count of zero (line 8229 of
   `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`),
   so each abort listener is removed by its own done step first. The
   development branch at lines 8239–8245 keeps main open while debug
   units are pending
   (`Source packages/react-server/src/ReactFlightServer.js:8231@f732f2ad70f3`),
   and the drain service of LLP 0135 B6 ends the debug debt. So EOF
   follows every row.

**Client.**

1. **Routing.** The timing row reaches `resolveDebugModel` at `b`
   (`Source packages/react-client/src/ReactFlightClient.js:5200@f732f2ad70f3`).
   The definitions install at fresh IDs
   (`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`).
   The model at `b` reaches `resolveModel`
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
   No ID of a Blob row is 0 or an `si` (LLP 0159 B5), so no Blob row
   reaches a controller or chunk 0 by its ID.
2. **The `D` row at `b`.** On main it precedes the definitions and
   the model at `b` (server item 5), and only the model at `b`
   resolves chunk `b`. So at its dispatch chunk `b` is absent or
   PENDING. It is never INITIALIZED, BLOCKED, ERRORED, HALTED,
   RESOLVED_MODULE or RESOLVED_LEDGER, so neither early return of
   `resolveDebugModel` is taken. If chunk `b` is absent, `getChunk`
   makes a PENDING chunk and retains the response
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`).
   If it is PENDING, a parse of the root made it: in the fill form at
   row 0, or in the subscription form at the first `then` (client
   item 4). The row then attaches a fresh debug chunk, which
   retains nothing, and initializes it at once
   (`Source packages/react-client/src/ReactFlightClient.js:1117@f732f2ad70f3`).
   By FT the JSON is a record with one number and no reference, so the
   debug chunk is INITIALIZED, and `initializeDebugInfo` writes only
   fields of that entry (lines 5146–5186). The debug chunk is not
   BLOCKED, so the last branch of `resolveDebugModel` does nothing.
   The row does not resolve chunk `b`, adds no listener and calls no
   controller. This is the attachment step of LLP 0163 B7, with the
   absent case added.
3. **The model at `b`.** `resolveModel` first runs the stream debug
   step
   (`Source packages/react-client/src/ReactFlightClient.js:3699@f732f2ad70f3`).
   There are three cases:
   - **Absent** (`MDB` only, because in `MDB-P` the `D` row made the
     chunk). A new RESOLVED_MODEL chunk with no retain. After the
     IO-start timer the debug step adds an entry to the chunk, because
     its value is still the JSON string
     (`Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3`).
     The chunk stays a recipe.
   - **PENDING with no listener** (`MDB-P`, made by the `D` row). After
     the IO-start timer the debug step registers a development `then`
     on it. `resolveModelChunk` removes one unit (line 1027) and stores
     the reason (line 1033 of
     `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
     With that listener it initializes chunk `b` at once. Before the
     timer the chunk stays a recipe.
   - **PENDING with the reference of the root** (the fill form, or a
     subscription parse that ran before this model row, in either
     profile). The same release,
     and initialization at once. The reference is fulfilled
     with `createBlob`, fills its field, removes one dependency of the
     root and calls the transfer of debug entries into chunk 0
     (line 2266 of
     `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
     The transfer finds no entries. `resolveModelChunk` initializes
     chunk `b` (line 1038) before it wakes the listeners (line 1040).
     The parse of chunk `b` reads only installed definitions, so it
     adds no wait: at the test at line 1328 the handler is `null` or
     its dependency count is zero, and
     `completeChunkInitialization` calls `initializeBlockedChunk` at
     line 1334
     (`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`).
     No listener is queued on chunk `b` during its parse, so
     `initializeBlockedChunk` takes its no-listener branch and moves
     the entries of `b` onto the internal array first (line 2034 of
     `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
     The last dependency completes the root and wakes its listeners
     (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).

   In each case the parse of chunk `b` reads only its definitions,
   which precede it. So chunk `b` initializes with no wait, and an
   INITIALIZED debug chunk adds no wait (LLP 0163 B7). The value of
   chunk `b` is the internal array of the type and the views. The move
   of chunk entries and the debug step write `_debugInfo` on that
   array only
   (`Source packages/react-client/src/ReactFlightClient.js:675@f732f2ad70f3`).
   `createBlob` copies only the indices
   (`Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`).
   So the Blob gets no `_debugInfo`.
4. **Root forms.** The **fill form** is the case in which chunk 0 has
   a listener when row 0 arrives: from a `then` of the program, or from
   the debug `then` of the IO-start timer (B27 client item 3). The
   **subscription form** is the other case. In the fill form every
   direct `b` is absent at row 0, because each block follows the root
   row (server item 5). So the parse makes one PENDING chunk per field,
   each with a retain, and the root is BLOCKED with `n` dependencies
   (LLP 0159 B6). In the subscription form row 0 keeps chunk 0 as a
   recipe, and the first `then` parses the root
   (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   For each `b` the parse finds one of these: absent, then a new
   PENDING chunk with a retain; PENDING from a `D` row, then a wait;
   a recipe, which it initializes; or INITIALIZED, which it reads
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   The handles are installed before the root (B4). So the decoded value
   is that of LLP 0159 B6 and B7. In `MDB-P` the parse also pushes
   each chunk `b` to `_children` of chunk 0, under the profiler timer
   and performance track flags (lines 2690–2694 of
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
5. **Retention.** Each regular row is processed by a live response
   whenever its effect can still be observed:
   - **To the last `C`.** B27 client item 4: the count of pending
     chunks is at least one from `getRoot` to the last `C`.
   - **Fill form.** From row 0, each field holds one retained PENDING
     chunk until its model row. At row 0 the count is at least `k`
     before the root release, because the start rows came first. So
     the count is at least one from `getRoot` to the later of the last
     `C` and the last model at a `b`. In that interval the weak
     response holds the response strongly (lines 552–563), whatever the
     program holds.
   - **Subscription form, before the first `then`.** After row 0,
     chunk 0 is a RESOLVED_MODEL chunk, and its reason is
     `{[RESPONSE_SYMBOL]: response}` (line 1033). After the last `C`
     the count can be zero, in `MDB-P` also before a `D` row at a `b`.
     Then the weak response drops its strong reference (lines 578–592)
     and the data entry returns early if the response was collected
     (`Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`,
     line 6193). Before the first `then` the program has no value
     from the root, no handle and no Blob. It can observe them only by
     a `then` on chunk 0. While chunk 0 is a recipe, it holds the
     response through its reason. So while the program holds chunk 0,
     the response is not collected and each later row is processed.
     B28 claims the processing of a later row only under this
     condition. If the program does not hold chunk 0, it can observe
     nothing more of the root, and no handle has a row after its `C`.
     So no row that is dropped changes an observation.
   - **Subscription form, after the first `then`.** Each missing `b`
     then has a retained PENDING chunk, from the parse or from its `D`
     row, until its model row. So the count is at least one until the
     last missing model, as in the fill form.
   - **After the last regular row.** Main carries only diagnostic rows
     and EOF. A diagnostic row has no reader, so dropping it changes no
     authored value (B27 client item 4).

   The 100 ms timer and the IO-start timer only extend reachability
   or change debug data.
6. **Handles and callbacks.** No Blob row calls a controller (client
   items 1–3). The program gets a handle only from the root value. In
   the fill form the root is granted in the dispatch of the model at
   the last missing `b`. In the subscription form it is granted in the
   `then` call or in such a dispatch. The development `then` runs each
   listener in a later job (B27 client item 5). So each call of the
   program on a handle is at a step boundary of every controller, which is the proposed transfer of the LLP 0159 B6 handle effects.
7. **Projection and metadata.** The decoded root is that of B27 with
   each new field a native Blob with the fixed bytes and the normalized
   type of `β`, one allocation each (LLP 0159 B7). These are outside
   the authored projection: the timing entry and the async entries on
   chunk `b` or on its internal array, the `_receivedDebugInfo` set of
   chunk 0 while it is BLOCKED, the `_debugChunk` of
   chunk `b`, `_children` in `MDB-P`, the `_debugInfo` of each
   development wrapper Promise (line 354 of the client) and the
   timers. B28 makes no ruling on whether a comparison includes them.
8. **Agreement and liveness.** The proposed completed-run comparison
   uses the projection in item 7, B27 client item 6 and LLP 0159 B7.
   Under SB, MS and drain service, the liveness target is to ping,
   retry and write each Blob task before close, receive each missing
   `b`, grant the root (LLP 0159 B8) and serve the program calls
   (B27 client item 7).

**Proposed transfer.** The open B2–B7 correspondence concerns `MDB`
and `MDB-P` with the Direct fields of LLP 0159 B1: the per-Blob counts of server
item 3, the bounds of server item 4, the merged word of server item 5
(`N` first in `MDB-P`), the debt and close of server item 7, and the
routing, retention and agreement of the client. No new observation and
no ruling.

**Limits.**

- **Promise-result Blob fields.** The development Promise path calls
  the thenable forwarders (line 1707 and, in its fulfilment callback,
  line 1848 of `ReactFlightServer.js`). B28 does not check them. B29
  covers the default arm under DI and, in `MDBQ-P`, NL.
- **Shared Blobs, Blobs in outcomes and nested or collection Blobs.**
  LLP 0158 and LLP 0159 B12–B36 in development are open. B28 does not
  check their development steps.
- **Hints and the other families.** As in B27.
- **Other profiles.** As in B27, and failed or canceled reads.
- **Renderer lift.** No LLP 0162 lift. `RJ` of LLP 0162 B3 is the
  first missing fact.

### B29: Development mixed roots with Promise-result Blob fields, `MDBQ` and `MDBQ-P`

Prose-only. B29 proposes adding the Promise-result fields of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B1 to the roots
`MD` and `MD-P` of B27, with or without the direct root Blob fields of
B28. It is a source explanation at the pin for
every finite number of handles, Blob fields, Promise fields, windows,
items, calls and ordinary nodes. It reads committed source only. It
uses no build, probe, model or gate, and it adds no runtime evidence.
No model checks it.

**Inputs.** An input of `MDBQ` is an input of `MD` with `n ≥ 0`
direct Blob fields under B28 input items 1–5, and an input of
`MDBQ-P` is the same over `MD-P`, with B28 input items 1–5 read for
`MDB-P`. With `n ≥ 1` the base is an input of `MDB` or `MDB-P`. With
`n = 0` it is an input of `MD` or `MD-P`. The input has `nP ≥ 1` more
own fields of `R` under these terms:

1. **Promise-result fields.** Each new field holds one native Promise
   `p`, and `p` fulfills with one Blob `β`: the Promise result case of
   LLP 0159 B1 item 1. So `p` is exact, has no own property before its
   discovery and is held only by its field. The `n` direct fields
   stay, if there are any. No Promise and no Blob is anywhere else in
   the input, and
   B27 input item 1 holds for the ordinary part. The new keys satisfy
   the key restrictions of LLP 0107 and take any positions in the walk
   order of `R`.
2. **Blob premises.** Items 2–5 of LLP 0159 B1 hold for each `β` of a
   new field, also against the Blobs of the direct fields. In
   `MDBQ-P` item 6 of LLP 0159 B1 also holds. HD of B28 holds for the
   read steps of each `β`.
3. **Direct fulfillment.** Authored code resolves `p` with `β` itself,
   not with another thenable. `β` has no own property, and the `Blob`
   prototype is unmodified (LLP 0158 B1 item 3), so the resolve
   function reads no `then` from `β` and fulfills `p` with `β`. No
   job adopts a thenable. So there is no assimilation step.
4. **DI: no debug info on `p`.** When the value reaction of `p` reads
   `p._debugInfo` (line 7425 of `forwardDebugInfoFromCurrentContext`,
   `Source packages/react-server/src/ReactFlightServer.js:7417@f732f2ad70f3`),
   the value is `undefined` or `null`. The exactness of `p` fixes its
   state only before its discovery, so DI is a separate premise.
5. **DN for the Promise jobs.** In `MDBQ`, DN of B27 input item 4 also
   covers the authored code that resolves each `p`, every job that this
   code schedules up to the fulfillment, and the two reaction jobs that
   Flight adds to `p`. In `MDBQ-P`, item 4 of LLP 0126 B9 already
   covers every job. AH covers the async resources of `p` and of its
   reactions.
6. **SB: service.** SB of B28 holds for each `β`. Also, each `p`
   fulfills, its two reaction jobs run, and the ping, the batch and
   the retry of `q` run, as LLP 0159 B8 assumes.
7. **FT: finite timing, `MDBQ-P` only.** FT of B28 holds for each task `b`, and also for each task `q`.
8. **NL: null lookup, `MDBQ-P` only.** The async-sequence lookup at
   line 7431 of the value reaction of each `p` returns `null`. NL is a
   premise only. LLP 0114 B1 names one sufficient host setup. B29 does
   not show that a Node host meets NL in this input, and it makes no
   claim about which async-hook entries a Node host can reach.

Each premise names a finite set of steps or values. None is a ruling.

**Server.**

1. **Root walk at `p`.** `resolveModel` reads `toJSON` of `p` from the
   unmodified prototypes. There is none, so the conversion check
   compares `p` with itself and does nothing (lines 3584–3631 of
   `Source packages/react-server/src/ReactFlightServer.js:3567@f732f2ad70f3`).
   `p` takes the thenable branch
   (`Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`)
   before the record checks, and it misses the dedupe map because it
   is fresh. `p` has no `status`, so `serializeThenable` takes the
   default arm
   (`Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`).
   `createThenableTask` copies the context of the root task
   (`Source packages/react-server/src/ReactFlightServer.js:1680@f732f2ad70f3`):
   key path `null`, implicit slot false, null debug fields (lines
   959–961) and, in `MDBQ-P`, the time origin `T0` as the task time
   (line 958). The new task `q` has the constant environment name
   (line 3549) and `timed` false (line 3545). The arm writes the own
   `status` of `p` and adds two native reactions (lines 1822–1866).
   The default arm calls no forwarder. So the root walk adds no
   capture, no row and no debug unit for `p`. The root row holds `$@`
   and `q`.
2. **Value reactions.** The first reaction writes the `status` and
   `value` of `p` (lines 1829–1835). The second reaction
   (`Source packages/react-server/src/ReactFlightServer.js:1846@f732f2ad70f3`)
   calls `forwardDebugInfoFromCurrentContext` (line 1848). By DI it
   forwards nothing. In `MDBQ` the profiler timer is off, so it makes
   no lookup. In `MDBQ-P` it makes the lookup at line 7431, and by NL
   it emits no async sequence. The reaction then sets the task model
   to `β` and calls `pingTask`. In `MDBQ-P` the ping sets `timed`
   (line 3436 of
   `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`).
   So the reactions add no row and no unit.
3. **Retry of `q`.** The retry frame
   (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`)
   sets `canEmitDebugInfo` and restores it. It calls
   `renderModelDestructive` on `β` with the empty root as parent, not
   `resolveModel`, so no conversion check runs at the root of the
   retry. The walk misses the dedupe map and takes the Blob branch, as
   in LLP 0159 B2. `serializeBlob` makes the task `b` with null debug
   fields, as in B28 server item 1. In `MDBQ-P` the task time of `b` is
   a clock read (line 4506). The resolved model is the marker string.
   The environment check (line 7786) finds the constant name. Then:
   - **`MDBQ`.** No timing row. The retry queues the model at `q`
     with the JSON string of the marker (line 7818).
   - **`MDBQ-P`.** `timed` is true, so the retry calls
     `markOperationEndTime` at line 7796
     (`Source packages/react-server/src/ReactFlightServer.js:7544@f732f2ad70f3`).
     That function always calls `emitTimingChunk` when the request is
     not aborting. The performance track is on, as in B28 server
     item 2. With no debug destination, `emitTimingChunk` adds
     one regular unit and queues one regular `D` row at `q`, with no
     new ID
     (`Source packages/react-server/src/ReactFlightServer.js:7498@f732f2ad70f3`).
     Then the retry queues the model at `q`.

   No other row is queued in this retry, so the **block of `q`** is
   contiguous in the regular queue: the model at `q` in `MDBQ`, and
   the `D` row at `q` and then the model at `q` in `MDBQ-P`.
4. **Retry of `b`.** The Blob retry is that of B28 server item 2. The
   block of `b` is the optional type definition, the window
   definitions and the model at `b`, and in `MDBQ-P` first the `D` row
   at `b`.
5. **Timing count and values.** In `MDBQ` there is no timing row. In
   `MDBQ-P` the callers of `emitTimingChunk` are the retry
   (line 7796), the component render (line 2458), `visitAsyncNode`
   (lines 3315 and 3329) and `emitAsyncSequence` (lines 3424 and 3429),
   which runs the visitor (line 3375), `forwardDebugInfo` (line 7325), the
   aborted forwarder (line 7486), `erroredTask` (line 7694) and the
   abort path (line 7967). The input has no component, no failure and
   no abort. DI excludes `forwardDebugInfo` in the value reaction. NL
   excludes `emitAsyncSequence` there, and its other callers are the
   forwarders of the fulfilled, rejected and weak-settle arms and
   of an aborted task, which the input does not reach. So each `q`
   and each `b` has exactly one timing row, at its own ID. The written timestamp is the clock read `t` at line 7796
   when `t` is larger than the task time, and otherwise the task time
   (lines 7554–7558). So the value is `max(t, T0) - T0` at `q`, which
   is `0` when `t ≤ T0`, and `max(t, tb) - T0` at `b`, with `tb` the
   clock read at line 4506. By FT each value is finite, so the payload
   is `{"time":x}` with a finite `x`: ASCII, no LF and no length field.
6. **Per-field counts.** For a Promise field with Blob `β`, with `mβ`
   and `hβ` of B28 server item 3:

   | Quantity | `MDBQ` | `MDBQ-P` |
   | --- | --- | --- |
   | New IDs | `2 + mβ + hβ` | `2 + mβ + hβ` |
   | Regular units over the lifetime | `2 + 2(mβ + hβ)` | `4 + 2(mβ + hβ)` |
   | Debug units | 0 | 0 |
   | Captures | 0 | 0 |
   | Timing rows | 0 | one `D` row at `q` and one at `b` |
   | Length fields | one per window and per long type | the same; the `D` rows have none |

   These are the counts of LLP 0159 B5, plus the two timing rows in
   `MDBQ-P`. The flush writes each timing row as one entry and removes
   its unit (line 8174 of
   `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
7. **IDs and lengths.** Let `AMBQ = AMB + Σp (2 + mβ + hβ)`, with
   `AMB` of B28 server item 4. The largest reserved ID is at most
   `AMBQ + Δ`, with `Δ` of B27. Require `AMBQ + Δ ≤ 2^31 - 1`. The main
   length bound and the length bounds of B28 server item 4 hold, with
   `H` also over the windows and long types of the new Blobs.
8. **Queued blocks and FIFO bounds.** By LLP 0159 B3 and the FIFO
   regular queue (LLP 0135 B5), these bounds hold in the regular queue,
   and no others:
   - The block of `q` follows the root job, and so the root row,
     because the value reactions of `p` run after the root job.
   - The block of `b` of a Promise field follows the block of its `q`,
     because the retry of `q` makes the task `b` and the reads of `β`
     start after that retry ends. A Blob retry never runs in the retry
     that made its task.
   - The block of `b` of a direct field follows the root job (B28
     server item 5).

   A block of a `q` or of a `b` can come before or after any block of
   any handle, any other Promise or Blob block and any `C`. So the
   last regular row is the last `C`, the model at some `q` or the model
   at some `b`. Main is the merge of LLP 0135. The regular rows of each
   block keep their order on main, so in `MDBQ-P` each `D` row
   precedes the model at its ID, and each block of `q` precedes the
   block of its `b`. Diagnostic rows can come between them. Every
   capture is queued before the last `C` is queued (B27 server
   item 4). After a write that returns `false`, the debug residue can
   follow the last `C` and the last regular row on main. B29 makes no
   claim that a diagnostic row precedes either of them on main.
9. **`MDBQ-P`: `N`, forwarding and ledgers.** The Promise and Blob
   work queues no import, hint or ledger row, so `N` is first on main
   as in B27 server item 5. No forwarder writes a row (server item 2).
   For the ledger flag, B12 applies with items 1–5 of LLP 0159 B9 for
   the new fields. The root unit is the creator of each task `q`, and
   the unit of `q` is the creator of its task `b`. The value reaction
   runs with `currentUnit` `null`, and `pingTask` reads no unit
   (LLP 0156 B12 item 3). The dedupe writes for `p` at task creation
   and after `serializeThenable` (lines 3512 and 5034) are map writes
   only. The walk of `β` in the retry of `q` misses. The only hit of
   the new work is the own root of each Blob retry, which takes the
   current-root branch with no call of `recordUnitReference`
   (`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   So every dirty reference stays `null`, the dirty list stays empty,
   no ledger row is queued, and the ledger loop of each flush runs over
   an empty queue. The two development reads of B27 server item 6
   stay.
10. **Debt and close.** The regular units are those of B28 plus the
    per-field units of item 6. The debug units are those of B27. Task
    `q` holds its unit until its model row is queued, and each Blob
    task holds its unit while it is read (LLP 0159 B5). So the cache
    signal is not aborted when `serializeBlob` runs, and each abort
    listener is removed by its own done step. The development close
    branch and the drain service end the debug debt as in B28 server
    item 7. So EOF follows every row.

**Client.**

1. **Routing.** The `D` row at `q` reaches `resolveDebugModel`
   (`Source packages/react-client/src/ReactFlightClient.js:5200@f732f2ad70f3`),
   and the model at `q` reaches `resolveModel`
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
   The rows of the block of `b` route as in B28 client item 1. No ID
   `q` or `b` is 0 or an `si` (LLP 0159 B5), so no new row reaches a
   controller or chunk 0 by its ID.
2. **Chunk exposure.** The parse of the root reads `$@` and `q` and
   returns chunk `q` itself, with no dependency of the root
   (`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`).
   So chunk 0 and each chunk `q` are exposed to the program: chunk `q`
   is the value of its field. Each chunk `b`, its definitions and every
   debug chunk are internal. In `MDBQ-P` the parse also pushes chunk
   `q` to `_children` of chunk 0, under the profiler timer and
   performance track flags (lines 3086–3093).
3. **The `D` row at `q`.** It precedes the model at `q` on main (server
   item 8), and only that model resolves chunk `q`. So at its dispatch
   chunk `q` is absent or PENDING. If it is PENDING, a parse of the
   root made it: in the fill form at row 0, or in the subscription
   form at the first `then`. The step is then that of B28 client
   item 2 with `q` in place of `b`: an absent chunk becomes PENDING with
   a retain, the row attaches an initialized debug chunk with the
   timing entry, and it resolves no chunk, adds no listener and calls
   no controller.
4. **The model at `q`.** `resolveModel` first runs the stream debug
   step
   (`Source packages/react-client/src/ReactFlightClient.js:3699@f732f2ad70f3`).
   The cases are those of B28 client item 3 with `q` in place of `b`:
   absent (`MDBQ` only), a new recipe with no retain; PENDING with no
   listener, a release that leaves a recipe before the IO-start timer
   and an initialization after it; PENDING with listeners, a release
   and an initialization at once. The listeners of chunk `q` are the
   resolve functions of the program and of the debug step. The root
   adds none.
5. **The parse of chunk `q`.** It parses the marker of `b`
   (`Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   If it runs in the dispatch of the model at `q`, chunk `b` is absent,
   because the block of `b` follows (server item 8). Then `getChunk`
   makes a PENDING chunk `b` with a retain, and chunk `q` is BLOCKED
   with one dependency. If it runs later, from a `then` of the program,
   it finds chunk `b` absent, PENDING from its `D` row, a recipe, or
   INITIALIZED, as the root parse does in B28 client item 4. With a
   recipe or INITIALIZED chunk `b` it makes the Blob at once. In
   `MDBQ-P` the parse pushes chunk `b` to `_children` of chunk `q`
   (lines 2690–2694).
6. **The block of `b`.** The `D` row at `b` is that of B28 client
   item 2. If chunk `b` is PENDING, the parse of chunk `q` made it.
   The model at `b` is that of B28 client item 3, with the reference
   of chunk `q` in place of the reference of the root. The reference
   is fulfilled with `createBlob`, removes the one dependency of chunk
   `q` and initializes it
   (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
   This is the Promise-result release of LLP 0159 B6. The root does
   not wait for it.
7. **Metadata and the Blob value.** The value of chunk `q` is the Blob,
   and the value of chunk `b` is the internal array of the type and
   the views. A Blob is not an array, has no async-iterator method and
   is not an element or a lazy value. So the move of chunk entries and
   the debug step leave the entries on chunk `q`
   (`Source packages/react-client/src/ReactFlightClient.js:675@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3`).
   The entries of `b` stay on its chunk until `b` initializes. Each
   initialization of `b` runs `initializeModelChunk`. The parse of
   chunk `b` reads only installed definitions, so it adds no wait: the
   handler is `null` or its dependency count is zero, and
   `completeChunkInitialization` calls
   `initializeBlockedChunk` (lines 1328 and 1334 of
   `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`).
   No listener is queued on chunk `b` during its parse, so the parse
   ends in the no-listener branch of `initializeBlockedChunk`, which
   moves the entries onto the internal array (line 2034 of
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`,
   line 675). In the dispatch of the model at `b`, `resolveModelChunk`
   does this initialization (line 1038) before it wakes the listeners
   (line 1040). So when the wake fulfills a waiting reference in `q`,
   the transfer at line 2266 finds no entries on chunk `b`. If `q`
   finds `b` already initialized or initializes its recipe during the
   reference read, the transfer at line 2832 also takes place after
   the move. So no entry of `b` reaches chunk `q`. Later async entries
   for `b` go to the internal array (line 3670).
   `createBlob` copies only the indices
   (`Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`).
   So the Blob gets no `_debugInfo`. The exposed chunk `q` carries
   only its own debug fields. The debug fields of both chunks and of
   the internal array
   are outside the authored projection, as in B28 client item 7.
   B29 makes no ruling on whether a comparison includes them.
8. **Registrations and service.** The development `then` of chunk `q`
   initializes a recipe and moves each registration to a fresh native
   wrapper Promise
   (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   When chunk `q` initializes, the wake calls the listeners in array
   order (line 729). A registration after that resolves its wrapper
   at once (line 369). Each wrapper is resolved with the Blob. With
   default intrinsics the client Blob has no `then`, so the wrapper is
   fulfilled with the Blob, with no assimilation. Under MS each resolve
   function of the program gets one call with the Blob, in a later
   job, and the calls run in the order of the registrations. The debug
   registrations write only `_debugInfo` of chunk `q`. So each call of
   the program on a handle from such a callback is at a step boundary
   of every controller, as in B28 client item 6. Each Blob is made
   once (LLP 0159 B7).
9. **Retention.** B28 client item 5 holds for chunk 0, the handles and
   the direct fields. For each Promise field, take a regular row of its
   `q` or `b` that is dispatched after the last `C`, and the state of
   chunk `q` at that row:
   - **Absent.** No parse of the root ran, so the program has no
     path to chunk `q`. The row is processed if the program holds
     chunk 0 while chunk 0 is a recipe (B28 client item 5). If it does
     not, the program can observe nothing of `q`.
   - **PENDING.** Its retain counts, so the response is held. At the
     model at `q`, `resolveModelChunk` first releases that retain
     (line 1027). If the count becomes zero, the weak response drops
     its strong reference and starts the 100 ms timer (lines 578–592).
     If chunk `q` has a listener, the same call initializes it
     (line 1038), and the parse of the marker makes chunk `b`, which
     is absent (client item 5), PENDING with a retain. That retain
     sets the strong reference again and clears the timer (lines
     552–563). The handoff from the retain of `q` to the retain of
     `b` is in one synchronous step, and the dispatch holds the
     response throughout, so the response is not collected between
     them. If chunk `q` has no listener, it becomes a recipe, which is
     the case below.
   - **BLOCKED.** Chunk `b` is PENDING with its retain, so the response
     is held until the model at `b`.
   - **A recipe.** Its reason names the response (line 1033 of
     `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
     So if the program holds chunk `q`, the response is held and each
     later row of `q` and `b` is processed. The program gets chunk `q`
     only from the root value. If it holds no path to chunk `q`, it can
     observe nothing of `q` or `b`.
   - **INITIALIZED.** The model at `b` was processed, so no regular row
     of `q` or `b` follows.

   So a regular row of a Promise field that the client drops changes no
   observation. After the last regular row, main carries only
   diagnostic rows and EOF, as in B28 client item 5.
10. **Agreement and liveness.** The decoded root is that of B28, with
    each new field the exposed chunk `q`, a thenable that fulfills with
    a native Blob with the fixed bytes and type of `β`, one allocation
    (LLP 0159 B7). The proposed completed-run comparison uses B28 client item 7 with
    item 7 here. Under SB, MS and drain service, the open liveness
    transfer targets fulfillment of each `p`, retry and submission of
    each task `q` and `b` before close (server item 10), and grants of
    subscribed `q` chunks (LLP 0159 B8), as in B28 client item 8.

**No direct field (`n = 0`).** The items above use B28 only for the
direct fields. With `n = 0` they read as follows. Each premise of B28
and B29 (DI, DN, SB, FT and, in `MDBQ-P`, NL) applies unchanged to the
Promise fields.

1. **Counts and bounds.** The direct sum of B28 server item 4 is
   empty, so `AMB = AM'` and `AMBQ = AM' + Σp (2 + mβ + hβ)`. The
   regular units are those of B27 plus the per-field units of server
   item 6. The debug units are those of B27. In `MDBQ-P` the only
   timing rows are the `D` rows at each `q` and each `b` of server
   item 5.
2. **FIFO and the last `C`.** The bound of server item 8 for a direct
   `b` is empty. The block of each `q` follows the root row, and the
   block of each `b` follows the block of its `q`. The last regular
   row is the last `C`, the model at some `q` or the model at some
   `b`. `N` is first on main in `MDBQ-P` (server item 9). The ledger
   bridge is that of server item 9 alone.
3. **No readiness edge of the root.** The root parse reads the `k`
   handles, the ordinary part and one `$@` marker per Promise field.
   Each marker returns chunk `q` itself and adds no dependency to the
   root (client item 2). There is no `$B` marker in the root. So the
   new fields add no wait to chunk 0.
4. **Fill form.** At row 0 every chunk `q` is absent, because each
   block of `q` follows the root row. `resolveModelChunk` releases the
   retain of chunk 0. The count is at least `k ≥ 2` before that
   release (B28 client item 5), so the release does not make it zero.
   The parse makes each chunk `q` PENDING
   with a retain, and chunk 0 initializes at once and wakes its
   listeners. So the root is granted in the dispatch of row 0.
5. **Subscription form.** Row 0 keeps chunk 0 as a recipe, and its
   reason holds the response (line 1033). While the program holds
   chunk 0, the response is held, and each later row is processed.
   If the program does not hold chunk 0, it can observe nothing more
   of the root, as in B28 client item 5. The first `then` parses the
   root. It finds each chunk `q` absent (then PENDING with a retain),
   PENDING, a recipe, BLOCKED or INITIALIZED, and it reads none of
   them. So chunk 0 initializes in that call, and the root is granted
   there.
6. **Retention after the last `C`.** No root field holds a PENDING
   `b`. Each regular row of a Promise field after the last `C` is
   covered by client item 9, including the handoff from the retain of
   `q` to the retain of `b` in one synchronous step.
7. **Metadata.** The root references no Blob chunk, so no transfer
   into chunk 0 runs for a Blob. The entries of `q` stay on chunk `q`,
   and the entries of `b` reach only the internal array (client
   item 7). In `MDBQ-P`, `_children` of chunk 0 holds each chunk `q`.
   No ruling on metadata.

**Proposed transfer.** The open B2–B7 correspondence concerns
`MDBQ` and `MDBQ-P` with `n ≥ 0` direct and `nP ≥ 1` Promise-result
fields of LLP 0159 B1:
the per-field counts of server item 6, the bound of server item 7, the
blocks and FIFO bounds of server item 8 (`N` first in `MDBQ-P`), the
debt and close of server item 10, and the routing, exposure,
registration service, retention and agreement of the client. With `n = 0`, the intended grant is at row 0 in the fill form or the
first `then` in the subscription form. No new observation and no ruling.

**Limits.**

- **Dates.** B29 admits no Date. B31 adds the Dates of B30 beside the
  fields of B28 and B29.
- **Non-null lookups and debug info on `p`.** NL and DI are premises.
  A non-null lookup is the open branch of LLP 0114 B4.
- **Other Promises.** Shared, non-exact or rejected Promises, a Promise
  resolved with another thenable, and Promise results that are not a
  single Blob are open, as in LLP 0159 B10.
- **Shared Blobs, Blobs in outcomes and nested or collection Blobs,
  hints, the other families and the other profiles.** As in B28.
- **Renderer lift.** No LLP 0162 lift. `RJ` of LLP 0162 B3 is the
  first missing fact.

### B30: Development mixed roots with valid Date leaves, `MDD` and `MDD-P`

Prose-only. B30 proposes adding valid Dates at the ordinary record fields and
array indices of the roots `MD` and `MD-P` of B27. It explains the proposed extension to arbitrary finite counts of handles,
Dates, items, calls and ordinary nodes. That extension remains open. It reads committed source only. It uses no
build, probe, model or gate, and it adds no runtime evidence. No model
checks it. B31 addresses the join of these Date slots with the Blob
fields of B28 and B29.

**Inputs.** An input of `MDD` is an input of `MD`, and an input of
`MDD-P` is an input of `MD-P`, with one change to B27 input item 1:
the ordinary part can also hold valid Dates under these terms.

1. **Placement.** Each new Date is the value of an own field of `R`
   or of a record of the ordinary part, or the element at an own index
   of a dense array of the ordinary part. It is not `R`, an item, a
   return `ri` or a node of an item or return tree. B27 admits no Map,
   Set or Promise, so a Date is also not a Map key or value, a Set
   member or a Promise result. If each new Date is replaced by `null`
   at its own slot, the result is an input of `MD` or `MD-P`.
2. **Singly held.** Each new Date occurs once in the input and is
   held by its one slot only (B27 input item 2). No outcome of a
   handle reaches it (B10 item 3).
3. **Date premises.** The Date premises of LLP 0159 B26 hold for each
   new Date: an exact, non-proxy Date of the request realm with the
   ordinary `[[DateValue]]` slot, a finite time value `t`, unmodified
   `%Date.prototype%` and no own properties. The time value and the
   shape do not change. The producer uses the unmodified Date
   constructor, `@@toPrimitive`, `valueOf`, `toJSON` and `toISOString`
   and the inherited built-ins that LLP 0159 B26 names. No new Date
   is registered or tainted, and its ISO text is not tainted. On the
   client the global Date, `Date.parse`, `%Date.prototype%`, its
   prototype chain and string `slice` are unmodified. This is the
   Date part of B10 item 1 in exact form.
4. **DS.** DS of LLP 0159 B26 is needed only for a claim that compares
   the bytes of the Date text across walks or runs. The other results
   of B30, the epoch of each decoded Date included, do not need DS.

There is no new development premise. DN, AH, MS and S of B27 are
unchanged. B30 adds no registry symbol and no other leaf. Special
numbers, BigInt and `undefined` are already in `MD` and `MD-P`
(B27 input item 1).

**Server.**

1. **Walk.** For a slot with Date `d` and key `k`, `resolveModel`
   reads `toJSON` from `%Date.prototype%` and calls `d.toJSON(k)` once
   (lines 3572–3581 of
   `Source packages/react-server/src/ReactFlightServer.js:3567@f732f2ad70f3`).
   The registered-reference test is false by item 3. The destructive
   render gets the ISO string. The string has a trailing `Z`, and the
   parent slot still holds `d`, which passes `instanceof Date`, so the
   string branch returns `$D` and the ISO string through
   `serializeDateFromDateJSON`
   (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4089@f732f2ad70f3`).
   These steps are the same in both profiles. There is no dedupe
   lookup or write for `d` and no visit inside it (LLP 0159 B26,
   "Nested walk"). So B12 item 4 holds, and no walk reaches a ledger
   arm for `d`.
2. **Warning exemption.** The development block of `resolveModel`
   reads the slot value, which is `d` (lines 3584–3631 of
   `ReactFlightServer.js`). It calls the warning path only when the
   value is an object, differs from the value after `toJSON`, and is
   not a Date (line 3590). The first two tests are true and the third
   is false. So the block calls no `callWithDebugContextInDEV` and
   makes no capture. `d` never reaches the object branch of the
   destructive render, which gets the string, so the Date arm and the
   record checks (lines 5197–5240) do not run for `d`. The record
   checks of the parent read its prototype, its property descriptors
   and its symbol keys, not the field values. A Date field is an own
   enumerable data property. So the count `P` of B27 server item 2 is
   unchanged, and `Δ = 2P × (4S + 7)` is unchanged.
3. **IDs, debt and rows.** The marker is inline in the model row of
   its parent. A Date reserves no ID, adds no pending unit, makes no
   task, gets no dedupe entry, adds no ledger reference and adds no
   row and no length field. So `AM'` and the bounds of B27 server
   item 3, the debt of B27 server item 7 and the queue order of B27
   server item 4 are unchanged. Only the text of the model row
   changes. The size charge of a nested slot is the key and the ISO
   text. Its limit tests are in the element and lazy branches, which
   the input does not reach (LLP 0159 B26, "Charges and service").
4. **`MD-P`.** A Date makes no task, no timing row, no forwarder call,
   no import row and no debug row. So `N` is first on main as in B27
   server item 5, and B27 server item 6 holds.

**Client.**

1. **Decode.** Case `D` returns `new Date(Date.parse(value.slice(2)))`
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   The case has no development branch. It reads no chunk and makes no
   handler, readiness edge or listener (LLP 0159 B26, "Revival and
   induction"). The revival keeps the own record field or array index
   (`Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:6530@f732f2ad70f3`).
2. **Debug writes.** A Date is never a chunk value. It is not an
   array, has no async-iterator method and has no `$$typeof`. So the
   move of chunk entries and `addAsyncInfo` never write to it, and
   B27 client item 2 is unchanged.
3. **Root, retention and callbacks.** The parse of the root reads no
   chunk for `$D`, and a Date adds no chunk and no retain. So B27
   client items 3–5 are unchanged.
4. **Projection.** Each new Date decodes to a fresh client Date with
   the time value `t`, one allocation per slot. It is not the
   authored object (LLP 0159 B26, LLP 0133 B1). The proposed comparison would preserve the decoded authored value
   across the two profiles and production. B30 adds no metadata. The
   open agreement and liveness transfer uses B27 client items 6–7.

**Proposed transfer.** The open B2–B7 correspondence concerns `MDD`
and `MDD-P`, with the word, bounds, debt, routing, retention and
agreement of B27 and one decoded Date per new slot. A Date adds no ID, debt unit,
capture, row, metadata or readiness edge. No new observation and no
ruling.

**Limits.**

- **Dates in item and return trees, or as a whole item or return.**
  The production outcome domain of B1 is that of LLP 0107, which has
  no Date. [LLP 0126](0126-flight-iterator-producer.explainer.md) B10
  and B11 give the certificate for nested Dates in the item trees and
  record returns of one single-shot field. B35 gives it for `MT`,
  `MDT` and `MDT-P`, whose ordinary part has no Date. B36 gives it
  beside the Dates of B30 and the other root families of B28–B34, in
  development only. A Date as a whole item or return stays open.
- **Shared and invalid Dates.** Open. A shared Date breaks B27 input
  item 2. An invalid Date has the observation rule of LLP 0159 B27,
  not a positive transfer.
- **Registry symbols.** B30 admits no symbol. In `MD-P` a symbol
  queues an import row, and the flush writes import rows before debug
  rows (lines 6203 and 8050 of `ReactFlightServer.js`). So `N` need not
  be first on main. B32 adds symbols to `MD` and `MD-P` with no Date.
  B33 adds them beside Blob fields and Dates. B34 adds them beside
  Dates with no Blob field.
- **Blob fields, the other families, the other profiles and the
  renderer lift.** As in B27. B30 makes no claim with the fields of
  B28 or B29. B31 adds its Dates to them.

### B31: Development mixed roots with Blob fields and valid Date leaves, `MDBD`, `MDBD-P`, `MDBQD` and `MDBQD-P`

Prose-only. B31 proposes adding the valid Dates of B30 to the roots of B28 and
B29. It is a source explanation at the pin of a proposed extension to arbitrary finite number
of handles, Blob fields, Promise fields, Dates, windows, items, calls
and ordinary nodes. It reads committed source only. It uses no build,
probe, model or gate, and it adds no runtime evidence. No model checks
it. B31 adds no registry symbol, and B32 makes no claim with Blob
fields or Dates. B33 joins them.

**Inputs.** An input of `MDBD` is an input of `MDB`, and an input of
`MDBD-P` is an input of `MDB-P`. An input of `MDBQD` is an input of
`MDBQ`, and an input of `MDBQD-P` is an input of `MDBQ-P`, with
`n ≥ 0` direct fields as in B29. Each input has the change of B30 to
B27 input item 1: the ordinary part can also hold valid Dates, under
these terms.

1. **Placement.** B30 input item 1 holds for each new Date: it is the
   value of an own field of `R` or of a record of the ordinary part,
   or the element at an own index of a dense array of the ordinary
   part. B28 and B29 input item 1 put every Blob and every Promise at
   a root field. So a Date is not a Blob field or a Promise field, not
   a Promise result and not inside the data of a Blob. If each new
   Date is replaced by `null` at its own slot, the result is an input
   of `MDB`, `MDB-P`, `MDBQ` or `MDBQ-P`.
2. **Singly held and Date premises.** B30 input items 2 and 3 hold for
   each new Date. DS of B30 input item 4 is needed only for a claim
   that compares the bytes of the Date text.
3. **The Blob and Promise premises.** The premises of B28 and B29
   (HD, SB, FT, direct fulfillment, DI, DN for the Promise jobs and,
   in `MDBQD-P`, NL) hold unchanged. They name Blob and Promise steps
   only.

B31 adds no premise.

**Server.**

1. **Walk.** A Date slot is in the ordinary part, so only the root
   walk visits it. The retry of a task `q` walks only its Blob `β`
   (B29 server item 3), and the Blob retry walks only the array that
   `serializeBlob` made (B28 server item 2). At the slot the steps
   are those of B30 server items 1 and 2: one `toJSON` call, the
   development warning skipped by its Date test, and the string branch
   that returns `$D` and the ISO text through
   `serializeDateFromDateJSON`
   (`Source packages/react-server/src/ReactFlightServer.js:4089@f732f2ad70f3`).
   There is no dedupe entry and no capture. The record checks of the
   parent read no field values, so a Date beside a Blob or Promise
   field changes neither field's steps.
2. **Counts.** A Date reserves no ID, adds no pending unit, makes no
   task and adds no ledger reference, row or length field. Its steps
   read the time value of the Date, not a host clock, and a Date makes
   no task, so it adds no clock read. So the per-field tables of B28
   server item 3 and B29 server item 6, the bounds `AMB + Δ` and
   `AMBQ + Δ`, the count `P` and `Δ` of B27, and the debt of B28
   server item 7 and B29 server item 10 are unchanged. Only the text of
   the model row of `R` changes.
3. **Order.** A Date queues nothing. So the Blob and Promise blocks,
   the FIFO bounds and the merged word of B28 server item 5 and B29
   server item 8, `N` first on main in `MDBD-P` and `MDBQD-P`, the
   ledger bridge of B28 server item 6 and B29 server item 9, and the
   close are unchanged.
4. **Timing rows.** The number of `D` rows and the ID of each are
   those of B28 and B29. The value `x` in each payload is a difference
   of host clock reads. B31 does not claim that these values are equal
   between two runs, or between an input and its `null` replacement.
   FT keeps each value finite.

**Client.**

1. **Decode.** Each Date slot decodes in the parse of chunk 0 by case
   `D`, as in B30 client item 1. It reads no chunk and adds no handler,
   dependency, listener or retain.
2. **Grant.** So the dependencies of chunk 0 are those of B28 client
   item 4, one for each direct `b` that the parse finds missing, and
   none for a Promise field (B29 client item 2). The root is granted
   at the same step as in B28 client item 6 and, with `n = 0`, as in
   the case `n = 0` of B29.
3. **Patch scope.** A reference wake writes only the slot of its own
   reference: a direct Blob field of `R`, or the value of a chunk `q`
   (B28 client item 3, B29 client item 6). No reference names a Date
   slot. The parse of chunk 0 writes each Date once. So no wake reads
   or writes a Date slot.
4. **Retention and metadata.** A Date adds no chunk and no retain, so
   B28 client item 5 and B29 client item 9 hold unchanged. A Date is
   never a chunk value and gets no `_debugInfo` (B30 client item 2).
   The transfers, the moves, `_children` and the timing entries of
   B28 and B29 are unchanged. No ruling on metadata.
5. **Projection.** The decoded root is that of B28 or B29, with each
   Date slot a fresh client Date with the time value `t` of its Date
   (B30 client item 4). This epoch observation does not need DS.

**Proposed transfer.** The open B2–B7 correspondence concerns `MDBD`,
`MDBD-P`, `MDBQD` and `MDBQD-P`, with the counts, bounds, word, debt, routing,
grant, retention and agreement of B28 or B29 and one decoded Date per
new slot. Against the input with each Date replaced by `null`, the
counts of IDs, pending units, captures, rows, timing rows, dependencies
and retains are the same. The row text and the timing values can
differ. No new observation and no ruling.

**Limits.**

- **Dates elsewhere.** Shared Dates and invalid Dates are open, as in
  B30. B36 adds nested Dates in item trees and record returns
  (`MDBDT`, `MDBQDT` and their `-P` classes). Whole-item and
  whole-return Dates stay open.
- **Registry symbols.** B31 admits no symbol. B33 adds the symbols of
  B32 to these roots.
- **Blob, Promise and other families, profiles and the renderer
  lift.** As in B28 and B29.

### B32: Development mixed roots with registry symbol leaves, `MDS` and `MDS-P`

Prose-only. B32 proposes adding ordinary registry symbols at the ordinary record
fields and array indices of the roots `MD` and `MD-P` of B27. It is a
source explanation at the pin for every finite number of handles,
symbols, keys, items, calls and ordinary nodes. It reads committed
source only. It uses no build, probe, model or gate, and it adds no
runtime evidence. No model checks it. B32 is separate from B28–B31. It
makes no claim about an input with symbols and Blob fields or Dates.
B33 makes that claim with Blob fields, and B34 with Dates and no Blob
field.

**Inputs.** An input of `MDS` is an input of `MD`, and an input of
`MDS-P` is an input of `MD-P`, with one change to B27 input item 1:
the ordinary part can also hold registry symbols under these terms.

1. **Placement.** Each new symbol is the value of an own field of `R`
   or of a record of the ordinary part, or the element at an own index
   of a dense array of the ordinary part. It is not an item, a return
   `ri` or a node of an item or return tree. B27 admits no Map, Set or
   Promise, so a symbol is also not a collection member or a Promise
   result. If each new symbol is replaced by `null` at its own slot,
   the result is an input of `MD` or `MD-P`.
2. **Keys.** Each new symbol is `Symbol.for(key)` for a string `key`
   other than `'react.transitional.element'`. That key gives the
   element sentinel of the pin, which is not an ordinary definition
   (LLP 0133 Boundary contract). Keys can repeat, so several slots can
   hold one symbol. A symbol is a primitive, so a repeat is not an
   alias, and B27 input item 2 is unchanged. Let `S` be the set of
   distinct keys.
3. **Host.** On the server, `Symbol.for` and the `description` getter
   of `%Symbol.prototype%` are unmodified. On the client, `Symbol.for`
   and string `slice` are unmodified.

There is no new development premise. DN, AH, MS and S of B27 are
unchanged. B32 adds no Date, Blob or other leaf.

**Server.**

1. **Walk.** For a slot with symbol `s`, `resolveModel` reads no
   `toJSON`, because `s` is not an object (lines 3572–3581 of
   `Source packages/react-server/src/ReactFlightServer.js:3567@f732f2ad70f3`).
   The development block needs `typeof` `object` for the slot value
   (line 3588), so it makes no capture. In the destructive render the
   `__proto__` warning (line 4745) needs that key, which the key
   restrictions of LLP 0107 exclude. The sentinel test (line 4756) is
   false by input item 2. The value then reaches the symbol branch
   (`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`),
   which has no development code and no size charge. The record checks
   of the parent read its prototype, its property descriptors and its
   symbol keys, not the field values. So the count `P` of B27 server
   item 2 and `Δ = 2P × (4S + 7)` are unchanged. These steps are the
   same in both profiles.
2. **First key and repeats.** Only the root walk visits a symbol slot
   (B27 input item 1: no Promise retry and no outline). At the first
   visit of a key, `writtenSymbols` has no entry. The registry test
   passes by input item 3. The branch adds one pending unit, reserves
   one ID, queues one import row and records the ID
   (`Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`,
   line 5580). At a later visit of the same key the map has the ID, and
   the branch returns the `$` marker of that ID only. So the request
   has `|S|` new IDs, `|S|` new regular units and `|S|` import rows, in
   the order of the first visits of the root walk. The new IDs come
   between the other reservations of the root walk, so `si = i` need
   not hold. The row is the hex ID, a colon, the JSON string of `$S`
   and the key, and LF (LLP 0133 B2). It has no length field. The debug
   serializer also reads `writtenSymbols`
   (`Source packages/react-server/src/ReactFlightServer.js:7091@f732f2ad70f3`).
   No warning fires at a symbol slot, and each warning of B27 server
   item 2 passes only strings to `console.error`, so no symbol of the
   input reaches the debug serializer.
3. **IDs and lengths.** The largest reserved ID is at most
   `AM' + |S| + Δ`, with `AM'` of B27 server item 3. Require
   `AM' + |S| + Δ ≤ 2^31 - 1`. The main length bound and `H` of B27
   server item 3 are unchanged.
4. **Ledgers in `MDS-P`.** At the first visit of a key the branch
   calls `Symbol.for`, the `description` getter, `emitSymbolChunk` and
   `writtenSymbols.set`. `emitSymbolChunk` encodes the row and calls
   `queueImportRow` (line 5580), which pushes the row and calls
   `teeWireRow`
   (`Source packages/react-server/src/ReactFlightServer.js:1000@f732f2ad70f3`),
   which writes nothing without a tee. So the first visit calls no
   ledger code. B12 item 4 covers a hit in `writtenSymbols`: it also
   calls no ledger code. The written symbols and the import queue
   are fields of J5. So B27 server item 6 holds: every dirty reference
   stays `null`, and the ledger queue stays empty (J2).
5. **Debt and close.** The regular units are those of B27 server
   item 7 plus `|S|`. The import loop removes one unit for each row it
   writes (line 8053 of
   `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
   Close needs a regular count of zero
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`),
   so every import row is written before close. The debug units are
   those of B27. Import rows are not on the regular queue, so the last
   regular row is the last `C`, as in B27.
6. **Main word.** The regular and debug queues hold the words of B27
   server item 4. The import queue holds the `|S|` rows in the order
   of item 2. Each flush writes the import loop first, then the empty
   hint and ledger loops, the debug loop, the regular loop and the
   error loop. Main is the merge of LLP 0135 B2. After a `false` write
   in the import loop, the later loops of the same flush each still
   write at most one entry (LLP 0135 B2 item 2). So under the write
   results of LLP 0135 B2, which are free inputs there, an import row
   can come after the root row, and also after the last `C` (LLP 0133
   B2). These are queue consequences, not transport claims.
7. **`MDS-P`: `N` and the import rows.** B27 server item 5 puts `N`
   first on main because the import queue is empty. With `|S| ≥ 1`
   that premise fails, and this item replaces it.
   - **Facts.** The request constructor queues `N` on the debug queue
     (`Source packages/react-server/src/ReactFlightServer.js:924@f732f2ad70f3`,
     line 940) before `startWork` schedules the first pass as a
     microtask
     (`Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`).
     `pipe` calls `startFlowing` (line 217 of
     `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:210@f732f2ad70f3`),
     which sets the destination and flushes at once
     (`Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`).
     A flush with no destination writes nothing to main. There is no
     debug channel, so the debug loop of the main flush writes the
     debug rows. The root task ends in the first pass, because `R`
     has no Promise. B1 item 3 forbids a Flight API call in generator
     code, so `pipe` is not called inside the root walk. So the first
     flush `F1` with a destination runs either (A) before the first
     pass, or (B) after the root task ends.
   - **Lemma.** Let `m` be the number of import rows that `F1`
     writes. Main is `imp_1 … imp_m`, then `N`, then the other rows.
     In case (A) `m = 0`. In case (B) `1 ≤ m ≤ |S|`.
   - **Source explanation.** No row is on main before `F1`. `N` is the first entry
     of the debug queue. (A) The root task has not run, so the import
     queue is empty, and `F1` writes `N` before any import row, as in
     B27 server item 5. Each import row is queued later, so it follows
     `N`. (B) The import queue holds all `|S|` rows. The import loop
     writes rows `1..m`. If a write returns `false`, the row that
     returned it counts in `m`. The hint and ledger loops are empty.
     The debug loop then writes at least its first entry, `N`
     (LLP 0135 B2 item 2). Rows `m+1..|S|` stay at the head of the
     import queue, so a later flush writes them after `N`. No regular
     or error row precedes `N` in either case.
   - **Consequence.** `N` is the first non-import row on main. `N` is
     the first row on main exactly when `m = 0`. The pinned source
     does not fix `m`: it depends on the time of `pipe` against the
     first-pass microtask and on the write results of `F1`. B32
     assumes neither case.

   In `MDS` there is no `N`, so this item does not apply. The other
   items of B27 server item 5 hold: a symbol makes no task, timing row,
   forwarder call or debug row.

**Client.**

1. **Install.** A symbol row has no tag, so it reaches `resolveModel`
   at its ID
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`),
   which first runs the stream debug step. If no chunk exists, the row
   installs a recipe with no retain. If a parse of chunk 0 read the ID
   first, the chunk is PENDING with a retain
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`).
   The row then removes that retain, initializes the chunk and wakes
   the references of chunk 0
   (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   This is the path of LLP 0133 B3.
2. **Decode.** The `$` marker of an ID has a lowercase hex digit after
   `$`, which no case label names. So it reaches the default case of
   `parseModelString` (lines 3367–3370 of
   `Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`),
   which reads the chunk through `getOutlinedModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   The parse of the row gives case `S`, which returns
   `Symbol.for` of the key
   (`Source packages/react-client/src/ReactFlightClient.js:3113@f732f2ad70f3`).
   The case has no development branch and reads no chunk. A slot that
   finds the chunk PENDING adds one dependency to chunk 0, and the
   wake fills that slot in place (LLP 0133 B3). Each slot of a key gets
   the registry symbol of that key, so a repeated key gives the same
   symbol at each of its slots (LLP 0133 B4).
3. **Debug data.** The value of a symbol chunk is the JSON string or
   the symbol. `addAsyncInfo` and the move of chunk entries write only
   to an object value, so the entries stay on the symbol chunk
   (`Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:675@f732f2ad70f3`).
   A development `then` on a PENDING symbol chunk writes only that
   chunk's `_debugInfo` (B27 client item 5).
   `transferReferencedDebugInfo` copies each entry of a symbol chunk
   once into `_debugInfo` of chunk 0, when the parse of chunk 0 reads
   an initialized symbol chunk (line 2832) or a reference of chunk 0
   wakes (line 2266)
   (`Source packages/react-client/src/ReactFlightClient.js:2622@f732f2ad70f3`).
   The value of chunk 0 is the record `R`, so these entries stay on
   chunk 0. In `MDS-P` each read also pushes the symbol chunk to
   `_children` of chunk 0 (lines 2690–2694 of
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   So no decoded authored value gets debug data. The debug fields of
   chunk 0 and of each symbol chunk are outside the projection of B27
   client item 6. No ruling on metadata.
4. **`N` in `MDS-P`.** The `N` case only sets `_timeOrigin`
   (`Source packages/react-client/src/ReactFlightClient.js:6026@f732f2ad70f3`).
   Case `S` does not read it. The client reads it only for debug times
   (lines 5193 and 5393). So a symbol row before `N` changes only debug
   data, and no decoded value, dependency or retain.
5. **Root and grant.** This amends B27 client item 3. Each symbol ID is
   read only by the root row. The parse of chunk 0 runs at row 0 when
   chunk 0 has a listener, and otherwise at the first `then`. If a
   symbol row has not arrived at that parse, the parse makes a PENDING
   chunk with a retain, and chunk 0 is BLOCKED until the last such row.
   Otherwise chunk 0 initializes in that parse. In both cases the value
   is the production value (LLP 0133 B3).
6. **Retention.** This amends B27 client item 4. Each PENDING symbol
   chunk adds one to the count of B27 client item 4, and its row
   removes one. So the count is still at least one from `getRoot` to
   the last `C`. Take an import row that is dispatched after the last
   `C`. The root row precedes the last `C` on main, so chunk 0 has a
   row:
   - **BLOCKED.** Its parse read this ID before the row, so the chunk
     is PENDING with a retain, and the response is held.
   - **INITIALIZED.** Not possible: the parse read this ID, and chunk 0
     could not initialize before this row.
   - **A recipe.** Its reason names the response (line 1033 of
     `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
     So if the program holds chunk 0, the response is held and the row
     is processed. If it does not, it can observe nothing more of the
     root, and only the root row reads a symbol ID. So a dropped row
     changes no observation.

   After the last regular row and the last import row, main carries
   only diagnostic rows and EOF, as in B27 client item 4.
7. **Callbacks, agreement and liveness.** The proposed transfer uses
   B27 client items 5–7. A
   symbol row calls no controller and gives no value to a listener. The
   decoded root is that of B27, with each symbol slot the registry
   symbol of its key.

**Proposed transfer.** The open B2–B7 correspondence concerns
`MDS` and `MDS-P`,
with `|S|` more IDs, regular units and import rows in the order of the
first visits of the root walk, no capture, debug unit, timing row or
ledger row, the bound `AM' + |S| + Δ`, the main word of B27 with the
import rows merged by LLP 0135, the lemma of server item 7 in place of
`N` first on main, and one registry symbol per key on the client. No
new observation and no ruling.

**Limits.**

- **Symbols in item or return trees, or as a whole item or return.**
  Open. The production outcome domain of B1 is that of LLP 0107, which
  has no symbol. A production certificate for a symbol outcome is the
  first missing fact.
- **The element sentinel.** Open. Its key has the element behaviour of
  LLP 0133 Boundary contract.
- **Symbols with Blob fields or Dates.** B32 makes no claim with the
  fields of B28 or B29 or the Dates of B30 and B31. B33 covers symbols
  beside the fields of B28 or B29, with or without the Dates of B31.
  B34 covers symbols beside the Dates of B30 with no Blob field.
- **The other families, the other profiles and the renderer lift.** As
  in B27.

### B33: Development mixed roots with registry symbols beside Blob fields and Dates, `MDSB`, `MDSB-P`, `MDSBQ` and `MDSBQ-P`

Prose-only. B33 proposes putting the registry symbols of B32 in the roots of B28
and B29, with or without the Dates of B31. It is a source explanation at the pin of a proposed extension to arbitrary finite number of handles, Blob fields,
Promise fields, Dates, symbols, keys, windows, items, calls and
ordinary nodes. It reads committed source only. It uses no build,
probe, model or gate, and it adds no runtime evidence. No model checks
it.

**Inputs.** An input of `MDSB` is an input of `MDB` or `MDBD`, and an
input of `MDSB-P` is an input of `MDB-P` or `MDBD-P`, with `n ≥ 1`
direct fields. An input of `MDSBQ` is an input of `MDBQ` or `MDBQD`,
and an input of `MDSBQ-P` is an input of `MDBQ-P` or `MDBQD-P`, with
`n ≥ 0` direct fields and at least one Promise field. Each input also
has the change of B32 to B27 input item 1: the ordinary part can also
hold registry symbols, under these terms.

1. **Placement.** B32 input item 1 holds for each new symbol: it is
   the value of an own field of `R` or of a record of the ordinary
   part, or the element at an own index of a dense array of the
   ordinary part. B28 and B29 input item 1 put every Blob and every
   Promise at a root field, and B31 input item 1 puts every Date at an
   ordinary slot. So a symbol is not a Blob, Promise or Date slot, not
   a Promise result and not inside the data of a Blob. If each new
   symbol is replaced by `null` at its own slot, the result is an
   input of B28, B29 or B31. If each Date is replaced by `null` at its
   own slot, the result is an input of this class with no Date.
2. **Keys and host.** B32 input items 2 and 3 hold: each key is a
   string other than `'react.transitional.element'`, keys can repeat,
   and `Symbol.for`, the `description` getter and string `slice` are
   unmodified. `S` is the set of distinct keys.
3. **The other premises.** The premises of B28 and B29 (HD, SB, FT,
   direct fulfillment, DI and DN for the Promise jobs) hold unchanged.
   In `MDSBQ-P`, NL of B29 input item 8 holds as a premise only. B33
   makes no claim that a Node run reaches it. The Date premises of B31
   input item 2 hold for each Date, and DS is needed only for a claim
   that compares the bytes of the Date text. DN, AH, MS and S of B27
   are unchanged.

B33 adds no premise.

**Server.**

1. **Walk.** Symbol, Date, Blob and Promise slots are in the ordinary
   part or at root fields, so only the root walk visits them. The
   retry of a task `q` walks only its Blob `β` (B29 server item 3),
   and the Blob retry walks only the array that `serializeBlob` made
   (B28 server item 2). At each slot the steps are those of B32 server
   item 1, B31 server item 1, B28 server item 1 or B29 server item 1.
   The record checks of the parent read no field values (B32 server
   item 1). So no slot changes the steps of another slot, and `P` and
   `Δ = 2P × (4S + 7)` of B27 are unchanged.
2. **Distinct IDs.** Every reservation of the class takes
   `request.nextChunkId++` of the one counter (B3): the task of each
   `q`
   (`Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`),
   the definitions of each Blob (B28 server item 3) and each new key
   (line 5371 of
   `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`).
   So the symbol IDs, each `q`, each `b`, the Blob definition IDs and
   each `si` are pairwise distinct, and none is 0. The symbol IDs come
   between the other reservations of the root walk in walk order, so
   `si = i` need not hold. A repeated key finds its ID in
   `writtenSymbols` and reserves none (B32 server item 2).
3. **IDs and lengths.** The largest reserved ID is at most
   `AMBQ + |S| + Δ`, with `AMBQ` of B29 server item 7. With no Promise
   field `AMBQ = AMB`, and with no direct field `AMB = AM'`. Require
   `AMBQ + |S| + Δ ≤ 2^31 - 1`. A Date adds no ID. The main length
   bound and `H` are those of B28 and B29.
4. **Debt and timing rows.** The regular units are those of B27, plus
   the per-Blob counts of B28 server item 3, plus the per-field counts
   of B29 server item 6, plus `|S|`. The debug units are those of B27.
   In the `-P` profiles there is one `D` row at each `b` and each `q`,
   and none at a symbol or Date slot. B33 makes no claim on the timing
   values (B31 server item 4).
5. **Queues and the main word.** The import queue holds the `|S|`
   symbol rows in the order of the first visits of the root walk. All
   of them are queued in the root walk. The regular queue holds the
   word of B27 and the Blob and `q` blocks, with the FIFO bounds of
   B28 server item 5 and B29 server item 8. The debug queue holds `N`
   in the `-P` profiles, then the captures. The hint queue is empty.
   The ledger queue is empty in the `-P` profiles by the bridge of B28
   server item 6 and B29 server item 9 and by B32 server item 4: no
   symbol step, at a first visit or a hit, calls ledger code. Main is
   the merge of LLP 0135 B2, and each flush writes the import, hint,
   ledger, debug, regular and error loops in that order
   (`Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
   So an import row can come after the root row, after a Blob or `q`
   block and after the last `C`. Import rows are not regular. The last
   regular row is the last `C`, the model at some `q` or the model at
   some `b`.
6. **`MDSB-P` and `MDSBQ-P`: `N` the first non-import row.** The proposed transfer uses the B32 server item 7 case split with
   these facts about the new fields.
   The request constructor queues `N` first on the debug queue, before
   `startWork` schedules the first pass, and `pipe` flushes at once
   (B32 server item 7). The root walk is synchronous. The code that
   runs in it is the unmodified Date `toJSON` (B30), the host Blob
   steps under HD, the native `then` registration on each exact `p`
   (B29 server item 1) and generator code under B1 item 3. None of
   these calls `pipe`. With Promise fields the root task also ends in
   the first pass, because the default arm returns `$@` and `q`
   (B29 server item 1). So the first flush `F1` with a destination
   runs (A) before the first pass, with an empty import queue and
   `m = 0`, or (B) after the root walk, with all `|S|` import rows
   queued and `1 ≤ m ≤ |S|` of them written. In case (B) the hint and
   ledger loops are empty, and the debug loop writes at least its
   first entry `N` (LLP 0135 B2 item 2). A Blob or `q` row that is
   queued before `F1` is written only in the regular loop, after `N`.
   The proposed order is `imp_1 … imp_m`, then `N`, then the other
   rows. It would make `N` the first non-import row, and the first
   row on main exactly when `m = 0`. The pinned source does not fix `m`. B33 assumes neither
   case.
7. **Close.** Close needs a regular count of zero
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`),
   and the import loop removes one unit for each row it writes
   (B32 server item 5). The proposed accounting requires each import
   row, Blob and `q` block and `C` to be written before close and
   cache abort.
   The symbol units only delay the abort, so each Blob abort listener
   is still removed by its own done step (B28 server item 7, B29
   server item 10). The development branch keeps main open for the
   debug units, and the drain service is the premise for paying the
   debug debt. The proposed close order puts EOF after all rows.

**Client.**

1. **Time origin before timing entries in the `-P` profiles.** The `N`
   row sets `_timeOrigin`
   (`Source packages/react-client/src/ReactFlightClient.js:6026@f732f2ad70f3`).
   The client reads it for the timing entry of a `D` row (line 5193),
   in `initializeDebugChunk` at the dispatch of that row
   (`Source packages/react-client/src/ReactFlightClient.js:1117@f732f2ad70f3`),
   and for IO info (line 5393), which no row of this class carries.
   Every `D` row is at a `q` or a `b`, so it is regular and follows
   `N` on main (server item 6). Case `S` and case `D` read no time
   origin. The proposed time-origin transfer would read each timing
   entry with the server time origin.
   B33 makes no claim on the timing values (FT, B31 server item 4).
2. **Root waits.** The root row is parsed once: at row 0 in the fill
   form, at the first `then` in the subscription form. Each `$` marker
   of a symbol reaches the default case (lines 3367–3370 of
   `Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`),
   and each `$B` marker of a direct `b` reaches case `B`
   (`Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`).
   Both read the chunk through `getOutlinedModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   A chunk that is absent becomes PENDING with a retain. A PENDING
   chunk adds a wait through `waitForReference` on the same
   `initializingHandler`, which adds one dependency for each such slot
   (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
   So the dependencies of chunk 0 are one for each direct `b` and one
   for each symbol slot, not key, that the parse finds absent or
   PENDING. A `$@` marker returns chunk `q` with no dependency
   (`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`),
   and a Date slot adds none (B31 client item 1). Each wake fills only
   its own slot, removes one dependency and initializes chunk 0 when
   the count is zero
   (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
   line 2273). The proposed root grant in the fill form is at row 0
   for zero debt, or in the dispatch of the last model row at a
   missing `b` or import row at a missing symbol. The proposed
   subscription grant is in the first `then` or such a dispatch. This amends B27 client item 3, B28 client items 4 and
   6, and B29 client items 4 and 5 for `n = 0`. A symbol row that
   finds no chunk installs a recipe with no retain. A symbol row that
   finds a PENDING chunk, which only the root parse makes, removes its
   retain, initializes it and wakes the root
   (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   No `D` row is at a symbol ID.
3. **Retention after the last `C`.** Every PENDING chunk, at a symbol,
   a direct `b`, a `q` or the `b` of a Promise field, holds one retain
   (`Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`).
   Take a regular or import row that is dispatched after the last `C`.
   - **Chunk 0 a recipe** (subscription form, before the first `then`).
     Its reason holds the response (line 1033 of
     `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
     So the row is processed if the program holds chunk 0. If it does
     not, the row changes no observation, because only the root reads
     a symbol ID or a `q`.
   - **Chunk 0 BLOCKED.** Each missing symbol or `b` that it reads is
     PENDING with a retain, so the response is held.
   - **Chunk 0 INITIALIZED.** No symbol or direct `b` row remains,
     because the parse read them all.
   - **A `q` or its `b`.** The proposed retention uses B29 client item 9 and the
     hand-off of the retain from `q` to `b` in one synchronous step. A
     symbol reads no `q` or `b`.

   After the last regular row and the last import row, main carries
   only diagnostic rows and EOF.
4. **Registrations.** The development `then`
   (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`)
   on chunk 0 and on each exposed `q` makes one wrapper for each
   registration in these source cases. The proposed delivery rule
   calls each wrapper once in a later job, in registration order
   (B27 client item 5, B29 client item 8). A symbol adds no
   exposed chunk and no authored registration. A development `then`
   on a PENDING symbol chunk writes only that chunk's `_debugInfo`
   (B32 client item 3). A grant by a symbol wake also runs the
   listeners in a later job. So each call of the program is at a step
   boundary of every controller.
5. **Metadata scope.**
   - **`_debugInfo` of chunk 0.** Its own entries and the entries of
     each symbol chunk, each once, with component entries skipped
     (`Source packages/react-client/src/ReactFlightClient.js:2622@f732f2ad70f3`),
     copied when the parse reads an initialized symbol chunk
     (line 2832) or a symbol wake fills its slot (line 2266). A `b`
     adds none: its entries move to its internal array when it
     initializes with no listener, before its wake (B28 client item
     3). A `q` adds none: `$@` copies nothing.
   - **`_receivedDebugInfo` of chunk 0.** Made at the first copy call,
     from a symbol or a direct `b` read.
   - **`_children` in the `-P` profiles.** Chunk 0 gets one push for
     each symbol slot read, a repeated key included, for each direct
     `b` read and for each `$@` marker (lines 2690–2694 of
     `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
     lines 3086–3093). Chunk `q` gets its `b`.
   - **Other chunks.** The stream debug entries and the debug `then`
     entries of a symbol chunk stay on it (B32 client item 3). The
     entries of `b` are on its internal array, those of `q` on chunk
     `q`, and the timing entries on the debug chunks of `q` and `b`.
   - No decoded authored value gets debug data, except the handle
     `_debugInfo` of B27 client item 2. No ruling on metadata.
6. **Projection, agreement and liveness.** The proposed comparison
   uses the decoded root of B28 or B29 with each Date slot a fresh client Date with the time
   value `t` of its Date (B31 client item 5) and each symbol slot
   `Symbol.for` of its key, so a repeated key gives the same symbol.
   The open agreement and progress transfers use B27 client items 6
   and 7, B28 client item 8, B29 client item 10 and B32 client item 7.

**Proposed transfer.** The open B2–B7 obligations for `MDSB`,
`MDSB-P`, `MDSBQ` and `MDSBQ-P` use distinct IDs from one counter, the bound
`AMBQ + |S| + Δ`, the regular units of B28 and B29 plus `|S|`, the
debug units of B27, one `D` row at each `q` and `b` in the `-P`
profiles, `N` the first non-import row in place of `N` first on main,
the root waits of client item 2, the retention of client item 3, the
metadata scope of client item 5, and one registry symbol per key and
one client Date per Date slot. No new observation and no ruling.

**Limits.**

- **Symbols beside Dates with no Blob field.** B33 needs a direct or
  Promise Blob field. B34 covers these inputs.
- **Symbols and Dates elsewhere.** Symbols in item or return trees,
  the element sentinel key, whole-item or whole-return Dates, and
  shared or invalid Dates are open, as in B30 and B32. B36 adds nested
  Dates in item trees and record returns to these roots.
- **NL.** B33 does not show that a Node run reaches the null lookup
  of B29 input item 8.
- **Byte claims.** The bytes of the timing values, and the bytes of
  the Date text without DS, are not claimed.
- **The other families, profiles, failure and the renderer lift.**
  Hints, aliases, shared identities, outcome extras, failure, abort,
  malformed input and the renderer lift are open, as in B28, B29 and
  B32.

### B34: Development mixed roots with registry symbols and valid Dates, `MDSD` and `MDSD-P`

Prose-only. B34 proposes putting the registry symbols of B32 and the valid Dates
of B30 together in the roots `MD` and `MD-P` of B27, with no Blob field
and no Promise field. It is a source explanation at the pin for
every finite number of handles, symbols, keys, Dates, items, calls and
ordinary nodes. It reads committed source only. It uses no build,
probe, model or gate, and it adds no runtime evidence. No model checks
it. B34 joins B30 and B32 directly. It does not read B33, whose inputs
need a direct or Promise Blob field.

**Inputs.** An input of `MDSD` is an input of `MD`, and an input of
`MDSD-P` is an input of `MD-P`, with the change of B30 and the change
of B32 to B27 input item 1: the ordinary part can also hold valid
Dates and registry symbols, under these terms.

1. **Placement.** B30 input item 1 holds for each Date, and B32 input
   item 1 holds for each symbol. Each is the value of an own field of
   `R` or of a record of the ordinary part, or the element at an own
   index of a dense array of the ordinary part. B27 admits no Blob,
   Promise, Map or Set, so neither is a Blob or Promise field, a
   Promise result or a collection member. If each symbol is replaced
   by `null` at its own slot, the result is an input of `MDD` or
   `MDD-P`. If each Date is replaced by `null` at its own slot, the
   result is an input of `MDS` or `MDS-P`.
2. **Dates.** B30 input items 2 and 3 hold for each Date: it is singly
   held, the Date premises of LLP 0159 B26 hold, and the client Date
   globals and string `slice` are unmodified. DS of B30 input item 4 is
   needed only for a claim that compares the bytes of the Date text.
3. **Symbols.** B32 input items 2 and 3 hold: each key is a string
   other than `'react.transitional.element'`, keys can repeat, and
   `Symbol.for`, the `description` getter and string `slice` are
   unmodified. `S` is the set of distinct keys.

B34 adds no premise. DN, AH, MS and S of B27 are unchanged. HD, SB,
direct fulfillment, DI and NL of B28 and B29, and FT for Blob and `q`
rows, name Blob and Promise steps, and the input has none.

**Server.**

1. **Walk.** Only the root walk visits a symbol or Date slot (B27
   input item 1: no Promise retry and no outline). At a Date slot the
   steps are those of B30 server items 1 and 2: one `toJSON` call, the
   development warning skipped by its Date test, and `$D` with the ISO
   text. At a symbol slot they are those of B32 server item 1: no
   `toJSON` call, no capture, and the symbol branch. The record checks
   of a parent read no field values (B32 server item 1). So no slot
   changes the steps of another slot, and `P` and
   `Δ = 2P × (4S + 7)` of B27 are unchanged.
2. **IDs and lengths.** A Date reserves no ID (B30 server item 3). The
   first visit of a key takes `request.nextChunkId++` of the one
   counter (line 5371 of
   `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`),
   and a later visit returns the `$` marker of that ID and reserves
   none (B32 server item 2). So the request has the IDs of B27 and
   `|S|` new IDs, pairwise distinct, none 0, in the order of the first
   visits of the root walk, and `si = i` need not hold. The largest
   reserved ID is at most `AM' + |S| + Δ`. Require
   `AM' + |S| + Δ ≤ 2^31 - 1`. This is the bound of B33 server item 3
   with empty Blob and Promise sums (`AMBQ = AMB = AM'`), but B34 gets
   it from B30 and B32. The inline `$D` text of a Date and a symbol
   row have no length field, so the main length bound and `H` of B27 are unchanged.
3. **Debt and close.** The regular units are those of B27 server
   item 7 plus `|S|`. The per-Blob counts of B28 server item 3 and the
   per-field counts of B29 server item 6 are empty sums, and a Date
   adds no unit. The debug units are those of B27. The import loop
   removes one unit for each row it writes, and close needs a regular
   count of zero (B32 server item 5). So every import row is written
   before close. Import rows are not regular, so the last regular row
   is the last `C`, as in B27 server item 7.
4. **Queues and the main word.** The import queue holds the `|S|`
   symbol rows in the order of the first visits of the root walk. The
   regular queue holds the word of B27 server item 4. A Date changes
   only the text of the model row of its parent. The debug queue holds
   `N` in `MDSD-P`, then the captures of B27. The hint queue is empty.
   In `MDSD-P` the ledger queue is empty: no Date step reaches a ledger
   arm (B30 server item 1), and no symbol step calls ledger code
   (B32 server item 4). The proposed transfer uses B27 server item 6. Main is the merge
   of LLP 0135 B2, as in B32 server item 6. So an import row can come
   after the root row and after the last `C`.
5. **No timing rows.** In `MDSD-P` the tasks are those of B27 server
   item 5. A Date and a symbol make no task, timing row, forwarder call
   or debug row. There is no Blob field and no `q`, so no `D` row is
   at a `b` or a `q`. So, as in B27 server item 5, no timing `D` row
   is queued.
6. **`MDSD-P`: `N` the first non-import row.** The proposed transfer of B32 server item 7 uses these Date cases. The request constructor
   queues `N` first on the debug queue before `startWork` schedules the
   first pass, and `pipe` flushes at once. `R` has no Promise, so the
   root task ends in the first pass. The root walk is synchronous. The
   code that runs in it at a Date slot is the unmodified `toJSON` and
   `toISOString` of B30 input item 3, and generator code is under B1
   item 3. Neither calls `pipe`. So the first flush `F1` with a
   destination runs (A) before the first pass, with `m = 0`, or (B)
   after the root task ends, with `1 ≤ m ≤ |S|`. Main is
   `imp_1 … imp_m`, then `N`, then the other rows. `N` is the first
   non-import row. It is the first row on main exactly when `m = 0`.
   The pinned source does not fix `m`, and B34 assumes neither case.
   This replaces `N` first on main of B30 server item 4. A Date
   changes the bytes of a model row, and LLP 0135 B2 takes the write
   results as free inputs. So B34 makes no claim that `m` is the same
   as for the input with each Date replaced by `null`.

   In `MDSD` there is no `N`, so item 6 does not apply.

**Client.**

1. **Decode.** The root row is parsed once: at row 0 when chunk 0 has
   a listener, and otherwise at the first `then` (B32 client item 5).
   A `$D` marker reaches case `D`
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`),
   which returns a new Date and reads no chunk (B30 client item 1). A
   `$` marker of a symbol ID reaches the default case of
   `parseModelString` (lines 3367–3370 of
   `Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`),
   which reads the chunk through `getOutlinedModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   The parse of the symbol row gives case `S`, which returns
   `Symbol.for` of the key (B32 client item 2).
2. **Root waits and grant.** A symbol chunk that is absent at the
   parse of chunk 0 becomes PENDING with a retain. Each symbol slot
   that finds it PENDING adds one dependency through
   `waitForReference`
   (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
   A Date slot adds no chunk, dependency, listener or retain. So the
   dependencies of chunk 0 are one for each symbol slot, not key, that
   the parse finds absent or PENDING, and no other. Each wake fills
   only its own symbol slot, removes one dependency and initializes
   chunk 0 when the count is zero
   (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
   line 2273). No reference names a Date slot, and the parse writes
   each Date slot once. So the root is granted in the parse if it has
   no dependency, and otherwise in the dispatch of the import row that
   removes the last one. This is B32 client item 5 with Dates. The
   value is the production value.
3. **Retention after the last `C`.** The proposed transfer uses B32 client item 6. A Date
   adds no chunk and no retain, so every PENDING chunk of this class
   other than those of B27 is a symbol chunk that the root parse made.
   Take an import row that is dispatched after the last `C`. If chunk
   0 is BLOCKED, its parse read this ID before the row, so the symbol
   chunk is PENDING with a retain, and the response is held. Chunk 0 cannot be INITIALIZED, because its parse
   read this ID. If chunk 0 is a recipe, its reason holds the response
   (line 1033 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   So the row is processed if the program holds chunk 0. If it does
   not, the row changes no observation, because only the root row
   reads a symbol ID. After the last regular row and the last import
   row, main carries only diagnostic rows and EOF.
4. **`N` in `MDSD-P`.** No `D` or `J` row arrives (B27 client item 1),
   so no timing entry reads `_timeOrigin`. Case `S` and case `D` read
   no time origin. So a symbol row before `N` changes only debug data
   (B32 client item 4), and no decoded Date depends on the place of
   `N`.
5. **Metadata scope.** The proposed transfer uses B32 client item 3. A Date is never a
   chunk value and gets no `_debugInfo` (B30 client item 2). So
   `_debugInfo` of chunk 0 gets its own entries and the entries of each
   symbol chunk, each once, when the parse reads an initialized symbol
   chunk or a symbol wake fills its slot. In `MDSD-P`, `_children` of
   chunk 0 gets one push for each symbol slot read, a repeated key
   included, and none for a Date slot. The other entries of a symbol
   chunk stay on it. No decoded authored value gets debug data, except
   the handle `_debugInfo` of B27 client item 2. No ruling on metadata.
6. **Projection, agreement and liveness.** The decoded root is that of
   B27, with each Date slot a fresh client Date with the time value
   `t` of its Date (B30 client item 4) and each symbol slot
   `Symbol.for` of its key, so a repeated key gives the same symbol.
   This proposed epoch observation needs no DS. The proposed transfer
   uses B27 client items 5–7 and B32 client item 7.

**Date steps.** In both profiles a Date adds or removes no ID, pending
unit, capture, task, row, length field, chunk, dependency, wait,
retain, wake, `_debugInfo` entry or `_children` push. It changes only
the text of the model row of its parent and its own decoded slot.

**Proposed transfer.** The open B2–B7 obligations for `MDSD` and
`MDSD-P` use `|S|` more IDs, regular units and import rows in the order of the
first visits of the root walk, the bound `AM' + |S| + Δ`, the debug
units of B27, no timing row, the lemma of B32 server item 7 in place of
`N` first on main, the root waits and retention of B32 for symbol
slots only, one registry symbol per key and one client Date per Date
slot. No new observation and no ruling.

**Limits.**

- **Symbols and Dates elsewhere.** Symbols in item or return trees,
  the element sentinel key, whole-item or whole-return Dates, and
  shared or invalid Dates are open, as in B30 and B32. B36 adds nested
  Dates in item trees and record returns to these roots.
- **Byte claims.** The bytes of the Date text without DS, and the
  value of `m`, are not claimed.
- **Blob and Promise fields.** B34 has none. B33 covers symbols beside
  them.
- **The other families, profiles, failure and the renderer lift.**
  Hints, aliases, shared identities, outcome extras, failure, abort,
  malformed input and the renderer lift are open, as in B27, B30 and
  B32.

### B35: Valid Dates in the outcomes of several single-shot fields, `MT`, `MDT` and `MDT-P`

Prose-only. B35 proposes extending
[LLP 0126](0126-flight-iterator-producer.explainer.md) B10 and B11
from the root `{sequence: g}` to the mixed roots of B27 with `k ≥ 2`
single-shot fields. It restates B10 item 3 and the job isolation of B2
with Date slots in outcomes, and uses LLP 0126 B10 and B11 as local
lemmas for each handle. It is a positive source explanation at the
pin of a proposed extension to arbitrary finite numbers of fields,
items, nodes, Dates and calls.
It reads committed source with `git show`. It uses no build, probe,
model or gate, and no model checks it.

**Production base `MO`.** An input `M` of B10 with `k ≥ 2` fields
that satisfy B1 items 1–5, and with items 1–3 of the inputs of B27:
the ordinary part holds only LLP 0107 records, dense arrays, scalars,
text and native binary leaves, no node is shared, and no return `ri`
is an array. `MO` is a subclass of `M`. So B10 covers it in the
ledger-off profile of LLP 0134, and B12 in the pinned build with the
flag on and no authored ledger use. The development classes `MD` and
`MD-P` of B27 are `MO` with a development profile.

**Inputs.** An input of `MT` is an input of `MO` with valid native
Dates added to the outcomes of its generators, under input items 1–3
of LLP 0126 B10, read for each `gi` with its return `ri`:

1. **Placement.** Each Date is the value of an own field of a record,
   or the element at an own index of a dense array, and that record or
   array is a node of the tree of a model item of some `gi`, or of the
   tree of `ri` when `ri` is a record. No Date is a whole item, a
   whole return, `R`, a field of `R` or a node of the ordinary part.
   The ordinary part is that of `MO` (no root enrichment). No Date is
   in a Map or a Set, because `MO` has none.
2. **Date premises.** The premises of LLP 0159 B26, as LLP 0126 B10
   input item 2 states them. Each Date is held by its one slot only.
   It is disjoint from `R`, every generator, every node of the
   ordinary part, every other Date and every other node of every
   outcome of every handle. So shared and invalid Dates are not in
   `MT`.
3. **Base.** With each Date replaced by `null` at its own slot, the
   input is an input of `MO` with the same `k`, outcomes and call
   program. DS of LLP 0159 B26 is needed only for a claim that
   compares the bytes of the Date text.

**Item 3 of B10 with Date slots.** B10 item 3 says that no item or
done job of a handle reaches a Date. For `MT` it holds in this form:

- No walk of the ordinary part reaches a generator, an outcome object
  or a Date of a handle.
- An item or done job of handle `i` reaches no `R`, no node of the
  ordinary part, no generator and no outcome object or Date of another
  handle. The Dates that it reaches are the Dates of its own outcome,
  each at its one slot.
- Each generator is held only by its field.

*Explanation.* By input item 2 a Date is held by one slot of one outcome
tree of one `gi`. The root walk visits `R`, the ordinary part and the
fields. At field `fi` it reaches the async-fragment route and visits
no outcome (B2 item 2). The ordinary part has no Date (input item 1).
An item job of handle `i` walks its wrapper `{'': v}` and the tree of
`v`. A done job of handle `i` makes the outline `u` of `ri`. Its
task-root pass reads no field, and its row walk visits the tree of
`ri` (LLP 0126 B10 server item 2). The walk does not enter a Date
(LLP 0159 B26, "Nested walk"), so no walk goes from a Date to another
node. The trees of different handles are disjoint (B1 item 1, input
item 2).

**B2 with Date slots.** At a Date `d` in slot `k` of a job of handle
`i`, the walk takes the steps of LLP 0126 B10 server item 1. It calls
`d.toJSON(k)` once
(`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`).
That is the unmodified built-in, so it runs no authored code. By the
language facts of LLP 0159 B26 it reads the time value of `d`, not a
host clock, and returns a new string. Then `renderModel` takes the
string arm, which returns the `$D` marker
(`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`).
These are the effects on the shared state of B2:

1. **Counters and queues.** A Date reserves no ID, adds no pending
   unit, makes no task and pushes no row (LLP 0126 B10 server item 3).
   So it does not touch `nextChunkId`, `pendingChunks`, the regular
   queue or `flushScheduled`.
2. **The dedupe map.** The string arm comes before the object branch
   of the destructive render, so a Date gets no lookup and no entry.
   A nested record or array of `ri` can get a path entry below `u`,
   and a Date gets none (LLP 0126 B10 server item 2). So the keys of
   the map are still `R`, the generators and the objects of the return
   trees, in the candidate extension of the B2 item 2 hit cases.
3. **The model root.** The string arm reads no `modelRoot`. A walk
   reads it only after a dedupe hit
   (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`),
   and a Date has no lookup. The proposed transfer uses the frame of
   B2 item 3.
4. **The row size.** A Date adds `k.length` and the length of its text
   to `serializedSize` (LLP 0159 B26, "Charges and service"). The task
   and stream frames restore the counter on exit, and its limit is
   read only for elements and lazy values (B2 item 4). So the charge
   stays in the frame of its job and changes no branch.
5. **Task sets and the abort signal.** A Date makes no task and no
   abort listener. The proposed transfer uses the cases of B2 item 5.

The proposed job comparison matches the rows and relative IDs of
a job of handle `i` to the corresponding single-field run of `gi`
with its Dates. That run is an input of `SUT`
of LLP 0126 B10, because `ri` is not an array. Only the absolute IDs
differ.

**Server results.** The proposed Date-slot transfer uses the cases of B3–B5. A Date adds no ID, so
`A = k + Σi (Ri + Di)` and the bound `AM` of B10 item 2 do not change.
It adds no pending unit, so the lifetime count of B5 does not change.
The word of B4 changes only in the text of the model row of an item at
`si` or of an outline `u`. The marker is 28 or 31 ASCII bytes with no
escape and no LF (LLP 0126 B10 server item 3), so the frame facts and
the empty-row successors of B5 are the proposed framing cases. The
proposed projection of B4 item 3 matches handle `i` to the `SUT` word
without its root model.
The authored slot keeps its Date (LLP 0126 B10 server item 4).

**Ledgers.** For `MT` with the flag on, the candidate ledger argument uses B12. A Date is never a
dedupe key, so no walk hits it and no arm of B12 item 4 runs for it.
With no alias, the only hits are `R` and each return root at its own
ID, which take the current-root branch with no call, as B27 server
item 6 states for the same walks. The `$D` marker is not the ledger case `$y`. These cases explain the proposed transfer of `J1`–`J6` and the intended agreement with the ledger-off word, with no additional ID, pending unit or row.

**Client.**

1. **Routing.** The proposed transfer uses the routing of B6. The controller of handle `i` gets only the
   rows of the projection of handle `i`. Its cells are made by that
   controller or by its one reader only (lines 4108, 4137, 4158 and
   4217 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   No cell is in the buffer of two handles.
2. **One parse per chunk.** The proposed transfer requires at most one
   parse of each cell and outline `u`. The argument of
   [LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16
   ("Client: one parse per chunk") is about the status of one chunk
   and the call sites of `initializeModelChunk`. It does not use the
   start tag. The one reader of handle `i` gets each cell from one
   call (LLP 0126 B4). The terminal cell reads `u` through
   `getOutlinedModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   The only wire reference to `u` is in `C_i`. The only dedupe hit of
   handle `i` is its own outline root (B2 item 2), the root model
   refers only to the `si` and the ordinary definitions, and no row
   refers to a row of another handle (B4 item 1). So no other parse
   reads `u`.
3. **The Dates of one chunk.** The parse of a cell or of `u` revives
   each `$D` marker by case `D`, which returns
   `new Date(Date.parse(value.slice(2)))`
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   Each such step allocates a new Date at the same own key or index.
   `new Date` with an argument reads no clock (LLP 0159 B26). So one
   parse gives one client Date per Date slot of its outcome. The parse
   of chunk 0 meets no Date, because the ordinary part has none.
4. **Readiness and retain.** Case `D` makes no lookup, chunk,
   dependency, listener or wait (LLP 0126 B10 client item 2). In
   production there is no pending count: `retainPendingChunk` and
   `releasePendingChunk` act only under `__DEV__` (lines 553 and 579
   of
   `Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`).
   So a Date adds no readiness edge and no retain, which is the frame for the proposed LLP 0126 B4 readiness
   transfer to each handle.
5. **The Date identity partition.** Take as Date sites the triples
   `(i, m, p)`, where the reader of handle `i` makes call `m ≤ ti` and
   `p` is the path of a Date slot in the outcome of ordinal `m`. Its
   authored Date is the Date at `p` in item `m` of `gi` for `m ≤ ni`,
   and in `ri` for `m = ti`. Its client Date is the value at `p` in
   the outcome that the call settles with (B6).
   - **Single-shot.** Each handle has one reader, and it makes call
     `m` once. So a site has one call and one client Date. A call
     after `C` or EOF reads its retained cell and parses it at that
     read, also once.
   - **Distinct ordinals or slots of one handle.** Different `m` give
     different cells, each parsed once, and the terminal cell reads
     `u` once. Different `p` in one outcome are different `new Date`
     steps of one parse. So the client Dates are different objects.
   - **Distinct handles.** The cells of different handles are
     different chunks (item 1), and the outlines have different IDs.
     So the client Dates come from different parses and are different
     objects.
   - **No Date past `ti`.** A reserved extra parses its done JSON, and
     a fast-path chunk holds `{done: true, value: undefined}`
     (LLP 0155 B5). Neither holds a Date.

   The authored Dates of two different sites are different objects
   (input item 2). The proposed alias comparison would identify the client Dates at two sites exactly when the sites are the same, and that is exactly
   when the authored Dates are the same object. Preservation of the relation across completed schedules remains open. Each client Date is also
   different from the authored Date and from every other decoded node.
   Equal epochs are not an alias test. B35 makes no ruling on whether
   the certified observation includes this relation. The proposed comparison uses B6 with or without this relation. Its schedule independence remains an open correspondence.
6. **Epoch and observation.** By the language facts of LLP 0159 B26
   each client Date has the authored time value `t`, with no DS. The
   observation of B6 is extended at each Date site by a native Date of
   the client realm with that time value, at the same own key or
   index. Key order, presence and sizes are those of `MO`.

**Proposed transfer for `MT`.** Under these premises the B2–B7 obligations for `MT` concern the
ledger-off profile of LLP 0134, and with B12 in the pinned build with
the flag on and no authored ledger use. The Date steps are those of
LLP 0126 B10 for each handle. The observation is extended by Date
kind and epoch, with the Date identity partition of client item 5. No
ID, pending unit, row, readiness edge or retain depends on a Date.

**Development, `MDT` and `MDT-P`.** An input of `MDT` is an input of
`MD` (B27), and an input of `MDT-P` is an input of `MD-P`, with the
Dates of `MT` input items 1–3. So each is an input of `MT` with the
profile of B27 input item 4 or 5. `MDT` uses the conditional flags and
`MDT-P` targets the default unpatched bundle at the historical pin.
B35 inherits the corresponding development premises.

1. **Server, per job.** The development steps that a Date meets are
   those of LLP 0126 B11 server items 1–4. The conversion warning of
   `resolveModel` does not fire at a Date slot, because the value there
   is a Date (lines 3584–3590 of
   `Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`).
   So `callWithDebugContextInDEV` is not called, and no capture is
   made. The Date reaches no record check. The development loop of
   `renderFragment` writes nothing for a Date element. These are steps
   of the item and return walks of one job of one handle. So the
   captures and debug units of each job are those of `MD`, `P` and
   `Δ = 2P × (4S + 7)` of B27 server item 2 do not change, and a Date
   adds no W row, debug unit or diagnostic ID. The shared development
   state of B27 server item 1 is the debug queue, the debug pending
   counter, `canEmitDebugInfo`, the console wrapper and the map of the
   async hook. A Date step touches none of them.
2. **Server, totals.** The proposed transfer uses B27 server items 3–7: the bound
   `AM' + Δ`, the word and order, `N` first on main in `MDT-P`, the
   ledger facts and the debt. In `MDT-P` a Date makes no task, ping,
   thenable or forwarding call and no clock read, so no timing `D` row
   is queued.
3. **Client.** Case `D` has no development branch. The revival of a
   Date makes no `getOutlinedModel` call, so it makes no transfer of
   debug entries, no `_receivedDebugInfo` write and, in `MDT-P`, no
   `_children` push (LLP 0126 B11 client). The chunk values are those
   of B27 client item 2: `R`, the handles, the result objects of the
   cells, the text and binary definitions and each `ri`. No Date is a
   chunk value (input item 1). So no decoded Date gets `_debugInfo` or
   another own property. The development `then` resolves each wrapper
   with the stored result object (B27 client item 5), so the listener
   gets the same client Dates as in production. A Date adds no chunk,
   no reserved cell and no retain. So the pending count, the retention
   of B27 client item 4 and the timer of `MD-P` do not change.
4. **Proposed transfer.** The open B27 extension for `MDT` and
   `MDT-P` uses the Date steps, observation and candidate identity
   partition of `MT`. It targets the same decoded authored values
   as in production. The client metadata of B27 client item 6 is outside the
   observation, with no ruling.

**Limits.**

- **Repeatable `X` fields.** LLP 0157 B18 adds them, with this section
  as a lemma.
- **Root enrichment.** B36 adds the Dates of this section to the
  development roots of B28–B34. B37 reads this section in production
  on the ordinary part of `M` of B10 in place of that of `MO`, and on
  the root Blob fields of LLP 0159 B1 over it.
- **Other placements and families.** A Date as a whole item or the
  whole return, a Date in an array return, in a Map or a Set, shared
  and invalid Dates, aliases, Blob leaves in outcomes, hints, failure,
  abort, malformed input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md) stay open, as
  in LLP 0126 B10 and B27.
  [LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) B19 gives
  outcome Blob leaves beside the Dates of `MT`, in production, with the
  placements of LLP 0158 B15–B17 in each handle (`MBT`).

### B36: Outcome Dates beside the root families of B28–B34, the `T` classes of `MDB` to `MDSD`

Prose-only. B36 proposes joining the Date steps of B35 with the root families of
B28–B34. It is a source explanation of a proposed extension at the pin to
arbitrary finite numbers of handles, Blob fields, Promise fields, root Dates,
symbols, keys, windows, items, outcome Dates and calls. It reads
committed source with `git show`. It uses no build, probe, model or
gate, and no model checks it. This proposed extension concerns development.

**Classes.** Let `E` be one of the classes `MDB`, `MDBQ`, `MDD`,
`MDBD`, `MDBQD`, `MDS`, `MDSB`, `MDSBQ` and `MDSD` of B28–B34, or its
`-P` class. The class `ET` is `E` with the outcome Dates of `MDT`
(B35): `MDBT`, `MDBQT`, `MDDT`, `MDBDT`, `MDBQDT`, `MDST`, `MDSBT`,
`MDSBQT`, `MDSDT` and their `-P` classes. Only these eighteen classes
are in B36. B36 makes no other combination of root families. The
classes without `-P` are conditional and do not establish coverage for the
default bundle of the pin. The proposed `-P` extension describes
that bundle. No class of B36 is a production class.

**Inputs.** An input of `ET` is an input of `E` with valid native
Dates added to the outcomes of its generators, under these terms:

1. **Placement.** Input item 1 of B35 holds for each outcome Date: an
   own record field or a dense array index of a node of a model item
   tree of some `gi`, or of `ri` when `ri` is a record. No outcome Date
   is a whole item, a whole return, `R`, a field of `R` or a node of
   the ordinary part. The ordinary part, the Blob and Promise fields,
   the root Dates and the symbols are those of `E`. They are not in an
   outcome (B28 and B29 input item 1, B30 input item 1, B32 input
   item 1).
2. **One occurrence for each Date of the request.** Each Date of the
   input, at a root slot of `E` or at an outcome slot, is held by its
   one slot only, and no two slots hold the same Date. For a root Date
   this is B30 input item 2. For an outcome Date it is B35 input
   item 2, read on the ordinary part of `E`: the Date is disjoint from
   `R`, every generator, every node of the ordinary part, every Blob,
   every Promise, every other Date and every other node of every
   outcome. The Date premises of LLP 0159 B26 hold for each Date.
3. **Base.** With each outcome Date replaced by `null` at its own slot,
   the input is an input of `E`. With the root families of `E` also
   removed as in B28–B34, it is an input of `MDT` or `MDT-P`.
4. **Premises.** The premises of `E` hold unchanged: HD, SB and FT
   (`-P`) for each `β`; direct fulfillment, DI, DN for the Promise
   jobs, SB and FT (`-P`) for each `q`; NL in `MDBQT-P` and
   `MDSBQT-P` as a host premise only; the symbol host premise of B32
   input item 3; and DN, AH, MS and S of B27. B36 does not show that a
   Node run reaches NL. DS of LLP 0159 B26 is needed only for a claim
   that compares the bytes of a Date text.

B36 adds no premise.

**Server.**

1. **Two disjoint sets of steps.** The steps of the root families are
   the root walk at a Blob, Promise, root Date or symbol slot, the
   value reactions of each `p`, the retry of each `q`, which walks only
   its Blob, and each Blob retry, which walks only the array that
   `serializeBlob` made (B28 server items 1–2, B29 server items 1–4,
   B30 server item 1, B32 server items 1–2). None of them reaches an
   outcome, because no outcome node is in `R`, in the ordinary part, in
   a Blob or in a Promise result (input items 1–2). The outcome Date
   steps are steps of an item or done job of one handle. By the
   restated item 3 of B10 in B35, read on the ordinary part of `E`,
   such a job reaches no `R`, no node of the ordinary part, no Blob, no
   Promise, no root Date and no symbol, and the walk does not enter a
   Date.
2. **The Date steps touch no shared state.** At an outcome Date the
   job takes the steps of B35 ("B2 with Date slots"): one native
   `toJSON` call that reads no clock, the string arm and the `$D`
   marker, and a row-size charge that the frame of its job restores.
   These steps reserve no ID, add no pending unit and make no task,
   row, dedupe lookup or entry, `writtenSymbols` read, `modelRoot`
   read, abort listener, ping or `timed` write. They push nothing on
   the import, hint, ledger, debug or regular queue. In development
   they also make no capture, W row, debug unit or diagnostic ID
   (B35 development item 1). So the state that the steps of B28–B34
   read and write is the same after an outcome Date step as before it.
3. **The root families touch no Date step.** Each dedupe key that a
   step of `E` adds is `R`, a node of the ordinary part, a Promise `p`
   (line 3512 of
   `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5034@f732f2ad70f3`,
   B29 server item 9),
   a Blob or an object that the Blob path makes. The symbol IDs are in
   `writtenSymbols`. An outcome walk can hit a key only at the same
   object, and by input item 2 it meets none of these objects. It
   meets no symbol. The proposed B35 transfer uses the same outcome keys and would
   match each handle job’s rows and relative IDs to the corresponding
   `SUT` run of `gi` with its Dates. Only the absolute IDs differ:
   symbol IDs, `q`, `b` and the Blob definitions take the one counter
   between the other reservations, so `si = i` need not hold (B33
   server item 2, B34 server item 2).
4. **Counts and bound.** An outcome Date adds no ID, pending unit,
   capture, debug unit, diagnostic ID, task, timing row, import row or
   length field. So the IDs, the regular and debug units, the per-Blob
   and per-field tables, `P`, `Δ = 2P × (4S + 7)` and the bound of
   `E` are unchanged: `AMBQ + |S| + Δ ≤ 2^31 - 1`, with the empty sums
   and `|S| = 0` of the classes that have no Blob, Promise or symbol.
   The main length bound and `H` are those of `E`.
5. **Order.** The import queue holds the `|S|` symbol rows, all queued
   in the root walk. The regular queue holds the word of `E` with the
   Blob and `q` blocks and their FIFO bounds. In the `-P` classes the
   debug queue holds `N` first, and there is exactly one `D` row at
   each `q` and each `b`, none at an `si`, a symbol ID or a Date slot
   of either kind. These are the queue facts of `E` (B27 server item 5,
   B28 server item 5,
   B29 server items 5 and 8, B32 server item 6, B33 server items 4–5,
   B34 server items 4–5). An outcome Date changes only the text of the
   model row of its holder: an item row at `si` or the row at the
   outline `u`.
6. **`N`, flush cuts and timing values.** In the `-P` classes `N` is
   first on main when `E` has no symbol (B28 server item 6, B29 server
   item 9, B30 server item 4). With symbols, the proposed ordering uses the B32 server item 7 cases as read
   in B33 server item 6 and B34 server item 6:
   main is `imp_1 … imp_m`, then `N`, then the other rows. An outcome
   Date step runs only the native `toJSON`, which calls no `pipe`, and
   it queues no row. So the cases (A) and (B) of the lemma are
   unchanged. The write results of LLP 0135 B2 are free
   inputs, and an outcome Date changes the bytes of a row. So B36 makes
   no claim that the flush cuts, the value of `m` or the merge of the
   queues on main are the same as for the input with each outcome Date
   replaced by `null`. The value `x` of each `D` row is a difference of
   host clock reads. B36 makes no claim on these values. FT keeps each
   value finite.
7. **Outcome rows before `C`.** The done job queues the outline `u`
   before `C`: `outlineModel` retries the outline task at once
   (line 4245 of
   `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`),
   and the `C` row is queued after it (lines 2050 and 2061 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   Each item row of handle `i` is queued in an earlier job. The regular
   queue is FIFO (LLP 0135 B5). These queue cases explain the proposed ordering of outcome Date rows before their handle’s `C` on main.
8. **Ledgers in the `-P` classes.** The proposed transfer uses the bridge of `E` (B28
   server item 6, B29 server item 9, B32 server item 4, B33 server
   item 5, B34 server item 4). An outcome Date is not a dedupe key and
   its marker is not `$y` (B35, "Ledgers"). So every dirty reference
   stays `null`, and the ledger queue stays empty.
9. **Debt and close.** The proposed transfer uses the debt and close cases of `E` (B28 server
   item 7, B29 server item 10, B32 server item 5, B33 server item 7,
   B34 server item 3). EOF follows every row.

**Client.**

1. **Routing.** The rows of each handle reach only its controller
   (B35 client item 1). A Blob, `q`, `b`, symbol or `D` row has no ID
   0 or `si`, so it reaches no controller and not chunk 0 by its ID
   (B28 client item 1, B29 client item 1, B32 client item 1). The parse
   of a cell or of `u` reads only the rows of its handle (B35 client
   item 2). An outcome has no `$B`, `$@` or symbol marker (input
   item 1). So no cell parse reads a Blob, `q`, `b` or symbol chunk.
2. **Root waits and grant.** Outcome Dates are not in the root row.
   So the dependencies of chunk 0 are those of `E`: one for each direct
   `b` and one for each symbol slot that the parse finds absent or
   PENDING, and none for a `$@` marker or a root Date slot (B28 client
   item 4, B30 client item 3, B29 "No direct field" item 3, B31 client item 2, B32 client
   item 5, B33 client item 2, B34 client item 2). The root is granted
   at the same step as in `E`. A wake fills only its own Blob, `q` or
   symbol slot (B31 client item 3), so no wake reads or writes a Date
   slot of either kind.
3. **One parse for each chunk.** Chunk 0 is parsed once (B32 client
   item 5, B33 client item 2), and its parse makes one client Date for
   each root Date slot (B30 client item 4, B31 client item 5). Each
   cell and each outline `u` is parsed at most once, and each parse
   makes one client Date for each outcome Date slot (B35 client items
   2–3). The parse count of a cell depends only on the status of that
   cell, and no step of a root family changes the status of a cell.
4. **Readiness and retain.** Case `D` makes no lookup, chunk,
   dependency, listener or wait, and it adds no retain (B35 client
   item 4, B35 development item 3). So the pending count of `E`, its
   PENDING chunks at symbol IDs, `b` and `q`, and the units of cells
   that a direct fill leaves in the count (B27 client item 4) are
   unchanged.
5. **Retention.** From `getRoot` to the last `C` the count is at least
   one (B27 client item 4, B28 client item 5). So every row that holds
   an outcome Date is processed with a strong reference to the
   response (server item 7). A regular or import row after the last
   `C` is a symbol row, a direct `b` block, or a `q` or `b` block of a
   Promise field. Its retention is that of `E` (B28 client item 5,
   B29 client item 9 with the hand-off from the retain of `q` to the
   retain of `b` in one synchronous step, B32 client item 6, B33 client
   item 3, B34 client item 3). These steps read no cell and no `u`, and
   an outcome Date adds no chunk to them. A read after `C` or EOF reads
   a retained cell and parses it at that read, once (B35 client
   item 5). The program gets a handle only from the root value, so it
   can make such a read only after the grant of item 2.
6. **The Date identity partition.** Take as Date sites the root Date
   slots of `E` and the outcome sites `(i, m, p)` of B35 client
   item 5. The client Date of a root slot is made by the one parse of
   chunk 0. The client Date of an outcome site is made by the one parse
   of its cell or of `u`. Different sites are different `new Date`
   steps: of different parses, or of different slots of one parse. The proposed comparison identifies the client Dates at two sites exactly when the
   sites are the same. By input item 2 the authored Dates at two sites
   are the same object exactly when the sites are the same. Preservation of the relation across completed schedules remains open. B36 makes no
   ruling on whether the certified observation includes it. The proposed agreement would use that correspondence if the identity relation is included.
7. **Epoch and observation.** Each client Date has the authored time
   value `t`, with no DS (LLP 0159 B26). The observation of `E` is
   extended at each outcome site by a native Date of the client realm
   with that time value, at the same own key or index. Root Date slots
   and symbol slots decode as in `E`.
8. **Development steps.** Case `D` has no development branch and
   makes no `getOutlinedModel` call. So an outcome Date makes no
   transfer of debug entries, no `_receivedDebugInfo` write and, in a
   `-P` class, no `_children` push. No Date is a chunk value. The
   development `then` resolves each wrapper with the stored result
   object, so a listener gets the same client Dates as the parse made
   (B35 development item 3). In the `-P` classes the `N` row sets
   `_timeOrigin`, and case `D` does not read it.
9. **Metadata scope.** The debug fields that `E` names are outside the
   observation: the `_debugInfo`, `_receivedDebugInfo` and `_children`
   of chunk 0, of each `q` and of each symbol chunk, the entries on
   the internal array of each `b`, the timing entries on the debug
   chunks of `q` and `b`, and the `_debugInfo` of each handle and of
   each wrapper. The cells and outlines have the debug fields of B27.
   B36 does not restate or complete the lists of `E` or of B27. It
   claims only that an outcome Date adds no entry, push or transfer to
   any of them, and that no decoded Date gets `_debugInfo` or another
   own property. No ruling on metadata.
10. **Agreement and liveness.** The proposed comparison combines the
    open comparisons of `E` and B35 for the observation of `E`
    extended by item 7. The candidate progress transfer uses SB,
    service of each `p`, MS and drain service. An outcome Date adds no step that needs
    service.

**Proposed transfer.** Under these premises the correspondence described for `E` is the target for `ET`,
with the Date steps, the observation and the Date identity partition
of `MDT` for the outcomes, extended to the root Dates of `E`. Against
the input with each outcome Date replaced by `null`, the counts of
IDs, pending units, captures, debug units, diagnostic IDs, rows, timing
rows, import rows, dependencies and retains are intended to match. The row text,
the flush cuts, `m` and the timing values can differ. No new
observation and no ruling.

**Limits.**

- **Production.** B36 has no production class. B37 gives the
  production join on the ordinary part of `M` of B10 and on the root
  Blob fields of LLP 0159 B1, with no step of B28–B34 or B36.
- **Other combinations.** Only the eighteen classes above are in B36.
  Root families or combinations that B28–B34 do not admit stay open.
- **Repeatable `X` fields.** LLP 0157 B19 adds them, with this section
  as a lemma.
- **Other placements and families.** As in B35 and in the limits of
  `E`: whole-item or whole-return Dates, array returns, Maps and Sets,
  shared and invalid Dates, aliases, Blobs, Promises and symbols in
  outcomes, the element sentinel key, hints, failure, abort,
  malformed input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Byte claims.** The bytes of a Date text without DS, the timing
  values, `m` and the flush cuts are not claimed.

### B37: Outcome Dates beside the production root families, `MET` and `MRET`

Prose-only. B37 reads B35 on the ordinary part of `M` of B10 in place
of that of `MO`, and on the root Blob fields of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B1 over that
`M`. This is the production join that B35 and B36 name as missing. It
is a positive source explanation at the pin of a proposed extension to arbitrary finite number
of handles, ordinary nodes, Promises, collections, root Dates,
symbols, Blob fields, windows, items, outcome Dates and calls. It
reads committed source with `git show`. It uses no build, probe, model
or gate, and no model checks it. It uses no step of B27–B34 or B36:
no development pending count, debug queue, wrapper, capture, timing
row or NL.

**Production bases.**

- **`ME`.** An input of `M` of B10 with `k ≥ 2` fields that satisfy
  B1 items 1–5, and no return `ri` that is an array. Its ordinary part
  is any ordinary part of `M`: LLP 0107 records, dense arrays and
  ordinary leaves, fulfilled native Promises, the closed-outline Maps
  and Sets of LLP 0117, and valid Dates and registry symbols at
  ordinary field, index or result slots (LLP 0133), with the sharing
  inside the ordinary part that LLP 0134 B8 admits. B10 covers `ME` in
  the ledger-off profile of LLP 0134, and B12 in the pinned build with
  the flag on and no authored ledger use. `MO` of B35 is a subclass of
  `ME`.
- **`MRE`.** An input of `MR` of LLP 0159 B1 whose base input is an
  input of `ME`. So `MRE` adds only the direct and Promise-result Blob
  fields of LLP 0159 B1, not the trees and leaves of LLP 0159 B12–B36.
  LLP 0159 B2–B8 cover `MRE` with ledgers off, and LLP 0159 B9 with
  the flag on.

**Classes.** `MET` is `ME` with outcome Dates, and `MRET` is `MRE`
with outcome Dates. Both are production classes, in both ledger
profiles. B37 has no development class.

**Inputs.** An input of `MET` or `MRET` is an input of `ME` or `MRE`
with valid native Dates added to the outcomes of its generators, under
these terms:

1. **Placement.** Input item 1 of B35 holds for each outcome Date,
   with the ordinary part of the base. So no outcome Date is a whole
   item, a whole return, `R`, a field of `R`, a node of the ordinary
   part, a Promise result, a value in a collection list or a value in
   a Blob field.
2. **Outcome Dates.** Each outcome Date satisfies the premises of
   LLP 0159 B26, as LLP 0126 B10 input item 2 states them. Each one is
   held by its one slot only. It is disjoint from `R`, every
   generator, every node of the ordinary part, every Promise and its
   result, every Map, Set and collection list, every Date of the
   ordinary part, every Blob `β` and Promise `p` of `MRE`, every other
   outcome Date and every other node of every outcome.
3. **Ordinary Dates.** The Dates of the ordinary part keep the
   premises of the base (B10 item 1, LLP 0133). B37 does not require
   that such a Date is held by one slot. LLP 0133 B1 decodes one Date
   for each materialized slot, and B37 keeps that relation.
4. **Base.** With each outcome Date replaced by `null` at its own
   slot, the input is an input of `ME` or `MRE` with the same `k`,
   outcomes and call program. For each `i`, the single-field run of
   `gi` with its Dates is an input of `SUT` of LLP 0126 B10. DS of
   LLP 0159 B26 is needed only for a claim that compares the bytes of
   a Date text.

B37 adds no other premise.

**Item 3 of B10 with outcome Dates, on the ordinary part of `M`.**

- No walk of the ordinary part reaches a generator, an outcome object
  or an outcome Date. The walks of the ordinary part are the root walk
  outside the fields, every Promise retry and every collection outline
  frame (B10), and in `MRE` also the retry of each `q` and each Blob
  retry (LLP 0159 B2). B10 item 3 for the base states that these walks
  reach no generator and no outcome object, and LLP 0159 B1 item 3
  states it with the Blob fields as part of the ordinary part. An
  outcome Date is the value of a slot of an outcome node only (input
  item 1). So a walk reaches it only through that node.
- An item or done job of handle `i` reaches no `R`, no node of the
  ordinary part, no Promise, no collection, no ordinary Date, no
  symbol slot, no Blob and no generator, and no outcome object or Date
  of another handle. The Dates that it reaches are the Dates of its
  own outcome, each at its one slot. *Explanation.* The job walks its
  wrapper `{'': v}` and the tree of `v`, or the outline `u` of `ri`
  (B35). These trees are disjoint from the ordinary part (B10 item 3
  for the base), and the outcome Dates also (input item 2). The walk
  does not enter a Date (LLP 0159 B26, "Nested walk").
- Each generator is held only by its field.

**B2 with outcome Dates.** At an outcome Date the job takes the steps
of B35 ("B2 with Date slots"): one native `toJSON` call that reads no
clock
(`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`),
then the string arm and the `$D` marker
(`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`).
These steps do not read the ordinary part. Their effect on the shared
state of B2 is this:

1. **Counters and queues.** No ID, pending unit, task or row. No
   import row and no read or write of `writtenSymbols`: the string arm
   returns before the symbol branch.
2. **The dedupe map.** In `ME` its keys are `R`, the generators, the
   nodes of the ordinary part with the Promises and the collections,
   and the objects of the return trees (B10). In `MRE` they are also
   each direct `β`, each `p`, each Blob task array and each window
   (LLP 0159 B4 item 2). An outcome Date gets no lookup and no entry.
   A walk can hit a key only at the same object, and an outcome walk
   meets no key of the ordinary part (item 3 above). So the only hit
   of a job of handle `i` is its own outline root (B2 item 2).
3. **The model root.** A Promise retry and in `MRE` a retry of `q`
   leave a value of their own task in `modelRoot`, and a collection
   outline leaves `null` (B10, LLP 0159 B4 item 3). A job of a handle reads `modelRoot`
   only at a hit, and its one hit is its own outline root, whose retry
   sets `modelRoot` first. A Date step reads no `modelRoot`. The proposed transfer uses the
   B2 item 3 frame from B10.
4. **The row size.** A Date adds its key length and its text length.
   The frame of its job restores the counter (B35).
5. **Task sets and the abort signal.** A Date makes no task and no
   abort listener. Each Blob abort listener belongs to its Blob
   (LLP 0159 B4 item 5).

The proposed job comparison would match the rows and relative IDs
of each handle job to the same job in the `SUT` run of `gi` with its
Dates. Only the absolute IDs differ. The
reservations of the ordinary part, and in `MRE` of each `q`, each `b`
and the Blob definitions, take the one counter between those of the
handles, so `si = i` need not hold. B37 uses only the relative IDs.

**Server.**

1. **Counts and bound.** An outcome Date adds no ID, pending unit,
   import row or length field. So the bound `AM` of B10 item 2 for
   `ME`, the bound `AR` of LLP 0159 B5 for `MRE`, the lifetime count
   of pending units, the debt and the close of the base do not change.
2. **Word and order.** The word of the base changes only in the text
   of the model row of the holder of an outcome Date: an item row at
   `si` or the row at the outline `u`. The marker is 28 or 31 ASCII
   bytes with no escape and no LF (LLP 0126 B10 server item 3), so
   the LLP 0100 frame facts and the empty-row successors of B5 hold.
   The import queue holds the symbol rows of the base. The regular
   queue holds the other rows of the base: the start rows, the root,
   the Promise and collection rows, the rows of the handles, and in
   `MRE` the row at each `q` and the input block of each Blob under
   O1–O4 of LLP 0159 B3. An outcome Date queues nothing.
3. **Outcome rows before `C`.** The done job queues `u` before `C`:
   `outlineModel` retries the outline task at once (line 4245 of
   `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`),
   and the `C` row is queued after it (lines 2050 and 2061 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   Each item row of handle `i` is queued in an earlier job, and the
   regular queue is FIFO (LLP 0135 B5). These queue cases explain the proposed ordering of outcome Date rows before their handle’s `C` on main. A Blob input
   block can come before or after any `C` (LLP 0159 B3), and an
   outcome Date does not change that.
4. **Flush cuts.** The write results of LLP 0135 B2 are free inputs,
   and an outcome Date changes the bytes of a row. So B37 makes no
   claim that the flush cuts are those of the input with each outcome
   Date replaced by `null`.
5. **Ledgers.** For `ME` with the flag on, the proposed ledger transfer uses B12 and the argument of LLP 0159 B9
   for `MRE`. An outcome Date is not a dedupe key, so no arm of B12
   item 4 runs for it. Those arms run only in the ordinary part, and
   an outcome walk meets none of their keys. The marker `$D` is not the
   ledger case `$y`. These cases explain the proposed transfer of B12’s `J1`–`J6` and the intended agreement with the ledger-off word, with no additional ID, pending unit or row.

**Client.** These are production steps.

1. **Routing.** The proposed transfer uses B6 and B35 client item 1. All IDs are distinct
   (B10, LLP 0159 B5). So a row of the ordinary part, a symbol row, a
   row at `q` or `b` and a Blob definition reach a chunk of the
   response by their own ID, and no controller. The parse of a cell or
   of `u` reads only the rows of its handle (B35 client item 2). An
   outcome has no `$@`, `$Q`, `$W`, `$B` or symbol marker, because no
   outcome node holds a Promise, a collection, a Blob or a symbol
   (input item 1, B10 item 3). So no cell parse reads a chunk of the
   ordinary part, `q` or `b`.
2. **Root waits and grant.** No outcome Date is in the root row, in a
   Promise or collection row, or at `q` or `b`. So the dependencies of
   chunk 0 and of each Promise chunk are those of the base: those of
   LLP 0134 B8 for `ME`, and in `MRE` also one for each direct `b` that
   the parse finds missing (LLP 0159 B6). The root is granted at the
   same step as in the base. A wake fills only its own slot, so no
   wake reads or writes an outcome Date slot. The program gets a handle
   only from the root value, so it reads a cell only after the grant.
3. **One parse for each chunk.** Each cell and each `u` is parsed at
   most once (B35 client item 2). The parse count depends only on the
   status of the chunk, and no step of the ordinary part, `q` or `b`
   changes the status of a cell (item 1). Each parse of a cell or of
   `u` makes one client Date for each outcome Date slot (B35 client
   item 3). The Dates of the ordinary part decode as in LLP 0133 B1.
4. **Wake transients.** A cell can be parsed inside a wake: a listener
   that a root grant, a Promise chunk, a chunk `q` or another cell wakes
   can call `next()` and `then`, and the fill of a reserved cell parses
   it in the dispatch of its row
   (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   Each such parse is one call of `initializeModelChunk`. It saves
   `initializingHandler` and `initializingChunk`, starts the chunk with
   a `null` handler, and restores both in its `finally` block (lines
   1338, 1339, 1344, 1354 and 1356 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   Case `D` reads neither variable and makes no handler
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   So an outcome Date adds no read or write of these two transients,
   and the transients of every enclosing step are those of the base.
5. **Readiness and retain.** Case `D` makes no lookup, chunk,
   dependency, listener or wait (LLP 0126 B10 client item 2).
   Production has no pending count: `retainPendingChunk` and
   `releasePendingChunk` act only under `__DEV__` (lines 553 and 579
   of
   `Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`).
   So an outcome Date adds no readiness edge and no retain.
6. **Strong reachability after `C` and EOF.** In production
   `hasGCedResponse` is false and `unwrapWeakResponse` returns the
   response itself (lines 473 and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`).
   So no weak reference is in the path. The handle that the program
   gets from the root value is an iterator of `startAsyncIterable`.
   Its `next` closes over the buffer and the response (lines 4102,
   4199 and 4217 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   A resolved cell also holds the response in its `reason` (line 998
   of
   `Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`,
   line 1033 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`),
   and `initializeModelChunk` reads it there (line 1342 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   So each cell that the program can still read is strongly reachable,
   with the response, through ordinary references and not through a
   count. EOF settles only the chunks in the map of the response
   (`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`).
   For the stream chunk of a handle it calls `error` or `close` of the
   controller
   (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`),
   and both return at once after `C`, because `closed` is set (lines
   4153 and 4183 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   Every `C` precedes EOF (server item 3). So EOF changes no cell. A
   read after `C` or EOF reads the retained cell and parses it once,
   at that read.
7. **The hand-off from `q` to `b` in `MRE`.** The row at `b` releases
   chunk `q` in its own dispatch (LLP 0159 B6, "Promise results").
   Production has no retain to hand off (item 5). That wake reads no
   cell and no `u`, and an outcome Date adds no chunk to it.
8. **The Date identity partition.** Take as Date sites the Date
   allocations of the ordinary part (LLP 0133 B1: by result owner, or
   by container and own slot) and the outcome sites `(i, m, p)` of B35
   client item 5. The client Date of an outcome site is made by the
   one parse of its cell, or of `u` at `m = ti`. The terminal cell
   reads `u` through `getOutlinedModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`),
   and no other parse reads `u` (B35 client item 2). The client Date of
   an ordinary allocation is made by the parse of a chunk of the
   ordinary part, chunk 0 or a Promise chunk (LLP 0133 B1). A
   collection list holds no Date (LLP 0134), and the rows at `q` and
   `b` hold no `$D` (LLP 0159 B2). So:
   - **Two outcome sites.** The proposed comparison needs client Date
     identity exactly for equal sites (B35 client item 5). By input
     item 2 that is exactly when the authored Dates are the same
     object.
   - **An outcome site and an ordinary allocation.** The client Dates
     come from different parses, so they are different objects. The
     authored Dates are also different (input item 2).
   - **Two ordinary allocations.** The proposed transfer uses the
     relation of LLP 0133 B1 and B4. It is not the authored identity, and B37 does not
     claim that it is.

   Preservation of the relation across completed schedules remains open. B37 makes no
   ruling on whether the certified observation includes the relation
   at outcome sites. The proposed agreement would use that correspondence if the identity relation is included.
9. **Epoch and observation.** The proposed outcome comparison needs
   the authored time value `t` at each client Date without DS
   (LLP 0159 B26). The
   observation of the base is extended at each outcome site by a native
   Date of the client realm with that time value, at the same own key
   or index. Ordinary Dates, symbols, Promise results, collections and
   Blob fields decode as in the base.
10. **Agreement and liveness.** The proposed agreement compares completed runs on the observation of the base extended by item 9. It uses the correspondence described in B10 and LLP 0134 for `ME`, in LLP 0159 B7 for `MRE`, and in item 8 for outcome sites. Liveness is that of the
    base (B7, LLP 0159 B8). An outcome Date adds no step that needs
    service, and EOF grants nothing.

**Proposed transfer.** Under these premises the B10 and B12 obligations concern
`MET`, and those of LLP 0159 B2–B9 for `MRET`, in both ledger
profiles. The Date steps are those of LLP 0126 B10 for each handle.
The observation is extended by Date kind and epoch at each outcome
site, with the partition of client item 8. Against the input with each
outcome Date replaced by `null`, the counts of IDs, pending units,
rows, import rows and dependencies are the same. The row text and the
flush cuts can differ. No new outcome shape and no ruling.

**Limits.**

- **Repeatable `X` fields.** LLP 0157 B20 adds them, with this section
  as a lemma.
- **The trees and leaves of LLP 0159 B12–B36 and `MRQ` of LLP 0164.**
  Not attempted. The first missing fact is, for each such section, the
  disjointness of its new keys, holder chunks and outline frames from
  the outcome walks and the cell parses, in the form of LLP 0159 B4
  item 2 and B6 that item 3 and client item 1 use here for B1–B9.
- **Blob leaves in outcomes,** the bases `MB`, `MB1` and `MB1+` of
  [LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) B1, B12
  and B14. The first missing fact is a Date certificate for an item
  job that makes Blob tasks. LLP 0126 B10 has no Blob leaf. LLP 0158
  B15 gives it only for `MB1YT`: Dates and Blob leaves in the yields
  of one single-shot field of `MB1`. LLP 0158 B16 gives the Date steps
  of the outline retry that makes Blob tasks only for `MB1UT`: Dates
  and Blob leaves in the record return of one single-shot field of
  `MB1`, with none in the yields. LLP 0158 B17 gives both together
  only for `MB1YUT`: Dates and Blob leaves in the yields and in the
  record return of one single-shot field of `MB1`. LLP 0158 B18 gives
  the `X` versions of B15–B17 for one `X` field of `MB1`, also with no
  reader. LLP 0158 B19 gives `MBT`: `k ≥ 2` fields with these
  placements in each handle, beside an empty ordinary part or one of
  the form of B27, not the ordinary part of `M` of this section.
  LLP 0158 B20 gives `MB1+T`: one field with these placements beside a
  nonempty ordinary part of the form of B27. LLP 0158 B21 gives
  `MBSDT` and `MB1+SDT`: `MBT` and `MB1+T` with singly held valid Dates
  and registry symbols at ordinary field and index slots. LLP 0158 B23
  gives `MBTP`: `MBT` with root fields that each hold a fresh unshared
  exact native Promise with a fresh disjoint record or dense array as
  its result. LLP 0158 B24 gives `MBSDTP` and `MB1+SDTP`: `MBSDT` and
  `MB1+SDT` with these Promise fields. LLP 0158 B25 and B26 give
  `MB1+TPD`, `MBTPD`, `MBSDTPD` and `MB1+SDTPD`: these classes with
  valid singly held Dates at field and index slots of the results.
  LLP 0158 B27 gives `MB1+TPS`: `MB1+TP` with registry symbols at field
  and index slots of the results, and LLP 0158 B28 gives `MB1+TPDS`:
  `MB1+TP` with both. LLP 0158 B29 gives `MBTPS` and `MBTPDS`: `MBTP`
  and `MBTPD` with these result symbols. LLP 0158 B30 gives `MBSDTPS`,
  `MB1+SDTPS`, `MBSDTPDS` and `MB1+SDTPDS`: `MBSDTP`, `MB1+SDTP`,
  `MBSDTPD` and `MB1+SDTPD` with these result symbols. LLP 0158 B31
  gives `MB1+TPWD`: `MB1+T` with Promise fields of the form of
  LLP 0158 B22, each fulfilled with a distinct valid Date as the whole
  result. LLP 0158 B32 gives `MB1+TPWS`: `MB1+T` with such Promise
  fields, each fulfilled with a registry symbol as the whole result.
  LLP 0158 B34 gives `MBTPWD`: `MBT` with the Promise fields of
  LLP 0158 B31. LLP 0158 B33 indexes the footprints of these leaves
  and adds no class. The other cases stay open with the first missing
  facts of LLP 0158 B15–B34.
- **One field.** B37 keeps the premise `k ≥ 2` of B1 and B35, and
  `MET` and `MRET` do not include `k = 1`. B38 gives the separate
  class `ME1T`: one single-shot field beside a nonempty ordinary part
  of `M`, with no root Blob field. B39 gives the separate classes
  `MRE1T` and `MR1T`: one single-shot field with root Blob fields.
- **Development.** B36 gives the development classes. B37 does not
  transfer `MET` or `MRET` to a development profile.
- **Other placements and families.** As in B35: whole-item or
  whole-return Dates, array returns, Maps and Sets in outcomes, shared
  and invalid outcome Dates, aliases across outcomes, symbols in
  outcomes, the element sentinel key, hints, failure, abort, malformed
  input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Byte claims.** The bytes of a Date text without DS and the flush
  cuts are not claimed.

### B38: Outcome Dates beside an ordinary part with one single-shot field, `ME1T`

Prose-only. B38 proposes a one-field counterpart to `ME`. It reads
the source cases of B37 with one single-shot field beside a nonempty
ordinary part of `M` of B10, with no root Blob field. It uses
[LLP 0126](0126-flight-iterator-producer.explainer.md) B10 as the
local lemma for the one handle. It is a positive source explanation
at the pin for every finite number of ordinary nodes, Promises,
collections, ordinary Dates, symbols, items, outcome Dates and calls.
It reads committed source with `git show`. It uses no build, probe,
model or gate, and no model checks it. It uses no step of B27–B34 or
B36.

**Production base `ME1`.** An input of `M` of B10 with `k = 1`, which
B10 admits, under these terms:

1. **One field.** `R` has one iterator field `f1`. It holds a fresh
   native async generator `g1` that satisfies LLP 0126 B1 and B1
   items 1–5 read for one field. So its outcome trees are fresh, in
   the LLP 0107 record, dense array and native binary leaf domain, and
   hold no `R`, generator, Promise or handle. Its outcome list is fixed
   by the author, and its code makes no cross-field, hint, `react-dom`
   or Flight call. It has one reader with a fixed finite number `c1`
   of no-argument `next()` calls, and the profile and bounds of B1
   item 5 hold. The return `r1` is not an array.
2. **Nonempty ordinary part.** `R` has at least one own field other
   than `f1`. Each such field, with all that it reaches, is in the
   joint covered domain of
   [LLP 0134](0134-flight-producer-word-certificate.explainer.md)
   outside its iterator field. That domain is a finite acyclic
   combination of these families only:
   - LLP 0107 addressable plain records and dense arrays, with the key
     restrictions of LLP 0107, and the LLP 0107 leaves: `null`,
     booleans, JS numbers, BigInt, `undefined`, ordinary text and the
     native binary types of LLP 0097;
   - successful native Promises at the slots that LLP 0107 and
     LLP 0117 admit, each fulfilled with a value of this list that is
     not a thenable (LLP 0107);
   - valid native Dates with no added properties, and registry symbols
     other than the element sentinel `Symbol.for('react.transitional.element')`,
     at ordinary field, index or result slots, as LLP 0133 admits them;
   - the closed-outline Maps and Sets of LLP 0117, with the direct keys
     and members that LLP 0117 admits, and with no Date or symbol
     reachable through their lists (LLP 0134).

   The sharing inside the ordinary part is the sharing that LLP 0134
   B8 admits. B10 items 1–3 hold: native Promises with no `status`
   field before discovery, native Dates with the native `toJSON`, the
   bound `AM` with `k = 1`, and disjointness in both directions.
3. **No Blob.** The input has no root Blob field of
   [LLP 0159](0159-flight-blob-root-fields.explainer.md) B1, no Blob
   in the ordinary part and no Blob leaf in an outcome. The families
   of item 2 and the outcome domain of item 1 hold no Blob.

`ME1` is in the joint covered domain of LLP 0134, which admits one
root field that holds a returning LLP 0126 generator with fresh,
disjoint outcome trees free of symbols. LLP 0134 B5 covers it in the
ledger-off profile, under the premises of B10. B12 covers it in the
pinned build with the flag on and no authored ledger use, because B12
is stated for `M` of B10, and B10 admits `k ≥ 1`. LLP 0157 B12 item 5
and LLP 0158 B14 use the same reading. `ME1` and `ME` of B37 have no
common input, because `ME` has `k ≥ 2`. With an empty ordinary part
the root is the root of LLP 0126 B10 with its own key. That case is
not in `ME1`.

**Class.** `ME1T` is `ME1` with outcome Dates. It is a production
class, in both ledger profiles. B38 has no development class.

**Inputs.** An input of `ME1T` is an input of `ME1` with valid native
Dates added to the outcomes of `g1`, under these terms:

1. **Placement.** Each outcome Date is the value of an own field of a
   record, or the element at an own index of a dense array, and that
   record or array is a node of the tree of a model item of `g1`, or
   of the tree of `r1` when `r1` is a record. No outcome Date is a
   whole item, the whole return, `R`, a field of `R`, a node of the
   ordinary part, a Promise result or a value in a collection list.
2. **Outcome Dates.** Each outcome Date satisfies the premises of
   LLP 0159 B26, as LLP 0126 B10 input item 2 states them. Each one is
   held by its one slot only. It is disjoint from `R`, `g1`, every node
   of the ordinary part, every Promise and its result, every Map, Set
   and collection list, every Date of the ordinary part, every other
   outcome Date and every other node of every outcome.
3. **Ordinary Dates.** The Dates of the ordinary part keep the
   premises of item 2 of `ME1`. B38 does not require that such a Date
   is held by one slot. LLP 0133 B1 decodes one Date for each
   materialized slot, and B38 keeps that relation.
4. **Base.** With each outcome Date replaced by `null` at its own
   slot, the input is an input of `ME1` with the same outcomes and
   call program. The single-field run of `g1` with its Dates is an
   input of `SUT` of LLP 0126 B10. DS of LLP 0159 B26 is needed only
   for a claim that compares the bytes of a Date text.

B38 adds no other premise.

**Server.**

1. **Reach.** The proposed one-field B10 item 3 transfer uses these
   cases with outcome Dates:
   - No walk of the ordinary part reaches `g1`, an outcome object or an
     outcome Date. These walks are the root walk outside `f1`, every
     Promise retry and every collection outline frame (B10). At `f1`
     the root walk enters `serializeAsyncIterable`
     (`Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`),
     which makes the stream task, queues the start row and makes the
     first `next()` call
     (`Source packages/react-server/src/ReactFlightServer.js:2134@f732f2ad70f3`).
     It walks no outcome. B10 item 3 for the base states the rest, and
     an outcome Date is the value of a slot of an outcome node only
     (input item 1).
   - An item or done job of the handle reaches no `R`, no node of the
     ordinary part, no Promise, no collection, no ordinary Date, no
     symbol slot and no generator. The Dates that it reaches are its
     own outcome Dates, each at its one slot. *Explanation.* An item job
     walks its wrapper `{'': v}` and the tree of `v`. A done job makes
     the outline `u` of `r1`. Its task-root pass reads no field, and
     its row walk visits the tree of `r1` (LLP 0126 B10 server
     item 2). These trees are disjoint from the ordinary part (B10
     item 3 for the base), and the outcome Dates also (input item 2).
     The walk does not enter a Date (LLP 0159 B26, "Nested walk").
   - `g1` is held only by `f1`.

   No clause about another handle is needed, because there is none.
2. **Shared state.** At an outcome Date the job takes the steps of
   B37 ("B2 with outcome Dates"): one native `toJSON` call that reads
   no clock
   (`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`),
   then the string arm and the `$D` marker
   (`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`).
   The shared state that B2 names is the same for one job of one
   handle in these cases. The proposed transfer uses B37 items 1–5
   at `k = 1`:
   - **Counters and queues.** No ID, pending unit, task or row. No
     import row and no read or write of `writtenSymbols`, because the
     string arm returns before the symbol branch.
   - **The dedupe map.** Its keys are `R`, `g1`, the nodes of the
     ordinary part with the Promises and the collections, and the
     objects of the tree of `r1`. An outcome Date gets no lookup and no
     entry. An outcome walk meets no key of the ordinary part (item 1).
     So the only hit of a job of the handle is its own outline root,
     whose retry sets `modelRoot` first (B2 items 2–3).
   - **The model root.** A Promise retry leaves a value of its own
     task in `modelRoot`, and a collection outline leaves `null`
     (B10). A job of the handle reads `modelRoot` only at its one hit.
     A Date step reads no `modelRoot`.
   - **The row size.** A Date adds its key length and its text length.
     The frame of its job restores the counter (B2 item 4).
   - **Task sets and the abort signal.** A Date makes no task and no
     abort listener.

   The proposed job comparison would match the rows and relative IDs
   of a job of the handle to the same job in the `SUT` run of `g1`
   with its Dates. The reservations of the
   ordinary part take the one counter between them, so only the
   absolute IDs differ.
3. **Counts and bound.** An outcome Date adds no ID, pending unit,
   import row or length field. So the bound `AM` of B10 item 2 with
   `k = 1`, the lifetime count of pending units, the debt and the
   close of `ME1` do not change.
4. **Word and order.** The word of `ME1` changes only in the text of
   the model row of the holder of an outcome Date: an item row at
   `s1` or the row at `u`. The marker is 28 or 31 ASCII bytes with no
   escape and no LF (LLP 0126 B10 server item 3), which are the
   proposed LLP 0100 framing and empty-row cases. The done job queues
   `u` before `C`: `outlineModel` retries the outline task at once
   (line 4245 of
   `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`),
   and the `C` row is queued after it (lines 2050 and 2061 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   Each item row is queued in an earlier job, and the regular queue is
   FIFO (LLP 0135 B5). These cases describe the proposed order of
   each outcome Date row before `C` on main. An outcome Date queues nothing. B38 makes no
   claim that the flush cuts are those of the input with each outcome
   Date replaced by `null`.
5. **Ledgers.** For `ME1` with the flag on, the candidate ledger argument uses B12. Its alias arms
   (B12 item 4) run only in the ordinary part, and an outcome walk
   meets none of their keys (item 1). An outcome Date is not a dedupe
   key, and the marker `$D` is not the ledger case `$y`. These cases explain the proposed transfer of B12’s `J1`–`J6` and the intended agreement with the ledger-off word, with no additional ID, pending unit or row.

**Client.** These are production steps.

1. **Routing.** The row `s1:x` calls `startAsyncIterable`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`,
   line 6079), which makes one buffer, one latch and one write index
   (lines 4102–4104 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   The rows at `s1` reach only this controller. All IDs are distinct
   (B10 item 2). So a row of the ordinary part and a symbol row reach
   a chunk of the response by their own ID, and no controller. The
   only dedupe hit of the handle is its own outline root (server
   item 2), and no walk of the ordinary part reaches an outcome object
   (server item 1). So the only wire reference to `u` is in `C`. An
   outcome has no `$@`, `$Q`, `$W` or symbol marker (input item 1,
   B10 item 3). So no cell parse reads a chunk of the ordinary part.
2. **Root waits and grant.** No outcome Date is in the root row, in a
   Promise or collection row or in a symbol row. So the dependencies of
   chunk 0 and of each Promise chunk are those of `ME1` (LLP 0134 B8).
   The root is granted at the same step as in `ME1`. A wake fills only
   its own slot, so no wake reads or writes an outcome Date slot. The
   program gets the handle only from the root value, so it reads a
   cell only after the grant.
3. **One parse for each chunk.** The proposed comparison requires at
   most one parse of each cell and `u`. The argument of
   [LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16
   ("Client: one parse per chunk") is about the status of one chunk
   and the call sites of `initializeModelChunk`. It does not use the
   start tag. The one reader gets each cell from one call
   (LLP 0126 B4), and the terminal cell reads `u` through
   `getOutlinedModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   No other parse reads `u` (item 1). No step of the ordinary part
   changes the status of a cell in these cases. The candidate parse
   count also needs the demand cases from listeners of chunk 0 and
   of Promise chunks. Each parse of a
   cell or of `u` revives each `$D` marker by case `D`, which returns
   `new Date(Date.parse(value.slice(2)))`
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   So it makes one client Date for each outcome Date slot. The Dates of
   the ordinary part decode as in LLP 0133 B1.
4. **Wake transients.** A cell can be parsed inside a wake, and the
   fill of a reserved cell parses it in the dispatch of its row
   (line 1038 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   Each such parse is one call of `initializeModelChunk`, which saves
   `initializingHandler` and `initializingChunk` and restores both in
   its `finally` block (lines 1338, 1339, 1354 and 1356 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   Case `D` reads neither variable and makes no handler. So an outcome
   Date adds no read or write of these two transients.
5. **Readiness and retain.** Case `D` makes no lookup, chunk,
   dependency, listener or wait (LLP 0126 B10 client item 2).
   Production has no pending count: `retainPendingChunk` and
   `releasePendingChunk` act only under `__DEV__` (lines 553 and 579
   of
   `Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`).
   So an outcome Date adds no readiness edge and no retain.
6. **Strong reachability after `C` and EOF.** In production
   `hasGCedResponse` is false and `unwrapWeakResponse` returns the
   response itself (lines 473 and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`).
   The handle is the iterator that line 4228 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`
   makes. Its `next` closes over the buffer, the latch and the response
   (lines 4102, 4199 and 4217 of that source). A resolved cell holds
   the response in its `reason` (line 998 of
   `Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`,
   line 1033 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`),
   and `initializeModelChunk` reads it there (line 1342 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   So each cell that the reader can still read is strongly reachable,
   with the response, through ordinary references. EOF settles only
   the chunks in the map of the response
   (`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`).
   The cells are in the buffer, not in that map. For the stream chunk
   `settleChunkOnClose` calls `error` or `close` of the controller
   (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`),
   and both return at once after `C`, because the latch is set (lines
   4153 and 4183 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   The chunk `u` is resolved and not yet parsed, or initialized with
   its `reason` set to `null` (line 1261 of
   `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`),
   so `settleChunkOnClose` changes it in neither case. `C` precedes EOF
   (server item 4). So EOF changes no cell and not `u`. A call after
   `C` or EOF reads its retained cell and parses it once, at that
   read.
7. **The Date identity partition.** Take as Date sites the Date
   allocations of the ordinary part (LLP 0133 B1: by result owner, or
   by container and own slot) and the outcome sites `(m, p)`, where
   the reader makes call `m ≤ t1 = n1 + 1` and `p` is the path of a
   Date slot in the outcome of ordinal `m`. The authored Date of
   `(m, p)` is the Date at `p` in item `m` of `g1` for `m ≤ n1`, and
   in `r1` for `m = t1`. Its client Date is the value at `p` in the
   outcome that the call settles with.
   - **One call for each site.** The handle has one reader, and it
     makes call `m` once. So a site has one call and one client Date,
     also for a call after `C` or EOF (client item 6).
   - **Two outcome sites, different cells or slots.** Different `m`
     give different cells, each parsed once, and the terminal cell
     reads `u` once. Different `p` in one outcome are different
     `new Date` steps of one parse. So the client Dates are different
     objects. The authored Dates are also different (input item 2).
   - **No Date past `t1`.** A reserved extra parses its done JSON, and
     a fast-path chunk holds `{done: true, value: undefined}`
     (LLP 0155 B5). Neither holds a Date.
   - **An outcome site and an ordinary allocation.** The client Date
     of an outcome site is made by the parse of a cell or of `u`. The
     client Date of an ordinary allocation is made by the parse of
     chunk 0 or of a Promise chunk (LLP 0133 B1). A collection list
     holds no Date (LLP 0134). So the client Dates come from different
     parses and are different objects. The authored Dates are also
     different (input item 2).
   - **Two ordinary allocations.** The relation of LLP 0133 B1 and B4
     is the premise for the proposed ordinary-allocation comparison.
     B38 proposes no authored-identity result for those allocations.

   The proposed comparison assigns two outcome sites the same client Date exactly when they
   are the same site, and by input item 2 that is exactly when the
   authored Dates are the same object. Preservation of the relation across completed schedules remains open. B38 makes no ruling on whether the
   certified observation includes it. The proposed agreement would use that correspondence if the identity relation is included.
8. **Epoch and observation.** Each client Date at an outcome site has
   the authored time value `t`, with no DS (LLP 0159 B26). The
   observation of `ME1` is extended at each outcome site by a native
   Date of the client realm with that time value, at the same own key
   or index. Ordinary Dates, symbols, Promise results and collections
   decode as in `ME1`.
9. **Agreement and liveness.** The proposed agreement compares completed runs on the observation of `ME1` extended by item 8. It uses LLP 0134 B5 with ledgers off, B12 with the flag on, and the outcome-site correspondence of item 7. Liveness is that of `ME1`: LLP 0134 B6 and the service of
   LLP 0126 B4 for the one handle. An outcome Date adds no step that
   needs service, and EOF grants nothing.

**Proposed transfer.** Under these premises the obligations from LLP 0134 B5 and B10 and B12 for `M` with `k = 1` concern `ME1T` in both ledger
profiles. The Date steps are those of LLP 0126 B10 for the one
handle. The observation is extended by Date kind and epoch at each
outcome site, with the partition of client item 7. Against the input
with each outcome Date replaced by `null`, the proposed comparison
needs equal counts of IDs, pending units, rows, import rows and
dependencies. The row text
and the flush cuts can differ. No new outcome shape and no ruling.

**Limits.**

- **Root Blob fields with one field.** Not in `ME1T`. B39 gives the
  separate classes `MRE1T` and `MR1T`: one single-shot field with the
  direct and Promise-result Blob fields of LLP 0159 B1, with and
  without a nonempty ordinary part.
- **One `X` field.** LLP 0157 B21 gives `MXE1T` and `MXE1T0`, with
  this section as a lemma.
- **The trees and leaves of LLP 0159 B12–B36, `MRQ` of LLP 0164, and
  Blob leaves in outcomes** (`MB1+` of LLP 0158 B14). As in the limits
  of B37. LLP 0158 B20 gives Blob leaves in outcomes as the separate
  class `MB1+T`, only with an ordinary part of the form of B27 items
  1–2, and LLP 0158 B21 as `MB1+SDT`, with that ordinary part and
  singly held valid Dates and registry symbols at its field and index
  slots. LLP 0158 B22 gives `MB1+TP`: `MB1+T` with root fields that
  each hold a fresh unshared exact native Promise with a fresh disjoint
  record or dense array as its result, and LLP 0158 B24 gives
  `MB1+SDTP`: `MB1+SDT` with these Promise fields. LLP 0158 B25 gives
  `MB1+TPD` and B26 gives `MB1+SDTPD`: these classes with valid singly
  held Dates at field and index slots of the results. LLP 0158 B27
  gives `MB1+TPS`: `MB1+TP` with registry symbols at field and index
  slots of the results, and B28 gives `MB1+TPDS`: `MB1+TP` with both.
- **Ordinary values outside the list of `ME1` item 2.** Not in
  `ME1T`. For the element sentinel the first missing fact is the
  special element behavior that LLP 0133 names. For Dates or symbols
  in collection lists it is the walk and token argument of the LLP 0134
  open roles. Local and well-known symbols, invalid Dates and Dates
  with added properties in the ordinary part, and every other family
  that LLP 0134 does not admit, stay open as LLP 0134 B7 states.
- **Development.** B38 does not transfer `ME1T` to a development
  profile.
- **Other placements and families.** As in B37: whole-item or
  whole-return Dates, array returns, Maps and Sets in outcomes, shared
  and invalid outcome Dates, symbols in outcomes, hints, failure,
  abort, malformed input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Byte claims.** The bytes of a Date text without DS and the flush
  cuts are not claimed.

### B39: Outcome Dates with one single-shot field and root Blob fields, `MRE1T` and `MR1T`

Prose-only. B39 proposes two one-field classes with root Blob fields.
It reads the source cases of B38 for the one handle and B37 for the
root Blob fields of [LLP 0159](0159-flight-blob-root-fields.explainer.md)
B1. It is a source explanation
at the pin for every finite number of ordinary nodes, Promises,
collections, ordinary Dates, symbols, Blob fields, windows, items,
outcome Dates and calls. It reads committed source with `git show`. It
uses no build, probe, model or gate, and no model checks it. It uses
no step of B27–B34 or B36. It takes the server Blob and ledger steps
of LLP 0159 B2–B5 and B9 as that LLP states them, and derives again
only the client steps that one handle changes.

**Production bases.**

- **`MRE1`.** An input of `MR` of LLP 0159 B1 whose base input is an
  input of `ME1` of B38, with at least one root Blob field. So `R` has
  the one single-shot field `f1`, a nonempty ordinary part in the
  families of `ME1` item 2, and one or more direct or Promise-result
  Blob fields of LLP 0159 B1 item 1. `MRE1` adds only these fields,
  not the trees and leaves of LLP 0159 B12–B36.
- **`MR1`.** An input of `MR` of LLP 0159 B1 whose base input is an
  input of `M` of B10 with `k = 1` and an empty ordinary part, with at
  least one root Blob field. So the own fields of `R` are `f1` and the
  Blob fields, and no other. `f1` satisfies item 1 of `ME1`, and no
  outcome holds a Blob. LLP 0134 admits a root with only one iterator
  field, and B10 admits `k ≥ 1`, so the base is in `M`. LLP 0157 B12
  item 2 uses the same reading. LLP 0159 B1 lists `M` with `k ≥ 1` as
  a base.

The proposed transfer uses LLP 0159 B2–B8 for both bases with ledgers
off and B9 with the flag on, with the B10 and B12 cases at `k = 1`
as described in B38. No two of `MRE1`, `MR1`, `ME1` of B38 and
`MRE` of B37 have a common input: `MRE` has `k ≥ 2`, `ME1` has no Blob
field, and `MR1` has no field other than `f1` and the Blob fields,
while `MRE1` has one.

**Classes.** `MRE1T` is `MRE1` with outcome Dates, and `MR1T` is `MR1`
with outcome Dates. Both are production classes, in both ledger
profiles. B39 has no development class.

**Inputs.** An input of `MRE1T` or `MR1T` is an input of `MRE1` or
`MR1` with valid native Dates added to the outcomes of `g1`, under
input items 1–4 of B38, with these changes:

1. **Placement.** No outcome Date is a value in a Blob field, a Blob
   `β` or a Promise `p` of LLP 0159 B1 item 1. As in B38, each outcome
   Date is the value of an own slot of an outcome node.
2. **Disjointness.** Each Blob `β` and each Promise `p` is added to
   the objects from which an outcome Date is disjoint.
3. **Base.** With each outcome Date replaced by `null` at its own
   slot, the input is an input of `MRE1` or `MR1` with the same Blob
   fields, outcomes and call program. In `MR1T` input item 3 of B38 is
   vacuous, because no field holds an ordinary Date.

B39 adds no other premise.

**Server.** LLP 0159 B2–B5 and B9 are stated for each base of
LLP 0159 B1, and they use no second handle. B39 reads them with the
one handle and adds outcome Dates.

1. **Reach.** The proposed reach transfer uses server item 1 of B38 with the Blob fields as part
   of the ordinary part (LLP 0159 B1 item 3). The walks of the
   ordinary part are then also the retry of each `q` and each Blob
   retry (LLP 0159 B2). The retry of `q` walks only `β`, and a Blob
   retry walks only its own task model and windows. So they reach no
   `g1`, no outcome object and no outcome Date. An item or done job of
   the handle reaches no `β`, no `p`, no task array and no window
   (input item 2, LLP 0159 B1 item 3).
2. **Shared state.** The proposed state transfer uses server item 2 of B38 with the keys of
   LLP 0159 B4 item 2 added to the dedupe map: each direct `β`, each
   `p`, each Blob task array and each window. They are fresh and owned
   by one Blob field. An outcome walk meets none of them, and a walk of
   the new work meets no key of the handle. So the only hit of a job of
   the handle is its own outline root, and the only hits of the new
   work are the own roots of the Blob retries. The retry of `q` leaves
   the marker string in `modelRoot` (LLP 0159 B4 item 3), and a job of
   the handle reads `modelRoot` only at its own hit, after its retry
   sets it. A read step runs in no job, and no job runs inside a read
   step (LLP 0159 B3). The proposed job comparison would match the
   rows and relative IDs to the same job in the `SUT` run of `g1`
   with its Dates.
3. **IDs, bound and `s1`.** The bound is `AR` of LLP 0159 B5, with
   `A0 = AM` of B10 item 2 for `k = 1`. In `MR1` the ordinary terms of
   `AM` are zero, so `A0 = 1 + R1 + D1`. Require `AR ≤ 2^31 - 1`. An
   outcome Date adds no ID, pending unit, import row or length field.
   So `AR`, the lifetime pending count, the debt and the close of the
   base do not change. A Blob field before `f1` in the walk order
   reserves its `b` or `q` before the stream task, so `s1 = 1` need
   not hold, in `MR1` also. B39 uses only the IDs relative to the
   start of a job and the fact that all IDs are distinct.
4. **Word and order.** The proposed outcome Date ordering before `C` on main uses the queue cases of B38 server item 4. The start row at `s1` is
   queued in the root walk at `f1`, so it precedes the root row. The
   row at each `q` and the input block of each Blob follow O1–O4 of
   LLP 0159 B3, and they can come before or after `C`. An outcome Date
   queues nothing and changes no order constraint. B39 makes no claim
   that the flush cuts are those of the input with each outcome Date
   replaced by `null`.
5. **Close.** While a Blob is read, its task is not retried, and the
   pending count is at least one (LLP 0159 B5). So the response closes
   only after every Blob task is retried and every row is written,
   also after `C` has flushed. So EOF comes after every row of the
   input: each row at `q`, each input block and `C`.
6. **Ledgers.** With the flag on, the proposed ledger transfer uses B12 for the
   base with `k = 1` and LLP 0159 B9 for the new work: the root unit creates each direct
   Blob task and each new Promise task, the unit of `q` creates the
   Blob task of its result, and no new walk calls
   `recordUnitReference`. An outcome Date is not a dedupe key, and
   `$D` is not `$y` (B38 server item 5). These cases explain the proposed transfer of `J1`–`J6` and the intended agreement with the ledger-off word.

**Client.** These are production steps.

1. **Routing.** The proposed routing uses client item 1 of B38. All IDs are distinct
   (server item 3). So a row at `q`, a model at `b` and a part or type
   definition reach a chunk of the response by their own ID, and no
   controller. An outcome has no `$B` or `$@` marker (input item 1,
   B10 item 3). So no cell parse reads a chunk of the ordinary part, a
   chunk `q` or `b`, or a definition.
2. **Root waits and grant.** The dependencies of chunk 0 are those of
   the base and one for each direct `b` that the parse of the root
   finds missing, in the fill form or the subscription form of
   LLP 0159 B6. The start row precedes the root row (server item 4),
   so the handle adds no dependency. The base dependencies are those of
   LLP 0134 B8 for the ordinary part of `MRE1`, and there are none in
   `MR1`. The root is granted in the parse when the count is zero, or
   in the dispatch of the row that removes the last dependency
   (LLP 0159 B6). Row dispatch is not reentrant, so that wake is at a
   step boundary of the one controller. No outcome Date is in the root
   row, in a Promise or collection row, at `q` or at `b`. So no
   dependency changes, and no wake reads or writes an outcome Date
   slot. The program gets the handle only from the root value, so it
   reads a cell only after the grant. Rows at `s1` that arrive while
   the root is blocked stay in the controller (LLP 0159 B6, "Effect
   on the handles").
3. **The hand-off from `q` to `b`.** The row at `b` releases a blocked
   chunk `q` in its own dispatch (LLP 0159 B6, "Promise results"). The
   root does not wait for `q`: `$@` returns the chunk of `q` and adds
   no dependency (line 3094 of
   `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`).
   That wake reads no cell and no `u`, and production has no retain to
   hand off (B38 client item 5). A listener of `q` can call `next()`.
   That call is a call of the one reader, and client item 4 applies to
   it.
4. **Parses, wake transients and readiness.** The proposed transfer uses client items 3–5 of B38. The parse count depends only on the status of a chunk, and no
   step of the ordinary part, of `q`, of `b` or of a definition
   changes the status of a cell (item 1). A cell parse inside a wake of
   the root grant, of a Promise chunk or of a chunk `q` is one call of
   `initializeModelChunk`, as in B38 client item 4. Case `D` makes no
   lookup, chunk, dependency, listener or wait, and production has no
   pending count.
5. **EOF, recipes and strong references.** Client item 6 of B38 explains the proposed transfer for the cells,
   `u` and the stream chunk. EOF comes after every row
   (server item 5). At EOF `settleChunkOnClose` acts only on a pending
   chunk, a weak pending chunk and an initialized chunk with a
   `reason` that is not `null` (lines 1548, 1553 and 1557 of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   Each other chunk of the input is in one of these states, so EOF
   changes none of them:
   - a recipe of chunk 0, of a Promise chunk, of `q` or of `b` that no
     read has parsed. Its status is resolved, and its `reason` holds
     the response (line 1033 of
     `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`);
   - an initialized model chunk, whose `reason` is `null` (line 1262 of
     `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`);
   - a part or type definition, which is an initialized chunk with a
     `null` reason
     (`Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`,
     `Source packages/react-client/src/ReactFlightClient.js:952@f732f2ad70f3`).

   The proposed EOF transfer requires that no chunk of the input
   remain pending or blocked at EOF. Each row has
   arrived, a fill with listeners initializes its chunk at once
   (1014), and the dispatch of the row at a missing `b` removes its
   dependency (LLP 0159 B6). A first `then` on chunk 0 after EOF parses
   the root recipe. Each `$B` marker calls `getOutlinedModel`, which
   finds `b` in the map: `getChunk` makes an error chunk only for an ID
   that has no chunk (lines 1968, 1970 and 1983 of
   `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   It initializes a recipe at `b` or reads the initialized chunk
   (lines 2695–2706 of
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`),
   and the definitions are initialized. So the Blob is made with no
   dependency, as in the subscription form of LLP 0159 B6. A `then` on
   the thenable of a Promise-result field after EOF parses `q` in the
   same way. In production the response is held strongly (lines 473
   and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`).
   The program holds chunk 0 or a chunk `q`, a recipe holds the
   response, and the response holds its chunk map. The client source
   has no call that deletes an entry of that map. So each recipe can
   still be read after EOF.
6. **The Date identity partition.** The proposed identity comparison uses client item 7 of B38 with
   these additions. A Blob is not a Date site. The rows at `q` and `b`
   and the definitions hold no `$D` (LLP 0159 B2). So no parse of `q`
   or `b` makes a client Date, and the client Date of an outcome site
   is made only by the one parse of its cell or of `u`. Each new Blob
   is one allocation, made in the one parse of its holder, and it is
   not equal to another value of the observation (LLP 0159 B7). In
   `MR1T` there is no ordinary allocation, so the partition has only
   outcome sites.
7. **Epoch and observation.** The proposed comparison extends the observation of B38 item 8 at each outcome site by a
   native Date of the client realm with the authored time value, at
   the same own key or index, with no DS. Blob fields decode as in
   LLP 0159 B7: a native Blob with the fixed bytes and normalized type
   at a direct field, and a thenable that fulfills with such a Blob at
   a Promise-result field.
8. **Agreement and liveness.** The proposed completed-run comparison
   combines item 7, the open LLP 0159 B7 comparison for the base and
   the candidate identity relation of item 6. The proposed progress
   transfer uses LLP 0159 B8 with LLP 0126 B4 service for the one handle. An
   outcome Date adds no step that needs service, and EOF grants
   nothing.

**Proposed transfer.** The open extension of LLP 0159 B2–B9 to
`MRE1T` and `MR1T` in both ledger profiles uses the cases of B10 and
B12 for `k = 1`. The Date steps are those of LLP 0126 B10
for the one handle. The observation is extended by Date kind and epoch
at each outcome site, with the partition of client item 6. Against the
input with each outcome Date replaced by `null`, the proposed
comparison needs the same counts of IDs, pending units, rows,
import rows and dependencies. The
row text and the flush cuts can differ. No new outcome shape and no
ruling.

**Limits.**

- **One `X` field with root Blob fields.** LLP 0157 B22 gives
  `MXRE1T`, `MXRE1T0`, `MX1RT` and `MX1RT0`, with this section as a
  lemma.
- **The trees and leaves of LLP 0159 B12–B36, `MRQ` of LLP 0164, and
  Blob leaves in outcomes** (`MB1` and `MB1+` of LLP 0158 B12 and
  B14). As in the limits of B37.
- **Blobs outside LLP 0159 B1.** Shared Blobs, Blobs in collections,
  a shared Promise, failed or canceled reads and the other open cases
  of LLP 0159 B10.
- **Ordinary values outside the list of `ME1` item 2.** As in the
  limits of B38.
- **Development.** B39 does not transfer `MRE1T` or `MR1T` to a
  development profile.
- **Other placements and families.** As in B38.
- **Byte claims.** The bytes of a Date text without DS and the flush
  cuts are not claimed.

### B40: checked bound for terminal and surplus calls at dispatch boundaries

In main and alternate of B8, each designated terminal
call selects its own handle's terminal cell. It is pending before
dispatch of that handle's `C` and owns the return after it. A surplus
call either takes its ordinal cell, pending before `C` and done with
undefined afterward, or takes the fast path beyond the closed buffer.
A reader does not reacquire a surplus cell it reserved on an earlier call.
The bound covers the bare stop and the outline writer forms in these
profiles, with dispatch of whole rows and no wake reentry.

TLA tree/l4/flight-wire/FlightMultiHandle.tla#TerminalAtClose
TLA tree/l4/flight-wire/FlightMultiHandle.tla#SurplusAtClose

In main the terminal ordinals are 3 and 2 and the surplus ordinals are
4 and 3. In alt the terminals are at 2, 1 and 2 and the surplus calls
are at 3 and 2 on f1 and f2. The f2 terminal in alt has no preceding
item. Arranging a call before or after its own `C` reaches the pending
and latched cases. `NoReservedSurplus` and `NoFastSurplus` fail as
reachability controls in both profiles under the dedicated runner.
`TerminalAtClose` and `SurplusAtClose` check selection codes and outcome
tags. The concrete replay tests object identity and own-property shape,
including retained surplus versus a fresh fast-path result.

The [checked bound and runbook](0156-flight-multiple-iterator-fields.explainer.md#mixed-iterator-measurements)
give the exact native fixtures, source correspondence, checks and exclusions.
Neither this rule nor the earlier abstract completion property checks
initialization of every owed result. B41 checks that separately for fixed programs.

### B41: Initialize the owed results in four fixed mixed-root programs

Use the exact main order of four f1 calls followed by three f2 calls,
and the alternate order of three f1, two f2 and two f3 calls. One passive
direct attachment is owed per issued site, also in issue order, through
an independently serviced action. The two repeatable programs use the
reader counts and order in the [finite evidence](0156-flight-multiple-iterator-fields.explainer.md#finite-verification-finite-ruling-for-mixed-root-owed-initialization).

`FlightMixedOwed` configures the alternate authors (`Main = FALSE`).
`FlightMixedOwedMain` instantiates `Main = TRUE`. In each module `.cfg`
uses `Repeatable = FALSE` and `.alt.cfg` uses `Repeatable = TRUE`.
`OwedSafety` checks site selection and payload when initialized, recipe
and pending exclusions at attachment and EOF, and closure conditions.
Main also checks accepted and dispatched row counts and a set of
served registration IDs. Alternate folds passive service into dispatch
or attachment. `EventuallyInitialized` requires a joint state with
writable finish, full dispatch, finished close loops, clean EOF, all
calls and attachments, and initialized results. Main also requires
every registration ID in the served set.

Assume a nonpressured writable with sufficient capacity for the fixed
word. `Spec` gives weak fairness separately to producer, write, finish,
dispatch, close-loop progress, EOF, call and attachment. At a clean
EOF, an issued result can still be a recipe until its attachment runs.
Calls can also be delayed until after EOF. The reachability probes in
the finite evidence cover pending listeners, ready-but-uninitialized
recipes and retained versus fast surplus. Callback order stays outside
this check.
TLA tree/l4/flight-wire/FlightMixedOwed.tla#OwedSafety.
TLA tree/l4/flight-wire/FlightMixedOwed.tla#EventuallyInitialized.
TLA tree/l4/flight-wire/FlightMixedOwedMain.tla#OwedSafety.
TLA tree/l4/flight-wire/FlightMixedOwedMain.tla#EventuallyInitialized.

### B42: Deliver direct callbacks on the first f1 yield

In the exact main and alternate B40 roots, the fixed program in the
[callback evidence](0156-flight-multiple-iterator-fields.explainer.md#mixed-callback-measurements)
observes the first f1 result with three direct registrations. It makes
one nested registration inside the first callback. A text definition
cannot deliver this result. The model row supplies the recipe with its
definition already present. The client can initialize when the model
resolves a reserved cell with listeners, or when the first later
attachment finds a recipe
(`Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
Pending registrations are appended and woken in order. An initialized
cell calls the nested listener inline before the outer callback resumes
(`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
The initialized result is shared by these registrations, not by
neighboring handles. The order is first, nested, return marker, second,
third, with the same order for split and post-EOF attachment.

The checked labels distinguish shared retained keys from private
fast-path sites and record that order only for the selected cell.
Concrete result shape, receiver, argument and identity are checked
in the pinned public traces. LLP 0157 B24 gives the repeatable sites.
No sibling callback, native Promise job, other ordinal or broader
completion or composition claim follows.

`Selection` checks the frozen buffer length and the equality partition
of all issued keys. `Delivery` checks the exact direct log prefix or
its absence before the selected yield is ready. `Completed` requires
EOF, every site issued and all five log entries. The controls reach
three pending registrations, one delivered split registration and EOF
before the first call. Both configs use all four caller programs. The
`.cfg` safety run permits stuttering at any point and `.alt.cfg` adds
weak fairness of root, dispatch, issue, attach, end, schedule, J1 and J2.

TLA tree/l4/flight-wire/FlightMixedCallbacks.tla#Selection
TLA tree/l4/flight-wire/FlightMixedCallbacks.tla#Delivery
TLA tree/l4/flight-wire/FlightMixedCallbacks.tla#Completed
TLA tree/l4/flight-wire/FlightMixedCallbacks.tla#WitnessExcluded

### B43: Landmark slicing of the captured main word

For the two field-gated main captures in the
[mixed iterator slicing evidence](0156-flight-multiple-iterator-fields.explainer.md#mixed-iterator-slices),
`SlicePrefix` checks logical byte offset, the row prefix including row
ID, tag, size and dispatch offset, length-parser state at certified
cuts, and a blank completed parser at EOF. The producer commits blocks
in field order. The parser can receive any contiguous FIFO offer ending
at a currently available landmark. The executable capture and replay
check literal byte equality and actual dispatched bodies. In the
single-shot main word, the empty text item remains
undispatched at its comma and dispatches upon the following byte.
The `ExcludeWitness` controls reach that comma and a split UTF-8
character, as well as pre-dispatch starts, items and stops, multi-row
offers and EOF. The bound includes the repeatable main of LLP 0157 B25.
The one config checks safety on these two normalized captured words.

TLA tree/l4/flight-wire/FlightMixedIteratorSlices.tla#SlicePrefix
TLA tree/l4/flight-wire/FlightMixedIteratorSlices.tla#ExcludeWitness

### B44: Adopt one selected f1 cell with a native Promise

Keep the four fixed programs and direct registrations of B42 and LLP
0157 B24. In each run add one `Promise.resolve(cell).then(onValue)`,
at the selected first yield, first reader's terminal result, or the
listed surplus site. LLP 0157 B26 identifies the peer sites. The
[native replay](0156-flight-multiple-iterator-fields.explainer.md#native-adoption)
lists the exact cases. The result wrapper is not itself a thenable.

The production chunk has a Promise prototype but is a constructed
thenable, not a native Promise
(`Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`).
Scheduling adoption does not deliver the user reaction. Assimilation
J1 calls the chunk's `then`. If the cell is still pending it registers
the native resolve function. Otherwise it can initialize a model recipe
and resolve inline
(`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
Dispatch of the relevant model or C then services an already attached
resolve function if one is pending. The terminal writer does not
deliver a terminal result. C writes that result and fills the reserved
suffix (`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`).
A surplus call outside the frozen buffer instead starts with its own
fulfilled result
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
J2 is a separately queued native user reaction in all cases.

`NativeDelivery` checks job phase against readiness and records the
selected key, outcome and own-`value` bit at reaction. `NativeService`
requires a reacted job under B42's `.alt.cfg` service assumptions.
The witness controls reach a peer pending resolver, readiness before
assimilation, a terminal reaction queued before EOF and both surplus
result shapes. The model uses one selected adoption per execution.

The reaction gets the exact result of the selected cell. A retained
surplus result has no own `value` property while a fresh result has
an own `value: undefined`. The empty single-shot alternate terminal
also has no own `value`. This check does not order different native
adoptions or callbacks across handles. Nor does it cover other
ordinals, further reader programs, rejection or development.

TLA tree/l4/flight-wire/FlightMixedCallbacks.tla#NativeDelivery
TLA tree/l4/flight-wire/FlightMixedCallbacks.tla#NativeService
TLA tree/l4/flight-wire/FlightMixedCallbacks.tla#NativeWitnessExcluded

### B45: Two designated adoptions in the same callback program

Use the four B42 programs with the same direct registrations. Schedule
two distinct native promises in call order, first on the first f1 yield
and then on the first f2 result. The first f2 result is a yield in both
main profiles and a terminal result in both alternates. In the two X
programs also check the separate variant replacing the f2 site with the
peer f1 yield site. Each promise has its own assimilation and reaction
even when the sites select one retained chunk.

Both jobs use one FIFO projection. A ready J1 enqueues its J2. A pending
J1 registers on its selected cell and the row that readies that cell
enqueues its J2. When both wait on the alias, that row enqueues both
in registration order. User reactions cannot run during dispatch.
Each reaction must observe its own result key and outcome. Across
distinct handles, either result can arrive first. The check does not
impose a schedule-invariant cross-handle log. The
[two-adoption evidence](0156-flight-multiple-iterator-fields.explainer.md#two-designated-adoptions)
records the exact sites, sampled timing and residual scope.

`PairDelivery` includes the B42 key and direct log checks. It accounts
for each queued J1 and J2, the results at the two targets and the
order of reactions in the shared-cell variant. `PairCompleted` adds
both native reactions to B42 completion. Both configs include all
four authors, with the alias option only on repeatable f1. Only
`.alt.cfg` checks liveness. It adds weak fairness for root, issue,
attach, end, paired dispatch, scheduling and FIFO job service.
The controls reach both sibling winners and two queued J2 jobs on
the shared f1 cell.

TLA tree/l4/flight-wire/FlightMixedCallbackPair.tla#PairDelivery
TLA tree/l4/flight-wire/FlightMixedCallbackPair.tla#PairCompleted
TLA tree/l4/flight-wire/FlightMixedCallbackPair.tla#PairWitnessExcluded

### B46: finite verification attachment and callback bound for the single-shot site pairs

Prose-only transfer of [LLP 0253](0253-flight-mixed-site-pair-callback-bound.explainer.md)
to this LLP's exact main and alternate programs. Finite verification proposal uses
two registrations at any pair among the seven issued sites of each
program, including the same
site twice. Each can be a direct listener or a native adoption as
specified by LLP 0253 B1–B3. Passivity concerns the top-level program
and its effect on demand. The direct log includes a prescribed nested
same-cell observation. The separately checked direct and native
programs keep their original scope.

### B47: Passive callbacks and render service under the serviced relay

Prose-only transfer to [LLP 0275](0275-flight-serviced-alternate-callbacks.explainer.md)
for the exact single-shot alternate. The replay checks all seven proper
call cuts with two registration schedules. In one, attach at the prefix
sites before the suffix write and at the remaining sites after stable
primary commit. In the other, attach at every site after commit. The
host services the post-EOF continuation that issues the outstanding
calls and submits the complete ordered list, then services render and
commit. This uses the independent submission in LLP 0270. In particular,
root acquisition followed by complete receipt and EOF before the first
call is an admitted cut. The `f0`-only capture of LLP 0162 B1 supplies
zero iterator positions on that cut. A general lift through that
capture would need additional submission and per-site grant evidence.

<a id="b48"></a>
### B48: Settle two independent controllers in opposite orders

TLA tree/l4/flight-wire/TraceMixedCallbacks.tla#ControllerOrder

At bd1b10d8245d make a production and a development root with
a native pending Promise, a Map with the same Promise and a Blob,
a single-shot generator and a repeatable iterable. Release the
gates six immediates apart. Each iterator yields its ordinal, the
Promise and a fresh Blob, then returns its ordinal and the Promise.
Issue both yields in either order, resolve the shared Promise with
two more Blobs, then issue the returns in reverse yield order.

Deliver one row per turn on the Node client. Exclude the development
time origin from numbering and require it only in development. Compare
4:x and 5:X, the two item headers and the two close headers. Check
each returned or yielded handle against the root handle. Compare
ordinals at callback time under [LLP 0160 B12](0160-flight-iterator-callback-delivery.explainer.md#b12).
This is one mixed pair, with no claim for arbitrary schedules.

## Boundary contract

The proposed source domain starts with B1, and the proposed composition concerns the mixed input
`M` of the first item of B10. The proposed composition concerns the
ledger-off profile of LLP 0134 and, by B12, for the pinned build with
no authored ledger use. LLP 0157 widens it to successful repeatable
`X` fields, and LLP 0158 to Blob leaves in iterator outcomes. B13
describes a proposed extension for the class `KH`: the class of B1 with admitted hint calls before
the first suspension of each generator, under KH1–KH5. Its priority
claim also needs the accepting writable or the byte bound of
LLP 0143 B5. B14 describes a proposed extension for the classes `MH`, `MXH` and `MBH`: the same
calls in `M`, `MX` and `MB`, under the premises of the base, KH1–KH5
and EH, in the pinned flag-on build. Its priority claim needs the
accepting writable or the byte bound of B14 step 5, which counts the
import rows. B15 describes a proposed extension for `MX1H`, `MB1H` and `MB1+H`, the same calls in
`MX1`, `MB1` and `MB1+`, and `MBH`, `MB1H` and `MB1+H` with several
Blob leaves in one return (W13), under the same premises. B16 describes a proposed extension for
`MRFH`, the same calls in the inputs of `MRF` of LLP 0159 B19, under
the premises of that section, KH1–KH5, KR and EH. B17 describes a proposed extension for `MRLH`,
the same calls in the inputs of `MRL` of LLP 0159 B20, under the same
premises read for `MRL`. B18 describes a proposed extension for `MRUH`, the same calls in the
inputs of `MRU` of LLP 0159 B21, under the same premises read for
`MRU`. B19 describes a proposed extension for `MRSH`, the same calls in the inputs of `MRS` of
LLP 0159 B22, under the same premises read for `MRS`. B20 describes a proposed extension for
`MRKH`, the same calls in the inputs of `MRK` of LLP 0159 B23, under
the same premises read for `MRK`. B21 describes a proposed extension for `MRIH`, the same calls in
the inputs of `MRI` of LLP 0159 B24, under the same premises read for
`MRI`. B22 describes a proposed extension for `MRGH`, the same calls in the inputs of `MRG` of
LLP 0159 B25, under the same premises read for `MRG`. B23 describes a proposed extension for
`MRDH` over `MRD` of LLP 0159 B26, with DS for the byte inventory.
B24 describes a proposed extension for `MRDNH` over `MRDN` of LLP 0159 B27, with DS only for its
valid Dates and DN for the observation of an invalid whole result.
B25 describes a proposed extension for `MRDSH` over `MRDS` of LLP 0159 B28, with DS per slot.
B26 describes a proposed extension for `MRAMQXDH` over `MRAMQXD` of LLP 0159 B36, with DS per
Date slot, and the hint classes of its subclasses that B26 names.
B27 describes a proposed extension for the development roots `MD` (conditional profile, profiling
and ledgers off) and `MD-P` (unpatched default `NODE_DEV` bundle),
under the premises that B27 names. B28 describes a proposed extension for `MDB` and `MDB-P`, the
same roots with direct root Blob fields, under the premises that B28
names. B29 describes a proposed extension for `MDBQ` and `MDBQ-P`, the roots of B27 with
Promise-result Blob fields and zero or more direct root Blob fields,
under the premises that B29 names. B30 describes a proposed extension for `MDD` and `MDD-P`, the
roots of B27 with valid singly held Dates at ordinary record fields
and array indices, under the premises that B30 names. B31 describes a proposed extension for
`MDBD`, `MDBD-P`, `MDBQD` and `MDBQD-P`, the roots of B28 and B29 with
the Dates of B30, under the premises that B31 names. B32 describes a proposed extension for `MDS`
and `MDS-P`, the roots of B27 with ordinary registry symbols other than
the element sentinel at ordinary record fields and array indices, under
the premises that B32 names. B33 describes a proposed extension for `MDSB`, `MDSB-P`, `MDSBQ` and
`MDSBQ-P`, the roots of B28 and B29, with or without the Dates of B31,
with the symbols of B32, under the premises that B33 names. B34 describes a proposed extension for
`MDSD` and `MDSD-P`, the roots of B27 with the symbols of B32 and the
Dates of B30 and no Blob field, under the premises that B34 names. B35
describes a proposed extension for `MT`, the production subclass `MO` of `M` with valid singly held
Dates in the item trees and record returns of its handles, in both
ledger profiles, and `MDT` and `MDT-P`, the roots of B27 with those
Dates, under the premises that B35 names. B36 describes a proposed extension for `MDBT`, `MDBQT`,
`MDDT`, `MDBDT`, `MDBQDT`, `MDST`, `MDSBT`, `MDSBQT`, `MDSDT` and their
`-P` classes, the roots of B28–B34 with the outcome Dates of B35, under
the premises that B36 names, with the Date identity partition of B36.
B37 describes a proposed extension for `MET` and `MRET`, the production roots `M` of B10 with
`k ≥ 2` fields and no array return, and those roots with the root Blob
fields of LLP 0159 B1, with the outcome Dates of B35, in both ledger
profiles, under the premises that B37 names, with the outcome Date
identity partition of B37. B38 describes a proposed extension for `ME1T`, a separate production
class: the roots `M` of B10 with one single-shot field, a nonempty
ordinary part in the families that B38 lists, no Blob and no array
return, with the outcome Dates of B35, in both ledger profiles, under
the premises that B38 names, with the outcome Date identity partition
of B38. B39 describes a proposed extension for `MRE1T` and `MR1T`, separate production classes:
the roots `M` of B10 with one single-shot field and one or more direct
or Promise-result Blob fields of LLP 0159 B1, with a nonempty ordinary
part in the families of B38 (`MRE1T`) or with no other field (`MR1T`),
no Blob in an outcome and no array return, with the outcome Dates of
B35, in both ledger profiles, under the premises that B39 names, with
the outcome Date identity partition of B39.
These source extensions are open beyond their recorded finite
profiles. Other inputs remain open as in LLP 0134 B7. The open items of
B10 and the open list of B12 name the first missing premise of the
known cases. The lists are not complete.

## Sources

- OBSERVED B48, `Source packages/react-server/src/ReactFlightServer.js:1993@bd1b10d8245d`.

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
- `Source packages/react-server/src/ReactFlightServer.js:4346@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`
  outline a collection inside the walk that reaches it.
- `Source packages/react-server/src/ReactFlightServer.js:5021@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5043@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5054@f732f2ad70f3`
  record a unit reference at a reused entry.
  `Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5859@f732f2ad70f3`
  complete ledger work and queue ledger rows.
- `Source packages/react/src/ReactCacheImpl.js:135@f732f2ad70f3`
  is the only caller of the unit cache hooks.
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6079@f732f2ad70f3`
  make one controller per start row.
- `Source packages/react-server/src/ReactFlightServer.js:2140@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5848@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7822@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8065@f732f2ad70f3`
  emit a hint row while a task is pending, remove the root task and
  write the hint loop.
- `Source packages/react-server/src/ReactFlightServer.js:6566@f732f2ad70f3`
  queues a binary length pair behind the atomic sentinel.
- `Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6272@f732f2ad70f3`
  frame every length tag alike.
- `Source packages/react-client/src/ReactFlightClient.js:6013@f732f2ad70f3`
  ignores the ID of a hint row.
- `Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`,
  `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:210@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:951@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`
  give the empty flush of a prompt `pipe` while the root task is
  pending.
- `Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7896@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1146@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`
  run the root task with `currentRequest` set, so a hint call in it
  resolves the request at line 1130 in both builds.
- `Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`
  queue a symbol row as an import row and write the import loop before
  the hint loop.
- `Source packages/react-server/src/ReactFlightServer.js:1390@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1446@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:1471@f732f2ad70f3`
  are the callers of `recordUnitReference` that the execution premise
  of B12 excludes.
- `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4564@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3446@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8348@f732f2ad70f3`
  start a Blob read in the walk that visits the Blob, defer its ping
  to a later job and leave the all-ready step inert while the root
  task is pending (B16).

## Invariants

- INV-MIXEDOWED TLA tree/l4/flight-wire/FlightMixedOwed.tla#OwedSafety
- INV-MIXEDOWEDMAIN TLA tree/l4/flight-wire/FlightMixedOwedMain.tla#OwedSafety

The checked owed-safety properties are linked above. The source cases
explain the proposed broader invariant: one counter for fresh IDs,
starts before the root, definitions before readers, each handle's
items before its `C`, and no closing while a handle owes a row. The
proposed observation assigns each call the certified outcome of its
own handle and ordinal.

B12 explains the intended ledger noninterference for IDs, pending
units and rows. B13 targets the joint `Hcert` in field order and
base outcomes after hint erasure. B14 describes the preservation
obligation for `MH`, `MXH` and `MBH`, including import rows in the
erased word and no extra work from the ledger flag at the hint step.
B15–B22 explain the corresponding obligations for the additional
classes: unchanged text pairs for `MRLH`, no extra allocation,
pending unit or row for `MRUH` undefined slots, `MRSH` special
numbers, `MRKH` special-number keys and members, `MRIH` BigInt values,
and `MRGH` BigInt keys and members. B16 addresses `MRFH`. The general
transfer remains open.


## Model

`FlightMultiHandle` checks producer and cursor rules at whole-row
boundaries (B3–B8 and B40). `FlightMixedOwed` and its main instance
check owed initialization (B41). `FlightMixedCallbacks` and
`FlightMixedCallbackPair` check designated callbacks and native jobs
(B42, B44 and B45). `FlightMixedIteratorSlices` uses the shared parser
operators of `FlightRecordYieldSlices` to check the captured main
words (B43).

## Rulings

The successful mixed-sequence bounds in [R-105](0090-flight.explainer.md#r-105) apply at the profiles recorded there. The general mixed-field composition remains open.

[R-128](0004-conformance-and-verification.explainer.md#r-128) gives the exact configured
property scopes. [R-129](0004-conformance-and-verification.explainer.md#r-129) gives the
trace rule at the words and projected steps supplied by the individual
replay runners.

The pin, Earlier assumptions, R-087 and R-088 are unchanged. the surplus-read and late-pipe failures keep their counted FAILs
and allowances. All-order coverage remains unmet, with no qualified pass. No cutoff and no proof reuse. The
[failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) names the next question and the
counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight mixed-callbacks` checks both orders. Changing a terminal owner violates `ControllerOrder`. These are R-129 observations.

From the current checkout, use lockfile-matched Everystate 0.4.7 and
fresh report paths. The focused
selector includes ordinary configs and registered controls. `multi-handle`
adds the manual zero profile and expects `NoInterleave` and `NoReservedSurplus` to fail.
`mixed-iterators` covers main and alt reserved and fast witnesses and the
repeatable profiles. `mixed-owed` runs separate safety and fair passes
with the bound's reachability probes. These configurations disable
deadlock checking. The temporal properties provide the stated progress checks.

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

```sh
checker="$PWD/node_modules/everystate/native/$(node -p 'process.platform + "-" + process.arch')/everystate"
mkdir -p reports
pnpm check --only FlightMultiHandle --only FlightMultiHandle.alt \
  --only FlightMixedOwed --only FlightMixedOwed.alt \
  --only FlightMixedOwedMain --only FlightMixedOwedMain.alt \
  --only FlightMixedCallbacks --only FlightMixedCallbacks.alt \
  --only FlightMixedCallbackPair --only FlightMixedCallbackPair.alt \
  --only FlightMixedIteratorSlices
pnpm flight multi-handle -- reports/multi-handle
pnpm flight mixed-iterators -- reports/mixed-iterators "$checker"
pnpm flight mixed-owed -- reports/mixed-owed "$checker"
```

Source launchers check build stamps and source against the invoking
checkout's `react.sha`. A newer pin provides a separate comparison. For the
`f732f2ad70f3` evidence, use a separate checkout at
`9637fcccd3b7f5898644af5338f4bc4d245b8778` with direct launchers
that predate `pnpm flight`,
`pnpm install --frozen-lockfile` and matching stamped Flight artifacts and
React source. Build missing artifacts there with `pnpm build:react` and
`pnpm build:flight`. B47 also requires the matching DOM build and harness
dependencies. Read cited lines from that checkout's committed React source.

```sh
git -C .react/source show 'f732f2ad70f3:packages/react-client/src/ReactFlightClient.js' \
  | sed -n '4152,4219p'
```

```sh
checker="$PWD/node_modules/everystate/native/$(node -p 'process.platform + "-" + process.arch')/everystate"
artifacts="$PWD/.react"
mkdir -p reports
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-iterators-source.mjs \
  "$artifacts" reports/iterators-source "$checker"
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-iterator-slices-source.mjs \
  "$artifacts" reports/slices-source "$checker"
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-callbacks-source.mjs \
  "$artifacts" reports/callbacks-source
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-callbacks-source.mjs \
  "$artifacts" reports/pair-source --pair
```

In that archived `9637fcccd3b7` checkout, the B47 alternate-callbacks replay
was run via `9637fcccd3b7:docs/support/flight-demand-render/serviced-list.mjs`
with `NODE_ENV=production`, `"$PWD"`, `reports/alternate-callbacks`, and
`alternate-callbacks`.

At `9637fccc`, run the owed source replay in [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md#historical-pins)
and the site-pair source replay in [LLP 0253](0253-flight-mixed-site-pair-callback-bound.explainer.md#replay-at-9637fccc).

For a current-pin comparison, `pnpm flight --list` identifies the
corresponding source cases. `pnpm flight --describe mixed-callbacks-source`
shows the argument order and build mode for both the single and paired
runs. On `HEAD`, the alternate renderer script lives at
`conformance/flight/flight-demand-render/serviced-list.mjs` and takes the
matching workspace root with the build and dependencies.

For a source rewrite, compare selected sites and outcomes: terminal
`done`, own `value` presence, retained versus fresh identity, and
designated callback logs in the profiles that check them. B43 compares
literal producer words and observed dispatch at the certified cuts. B47
checks the complete submitted list, stable primary rendering and passive
delivery in one run. The replays can expose mismatches on those inputs.
Exhaustive model checks cover the bounded transitions under their stated
premises. The source-only extensions in B2–B39 still need their own
correspondence. This evidence adds no gate grade.

<!-- Ruling records -->

## Finite verification finite ruling for mixed-root owed initialization

This ruling closes two bounded initialized-completion cells, for four fixed caller programs on the
successful production authors at React `f732f2ad70f3`, with the
experimental webpack Node build and no authored ledgers. The exact roots
are the [terminal/surplus fixtures](0156-flight-multiple-iterator-fields.explainer.md#mixed-iterator-measurements).
The alternate programs are unchanged.

| Author | Exact root fields in order | Ordered, outcome-independent next calls |
| --- | --- | --- |
| LLP 0156 main | f1 yields `{leaf: A}` and empty text, then returns `{leaf: L}`. f2 yields L and returns 42. Both are fresh single-shot generators. | f1 four, f2 three |
| LLP 0156 alternate | Three fresh single-shot generators. f1 yields `{leaf: A}` and returns undefined. f2 returns L without yielding. f3 yields empty text and returns undefined. | f1 three, f2 two, f3 two |
| LLP 0157 main | f1 is a plain repeatable returning a fresh generator which yields 11 and returns 12. f2 is a fresh single-shot generator yielding 21 and returning 22. | f1 readers A three, B three, C one, then f2 three |
| LLP 0157 alternate | f1 is a plain repeatable returning a fresh generator which yields 11 and 12, then returns 13. f2 is a fresh single-shot generator returning undefined without yielding. | f1 long reader four, f1 distinct short reader one, f2 two |

A is a dollar followed by 1365 ASCII a units and L is 1366 copies of é.
The root and all repeatable reader objects are acquired before any call.
Every numbered call owes exactly one direct production `then`
subscription, in issue order, but as an independent program step. The client
may run ahead of the subscriber or attach to an outstanding pending chunk.
Neither actor waits for an outcome. Listeners return synchronously without
reentry, failure or side effects on Flight. No other observers initialize
the owed chunks.

### Model and source correspondence

`FlightMixedOwed` uses the handle-local ordinal controller of the previous
mixed-root checks. Repeatable readers have independent cursors and a
shared array. Producer jobs append full blocks, in any merge preserving
each handle's order. The model keeps definitions and outline writers,
including the separate text definitions for the first yielded record and
the returned record in single-shot main. Logical addresses are injective
labels for the actual allocator's IDs by field and role. The earlier
word/block correspondence and FIFO premises in LLP 0156 B3–B5 and
LLP 0157 B2–B3 are used here, not re-verified as general wire properties.

The transport is a healthy, main-only, nonpressured writable and an
in-order relay. Bytes fit below the writable high-water mark. Write
advances the accepted FIFO prefix at whole-row granularity, coalescing
header and body as needed. Writable completion can occur after terminal
jobs and acceptance of every row. Dispatch reads the accepted prefix
and may lag behind it. In the main configurations the queue drops each
dispatched head and retains the absolute written and read counts, plus
any definition state needed for decoding and any controller state needed
for readers. The alternate configurations retain the full word. Both
relay EOF only after writable completion and dispatch of the complete
word. EOF is independent of caller actions and neither grants demand
nor initializes resolved models. There is no drain, disconnect, partial
row at EOF, or parser partition claim.

Controller cells distinguish pending, resolved model and initialized
result with a decoded payload. Direct text initializes on dispatch.
Otherwise pending listeners trigger initialization as the cell is
resolved, or a later attachment initializes the lazy model. A C
dispatch latches, resolves its terminal, and enters a bounded loop
that fills reserved surplus cells. No client program action, next
dispatch or EOF interrupts that loop. A post-loop fast result is
already initialized when selected. EOF does not discard retained cells.
See LLP 0155 B2–B7 and LLP 0157 B4–B6.

The alternate programs fold servicing passive listeners into synchronous
resolution and attachment. The main programs additionally track each
served registration, including separate registrations at a shared cell.
Dispatch and close service listeners at the resolved ordinal. Attachment
to a ready or fast cell services just that registration. The check
is about whether every registration is served, with no ordering among
callbacks at a shared cell or on different handles.

Safety checks initialized payloads and site ownership, that subscribed
sites are not left as recipes, that EOF leaves no owed pending site, and
writable/EOF ordering. In main it also checks the per-registration
service accounting. Completion checks a single state with writable
completion, complete dispatch, finished close loops, EOF, all calls
and attachments, and all owed results initialized and registrations
served. Safety is checked without fairness. Completion assumes weak
fairness for producer service, write, dispatch, writable finish, EOF,
close-loop progress, issue and attachment. No state constraints or search
depth limits are used.

### Checks

The lock-matched everystate 0.4.7 binary had SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.

```sh
pnpm --config.verify-deps-before-run=false --offline flight mixed-owed -- <new-report-dir> <native-everystate>
pnpm --config.verify-deps-before-run=false --offline flight mixed-owed-source --mode production -- <pinned-.react-dir>
pnpm --config.verify-deps-before-run=false --offline check \
  --only FlightMixedOwed --only FlightMixedOwed.alt \
  --only FlightMixedOwedMain --only FlightMixedOwedMain.alt
```

| Exact program | Generated / distinct in each standalone exhaustive pass |
| --- | ---: |
| LLP 0156 main | 143920 / 34143 |
| LLP 0156 alternate | 626263 / 155832 |
| LLP 0157 main | 79555 / 20387 |
| LLP 0157 alternate | 28921 / 8306 |

Each graph independently fails completion when attachment or dispatch
fairness is removed. In both main graphs, removing close-loop, writable
finish or EOF fairness also fails completion. Independently dropping
service at dispatch, close fill, or inline attachment fails safety in
both main graphs. The shared checker registers all twenty controls.

Every graph witnesses nonpending but uninitialized at EOF, all
results initialized before writable finish, pending attachment, and
both reserved and fast surplus on f1. Repeatable main also witnesses
two separately served calls sharing the same reserved surplus ordinal.

Eleven pinned public-API samples capture the literal source bytes,
check writable finish and close, and replay the bytes through client
EOF. Each reserved sample issues all calls before dispatch and attaches
the first listener while pending, with the rest after EOF. Each late
sample issues and attaches after EOF. The two early main samples attach
every listener before dispatch. The repeatable main retained sample
calls the first reader before dispatch and the two peers after EOF.
The late and split samples inspect a lazy terminal before attachment.
All samples check exactly one service per designation, initialized
payloads and retained versus fast wrapper identity and shape. These
positive samples do not prove source fairness or exhaustive trace
conformance.

The checked scope is initialized owed completion for these two exact
main/alternate pairs under the stated premises. Other caller programs,
rejecting paths, native failures, cross-buffer behavior, callback order,
composition and decoded convergence remain outside this evidence.

## Mixed iterator measurements

Use the successful, main-only experimental webpack Node production
build at React `f732f2ad70f3`, with the ledger flag on and no authored
ledger use. The root is a plain record with only `f1`, `f2` and, where
shown, `f3`, in that order. `x` is a fresh native async generator,
`X` is a distinct plain repeatable iterable returning a fresh native
async generator. Each reader makes the listed number of no-argument
calls, independent of outcomes. `A` is a dollar followed by 1365 ASCII
`a` units, `L` is 1366 copies of `é`, and every record is fresh.

| Model profile | Field | Items | Return | Calls per reader |
| --- | --- | --- | --- | --- |
| MultiHandle main | f1 x | `{leaf: A}`, empty text | `{leaf: L}` | 4 |
| | f2 x | L | 42 | 3 |
| MultiHandle alt | f1 x | `{leaf: A}` | undefined | 3 |
| | f2 x | none | L | 2 |
| | f3 x | empty text | undefined | 2 |
| RepeatableReaders main | f1 X | 11 | 12 | 3, 3, 1 |
| | f2 x | 21 | 22 | 3 |
| RepeatableReaders alt | f1 X | 11, 12 | 13 | 1, 4 |
| | f2 x | none | undefined | 2 |

The safety run exhausts without fairness and checks the previous
invariants as well as the two new ones. The separate fairness pass
preserves the existing abstract `EventuallyCompletes` check. Logs
record nonzero successor coverage for each of RootWalk, React, Write,
Dispatch and Call in MultiHandle and each of RootWalk, Emit, Dispatch
and Call in RepeatableReaders.

| Model profile | Generated / distinct per pass | Max depth |
| --- | ---: | ---: |
| MultiHandle main | 80554 / 22647 | 38 |
| MultiHandle alt | 480576 / 115779 | 38 |
| RepeatableReaders main | 113157 / 37754 | 23 |
| RepeatableReaders alt | 8503 / 3193 | 20 |

All queues exhausted. Both original zero profiles also pass as
regressions only. All 21 shared mutants are detected, including four new
controls. Replacing the terminal assignment with an undefined surplus
tag fails `TerminalAtClose` in each main profile. Skipping reserved
surplus fills fails `SurplusAtClose` in each alternate. Ten reachability
controls falsify the corresponding witness exclusions. They include
cross-handle interleaving, reserved and fast routes in both single-shot
profiles, late retained reads and both surplus alias shapes in the
repeatable main, and reserved and fast routes specifically on the
repeatable handle in the repeatable alternate.

The native runner compares exact captured bytes from a locally built
server, with the jobs released in field order after root emission. It
replays in the pinned client, observes actual row dispatch, checks root
acquisition and EOF, and checks the designated and surplus values by
handle and reader. It checks selected chunk and result identity against
the retained or fast route, including the surplus wrappers' different
own `value` keys. The nine boundary traces conform on everystate.
Producer jobs and writes are mapped from the certified blocks of the
captured word, not from wall-clock events. The two repeatable call arms
in the trace copy distinguish a fixed cursor from an advancing cursor.
Source traces cover early reservation and late-only calls, plus lagging
reader reuse in repeatable main. They corroborate the mapping, not every
legal producer merge or the abstract fair-service result.

No promotion of word/blocks/slicing, attachments/callbacks or
composition/decoded convergence. Whole-row dispatch omits arbitrary parser partitions,
pressure and drain, and callback reentry inside a close or fill. There
is no cross-schedule surplus identity guarantee. The bound does not
cover non-iterator sibling families, more fields/readers or other
programs, development, failed or partial responses, or LLPs 0158–0159.
There is no cutoff and no new gate grade.

## Mixed iterator slices

This checked-bound ruling closes the bounded word/blocks/slicing cells in
[LLP 0156 B43](0156-flight-multiple-iterator-fields.explainer.md#b43-landmark-slicing-of-the-captured-main-word)
and [LLP 0157 B25](0157-flight-repeatable-x-readers-mixed-root.explainer.md#b25-landmark-slicing-of-the-captured-main-word).
This is limited to the two exact main profiles from the
[mixed iterator runbook](0156-flight-multiple-iterator-fields.explainer.md#mixed-iterator-measurements), on the same
experimental webpack Node production build and flag settings. The
captures gate jobs in field order after the root. There is no new
client demand during replay.

### Normalized producer and fixed word

The root block is the two starts at IDs 1 and 2 followed by the root
model at 0. In the single-shot word, the next blocks are the following.

| Job | Normalized entries in order |
| --- | --- |
| f1 first item | Text definition 3, record item 1 referring to 3 |
| f1 second item | Empty text item 1 |
| f1 return | Text definition 5, record writer 4 referring to 5, C at 1 referring to 4 |
| f2 item | Long text item 2 |
| f2 return | Scalar writer 6, C at 2 referring to 6 |

The model admits every nonempty contiguous FIFO offer whose endpoint
is a landmark at or before the available prefix. It keeps every
framing byte separately, including ID, colon, tag, length digits,
comma and newline. Inside a line body it keeps the first byte and end.
Inside nonempty text it keeps the first two bytes, the last interior
byte and the end. The first and last interior cuts of the long
non-ASCII text split a UTF-8 character. No offered slice ends inside
the other grouped body runs. In the single-shot word the empty text
does not dispatch at its comma. The next byte triggers its dispatch
without being consumed by that empty row.

The parser model scans framing independently of the expected
dispatch prefix. It checks row ID, tag, body size and dispatch
offset, and checks the length accumulator before each text comma and
remaining bytes in text bodies. It models an explicit EOF after the
word is consumed. The native runner exercises every landmark edge in
a replay with a contiguous prefix and suffix, plus a replay of all
cuts. It uses freshly allocated owned buffers and public
`createFromNodeStream`, checking literal dispatched bodies with the
pinned row probe, the decoded root and handle kinds, and separate EOF.
The all-cuts trace also conforms to the model with normalized producer
steps inferred from the blocks. Those producer steps are not native
trace observations.

Neither alternate profile, alternate producer orders, arbitrary byte
endpoints, pressure and drain, malformed or partial responses,
attachment or callback schedules, owed completion, nor composition
is covered by this evidence.

### Reproduce

Use the existing lockfile-matched everystate 0.4.7 and prebuilt pinned
React production artifacts.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightMixedIteratorSlices
pnpm --config.verify-deps-before-run=false --offline flight mixed-iterator-slices-source --mode production -- <pinned-.react-dir> \
  <new-report-dir> <native-everystate>
```

| Main capture | Bytes | Landmarks | Native edge replays |
| --- | ---: | ---: | ---: |
| Single-shot | 6941 | 79 | 3081 |
| Repeatable mixed | 68 | 46 | 1035 |

The combined graph exhausted at 362,281 generated and 201,025 distinct
states. Commit, Publish, Receive, Scan and EOF all produced successors.
Three mutants detect a swapped writer and C, forgotten length, and
premature empty dispatch. Eighteen exclusion controls witness the
per-handle pre-dispatch start, item and C cuts, multi-row offers and EOF
in each profile, plus the empty comma and an interior UTF-8 cut in
the single-shot profile.

## Mixed callback measurements

This finite verification record is a bounded evidence slice, not a cell closure. It covers direct
production `then` at the first yield of f1, in the four exact successful
[terminal/surplus fixtures](0156-flight-multiple-iterator-fields.explainer.md#mixed-iterator-measurements) at React
`f732f2ad70f3`. The source is the same experimental webpack Node main
build, with ledgers on and no authored ledger use. There is no additional
root field. The [owed-initialization evidence](0156-flight-multiple-iterator-fields.explainer.md#finite-verification-finite-ruling-for-mixed-root-owed-initialization)
attaches at every call in the four fixed programs. This check instead
owes three registrations at the selected yield only.

| Profile | Fixed order of no-argument calls | Selected registration sites 1, 2, 3 |
| --- | --- | --- |
| MultiHandle main | f1 × 4, f2 × 3 | first f1 call, all three registrations |
| MultiHandle alternate | f1 × 3, f2 × 2, f3 × 2 | first f1 call, all three registrations |
| RepeatableReaders main | f1 reader A × 3, B × 3, C × 1, then f2 × 3 | A1, B1, A1 |
| RepeatableReaders alternate | f1 long reader × 4, short reader × 1, then f2 × 2 | long-1, short-1, long-1 |

### Checks

The counts in this section describe the original direct-only slice.
The same commands now include the native extension below.

Use lock-matched offline dependencies and stamp-matched existing
artifacts.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightMixedCallbacks --only FlightMixedCallbacks.alt
pnpm --config.verify-deps-before-run=false --offline flight mixed-callbacks-source --mode production -- <pinned-.react> <new-report-dir>
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

Native everystate 0.4.7 exhausted the four-profile union at 9,894
generated and 3,632 distinct states with zero left on the queue
in both passes. Safety uses no fairness. The other pass assumes weak
fairness for root, dispatch, issue, attach and EOF, and checks the
five-event log at completion. Both passes include all four initial
profiles, with no symmetry or state constraints. The shared checker
detects nine faults and reaches seven witnesses, including f2 close
while the f1 registration is still pending, and retained surplus
sharing specifically in repeatable main.

Eighteen pinned whole-row traces match with zero hidden actions.
They run pending, split, lazy and post-EOF attachments on every
fixture, plus late peer reuse of an early f1 reservation on both
repeatable fixtures. The producer samples release jobs in field
order from the existing capture. The empty T row borrows the
first byte of the following row to let the parser dispatch it. The
dispatch hook still observes one logical row per step. The trace controls reject reordered nested delivery
and an observed fresh surplus relabelled as a retained ordinal.

For the direct-only slice, other ordinals, callbacks on siblings or surplus cells, competing
cross-handle callbacks, native Promise assimilation and reactions,
other caller orders, reentrant demand, rejecting paths and development
remain outside this evidence. It adds no completion, raw slicing,
composition or decoded convergence claim, no cutoff, and no gate grade.

### Native adoption

LLP 0156 B44 and LLP 0157 B26 extend this slice on the same pinned
production words. Each run uses the same caller program and direct
registrations, with one native adoption at one of these f1 sites.

| Profile | Selected yield sites | Terminal site | Surplus site |
| --- | --- | --- | --- |
| MultiHandle main | 1 | 3 (record return) | 4 |
| MultiHandle alternate | 1 | 2 (empty C) | 3 |
| RepeatableReaders main | A1 or B1 | A2 (12) | B3 |
| RepeatableReaders alternate | long-1 or short-1 | long-3 (13) | long-4 |

The replay covers waiting J1, dispatch before J1, ready adoption
during the word, and adoption after EOF at each table site. Repeatable
main adds a B3 adoption after EOF on the cell reserved by A3 before C.
The all-late B3 case instead observes distinct A3 and B3 fast cells.
Reserved results have no own `value` at surplus, unlike the fresh
fast path. Trace controls reject a user reaction in J1 and a fast
reaction reported with a retained key. Shared mutants exercise both
job service obligations, early and missing release, inline reaction
and wrong key, with named reachability checks for both surplus routes,
pending peer adoption, dispatch before J1 and a terminal at C.

Everystate 0.4.7 exhausted 103,398 generated and 29,196 distinct
states in each four-profile pass. The shared checker detected 15
fault controls and reached 12 named witnesses, including the original
direct controls. All 57 native and 18 direct pinned traces matched
with zero hidden actions, and all four negative trace controls were
rejected. LLP references and property pairing passed.

This is a one-adoption observation of these two families and not a
general callback contract. Excluded are sibling adoptions, additional
ordinals or programs, concurrent adoptions, cross-handle order,
reentrant calls to `next()`, rejection, development and arbitrary
partition or composition claims.

### Two designated adoptions

At local base `b75d2b4`, LLP 0156 B45 and LLP 0157 B27 provide
attachment/callback evidence eligible for these exact positive programs
only. Every run keeps the B42 call sequence, the three direct
registrations and the nested registration on the first f1 yield.
It schedules exactly two `Promise.resolve` calls, first on site 1
and then on the site below. Sites are one-based indexes in the
existing call sequence.

| Profile | Competing second site and outcome | Aliased second site |
| --- | --- | --- |
| MultiHandle main | 5, f2 first yield (long text) | — |
| MultiHandle alternate | 4, f2 terminal (long text) | — |
| RepeatableReaders main | 8, f2 first yield (21) | 4, B1 |
| RepeatableReaders alternate | 6, f2 terminal (no own value) | 5, short-1 |

Everystate 0.4.7 exhausted all six initial profile/variant combinations
at 124,781 generated and 34,605 distinct states in each of the safety
and fair passes, with no symmetry or state constraints. Six fault
controls detect a wrong key, wrong payload, release by the wrong
handle, alias deduplication, reversed alias wake and missing queue
service. Five named witnesses reach both adoptions pending on different
handles, either handle reacting first while the other waits, a shared
dispatch wake and an alias scheduled after EOF after the first reaction.

The pinned replay checks 24 traces with no hidden actions. It samples
both J1s waiting, dispatch before J1, both adoptions after EOF, and
either a staggered alias or a sibling-first delivery. It captures and
verifies the existing field-order producer bytes, then for sibling-first
samples swaps the two complete handle blocks on client input. This is
a client-side replay of the captured rows, not a second producer capture.
The public native promises' reactions are localized by fences and
checked against the result objects from direct reads after the sampled
program. No chunk method is replaced. In the competing sample, changing
the second reaction to the first result is rejected. In the alias
sample, losing the second reaction is rejected. The 18 direct and 57
single-adoption traces and their four negative controls still pass.

```sh
pnpm --config.verify-deps-before-run=false --offline check \
  --only FlightMixedCallbackPair --only FlightMixedCallbackPair.alt \
  --only FlightMixedCallbacks --only FlightMixedCallbacks.alt
pnpm --config.verify-deps-before-run=false --offline flight mixed-callbacks-source --mode production -- <pinned-.react> <new-report-dir> --pair
```

Residual for the broader attachments/callbacks cells includes direct
listeners on siblings, other ordinal pairs (including simultaneous
surplus adoptions), further reader programs and larger groups of
adoptions. The bound does not address reentrant demand, rejection,
development, arbitrary partitions or cross-buffer behavior, and
does not extend composition or decoded convergence.
