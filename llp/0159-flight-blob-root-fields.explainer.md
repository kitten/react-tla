# Blob leaves at root fields and Promise results of the mixed Flight root

**Type:** Explainer
**Status:** Active
**Systems:** webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) describes
benign public Blob leaves in the successful outcomes of the iterator
fields of the mixed root. Its B10 names Blob leaves outside iterator
outcomes as open, with a Blob token in the induction of
[LLP 0134](0134-flight-producer-word-certificate.explainer.md) B8 as
the first missing premise.

The source citations and original evidence use React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The current replay commands
use the revision in [react.sha](../react.sha),
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` at this audit.

The historical source argument describes a narrow class: a fresh
unshared benign public Blob held directly by a
root field, and one that is the whole result of an unshared native
Promise held directly by a root field, beside the iterator fields of
the mixed root.

- B2–B11 trace isolation, row order, allocation, readiness and service,
  including the ledger flag bridge and its premises.
- B12–B19 extend the source argument to nested Blob paths, collections
  and recursive fresh trees. B15 gives the slot and release lemma.
- B20–B28 add long text, `undefined`, special numbers, BigInts and Dates,
  with R-087 deletion limited to plain-record fields.
- B29–B36 give the distinct shared-node, collection and Promise cases.
  The same-holder Promise `MRQ` argument in
  [LLP 0164](0164-flight-same-holder-shared-promise.explainer.md) is
  separate from B29–B35 and is used in B36.
- B37–B39 give the bounded controller, callback and framing checks.

This is a source explanation of a proposed extension to arbitrary finite number of such
fields, iterator fields, readers, items, Blob leaves, long texts,
`undefined` slots, special numbers, BigInts, Dates, containers, collections,
Promises and windows under the premises of B1, B12–B15, B17,
B19–B26 and B29–B36. The general correspondence for this class remains open under all-order coverage.
This source explanation supplies no cutoff.

## Behaviour

### B1: Fix the class

Prose-only. Let the **base input** be an input of one of these covered
classes: the mixed input `M` of LLP 0156 B10 with `k ≥ 1` iterator
fields, `MX` of LLP 0157 B1, `MX1` of LLP 0157 B12, or `MB` of
LLP 0158 B1, `MB1` of its B12 or `MB1+` of its B14, with the widening
of its B13. Let `MR` be the base input with these additions:

1. **Root Blob fields.** Any finite number of new own fields of `R`.
   Each holds one of two values:
   - **Direct.** A Blob `β`.
   - **Promise result.** A native Promise `p` that fulfills with a
     Blob `β`. The premise of LLP 0156 B10 item 1 holds for `p`: no
     `status` field before its discovery, unmodified built-ins, so the
     walk takes the default thenable arm. Also, `p` is an **exact**
     Promise: an object of the request realm whose prototype is the
     unmodified `Promise.prototype`, not a Proxy, not an instance of a
     subclass, and with no own property before its discovery. So the
     walk reads `toJSON`, `$$typeof`, `then` and `status` of `p` only
     from the unmodified prototypes, and no read and no call of `then`
     runs authored code
     (`Source packages/react-server/src/ReactFlightServer.js:3567@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:4764@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`,
     1807).

   The new keys satisfy the key restrictions of LLP 0107. They take
   any positions in the walk order of `R`. A base input of `MX1` or
   `MB1` then has these fields beside its one iterator field, and no
   other ordinary part.
2. **Benign public Blobs.** Each `β` satisfies LLP 0158 B1 item 3.
3. **Identity.** Each `β` occurs once in the input. It is not
   reachable from another field, an outcome of a handle, a Promise
   result, a collection list or a key. Each `p` of item 1 is held only
   by its field, and no walk other than the root walk reaches it. So
   `β` and `p` are fresh and unshared, and LLP 0156 B10 item 3 holds
   with the new fields as part of the ordinary part.
4. **Host reads.** The reader premise of LLP 0158 B1 item 5 holds for
   every `β`, with view identities disjoint across all Blobs of the
   input, the new ones and those of iterator outcomes. Each successful
   finite read list has fresh `Uint8Array` windows whose bytes stay stable
   until output takes them. Their concatenation and the normalized type
   must agree with the Blob used in the comparison. Window counts and
   timing may vary within these premises. B8 states the service assumptions.
5. **Bounds.** For each `β` with `mβ` windows, `1 + mβ ≤ 2^32 - 1`.
   The ID bound of B5 and the length bounds of LLP 0128 B3 hold.
6. **Ledger flag.** The premise of no authored ledger use is the
   execution premise of LLP 0156 B12. Host read code is not authored
   code of the request and adds no such execution.

Blobs in collections, in a Promise that is held elsewhere or shared,
shared Blobs, failed or canceled reads and the other open cases of B10
are outside the class. B12 admits Blobs below a root field or a Promise
result in fresh nested records and dense arrays. B13 admits Blobs as
values of a fresh Map or members of a fresh Set held directly by a
root field, and B14 admits such a collection at the end of a fresh
record or array path below a root field or a Promise result.

### B2: The server work of a root Blob

Prose-only. The root task has ID 0 and the root unit
(`Source packages/react-server/src/ReactFlightServer.js:951@f732f2ad70f3`).
The root job is the first pass. It sets `currentUnit` to the root unit
and runs `performWork`, which retries the root task, completes the
work and flushes
(`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`).
The retry of the root task hits the entry of `R` at its own root with
the by-value ID of task 0, clears `modelRoot` and walks the fields
(`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).

**Direct field.** The walk of field `f` with value `β` misses the
dedupe map, because `β` is fresh. The key has no colon, and `R` has an
entry, so the walk writes the path entry of `β` below `R`
(`Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`).
Then it takes the Blob branch
(`Source packages/react-server/src/ReactFlightServer.js:5163@f732f2ad70f3`).
`serializeBlob` does the three steps of LLP 0158 B2: it creates the
task with the model `[β.type]`, which takes the next ID `b`, one
pending unit and the by-value entry of the array, starts the reader
with an abort listener, and returns `$B` and the hex ID `b`
(`Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`).
So the root row at 0 holds the marker of `b`, and the root job queues
that row after the task of `β` exists. The read steps, the ping, the
batch and the retry of the input block are those of LLP 0158 B2. The
retry is in a later job.

**Promise result.** The walk of field `f` with value `p` takes the
default arm
(`Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`).
It creates the Promise task with the ID `q`, with the key path and the
implicit slot of the root task, which are `null` and false in this
profile
(`Source packages/react-server/src/ReactFlightServer.js:1680@f732f2ad70f3`).
The task model is `p` at creation, so the entry that `createTaskWithID`
writes is the entry of `p`, and the walk then sets the entry of `p` to
the Promise reference
(`Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`).
The root row holds `$@` and `q`. The value reaction of `p` sets the
task model to `β` and pings the task. The retry of task `q`
(`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`)
sets `modelRoot` to `β`
(`Source packages/react-server/src/ReactFlightServer.js:7754@f732f2ad70f3`)
and walks it with the shared empty root as parent
(`Source packages/react-server/src/ReactFlightServer.js:7711@f732f2ad70f3`).
`β` has no entry, because no task was created with `β` as its model.
The empty root has no entry. So the lookup misses, the walk writes no
path entry and takes the Blob branch. This differs from a Blob that is
the whole return of a handle, which hits its own outline root
(LLP 0158 B2). `serializeBlob` creates the task `b` as above and
returns the marker. The resolved model is a string, so the retry
queues the row at `q` with the JSON string of the marker. So the row at
`q` and the task of `β` are made in one retry of a work batch. The
input block of `β` follows in a later job.

In both cases the walk does not suspend, and the retry of `b` pushes
the whole input block of `β`: the optional type definition, the part
definitions in reader order and the model at `b` (LLP 0158 B2).

### B3: Prescheduled dependency and actual publish order

Prose-only. Two facts must be kept apart.

- **Prescheduled dependency.** The job that walks `β` reserves `b`
  and writes the marker of `b` into the row of its holder: the root row
  at 0 for a direct field, the row at `q` for a Promise result. So the
  edge from the holder to the model at `b` is fixed when that job
  runs, before any read step. It does not depend on when the reads
  complete.
- **Actual publish order.** The model at `b` is queued by the retry of
  `b`, in a work batch after the done read step. The holder row is
  queued by the job that made the task. The enqueue cases explain the proposed order of the holder row before the input block of `β` in the regular queue.

The writers are those of LLP 0158 B3, with the Blob tasks of `MR` as
more tasks of its item 4. The proposed ordering correspondence uses O1–O4 of LLP 0158 B3.
With the holder as the job that made the task, the O2 case motivates
these constraints:

- The input block of a direct field follows the root job. So it
  follows the start rows, the rows of the root walk and the root row.
- The input block of a Promise result follows the retry of `q`, which
  follows the value reaction of `p` and the root job.
- The read steps of each Blob start after the job that made its task
  ends. A read step never runs inside a job, and no job runs inside a
  read step. A Blob retry runs in a batch, never in the root job, an
  iterator job or the retry of `q` that made it.

After its holder, a Blob input block can race with independent handle
outcomes and C, independent Promise retries and independent Blob input
blocks. Two Blob retries can share one batch, also with Promise retries,
and then run in ping order. The candidate order includes the producer
and holder edges in addition to the O1–O4 constraints. Realizability
of every word consistent with those constraints remains open.

### B4: Isolation

Prose-only. LLP 0156 B2 and LLP 0158 B4 list the shared server state.
The new work touches it as follows.

1. **Counters and queues.** B5 counts the reservations.
2. **The dedupe map.** The new keys are each direct `β` with its path
   entry below `R`, each `p` with its Promise reference, each task
   array and each window. By B1 items 3 and 4 they are fresh and owned
   by one new field. No walk of the base input meets them. The only
   hits of the new work are the own root of each Blob retry, with the
   by-value ID of its task. `p` is visited once, so the walk has no
   hit on it, and the Promise-result `β` has no entry at all. A walk of
   the new work meets no key of the base input.
3. **The model root.** The root retry and each retry set `modelRoot`
   to the task model before the first render and to the rendered value
   after it (7754,
   `Source packages/react-server/src/ReactFlightServer.js:7778@f732f2ad70f3`).
   A walk reads `modelRoot` only at a hit of an existing entry: of an
   element, which the class excludes, of a thenable or of an object
   (`Source packages/react-server/src/ReactFlightServer.js:5015@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5039@f732f2ad70f3`).
   The retry of `q` leaves the marker string as its value. Each later
   job reads it only after a hit at its own root, so no job reads a
   value of another owner (LLP 0158 B4 item 3).
4. **The row size.** It is read only for elements and lazy values,
   which the class excludes. Each retry frame restores it.
5. **Task sets, the pinged list and the abort signal.** As in
   LLP 0158 B4 item 5. Each abort listener belongs to one Blob, and
   only its done step removes it.
6. **Contexts.** Each Blob task gets `null` as its key path and false
   as its implicit slot from `serializeBlob`, whatever the walking
   task has. So its array always gets a by-value entry. The Promise
   task copies the context of the root task. The async context of the
   jobs is the subject of B9.

So the root job pushes the rows of the base input with a `$B` marker
or a `$@` reference at each new field. Each retry of `q` pushes the
row at `q`. Each Blob retry pushes the input block of its own Blob. No
new work reads or writes a dedupe entry, a controller or a value of a
handle or of another part.

### B5: Tokens, IDs, pending units, close, pressure and framing

Prose-only.

**Token composition.** Add a key set to the token induction of
LLP 0134 B8: for each new `β`, a task token and one definition token
for each window and for a long type. For each Promise-result field,
the Promise `p` is a key of `P`. Every reservation advances the one
request counter
(`Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`).
The Blob task is a fifth use of `createTask` beside the four uses of
LLP 0134 B8, and it reserves exactly once, in the walk that visits
`β`, because `β` is visited once. The retry of `b` reserves the
definition tokens of `β`, at the long-text and binary sites
(`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`),
once each, because the retry runs once. No other step reserves for a
new key. The proposed LLP 0134 B8 token sum would use these charges across
interleavings of jobs, retries and read steps.

**IDs.** Let `A0` be the ID bound of the base input: `AM`, `AX` or
`AB` of its class. Let `hβ` be one if the type of `β` takes the
long-text branch, and zero otherwise. Let `nP` be the number of
Promise-result fields. The maximum ID is

`AR = A0 + nP + Σβ (1 + mβ + hβ)`,

with the sum over the new Blobs. Require `AR ≤ 2^31 - 1` and the
length bounds of LLP 0128 B3, so every row ID is a lowercase hex
number of at most eight digits, which is the source-side ID premise of the proposed LLP 0100 framing. The ID
of a handle need not be `si = i`, because the root walk can reserve a
`b` or a `q` before it. No step of the explanation uses which ID a role gets.

**Pending conservation.** The lifetime pending count adds
`nP + Σβ (1 + 2(mβ + hβ))` to that of the base input: one unit for
each Promise task, one for each Blob task and two for each
definition. The proposed conservation relation requires `pendingChunks` to
equal the sum of the LLP 0158 B5 debt terms at each job boundary. The new Promise tasks count in its term of
pending Promise tasks, and the new Blob tasks in its term of Blob
tasks that have not been retried. The zero test is at a flush end
(`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).

**No early close.** While a new Blob is read, its task is not retried,
and the candidate debt count stays positive. The proposed close
order puts response close and cache abort after all Blob retries and
writes. The cases include every handle already done and only a root
Blob still being read. The signal is not
aborted when `serializeBlob` runs, because the root task or the task
`q` is still pending then. So each abort listener is added to a live
signal and removed by its own done step.

**Pressure and empty rows.** As in LLP 0158 B5. A batch flushes after
all of its retries, and the regular queue is FIFO under every flush
cut (LLP 0135 B5). An empty window is a length pair with an empty
payload, and the model at `b` follows it in the same block.

**Projection.** Remove every row that is not of a handle `i` or of a
Blob of handle `i`. The result is the projection of LLP 0158 B5 for the
base input, because the new rows are at the new IDs `q` and `b` only,
and the root row is not in the projection. This is the proposed projection for transferring the per-handle
results of the base class.

### B6: Client routing, rank composition and the late root grant

Prose-only. Fresh reservations are distinct (B5). The start, item and
terminal rows of an iterator reuse its handle ID. The rows of a new
input block route by their reserved IDs to the response chunks
(LLP 0158 B6). The proposed controller transfer uses the base-input rows at
that controller.

**Installation.** The part and type IDs occur only in the model at
`b`, which follows them in its block. So each definition installs
before its first lookup.

**Rank composition.** Add these nodes and edges to the joint graph of
LLP 0134 B8: a Blob owner node for each `β`, with edges to its part and
type definitions; a slot edge from the field `f` of `R` to the node of
a direct `β`; and for a Promise-result field a slot edge from `f` to
`p` and a result edge from `p` to `β`. The definitions have rank zero.
The model at `b` reads only them, so it has rank one. The row at `q`
reads only the model at `b`, so the result of `p` has rank two. The
root reads the model at `b` of each direct field. The root does not
read the result of `p`: `$@` returns the chunk of `q` and adds no
dependency
(`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`),
as for every strong Promise handle of LLP 0134 B8. The new nodes have
no edge to a handle, to another part or to `R`. These are the
proposed finite DAG premises for transferring LLP 0134 B8.

**The late root grant.** `$B` calls `getOutlinedModel` with
`createBlob`
(`Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
The program gets the root through chunk 0
(`Source packages/react-client/src/ReactFlightClient.js:546@f732f2ad70f3`).
The root row precedes the model at `b` of every direct field (B3). So
the parse of the root has one of two forms:

1. **In the fill of row 0.** A `then` on chunk 0 ran before row 0
   arrived, so chunk 0 has resolve listeners, and the fill initializes
   the root at once
   (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   No model at a direct `b` is dispatched yet (B3). For each direct
   field, `waitForReference` adds one dependency to the one handler of
   the root
   (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
   With at least one direct field, the root stays blocked.
2. **At a later subscription.** No `then` on chunk 0 ran before row 0
   arrived, so the fill keeps row 0 as a recipe, and the first `then`
   initializes the root
   (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   A model at `b` that is dispatched before that parse has no listener,
   so its fill also keeps it as a recipe. `getOutlinedModel`
   initializes that recipe inside the parse of the root. Its
   definitions precede it, so it completes with no dependency, and the
   Blob is made at once
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`).
   Each other direct field adds one dependency.

Call the first form the **fill form** and the second the
**subscription form**. B12–B14 use the same two forms for each holder
chunk.

So the handler of the root counts the dependencies of the root parse
of the base input and the direct fields whose model is missing at the
parse. The base dependencies are those of the root in the base class:
the start rows of the handles precede the root model (LLP 0156 B4),
and a registry symbol of the ordinary part can arrive after its
reader, which then waits and is woken (LLP 0134 B8). Each later row at
a missing `b` has the reference as a listener, so its fill initializes
its chunk from its definitions at once (1014), makes the Blob, fills
its own field and removes one dependency
(`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
The row that removes the last dependency, a row at some `b` or a late
writer of the base input, completes the root and wakes the listeners
of the program
(`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
That wake runs in the dispatch of that row, and row dispatch is not
reentrant. So no fill and no `close` of any controller is active, and
the wake is at a step boundary of every controller. If the count is
zero at the parse, the root completes in that parse. In the fill
form, this needs no direct field, and it is the root release of the
base class, in the dispatch of row 0. In the subscription form, the root
completes in the call of the program. This is the release of
LLP 0158 B13 with the root in place of the outline `u` in the
proposed transfer. That comparison needs the same root value when
different orders of `b` rows change which row completes it.

**Effect on the handles.** The program can make a call on a handle
only after it observes the root. A late root grant removes the
schedules in which a call comes before the dispatch of the last
missing `b`. It adds no row to a controller and no call between the
steps of a controller. The proposed transfer of LLP 0156 B6,
LLP 0157 B4 and LLP 0158 B6 covers interleavings at step boundaries.
It would need the case in which every row and `C` precede the first
call, using the single-shot fast path after the latch (LLP 0156 B6)
or the factory call after `C` or EOF for an `X` (LLP 0157 B1 item 5). The rows of a handle that arrive while the
root is blocked stay in its controller.

**Promise results.** The row at `q` holds the marker of `b`, and it
precedes the model at `b` (B3). The parse of chunk `q` happens in its
fill, if the program subscribed to the Promise before the row, or at a
later subscription. It finds the model at `b` missing or dispatched,
as for the root. If it is missing, chunk `q` is blocked with one
dependency, and the row at `b` completes it and wakes the listeners in
its dispatch, at a step boundary of every controller. This is the
release of a Blob that is the whole value of a chunk (LLP 0128 B4). The
root does not wait for it. When row `q` and its Blob model have both
arrived before the program subscribes, the result is available to
initialize on demand. Receipt alone does not imply that the chunk has
been parsed, a Blob has been allocated for this use, or a listener has run.

### B7: Outcomes, identity and completed agreement

Prose-only. Each marker of a new Blob is read once, in the parse of its
one holder, so each new Blob is made once. The model at `b` is read
only through that marker. The handles have the outcomes of the base
class, and the ordinary part the observation of LLP 0156 B10.

The proposed observation is that of the base class, with these
additions. For a direct field `f`, the decoded root has `f` as an own
field, and its value is a native Blob with the fixed bytes and
normalized type of `β`. For a Promise-result field, the value at `f`
is a thenable that fulfills with such a Blob. Each new Blob is one
allocation, in its own class of the alias partition, distinct from the
allocations for other authored nodes. The window partition, the
window views and the input array are not observed.

**Proposed completed agreement.** For two completed schedules of an
input of `MR`, the proposed comparison needs the same set of calls
and ordinal outcomes, the fixed bytes and type of each Blob, and the
same alias partition across job orders, batch compositions, read
orders, flush cuts, byte partitions and call interleavings. This
comparison remains open beyond the recorded finite profiles.

### B8: Service and completion

Prose-only. Assume the service of the base class and, for each new
Blob, the service of every read step, its ping and its batch, and for
each Promise-result field the fulfillment of `p`, its ping and its
batch. The proposed completion argument uses the finite read lists,
the assumed pings and retries, and the B5 close accounting to target
every owed write before close. Under complete FIFO delivery, each
missing `b` would then arrive. The proposed transfer of B6 uses that
arrival to grant the root and each subscribed Promise result. Serving
each call after the root grant additionally needs the base service
premise. Complete receipt alone gives no demand, and EOF grants
nothing (LLP 0128 B5).

### B9: The ledger flag bridge

Prose-only. Take `MR` in the pinned build with the flag on and the
premise of B1 item 6. The new work adds these steps to those of the
bridge of the base class (LLP 0156 B12, LLP 0157 B8, LLP 0158 B9):

1. **Creators.** In the root job, `retryTask` sets `currentUnit` to the
   root unit, so the root unit is the creator of each direct Blob task
   and of each new Promise task
   (`Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1189@f732f2ad70f3`).
   In the retry of `q`, `currentUnit` is the unit of `q`, so that unit
   is the creator of the Blob task of a Promise result. Each creator
   read writes only the creator field of the new unit (LLP 0156 B12,
   J3).
2. **Dedupe.** The new walks have no hit except the own root of each
   Blob retry, which takes the branch of the current root and makes no
   call of `recordUnitReference`
   (`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   A miss makes no such call. The alias arms of the ordinary part do
   not meet a new key (B4 item 2).
3. **Promise steps.** The value reaction and the ping of `q` are the
   Promise steps of LLP 0156 B12 item 3.
4. **Blob steps.** The host calls, read steps, retry and completion of
   each new Blob are items 2–5 of LLP 0158 B9.
5. **Client.** The new rows are model rows, `o` pairs and `T` pairs.
   `$B` and `$@` take their own cases. None is a ledger tag or `$y`
   (LLP 0158 B9 item 6).

The candidate flag bridge needs preservation of `J1`–`J6` of
LLP 0156 B12. Its intended observable is the word of the ledger-off
build, with no additional ID, pending unit, row, wait or service
dependency from the flag.

### B10: Open cases

Prose-only. Each case is outside `MR`. The second part names its first
missing premise. The list is not complete.

- **Blobs in Map or Set lists.** B13 covers a Blob value of a fresh
  Map and a Blob member of a fresh Set held directly by a root field,
  with the client step for a list that waits on a later regular
  writer. B14 covers such a collection at the end of a fresh record or
  array path below a root field or a Promise result, and B17 one that
  is the whole result of a Promise held directly by a root field. B19
  covers each fresh tree of its grammar. The other collection cases
  are listed in B13, B14, B17 and B19 with their first missing
  premises.
- **Blobs below a root field or a Promise result in containers
  outside the grammar of B12.** B12 lists these cases with their first
  missing premises.
- **A Promise-result Blob whose Promise is shared, or is found by a
  walk outside B19.** An alias certificate for the Blob through a
  shared Promise chunk, and the creator and order facts of the other
  discovering walks. B19 covers a fresh Promise at any position of its
  grammar.
- **Shared Blobs, failed or canceled reads, `File`, subclasses and
  modified built-ins.** As in LLP 0158 B10.
- **Hints.** Hints that the generators of the iterator fields make
  before they first suspend are covered for `MRF` of B19 by LLP 0156
  B16 (`MRFH`), under KH1–KH5, KR and EH of that section, and
  LLP 0162 B25 carries `MRFH` to the final tree for the container.
  LLP 0156 B17 (`MRLH`) and LLP 0162 B26 do the same for the long
  texts of B20, and LLP 0162 B26 also puts the inputs of `MRL` in its
  set `D`. LLP 0156 B18 (`MRUH`), LLP 0161 B14 and LLP 0162 B27 do the
  same for `undefined` of B21, and LLP 0156 B19 (`MRSH`), LLP 0161 B15
  and LLP 0162 B28 for the special numbers of B22, and LLP 0156 B20
  (`MRKH`), LLP 0161 B16 and LLP 0162 B29 for the keys and members of
  B23, LLP 0156 B21 (`MRIH`), LLP 0161 B17 and LLP 0162 B31 for the
  BigInt values of B24, and LLP 0156 B22 (`MRGH`), LLP 0161 B18 and
  LLP 0162 B32 for the BigInt keys and members of B25. Other hint
  sites are as in the limits of LLP 0156 B16.
- **Rejection, aliases across outcomes, authored ledger use,
  outcome-dependent call programs and the excluded lanes.** As in
  LLP 0157 B10.

### B11: Source explanation, family lemmas and premises

<a id="b11-argument-family-lemmas-and-premises"></a>

Prose-only.

- **Explained in prose.** The server trace of a direct root Blob and of a
  Promise-result Blob, with the miss of the Promise-result Blob (B2),
  the separation of the prescheduled dependency from the publish order
  and the order constraints (B3), the isolation and the contexts (B4),
  the token composition, the ID and pending counts and the stop by
  Blob units (B5), rank composition, the late root grant and its
  effect on the handles, and the Promise-result release (B6), the
  observation and completed agreement (B7), service (B8) and the
  extension of the ledger bridge (B9). The nested walk with no hidden
  writer, the dependency groups in the fill and subscription forms, the
  fill in place and the counts, order, observation, service and bridge
  of nested paths (B12). The outline frame of a collection with Blob
  values or members, its `modelRoot`, creators, paths, tokens, debt and
  queue order, the list group that waits on each missing `b`, the root
  that waits on the list, one construction per collection and the
  observation, service and bridge of such collections (B13). The same
  collections at the end of record and array paths in the root job and
  in the retry of a Promise, with both directions of isolation, the
  nested retry inside each holder, the creators, the queue order, the
  holder and list groups, the release at a nested slot and the shared
  root readiness (B14). The slot and release lemma for the admitted
  uses of `createBlob`, `createMap` and `createSet` at ordinary slots
  and at the empty key (B15). The outline frame at the admitted sites
  S1–S4 (B16). A collection as the whole result of a Promise held
  directly by a root field, with the release at the empty key (B17).
  The structural induction over fresh trees, with N1–N7 of B18 at
  each site of its grammar, short scalar leaves, scalar Set members,
  empty containers and each short scalar Promise result (B19).
- **Not proved.** The obligations of B18 outside the grammar of B19.
- **Taken from family LLPs.** The Blob work, order facts, debt terms
  and ledger steps of LLP 0158 B2–B9 and B13, the Blob yields of
  LLP 0128 B2–B5, the mixed root of LLP 0156 B2–B7, B10 and B12, the
  `X` results of LLP 0157 B4–B8, LLP 0100 framing, the LLP 0135 flush
  cut and the LLP 0134 B8 inductions.
- **Assumed.** The premises of the base class, the host read premise
  of B1 item 4, the bounds of B1 item 5 and B5, the container premises
  of B12, the collection premises of B13, the tree premises of B14,
  the use premises U1–U4 of B15, the whole-result premises of B17,
  the tree premises of B19 with the fulfillment premise of its item 4,
  and service of each read step, ping, fulfillment and batch. They
  restrict the argument, not all-order coverage's legal schedules.

### B12: Nested record and array paths to Blob leaves

Prose-only. A **Blob tree** is a value `T` of this grammar:

`T ::= β | {k1: T1, …, kn: Tn} | [T1, …, Tn]`, with `n ≥ 1`.

Here `β` is a Blob, `{…}` is a record with the own keys `k1 … kn` in
its own key order, and `[…]` is a dense array of length `n`. A
**path tree** is a Blob tree that is not a single Blob. So each leaf of
a path tree is a Blob, and each container is on a path from the top of
the tree to at least one Blob. Let `MRN` be `MR` with these additions:

1. **Tree fields.** Any finite number of new own fields of `R`. Each
   holds one of two values:
   - **Nested field.** A path tree `T`.
   - **Nested Promise result.** A native Promise `p` that fulfills
     with a path tree `T`, with the premise of B1 item 1 for `p`.

   The new keys satisfy B1 item 1.
2. **Records.** The prototype of each record of `T` is the unmodified
   `Object.prototype`. The record has only own enumerable data fields
   with string keys: no accessor, no symbol key and no other own
   field. Its keys satisfy the key restrictions of the LLP 0107
   boundary contract: no colon, no empty key, and no special model or
   revival field, such as `__proto__`, `then`, `toJSON` or `$$typeof`.
3. **Arrays.** The prototype of each array of `T` is the unmodified
   `Array.prototype`. The array has an own data element at each index
   below its length. It has no own property other than these indices
   and `length`, enumerable or not. So it has no own `then`, `toJSON`
   or `$$typeof`.
4. **Leaves.** Each Blob of `T` satisfies B1 items 2, 4 and 5.
5. **No Proxy.** Each record and each array of `T` is an ordinary
   object of the request realm, not a Proxy, and each `p` is not a
   Proxy. So the walk reads each field with no trap and runs no
   authored code.
6. **Identity.** `T` is a tree. Each container and each Blob of `T`
   occurs once in the input, at one slot of one parent. The top of `T`
   occurs only at its field or as the result of its `p`. No node of
   `T` is reachable from another field, another tree, the base input,
   an outcome of a handle, another Promise result, a collection list
   or a key. Each `p` is held only by its field. No authored code
   changes `T` or `p` after the request starts. So each node of `T` is
   fresh, singly held and on no cycle.
7. **Ledger flag.** B1 item 6 holds.

**Server walk with no hidden writer.** The walk of a record visits its
own keys in own key order, and the walk of an array visits its
indices in order. Each visit goes through `resolveModel`, which calls
`renderModel` for the value and then resolves each element of a
returned array and each own key of a returned record
(`Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:3660@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`).
No container of `T` has a `toJSON`, `then` or `$$typeof` property: a
record has no such key (item 2), an array has no own property other
than its indices and `length` (item 3), and the prototypes are
unmodified. For a container `c` of `T`,
`renderModelDestructive`
(`Source packages/react-server/src/ReactFlightServer.js:4732@f732f2ad70f3`)
takes no early branch. `c` has no `$$typeof`, so no element, lazy or
ledger case applies, and it is no client, server or temporary
reference, as for a record of LLP 0107. It has no `then` function.
`c` is fresh, so the dedupe lookup misses
(`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).
Its key has no colon. If its parent has an entry, the walk writes a
path entry for `c` below that parent
(`Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`).
Then an array takes `renderFragment`, which returns the array itself,
because the task has no key path
(`Source packages/react-server/src/ReactFlightServer.js:2656@f732f2ad70f3`).
A record passes the plain-object check and returns itself
(`Source packages/react-server/src/ReactFlightServer.js:5202@f732f2ad70f3`).
Neither step creates a task, reserves an ID, adds a pending unit or
queues a row. Then the walk visits the fields of `c`. A Blob of `T`
takes the steps of B2 for a direct field, with its parent container in
place of `R`: a miss, a path entry if the parent has an entry, and
`serializeBlob`
(`Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`).

So the containers of `T` are inline in one row, its **holder row**.
The walk of `T` reserves only the Blob tasks of its Blobs, in the
depth-first order of `T`, and the holder row holds one `$B` marker at
the slot of each Blob. There is no new writer site. The only new
reservations are the Blob tasks and, in their retries, the
definitions of B5.

- **Nested field.** The holder row is the root row. The root retry
  walks the fields of `R` below its own root (B2), so each top of a
  tree gets a path entry below `R`, and each lower container a path
  entry below its parent.
- **Nested Promise result.** The holder row is the row at `q`. The
  walk of `f` takes the default arm and creates the task `q`, as in B2.
  The retry of `q` sets `modelRoot` to `T` and renders `T` from the
  shared empty root
  (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  7754,
  `Source packages/react-server/src/ReactFlightServer.js:7711@f732f2ad70f3`).
  The entry at `q` is the entry of `p`, not of `T`
  (`Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`).
  So this first render misses, writes no path entry, because the empty
  root has no entry, and returns `T` as above. It visits no field of
  `T`. Then the retry sets `modelRoot` to `T` again (7778), writes the
  by-value entry of `T` at `q`
  (`Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`)
  and emits the row at `q` through a second walk of `T`
  (`Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`).
  That walk hits the own entry of `T` with the by-value ID of `q` and
  clears `modelRoot` (5039). Each lower container and each Blob then
  misses and gets a path entry below its parent. So the row at `q` and
  the Blob tasks of `T` are made in one retry.

**Dedupe and isolation.** The new keys are the containers of each `T`
with their path entries, the top of each nested Promise result with
its entry at `q`, the Blobs, each `p`, the task arrays and the
windows. A path entry is a plain map write
(`Source packages/react-server/src/ReactFlightServer.js:4004@f732f2ad70f3`).
By items 4 and 6 the keys are fresh and belong to one tree. No walk of
the base input or of another new field meets them, and no walk of `T`
meets a key of another owner. The only hits of the new work are the
own root of `T` in the second walk of `q` and the own roots of the
Blob retries. So no path entry of `T` is ever read, and no path
reference is written. The proposed key extension uses the cases of B4 with these keys added.

**Tokens, IDs and debt.** A container reserves no token and no ID, and
it adds no pending unit. The proposed B5 accounting adds every
new Blob of a tree to its sums and counts nested Promise results in
`nP`. Each Blob task holds one unit
until its retry, so the response does not close while a Blob of a tree
is read.

**Order.** The prescheduled dependency of a Blob of `T` is fixed when
the job of its holder row walks it. Its input block follows that job
by O2. The proposed B3 order uses the holder row of `T` in place of
the holder row of a single Blob and keeps the same writer roles.

**Client parse and dependency groups.** A model row is parsed as one
unit. `parseModel` parses the JSON, and `reviveModel` walks the parsed
records and arrays in place, with the container as the parent object
and the field name or index as the key
(`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
A `$B` marker at any depth calls `getOutlinedModel` with that parent
and key (3185, 2664). All waits of one parse go to one handler. The
start of the parse clears the current handler, the first wait creates
it, and each later wait adds one dependency to it
(`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
At the end of the parse, the chunk completes if the handler has no
dependency, and otherwise it stays blocked
(`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`).
The proposed grouping treats each holder row as one **dependency
group** at all depths, using that each inline container has no
chunk of its own.

A model at `b` that the parse finds as a recipe is initialized inside
the parse, with its own handler. `initializeModelChunk` saves the
current handler and restores it at the end
(`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
The definitions precede the model at `b`, so it completes with no
dependency, and the Blob is made at once (2902). So a nested
initialization does not add to or remove from the group of the holder.

- **The root group.** It is the count of B6 with the Blobs of the
  nested fields added: the base dependencies of the root parse, and
  each Blob of a direct or nested field whose model at `b` is missing
  at the parse. In the fill form of B6, every such model is missing
  (B3). In the subscription form, the count has only the missing
  ones. A nested Promise result is not in the root group,
  because `$@` adds no dependency
  (`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`).
- **A Promise group.** The row at `q` is parsed in its fill, if a
  `then` on chunk `q` ran before the row arrived (1014), and otherwise
  at the first later `then` (325). These are the fill and subscription
  forms of chunk `q`. The count is the number of Blobs of
  `T` whose model at `b` is missing at that parse. In the fill form, it
  is every Blob of `T`, because each input block follows the retry of
  `q` (B3).

**Fill in place.** A waiting slot holds the placeholder `null`.
`reviveModel` keeps it: a record keeps the key at its position, and an
array keeps the index. It deletes a field only when the revived value
is `undefined`, and a marker never revives to `undefined` (6515). The
row at a missing `b` has the reference as a listener, so its fill
initializes the chunk at once (1014). `fulfillReference` makes the
Blob, writes it into the slot of the waiting container and removes one
dependency
(`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
That write goes to the authored slot. The key is not `__proto__`. The
key is not empty, so the write does not replace the value of the
handler. Index 0 of an array holds a Blob, the placeholder or a
container, and field `0` of a record likewise, so no parent is taken
for an element tuple. The row that removes the last dependency of a
group completes its chunk and wakes its listeners
(`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
That wake is in the dispatch of a row, at a step boundary of every
controller, as in B6. The program reads the value of a group only
after its chunk completes, so it never reads a placeholder.

**Rank.** Add slot edges from each field of `R` to the top of its tree,
from each container to each of its children, and from each Promise
`p` to the top of its tree. Each Blob has the owner node and the edges
of B6. Each tree is finite and has no cycle, and no new node has an
edge to a handle, to another tree, to the base input or to `R`. The candidate application of LLP 0134 B8 uses those edges to give
the joint graph a finite DAG rank.

**Effect on the handles.** The root group can now complete later. A
group completes in a row dispatch or in a call of the program. As in
B6, a later grant only removes the schedules in which a call comes
before it. It adds no row to a controller and no call between the
steps of a controller. The proposed transfer uses those restrictions
to apply LLP 0156 B6, LLP 0157 B4 and LLP 0158 B6.

**Observation.** For a nested field `f`, the decoded root has `f` as an
own field. Its value is a fresh client container of the same kind as
the top of `T`. It has the same own keys in the same order, or the
same length, and the same shape at each depth. Each leaf is a native
Blob with the fixed bytes and normalized type of its `β`. For a nested
Promise result, the value at `f` is a thenable that fulfills with such
a tree. Each container and each Blob is one allocation, in its own
class of the alias partition. The containers are ordinary data of
LLP 0107, each Blob has the observation of LLP 0128 B1, and each
Promise the observation of LLP 0134 B1 item 5. The proposed extension of B7 uses these additions to compare completed runs.

**Service.** The proposed B8 extension targets a root grant and a
grant to each subscribed Promise group after arrival of all of its
missing `b` rows.

**Ledger flag.** The proposed B9 extension uses these additions. The root unit is the
creator of each Blob task of a nested field. The unit of `q` is the
creator of each Blob task of its nested Promise result. A path entry
makes no ledger call (4004). The own-root hit of `T` in the second walk
of `q` takes the branch of the current root, with no call of
`recordUnitReference` (5038). No other hit occurs.

**Proposed transfer.** The open B2–B9 extension targets the
observation of B7 with the additions above for `MRN`, both in the
pinned build with the ledger flag on and no authored ledger use and
in the ledger-off profile of LLP 0134.

**Beyond the grammar.** Each case is outside `MRN`. The second part
names its first missing premise.

- **A tree with other leaves.** A container that also holds a value of
  the LLP 0107 leaf grammar, or an empty container. A charge
  statement for such a container. This section counts only Blob tasks
  and their definitions, and it does not apply the LLP 0107 leaf
  charges, the long-text slot tokens or the undefined projection of
  R-087 to the containers of `T`.
- **A shared container, or a second path to a node.** An alias
  certificate for a path reference into a holder that can still be
  blocked. The second visit hits the path entry and writes a path
  reference, and LLP 0107 B2 reads such a path only through
  initialized data.
- **A key with a colon, an empty key or a special field.** A key
  escape certificate. The server writes no path entry at a colon
  (5059), the client deletes `__proto__` at revival (6515), a `then`
  function takes the thenable arm, and an empty key meets the rule of
  `fulfillReference` for the value of the handler (2083).
- **Accessors, mutation, other prototypes, sparse arrays and other
  own array properties, enumerable or not.** An inventory of authored
  code and changes in the root job or in the retry of `q`. An accessor runs authored code in
  the walk, which B1 item 6 does not cover.
- **A Promise, an element or another special value inside a tree, or
  a tree in a Promise that is held elsewhere.** The premises of B10
  for that value. B1 item 1 and item 1 of this section place each new
  Promise directly at a root field. B13 places a Map or Set directly at
  a root field, B14 at the end of a tree of this section, and B17 as
  the whole result of such a Promise. B19 admits a Promise, a Map and
  a Set at any position of a fresh tree.
- **Shared Blobs, failed or canceled reads, abort, and the dirty or
  stopped lanes.** As in B10.

No model run checks `MRN`.

### B13: Blob values of a Map and Blob members of a Set

Prose-only. Let `MRC` be `MRN` with these additions:

1. **Collection fields.** Any finite number of new own fields of `R`.
   Each holds directly a native Map `μ` or a native Set `σ`. The new
   keys satisfy B1 item 1.
2. **Map entries.** `μ` has `n ≥ 1` entries. Each key is in the exact
   scalar key domain of the LLP 0117 boundary contract: a string of
   fewer than 1024 UTF-16 units, `null`, a boolean, or a finite number
   other than negative zero. Each value is a Blob. No key is a Blob.
3. **Set members.** `σ` has `n ≥ 1` members, and each member is a
   Blob.
4. **Collections.** Each `μ` and `σ` is a fresh object that the
   realm's own `Map` or `Set` constructor made, not a Proxy and not an
   instance of a subclass, with no own property. Its prototype is the
   unmodified `Map.prototype` or `Set.prototype`. On the server,
   `Array`, `Array.from`, the `@@iterator` methods of `Map.prototype`
   and `Set.prototype` and the `next` methods of the Map and Set
   iterator prototypes are unmodified. `Array.from` reaches only
   these, and the walk of the list reads each element by index (3660),
   so the server uses no Array iterator. The global `Number` and its
   `isFinite` function are unmodified on the server, because the walk
   of a number key calls `Number.isFinite` (4061). On the client, the
   global `Map` and `Set`, their adders `Map.prototype.set` and
   `Set.prototype.add`, `Array.prototype[@@iterator]` and the `next`
   method of the Array iterator prototype are unmodified. `new Map` and
   `new Set` iterate the decoded list with that Array iterator and call
   the adder once per entry, and `new Map` reads index 0 and index 1 of
   each decoded pair, which are own data fields. So neither side runs
   authored code or calls a getter for a collection.
5. **Leaves.** Each Blob of a collection satisfies B1 items 2, 4
   and 5.
6. **Identity.** Each collection and each of its Blobs occurs once in
   the input, at one slot. No collection and no Blob of a collection
   is reachable from another field, a tree of B12, the base input, an
   outcome of a handle, a Promise result, another collection or a key.
   No authored code changes a collection after the request starts.
   So each collection and each of its Blobs is fresh, singly held and
   on no cycle.
7. **Ledger flag.** B1 item 6 holds.

**Server: the outline frame.** The root walk reaches field `f` with
`μ` through `resolveModel` (3558). `μ` has no `then` function and no
`toJSON` method. `μ` is fresh, so the dedupe lookup misses (4998). The
key has no colon and `R` has an entry, so the walk writes a path entry
of `μ` below `R` (5059). Then the walk takes the Map branch, or for
`σ` the Set branch
(`Source packages/react-server/src/ReactFlightServer.js:5098@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5101@f732f2ad70f3`).
`serializeMap` makes the list `E = Array.from(μ)`: a fresh dense array
of fresh pairs `[k, β]` in insertion order. `serializeSet` makes the
list `E` of the members in insertion order
(`Source packages/react-server/src/ReactFlightServer.js:4346@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4371@f732f2ad70f3`).
`outlineModel` creates the list task with the model `E`, a `null` key
path and a false implicit slot. That task takes the next ID `L`, one
pending unit and the by-value entry of `E` at `L`. Then
`outlineModel` retries the task at once, inside the root job
(`Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`,
3454, 3490).

**Nested retry and `modelRoot`.** The retry of `L` runs in the frame of
the unit of `L` (7713). It sets `modelRoot` to `E` (7754). The first
render of `E` hits the entry of `E` with the by-value ID of `L`, takes
the branch of the current root and sets `modelRoot` to `null` (5039).
`renderFragment` returns `E`, because the task has no key path (2656).
The retry sets `modelRoot` to `E` again (7778), writes the entry of `E`
at `L` again and emits the row at `L` through `resolveModel` from the
holder `{'': E}` (7800, 7562, 7666). The root visit of `E` hits its
own entry again and sets `modelRoot` to `null` (5039). Then the walk
visits each element of `E` once (3660):

- **Map.** Each pair is fresh, so it misses, gets a path entry below
  `E` with its index as key, and `renderFragment` returns it. Its
  index 0 is the scalar key. It is an ordinary leaf of LLP 0107 and
  reserves nothing. A string key takes no long-text branch, because
  it has fewer than 1024 units
  (`Source packages/react-server/src/ReactFlightServer.js:5265@f732f2ad70f3`).
  Its index 1 is `β`. It misses, gets a path entry below the pair and
  takes the Blob branch, as in B2. `serializeBlob` creates the task `b`
  and returns the marker (4496).
- **Set.** Each member `β` misses, gets a path entry below `E` and
  takes the Blob branch, as above.

The retry queues the row at `L` with one `$B` marker at each Blob slot
(`Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`).
Then the frame restores `currentUnit` and the row size. `modelRoot` is
`null` after the retry. It was `null` in the enclosing root walk too,
since its own-root hit, and `E` is private, so no later hit of the root
walk meets `E` (LLP 0156 B10). The root walk then returns `$Q` or `$W`
with the hex ID `L` for `f`. This is site S1 of B16.

**Paths and isolation.** The new keys are each collection with its
path entry below `R`, each list `E` with its by-value entry at `L`,
each pair with its path entry below `E`, each Blob with its path entry
below its pair or below `E`, the task arrays and the windows. By items
4 and 6 they are fresh, and each belongs to one collection. Each
collection, pair and Blob is visited once. The only hits of the new
work are the two own-root hits of `E` in the retry of `L` and the own
roots of the Blob retries. The proposed B4 isolation argument uses
those cases to exclude a collection path read or path reference.

**Tokens, IDs and debt.** Each collection spends one collection token
of LLP 0134 B8, once, because it is visited once. The list and the
pairs reserve nothing (LLP 0117, joint reservation certificate). Each
Blob of a list reserves as in B5. Let `nC` be the number of collection
fields. Then

`AR = A0 + nP + nC + Σβ (1 + mβ + hβ)`,

with the sum over every new Blob, and the lifetime pending count of B5
adds `nC`. The unit of `L` is the unit of its row. That row is queued
in the root job, so at each job boundary the unit is in the term of
queued rows of LLP 0158 B5 until a flush writes it. Each Blob task of
a list holds one unit until its retry, so the response does not close
while a Blob of a list is read.

**Queue order.** The root job queues the row at `L` inside its walk of
`R`, before it queues the root row at 0, because the root row is
queued after the walk of every field. The Blob tasks of `E` are made
in the root job, so by O2 of LLP 0158 B3 their input blocks are queued
in later batches. So the regular queue has, for each collection, the
row at `L`, then the root row, then the input block of each Blob of
`E`. The blocks of different Blobs have any order that O1–O4 allow.

**Client: the list group.** Only the root row names `L`, and the row at
`L` precedes it. So no chunk for `L` exists at the dispatch of the row
at `L`, and the row is kept as a recipe
(`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
The root parse happens in the fill of row 0 or at a later subscription
(B6). At `f` it reads `$Q` or `$W` and calls `getOutlinedModel` with
`createMap` or `createSet`
(3175,
`Source packages/react-client/src/ReactFlightClient.js:3180@f732f2ad70f3`,
2664). Chunk `L` is a recipe, so `getOutlinedModel` initializes it
inside the root parse with its own handler (1337). That handler is the
**list group**. Each `$B` of the list calls `getOutlinedModel` with
`createBlob`. A model at `b` that has arrived is a recipe, because no
parse named it before. It is initialized inline, its definitions
precede it, and the Blob is made at once (2902). A missing model at `b`
adds one dependency to the list group and leaves the placeholder
`null` in its slot (2328). At the end of the list parse one of two
cases holds:

- **List complete.** No Blob of the list is missing. Chunk `L`
  completes in its parse (1232). `getOutlinedModel` then calls the
  mapper once on the list, which makes one `new Map(E')` or
  `new Set(E')` from the decoded list `E'`
  (`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`).
  It returns the collection to `f`. The root group gets no dependency
  from `f`.
- **List waits on `b`.** At least one Blob of the list is missing.
  Chunk `L` stays blocked, with one dependency for each missing Blob.
  `initializeModelChunk` restores the handler of the root parse.
  `getOutlinedModel` finds `L` blocked and calls `waitForReference`
  with the mapper, the root record and the key `f`. This adds one
  dependency to the root group (2328). So the holder waits on the
  list, and the list waits on each missing `b`.

In the fill form of B6 every Blob of each list is missing, by the
queue order. So each collection field adds exactly one dependency to
the root group, and the list group of `L` counts every Blob of `E`. In
the subscription form the counts include only the missing models.

**Release chain.** A later row at a missing `b` has the reference of
the list as a listener, so its fill initializes its chunk at once
(1014). `fulfillReference` makes the Blob, writes it into its slot of
the list, index 1 of its pair or its member index, and removes one
dependency of the list group (2083). The slot key is a decimal index.
It is not empty and not `__proto__`. Index 0 of a pair holds a scalar
key, and index 0 of a Set list holds a Blob or the placeholder, so no
parent is taken for an element tuple. The row that removes the last
dependency of the list group initializes chunk `L` and wakes its only
listener, the reference of the root
(2041,
`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
`fulfillReference` then calls the mapper once on the filled list,
writes the collection into `f` of the root record and removes one
dependency of the root group (2083). If that was the last dependency,
the root completes and wakes the program (2041). All these steps run
in the dispatch of that row at `b`, at a step boundary of every
controller, as in B6.

**Root readiness.** So the root group counts the base dependencies of
the root parse, each Blob of a direct or nested field whose model is
missing at the parse, and each collection whose list has a missing
Blob at the parse. If the count is zero, the root completes in its
parse: in the fill of row 0, which needs that no collection and no
direct or nested Blob is missing, or in the call of the program at a
later subscription. Otherwise it completes in the dispatch of the row
that removes its last dependency: the last missing row at some `b`,
of any field or list, or a late writer of the base input.

**One construction.** The marker of `L` occurs once, in the root row,
and the root row is parsed once. So `getOutlinedModel` runs once for
`L`. It calls the mapper inline only when `L` is complete, and
otherwise it adds one reference and does not call the mapper. Chunk
`L` leaves the blocked state once, because `initializeChunkIfUnblocked`
first tests that the chunk is blocked (2041). So the one reference is
woken once in the candidate construction argument. The proposed
general result is one construction per collection and per Blob,
using one parse of the row at `L` and one read per Blob marker.
The mapper requires a dependency-free list so that a placeholder
never enters the constructed collection.

**Observation.** For a Map field `f`, the decoded root has `f` as an
own field. Its value is a fresh client Map with `n` entries in the
authored insertion order. Each key is the authored scalar, by the leaf
rules of LLP 0107. The keys are distinct by SameValueZero on the
server, so they are distinct on the client, and no entry collapses
into an earlier one (LLP 0117 B3). Each value is a native Blob with the
fixed bytes and normalized type of its `β`. For a Set field, the value
is a fresh client Set of `n` Blobs in the authored order. The Blobs are
distinct allocations, so no member collapses. A Set compares members
by identity, and B13 admits a Blob member only because it is a fresh
allocation on each side. Each collection and each Blob is one
allocation, in its own class of the alias partition. The list, the
pairs, the windows and the placeholder are not observed (LLP 0117,
observation). The proposed B7 extension compares collection order, keys, bytes and types across completing schedules.

**Rank.** Add a slot edge from each collection field of `R` to its
collection, a list edge from the collection to each position of its
list, and from each position to its Blob, with the owner node and edges
of B6 for each Blob. The constructor reads only the list, and the list
reads only the models at `b` (LLP 0117, writer certificate). No new
node has an edge to a handle, a tree of B12, the base input or `R`.
Those restrictions motivate the proposed application of the rank
induction of LLP 0134 B8 to the joint graph.

**Effect on the handles.** As in B6 and B12. The root group can
complete later. A later grant only removes the schedules in which a
call comes before it. The proposed comparison uses that condition
to transfer LLP 0156 B6, LLP 0157 B4 and LLP 0158 B6.

**Service.** With the host read service of B1 item 4, the proposed
B8 extension targets completion of each list group after arrival
of its missing `b` rows, followed by a root grant.

**Ledger flag.** The proposed B9 extension uses these additions. The root unit is the
creator of each list task, because the root walk runs with the root
unit as `currentUnit` (B9 item 1). The unit of `L` is the creator of
each Blob task of its list, because the retry of `L` sets
`currentUnit` to that unit (LLP 0158 B9 item 1). The reader of each
such Blob starts inside the `unitStorage.run` frame of `L`, and its
read steps read no unit (LLP 0158 B9 item 3). The outline frame is the
collection frame of LLP 0156 B12 item 3. A path entry makes no ledger
call (4004). The two own-root hits of `E` take the branch of the
current root, with no call of `recordUnitReference` (5038). No other
hit occurs. On the client, `$Q`, `$W` and `$B` take their own cases,
and none is a ledger tag or `$y`.

**Joint root.** The proposed transfer beside the iterator fields of
each B1 base class uses their disjointness: by item 6 each collection and each
of its Blobs is reached only by the root walk and the retry of its own
list. So they are part of the ordinary part of LLP 0156 B10 item 3,
with no key that another walk meets, and the outline is a frame of the
root job, as for every collection of LLP 0156 B10. No step of the argument
reads a row, key or controller of a handle.

**Proposed transfer.** The open B2–B9 extension targets the B7
observation with the additions of B12 and this section for `MRC`,
both in the pinned build with the ledger flag on and no authored
ledger use and in the ledger-off profile of LLP 0134.

**Beyond B13.** Each case is outside `MRC`. The second part names its
first missing premise.

- **A Blob as a Map key.** An equality certificate for a key whose
  value is made after the list parse. The LLP 0117 key domain admits
  no Blob.
- **A collection in another collection or in a handle outcome.** The
  order and creator facts of that holder frame (B18 item N1). This
  section derives them only for the root job. B14 adds a collection at
  the end of a tree in the root job or in the retry of a Promise, and
  B17 a collection as the whole result of a Promise held directly by a
  root field. B19 adds a collection in another collection. A handle
  outcome stays open (B19).
- **A collection with entries that are not Blob values or Blob
  members, an empty collection beside these fields, or a Blob below a
  container inside a list.** A charge statement for those entries, as
  in B12, and the LLP 0117 same-row alias rules for the list.
- **A shared collection, a second path to a collection or a Blob, or a
  cycle.** An alias certificate for a path reference into a holder
  that can still be blocked, as in B12. A second visit of a collection
  hits its path entry below `R`.
- **A Proxy, a subclass, own properties, modified built-ins or an
  accessor.** An inventory of the authored code that `Array.from`, the
  iterators or the client constructors can run in the root job or in
  the list parse.
- **Shared Blobs, failed or canceled reads, abort, and the dirty or
  stopped lanes.** As in B10.

No model run checks `MRC`.

### B14: Collections at the end of record and array paths

Prose-only. A **collection tree** is a value `U` of this grammar:

`U ::= β | κ | {k1: U1, …, kn: Un} | [U1, …, Un]`, with `n ≥ 1`.

Here `β` is a Blob, `κ` is a Map with Blob values or a Set with Blob
members, and the records and arrays are as in B12. A **collection path
tree** is a collection tree that is a record or an array and holds at
least one `κ`. So each leaf is a Blob or a collection, and each
container is on a path from the top to at least one leaf. Let `MRT` be
`MRC` with these additions:

1. **Tree fields.** Any finite number of new own fields of `R`. Each
   holds one of two values:
   - **Nested field.** A collection path tree `U`.
   - **Promise result.** A native Promise `p` that fulfills with a
     collection path tree `U`, with the premise of B1 item 1 for `p`.
     So the walk takes the default arm.

   The new keys satisfy B1 item 1.
2. **Containers.** Each record and array of `U` satisfies items 2, 3
   and 5 of B12.
3. **Collections.** Each `κ` satisfies items 2–5 of B13.
4. **Leaves.** Each Blob of `U`, also each Blob of each `κ`, satisfies
   B1 items 2, 4 and 5.
5. **Identity.** `U` is a tree. Each container, collection and Blob of
   `U` occurs once in the input, at one slot of one parent, and each
   Blob of a `κ` occurs once in that `κ`. The top of `U` occurs only at
   its field or as the result of its `p`. No node of `U` is reachable
   from another field, another tree, the base input, an outcome of a
   handle, another Promise result, another collection or a key. Each
   `p` is held only by its field, and only the root walk reaches it.
   No authored code changes `U`, a collection of `U` or `p` after the
   request starts. So each node of `U` is fresh, singly held and on no
   cycle.
6. **Ledger flag.** B1 item 6 holds.

**Two kinds of position.** The argument keeps two kinds of position
apart.

- **A nested slot in the same parse.** A record or array of `U` is
  inline in its holder row (B12). It has no task, ID, pending unit or
  row of its own. On the client it is revived in place in the parse of
  that row, so a wait at any slot below it goes to the handler of that
  parse.
- **An independent chunk.** A collection `κ` has its own list task
  `L`, with its own ID, pending unit and row (B13). A Promise `p` has
  its own task `q` and row (B2). On the client each such chunk has its
  own parse and its own handler. The holder parse sees chunk `L` only
  through the one reference at the slot of `κ`, and sees chunk `q`
  only through `$@`, which adds no dependency (3082).

The **holder row** of `U` is the root row for a nested field and the
row at `q` for a Promise result. Its chunk, 0 or `q`, is the **holder
chunk**, and the handler of its parse is the **holder group**. The
handler of the parse of `L` is the **list group** of B13.

**Server: the walk of a nested field.** The root walk reaches the
containers of `U` as in B12, inline and with a path entry below each
parent. At a collection `κ` with parent container `c` and key `k`, the
walk takes the steps of B13 with `c` in place of `R`. `κ` is fresh, so
the lookup misses (4998). `k` has no colon and `c` has an entry, so
the walk writes the path entry of `κ` with the reference of `c`, a
colon and `k` (5059). Then it takes the Map or Set branch (5098,
5101), makes the list `E` and creates the list task `L`, and
`outlineModel` retries `L` at once, inside the root job (4226). The
walk writes `$Q` or `$W` with the hex ID `L` into slot `k` of the row
form of `c`.

**Server: the walk of a Promise result.** The root walk of the field
takes the default arm and creates the task `q`, as in B2. The value
reaction sets the task model to `U` and pings `q`. The retry of `q`
takes the steps of B12 for a nested Promise result. It sets
`modelRoot` to `U` (7754). The first render from the shared empty root
misses, writes no path entry and returns `U`. It visits no field of
`U`. The retry sets `modelRoot` to `U` again (7778), writes the
by-value entry of `U` at `q` (7800) and walks `U` again from `{'': U}`
(7666). That walk hits the own entry of `U` and clears `modelRoot`
(5039). Each lower container and each collection then misses and gets
a path entry below its parent. At each `κ` the walk takes the steps of
the nested field above, inside the retry of `q`: it creates `L` and
retries it at once (4226).

**Nested retry and `modelRoot`.** In both holders the enclosing walk
has `modelRoot` equal to `null` when it reaches `κ`. In the root walk
it is `null` since the own-root hit of `R` (B2), and in the retry of
`q` since the own-root hit of `U`. The retry of `L` then takes the
steps of B13: `modelRoot` is `E` (7754), `null` after the first own-root
hit of `E` (5039), `E` again (7778), and `null` after the second
own-root hit. The retry does not save or restore `modelRoot`, but it
ends with `null`, the value that the enclosing walk had. The enclosing
walk reads `modelRoot` only at a hit (B4 item 3). A later visit of a
node of `U` is a miss, so it does not read `modelRoot`. A later hit of
the root walk in the base input reads `null`, the same value as
without the outline, as for every collection outline of the base
class. The retry of `q` has no later hit. The retry frame of `L`
restores `currentUnit` (7713) and the row size, as in B13. So the
outline is invisible to the rest of the enclosing walk, except for the
ID `L` and the row at `L`. These are sites S2 and S3 of B16, and this
paragraph is not claimed for other sites.

**Creators.** Each creator is the running unit when `createTask` runs
(3482, 1189):

| Task | Made in | Creator |
|---|---|---|
| `q` of a Promise result | the root job | the root unit |
| `L` of a nested field | the root job | the root unit |
| `L` in a Promise result | the retry of `q` | the unit of `q` |
| `b` of a Blob of `E` | the retry of `L` | the unit of `L` |
| `b` of a Blob of `U` outside a list | the root job or the retry of `q` | the root unit or the unit of `q` |

Each retry sets `currentUnit` to its own unit inside `unitStorage.run`
and restores it after (7713). So each creator is a unit of this
request, as in LLP 0156 B12 item 3.

**Paths and isolation in both directions.** The new keys are the
containers of each `U` with their path entries, the top of each
Promise result with its entry at `q`, each `p` with its Promise
reference, each collection with its path entry below its parent, each
list `E` with its entry at `L`, each pair with its path entry below
`E`, each Blob with its path entry below its parent, pair or list, the
task arrays and the windows. A path entry is a plain map write (4004)
with the reference of the parent, a colon and the key. The record
keys of item 2 have no colon, and every other slot key is a decimal
index, so each node below an entry gets an entry. A Map key is a value
at index 0 of its pair, not a slot key.

- **The new work meets no other key.** By item 5 each walk of the new
  work visits only nodes of its own `U`, its own lists and its own
  task arrays. Each node is visited once. So each lookup misses,
  except the own root of `U` in the second walk of `q`, the two own
  roots of each `E` and the own root of each Blob retry. These hits
  read only entries that the same retry or the task of the same node
  wrote. No path entry is read, and no path reference is written.
- **Other work meets no new key.** By item 5, B1 item 3, B12 item 6
  and B13 item 6, the walks of the base input, of the handles and of
  the other new fields reach no node of `U`. So they look up no new
  key. The IDs `q`, `L` and `b` are fresh (B5), so no row of the base
  input or of another field names them.
- **The client.** The holder row names `L` only at the slot of `κ` and
  `b` only at the slot of a Blob of `U`. The row at `L` names only the
  `b` of its own Blobs. No new row names a chunk of the base input or
  of a handle, and no other row names a new chunk. So each listener of
  a new chunk comes from its own holder, and each new row affects only
  new chunks and its holder chunk.

The proposed B4 extension applies the isolation cases to these keys.

**Tokens, IDs and debt.** Each `κ` spends one collection token of
LLP 0134 B8, once, at its one visit, in the root job or in the retry
of `q`. The identity table makes the first visit of any walk spend the
token, and no second visit occurs. Each container, list and pair
reserves nothing. Each Blob reserves as in B5. The candidate accounting
therefore uses the B13 expression

`AR = A0 + nP + nC + Σβ (1 + mβ + hβ)`,

with `nP` counting every Promise field, also those of this section,
`nC` every collection, also those in trees, and the sum over every new
Blob. The lifetime pending count of B5 adds `nC` as in B13. The row at
`L` is queued in the job that made `L`, the root job or the retry of
`q`, so at each job boundary its unit is in the term of queued rows of
LLP 0158 B5 until a flush writes it. Each Blob task holds one unit
until its retry, so the response does not close while a Blob of a list
is read.

**Publication order.** The holder job queues the row at each `L` of
`U` inside its walk, before its holder row, because the holder row is
queued after the walk ends (7666, 6208). Several lists of one `U` are
queued in the depth-first order of `U`.

- **Nested field.** The root job queues each row at `L` and then the
  root row at 0.
- **Promise result.** The retry of `q` follows the root job and the
  value reaction of `p` (B3). It queues each row at `L` and then the
  row at `q`. So the root row precedes each row at `L` of a Promise
  result, and each row at `L` precedes the row at `q`.

The Blob tasks of `U` and of its lists are made in the holder job, so
by O2 of LLP 0158 B3 their input blocks are queued in later batches,
after the holder row. The blocks of different Blobs have any order
that O1–O4 allow. So for each `κ` the regular queue has the row at
`L`, then the holder row, then the input block of each Blob of `E`.

**Client: the holder parse.** The holder chunk is parsed in its fill
form or its subscription form (B6, B12). `reviveModel` walks the
containers of `U` in place (6515). At the slot of `κ` it reads `$Q` or
`$W` and calls `getOutlinedModel` with `createMap` or `createSet`, the
container as parent and the key of the slot (3175, 3180, 2664). The
reference has no colon, so it has no path. Only the holder row names
`L`, and the row at `L` precedes it, so chunk `L` is a recipe (3738).
`getOutlinedModel` initializes it inside the holder parse with its own
handler, the list group, and then restores the holder group (1337).
The list parse is that of B13. At its end one of two cases holds:

- **List complete.** Chunk `L` completes in its parse (1232).
  `getOutlinedModel` calls the mapper once and returns the collection.
  `reviveModel` writes it into the slot of the container. The holder
  group gets no dependency from `κ`.
- **List waits on `b`.** Chunk `L` stays blocked, with one dependency
  for each missing Blob. `getOutlinedModel` calls `waitForReference`
  with the mapper, the container and the key of the slot. This adds
  one dependency to the holder group and leaves the placeholder `null`
  in the slot (2328).

In the fill form every Blob of each list of `U` is missing, by the
queue order. So each `κ` of `U` adds exactly one dependency to the
holder group, and each list group counts every Blob of its list. In
the subscription form the counts include only the missing models.

**Release at a nested slot.** A later row at a missing `b` of a list
fills its slot of the list and removes one dependency of the list
group, as in B13 (2083). The row that removes the last dependency of
the list group completes chunk `L` and wakes its one listener, the
reference of the holder (2041, 2016). `fulfillReference` calls the
mapper once and writes the collection into the slot of the container.
That container is the object that the holder parse revived in place,
so the write goes to the authored slot of the holder value. The key is
not empty, so the write does not replace the value of the handler. It
is not `__proto__`. Index 0 of an array of `U` holds a Blob, a
collection, a container or the placeholder, never the element tag, so
no parent is taken for an element tuple. Then `fulfillReference`
removes one dependency of the holder group. If that was the last
dependency, the holder chunk completes and wakes its listeners (2041).
All these steps run in the dispatch of that row at `b`, at a step
boundary of every controller, as in B6.

**Shared root readiness.** The root row has one parse, so it has one
handler, the root group (B12). Every field of `R` shares it: the
fields of the base input, the direct Blob fields of B1, the nested
fields of B12, the collection fields of B13 and the nested fields of
this section. No field has a group of its own, and a nested slot at
any depth adds to the same group. At the root parse the count is the
sum of three terms:

- the base dependencies of the root parse in the base class (B6);
- one for each Blob use of the root row, direct or nested, whose model
  at `b` is missing at the parse (B15 claim 2);
- one for each collection use of the root row, at a field or at the
  end of a path, whose list is blocked at the parse (B15 claim 3).

A Promise field of any kind adds nothing, because `$@` adds no
dependency (3082). An inline use adds nothing (B15 claim 1). Each base
dependency is removed by its own base writer. Each new dependency is
removed by the row at `b` that fills its slot or that completes its
list. The new rows remove no base dependency. The root completes when
the sum is zero: in its parse, which in the fill form needs that no
Blob or list of the root row waits, or in the dispatch of the row that
removes the last dependency, of any of the three terms. The count
exists only from the root parse on. A row at `b` or at `L` that comes
before that parse is kept as a recipe (3738).

**Promise group.** Each Blob of `U` outside a list whose model is
missing at the parse of `q`, and each collection of `U` whose list is
blocked at that parse. It has no base dependency, because `U` holds
only containers, Blobs and collections. If the count is zero, the
group completes in its parse: in the fill of its row or in the call of
the program at a subscription. Otherwise it completes in the dispatch
of the last missing row at some `b` of `U` or of its lists. The
proposed comparison requires that changing the row responsible for
completion still yields the same completed value.

**One construction.** The marker of each `L` occurs once, at one slot
of its holder row, and the holder row is parsed once. So
`getOutlinedModel` runs once for `L`. It calls the mapper inline only
when `L` is complete, and otherwise it adds one reference. Chunk `L`
leaves the blocked state once (2041), so that reference is woken once.
The candidate construction rule needs one construction per collection
with no placeholder, and one Blob per marker. Its source cases are one
parse of `L` and the proposed B12 transfer for Blobs outside a list.

**Observation.** For a nested field `f`, the decoded root has `f` as an
own field. Its value is a fresh client container with the shape of
`U`, as in B12. Each Blob leaf is a native Blob with the fixed bytes
and normalized type of its `β`. Each collection leaf is a fresh client
Map or Set with the entries, order, keys and Blobs of B13. For a
Promise result, the value at `f` is a thenable that fulfills with such
a tree. Each container, collection and Blob is one allocation, in its
own class of the alias partition. The lists, the pairs, the windows
and the placeholders are not observed. The proposed extension of B7 uses these additions to compare completed runs.

**Rank.** Add slot edges from each field of `R` to the top of its tree,
from each `p` to the top of its tree and from each container to each of
its children, and for each `κ` the edges of B13. No new node has an
edge to a handle, to a node of another tree, to the base input or to
`R`. The proposed rank uses those edges to extend the finite DAG
argument of LLP 0134 B8 to the joint graph.

**Effect on the handles.** As in B6, B12 and B13. A holder group can
complete later, and a later grant only removes the schedules in which
a call comes before it. The proposed comparison uses this restriction
to transfer LLP 0156 B6, LLP 0157 B4 and LLP 0158 B6.

**Service.** The proposed B8 extension follows each subscribed
group's missing `b` rows through its list dependencies to the grants
of the root group and each subscribed Promise group.

**Ledger flag.** The proposed B9 extension uses these additions in the pinned build
with the flag on and the premise of B1 item 6:

1. **Creators.** As in the table above. Each creator read writes only
   the creator field of the new unit (LLP 0156 B12, J3).
2. **Frames.** The outline of `κ` is the collection frame of LLP 0156
   B12 item 3, in the root job or nested in the retry frame of `q`.
   Each frame sets `currentUnit` and the async store to its own unit
   and restores both on exit (7713). The reader of each Blob of a list
   starts inside the `unitStorage.run` frame of `L`, and its read steps
   read no unit (LLP 0158 B9 item 3).
3. **Hits.** The own root of `U` in the second walk of `q`, the two own
   roots of each `E` and the own root of each Blob retry take the
   branch of the current root with the by-value ID of the task. That
   branch calls no `recordUnitReference` (5039). A miss and a path
   entry make no ledger call (4004). No other hit occurs.
4. **Client.** `$Q`, `$W`, `$B` and `$@` take their own cases. None is a
   ledger tag or `$y`.

The candidate flag bridge needs each case to preserve `J1`–`J6` of
LLP 0156 B12 and targets the ledger-off word, with no additional ID,
pending unit, row, wait or service dependency.

**Joint root and mixed base dependencies.** By item 5 each node of `U`
is reached only by the root walk, the retry of its own `q` and the
retry of its own list. So `U` is part of the ordinary part of LLP 0156
B10 item 3, with no key that another walk meets. The outline is a
frame of the root job or of a Promise retry of the ordinary part, as
for every collection and Promise of LLP 0156 B10. The root group mixes
the base dependencies with the new ones, and each base dependency is
released by its own base writer, as in the base class. The new rows
release only new dependencies. No step of the explanation reads a row, key
or controller of a handle.

**Proposed transfer.** The open B2–B9 extension targets the B7
observation with the additions of B12, B13 and this section for
`MRT`, both in the pinned build with the ledger flag on and no
authored ledger use and in the ledger-off profile of LLP 0134.

**Beyond B14.** Each case is outside `MRT`. The second part names its
first missing premise.

- **A collection that is the whole result of a Promise.** B17 covers
  it for a Promise held directly by a root field, with the release at
  the empty key of B15
  (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
  A tree of B12 or of this section has a container at that key, so its
  parse waits only at nested slots.
- **A Promise below a container, a tree inside a list, or a collection
  in another collection or in a handle outcome.** The order and
  creator facts of that frame. This section derives them only for a
  list task made by the root job or by the retry of a Promise held
  directly by a root field, at sites S1–S3 of B16. B19 explains the proposed extension of the B18 obligations to fresh trees. A handle outcome stays open
  (B19).
- **A tree with other leaves, a collection with other entries, a Blob
  key, a shared node or a second path, other keys, and other
  containers or built-ins.** The first missing premises of B12 and
  B13 for that case.
- **A Promise that is held elsewhere or shared, shared Blobs, failed or
  canceled reads, abort, and the dirty or stopped lanes.** As in B10.

No model run checks `MRT`.

### B15: Slot and release lemma for admitted uses

Prose-only. This lemma states once the client steps that B6 and
B12–B17 use for a marker of `createBlob`, `createMap` or `createSet`.
It applies only to the admitted uses of the table below. It is not a
lemma for another marker, mapper, position or holder.

A **use** is one marker `$B`, `$Q` or `$W` with a hex ID `t` and no
colon, at one position of the model row of a **holder chunk** `H`.
The marker selects the mapper `createBlob`, `createMap` or `createSet`
(3185, 3175, 3180). Chunk `t` is the **target**. The position is one
of two kinds:

- **An ordinary slot.** A field of `R` whose key satisfies B1 item 1,
  a record field whose key satisfies B12 item 2, or an index of an
  array: of a tree, of a Set list, or index 1 of a Map pair.
- **The empty-key model root.** The whole row is the JSON string of
  the marker. `parseModel` revives it with the wrapper `{'': raw}` as
  the parent and the empty key (6507).

| Use | `H` | Position | Target | Section |
|---|---|---|---|---|
| Direct Blob field | 0 | field of `R` | `b` | B2, B6 |
| Promise-result Blob | `q` | empty key | `b` | B2, B6 |
| Blob of a tree | 0 or `q` | record key or array index | `b` | B12, B14 |
| Blob of a list | `L` | index 1 of a pair, or member index | `b` | B13 |
| Collection field | 0 | field of `R` | `L` | B13 |
| Collection at the end of a path | 0 or `q` | record key or array index | `L` | B14 |
| Whole-result collection | `q` | empty key | `L` | B17 |

B19 proposes extending the table to fresh trees of its grammar,
with holder 0, `q` or `L` at any position. The transfer needs U1–U4
for each additional use.

The class premises give these facts for each admitted use:

- **U1: One holder parse.** `H` is parsed once, by
  `initializeModelChunk`: in its fill (1014), at the first `then`
  (325), or, for a list, nested in the parse of its one holder (2664).
  The parse starts with no current handler: `beginChunkInitialization`
  clears it
  (`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
- **U2: One name.** The use is the only occurrence of `t` in any row.
  No row adds a listener to `H` during its parse: the root has no
  name, a list is named only by its one use, and `$@` adds no listener
  (3082).
- **U3: Target state at the parse.** Chunk `t` is a recipe, because
  its row has arrived and no parse named it (3738), or it is absent or
  pending, because its row has not arrived. It is not errored or
  halted: no read fails (B1 item 4), and under complete FIFO delivery
  every row arrives before EOF (B5, B8).
- **U4: Target parse.** A model at `b` follows its definitions, so its
  parse ends with no dependency and makes the Blob (2902,
  LLP 0128 B4). A list holds only uses of the row "Blob of a list".

Under U1–U4 the proposed correspondence uses these client cases.

1. **Inline.** If `t` is a recipe whose parse ends with no dependency,
   `getOutlinedModel` initializes it in a nested parse with its own
   handler, and restores the handler of `H` (1337). The reference has
   no path, and the value is not a lazy wrapper, so the mapper runs
   once on the value of `t` (2664). At an ordinary slot,
   `reviveModel` stores the result at the authored key or index
   (6515). At the empty key, the result is the value of the parse. The
   handler of `H` gets no dependency.
2. **Missing.** If `t` is absent or pending, `getOutlinedModel` gets or
   makes its pending chunk (1966) and calls `waitForReference` (2328).
   This adds one dependency to the handler of the parse of `H`, and
   the first wait creates that handler. It adds one reference, with
   that handler, the parent, the key, the mapper and the empty path,
   to the listeners of `t`. The slot holds the placeholder `null`.
3. **Blocked.** If `t` is a recipe whose parse ends with a dependency,
   a list with a missing Blob or, in B19, a waiting inner list, the
   nested parse leaves `t` blocked. It
   records its value and its chunk on its own handler (1232).
   `initializeModelChunk` restores the handler of `H` before
   `getOutlinedModel` reads the state of `t` (1337). So the wait of
   claim 2 goes to the handler of `H`, not to the handler of `t`.
4. **Count.** At the end of the parse of `H`, its handler counts one
   dependency for each missing or blocked use, and the other waits of
   the same parse, such as the base dependencies of the root (B6).
   With no handler or a zero count, `H` completes in its parse.
   Otherwise `completeChunkInitialization` records the parse value and
   `H` on the handler, and `H` stays blocked (1232). By U2 no listener
   was added to `H` during its parse, so the cycle step of 1232 does
   not run.
5. **Release.** A later step initializes `t`. For `b` it is the fill of
   its row, which has the reference as a listener (1014). For `L` it is
   the removal of its last dependency (2041, 2016). Each runs in the
   dispatch of a row. A parse runs no release: it is synchronous, and
   it initializes only recipe targets, which have no listeners. The candidate transfer uses the same condition when a program
   listener starts a parse by calling `then` inside a row dispatch.
   The resulting obligation excludes releases during the parse of `H`.
   `wakeChunk` calls `fulfillReference` for the reference (723, 2083).
   With the empty path and no lazy wrapper, it runs the mapper once on
   the value of `t`. Then:
   - **At an ordinary slot,** it writes the result into the slot. The
     key is not `__proto__`. The parent is a container that the parse
     of `H` revived in place, so the write reaches the authored slot of
     the value of `H`. The key is not empty, so `handler.value` is not
     replaced.
   - **At the empty key,** it writes the result into the wrapper, which
     nothing reads. The key is empty and `handler.value` is the
     placeholder `null` that the end of the parse recorded, so it sets
     `handler.value` to the result.

   The parent is never an element tuple: its index 0 is a Blob, a
   collection, a container, a scalar Map key or the placeholder, or in
   B19 a short scalar or a Promise chunk (B19 N4), and the wrapper has
   no index 0. Then `fulfillReference` removes one
   dependency of the handler of `H`. If none remains and `H` is still
   blocked, `initializeChunkIfUnblocked` initializes `H` with
   `handler.value` (2041, 2016).
6. **Initialization and delivery boundary.** `H` is initialized once:
   at the end of its parse with no dependency, or at its last release.
   Its value is the parse value or `handler.value`. At ordinary slots
   it is the container of `H` with each waiting slot filled. At the
   empty key it is the result of the mapper of the one use. Delivery,
   the call of the listeners of `H`, follows in the same synchronous
   step: after a fill-form parse through `wakeChunkIfInitialized`
   (785), at a subscription in the `then` call (325), and at a release
   through `wakeChunk` (2016, 723). If `H` is blocked at the end of a
   fill-form parse, its listeners stay on `H` (785) until the release.
   The proposed delivery rule excludes placeholders and places each
   delivery inside one row dispatch or one call of the program, at a
   step boundary of every controller (B6). A blocked list `L` has one listener, the
   reference of its holder, so the delivery of `L` is the release of
   claim 5 for the use of `L` in its holder.
   [LLP 0161](0161-flight-chunk-callback-delivery.explainer.md) describes
   the count, argument and order of the calls of program functions.
7. **Once only.** The parse of `H` reads each marker once, so
   `getOutlinedModel` runs once for each use. The mapper runs once:
   inline in claim 1, or in the one `fulfillReference` of claim 5.
   Each ID has one model row (B5). `resolveModelChunk` initializes
   only a pending chunk (1014), and `initializeChunkIfUnblocked` only a
   blocked one (2041). After that, `t` holds its value, not its
   listeners, so the reference is woken at most once. The proposed construction rule requires exactly one allocation
   per admitted Blob, Map or Set use. It requires the list mapper to
   run on a dependency-free list, excluding placeholders.

**Dependency counts.** Each use adds at most one dependency to the
group of its holder. A Blob use adds one if its model at `b` is
missing at the parse. A collection use adds one if its list is blocked
at the parse, and its list group counts the missing Blobs of the list.
A `$@` reference adds none (3082). A release touches only `t`, the
one reference, its slot, the handler of `H` and the listeners of `H`.
It reads no row, key or controller of a handle.

### B16: The synchronous outline frame at admitted sites

Prose-only. B13, B14 and B17 use one server lemma for the outline of
a collection `κ` that satisfies items 2–5 of B13. The proposed
correspondence is limited to these admitted sites:

| Site | Walk that reaches `κ` | Running unit | `modelRoot` at `κ` | Section |
|---|---|---|---|---|
| S1 | root walk, at a field of `R` | root unit | `null` | B13 |
| S2 | root walk, at the end of a path | root unit | `null` | B14 |
| S3 | second walk of the retry of `q`, at the end of a path | unit of `q` | `null` | B14 |
| S4 | first render of the retry of `q`, as the whole result | unit of `q` | `κ` | B17 |

The proposed transfer at each site uses these source steps.

1. **Synchronous frame.** `outlineModel`
   (`Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`)
   calls `outlineModelWithFormatContext` (4226). That function creates
   the list task `L` with a `null` key path and a false implicit slot.
   `L` takes the next ID, one pending unit and the by-value entry of
   `E` at `L` (3454, 3490). Then the function retries `L` at once,
   inside the job of the site. The retry runs in the frame of the unit
   of `L`. It restores `currentUnit` and the row size on exit (7713, 7741).
2. **Creators.** The creator of `L` is the running unit of the site.
   The creator of each Blob task of `E` is the unit of `L` (3482,
   1189).
3. **Inside the frame.** The retry of `L` takes the two own-root hits
   of `E` and visits each element once, as in B13. It queues the row
   at `L` (6208). It ends with `modelRoot` equal to `null`.
4. **Order.** The row at `L` is queued before the holder row of the
   site, because the holder row is queued after its walk ends.
5. **No visible `modelRoot` change.** A walk reads `modelRoot` only at
   a hit (B4 item 3). At S1–S3 the enclosing walk had `null` since its
   own-root hit, so the value after the frame is the same. At S4 the
   enclosing value was `κ`, and `κ` has no entry, so no lookup can hit
   it. The render of `κ` returns the marker at once. The retry then
   sets `modelRoot` to the marker (7778) and emits the row with no walk
   (7813). So no lookup runs between the frame and that write.

The lemma is not claimed for other sites: an outline inside the retry
of another list, in an iterator job or a handle return, inside an
element or a lazy value, in the retry of a Promise below a container,
or during authored code. Each such site needs the facts of B18
item N1. B19 proposes the extension for walks W1–W4 of a fresh
tree, including the retry of another list and the retry of a Promise
at any position.

### B17: A collection as the whole result of a direct Promise

Prose-only. Let `MRP` be `MRT` with these additions:

1. **Whole-result fields.** Any finite number of new own fields of
   `R`. Each holds a native Promise `p` that fulfills with a Map or a
   Set `κ`. The premise of B1 item 1 holds for `p`, so the walk takes
   the default arm. The new keys satisfy B1 item 1.
2. **The collection.** `κ` satisfies items 2–5 of B13, and each of its
   Blobs satisfies B1 items 2, 4 and 5.
3. **Identity.** Each `p` is held only by its field, and only the root
   walk reaches it. `κ` occurs only as the result of `p`. Each Blob of
   `κ` occurs once in `κ`. No node of `κ` is reachable from another
   field, a tree, the base input, an outcome of a handle, another
   Promise result, another collection or a key. No authored code
   changes `p` or `κ` after the request starts.
4. **Ledger flag.** B1 item 6 holds.

**Server.** The root walk of the field takes the default arm and
creates the task `q`, with the root unit as creator. The root row holds
`$@` and `q` (B2). The value reaction sets the task model to `κ` and
pings `q`. The retry of `q` sets `modelRoot` to `κ` (7754) and renders
`κ` from the shared empty root with the empty key (7711, 4742). `κ` has
no `then` function. It has no entry, so the lookup misses (4998). The
empty root has no entry, so the walk writes no path entry (5059). Then
the walk takes the Map or Set branch (5098, 5101), makes the list `E`
(4346, 4371) and outlines it at site S4 of B16. The render returns
`$Q` or `$W` with the hex ID `L`. The resolved model is a string, so
the retry writes no entry for it, makes no second walk and queues the
row at `q` with the JSON string of the marker (7778, 7813). So `κ` has
no dedupe entry, and `E` has its by-value entry at `L`.

**Isolation.** The new keys are each `p` with its Promise reference,
each `E` with its entry at `L`, each pair with its path entry below
`E`, each Blob with its path entry below its pair or `E`, the task
arrays and the windows. By item 3 they are fresh and belong to one
field. The only hits of the new work are the two own-root hits of each
`E` and the own root of each Blob retry. Other work meets no new key,
and the IDs `q`, `L` and `b` are fresh (B5). These are the source
cases for the proposed extension of B4.

**Tokens, IDs and debt.** Each `κ` spends one collection token of
LLP 0134 B8 at its one visit, in the retry of `q`. The list and the
pairs reserve nothing, and each Blob reserves as in B5. The proposed
accounting uses `AR` of B13, with `nP` counting each `p` of this section, `nC`
each `κ`, and the sum over each Blob of each `κ`. The lifetime pending
count of B5 adds `nC` as in B13. Each Blob task holds one unit until
its retry, so the response does not close while a Blob of `κ` is read.

**Queue order.** The root job queues the root row. The retry of `q`
follows the root job and the value reaction of `p` (B3). It queues the
row at `L` and then the row at `q` (B16 item 4). The Blob tasks of `E`
are made in that retry, so by O2 of LLP 0158 B3 their input blocks
follow in later batches. So the regular queue has the root row, the
row at `L`, the row at `q`, and then the input blocks of the Blobs of
`E` in any order that O1–O4 allow.

**Client.** Only the row at `q` names `L`, and the row at `L` precedes
it. So the row at `L` is kept as a recipe (3738). The parse of chunk
`q` is in its fill or at a later subscription (B6). It is the use
"Whole-result collection" of B15, with `H = q` at the empty key and
the target `L`. `L` is a recipe at that parse, so the use is inline or
blocked, never missing.

- **Inline.** No Blob of `E` is missing. The list completes in its
  nested parse. The mapper makes one `new Map` or `new Set`, which is
  the value of the parse. Chunk `q` completes in its parse with that
  collection (B15 claims 1 and 4). The program receives it in the same
  fill or `then` call (B15 claim 6).
- **Blocked.** At least one Blob of `E` is missing. The list group
  counts each missing Blob, and the group of `q` has exactly one
  dependency, on `L` (B15 claims 3 and 4). The value of the parse and
  `handler.value` are `null`. Chunk `q` stays blocked with its
  listeners.

In the fill form every Blob of `E` is missing, by the queue order, so
the use is blocked. In the subscription form it is blocked only if a
Blob is missing at that parse.

**Release at the empty key.** Each later row at a missing `b` fills its
slot of the list and removes one dependency of the list group (B15
claim 5). The row that removes the last one initializes `L` and wakes
its one reference. `fulfillReference` runs the mapper once on the
filled list, writes the collection into the wrapper, and sets
`handler.value` from `null` to the collection. It removes the one
dependency of `q`. Then `initializeChunkIfUnblocked` initializes `q`
with the collection and wakes the listeners of the program (2041,
2016). All these steps run in the dispatch of that row at `b`, at a
step boundary of every controller (B15 claim 6).

**Root readiness.** The root does not wait for `q`, because `$@` adds
no dependency (3082). So the shared root readiness of B14 is
unchanged by these fields.

**One construction.** The row at `q` is parsed once and holds one
marker of `L`. These are the cases for the proposed rule of one
construction of `κ` with no placeholder and one allocation per
Blob in `E` (B15 claim 7).

**Observation.** For a whole-result field `f`, the value at `f` is a
thenable that fulfills with a fresh client Map or Set with the
entries, order, keys and Blobs of B13. The collection and each Blob is
one allocation, in its own class of the alias partition. The list, the
pairs, the windows, the placeholder and the wrapper are not observed.
The proposed extension of B7 uses these additions to compare completed runs.

**Rank.** Add a slot edge from `f` to `p`, a result edge from `p` to
`κ`, and the edges of B13 for `κ`. No new node has an edge to a
handle, another field, the base input or `R`. This defines the
candidate finite DAG rank for applying LLP 0134 B8.

**Effect on the handles, and service.** The group of `q` is not the
root group, and it completes only in a row dispatch or in a call of
the program in these source cases. The proposed handle transfer
uses that boundary to apply LLP 0156 B6, LLP 0157 B4 and LLP 0158 B6.
The B8 extension targets completion of each list and a grant of each
subscribed `q` after the missing `b` rows arrive.

**Ledger flag.** The proposed B9 extension uses these additions.
The root unit is the
creator of `q`, the unit of `q` is the creator of `L`, and the unit of
`L` is the creator of each Blob task of `E` (B16 item 2). The outline
is the collection frame of LLP 0156 B12 item 3, nested in the retry
frame of `q`. The miss of `κ` makes no ledger call, and `κ` gets no
path entry. The two own-root hits of `E` and the own root of each Blob
retry take the branch of the current root, with no call of
`recordUnitReference` (5039). On the client, `$@`, `$Q`, `$W` and `$B`
take their own cases, and none is a ledger tag or `$y`. The
proposed bridge needs preservation of `J1`–`J6` of LLP 0156 B12
in each of these cases.

**Joint root.** By item 3 each `p`, `κ` and Blob of `κ` is reached only
by the root walk, the retry of its own `q` and the retry of its own
list. So they are part of the ordinary part of LLP 0156 B10 item 3,
with no key that another walk meets. No step reads a row, key or
controller of a handle.

**Proposed transfer.** The open B2–B9 extension targets the B7
observation with the additions of B12–B14 and this section for
`MRP`, both in the pinned build with the ledger flag on and no
authored ledger use and in the ledger-off profile of LLP 0134.

**Beyond B17.** Each case is outside `MRP`. The second part names its
first missing premise.

- **A Promise whose result is a collection with other entries, or a
  Blob key.** The first missing premises of B13 for that case.
- **A Promise held elsewhere, a shared Promise, or a Promise that
  another thenable arm takes.** The premises of B10 and B19. B19
  admits a fresh Promise below a container or in a list.
- **Deeper nesting in the result.** B19 for a fresh tree, and the
  obligations of B18 outside it.

No model run checks `MRP`.

### B18: Obligations for further nesting

Prose-only. An argument for deeper nesting must discharge the following
obligations. B19 gives the candidate cases for its fresh-tree grammar.
B10, B12–B14, B17 and B19 identify the first missing premises for
extensions beyond that grammar.

- **N1: Outline sites.** For each new site of an outline, such as a
  collection in a list, in a handle outcome or in a Promise below a
  container: the job, the running unit, the value of `modelRoot` at
  the outline, and whether the enclosing frame makes a lookup after
  it. B16 gives these facts only at S1–S4.
- **N2: Promise sites.** For a Promise at a nested slot or in a list:
  the creator, the job and the queue order of its task, its dedupe
  entry against a path entry, and the readiness of its own group.
- **N3: Uses.** Each new marker, mapper or position must become a row
  of the table of B15, with U1–U4 shown for it. For a list that holds
  a collection, the inner list row must precede the outer list row,
  and the outer list group must count the blocked inner list once.
- **N4: Positions.** A slot with an empty key, the key `__proto__`, a
  colon, or a parent whose index 0 can be the element tag needs its
  own case of 2083.
- **N5: Entries.** Entries other than Blobs and admitted collections
  need a charge statement and the LLP 0117 same-row alias rules
  (B12, B13).
- **N6: Rank and cycles.** The composed groups must form a finite DAG,
  and no listener may be added to a chunk during its own parse, so
  that the cycle steps of 1232 and 785 do not run.
- **N7: Group composition.** Each new position must be classed as a
  nested slot in its holder group or as an independent chunk, with its
  contribution to the count of its holder.

B19 explains a proposed induction over these obligations.

### B19: Recursive fresh trees

Prose-only. This section explains a proposed structural induction for the
obligations N1–N7 of B18 for one grammar. A **fresh tree** is a value
`V` of this grammar:

`V ::= s | β | {k1: V1, …, kn: Vn} | [V1, …, Vn] | Map⟨(c1, V1), …, (cn, Vn)⟩ | Set⟨V1, …, Vn⟩ | Promise⟨W⟩`

with `n ≥ 0`, where `W` is a `V` that is not of the form
`Promise⟨…⟩`. Here `s` is a **short scalar**, a value of the scalar
key domain of B13 item 2: a string of fewer than 1024 UTF-16 units,
`null`, a boolean, or a finite number other than negative zero. `β` is
a Blob, `{…}` is a record and `[…]` a dense array as in B12, `Map⟨…⟩`
is a native Map with the entries `(ci, Vi)` in insertion order,
`Set⟨…⟩` is a native Set with the members `Vi` in insertion order, and
`Promise⟨W⟩` is a native Promise that fulfills with `W`. Each `ci` is a
short scalar used as a Map key. A **node** is a Blob, a record, an
array, a Map, a Set or a Promise of the tree. A short scalar is not a
node: it has no identity in the walk. With `n = 0` a record, an array,
a Map or a Set is **empty**. A tree need not hold a Blob. Let `MRF` be
`MRP` with these additions:

1. **Tree fields.** Any finite number of new own fields of `R`. Each
   holds a fresh tree. The new keys satisfy B1 item 1.
2. **Records and arrays.** Each satisfies items 2, 3 and 5 of B12. So
   an array has no own property other than its indices and `length`.
3. **Collections.** Each Map and Set satisfies item 4 of B13. Each Map
   has `n ≥ 0` entries, and each key is a short scalar. Each Set has
   `n ≥ 0` members, and each member is a node or a short scalar. So no
   key is a node. The scalar members of a Set are distinct by
   SameValueZero, as in every native Set, and they are distinct by
   value, because negative zero and NaN are not short scalars.
4. **Promises.** Each Promise is an exact native Promise of the request
   realm with the premises of B1 item 1: not a Proxy, not an instance
   of a subclass, the unmodified `Promise.prototype` as its prototype,
   no own property before its discovery and unmodified built-ins. So
   the walk takes the default arm and runs no authored code at the
   Promise. It fulfills. It does not reject. Its fulfillment value is
   the value `W` of the grammar, a short scalar or a node, and `W` is
   not a Promise. This is a premise of the class. This LLP cites no
   source for the assimilation of a thenable by a native Promise.
   The induction takes the eventual `W` as input and uses B8 for
   fulfillment and retry. It gives no bound on when `W` is available.
5. **Leaves.** Each Blob satisfies B1 items 2, 4 and 5. Each short
   scalar is an ordinary leaf of LLP 0107, with no taint registration
   (LLP 0107 boundary contract). On the server, `Object.prototype` and
   the global `Date` are unmodified built-ins, as in LLP 0156 B10
   item 1, and so are the global `Number` and its `isFinite` function.
   `serializeNumber` calls `Number.isFinite` for each number, finite or
   not (4061), so the step of a finite-number leaf needs this premise.
   In ECMAScript the global `Number` and `Number.isFinite` are
   writable, so the language does not fix them.
6. **Identity.** Each value of item 1 has no shared node. Each node
   occurs once in the input, at one position: a field of `R`, a
   record key, an array index, a Map value, a Set member or the
   result of one Promise. No node is reachable from another field,
   another tree, the base input, an outcome of a handle or a key. No
   authored code changes a node after the request starts. So each node
   is fresh, singly held and on no cycle.
7. **Ledger flag.** B1 item 6 holds.

Each new field of `MR`, `MRN`, `MRC`, `MRT` and `MRP` is a fresh tree
that satisfies items 1–7. The premise on `Number` of item 5 is in B13
item 4 for the number keys of `MRC`, `MRT` and `MRP`. The new fields
of `MR` and `MRN` hold no number, so their results do not read
`Number`. So `MRF` contains these classes under the premise of item 5,
and this section includes them as cases of the proposed induction.

**Chunk nodes and holders.** A Blob, a Map, a Set and a Promise are
**chunk nodes**. A Blob has its Blob task `b`, a Map or Set its list
task `L`, and a Promise its Promise task `q`. Each task has its own ID,
pending unit and row. A record, an array and a Map pair are **inline**.
They have no task, ID, pending unit or row. A short scalar is also
inline: it is in the row of the task that holds its position, by the
same rules as a node at that position. The **holder** `h(n)` of a node
`n` is the task whose row holds `n` inline or holds the marker of `n`:

- the root task 0, if the path from `R` to `n` passes through no chunk
  node other than `n`;
- the task `L` of the nearest chunk node above `n`, if that node is a
  Map or a Set;
- the task `q` of the nearest chunk node above `n`, if that node is a
  Promise.

The **holder job** of `n` is the frame whose walk visits `n`: the root
job for holder 0, the retry of `q` for holder `q`, and the retry of
`L` for holder `L`. A position is a **nested slot** if it is inline in
the row of its holder, and an **independent chunk** if it is a chunk
node. This is the class of N7.

**Server: four walks.** Each new node and each short scalar is
visited by one walk of one of these kinds. The only exception is the
result of a Promise: W4
visits it first, and a record or array result is visited again at the
start of W2, as its own-root hit. Each task of the new work has a
`null` key path and a false implicit slot: the root task by B2, each
list task by `outlineModel`, and each Promise task by copying the
context of the walking task (1680).

- **W1: the root walk.** It visits the fields of `R` after the own-root
  hit of `R` (B2).
- **W2: the second walk of a retry of `q`.** It visits a record or
  array result `W` from the holder `{'': W}`, after the own-root hit of
  `W` (B12).
- **W3: the walk of a list.** In the retry of `L` it visits the list
  `E` after the second own-root hit of `E` (B13).
- **W4: the first render of a retry of `q`.** It visits only the result
  `W`, from the shared empty root with the empty key.

**Walk lemma.** Take a visit of a node `n` or a short scalar `s` by a
walk of kind W1–W3, with a parent `c` and a slot key `k`. Here `c` is
`R`, a record or array of the tree, a list `E` or a pair. Then
`modelRoot` is `null` at the visit, and the visit takes one of these
steps:

- **Record or array.** `n` is fresh, so the lookup misses (4998). The
  walk writes the path entry of `n` below `c` (5059), because `k` has
  no colon and `c` has an entry. `n` returns itself (2656, 5202), and
  the walk visits its children. An empty record or array has no
  child. Nothing is reserved.
- **Blob.** A miss, a path entry and `serializeBlob` (4496), as in B2.
  The Blob task is made in the holder job.
- **Map or Set.** A miss, a path entry, the Map or Set branch (5098,
  5101) and the outline of B16 item 1. The list task `L` is made in
  the holder job. Its retry is a nested frame that runs one walk of
  kind W3 on `E`. The walk returns `$Q` or `$W` with the hex ID `L`.
  An empty Map or Set takes the same steps: `Array.from` gives the
  empty list `E`, and `serializeMap` and `serializeSet` outline it with
  no test of its length (4346, 4371). The walk of `E` takes its two
  own-root hits and visits no element, and the row at `L` is `[]`.
- **Short scalar.** `s` is not an object, so the walk makes no lookup,
  writes no path entry and reads no `modelRoot`. `null` returns at
  once
  (`Source packages/react-server/src/ReactFlightServer.js:4760@f732f2ad70f3`).
  A boolean returns itself
  (`Source packages/react-server/src/ReactFlightServer.js:5274@f732f2ad70f3`).
  A finite number other than negative zero takes the number branch
  (`Source packages/react-server/src/ReactFlightServer.js:5278@f732f2ad70f3`),
  and `serializeNumber` calls the unmodified `Number.isFinite` (item 5)
  and returns the number
  (`Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`).
  A string adds its length to the row size, which the walk reads only
  to defer an element or a lazy value
  (`Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4894@f732f2ad70f3`).
  If it ends with `Z`, the walk tests whether `c[k]` is a Date. `c[k]`
  is an own data field that holds the string, and `Date` is unmodified
  (item 5), so the test is false and runs no authored code
  (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`).
  The string has fewer than 1024 units, so it takes no text row
  (5265). It returns the string with a leading `$` escaped (4576).
  Nothing is reserved: no task, ID, pending unit or row.
- **Promise.** `n` has a `then` function, so the walk takes the
  thenable arm
  (`Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`)
  before the object lookup arm (5038) and the path-entry branch
  (5059). `n` is fresh, so it has no entry, and the arm reads no
  `modelRoot`. `serializeThenable` takes the default arm (1807). It
  creates `q` in the holder job, with the entry of `n` at `q` (3490),
  and the arm then sets the entry of `n` to the Promise reference
  (`Source packages/react-server/src/ReactFlightServer.js:5034@f732f2ad70f3`).
  The walk returns `$@` with the hex ID `q`. `n` gets no path entry.

Take the visit of the result `W` by a walk of kind W4. `modelRoot` is
`W` (7754). If `W` is a node, it has no entry: the entry at `q` is the
entry of the Promise (3490), and `W` is fresh. The empty root has no
entry, so the walk writes no path entry. Then:

- **`W` is a Blob.** The steps of B2 for a Promise result. The render
  returns the marker, and the row at `q` is its JSON string (7813).
- **`W` is a record or an array.** The render returns `W` and visits
  no field. The retry writes the by-value entry of `W` at `q` (7800) and
  runs one walk of kind W2 (B12). For an empty `W` that walk takes the
  own-root hit and visits no field, and the row at `q` is `{}` or
  `[]`.
- **`W` is a Map or a Set.** Site S4 of B16. The render returns the
  marker, and the row at `q` is its JSON string, with no second walk
  (7778, 7813). An empty `W` takes the same steps with the row `[]`
  at `L`.
- **`W` is a short scalar.** The render takes the scalar step of the
  walk lemma with the empty root as `c` and the empty key as `k`. The
  empty root is a plain object of the server module with no own field,
  and `Object.prototype` is unmodified (item 5), so for a string that
  ends with `Z` the Date test reads `undefined` and is false (5250).
  The retry sets `modelRoot` to the rendered scalar (7778). That value
  is not an object, so the retry writes no entry, makes no second walk
  and queues the row at `q` with `stringify` of that value (7800,
  7813). Each kind is checked on its own:
  - a string: the render returns it with a leading `$` escaped, and
    the row is a JSON string, so it starts with `"`;
  - a finite number other than negative zero: the render returns the
    number, and the row is a JSON number, so it starts with a digit or
    `-`;
  - a boolean: the row is `true` or `false`;
  - `null`: `modelRoot` is `null` from 7754, the render returns `null`
    at once (4760), and the row is `null`.

  No row starts with a tag byte. The client takes a tag only for the
  length tags, which are uppercase letters and `o`, `b`, `s`, `l`, `g`
  and `m`, and for `A` to `Z`, `#`, `r` and `x`
  (`Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`).
  `"`, a digit, `-`, `t`, `f` and `n` are none of these. So each such
  row is an untagged model row at `q`. A scalar left in `modelRoot`
  has no effect, because a walk compares `modelRoot` only with an
  object at a hit (B4 item 3), as for the marker of S4.
- **`W` is a Promise.** Excluded by item 4.

`W` is never `undefined` or a string of 1024 or more units. These are
outside the short scalar domain. The render of `undefined` returns the
`$undefined` marker (5283, 4079), and the render of a long string reserves a
text row (4332). Neither case is proved here.

The proposed induction uses the height of the frame nesting, which
is finite for each tree. A walk of kind W3 starts with `null` after its
second own-root hit. The inductive premise would preserve `null` across
each nested frame exit, and the scalar and empty-container cases leave
`modelRoot` unchanged. Item 6 is the identity premise for the proposed
one-visit rule, with the Promise result cases above as exceptions.

**N1: every outline site.** An outline runs at each visit of a Map or
a Set. The visit is in a walk of kind W1, W2 or W3, or it is the
first render W4. The facts of N1 at each site are these:

| Walk at the visit | Job | Running unit | `modelRoot` at the outline | Lookup after the frame |
|---|---|---|---|---|
| W1 | root job | root unit | `null` | misses only |
| W2 | retry of `q` | unit of `q` | `null` | misses only |
| W3 | retry of the enclosing list, nested in its job | unit of that list | `null` | misses only |
| W4 | retry of `q` | unit of `q` | the collection | none |

S1 and S2 of B16 are the row W1, S3 is the row W2 for a Promise held
directly by a root field, and S4 is the row W4. The row W3 and the
rows W2 and W4 for a Promise at any other position are the new sites.
The proposed transfer of B16 at the new sites uses the same source cases: the
frame is synchronous, the creators are those below, the frame queues
the row at `L` and ends with `null`, and the row at `L` precedes the
holder row. A walk reads `modelRoot` only at a hit (B4 item 3). The
hits of the new work are only the own roots of tasks: the top of a
record or array result in W2, and the two own-root hits of each `E`
and of the task array of each Blob retry. The task array has its
by-value entry from its creation, so the first render and the second
walk of the Blob retry each hit it, as for `E`. Each such hit is at
the start of its walk, before any outline of that walk. So no lookup after a frame reads
`modelRoot`, and at W4 no lookup runs between the frame and the write
of 7778. A later hit of the root walk in the base input reads `null`,
as without the outline (B14).

**Creators.** Each task is created in the holder job of its node, so
its creator is the unit of its holder (3482, 1189):

| Task | Holder | Creator |
|---|---|---|
| `b`, `L` or `q` of a node with holder 0 | root task | root unit |
| `b`, `L` or `q` of a node with holder `q′` | Promise task `q′` | unit of `q′` |
| `b`, `L` or `q` of a node with holder `L′` | list task `L′` | unit of `L′` |

Each retry sets `currentUnit` and the async store to its own unit and
restores both on exit (7713). A nested frame of a list restores the
unit of the enclosing walk. So each creator is a unit of this request.

**N2: Promise sites.** A Promise at any position of the grammar takes
the Promise step of the walk lemma. Its creator is the unit of its
holder. Its dedupe entry is the Promise reference, and it has no path
entry, because the thenable arm returns before the path-entry branch.
The value reaction and the ping are those of B2, so the retry of `q`
runs in a work batch after the holder job ends. Its group is the
Promise group below.

**Dedupe isolation in both directions.** The new keys are each node
with its path entry or its Promise reference, each record or array
result with its by-value entry at its `q`, each list `E` with its
entry at `L`, each pair with its path entry below `E`, the task arrays
and the windows. A Map or Set result has no entry, and a short scalar
has none. By item 6 each walk
of the new work visits only the nodes of its own tree, its own lists
and its own task arrays, once each. So each lookup misses, except the
own-root hits above, and these read only entries that the same task
wrote. No path entry is read, and no path reference is written. The
walks of the base input, of the handles and of the other fields reach
no new node. The IDs `b`, `L` and `q` are fresh (B5). These are
the cases for the proposed isolation extension of B4.

**Tokens, IDs and debt.** Each node is visited once, so each chunk
node reserves once: a Blob its task and, in its retry, the
definitions of B5; a Map or Set its list task, which is its one
collection token of LLP 0134 B8, also when it is empty; a Promise its
Promise task. Inline nodes, also empty ones, lists, pairs and short
scalars reserve nothing. A short scalar is in none of the sets `P`,
`B` and `L` of the LLP 0107 charge table: a string of it has fewer
than 1024 units and takes no long-text branch (5265). The proposed
accounting uses

`AR = A0 + nP + nC + Σβ (1 + mβ + hβ)`

with `nP` the number of all Promises, `nC` the number of all
Maps and Sets, and the sum over all Blobs of all new fields. The
lifetime pending count of B5 adds `nP + nC + Σβ (1 + 2(mβ + hβ))`.
Each row is queued in the job that makes its task or in the retry of
its task, so at each job boundary its unit is in a debt term of
LLP 0158 B5 until a flush writes it. Each Blob task and each Promise
task holds one unit until its retry, so the response does not close
while a Blob is read or a Promise is pending.

**Publication partial order.** The regular queue satisfies these
facts and no others that the explanation uses:

- **P1: list before holder.** Let `n` be a Map or Set node with the
  list task `L`. The row at `L` is queued inside the frame of its
  outline, before the walk of the holder job ends. The holder row is
  queued after that walk. A holder row with an object model is the row
  at 0, at a list, or at `q` with a record or array result. It is
  queued through `emitChunk`, then `resolveModel` from `{'': value}`,
  then `emitModelChunk`
  (`Source packages/react-server/src/ReactFlightServer.js:7812@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7685@f732f2ad70f3`,
  6208). A row at `q` with a string model, the marker of a whole
  result, is queued through 7813 and 6208. So the row at `L` precedes
  the row of `h(n)`. For a list in a list, the inner row precedes the
  outer row. The rows of nested lists are queued in post-order of the
  tree.
- **P2: holder before Promise.** Let `n` be a Promise node with the
  task `q`. The row of `h(n)` is queued in the holder job. The retry of
  `q` runs in a later work batch (N2). So the row of `h(n)` precedes
  the row at `q` and every row that the retry of `q` queues.
- **P3: holder before Blob block.** The holder job makes the Blob task,
  so by O2 of LLP 0158 B3 the input block of `β` follows the holder
  row.

The blocks of different Blobs and the retries of different Promises
have any order that O1–O4 allow, and two retries can share one batch.
This LLP does not claim that each such order is realizable.

**N3: uses.** A **use** is a marker `$B`, `$Q` or `$W` in the row of a
holder `H` (0, `q` or `L`). A `$@` marker is not a use: it returns the
Promise chunk and adds no dependency and no listener (3082). the proposed B15 transfer uses these readings:

- **Positions.** An ordinary slot at any depth of the inline nodes of
  the row: a field of `R`, a record key, an array index, a Set member
  index or index 1 of a Map pair. The empty key, for a Blob, Map or
  Set result of a Promise at any position.
- **U1.** Chunk 0 and each chunk `q` are parsed once, in the fill or at
  the first `then`. Each chunk `L` is named only in the row of its
  holder, so it is parsed once, nested in the parse of that holder.
- **U2.** Each ID occurs at one position of one row, the row of its
  holder. No row names its own holder. So no row adds a listener to
  `H` during its parse.
- **U3.** For a target `b`, the state of B15 U3. For a target `L`, the
  row at `L` precedes the row of `H` by P1, and delivery is FIFO, so
  chunk `L` is a recipe at the parse of `H`, never absent or pending.
- **U4.** A model at `b` completes with no dependency (2902). The parse
  of `L` would itself be a holder parse with uses satisfying U1–U4.
  The proposed induction uses the height of the list nesting.

**Client: short scalars and empty containers.** `reviveModel` keeps a
short scalar at its slot. A string that starts with `$` goes to
`parseModelString`, which removes the escape and returns the string
with no reference and no dependency. Every other short scalar returns
itself (6515,
`Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`).
No short scalar revives to `undefined`, so no field is deleted. An
empty record or array revives to itself and has no child. The row at
`L` of an empty Map or Set is `[]`. Its nested parse ends with no
dependency, so the use is inline (B15 claim 1), and the mapper makes
`new Map([])` or `new Set([])` (2891, 2898). A row at `q` with a short
scalar result is parsed in the fill or at the first `then`, as every
row at `q`. Its parse creates no handler, so chunk `q` completes in
that parse with the decoded scalar.

**Group lemma.** For each holder `H`, at the end of its parse:

- each Blob use of the row of `H` whose model at `b` is missing at
  that parse adds one dependency;
- each list use of the row of `H` whose parse ends with a dependency
  adds one dependency (B15 claim 3);
- each `$@`, each inline node and each short scalar adds none;
- the root adds its base dependencies (B6), and no other holder has a
  base dependency.

The proposed induction uses the height of the list nesting and B15
cases 1–4 at each use. It would count a dependency exactly when a
Blob is missing below `L` through inline nodes or inner lists,
stopping the subtree at a Promise. A list with no Blob in that
subtree would then have no wait. The second part of N3 is the
proposed one-dependency contribution from a waiting inner list to
its outer list group, using one read of its marker.

**Release chain.** The row at a missing `b` fills its slot and removes
one dependency of its holder `L1` or of a holder 0 or `q` (B15 claim
5). If `L1` has no dependency left, `L1` is initialized and wakes its
one reference, which fills its slot in its holder `L2` and removes one
dependency there. The chain goes up through lists while each list has
no dependency left. It stops at the first holder that still has a
dependency, or at a holder 0 or `q` that completes and wakes its
listeners. Each step is a step of B15 claim 5, and the whole chain
runs in the dispatch of that one row at `b`, at a step boundary of
every controller. Each list leaves the blocked state once (2041), so
each reference in the chain is woken once.

**N4: positions.** Each slot key is a key of B1 item 1 or B12 item 2,
or a decimal index. So no slot key is empty, `__proto__` or has a
colon. Every row is revived at the empty key of its wrapper (6507).
A marker at the empty key occurs only in a row at `q` whose result is
a Blob, a Map or a Set. At every other row the empty key holds a
record, an array, a list or a short scalar. The element arm of
`fulfillReference` needs a holder value that is an element (2083).
Each holder value is a record, an array, a list, a Blob, a Map, a Set,
a short scalar or the placeholder, so the arm is not taken. Index 0 of
each parsed array holds a decoded node, a pair, a Promise chunk, the
placeholder or a short scalar. The server escapes each string that
starts with `$`
(`Source packages/react-server/src/ReactFlightServer.js:4576@f732f2ad70f3`),
so no index 0 revives to the element tag, and a string `$` at index 0
revives to the string, not to the tag (6515, 3045). An empty array has
no index 0.

**N5: entries.** Each entry of a record, an array, a Set list or a
pair is a node or a short scalar, and a Promise result is one of
these too. A node is charged by its own row of this section. A short
scalar is an LLP 0107 leaf in none of the sets `P`, `B` and `L` of the
LLP 0107 charge table, so it is charged nothing and reserves nothing,
at any position: a Map key, a Map value, a Set member, a record field,
an array index, a field of `R` or a Promise result. An empty record or
array is charged nothing. An empty Map or Set is charged its one
collection token, as a non-empty one, and LLP 0117 lets empty
collections take the same outline path. No other entry occurs, so the
charge statement of B12 and B13 is complete for `MRF`. The LLP 0117
same-row alias rules concern a second visit of an identity. A short
scalar has no identity in the walk, because the walk makes no lookup
for it, and no node has a second path (item 6). So the rules have no
case.

**N6: rank and cycles.** Add a slot edge from each parent node or
field to each child node, a list edge from each Map or Set to each
position of its list, a result edge from each Promise to its result,
and for each Blob the owner node and edges of B6. Each tree is finite
and acyclic, and no new node has an edge to a handle, another tree,
the base input or `R`. These restrictions motivate the proposed
application of LLP 0134 B8 to the finite joint graph. By U2 and because the program
does not run during a parse, no listener is added to a chunk during
its own parse. So the cycle steps of 1232 and 785 do not run.

**N7: group composition.** An inline node is a nested slot: a wait at
any depth below it goes to the group of its holder. A chunk node is an
independent chunk with its own row and parse. Its contribution to the
group of its holder is at most one: a Blob adds one if missing, a list
one if blocked, and a Promise none. A short scalar is in the row of
its holder and adds none.

**Readiness of each group.** The root group is the count of the group
lemma for holder 0, one group for all fields of `R`, as in B14. Each
Promise group is the count for its `q`. Each list group is the count
for its `L`. With a zero count a group completes in its parse. A row
with no Blob use and no list use that waits has a zero count, apart
from the base dependencies of the root: for example a row of short
scalars and empty containers, or a row at `q` with a short scalar
result. Otherwise it completes in the dispatch of the row at `b` whose release
chain removes its last dependency, or, for the root, in the dispatch of
a late writer of the base input. A Promise group exists only from the
parse of `q`, in its fill or at the first `then`. The proposed
comparison requires the completed value to remain equal when the
order of the `b` rows changes which row completes the group.

**Once-only allocation.** Each marker is read once, in the one parse
of its holder row. The proposed B15 transfer requires one allocation
per Blob, Map or Set, with no placeholder in a constructed collection. Each record and array,
also an empty one, is allocated once by the parse of its holder row. A
short scalar is a value, not an allocation. Each Promise chunk is
made once by `getChunk` for its ID (1966). Each Map and Set mapper
reads its list only after the list group has no dependency.

**Observation.** For a tree field `f`, the decoded root has `f` as an
own field. Its value is the decoded tree, defined by induction: a
short scalar decodes to the same value, by the leaf rules of
LLP 0107; a Blob decodes to a native Blob with the fixed bytes and
normalized type of `β`; a record or array to a fresh client container
with the same keys in the same order, or the same length, and the
decoded children; a Map to a fresh client Map with the same keys in
the same order and the decoded values; a Set to a fresh client Set
with the decoded members in the same order; and a Promise to a
thenable that fulfills with the decoded result. An empty container
decodes to a fresh empty container of the same kind. Each node decodes
to one allocation, in its own class of the alias partition. The
decoded node members of a Set are distinct allocations. The decoded
scalar members are the authored values, which are distinct by value
(item 3), and a scalar never equals an allocation. So no member
collapses, and the decoded Set has the same members in the same
order. Exact scalar member equality is SameValueZero in the domain of
LLP 0117. The Map keys are distinct as in B13. This composes the
observations of LLP 0128 B1, LLP 0107,
LLP 0117 B3 and LLP 0134 B1 item 5, with no new observation. The lists,
pairs, windows, placeholders and wrappers are not observed. The proposed extension of B7 uses these additions to compare completed runs.

**Effect on the handles, and service.** Each group completes only in a
row dispatch or in a call of the program. A later grant only removes
the schedules in which a call comes before it. The proposed transfer
uses this restriction to apply LLP 0156 B6, LLP 0157 B4 and LLP 0158 B6.
Assume the service of B8 for each read step, fulfillment, ping and
batch. The proposed progress argument relies on the finite task
count and B5 close accounting to target every retry and owed row.
After arrival of the missing `b` rows, it targets completion of the
lists and delivery to the root and subscribed Promise groups.

**Ledger flag.** The proposed B9 extension uses these additions in the pinned build
with the flag on and the premise of B1 item 6:

1. **Creators.** As in the table above. Each creator read writes only
   the creator field of the new unit (LLP 0156 B12, J3).
2. **Frames.** Each outline is a collection frame of LLP 0156 B12 item
   3, nested in the frame of its holder job. Each Promise found by any
   walk takes the Promise steps of that item. The reader of each Blob
   starts in the frame of its holder, and its read steps read no unit
   (LLP 0158 B9 item 3).
3. **Hits.** Each hit of the new work is an own-root hit of the task
   that runs the walk. It takes the branch of the current root, with no
   call of `recordUnitReference` (5039). A miss, a path entry and the
   thenable arm of a fresh Promise make no ledger call (4004, 5000). A
   short scalar takes no lookup and makes no ledger call.
4. **Client.** `$Q`, `$W`, `$B` and `$@` take their own cases. None is a
   ledger tag or `$y`.

The proposed bridge needs each case to preserve `J1`–`J6` of LLP 0156 B12.

**Joint root.** By item 6 each node of a tree is reached only by the
root walk, the retries of the Promises of its tree and the retries of
the lists of its tree. So each tree is part of the ordinary part of
LLP 0156 B10 item 3, with no key that another walk meets. No step
reads a row, key or controller of a handle.

**Proposed transfer.** The open B2–B9 extension targets the B7
observation with the additions of B12–B14, B17 and this section
for `MRF`, both in the pinned build with the ledger flag on and no
authored ledger use and in the ledger-off profile of LLP 0134. The
source cases above explain the N1–N7 obligations of B18.

**Beyond B19.** Each case is outside `MRF`. The second part names its
first missing premise.

- **A Promise that rejects, a thenable that is not a native Promise, a
  Promise with a `status` field, or a Promise resolved with a
  thenable.** The error path of the Promise task, the other thenable
  arms of 1807, or a cited assimilation fact for item 4.
- **`undefined` at any position, also as a Promise result.** B21
  admits it at every own slot of the trees, with the walk step of the
  `$undefined` marker (5283, 4079), the R-087 deletion of a
  plain-record field at revival (6551), and the client value of a
  chunk `q` whose result is `undefined`. An array hole stays outside
  (beyond B21).
- **A string of 1024 or more units at any position, also as a Promise
  result.** B20 admits it when it has no lone surrogate and its UTF-8
  length and the IDs are in the bounds of LLP 0107, with the slot
  token, the order of its text row against its holder row and the
  client decode under every cut.
- **Negative zero, NaN, the infinities, BigInt and the other leaves of
  LLP 0107, and Dates.** The walk step of their encodings (4061) and
  their charges. This section describes the scalar step only for the
  short scalars. B22 admits negative zero, `NaN` and the infinities at
  the value positions, and B23 admits `NaN` and the infinities as Map
  keys and Set members. B24 admits BigInt values at the value
  positions, and B25 as Map keys and Set members. B26 admits fresh
  valid Dates only at the stated value positions.
- **A Blob or another node as a Map key.** An equality certificate for
  a key whose value is made after the list parse (B13).
- **A shared node, a second path or a cycle.** An alias certificate
  for a path reference into a holder that can still be blocked (B12).
  B29 admits a shared record or array whose positions all have one
  holder, with no cycle. B30 admits one with its first home in the
  root row and its other positions in Promise rows. B31 admits a
  shared Map or Set in one holder with a ready list, and B32 one with
  its first home in the root row and its other positions in Promise
  rows. B33 admits the leaves of B20–B26 in the shared records and
  arrays of B29, and B35 in the shared nodes of B34. LLP 0164 admits
  a shared Promise whose positions are all nested slots of one holder
  (`MRQ`), with no other shared node. B36 admits the shared Promises
  of LLP 0164 B12 with the shared nodes of B34 and the leaves of B35.
- **Other keys.** A key escape certificate (B12, N4).
- **A Proxy, a subclass, own properties, accessors or modified
  built-ins.** An inventory of the authored code that the walk,
  `Array.from`, the iterators or the client constructors can run.
- **A tree in a handle outcome, an iterator job, an element or a lazy
  value.** The facts of N1 at that site. In a done reaction the creator
  comes from the async store, which the pinned source does not fix
  (LLP 0156 B12 item 3).
- **Shared Blobs, failed or canceled reads, abort, and the dirty or
  stopped lanes.** As in B10.

No model run checks `MRF`.

### B20: Long-text leaves and whole long-text Promise results

Prose-only. This section widens the leaves of B19 by one kind. A
**long text** `ℓ` is a primitive string with these properties, which
are items 1–3 of LLP 0148 B1 as LLP 0149 B1 item 2 reads them for a
field:

- it has 1024 or more UTF-16 units;
- every unit sequence is a Unicode scalar value, so the string has no
  lone surrogate;
- its UTF-8 length `Lℓ` is at most `2^31 - 1`.

Any first unit is allowed, `$` included, and the string can end with
`Z`. Let `MRL` be `MRF` with these changes:

1. **Grammar.** `V ::= s | ℓ | β | {…} | […] | Map⟨…⟩ | Set⟨…⟩ | Promise⟨W⟩`,
   with the other forms as in B19. `W` is a `V` that is not a Promise,
   so `W` can be a long text. Each Map key `ci` is a short scalar or a
   long text. A long text is a **leaf**, not a node. It has no identity
   in the walk.
2. **Positions.** A long text can be at each position of B19 item 6:
   a field of `R`, a record key, an array index, a Map value, a Set
   member or the result of one Promise. It can also be a Map key. Two
   positions can hold equal strings. They are two slots, and each one
   counts.
3. **Keys and members.** The keys of each Map are distinct by
   SameValueZero, and the scalar members of each Set are distinct by
   SameValueZero, as in every native Map and Set. For two strings this
   is equality by value. So the string keys of a Map, short and long,
   are distinct by value, and so are the string members of a Set.
4. **Realm and host.** Items 1 and 4 of LLP 0149 B1: the taint
   registry has no entry, the built-ins that the walk tests are
   unmodified, and the host is one healthy Node writable in byte mode
   with the host `Buffer.byteLength` and `TextEncoder`. The Node
   config defines `byteLengthOfChunk`
   (`Source packages/react-server/src/ReactServerStreamConfigNode.js:306@f732f2ad70f3`).
   There is no tee. The allocation premise of LLP 0126 B3 covers each
   long text, each header and each decoded string.
5. **Bound.** Let `nT` be the number of slots that hold a long text,
   over all trees. The ID bound of B5 and B19 becomes
   `AT = AR + nT ≤ 2^31 - 1`. This is the admission test of LLP 0107
   with the set `L` added. Each `Lℓ` is at most `2^31 - 1`, which is
   the bound `H` of LLP 0107.

Items 1–7 of B19 hold for the nodes of `MRL` with these changes. Each
input of `MRF` is an input of `MRL` with `nT = 0`. This section adds one leaf case to the proposed induction of B19.

**Server: the long-text step.** Take a visit of a long text `ℓ` by a
walk of kind W1–W3, with a parent `c` and a slot key `k`. Here `c` is
`R`, a record or array of the tree, a list `E` or a pair, and `c[k]`
is an own data field that holds `ℓ`. `ℓ` is not an object, so the walk
makes no lookup, writes no path entry and reads no `modelRoot`. The
walk takes the string branch
(`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`):

1. The taint test finds no entry
   (`Source packages/react-server/src/ReactFlightServer.js:776@f732f2ad70f3`).
2. The walk adds `|ℓ|` to the row size. It reads the row size only to
   defer an element or a lazy value (4811, 4894). The trees hold
   neither, so the larger size changes no step.
3. If `ℓ` ends with `Z`, the walk tests whether `c[k]` is a Date.
   `c[k]` holds the string, and `Date` is unmodified (B19 item 5), so
   the test is false and runs no authored code.
4. `|ℓ| ≥ 1024` and `byteLengthOfChunk` is defined, so the walk calls
   `serializeLargeTextString` (5265). It does not reach
   `escapeStringValue`.
5. `serializeLargeTextString` adds one pending unit and reserves the
   ID `t = nextChunkId++`
   (`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`).
   `emitTextChunk` adds one pending unit for the header. The content
   chunk is `ℓ` itself, and its byte length is `Lℓ`. The header is `t`
   in lowercase hex, `:T`, `Lℓ` in lowercase hex and `,`. One call of
   `queueAtomicPair` pushes the sentinel, the header and the content
   to the regular queue. There is no tee, so no tee call runs
   (`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`,
   `Source packages/react-server/src/ReactServerStreamConfigNode.js:226@f732f2ad70f3`).
6. The walk returns `"$"` followed by `t` in lowercase hex
   (`Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).
   This reference string takes the place of `ℓ` in the row.

The step makes no task, no unit object, no dedupe entry and no creator
read. It reads no `currentUnit` and makes no ledger call. The tee pair
counter that `queueAtomicPair` advances is decremented again by the
regular loop of a flush at the sentinel of the pair (line 8162 of
`ReactFlightServer.js`). Only the tee path, `closeTeeIfComplete`,
reads it, and with no tee that path returns at once
(`Source packages/react-server/src/ReactFlightServer.js:1020@f732f2ad70f3`).
So the counter changes no step of this request.

Take the visit of a long-text result `W = ℓ` of a Promise task `q` by
the first render W4. The render takes the same steps with the empty
root as `c` and the empty key as `k`. For a string that ends with `Z`
the Date test reads `undefined` (B19, W4) and is false. The render
returns the reference string `"$t"`. The retry sets `modelRoot` to that
string (7778). It is not an object, so the retry writes no entry,
makes no second walk and queues the row at `q` with `stringify` of the
reference string (7813, 6208). The row is `q:"$t"` and LF. Its first
byte after the colon is `"`, so it is an untagged model row (B19, W4).
A string left in `modelRoot` has no effect, as for a short scalar.

The long-text step does not change `modelRoot` and makes no outline.
The proposed transfer of the walk, N1 and creator cases of B19
to `MRL` relies on this frame. The step reads only `c[k]`, the registry, the row
size, the counters and the host byte length of `ℓ`.

**Exact slot token.** The slot of `ℓ` is a key of the set `L` of the
LLP 0107 charge table: a field or index slot of a container, or the
result slot of a Promise. The containers here are `R`, the records and
arrays of the tree, the list `E` of each Map or Set and each pair of
a Map list. So a Map key is index 0 of its pair, a Map value is index 1
of its pair, and a Set member is an index of `E`. Each slot is visited
once: by B19 item 6 each container is walked once, and its walk visits
each child slot once. The result slot of `q` is visited once, by W4,
because a string result has no second walk. The proposed slot accounting charges one token per long-text slot
and assigns two IDs to equal strings at two slots. With B19 it uses

`AT = A0 + nP + nC + Σβ (1 + mβ + hβ) + nT`,

and the lifetime pending count adds `2 nT` to the count of B19: two
units for each pair.

**IDs within a job.** Each job is synchronous. In one job the IDs that
it reserves are consecutive, in the order of its reservations, because
every reservation advances the one request counter (B5). In a walk this
order is the visit order. A list frame is nested in its visit:
`outlineModel` makes the list task, which reserves `L`, before the
retry of `L` walks `E` (4216, 4226). So the IDs of the long texts of
`E` follow `L` and precede the IDs that the outer walk reserves after
the frame. A Blob and a Promise reserve `b` and `q` at their visits.
The definitions of a Blob are reserved in its retry, and the long text
of a Promise result in the retry of `q`, both in later jobs. No argument
step uses which ID a role gets (B5). The steps use only that each ID is
fresh, that the IDs are distinct, and the bound `AT`.

**Debt.** The two units of a pair are in the first debt term of
LLP 0158 B5, the units of the queued rows that no flush has written
yet, from the push of the pair to the flush that writes it. The
regular loop debits both units at the sentinel
(`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`,
lines 8154–8172). The proposed conservation relation equates
`pendingChunks` with the sum of the debt terms at each job boundary.
Its close argument uses the zero test at flush end (8211) to require
all pairs written before close.

**P4: text pair before holder.** Extend the holder of B19 to slots.
The holder of a slot is the root task 0, if the path from `R` to the
slot passes through no chunk node; otherwise the task of the nearest
chunk node above the slot. So the holder of the result slot of `q` is
`q`. The pair of a long text is pushed in the walk of the holder job
that visits its slot:

- holder 0: in the root walk, before the root row, which is queued
  after the walk (7812, 7685, 6208);
- holder `L`: in the walk of `E` in the retry of `L`, before the row at
  `L`, which is queued after that walk;
- holder `q` with a record or array result: in the walk W2, before the
  row at `q`;
- holder `q` with a long-text result: in W4, before the row at `q`
  (7813).

The proposed order puts the pair before its holder row in the same
job. Its extension through nested outline frames uses P1: a pair of a slot of an inner list `L2` precedes the
row at `L2`, which precedes the row of the outer list and then the
row of its holder. In one job the regular queue holds the pairs at the
visits of their slots and each list row at the end of its frame, which
is the post-order of the frames. The reference `"$t"` occurs once, at
the slot of `ℓ` in the row of its holder. The proposed order requires the pair to precede each row that names `t`.

**The pair under cuts.** On the server the regular loop writes a pair
in one step: at the sentinel it writes the header and then the
content, and it tests backpressure only after the content (8148,
lines 8154–8180). So a flush cut falls before the sentinel or after the
content, never inside the pair. `Lℓ ≥ 1024`, so a pair is never an
empty length row, and the empty-row case of B5 does not arise for it.
Import, hint, ledger and error entries are written in other phases of
a flush and are single chunks. Debug entries are also written in their
own phase, before the regular loop. In development with no debug
destination that phase writes its own atomic pairs, each in one step
in the same way
(`Source packages/react-server/src/ReactFlightServer.js:8107@f732f2ad70f3`,
lines 8107–8131). So no entry of another phase enters the bytes
between the header and the content of a regular pair
(LLP 0135 B4). The proposed cut correspondence uses the regular FIFO of LLP 0135
B5. It needs the header adjacent to the `Lℓ` bytes and the pair
before its holder row. The
Node writer copies a string of at most 1365 units into its view with
`encodeInto`, which splits no scalar value, and writes a longer string
to the writable as it is, which the host encodes as UTF-8 (item 4)
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:62@f732f2ad70f3`).
So the content bytes are the UTF-8 bytes of `ℓ`, `Lℓ` of them.

The proposed client framing correspondence compares the rows
across FIFO byte partitions. The
row state reads the hex ID up to the colon, the tag `T`, which is a
length tag, and the hex length up to the comma. It then reads exactly
`Lℓ` bytes
(`Source packages/react-client/src/ReactFlightClient.js:6209@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`).
The client reads the ID and the length as hex with 32-bit shifts, and
both are at most `2^31 - 1` (item 5). When the row continues in
a later slice, the client keeps a view of the rest of the current
slice
(`Source packages/react-client/src/ReactFlightClient.js:6339@f732f2ad70f3`).
At the end of the row it decodes the kept views and the last view in
order with the stream decoder of the response
(`Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`).
The decoder joins a scalar value that a cut splits between slices
(LLP 0126 B3, LLP 0148 B7). Under the full, stable in-order byte
delivery of LLP 0126 B3 the views do not change before this decode.
This is the same read that every newline row of the class takes. So
the decoded row is `ℓ`, by the second property of a long text. The
text is never parsed as JSON, so a leading `$` needs no escape.

The row goes to `resolveText` for `t`
(`Source packages/react-client/src/ReactFlightClient.js:6022@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`).
Only the row of the holder names `t`, and it comes later. So no chunk
exists at `t`, and `resolveText` makes chunk `t` `INITIALIZED` with
`ℓ` and a `null` reason
(`Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`).
The proposed readiness correspondence uses this source case to
require installation before the first reader, extending the rules
described by LLP 0161 B1 and B13.

**Client: the text use.** The marker `"$t"` is read in the one parse
of its holder row (U1 of B19). `reviveModel` sees a leading `$` and
calls `parseModelString` (6515, 3045). The second character is a hex
digit, and the switch has no case for `0`–`9` or `a`–`f` (LLP 0151
B2). So the string is a reference
(`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`).
`getOutlinedModel` reads `t` as hex and finds chunk `t` `INITIALIZED`
with an empty path, and `createModel` returns `ℓ`
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
No handler is made, no dependency is added and no listener is added
to any chunk. The value is a string, not `undefined`, so a record
field keeps it. At an index of an array, a list or a pair the slot
gets `ℓ`. After the elements of an array are revived, the client tests
whether index 0 is the element tag
(`Source packages/react-client/src/ReactFlightClient.js:6535@f732f2ad70f3`).
A string is not that tag, so a long text at index 0, such as a Map
key, does not make the array an element tuple. A row at `q` with a
long-text result is parsed in the fill or at the first `then`, as
every row at `q`. Its parse makes no handler, so chunk `q` completes
in that parse with `ℓ`.

**N1–N7 for `MRL`.** The proposed transfer of B18 and B19 uses
these readings for the long-text slots:

- **N1.** The long-text step makes no outline, so the sites and the
  table of N1 are those of B19.
- **N2.** A long text is not a Promise. The long-text result of a
  Promise is reserved in the retry of `q`, after the holder job ends
  (P2).
- **N3.** `"$t"` is not a use in the sense of B15: it adds no
  dependency and no listener, as `$@`. Chunk `t` is read once, in the
  one parse of the holder, and it is never parsed. Transferring the B19 use cases would require
  U1–U4 with this marker added.
- **N4.** The slot keys are those of B19. A reference `"$t"` is at the
  empty key only in a row at `q` whose result is a long text, and it
  revives to a string. Each holder value is still a record, an array,
  a list, a Blob, a Map, a Set, a short scalar, a long text or the
  placeholder, so the element arm of `fulfillReference` is not taken
  (2083). No index 0 revives to the element tag.
- **N5.** A long text is charged its one slot token of the set `L` and
  reserves nothing else. It has no identity in the walk, so the
  LLP 0117 same-row alias rules have no case for it.
- **N6.** A long text adds no node, no edge and no listener. So the
  joint graph of B19 and the rank induction of LLP 0134 B8 do not
  change, and the cycle steps of 1232 and 785 do not run.
- **N7.** A long-text slot is inline in the row of its holder. Its
  marker reads an `INITIALIZED` definition, so it adds no dependency
  to the group of its holder.

**Groups and readiness.** The proposed B19 transfer adds the
`"$t"` marker with no dependency. It requires P4, FIFO delivery
and the framing correspondence to find `t` initialized at each
holder parse across the admitted partitions and cuts. The proposed
comparison then uses the same counts for the root, list and Promise
groups with the same Blob and list uses. A row whose slots hold only short
scalars, long texts and empty containers has a zero count, apart from
the base dependencies of the root. A row at `q` with a long-text
result completes in its parse.

**Once-only reads and EOF.** Each chunk `t` is made once, by its row,
and read once, by its holder parse. A string is a value, not an
allocation, so B15 claim 7 and the once-only allocation of B19 do not
change. At EOF each chunk `t` is `INITIALIZED` with a `null` reason.
The EOF sweep acts only on a `PENDING` chunk, on a `PENDING_WEAK`
chunk when the flag of weak thenables is on, and on an `INITIALIZED`
chunk with a reason
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1553@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1557@f732f2ad70f3`).
So it changes no chunk `t`. A parse after EOF, of a `q` at a late
`then`, finds chunk `t`, because its pair precedes the row at `q`.

**Observation.** A long text decodes to the same string, by the leaf
rule of LLP 0107 for text and LLP 0148 B7. Equal strings at two slots
decode to equal strings with two IDs, and strings compare by value. A
string never equals an allocation. So the members of each decoded Set
are distinct, with the authored members in the same order: the string
members are distinct by value (item 3), and the node members are
distinct allocations (B19). The keys of each decoded Map are the
authored keys, distinct by value, in the same order. Each key is fixed
when `createMap` runs, because chunk `t` is `INITIALIZED` before the
list parse (P4). A string key needs no equality certificate, unlike a
node key (B13). The proposed `MRL` comparison adds this leaf rule to the B19
observation.

**Ledger flag.** The proposed transfer uses the flag cases of B9
and B19. The
long-text step makes no ledger call and reads no unit (above). On the
client the `T` row and the reference `"$t"` take no ledger case: `T` is
not a ledger tag, and `$` followed by a hex digit is not `$y`
(LLP 0148 B2 item 9, LLP 0151 B2). The proposed extension needs preservation of `J1`–`J6` of
LLP 0156 B12.

**Isolation, service and the handles.** A string gets no dedupe entry
and reads none. The proposed B19 isolation transfer uses the absence of a new key,
and no walk of the base input, a handle or another field reads a
long-text slot. The IDs `t` are fresh (bound `AT`). A pair has no task,
so it needs no service other than a flush, and the service of B8 and
B19 writes every pair before close (debt above). The projection of B5
removes every pair, because each pair is at a new ID. That projection is the premise for the proposed transfer of
LLP 0156 B6, LLP 0157 B4 and LLP 0158 B6.

**Proposed transfer.** The open B2–B9 extension for `MRL` targets the
B7 observation and the additions of
B12–B14, B17, B19 and this section. It covers the pinned flag-on build without authored
ledger use and the ledger-off profile of LLP 0134. The source cases
above describe the N1–N7 obligations of B18.

**Beyond B20.** Each case is outside `MRL`. The second part names its
first missing premise.

- **A long string with a lone surrogate.** A decode fact for a content
  chunk whose string is not all Unicode scalar values.
- **A long string above the bounds of item 5.** The admission test of
  LLP 0107.
- **The other leaves of LLP 0107, Dates, Blob or node keys, shared
  nodes, other keys, authored code, trees in handle outcomes and the
  other cases beyond B19.** As in the list beyond B19. B21 admits
  `undefined`, B22 the special numbers at the value positions, and B23
  `NaN` and the infinities as Map keys and Set members.

Other LLPs describe the hint and decoded convergence obligations for `MRL`. General composition remains open. LLP 0156 B17 (`MRLH`)
reads the hint inventory of its B16 for `MRL`: the text pairs are the
same in the runs with and without hints, and no hint row falls inside
a pair. LLP 0161 B13 reads its B1–B11 for `MRL`, with the plain `$`
readiness edges of this section. LLP 0162 B26 puts the inputs of `MRL`
in its set `D` and carries `MRLH` to the final tree for the container.

No model run checks `MRL`.

### B21: `undefined` at the positions of fresh trees

Prose-only. This section widens the leaves of B20 by one more kind:
the value `undefined`. It is a source explanation, in the pinned
production build, for every finite number of `undefined` slots. Let
`MRU` be `MRL` with these changes:

1. **Grammar.** `V ::= s | ℓ | undefined | β | {…} | […] | Map⟨…⟩ | Set⟨…⟩ | Promise⟨W⟩`,
   with the other forms as in B20. `W` is a `V` that is not a Promise,
   so `W` can be `undefined`. Each Map key `ci` is a short scalar, a
   long text or `undefined`. `undefined` is a **leaf**, not a node. It
   has no identity in the walk.
2. **Positions.** `undefined` can be at each position of B20 item 2:
   a field of `R`, the value at a record key, an array index, a Map
   value, a Set member, a Map key or the result of one Promise. A tree
   field of item 1 of B19 can hold `undefined` itself.
3. **Own slots.** Each such position is an own data slot, as B12
   items 2 and 3 and B19 item 2 require: an own enumerable data field
   with a string key of a record, an own data element of an array,
   index 0 or 1 of a pair of a Map list, an index of a Set list, or the
   result slot of a Promise. An array **hole**, an index below the
   length with no own element, is not a position of `MRU`.
4. **Keys and members.** The keys of each Map and the members of each
   Set are distinct by SameValueZero, as in every native Map and Set.
   `undefined` is SameValueZero to `undefined` only. So a Map has at
   most one `undefined` key and a Set at most one `undefined` member.

Items 1–7 of B19 and items 3–5 of B20 hold for the nodes and long
texts of `MRU`. Each input of `MRL` is an input of `MRU` with no
`undefined` slot. This section adds one leaf case to the proposed induction of B19
and B20.

**Server: the `undefined` step.** Take a visit of a slot that holds
`undefined` by a walk of kind W1–W3, with a parent `c` and a slot key
`k`. `resolveModel` reaches the slot from the own-field loop of a
record or from the index loop of an array, a list `E` or a pair
(`Source packages/react-server/src/ReactFlightServer.js:3657@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`).
The value is not an object, so it has no `toJSON` test, and there is
no tee. `renderModel` adds the length of `k` to the row size, as for
every slot. `renderModelDestructive` sets the task model to
`undefined`
(`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`).
The value is not the element symbol and not `null`, and `typeof`
gives none of `object`, `string`, `boolean` and `number`. So the walk
takes the `undefined` branch and returns `$undefined`
(`Source packages/react-server/src/ReactFlightServer.js:5283@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4079@f732f2ad70f3`).
`resolveModel` gets a string and stores it at `k` in its copy. The
record copy keeps the key: the server does not delete it. So the row
of the holder has `"$undefined"` at the slot.

The step makes no lookup, writes no path entry, reads no `modelRoot`
and runs no Date test, because the Date test is in the string branch
only (5250). It runs no authored code, reads no registry, adds nothing
to the row size beyond the key, and reserves nothing: no task, ID,
pending unit, unit object, dedupe entry, row, pair or creator read. It
reads no `currentUnit` and makes no ledger call. Every visit of every
value writes the task model in the same way, short scalars included
(B19), so this write adds no new case.

Take the visit of the result `W = undefined` of a Promise task `q` by
the first render W4. The value reaction sets the task model to
`undefined` (1849), and the retry sets `modelRoot` to it (7754). The
retry calls `renderModelDestructive` directly, with the empty root as
`c` and the empty key as `k`. It takes the same branch and returns
`$undefined`. The retry sets `modelRoot` to
that string (7778). It is not an object, so the retry writes no
entry, makes no second walk and queues the row at `q` with `stringify`
of the string
(`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`,
6208). The row is `q:"$undefined"` and LF. Its
first byte after the colon is `"`, so it is an untagged model row
(B19, W4). `modelRoot` is compared only with an object at a hit
(4776, 5015, 5039, B4 item 3). So the value `undefined` at 7754 and
the string left at 7778 have no effect, as for a short scalar.

The `undefined` step does not change `modelRoot` within a walk and
makes no outline. The proposed transfer to `MRU` uses that frame for the walk, N1,
creators and B19 isolation, and leaves the B20 long-text step
outside the new cases.

**Tokens, bound and debt.** `undefined` is in none of the sets `P`,
`B` and `L` of the LLP 0107 charge table. So it is charged nothing at
any position, so the proposed accounting uses the same terms of `AT` in B20. The
lifetime pending count is that of B20. No term of the debt of
LLP 0158 B5 changes. The IDs within a job are those of B20, because
the step advances no counter.

**Publication.** The step adds no row and no pair. A row that holds
`"$undefined"` is the row of the holder of the slot, queued in the
same job and at the same place as for any other value at that slot.
The proposed publication transfer to `MRU` uses P1–P4 with the
same rows and pairs.
The row at `q` with an `undefined` result is one row at `q`, as for a
short scalar result.

**Client: revival.** The marker `"$undefined"` is read in the one
parse of its holder row (U1 of B19). `reviveModel` sees a leading `$`
and calls `parseModelString`. The second character is `u`, and that
case returns `undefined` with no chunk lookup, no handler, no
dependency and no listener
(`Source packages/react-client/src/ReactFlightClient.js:3243@f732f2ad70f3`).
The caller then acts by the kind of the parent
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`):

- **Record field.** The plain-record branch deletes the field when the
  revived value is `undefined`
  (`Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`).
  So the decoded record has no own field at that key. The deletion
  is the R-087 loss: the server tee comments
  state that the client deletes such keys
  (`Source packages/react-server/src/ReactFlightServer.js:3701@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3920@f732f2ad70f3`).
  The loop is a `for…in` over the parsed object, and the deletion
  removes only the field that it visits. So the other fields keep their
  values and their order. A field of `R` is a field of the plain
  record at row 0 and takes the same branch.
- **Array, list or pair index.** The array branch writes the revived
  value back to the index. So the index stays an own element that
  holds `undefined`, and the length does not change. This holds for an
  index of a record array, for a member index of a Set list and for
  index 0 or 1 of a Map pair.
- **Element test.** After the elements of an array are revived, the
  client tests whether index 0 is the element tag (6535). `undefined`
  is not that tag. The string `"$undefined"` is not the one-character
  string `$`, so `parseModelString` does not begin an element at key
  `0`. So an `undefined` Map key at index 0 of its pair does not make
  the pair an element tuple.
- **Empty key.** For a row at `q` with an `undefined` result,
  `parseModel` revives the root at the empty key of its wrapper (6507).
  The root is a string, so the revival returns `undefined` and deletes
  nothing.

No other value of `MRU` revives to `undefined`. A `$@` revives to its
Promise chunk, a `$Q`, `$W` or `$B` to a value or to the placeholder
`null`, a `"$t"` to its string, and a short scalar to itself (B19,
B20). So a record field that holds a Promise whose result is
`undefined` keeps the field, with the chunk as its value. The
deletion acts only at a slot whose own authored value is `undefined`.

**Client: the chunk at `q`.** A row at `q` with an `undefined` result
is parsed in the fill or at the first `then`, as every row at `q`. Its
parse makes no handler. So `completeChunkInitialization` takes the
last step, and `initializeBlockedChunk` makes chunk `q` `INITIALIZED`
with the value `undefined` and the reason `null`
(`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
The wake of its listeners passes `undefined`. A later `then` with a
resolve function calls it with `undefined`
(`Source packages/react-client/src/ReactFlightClient.js:368@f732f2ad70f3`).
So the Promise group of `q` has a zero count, and chunk `q` completes
in its parse.

**N1–N7 for `MRU`.** The proposed transfer of B18–B20 uses these
readings for the `undefined` slots:

- **N1.** The step makes no outline, so the sites and the table of N1
  are those of B19.
- **N2.** `undefined` is not a Promise. An `undefined` Promise result
  is rendered in the retry of `q`, after the holder job ends (P2).
- **N3.** `"$undefined"` is not a use in the sense of B15. It names no
  chunk, so it adds no dependency and no listener. The proposed use transfer needs U1–U4 with
  this marker added.
- **N4.** The slot keys are those of B19. `"$undefined"` is at the
  empty key only in a row at `q` whose result is `undefined`. The
  holder value of such a row is `undefined`, which is not an element.
  So the element arm of `fulfillReference` is not taken (2083). No
  index 0 revives to the element tag.
- **N5.** `undefined` is charged nothing and reserves nothing. It has
  no identity in the walk, so the LLP 0117 same-row alias rules have
  no case for it.
- **N6.** `undefined` adds no node, no edge and no listener. So the
  joint graph of B19 and the rank induction of LLP 0134 B8 do not
  change, and the cycle steps of 1232 and 785 do not run.
- **N7.** An `undefined` slot is inline in the row of its holder and
  adds no dependency to its group.

**Groups and readiness.** The proposed B19 transfer adds the
`"$undefined"` case with no dependency. So the counts of the root
group, each list group and each Promise group are those of B20 for the
same Blob and list uses. A row whose slots hold only short scalars,
long texts, `undefined` and empty containers has a zero count, apart
from the base dependencies of the root. A row at `q` with an
`undefined` result completes in its parse. A deleted record field
holds no placeholder and is never filled: only a `$B`, `$Q` or `$W`
slot waits, and a fill writes only its own slot (B15). So no release
writes a key that the revival deleted.

**Once-only reads and EOF.** `undefined` is a value, not an
allocation, so B15 claim 7 and the once-only allocation of B19 do not
change. At EOF a chunk `q` with an `undefined` result is `INITIALIZED`
with a `null` reason, so the EOF sweep does not change it (1539, 1553,
1557). The step makes no other chunk.

**Observation.** The proposed `MRU` comparison adds the LLP 0107
leaf rule for `undefined` to B19 and B20 and uses R-087 at its
record-field scope:

- **Plain-record fields.** Each record of the trees and `R` is a plain
  record: its prototype is the unmodified `Object.prototype`, and its
  fields are own enumerable data fields with string keys (B12 item 2,
  LLP 0156 B1). The decoded record is the authored record with each
  own field whose value is `undefined` removed, and with the other
  fields in the same order and with the decoded values. This is the
  projection of R-087: own enumerable string-keyed `undefined` fields
  of plain records only. The presence of such a field stays
  observable on the wire, and this section makes no claim of equal
  rows for `{}` and `{k: undefined}`.
- **Array indices.** Each decoded array has the authored length and an
  own element at each index, with `undefined` at each `undefined`
  index. No projection applies.
- **Map values, Map keys and Set members.** Each pair keeps index 0 and
  index 1, so `createMap` gets each entry with its `undefined` key or
  value, and `createSet` each `undefined` member, in iteration order
  (2891, 2898). `new Map` and `new Set` add `undefined` as a key or a
  member like any other value. By item 4 an `undefined` key or member
  is distinct from every other key or member of its collection, and a
  decoded `undefined` never equals a string, a number, a boolean,
  `null` or an allocation. So no key or member collapses, and each
  decoded Map and Set has the authored keys and members in the same
  order, with `undefined` among them. Exact key and member equality is
  SameValueZero, which for `undefined` is equality with `undefined`.
  No projection applies.
- **Promise results.** A Promise whose result is `undefined` decodes
  to a thenable that fulfills with `undefined`. No projection applies.

R-087 is applied only at plain-record fields. It is not applied to
array indices, collection lists, pairs, Map keys or values, Set
members, Promise results or the order of rows. The proposed comparison needs each completed decode of one input
to revive corresponding rows and delete the same fields, yielding
equal decoded trees directly. This
composes the observations of LLP 0107 and LLP 0112 B3, with R-087 at
plain-record fields, and LLP 0117 B3, LLP 0128 B1 and LLP 0134 B1
item 5. It adds no ruling and no observation.

**Ledger flag.** The proposed transfer uses the flag cases of B9,
B19 and B20. The step makes no ledger call and reads no unit (above). On the
client `$undefined` takes its own case `u`, which is not the ledger
case `$y`. The proposed extension needs preservation of `J1`–`J6`
of LLP 0156 B12.

**Isolation, service and the handles.** `undefined` gets no dedupe
entry and reads none. The proposed B19 isolation uses the absence
of a new key. The step adds no task and no row, so it needs no service. The
projection of B5 does not change in this source case. The proposed
transfer uses it to apply LLP 0156 B6, LLP 0157 B4 and LLP 0158 B6.

**Proposed transfer.** The open B2–B9 extension for `MRU` targets the
B7 observation, the additions of
B12–B14, B17, B19 and B20, and the observation above with R-087 at
plain-record fields only. It covers the pinned flag-on build without authored
ledger use and the ledger-off profile of LLP 0134. The source cases
above describe the N1–N7 obligations of B18.

**Beyond B21.** Each case is outside `MRU`. The second part names its
first missing premise.

- **An array hole.** The index loop reads a hole as `undefined` through
  the unmodified `Array.prototype` and writes `"$undefined"`. The client
  writes `undefined` back to the index, so the decoded array has an
  own element where the authored array has none. R-087 does not
  project array positions. The first missing premise is an observation
  rule for holes. This section adds no ruling, so a hole stays outside
  B12 item 3.
- **An `undefined` field of a record that is not a plain record, an
  accessor, a symbol key or a non-enumerable field.** The premises of
  B12 item 2 and an inventory of the reads of such a field, as in the
  list beyond B19. R-087 covers only own enumerable string-keyed
  fields of plain records.
- **The other cases beyond B20.** As in the list beyond B20.
- **Hints, delivery and decoded convergence for `MRU`.** LLP 0156 B18 gives the hint
  inventory of `MRU` (`MRUH`). LLP 0161 B14 reads LLP 0161 B1–B11 for
  `MRU`, with a chunk `q` whose value is `undefined` and a marker that
  names no chunk. LLP 0162 B27 puts the hint-free inputs of `MRU` in
  its set `D`, with the declared reads of LLP 0162 B5 checked for an
  `undefined` value and for a record field that the revival deletes,
  and carries `MRUH` to the container. The cases above stay outside
  them.

No model run checks `MRU`.

### B22: Special numbers at the value positions of fresh trees

Prose-only. This section widens the leaves of B21 by four values of
the number type: negative zero, `NaN`, `Infinity` and `-Infinity`.
Call them the **special numbers**. They are the numbers that are not
short scalars (B19). It is a source explanation, in the pinned
production build, for every finite number of special-number slots. Let
`MRS` be `MRU` with these changes:

1. **Grammar.** `V ::= s | ℓ | undefined | z | β | {…} | […] | Map⟨…⟩ | Set⟨…⟩ | Promise⟨W⟩`,
   where `z` is a special number and the other forms are as in B21.
   `W` is a `V` that is not a Promise, so `W` can be a special number.
   A special number is a **leaf**, not a node. It has no identity in
   the walk.
2. **Value positions.** A special number can be only at a **value
   position**: a field of `R`, the value at a record key, an array
   index, a Map value or the result of one Promise. A tree field of
   item 1 of B19 can hold a special number itself. A special number is
   never a Map key or a Set member. Each Map key `ci` and each scalar
   Set member is a short scalar, a long text or `undefined`, as in
   B21.
3. **Own slots.** Each value position is an own data slot, as in B21
   item 3. An array hole is not a position of `MRS`.
4. **Intrinsics.** On the server, the global `Number` and its
   `isFinite` function are unmodified built-ins, by B19 item 5. The
   finite-number step of B19 calls the same function. `serializeNumber`
   also reads the global `Infinity`, and the client cases read the
   globals `Infinity` and `NaN`. In ECMAScript these two properties of
   the global object are not writable and not configurable, and the
   pinned server and client modules declare no binding with these
   names. So the language fixes them on both sides, and this item adds
   no premise for them. The other intrinsics of the client are those of
   A3 of LLP 0161 B1.

Items 1–7 of B19, items 3–5 of B20 and items 1–4 of B21 hold for the
nodes, long texts and `undefined` slots of `MRS`. Each input of `MRU`
is an input of `MRS` with no special number. This section adds a leaf case to the proposed induction of B19–B21.

**Server: the special-number step.** Take a visit of a slot that holds
a special number `z` by a walk of kind W1–W3, with a parent `c` and a
slot key `k`. `resolveModel` reaches the slot from the own-field loop
of a record or from the index loop of an array or a pair
(`Source packages/react-server/src/ReactFlightServer.js:3657@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`).
The `toJSON` test of `resolveModel` runs. Its conjunct
`value !== null` is true and its conjunct `typeof value === 'object'`
is false, so the test stops before it reads `value.toJSON`
(`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`).
So the test reads no property of `z`, and there is no tee.
`renderModel` adds the length of `k` to the row size
(`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`).
`renderModelDestructive` sets the task model to `z`
(`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`).
`z` is not the element symbol and not `null`, and `typeof` gives
`number`. So the walk takes the number branch and calls
`serializeNumber`
(`Source packages/react-server/src/ReactFlightServer.js:5278@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`):

- For negative zero, `Number.isFinite` gives `true`, the value is
  equal to `0`, and `1 / z` is `-Infinity`. So it returns `$-0`.
- For `Infinity` and `-Infinity`, `Number.isFinite` gives `false`,
  and the value is equal to `Infinity` or to `-Infinity`. So it
  returns `$Infinity` or `$-Infinity`.
- For `NaN`, `Number.isFinite` gives `false`, and `NaN` is equal to
  neither. So it returns `$NaN`.

By item 4 these calls and reads run no authored code. `resolveModel`
gets a string and stores it at `k` in its copy. So the row of the
holder has the marker as a JSON string at the slot, and no special
number reaches the JSON text as a number.

The step makes no lookup, writes no path entry, reads no `modelRoot`
and runs no Date test, because the Date test is in the string branch
only (5250). It runs no authored code, reads no registry, adds nothing
to the row size beyond the key, and reserves nothing: no task, ID,
pending unit, unit object, dedupe entry, row, pair or creator read. It
reads no `currentUnit` and makes no ledger call. The write of the task
model is that of every visit (B19 and B21).

Take the visit of the result `W = z` of a Promise task `q` by the first
render W4. The value reaction sets the task model to `z` (1849), and
the retry sets `modelRoot` to it (7754). The retry calls
`renderModelDestructive` directly, with the empty root as `c` and the
empty key as `k`. It takes the same branch and returns the marker of
`z`. The retry sets `modelRoot` to that string (7778). It is not an
object, so the retry writes no entry, makes no second walk and queues
the row at `q` with `stringify` of the string
(`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`,
6208). The row is `q:"$-0"`, `q:"$Infinity"`, `q:"$-Infinity"` or
`q:"$NaN"`, and LF. Its first byte after the colon is `"`, so it is an
untagged model row (B19, W4). `modelRoot` is compared only with an
object at a hit (4776, 5015, 5039, B4 item 3). So the value `z` at
7754 and the string left at 7778 have no effect, as for a short scalar.

The step does not change `modelRoot` within a walk and makes no
outline. The proposed transfer to `MRS` uses that frame for the
walk, N1, creators and B19 isolation. B20 and B21 describe the
other leaf cases.

**Tokens, bound and debt.** A special number is in none of the sets
`P`, `B` and `L` of the LLP 0107 charge table. So it is charged
nothing at any position, and the bound `AT` of B20 holds with the same
terms. The lifetime pending count is that of B20. No term of the debt
of LLP 0158 B5 changes. The IDs within a job are those of B20, because
the step advances no counter.

**Publication.** The step adds no row and no pair. A row that holds a
marker is the row of the holder of the slot, queued in the same job
and at the same place as for any other value at that slot. The proposed P1–P4 transfer for `MRS` uses the same rows and pairs. The row at
`q` with a special-number result is one row at `q`, as for a short
scalar result.

**Client: revival.** The marker is read in the one parse of its holder
row (U1 of B19). `reviveModel` sees a leading `$` and calls
`parseModelString` (3045). The marker is not the one-character string
`$`. Its second character is `I`, `-` or `N`. Case `I` returns
`Infinity`, case `-` returns negative zero when the whole string is
`$-0` and `-Infinity` otherwise, and case `N` returns `NaN`, with no
chunk lookup, no handler, no dependency and no listener
(`Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`).
By item 4 the globals that these cases read are the built-ins. The
caller then acts by the kind of the parent
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`):

- **Record field.** A special number is not `undefined`, so the
  plain-record branch writes it back to the field
  (`Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`).
  The branch deletes no field, so the decoded record has the authored
  keys in the same order. A field of `R` is a field of the plain
  record at row 0 and takes the same branch.
- **Array or pair index.** The array branch writes the revived value
  back to the index. So the index stays an own element that holds the
  special number, and the length does not change. This holds for an
  index of a record array and for index 1 of a Map pair.
- **Element test.** After the elements of an array are revived, the
  client tests whether index 0 is the element tag (6535). A number is
  not that tag, and no marker is the one-character string `$`. So a
  special number at index 0 does not make the array an element tuple.
- **Empty key.** For a row at `q` with a special-number result,
  `parseModel` revives the root at the empty key of its wrapper (6507)
  and returns the number.

No other value of `MRS` revives to a special number. A short scalar
revives to itself, and it is not a special number (B19). A `$@`, `$Q`,
`$W`, `$B` or `"$t"` revives to a chunk, a value, the placeholder
`null` or a string, and `"$undefined"` to `undefined` (B19–B21).

**Client: the chunk at `q`.** A row at `q` with a special-number result
is parsed in the fill or at the first `then`, as every row at `q`. Its
parse makes no handler. So `completeChunkInitialization` takes the
last step, and `initializeBlockedChunk` makes chunk `q` `INITIALIZED`
with the value `z` and the reason `null`
(`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
The wake of its listeners passes `z`. A later `then` with a resolve
function calls it with `z`
(`Source packages/react-client/src/ReactFlightClient.js:368@f732f2ad70f3`).
So the Promise group of `q` has a zero count, and chunk `q` completes
in its parse.

**N1–N7 for `MRS`.** The proposed transfer of B18 follows the cases of B19–B21, with
these readings for the special numbers:

- **N1.** The step makes no outline, so the sites and the table of N1
  are those of B19.
- **N2.** A special number is not a Promise. A special-number Promise
  result is rendered in the retry of `q`, after the holder job ends
  (P2).
- **N3.** A marker is not a use in the sense of B15. It names no
  chunk, so it adds no dependency and no listener. U1–U4 hold with
  these markers added.
- **N4.** The slot keys are those of B19. A marker is at the empty key
  only in a row at `q` whose result is a special number. The holder
  value of such a row is a number, which is not an element. So the
  element arm of `fulfillReference` is not taken (2083). No index 0
  revives to the element tag.
- **N5.** A special number is charged nothing and reserves nothing. It
  has no identity in the walk, so the LLP 0117 same-row alias rules
  have no case for it.
- **N6.** A special number adds no node, no edge and no listener. So
  the joint graph of B19 and the rank induction of LLP 0134 B8 do not
  change, and the cycle steps of 1232 and 785 do not run.
- **N7.** A special-number slot is inline in the row of its holder and
  adds no dependency to its group.

**Groups and readiness.** The proposed B19 transfer adds a marker case with no dependency. So the counts of the root group,
each list group and each Promise group are those of B21 for the same
Blob and list uses. A row whose slots hold only short scalars, long
texts, `undefined`, special numbers and empty containers has a zero
count, apart from the base dependencies of the root. A row at `q` with
a special-number result completes in its parse. A special-number slot
holds its number from the parse of its holder and is never filled:
only a `$B`, `$Q` or `$W` slot waits, and a fill writes only its own
slot (B15).

**Once-only reads and EOF.** A special number is a value, not an
allocation, so B15 claim 7 and the once-only allocation of B19 do not
change. At EOF a chunk `q` with a special-number result is
`INITIALIZED` with a `null` reason, so the EOF sweep does not change it
(1539, 1553, 1557). The step makes no other chunk.

**Observation.** The proposed `MRS` comparison uses the observation of B19–B21 with the LLP 0107 leaf rule for numbers: SameValue. SameValue tells
negative zero from `+0` and makes `NaN` equal to `NaN`, so the
comparison is exact for each special number. Strict equality is not
the rule: it would make negative zero equal to `+0` and `NaN` unequal
to itself.

- **Record fields.** Each decoded record has the authored own fields
  in the same order, and each special-number field holds a value that
  is SameValue to the authored value. R-087 removes only `undefined`
  fields (B21), so no projection applies to a special number.
- **Array indices.** Each decoded array has the authored length and an
  own element at each index, with a SameValue value at each
  special-number index. No projection applies.
- **Map values.** Each pair keeps index 0 and index 1, so `createMap`
  gets each entry with its special-number value, in iteration order
  (2891). `new Map` compares keys, not values. By item 2 no key is a
  special number, so the keys of each decoded Map are those of B21,
  and each value at a special-number position is SameValue to the
  authored value. No projection applies.
- **Promise results.** A Promise whose result is a special number
  decodes to a thenable that fulfills with a SameValue value. No
  projection applies.

The proposed comparison needs corresponding row revival through the
same client cases, yielding equal decoded trees directly. It compares
each special number by SameValue.
This composes the observations of LLP 0107 and LLP 0112 B3, with
R-087 at plain-record fields as in B21, and LLP 0117 B3, LLP 0128 B1
and LLP 0134 B1 item 5. It adds no ruling and no observation.

**Ledger flag.** The proposed transfer uses the flag cases of B9 and B19–B21.
The step makes no ledger call and reads no unit (above). On the client
the markers take the cases `I`, `-` and `N`, which are not the ledger
case `$y`. The proposed extension needs preservation of `J1`–`J6` of LLP 0156 B12.

**Isolation, service and the handles.** A special number gets no
dedupe entry and reads none, so the proposed B19 isolation transfer uses the absence of a new key. The step adds no task and no row, so it needs no service.
The projection of B5 does not change. The proposed transfer uses this projection to apply LLP 0156 B6,
LLP 0157 B4 and LLP 0158 B6.

**Proposed transfer.** The open B2–B9 extension for `MRS` targets the
B7 observation, the additions of
B12–B14, B17 and B19–B21, and the observation above with SameValue for
each special number. It covers the pinned flag-on build without authored
ledger use and the ledger-off profile of LLP 0134. The source cases
above describe the N1–N7 obligations of B18.

**Beyond B22.** Each case is outside `MRS`. The second part names its
first missing premise.

- **A special number as a Map key or a Set member.** B23 admits `NaN`,
  `Infinity` and `-Infinity` as keys and members, with the key and
  member equality argument under SameValueZero. Negative zero is never
  a key or a member of a native Map or Set (B23 item 2).
- **A BigInt at any position.** B24 admits a BigInt at the value
  positions, with the walk step of its `$n` marker, the client case `n`
  (`Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`)
  and the reads of LLP 0162 B5 that LLP 0162 B31 checks for it. B25
  admits a BigInt Map key or Set member.
- **An array hole.** As in the list beyond B21.
- **The other cases beyond B21.** As in the list beyond B21.
- **Hints, delivery and decoded convergence for `MRS`.** LLP 0156 B19 gives the hint
  inventory of `MRS` (`MRSH`). LLP 0161 B15 reads LLP 0161 B1–B11 for
  `MRS`, with a chunk `q` whose value is a special number and markers
  that name no chunk. LLP 0162 B28 puts the hint-free inputs of `MRS`
  in its set `D`, with the declared reads of LLP 0162 B5 checked for a
  special number, and carries `MRSH` to the container. The cases above
  stay outside them.

No model run checks `MRS`.

### B23: Special numbers as Map keys and Set members

Prose-only. This section widens B22 to the keys of the Maps and the
scalar members of the Sets of the trees. It is a source explanation, in the pinned production build, of a proposed extension to arbitrary finite number of such
keys and members. For the language facts it reads the ECMAScript
specification: the 2025 edition and the current draft. The draft adds
`Map.prototype.getOrInsert` and `Map.prototype.getOrInsertComputed`,
and states the other facts below in the same way as the 2025 edition.
Let `MRK` be `MRS` with these changes:

1. **Keys and members.** Each Map key `ci` and each scalar Set member
   is a short scalar, a long text, `undefined`, `NaN`, `Infinity` or
   `-Infinity`. A special number at a value position is as in B22.
2. **No negative zero in a collection.** This is a fact of the
   construction of a collection, not of a read by a renderer. In the
   specification each step that adds a key to the `[[MapData]]` of a
   Map applies `CanonicalizeKeyedCollectionKey` to the key first:
   `Map.prototype.set`, `Map.groupBy`, through `GroupBy` with the
   `collection` coercion, and in the draft `Map.prototype.getOrInsert`
   and `Map.prototype.getOrInsertComputed`. That operation changes
   negative zero to `+0` and keeps every other value. Each step that
   adds a member to the `[[SetData]]` of a Set applies the same
   operation first, `Set.prototype.add` and the steps of `union`,
   `intersection` and `symmetricDifference` that read the other set,
   or copies a member of the `[[SetData]]` of an existing Set. The
   `Map` and `Set` constructors add through the `set` or `add` that
   they read from the new object. Code that replaces that function
   can add a key or a member only through one of these steps. So no
   native Map has the key negative zero, and no native Set has the
   member negative zero. Authored code that passes negative zero to
   `set`, `add` or a constructor makes the key or member `+0`, a
   short scalar of B19. So that input is already an input of `MRF`,
   and `MRK` has no new case for it. This section makes no claim
   about the value that authored code passed. It compares the decoded
   collection with the keys and members that the collection holds.
   The input admits no host operation that adds a key or member
   by any other step.
3. **Distinct keys and members.** The keys of each Map are distinct
   by SameValueZero, and the scalar members of each Set are distinct
   by SameValueZero, as in every native Map and Set: `set` and `add`
   add a value only when no entry is SameValue to it, after the
   operation of item 2. With no negative zero in the collection,
   SameValue and SameValueZero give the same result for its keys and
   members. `Number::sameValueZero` makes `NaN` equal to `NaN`, and
   each infinity equal only to itself. So a Map has at most one `NaN`
   key, one `Infinity` key and one `-Infinity` key, and a Set has at
   most one of each as a member. SameValueZero is false for two values
   of different types, and a finite number is not `NaN` and not an
   infinity. So a special-number key is not SameValueZero to a string,
   `undefined`, `null`, a boolean, a finite number or an allocation.
   This section makes no claim about the text of a key: `String` of
   `NaN` is `'NaN'`, which can also be a string key of the same Map.

Items 1–4 of B22 hold for `MRK`, with item 1 above in place of the
restriction of B22 item 2. Each input of `MRS` is an input of `MRK`
with no special-number key or member. This section extends the proposed induction of B19–B22 with
the special-number step at two more kinds of slot.

**Server: keys and members.** Take a Map or a Set `κ` of a tree at a
site of B16. `serializeMap` makes the list `E = Array.from(κ)`. The
Map iterator yields, for each entry of `[[MapData]]` in order, a fresh
pair that holds the key and the value of the entry. So index 0 of each
pair is a key of `[[MapData]]`, and by item 2 it is never negative
zero. `serializeSet` makes the list `E` of the members of `[[SetData]]`
in order
(`Source packages/react-server/src/ReactFlightServer.js:4346@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4371@f732f2ad70f3`).
The walk of `E` is a walk of kind W3. It reaches index 0 of each pair
and each index of the Set list `E` by the index loop of an array
(`Source packages/react-server/src/ReactFlightServer.js:3660@f732f2ad70f3`).
At a key or a member that is a special number it takes the
special-number step of B22, with the pair or `E` as `c` and the index
as `k`. The `toJSON` test stops at its `typeof` conjunct (3572), the
walk takes the number branch
(`Source packages/react-server/src/ReactFlightServer.js:5278@f732f2ad70f3`),
and `serializeNumber` returns `$NaN`, `$Infinity` or `$-Infinity`
(4061). The marker `$-0` is never at index 0 of a pair or at an index
of a Set list, because negative zero is never a key or a member. The
step reserves nothing and adds no ID, row or pair. So the row at `L`
holds the markers at these slots, and the tokens, the bound `AT`, the
debt and publication cases of B22 supply the terms for the
proposed `MRK` accounting.

**Client: keys and members.** The row at `L` is parsed once (B13). The
array branch of `reviveModel` revives each element of `E` and of each
pair. At a key or a member that holds a marker, case `I` or `-` or `N`
returns the number
(`Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`),
and the array branch writes it back to the index (6531–6532).
A number at index 0 of a pair or of `E` is not the element tag
(6535), as in B22. Once the list group has no dependency, the mapper
calls `createMap` or
`createSet` once
(`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`).
`new Map` reads index 0 and index 1 of each pair and calls `set`, and
`new Set` calls `add` for each member, with the unmodified built-ins of
B13 item 4. A key or a member never waits: it is a scalar, and only a
`$B`, `$Q` or `$W` slot waits (B15).

**Order, distinctness, identity and collisions.**

- **Decoded values.** The decoded value of each key and scalar member
  is the authored value, by SameValue. A special number takes case
  `I`, `-` or `N`. A string that starts with `$` is sent with one more
  `$` (4576), and the client removes it (3045), so it decodes to the
  same string and never to a number. A long text decodes to the same
  code units (B20), `"$undefined"` to `undefined` (B21), and a short
  scalar that is not a string to itself (B19). So the wire markers of
  two keys of different kinds decode to values of different kinds.
- **Distinctness.** The authored keys of a Map are distinct by
  SameValueZero (item 3), and each decoded key is SameValue to its
  authored key. So the decoded keys are distinct by SameValueZero.
  No decoded key is negative zero, so the operation of item 2 changes
  none of them. So `set` never finds an equal key: no entry replaces
  the value of an earlier entry, and no entry collapses. The same holds
  for the scalar members of a Set. A node member decodes to a fresh
  allocation, which is distinct from every other member (B19).
- **Order and size.** So each decoded Map has the entries of the list
  in the order of the list, which is the order of `[[MapData]]` on the
  server, and the same size. Each decoded Set has the members of
  `[[SetData]]` in the same order, and the same size.
- **Identity.** A special number has no identity in the walk and gets
  no dedupe entry. It is in no alias class. The collection is one
  allocation, as in B13.

**N1–N7 for `MRK`.** The proposed transfer uses the readings of B22. The step at a key or a
member makes no outline (N1) and is not a Promise (N2). Its marker is
not a use and names no chunk (N3). The slot keys are those of B19, and
a key or member slot is not at the empty key (N4). It is charged
nothing (N5), adds no node, edge or listener (N6), and is inline in
the row at `L` with no dependency in the list group (N7).

**Observation.** The proposed `MRK` comparison extends B22 with
these readings at the keys and members:

- **Map keys.** Each decoded Map has the keys of the authored Map in
  the same order, and each special-number key is SameValue to the
  authored key. The values are as in B19–B22.
- **Set members.** Each decoded Set has the members of the authored
  Set in the same order, and each special-number member is SameValue to
  the authored member.

Exact key and member equality is SameValueZero in the domain of
LLP 0117, and SameValue by the leaf rule of LLP 0107. With no negative
zero among the keys and members, the two give the same result. The proposed comparison needs corresponding row revival through the
same client cases and one construction of each collection from the
corresponding list, yielding equal decoded trees directly. This
composes the observations of LLP 0107 and LLP 0117 B3, with R-087 at
plain-record fields as in B21, and LLP 0128 B1 and LLP 0134 B1 item 5.
It adds no ruling and no observation.

**Ledger flag, isolation, service and the handles.** As in B22. The
step at a key or a member is the step of B22 at another index of a
list. It makes no ledger call, reads no unit, gets no dedupe entry and
adds no task or row.

**Proposed transfer.** The open B2–B9 extension for `MRK` targets the
B7 observation, the additions of
B12–B14, B17 and B19–B22, and the observation above. It covers the pinned flag-on build without authored
ledger use and the ledger-off profile of LLP 0134. The source cases
above describe the N1–N7 obligations of B18.

**Beyond B23.** Each case is outside `MRK`. The second part names its
first missing premise.

- **Negative zero as a key or a member.** Not a case of a native Map or
  Set (item 2). A collection whose entries a host adds by other steps
  needs an inventory of those host steps.
- **Lookups.** `get`, `has` and `delete` apply the operation of item 2
  to their argument. This section makes no claim about them.
  LLP 0162 B30 adds `m.get(k)`, `m.has(k)` and `s.has(k)` with a
  scalar argument of its item 2 to the renderer reads of LLP 0162 B5.
  `delete` stays outside.
- **A BigInt key or member.** B24 admits BigInt values at the value
  positions, and B25 admits BigInt keys and members.
- **An array hole and the other cases beyond B22.** As in the list
  beyond B22.
- **Hints, delivery and decoded convergence for `MRK`.** LLP 0156 B20 gives the hint
  inventory of `MRK` (`MRKH`). LLP 0161 B16 reads LLP 0161 B1–B11 for
  `MRK`. LLP 0162 B29 puts the hint-free inputs of `MRK` in its set
  `D`, with the declared reads of LLP 0162 B5 checked for the keys and
  members, and carries `MRKH` to the container.

No model run checks `MRK`.

### B24: BigInt values at the value positions of fresh trees

Prose-only. This section widens the leaves of B23 by the values of the
BigInt type. It is a source explanation, in the pinned production
build, for every finite number of BigInt slots. For the language facts
it reads the ECMAScript specification: the 2025 edition and the
current draft, which state the steps below in the same way. Let `MRI`
be `MRK` with these changes:

1. **Grammar.** `V ::= s | ℓ | undefined | z | n | β | {…} | […] | Map⟨…⟩ | Set⟨…⟩ | Promise⟨W⟩`,
   where `n` is a BigInt and the other forms are as in B22. `W` is a
   `V` that is not a Promise, so `W` can be a BigInt. A BigInt is a
   **leaf**, not a node. It has no identity in the walk.
2. **Value positions.** A BigInt can be only at a value position of
   B22 item 2: a field of `R`, the value at a record key, an array
   index, a Map value or the result of one Promise. A BigInt is never a
   Map key or a Set member. The keys and members are those of B23
   item 1.
3. **Own slots.** Each value position is an own data slot, as in B22
   item 3. An array hole is not a position of `MRI`.
4. **Intrinsics.** On the server, `BigInt.prototype.toString` is the
   unmodified built-in. On the client, the global `BigInt` is the
   unmodified built-in. In ECMAScript both are data properties with
   `[[Writable]]` true (clause 18 of the specification), so the
   language does not fix them, and this item adds them as premises.
   The client case below also calls `slice` on a string, as the escape
   case of B19 does, under A3 of LLP 0161 B1.
5. **Size.** The language sets no bound on the size of a BigInt, and
   bounds a string at `2^53 - 1` code units. For each BigInt `n` of
   the input, the host makes the decimal string of `n`, the marker, the
   JSON text of the holder row, the decoded strings of that row on the
   client and the BigInt that the client makes. This is the allocation
   premise of LLP 0126 B3, read for these values. A host that cannot
   make one of them, for example at a length limit of its own, is
   outside the class.

Items 1–4 of B22 and items 1–3 of B23 hold for the nodes, long texts,
`undefined` slots, special numbers, keys and members of `MRI`. Each
input of `MRK` is an input of `MRI` with no BigInt. The proposed extension adds to the source cases of B19–B23, with one more
leaf step.

**Language facts.** The specification gives these facts:

1. **Decimal text.** `BigInt.prototype.toString(10)` takes the BigInt
   by `ThisBigIntValue`, sets the radix to 10 and returns
   `BigInt::toString(x, 10)`. For `x < 0` that operation returns `-`
   followed by the text of `-x`. Otherwise it returns the digits of
   `x` in radix 10, from `0123456789`, with no leading zero for a value
   other than zero. So the text of `0n` is `0`, and each text has only
   the code units `-` and `0`–`9`.
2. **Parse.** `BigInt(value)`, called with no `new`, applies
   `ToPrimitive(value, number)`, which returns a string unchanged.
   A string is not a Number, so it returns `ToBigInt` of the string,
   which is `StringToBigInt`. That operation parses the string with the
   `StringIntegerLiteral` grammar. An optional `-` and decimal digits
   with no separator are a `SignedInteger`, and its MV is the value of
   the digits, negated after `-`. So the result is the BigInt with that
   value, and the parse does not throw.
3. **Round trip.** By facts 1 and 2, `BigInt` of the text of `x` is a
   BigInt with the same mathematical value as `x`. `SameValue` of two
   BigInts is `BigInt::equal`, which compares the mathematical values.
   So the result is SameValue to `x`.
4. **JSON text.** `JSON.stringify` writes a string by
   `QuoteJSONString`, which escapes only `"`, `\`, code units below
   U+0020 and lone surrogates. The marker has only `$`, `n`, `-` and
   `0`–`9`, so it is written between quotes with no escape, and it adds
   no line feed to the row.
5. **No program call.** `typeof`, the property read of `toString`
   through the prototype of the wrapper that `ToObject` makes for a
   primitive, the steps of facts 1 and 2 and the concatenation of two
   strings by `+` call no function of the program under item 4, and
   write nothing.

**Server: the BigInt step.** Take a visit of a slot that holds a
BigInt `n` by a walk of kind W1–W3, with a parent `c` and a slot key
`k`. `resolveModel` reaches the slot from the own-field loop of a
record or from the index loop of an array or a pair
(`Source packages/react-server/src/ReactFlightServer.js:3657@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`).
The `toJSON` test of `resolveModel` runs. Its conjunct
`typeof value === 'object'` is false, so the test stops before it reads
`value.toJSON`
(`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`).
`renderModel` adds the length of `k` to the row size
(`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`).
`renderModelDestructive` sets the task model to `n`
(`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`).
`n` is not the element symbol and not `null`, and `typeof` gives
`bigint`. So the walk passes the object, string, boolean, number,
`undefined`, function and symbol branches and takes the BigInt branch
(`Source packages/react-server/src/ReactFlightServer.js:5377@f732f2ad70f3`).
When the taint flag is on, the branch runs the taint test, which finds
no entry: a BigInt of the class is an ordinary leaf of LLP 0107 with
no taint registration, as B19 item 5 states for the short scalars
(`Source packages/react-server/src/ReactFlightServer.js:776@f732f2ad70f3`).
The branch returns `serializeBigInt(n)`, which is the string `$n`
concatenated with `n.toString(10)`
(`Source packages/react-server/src/ReactFlightServer.js:4095@f732f2ad70f3`).
By item 4 and facts 1 and 5, the marker is `$n` followed by the
decimal text of `n`, for example `$n0` or `$n-42`, and the step runs
no authored code. `resolveModel` gets the string and stores it at `k`
in its copy. So the row of the holder has the marker as a JSON string
at the slot (fact 4).

The step never reaches the string branch. So it runs no escape, no Date
test and no long-text test, adds nothing to the row size beyond the
key, and never outlines a text, whatever the length of the marker. It
makes no lookup, writes no path entry and reads no `modelRoot`. It
reserves nothing: no task, ID, pending unit, unit object, dedupe entry,
row, pair or creator read. It reads no `currentUnit` and makes no
ledger call. The write of the task model is that of every visit.

Take the visit of the result `W = n` of a Promise task `q` by the first
render W4. The value reaction sets the task model to `n` (1849), and
the retry sets `modelRoot` to it (7754). The retry calls
`renderModelDestructive` directly, with the empty root as `c` and the
empty key as `k`. It takes the same branch and returns the marker. The
retry sets `modelRoot` to that string (7778). It is not an object, so
the retry writes no entry, makes no second walk and queues the row at
`q` with `stringify` of the string
(`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`,
6208). The row is `q:"$n…"` and LF, with the decimal text of `n`. Its
first byte after the colon is `"`, so it is an untagged model row (B19,
W4). `modelRoot` is compared only with an object at a hit, so the BigInt
at 7754 and the string left at 7778 have no effect, as for a special
number in B22.

The step does not change `modelRoot` within a walk and makes no
outline. The proposed transfer for `MRI` uses the same walk, N1, creator and
isolation cases of B19 and leaves B20–B23 outside the new cases.

**Tokens, bound, size and debt.** A BigInt is in none of the sets `P`,
`B` and `L` of the LLP 0107 charge table, which charges only Promises,
binary leaves and texts of 1024 or more units. So it is charged
nothing at any position, and the bound `AT` of B20 holds with the same
terms. The marker is inline in a model row, which LLP 0107 frames by
its line feed, not by a length field. Its code units are ASCII, so its
UTF-8 length is its length in code units, and no length field or ID
bound counts it. Item 5 is the only premise on its size. The lifetime
pending count is that of B20. No term of the debt of LLP 0158 B5
changes. The IDs within a job are those of B20, because the step
advances no counter.

**Publication.** The step adds no row and no pair. A row that holds a
marker is the row of the holder of the slot, queued in the same job
and at the same place as for any other value at that slot. The proposed P1–P4 transfer for `MRI` uses the same rows and pairs. The row at
`q` with a BigInt result is one row at `q`, as for a short scalar
result.

**Client: revival.** The marker is read in the one parse of its holder
row (U1 of B19). `JSON.parse` gives the string of fact 4.
`reviveModel` sees a leading `$` and calls `parseModelString` (3045).
The marker is not the one-character string `$`, and its second
character is `n`. So case `n` returns `BigInt` of the string from
index 2, which is the decimal text of `n`, with no chunk lookup, no
handler, no dependency and no listener
(`Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`).
By item 4 and facts 2 and 3 the result is a BigInt that is SameValue
to `n`, and the case does not throw. The caller then acts by the kind
of the parent (6515):

- **Record field.** A BigInt is not `undefined`, so the plain-record
  branch writes it back to the field
  (`Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`).
  The branch deletes no field, so the decoded record has the authored
  keys in the same order. A field of `R` is a field of the plain
  record at row 0 and takes the same branch.
- **Array or pair index.** The array branch writes the revived value
  back to the index. So the index stays an own element that holds the
  BigInt, and the length does not change. This holds for an index of a
  record array and for index 1 of a Map pair.
- **Element test.** A BigInt at index 0 is not the element tag (6535),
  so it does not make the array an element tuple.
- **Empty key.** For a row at `q` with a BigInt result, `parseModel`
  revives the root at the empty key of its wrapper (6507) and returns
  the BigInt.

No other value of `MRI` revives to a BigInt. A string that starts with
`$` is sent with one more `$` (4576), and case `$` removes it (3045),
so a string `$n…` of the input decodes to the same string. The other
markers take the cases of B19–B23.

**Client: the chunk at `q`.** A row at `q` with a BigInt result is
parsed in the fill or at the first `then`, as every row at `q`. Its
parse makes no handler. So `completeChunkInitialization` takes the
last step, and `initializeBlockedChunk` makes chunk `q` `INITIALIZED`
with the value `n` and the reason `null`
(`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
The wake of its listeners passes the BigInt. A later `then` with a
resolve function calls it with the BigInt
(`Source packages/react-client/src/ReactFlightClient.js:368@f732f2ad70f3`).
So the Promise group of `q` has a zero count, and chunk `q` completes
in its parse.

**N1–N7 for `MRI`.** The proposed transfer of B18 follows the cases of B22, with the
BigInt step in place of the special-number step: it makes no outline
(N1), is not a Promise (N2), and its marker is not a use and names no
chunk (N3). It is at the empty key only in a row at `q` whose result
is a BigInt, which is not an element, so the element arm of
`fulfillReference` is not taken (N4). It is charged nothing and has no
identity in the walk (N5), adds no node, edge or listener (N6), and is
inline in the row of its holder with no dependency in its group (N7).

**Groups and readiness.** The proposed B19 transfer adds a marker case with no dependency. So the counts of the root group,
each list group and each Promise group are those of B23 for the same
Blob and list uses. A row whose slots hold only short scalars, long
texts, `undefined`, special numbers, BigInts and empty containers has
a zero count, apart from the base dependencies of the root. A row at
`q` with a BigInt result completes in its parse. A BigInt slot holds
its BigInt from the parse of its holder and is never filled: only a
`$B`, `$Q` or `$W` slot waits, and a fill writes only its own slot
(B15).

**Holders and EOF.** A BigInt is a value, not an allocation of the
walk, so B15 claim 7 and the once-only allocation of B19 do not
change. The holder of a BigInt slot keeps its other uses, so its grant
takes the forms of B19. At EOF a chunk `q` with a BigInt result is
`INITIALIZED` with a `null` reason, so the EOF sweep does not change it
(1539, 1553, 1557). The step makes no other chunk.

**Observation.** The proposed `MRI` comparison uses the observation of B19–B23 with the LLP 0107 leaf rule for a BigInt: SameValue, which for two
BigInts is equality of the mathematical values (fact 3).

- **Record fields.** Each decoded record has the authored own fields
  in the same order, and each BigInt field holds a value that is
  SameValue to the authored value. R-087 removes only `undefined`
  fields (B21), so no projection applies to a BigInt.
- **Array indices.** Each decoded array has the authored length and an
  own element at each index, with a SameValue value at each BigInt
  index. No projection applies.
- **Map values.** Each pair keeps index 0 and index 1, so `createMap`
  gets each entry with its BigInt value, in iteration order (2891).
  `new Map` compares keys, not values. By item 2 no key is a BigInt,
  so the keys of each decoded Map are those of B23. No projection
  applies.
- **Promise results.** A Promise whose result is a BigInt decodes to a
  thenable that fulfills with a SameValue value. No projection applies.

The proposed comparison needs corresponding row revival through the
same client cases, yielding equal decoded trees directly. This composes the observations of LLP 0107 and LLP 0112
B3, with R-087 at plain-record fields as in B21, and LLP 0117 B3,
LLP 0128 B1 and LLP 0134 B1 item 5. It adds no ruling and no
observation.

**Ledger flag, isolation, service and the handles.** As in B22. The
step makes no ledger call and reads no unit. On the client the marker
takes case `n`, which is not the ledger case `$y`. A BigInt gets no
dedupe entry and reads none. The step adds no task and no row, so it
needs no service. The proposed transfer uses these source cases to apply LLP 0156 B6,
LLP 0157 B4 and LLP 0158 B6.

**Proposed transfer.** The open B2–B9 extension for `MRI` targets the
B7 observation, the additions of
B12–B14, B17 and B19–B23, and the observation above with SameValue for
each BigInt. It covers the pinned flag-on build without authored
ledger use and the ledger-off profile of LLP 0134. The source cases
above describe the N1–N7 obligations of B18.

**Beyond B24.** Each case is outside `MRI`. The second part names its
first missing premise.

- **A BigInt as a Map key or a Set member.** B25 admits it, with the
  key and member argument of B23 read for BigInts. LLP 0162 B32 reads
  the lookups of LLP 0162 B30 for it.
- **A BigInt whose decimal text a host cannot make or parse.** Item 5.
- **A BigInt in a binary leaf.** `BigInt64Array` and `BigUint64Array`
  are binary leaves of LLP 0097, outside this section.
- **An array hole and the other cases beyond B23.** As in the list
  beyond B23.
- **Hints, delivery and decoded convergence for `MRI`.** LLP 0156 B21 gives the hint
  inventory of `MRI` (`MRIH`). LLP 0161 B17 reads LLP 0161 B1–B11 for
  `MRI`. LLP 0162 B31 puts the hint-free inputs of `MRI` in its set
  `D`, with the declared reads of LLP 0162 B5 checked for a BigInt, and
  carries `MRIH` to the container.

No model run checks `MRI`.

### B25: BigInt values as Map keys and Set members

Prose-only. This section widens B24 to BigInt keys of the Maps and
BigInt members of the Sets of the trees. It is a source explanation, in the pinned production build, of a proposed extension to arbitrary finite number of such
keys and members. For the language facts it reads the ECMAScript
specification: the 2025 edition and the current draft, which state
the steps below in the same way. Let `MRG` be `MRI` with these
changes:

1. **Keys and members.** Each Map key `ci` and each scalar Set member
   is a key or a member of B23 item 1, or a BigInt. A BigInt at a
   value position is as in B24.
2. **Canonicalization keeps a BigInt.** Each step that adds a key to
   the `[[MapData]]` of a Map or a member to the `[[SetData]]` of a Set
   applies `CanonicalizeKeyedCollectionKey` first, or copies a member
   of an existing Set (B23 item 2). That operation changes only
   negative zero, so it returns a BigInt unchanged. The BigInt type has
   one zero, so there is no negative zero among the BigInts. So a
   BigInt key or member is the BigInt that the step got.
3. **Distinct keys and members.** `set` and `add` add a value only when
   no entry is SameValue to it (B23 item 3). For two BigInts SameValue
   is `BigInt::equal`, which compares the mathematical values. For a
   BigInt and a value of another type SameValue is false. So a Map has
   at most one BigInt key with a given mathematical value, and a Set at
   most one such member. A BigInt key is not SameValue to a number,
   string, boolean, `undefined`, `null` or allocation key. For example
   `1n`, `1`, `'1'` and `'$n1'` are four distinct keys of one Map. With
   no negative zero in the collection, SameValue and SameValueZero give
   the same result for its keys and members (B23 item 3).

Items 1–5 of B24 hold for `MRG`, with item 1 above in place of the
restriction of B24 item 2. Items 2 and 3 of B23 hold for the keys and
members that are not BigInts. Each input of `MRI` is an input of `MRG`
with no BigInt key or member. This section extends the proposed induction of B19–B24 with
the BigInt step of B24 at two more kinds of slot.

**Server: keys and members.** Take a Map or a Set `κ` of a tree at a
site of B16. `serializeMap` makes the list `E = Array.from(κ)`, whose
element `i` is a fresh pair with the key and the value of entry `i` of
`[[MapData]]`. `serializeSet` makes the list `E` of the members of
`[[SetData]]` in order
(`Source packages/react-server/src/ReactFlightServer.js:4346@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4371@f732f2ad70f3`).
These calls use the unmodified built-ins of B13 item 4. The walk of `E`
is a walk of kind W3. `resolveModel` reaches each index of `E`, and
index 0 and index 1 of each pair, by the index loop of an array, with
the slot key `'' + i`
(`Source packages/react-server/src/ReactFlightServer.js:3657@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:3660@f732f2ad70f3`).
At a key or a member that is a BigInt `n` it takes the BigInt step of
B24, with the pair or `E` as `c` and the index as `k`. The `toJSON`
test stops at its `typeof` conjunct (3572). The walk takes the BigInt
branch
(`Source packages/react-server/src/ReactFlightServer.js:5377@f732f2ad70f3`),
the taint test finds no entry (776), and `serializeBigInt` returns `$n`
and the decimal text of `n`
(`Source packages/react-server/src/ReactFlightServer.js:4095@f732f2ad70f3`).
The step never reaches the string branch, so the marker is not escaped,
not charged and not outlined. It reserves nothing and adds no ID, row
or pair. So the row at `L` holds the markers at these slots, and the
tokens, `AT`, debt and publication cases of B24 supply the proposed
`MRG` accounting.

**Client: keys and members.** The row at `L` is parsed once (B13). The
array branch of `reviveModel` revives each element of `E` and of each
pair, with the slot key `'' + i`. At a key or a member that holds a
marker, `parseModelString` takes case `n` and returns `BigInt` of the
text from index 2, with no chunk lookup, no handler and no dependency
(`Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`).
By B24 item 4 and facts 2 and 3 of B24 the result is SameValue to the
authored key or member. The array branch writes it back to the index
(6531–6532). A BigInt at index 0 of a pair or of `E` is not the element
tag (6535), so it does not make the array an element tuple. Once the
list group has no dependency, the mapper calls `createMap` or
`createSet` once
(`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`).
`new Map` reads index 0 and index 1 of each pair and calls `set`, and
`new Set` calls `add` for each member, with the unmodified built-ins of
B13 item 4. A key or a member never waits: it is a scalar, and only a
`$B`, `$Q` or `$W` slot waits (B15).

**Order, distinctness, identity and collisions.**

- **Decoded values and kinds.** The decoded value of each BigInt key
  and member is SameValue to the authored value. The marker of a
  BigInt is the only marker that case `n` takes. A string that starts
  with `$`, such as `'$n1'`, is sent with one more `$` (4576), and
  case `$` of the client removes it (3062), so it decodes to the same
  string and never to a BigInt. A number decodes to a number (B19,
  B22), never to a BigInt. The other keys and members decode as in
  B23. So each decoded key and member has the type of its authored key
  or member.
- **Distinctness.** The authored keys of a Map are distinct by
  SameValue (item 3). Each decoded key is SameValue to its authored
  key, and SameValue is an equivalence relation. So the decoded keys
  are distinct by SameValue. The operation of item 2 changes no decoded
  BigInt, and by B23 item 2 no other decoded key is negative zero. So
  `set` never finds an equal key: no entry replaces the value of an
  earlier entry, and no entry collapses. Keys of different types, such
  as `1n` and `1`, stay apart, because SameValue is false for them. The
  same holds for the scalar members of a Set.
- **Order and size.** So each decoded Map has the entries of the list
  in the order of the list, which is the order of `[[MapData]]` on the
  server, and the same size. Each decoded Set has the members of
  `[[SetData]]` in the same order, and the same size.
- **Identity.** A BigInt has no identity in the walk and gets no
  dedupe entry. It is in no alias class. The collection is one
  allocation, as in B13.

**N1–N7 for `MRG`.** The proposed transfer uses the readings of B24. The step at a key or a
member makes no outline (N1) and is not a Promise (N2). Its marker is
not a use and names no chunk (N3). The slot keys are those of B19, and
a key or member slot is not at the empty key (N4). It is charged
nothing (N5), adds no node, edge or listener (N6), and is inline in
the row at `L` with no dependency in the list group (N7).

**Observation.** The proposed `MRG` comparison extends B24 with
these readings at the keys and members:

- **Map keys.** Each decoded Map has the keys of the authored Map in
  the same order, and each BigInt key is SameValue to the authored key.
  The values are as in B19–B24.
- **Set members.** Each decoded Set has the members of the authored
  Set in the same order, and each BigInt member is SameValue to the
  authored member.

Exact key and member equality is SameValueZero in the domain of
LLP 0117, and SameValue by the leaf rule of LLP 0107. For two BigInts
both are `BigInt::equal`. The proposed comparison needs corresponding row revival through the
same client cases and one construction of each collection from the
corresponding list, yielding equal decoded trees directly. This composes the observations of LLP 0107
and LLP 0117 B3, with R-087 at plain-record fields as in B21, and
LLP 0128 B1 and LLP 0134 B1 item 5. It adds no ruling and no
observation.

**Ledger flag, isolation, service and the handles.** As in B24. The
step at a key or a member is the step of B24 at another index of a
list. It makes no ledger call, reads no unit, gets no dedupe entry and
adds no task or row.

**Proposed transfer.** The open B2–B9 extension for `MRG` targets the
B7 observation, the additions of
B12–B14, B17 and B19–B24, and the observation above. It covers the pinned flag-on build without authored
ledger use and the ledger-off profile of LLP 0134. The source cases
above describe the N1–N7 obligations of B18.

**Beyond B25.** Each case is outside `MRG`. The second part names its
first missing premise.

- **Lookups.** This section makes no claim about `get`, `has` or
  `delete`. LLP 0162 B32 reads the lookups of LLP 0162 B30 for BigInt
  keys and members. `delete` stays outside.
- **A BigInt key as the key of an element.** LLP 0162 B2 item 6 never
  uses a Map key as the key of an element, and the texts of `1n`, `1`
  and `'1'` are the same, so such a key needs a key rule with distinct
  texts. LLP 0162 B33 admits the decimal text of a BigInt key or
  member. Another conversion of a BigInt key needs a row of LLP 0162
  B5 for it.
- **A BigInt whose decimal text a host cannot make or parse, and a
  BigInt in a binary leaf.** As in the list beyond B24.
- **An array hole and the other cases beyond B24.** As in the list
  beyond B24.
- **Hints, delivery and decoded convergence for `MRG`.** LLP 0156 B22 gives the hint
  inventory of `MRG` (`MRGH`). LLP 0161 B18 reads LLP 0161 B1–B11 for
  `MRG`. LLP 0162 B32 puts the hint-free inputs of `MRG` in its set
  `D`, with the declared reads of LLP 0162 B5 and the lookups of
  LLP 0162 B30 checked for the keys and members, and carries `MRGH` to
  the container.

B26 admits valid Dates at its value positions, but not as keys or
members. No model run checks `MRG`.

### B26: Valid Dates at value positions of fresh trees

Prose-only. Let `MRD` be `MRG` (B25) with one additional terminal leaf:
a valid native Date at a field of the mixed root `R`, a nested record
value, an own dense-array index, a Map value, or the whole fulfillment
value of an admitted native Promise. These are the value positions of
B22 item 2, not a new kind of task. The request root remains `R`, not
a bare Date. A tree may contain a Set whose admitted member contains a
Date at an admitted position, but the Date is not itself a Set member
or Map key. Replacing every new Date by `null` at its own position
gives an input of B25 with the same nodes other than the new leaves.

**Premises.** Each new Date is an exact, non-proxy Date of the request
realm, with the ordinary `[[DateValue]]` slot, finite time value `t`,
unmodified `%Date.prototype%` and no own properties. B19 item 6
applies to these objects too: each occurs once, is disjoint from the
base, the other new leaves and the handle outcomes, and its time value
and shape do not change. The producer uses the unmodified Date
constructor, `@@toPrimitive`, `valueOf`, `toJSON` and `toISOString`,
and the inherited built-ins of B19. No new Date is a registered
reference or tainted, nor is its ISO text tainted. On the client the
global Date, `Date.parse`, `%Date.prototype%`, its prototype chain
and string `slice` are unmodified. The allocation premise of LLP
0126 B3 covers the ISO text, markers, containing rows and client
allocations, with B19's usual service and framing bounds.

For claims comparing producer bytes at a logical position, take
**DS**: the producer's native ISO representation of the fixed time
value is stable across the compared walks, including the hinted and
unhinted walks of LLP 0156 B23. This is a producer premise, not client
`DI` of LLP 0162 B35. The argument of epoch preservation itself does
not need DS.

**Language facts.** In ECMAScript 2025, `Date.prototype.toJSON` takes
the number-hint primitive of its receiver. The Date's built-in
conversion with that hint uses `valueOf` here, yielding its finite
time value, so `toJSON` calls the built-in `toISOString`. The key
argument is not used. LLP 0162 B35 facts 1, 2 and 4 give the range of
the time value, the ISO formatting step and parsing of the Date Time
String Format. The year fits the format even at the endpoints of the
time range. The representation is of `t` on the UTC scale, with all
fields, milliseconds and `Z`, using four year digits or a sign and
six year digits. It is 24 or 27 ASCII code units. Such a representation
parses by the specified format to `t`, including expanded years,
without a default offset, local time, or fallback heuristics. Ambiguity
of spelling, for example the format's two representations of midnight,
does not make the represented epoch ambiguous. `new Date(t)` applies
`TimeClip`, which leaves this integral in-range time value unchanged.
Neither allocation reads the clock nor requires the client to format a
Date. The specification's ISO representation rule is not a claim of
a unique spelling across hosts.

**Nested walk (W1–W3).** At a field of `R` or a nested record, a dense
array index, or index 1 of a Map entry pair, `resolveModel` calls
`d.toJSON(k)` on the authored Date before entering `renderModel`
(`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`).
The existing object and array walks visit the own slot exactly once
(`Source packages/react-server/src/ReactFlightServer.js:3660@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`).
In particular `Array.from(map)` puts the Date itself at index 1 of
the fresh pair used by W3
(`Source packages/react-server/src/ReactFlightServer.js:4350@f732f2ad70f3`).
The destructive render sees the resulting string, but its parent
still holds the Date at `k`. The trailing-`Z` test succeeds, the
original slot passes `instanceof Date`, and the return is `"$D"`
plus this string. It is before long-text outlining and string escape
(`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4083@f732f2ad70f3`).
There is no object dedupe lookup or write for this Date, no recursive
visit into it, and no second call to `toJSON`. The copy of the slot
contains a primitive marker, not the authored object.

**Whole Promise result (W4).** The Promise task is created with the
Promise as its model and the native reaction replaces the model and
pings the task, without installing an entry for the result
(`Source packages/react-server/src/ReactFlightServer.js:1680@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`).
The retry sets `modelRoot` to the Date and enters the destructive
render directly with `emptyRoot` and the empty key
(`Source packages/react-server/src/ReactFlightServer.js:7711@f732f2ad70f3`).
The Date misses
in `writtenObjects`; it has no callable `then`, and the shared empty
parent has no entry, so there is no path write. The Date object branch
returns `serializeDate(d)`, which calls `d.toJSON()` once. There is
no own-root dedupe hit: the earlier registration was for the Promise.
The retry sets `modelRoot` to the marker, skips the object registration
and `emitChunk`, and stringifies the marker at the existing ID `q`
(`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5197@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7754@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`).
Thus there is one W4 visit, no W2 visit of the Date or its marker.

**Two holders, no extra conversion.** The explicit Flight holder
`{'': value}` in the object-row path starts the second visit of the
record, array or collection list shell, not an extra Date visit
(`Source packages/react-server/src/ReactFlightServer.js:7685@f732f2ad70f3`).
After Flight's walk, `JSON.stringify` creates its *own* wrapper with
the empty-string key and the already resolved model as its value
(ECMAScript `JSON.stringify`, `SerializeJSONProperty`). Its object
or BigInt `toJSON` step never sees the authored Date: in a nested
slot it sees the string marker, and at a whole result that marker
is the wrapper value itself. This is a JSON encoding pass, not a
Flight walk or replacer call. LLP 0133 B1 supplies the same distinction
between nested and bare-result serialization and between slot and
object identity. Its early registration of an initial bare Date root
does not apply to a new Date of `MRD`.

**Charges and service.** A nested slot adds `k.length` and the ISO
text's length to `serializedSize`, not the two marker characters.
The W4 step adds neither key nor ISO length there: it bypasses
`renderModel` and the string arm. The limit tests in the element
and lazy branches are unreachable in the admitted walks (LLP 0156
B2 item 4). The actual quoted JSON token occupies 28 or 31 ASCII
bytes in either placement, with no escape or embedded LF
(`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`).
Measure pressure on the actual rows, not on the rows with `null`.
No Date reserves an ID or pending unit, adds a ledger reference,
emits a pair, or introduces a tag or row; the root, list or Promise
row keeps its existing charge. The proposed transfer uses the publication, creator, close-debt and
length cases of B19–B25. The framing obligation under B5 and LLP 0100
includes cuts inside the marker.

**Revival and induction.** Case `D` returns
`new Date(Date.parse(value.slice(2)))` directly, with no lookup,
handler creation, readiness edge, listener or recursion into the
Date
(`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
It keeps the existing own record field or array index, including
index 1 of a Map pair
(`Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6530@f732f2ad70f3`).
The pair value is ready in the list before construction of the Map
with its unchanged keys
(`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`,
B15). The empty-key revival returns the Date as the whole result
(`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`). No
reference targets or writes a Date slot, or traverses a Date. There
is one client Date allocation per materialized new marker, retained
by the slot or the initialized result, not a new allocation per grant,
cut, or Map construction. It is not the authored object.

The proposed induction replaces the terminal step at each of these
positions by the corresponding step above, with the other visits, ID
reservations, fills, readiness ranks and release tests as frame obligations. For a holder that waits on another slot, the Date
is already in place and the fill only changes its own destination
(B15). The proposed extension of B7 compares native Date kind and finite
epoch at each new slot, including Map values, with the same key
order, presence and sizes. The proposed observation compares each decoded epoch with the authored epoch in completed runs. No identity observation
is added, and equal epochs are not an alias test. DS fixes the marker
for a given slot, not the entire wire word across different schedules.

**First missing obligations.** B27 takes invalid Dates at these
positions, with plain `null` at a nested slot, `"$Dnull"` at a whole
result and a host premise for its parse. B28 takes one valid Date at
more than one of these positions, with no identity claim. A Date key
or Set member needs a keyed identity/equality and construction
certificate. Identity reads need an explicit alias observation and
renderer rule, not epoch equality. A Date outside these value
positions, including a handle outcome or a bare request root of
this family, needs a family and delivery argument for that site.
[LLP 0126](0126-flight-iterator-producer.explainer.md) B10 gives
that argument for nested slots of the item trees and record returns
of one single-shot handle, and B11 its development transfer.
[LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16 gives it
for one `X` as the only root field, with an identity partition
derived for the readers of that handle, and B17 its development
transfer.
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B35 and
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B18 give it for several handles in mixed roots whose ordinary part has
no Date, symbol or Blob field, with the restated LLP 0156 B10 item 3
and B2 and their development transfers. LLP 0156 B36 and LLP 0157 B19
give it in development beside the root Dates, symbols and Blob or
Promise fields of LLP 0156 B28–B34 and LLP 0157 B17. LLP 0156 B37 and
LLP 0157 B20 give it in production beside the ordinary part of `M` or
`MX` and the root Blob fields of B1 over it, not beside the trees and
leaves of B12–B36.
Local-time or locale reads need an appropriate host premise and a
declared read. LLP 0156 B23, LLP 0161 B19 and LLP 0162 B47 give the
hint inventory, delivery and bounded renderer lift, respectively.
No model run checks `MRD`.

### B27: Invalid Dates at value positions of fresh trees

Prose-only. Let `MRDN` be `MRD` (B26) with one additional terminal
leaf: an invalid native Date at a value position of B26. These are a
field of the mixed root `R`, a nested record value, an own
dense-array index, a Map value, and the whole fulfillment value of an
admitted native Promise. An invalid Date has the time value `NaN`.
It is not a Map key or a Set member, and the request root remains
`R`. Each new invalid Date satisfies the premises of B26 for a new
Date, except that its time value is `NaN`, not finite. B27 does not
use DS, and no new Date is tainted.

**Language facts.** The time value of a Date is `NaN` or a finite
value that `TimeClip` gives. In ECMAScript 2025,
`Date.prototype.toJSON` takes the number-hint primitive of its
receiver. Here this is `valueOf`, which gives `NaN`. Because `NaN` is
not finite, `toJSON` returns `null` and does not call `toISOString`.
The key argument is not used. The concatenation `"$D" + null` gives
`"$Dnull"`, because `ToString(null)` is `"null"`. The specification
fixes both results, so the producer bytes of B27 need no DS.

**Nested slot (W1–W3).** At a field of `R` or a nested record, a
dense-array index, or index 1 of a Map entry pair, `resolveModel`
calls `d.toJSON(k)` and gets `null`
(`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`).
`renderModel` adds `k.length` to `serializedSize`
(`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`).
The destructive render sets the task model to `null` and returns
`null` at its null test
(`Source packages/react-server/src/ReactFlightServer.js:4760@f732f2ad70f3`).
This is before the object branches, the taint test of an object, the
dedupe lookup and the string arm. So the trailing-`Z` and
`instanceof Date` tests of B26 do not apply, and no ISO text exists.
The resolved copy holds `null` at `k`. For a Map value the pair is the
fresh pair of `Array.from(map)`
(`Source packages/react-server/src/ReactFlightServer.js:4350@f732f2ad70f3`),
and the walk of the list makes this visit and its charge, as for any
pair value (B13, B16). Apart from the one `toJSON` call, which uses
only unmodified built-ins and changes no state that the walk reads,
this is the walk, charge and JSON value of an authored `null` at the
same slot (B19). These local walk cases explain the proposed word correspondence between a nested invalid Date and `null` at that slot across schedules and cuts.

**Whole Promise result (W4).** As in W4 of B26, the Promise task has
the Promise as its model, and the native reaction replaces the model
by `d` and pings the task. The retry renders `d` from `emptyRoot`
with the empty key. The object branches before the Date test do not
read the time value. `d` passes the taint test of an object
(`Source packages/react-server/src/ReactFlightServer.js:4994@f732f2ad70f3`),
misses in `writtenObjects` and has no callable `then`. The Date test
returns `serializeDate(d)`, which calls `d.toJSON()` once and gives
`"$Dnull"`
(`Source packages/react-server/src/ReactFlightServer.js:5197@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4083@f732f2ad70f3`).
The string arm, with its string taint test, is not entered. The retry
skips the object registration and `emitChunk`, and stringifies the
marker at the existing ID `q`
(`Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`).
The wrapper of `JSON.stringify` sees only this string, as in B26.

**Charges and service.** A nested slot adds only `k.length` to
`serializedSize`, and its JSON token is `null`. The W4 step adds
nothing to `serializedSize`. Its token `"$Dnull"` is 8 ASCII bytes,
with no escape or LF. No invalid Date reserves an ID or pending unit,
adds a ledger reference, emits a pair, or introduces a tag or row.
The proposed transfer uses the publication, creator, debt, framing
and length cases of B19–B26.

**Revival.** At a nested slot the client parses `null`. `reviveModel`
keeps it at the own record field, the array index or index 1 of the
Map pair, as for the `null` leaf of B19. No Date is made there. At
`q`, case `D` returns `new Date(Date.parse("null"))`
(`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
`"null"` does not conform to the Date Time String Format, so the
specification lets `Date.parse` use implementation-specific
heuristics or formats. It does not fix the result. Take the client
host premise **DN**: in each compared client run, the built-in
`Date.parse` returns normally with the same Number `P` for the
argument `"null"`. `new Date(P)` applies `TimeClip`, so the result is
a native Date with the time value `TimeClip(P)`. B27 does not assume
that `P` is `NaN`. The empty-key revival returns this Date as the
whole result, as in B26, with no lookup, handler, readiness edge or
listener. There is one client Date per materialized marker.

**Observation.** In the induction of B19–B26 replace the terminal
step at a nested slot by the `null` step of B19, and at `q` by the
step above. Under DN, the proposed comparison would extend B7 at each new
slot by plain `null` at a nested slot, including a Map value, and by
native Date kind and the time value `TimeClip(P)` at `q`, compared by
SameValue. Key order, presence and sizes are as in B26. A `null`
record field stays present, because R-087 removes only `undefined`
fields. Agreement at each new slot remains a proposed completed-run
result. No identity observation is added.

The proposed agreement concerns two completed runs. Authored round
trip has a separate condition.
At `q`, the decoded Date has the authored kind and time value only
under the further host premise **DN0**: `TimeClip(P)` is `NaN`. The
specification of `Date.parse` in ECMAScript 2025 states: "Strings
that are unrecognizable or contain out-of-bounds format element
values shall cause this function to return NaN." So DN0 holds for a
host that does not recognize `"null"`. The specification
does not fix whether a host's heuristics or formats recognize it.
Thus DN0 stays a host premise, and B27 does not assume it. At a
nested slot the authored Date becomes `null` and loses its Date kind
(LLP 0133 B1). B27 certifies no authored round trip there.

**First missing obligations.** The authored round trip at a nested
slot needs a ruling. Error and field projection covers an intentional, source-documented
React wire loss. B27 does not classify this loss as one or as another
difference. A ruling must first make that classification, and
otherwise evidence review applies. B27 adds no classification and no ruling. A
host for which DN fails has no claim at `q`. Time-value, UTC or ISO
reads of the Date at `q` need their own declared read rows, because
LLP 0162 B35 reads only valid Dates, and `toISOString` throws for
`NaN`. A Date key or Set member, a handle outcome or a bare request
root stays as in B26. B28 admits only valid shared Dates, so each
invalid Date occurs once. LLP 0156 B24, LLP 0161 B20 and LLP 0162
B48 give the hint inventory, delivery and container lift. No model
run checks `MRDN`.

### B28: Shared valid Dates at value positions of fresh trees

Prose-only. Let `MRDS` be `MRD` (B26) with one change to B19 item 6
for the new valid Dates. A new Date `d` can occur at more than one
value position of B26: fields of `R`, nested record values, own
dense-array indices, Map values, and the whole results of distinct
admitted Promises. Call each occurrence a **slot** of `d`. Every
other node of the trees stays singly held as in B19 item 6. So `d`
is shared only by direct occurrence at its slots, never through a
shared record, array, Map, Set or Promise. Each Promise still occurs
once, so two whole-result slots of `d` are the results of two
distinct Promises, each with its own task `q`. `d` is not a Map key
or a Set member, and it is disjoint from the base input, the other
new leaves, the handle outcomes and the hint arguments of KR (LLP
0156 B16). Invalid Dates stay as in B27. Replacing each slot of
each new Date by `null` gives an input of B25, as in B26.

**Premises.** Each new Date satisfies the premises of B26 at each of
its slots. No authored code changes its time value or shape after the
request starts (B26), so every slot of `d` reads the same
finite time value `t`. The client premises of B26 on `Date`,
`Date.parse`, `%Date.prototype%` and string `slice` apply to each
marker. DS is read per slot: it fixes the producer text at each slot
across the compared walks. B28 does not claim that two slots of one
Date get the same spelling in one walk, and its argument of epoch
preservation does not use DS.

**No Date entry in `writtenObjects`.** No write of `writtenObjects`
in a run of `MRDS` takes a new Date:

- Task creation registers the model of a new task when it is an
  object
  (`Source packages/react-server/src/ReactFlightServer.js:3505@f732f2ad70f3`).
  In `MRDS` that model is the root, a list, a Blob or a Promise, and
  never a Date, because no step outlines a Date.
- A path write needs the value in the object branch of the
  destructive render, with a parent that has an entry
  (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).
  At a nested slot the Date does not reach that branch: `resolveModel`
  converts it first and the render takes the string arm (B26). In W4
  the parent is `emptyRoot`, which has no entry.
- The retry registers its resolved model only if it is an object
  (`Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`).
  In W4 that model is the string marker.
- The Promise branch registers the Promise, not its result. The
  element, debug, ledger and component writes do not take a Date
  of this class.

These cases explain the proposed W4 miss at every slot regardless
of prior visits or job order. `modelRoot` is compared
only after a hit, so it does not change a Date step. Each nested
visit and each W4 retry reads only its slot, the Date's time value
and unmodified built-ins. It writes only the task model, the size
counter and the slot of its own resolved copy or its row at `q`. The proposed isolation would let each slot run independently in
root jobs, list jobs and Promise retries across native reaction and
ping orders.

**Reduction to B26.** Let `B′` be the input of `MRD` that replaces
each slot of each shared Date by its own fresh Date with the same
time value. The steps of B26 that can read the identity of a Date
are the registered-reference test, the taint test of W4 and the W4
lookup. A request of this class has no temporary references (LLP
0156 B1 item 5, from LLP 0126 B1). The premises of B26 give no
registered reference and no taint entry for a new Date, and the
paragraph above gives no dedupe entry. The proposed per-schedule reduction from `B` to `B′` uses equal
results at each of these identity tests. Its target is matching
server steps, toJSON calls per slot, charges, IDs, rows, pairs,
ledger references, close debt, publication order and creator relation. A nested slot adds `k.length` and its ISO length, and W4
adds nothing, at each slot. A repeat of `d` saves nothing. No slot
reserves an ID or pending unit, adds a ledger reference, emits a
pair or introduces a tag or row. The text of each marker is the
producer's ISO text of `t` at that slot, which DS fixes across the
compared walks. Measure pressure on the actual rows.

This explains all combinations of slots of one Date:

1. two or more nested slots, in one row or in different rows,
   including the values of one Map or of different Maps;
2. one or more nested slots and the whole results of one or more
   Promises;
3. the whole results of two or more Promises.

**Client.** Case `D` decodes each marker at its own slot, as in B26.
Each parse reads only its own marker, so it does not depend on
another slot of `d`. Each slot gets a native Date with the epoch `t`,
retained by its own record field, array index or Map entry, or by the
initialized chunk at its `q`. LLP 0133 B1 gives one allocation per
materialized slot, so a Date with `n` nested and `m` whole-result
slots gives `n + m` client allocations. The registrations on one
chunk `q` share the one value of that chunk (LLP 0161 B19). This
count is per slot, not per authored Date, grant, cut or Map
construction. The allocation premise of LLP 0126 B3 covers it. B28
uses the count for allocation only, not as an observation.

**Observation.** B28 applies the observation of B26 at each slot:
native Date kind and finite epoch `t`, with the same key order,
presence and sizes. The proposed completed-run comparison needs equal observations at
each slot, including the authored epoch. B28 adds no identity
observation and certifies no identity result for authored or decoded
Dates. Equal epochs at two slots are not an alias test.

**Authored aliasing.** In the author the slots of `d` hold one object.
By the allocation count above, the decode keeps kind and epoch at each
slot but not this alias (LLP 0133 B1 and B4). B28 does not certify
this as an observation. R-092 qualifies this only in the domain of LLP
0133, which has no Map, no fresh tree of this family and ledgers
off. B28 does not extend R-092 and adds no ruling. A ruling for this
family, by the procedure of ordinary-record projection, is first missing. B28 does not
classify the loss.

**First missing obligations.** A Date key or Set member stays as in
B26. A Date shared through a shared record, array, Map, Set or
Promise needs the alias observation of a shared node and a renderer
rule. B33 gives the alias observation for a Date at one slot below a
shared record or array of `MRA`. The renderer rule is still missing.
An identity read, such as `===` of two Dates or a Date as a lookup
argument, needs the alias partition of LLP 0133 B4 as a
declared read. A Date whose time value or shape changes during the
request needs a rule for the time of each visit. A shared invalid
Date needs B27 read for more than one slot. A Date-valued iterator
outcome, or a Date shared with a handle outcome or the base input,
stays outside. LLP 0156 B25, LLP 0161 B21 and LLP 0162 B49 give the
hint inventory, delivery and container lift. No model run checks
`MRDS`.

### B29: Same-holder shared records and arrays of fresh trees

Prose-only. This section admits one kind of shared node in the trees
of B19. It adds no leaf kind, no cycle and no sharing across holders.

**The class.** A **position** is a slot of a parent of the new work:
a field of `R`, a record key, an array index, a Map value, a Set
member or the result of a Promise. Define the **holder** `h(π)` of a
position `π` with the parent `p` as follows:

- `h(π)` is the list task `L` of `p` if `p` is a Map or a Set;
- `h(π)` is the task `q` of `p` if `p` is a Promise;
- `h(π)` is 0 if `p` is `R`, and `h(p)` if `p` is a record or an
  array of a tree.

Let `MRA` be `MRF` (B19) with one change to item 6. A record or an
array `X` of a tree can occur at `m ≥ 2` positions. Call `X` a
**shared node**. Every other node, and each Blob, Map, Set and
Promise, keeps one position, as in item 6.

**Single-occurrence relaxation.** Item 6 has three parts that `MRA`
relaxes, and only for a shared node and the nodes below it:

- "Each value of item 1 has no shared node" does not hold: `X` is a
  shared node;
- "Each node occurs once in the input, at one position" does not hold
  for `X`, which has `m` positions;
- "No node is reachable from another field, another tree" does not
  hold for `X` and the nodes below it, which are reachable through
  each position of `X`, so from two fields of `R` when `X` is at
  positions in two fields.

So `X` and the nodes below it are fresh and on no cycle (item 1
below), but not singly held. A node below `X` that is not itself
shared still has one position, a slot of its parent. The
other parts of item 6 stay: no authored code changes a node after the
request starts, and no node is reachable from the base input, an
outcome of a handle, a key or a hint argument. In addition:

1. **Acyclic.** The authored graph of the new work, with an edge from
   each parent to the node at each of its positions, is finite and
   acyclic.
2. **One holder.** All positions of `X` have one holder `H`, and each
   is a nested slot: no position of `X` is the result of a Promise.
   By induction on the graph from `R`, each node then has one holder
   at all of its positions, so `h` is well defined. A node below `X`
   has the holder of `X` if no chunk node is between, or else the task
   of the nearest such chunk node.
3. **Scope.** `X` can be at positions in two fields of `R`, in one
   tree, as the value of two keys of one Map, or below another shared
   node. Two positions of `X` in different holders, for example in a
   root field and in a Promise result, or in the lists `E` of two
   collections, are outside `MRA`. B30 admits one such kind.

A native Set cannot hold one object twice, so two positions of `X` in
one Set are not possible. No Map key is a node (item 3). The leaves
are those of B19, so B20–B28 do not apply to `MRA`.

**First home.** Let the **walk of `H`** be W1 for 0, W2 for `q` and
W3 for `L` (B19). Each inline node with holder `H` gets its first
visit in the walk of `H`, and the walk visits each slot of a node at
that first visit only. So the walk of `H` visits each position of `X`
once. The walk order is the own key order of records, the index order
of arrays and the order of each list `E` (B12, B13), so the first
position of `X` in that order, its **first home**, is fixed by the
input for the proposed first-home correspondence across schedules.

**Server: path entries.** Every key of the new work has no colon and
is not empty (B19 N4). Each parent in the walk of `H` has an entry:
`R` has its by-value entry at 0, each list `E` its entry at `L`, and
each record or array result its by-value entry at `q` (3505, 7800).
The proposed induction on depth uses the first-visit path write
(5059) below each record, array or pair parent with ID `H`. In
particular `X` at its first home writes the entry with the ID `H` and
the reference `$H:k1:…:kn`, where `k1 … kn` with `n ≥ 1` are the keys
from the value of the row of `H` to the first home, and `$H` is the
by-value reference of `H` in lowercase hex.

**Server: later visits.** At each later position of `X` the lookup
hits that entry (4998). `X` is a record or an array, so it has no
`then` function and the thenable arm does not run. The walk is of
kind W1–W3 after its own-root hit, so `modelRoot` is `null` (walk
lemma of B19) and not `X`. So the visit takes the plain hit arm. With
the ledger flag on, that arm calls `recordUnitReference` with the
running unit and the ID `H` (5054). The running unit of the walk of
`H` is the unit of `H` (B9 item 1, B19 creators; 7713), and each unit
has the ID of its task
(`Source packages/react-server/src/ReactFlightServer.js:1261@f732f2ad70f3`).
So the call returns at its test for the unit's own row
(`Source packages/react-server/src/ReactFlightServer.js:1275@f732f2ad70f3`)
and writes nothing. With the flag off, or with no unit, there is no
call or the call returns at once. The arm returns the string
`$H:k1:…:kn`
(`Source packages/react-server/src/ReactFlightServer.js:5057@f732f2ad70f3`),
and `resolveModel` puts that string in the row
of `H` and does not descend (3558). So:

- the walk visits the slots of `X` once, at the first home, and each
  node below `X` once;
- each later position reserves no ID or pending unit, makes no task,
  row, pair, outline or ledger write, and adds only the bytes of the
  string to the row of `H`;
- each hit reads only an entry that the same walk wrote, so the
  proposed B19 isolation keeps the added entries of `X` outside the
  reads of the base input, handles and other holders.

**Tokens, IDs, debt and order.** Each chunk node is visited once, so
the proposed charge and pending accounting uses `AR` of B19 with
one charge per node regardless of its number of positions. The rows, their IDs,
their creators, and the facts P1–P3 of B19 are those of the input of
`MRF` that has a short string at each later position of `X`. This
replacement is a candidate for comparing writer charges. It needs
distinct placeholders at Set member positions, avoiding the existing
members under SameValueZero, so the native list keeps its size and
order. The replacement and actual reference rows also need their own
length and allocation bounds. With these conditions, only the text of
the row of `H` changes. That row stays a model row with a newline end
and no length header, and the string is a JSON string, so it has no
raw newline. The proposed framing transfer uses the LLP 0100 cases under FIFO
partitions as in B5. The ID `H` in the string can change between schedules, as
other IDs can (B5). The first home and the keys do not change.

**Ledger flag.** The proposed B9 and B19 transfer adds this hit
case to item 3: a later visit of a shared node takes
the plain hit arm, and its call of `recordUnitReference` returns at
the own-row test. So each step keeps `J1`–`J6` of LLP 0156 B12. The
flag adds no ID, pending unit, row, dirty unit or dirty reference.

**Client.** Each later position holds a same-row alias of
LLP 0161 B11 S1 in the row of `H`: the path starts at the value of
that row, goes only through first-home slots of records, arrays,
lists `E` and pairs, with no alias, constructor or deleted field on it,
and ends at the inline shell of `X`. LLP 0161 B22 describes the parse,
the patches and delivery for these aliases. In short, the parse of
`H` leaves the placeholder at each alias, and the completion of that
parse writes the shell of `X` into each alias slot, before `H` is
initialized and before any wake of another chunk fills a slot of `H`.
The other uses of the row of `H` are those of B19, so the proposed group transfer adds and removes the self references
in the same parse.

**Observation.** The proposed comparison extends B19 by assigning
one decoded allocation to every position of a shared node. The decoded tree at a later position is the decoded
tree at the first home, by identity. For the **alias partition**, two
node positions are equivalent when they hold the same authored node.
The proposed comparison requires equivalence exactly when two
positions hold the same decoded object:

- an equivalent pair holds `X` at the first home and the patched shell
  of `X` at each later position;
- each inline node is allocated once, by the revival of its first
  home, each chunk node once (B19, once-only allocation), and an alias
  slot allocates nothing, so distinct authored nodes decode to
  distinct allocations.

The proposed alias observation compares the decoded and authored
partitions at every position, including below shared nodes. The decoded node members of
a Set are distinct, because the authored members are distinct. This is
the alias partition of LLP 0107 B3 and LLP 0117 B3, with no new
observation. The new nodes are disjoint from the base input, so the
partition of the base input is unchanged.

**Proposed completed agreement.** The B7 extension for `MRA` would
compare completed schedules over job orders, batches, read orders,
flush cuts, byte partitions and call interleavings. It needs the same
values, field presence, order and alias partition modulo renaming of
IDs, and correspondence with the authored tree.

**Proposed transfer.** The open B2–B9 extension for `MRA` targets the
B19 observation and the alias partition above in both ledger profiles. This gives no general all-order coverage credit or ruling.

**First missing obligations.**

- **A node shared across holders.** A later visit in another walk
  writes a path reference to a row of another task. With the flag on,
  the call of `recordUnitReference` then has another row and adds a
  dirty reference (1275), which needs a ledger bridge. The client
  needs a reference into another chunk that can still be blocked, and
  a readiness edge between distinct chunks (LLP 0161 A1). B30
  discharges this for a first home in the root row and other
  positions in Promise rows.
- **A shared Blob, Map, Set or Promise.** A hit of a Blob, Map or Set
  returns the entry of its first visit, and a Promise has the Promise
  reference. Each needs its own alias certificate. B31 gives one for a
  Map or a Set in one holder with a ready list, and B32 for one with
  its first home in the root row and its other positions in Promise
  rows. LLP 0164 gives one for a Promise at nested slots of one
  holder (`MRQ`), in an input with no shared node of `MRA`. A Promise
  shared across holders stays open.
- **A shared node at a Promise result.** Its position has the empty
  key of the row at `q`. Within one holder this needs a cycle.
- **Leaves of B20–B28 in `MRA`.** B33 composes the leaves of B20–B26.
  Invalid Dates and Dates at two slots are not composed here.
- **Hints and decoded convergence.** No hint inventory of LLP 0156 and no final-tree
  lift of LLP 0162 is given for `MRA`. The identity reads of a
  renderer are not declared.

No model run checks `MRA`.

### B30: Records and arrays shared from the root into Promise results

Prose-only. This section admits one kind of sharing across holders: a
record or an array with its first home in the root row and its other
positions in rows of Promises. It adds no leaf kind and no cycle.

**The class.** Use the positions, the holders and the walks of B29. A
record or an array `X` of a tree is a **cross-holder node** when its
positions do not all have one holder. Let `MRAX` be `MRA` with items 2
and 3 of B29 replaced, for the cross-holder nodes only, by these
items:

1. **Root first home.** At least one position of `X` has the holder 0,
   and each such position is a nested slot: a field of `R`, or a slot
   of a record or an array on a path from `R` that passes through no
   chunk node.
2. **Promise positions.** Each other position of `X` has the holder
   `q` of a Promise of a tree: it is the result of that Promise, or a
   nested slot of holder `q`.
3. **No list holder.** No position of `X` has a list task as its
   holder.

A slot of a cross-holder node has the holder 0, the holder of its
first home. With this rule `h` is well defined at each position, and
a node below `X` has the holder 0 if no chunk node is between, or
else the task of the nearest such chunk node. A shared node that is
not a cross-holder node keeps items 2 and 3 of B29, and a node with
one position keeps B19. Item 1 of B29 holds for the whole graph, with
an edge from each Promise to its result. Each Blob, Map, Set and
Promise keeps one position. The single-occurrence relaxation of B29
applies to each cross-holder node and the nodes below it, which are
also reachable from the result of each Promise that holds a position
of `X`. For example, `R` can have the fields `a: X` and
`p: Promise⟨X⟩`, or `a: [X]` and `p: Promise⟨{x: X}⟩`, and `X` can be
the result of two Promises beside a field of `R`.

**First home.** W1 visits the positions of `X` with the holder 0 in
the root job, as in B29. The first home of `X` is the first of them in
the walk order of W1, so the input fixes it. Only the retry of `q`
visits a position with the holder `q`: W4 if it is the result, and W2
otherwise. By N2 and P2 of B19 the retry of `q` runs in a work batch
after the job of the holder of its Promise, and so, by induction on
the nesting of Promises, after the root job. No list walk visits `X`
(item 3). The proposed correspondence uses the first home as the first visit of `X`, with Promise visits after the root job.

**Server: the entry of `X`.** At its first home `X` misses, and the
walk writes the path entry with the ID 0 and the reference
`$0:k1:…:kn`, where `k1 … kn` with `n ≥ 1` are the keys from the
value of row 0 to the first home (B29). `writeToDedupeMap` overwrites
an entry
(`Source packages/react-server/src/ReactFlightServer.js:4004@f732f2ad70f3`),
so each writer is checked:

- a path entry is written only at a miss (5059), and `X` has an entry
  after its first home;
- a new task registers its model (3505), and the models of the new
  tasks are `R`, a Promise, a list `E` and the task array of a Blob.
  The value reaction of a Promise sets the model of `q` to its result
  with no write
  (`Source packages/react-server/src/ReactFlightServer.js:1846@f732f2ad70f3`);
- a retry writes the by-value entry of an object result (7800), and a
  retry with the result `X` has a string result (below);
- the thenable arm writes a Promise reference (5034), and `X` has no
  `then` function;
- the other writers are excluded producer writers for `X`. Each writes
  the entry of a value that is not a node of the new work: a
  development debug stack of a client element
  (`Source packages/react-server/src/ReactFlightServer.js:2824@f732f2ad70f3`),
  an element (4799), the object that an element renders, which gets
  the entry of that element
  (`Source packages/react-server/src/ReactFlightServer.js:4888@f732f2ad70f3`),
  a decoded ledger total
  (`Source packages/react-server/src/ReactFlightServer.js:6199@f732f2ad70f3`)
  and development component information
  (`Source packages/react-server/src/ReactFlightServer.js:6338@f732f2ad70f3`).
  The class has no element and no authored ledger use (B1 item 6).
  The writes at 2824 and 6338 run only in a development build: 2824 is
  under `__DEV__`
  (`Source packages/react-server/src/ReactFlightServer.js:2805@f732f2ad70f3`),
  and 6338 is in a function that throws when `__DEV__` is false
  (`Source packages/react-server/src/ReactFlightServer.js:6273@f732f2ad70f3`).
  The profiling flag gates neither write. The pinned transport is the
  `NODE_PROD` bundle of the webpack Node server. That entry has only
  the bundle types `NODE_DEV` and `NODE_PROD`
  (`Source scripts/rollup/bundles.js:462@f732f2ad70f3`), and
  `NODE_PROD` is not a profiling bundle type
  (`Source scripts/rollup/build.js:290@f732f2ad70f3`). So that bundle
  sets `__DEV__` and `__PROFILE__` to false
  (`Source scripts/rollup/build.js:438@f732f2ad70f3`,
  `Source scripts/rollup/build.js:439@f732f2ad70f3`).

The proposed correspondence uses these writer cases to retain the
first-home entry for each later visit of `X`
(`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).

**Server: a nested slot of `q`.** Take a visit of `X` at a nested slot
of `q`, in W2. `modelRoot` is `null` there (walk lemma of B19), so the
visit takes the plain hit arm. With the flag on, the arm calls
`recordUnitReference` with the running unit, which is the unit of `q`
(7713), and the ID 0. It then returns `$0:k1:…:kn` (5057).
`resolveModel` puts that string in the row at `q` and does not descend
(3558).

**Server: the result of `q`.** Take the visit of `X` as the result of
`q`, in W4. `modelRoot` is `X`
(`Source packages/react-server/src/ReactFlightServer.js:7754@f732f2ad70f3`).
`X` has no `then` function, so the thenable arm does not run. The
lookup hits with `modelRoot` equal to `X`, so the visit takes the arm
of the current root. That arm compares the entry reference with `$q`
in lowercase hex. The entry reference has a colon, because `n ≥ 1`,
and `$q` has none, so they differ. With the flag on, the arm calls
`recordUnitReference` with the unit of `q` and the ID 0, and it
returns `$0:k1:…:kn`
(`Source packages/react-server/src/ReactFlightServer.js:5043@f732f2ad70f3`).
The render result is that string. The retry sets `modelRoot` to it
(`Source packages/react-server/src/ReactFlightServer.js:7778@f732f2ad70f3`),
writes no entry, runs no W2 and queues the row at `q` with `stringify`
of the string
(`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`).
That row is the JSON string `"$0:k1:…:kn"`. It starts with `"`, so it
is an untagged model row at `q`, as the row of a short scalar result
in B19.

So:

- the walks visit the slots of `X` once, at the first home in W1, and
  each node below `X` once;
- each Promise position of `X` that a walk visits reserves no ID or
  pending unit and makes no task, row, pair or outline. It adds only
  the bytes of the string to the row at `q`;
- the only reads of a root path entry by another walk are these hits
  of a cross-holder node. The walks of the base input and of the
  handles reach no new node in these cases. The proposed B19 isolation
  transfer relies on that disjointness.

**Tokens, IDs, debt and order.** Each chunk node is visited once. So
the rows, their IDs, their creators, the charges, `AR`, the pending
count and P1–P3 of B19 are those of the input of `MRF` with, at each
later position of each shared node, a short string. The hit returns
before the string branch of the walk, so the reference takes no text
row at any length. Only the text of row 0 and of the rows at the
Promises change. Each such row stays a model row with a newline end
and no length header, and each reference is a JSON string with no raw
newline. The proposed B5 transfer uses the LLP 0100 framing cases across
FIFO partitions. By P2 and induction, row 0 precedes each row at `q` in the
regular queue, so the target row of each cross-holder reference
precedes the row that holds it. The proposed cross-holder correspondence uses the fixed ID 0 and keys to align the text `$0:k1:…:kn` across schedules. The ID `q` of
the row can change between schedules (B5).

**Ledger flag.** With the flag on, each visited Promise position of a
cross-holder node makes one call of `recordUnitReference` with the
unit `uq` of `q`, whose ID is `q ≠ 0`, and the row 0. This is the step
of `recordUnitReference` for another row in the bridge of LLP 0156
B12. The first such call of the request creates the ledger state with
`null` declarations and `null` forwarded totals, if it is `null`. The
first call for `uq` finds no dirty reference and appends `uq` to the
dirty list, because its dirty deltas are `null`
(`Source packages/react-server/src/ReactFlightServer.js:1286@f732f2ad70f3`).
They are `null` when the unit is made (1261) and stay `null`, because
no authored ledger use writes a ledger entry (B1 item 6). The call then stores 0 as the dirty
reference of `uq`. A later call for `uq` returns at the test for a
repeated reference
(`Source packages/react-server/src/ReactFlightServer.js:1291@f732f2ad70f3`).
The ID 0 is reserved. Each other hit in a walk of `q` is a same-holder
hit or an own-root hit and writes nothing (B29, B19), so the dirty
references of `uq` are exactly the ID 0. The proposed ledger transfer requires preservation of `J1`–`J6`
of LLP 0156 B12. No authored ledger use occurs (B1 item 6), so the
declarations stay `null`. After the first such call the ledger state
is not `null`, so each completion passes the test for `null` state and
returns at the test for `null` declarations
(`Source packages/react-server/src/ReactFlightServer.js:6106@f732f2ad70f3`).
So no unit is declared, no reference is emitted and no ledger row is
queued. This is the buffered edge of LLP 0112 B8, with a path
reference instead of a Promise reference. The flag adds one dirty unit
per Promise whose walk visits a position of a cross-holder node and
one dirty reference to 0 on it, and no ID, pending unit, row or wait.
The ledger-off build makes no call and returns the same string, so J5
holds and the client gets the word of the ledger-off build. The
successful allocation premise of LLP 0156 B12 covers the retained
state.

**Client.** LLP 0161 B23 describes the parse and the delivery. In short,
the program can hold a chunk `q` only after it receives the value of
chunk 0, which motivates the proposed requirement that chunk 0 be `INITIALIZED` before parsing a row at `q`. At
each cross-holder reference, `getOutlinedModel` reads the path through
own fields of the first-home shells of the value of chunk 0 and
returns the allocation of `X` with no wait, no reference and no entry
on a resolve list. A row at `q` that is the reference alone completes in its
parse with that allocation as the value of `q`.

**Observation.** The proposed comparison extends B29 to Promise-result positions. For the alias partition, two node
positions are equivalent when they hold the same authored node, and
the result of a Promise is a position. The proposed comparison matches shared decoded objects exactly
with equivalent positions:

- an equivalent pair holds `X`: the allocation of the parse of row 0
  at the first home, the patched shell of `X` at each later position
  with the holder 0 (B29), and the value that the path read returns at
  each Promise position, which is that allocation;
- each inline node is allocated once, by the revival of its first
  home, and each chunk node once (B19, once-only allocation). An alias
  slot and a cross-holder read allocate nothing, so distinct authored
  nodes decode to distinct allocations.

The proposed comparison requires agreement of the decoded and
authored partitions at each position, including Promise results. A Promise whose result is
`X` decodes to a thenable that fulfills with the allocation at the
first home, which is the result slot of LLP 0107 B1 with its payload
identity. This is the alias partition of LLP 0107 B3, with no new
observation.

**Proposed completed agreement.** The B7 extension for `MRAX` would compare
the same schedule dimensions as B29 and needs the same values, presence, order and alias partition,
modulo renaming of IDs.

**Reachability and liveness obligations.**

- **Source reachability.** This section gives the arm that each
  admitted visit takes at the pin and the client step that each
  admitted reference takes. It does not show that a given input or
  schedule occurs, and it runs no probe.
- **Liveness.** Under the service of B8 and B19, each Promise is
  retried and its row is written, and the response closes only after
  that (B5). A cross-holder reference adds no pending unit and no
  wait, and the buffered ledger edge is never flushed or waited on. The proposed B19 progress transfer completes each group after its
  own Blob and list waits.

**Proposed transfer.** The open B2–B9 extension for `MRAX` targets the
observation of B19 and the alias partition above in both ledger profiles. This gives no general all-order coverage credit or ruling.

**First missing obligations.**

- **A position with a list holder.** The walk of a list is nested in
  the walk of its holder, so the first home depends on the place of
  the outline in that walk. The row at `L` is parsed nested in the
  parse of its holder. With the first home in the root, a reference in
  the row at `L` meets chunk 0 `BLOCKED` while chunk 0 waits on `L`: a
  cycle of readiness edges between distinct chunks, outside A1 of
  LLP 0161. With the first home in the list, the root row reads into
  a chunk that a Blob can block, a wait on a path into another chunk.
  A argument needs a certificate that excludes the wait, or the cycle
  step of a reference that is not a self reference.
- **A first home in a Promise row.** The retries of two Promises have
  any order (P1–P3 give none), so the first home and the ID in the
  reference change between schedules (LLP 0107, Model item 2). A argument
  needs an alias certificate indexed by the first retry, and a read
  into a chunk `q′` that can be a recipe or `BLOCKED` at the parse of
  the referring row, with a cross-chunk wait of LLP 0161 B4.
- **The other cases of B29.** Shared Blobs, Maps, Sets and Promises, a
  same-holder shared node at a Promise result, the leaves of B27 and
  B28, hints and the lift of LLP 0162 stay open for `MRAX`, with the
  same first missing premises. B35 composes the leaves of B20–B26.

No model run checks `MRAX`.

### B31: Same-holder shared Maps and Sets with ready lists

Prose-only. This section admits one more kind of shared node: a native
Map or Set with all of its positions in one holder and a list that is
ready at the parse of its holder. It adds no leaf kind, no cycle and
no sharing across holders.

**The class.** Use the positions, the holders and the walks of B29.
Let `MRM` be `MRA` with this change to item 6 of B19. A Map or a Set
`Y` of a tree can occur at `m ≥ 2` positions. Call `Y` a **shared
collection**. The single-occurrence relaxation of B29 applies to `Y`
and the nodes below it. In addition:

1. **One holder.** All positions of `Y` have one holder `H`, and each
   is a nested slot: a field of `R`, a record key, an array index, a
   Map value or a Set member. No position of `Y` is the result of a
   Promise, and no Map key is a node (B19 item 3).
2. **Ready list.** No Blob is below `Y` on a path that passes through
   no Promise. A path through records, arrays, pairs, Maps and Sets
   counts. A path through a Promise does not.
3. **Scope.** `Y` can be at positions in two fields of `R`, as the
   value of two keys of one Map, as a Set member and below another
   member of the same Set, below a shared node of B29 or below another
   shared collection, in one holder. Each Blob and Promise keeps one
   position. The cross-holder nodes of B30 are not in `MRM`.

Each Map and Set keeps item 3 of B19 and item 4 of B13. A node below
`Y` has the holder `L`, the list task of `Y`, if no other chunk node
is between, as in B19, for any number of positions of `Y`. These holder cases explain the proposed extension of `h` and B29 item 1 to the whole graph.

**First home.** The walk of `H` visits each position of `Y` once, in
its walk order, as in B29. The first of them is the first home of `Y`,
so the input supplies the candidate first home for the schedule comparison.

**Server: the entry comes before the list.** At its first home `Y`
misses (4998). `Y` has no own property, and its prototype is the
unmodified `Map.prototype` or `Set.prototype` (B13 item 4), so `Y` has
no `then` function and the thenable arm does not run. The parent has
an entry and the key has no colon, so the walk writes the path entry
of `Y` with the ID `H` and the reference `$H:k1:…:kn` (5059). Only
then does the walk take the Map or Set branch (5098, 5101). There
`serializeMap` or `serializeSet` makes the list `E` with `Array.from`,
and `outlineModel` creates the list task `L` with the model `E`, a
`null` key path and no implicit slot
(`Source packages/react-server/src/ReactFlightServer.js:4234@f732f2ad70f3`).
So `createTaskWithID` writes the entry of `E` at `L`
(`Source packages/react-server/src/ReactFlightServer.js:3512@f732f2ad70f3`),
and `outlineModel` retries `L` at once (4226). So:

- the entry of `Y` has the ID `H`, not `L`, and its reference names the
  slot of the first home in the row of `H`. That slot holds `$Q` or
  `$W` with the hex ID `L`;
- the walk of `L` visits `E`, not `Y`, so `Y` is the parent of no
  visit and of no path entry. No reference passes through `Y`.

**Server: no writer replaces the entry.** Take the writers of B30.
A path entry is written only at a miss, and `Y` has an entry after its
first home. The models of the new tasks are `R`, a Promise, a list
`E` and the task array of a Blob, and each `E` is a new array, not
`Y`. A retry writes the by-value entry of its result (7800): the
retry of `L` has the result `E`, and no Promise has the result `Y`
(item 1). The thenable arm does not run for `Y`. The excluded
producer writers of B30, the element write at 4888 among them, write
no entry of a node. The proposed correspondence uses these cases to
retain the first-home entry for later visits of `Y` (4998).

**Server: later visits.** At a later position, the walk of `H` is of
kind W1–W3 after its own-root hit, so `modelRoot` is `null` (walk
lemma of B19), and the visit takes the plain hit arm. With the ledger
flag on, the arm calls `recordUnitReference` with the running unit and
the ID `H` (5054). The retry of `H` sets the running unit to the unit
of `H` (7713). The nested retry of each list task sets the unit of
that task and then restores the earlier unit
(`Source packages/react-server/src/ReactFlightServer.js:7724@f732f2ad70f3`).
So after each outline, the running unit of the walk of `H` is again
the unit of `H`, and the call returns at the test for the unit's own
row (1275). The arm returns `$H:k1:…:kn` (5057), and `resolveModel`
does not descend (3558). So:

- `L` is reserved once, at the first home, with one ID, one pending
  unit, one task and one list row. Its creator is the unit of `H`
  (B19);
- each later position makes no outline, task, ID, pending unit, row,
  pair or ledger write. It adds only the bytes of the string to the
  row of `H`;
- the walk of `L` visits `E` once, so each node below `Y` is visited
  once. Each hit reads only an entry of the same walk, so the dedupe
  isolation of B19 holds.

**Tokens, IDs, debt and order.** As in B29, each chunk node is visited
once. The rows, their IDs, their creators, the charges, `AR`, the
pending count and P1–P3 of B19 are those of the input of `MRF` with a
short string at each later position of each shared node and each
shared collection. The row at `L` precedes the row of `H` in the
regular queue (B19). Only the text of the row of `H` changes. It stays
a model row with a newline end and no length header, and each
reference is a JSON string with no raw newline. The proposed B5 transfer uses the LLP 0100 framing cases across
FIFO partitions. The ID `H` in the
string can change between schedules (B5). The first home and the keys
do not change.

**Ledger flag.** The proposed transfer uses B9 and the ledger
cases of B29. Each later visit
of a shared collection is a same-holder hit, and its call returns at
the own-row test. So each step keeps `J1`–`J6` of LLP 0156 B12, and
the flag adds no ID, pending unit, row, dirty unit or dirty reference.

**Client.** LLP 0161 B24 describes the parse, the patches and the
delivery. In short, the row at `L` is complete before the row of `H`,
and it is parsed only at the one marker of `L`, nested in the parse of
`H`. By item 2 that parse ends `INITIALIZED`, so the marker maps the
list once, with `createMap` or `createSet`, and the first-home slot
holds the new collection after the revival. Each later position is a
same-row alias of LLP 0161 B11 whose path ends at that slot. The
completion of the parse of `H` writes the collection into each alias
slot, before `H` is `INITIALIZED`.

**Byte cuts.** The proposed transfer quantifies over every byte
partition of the word. A model row is parsed only when it is complete
(LLP 0100), and the row at `L`
precedes the row of `H`, so at each parse of `H` the row at `L` is
complete. Item 2 is a fact of the input, not of the schedule. The proposed readiness transfer requires the list of `Y` to be
ready at the parse of `H` across those byte partitions, batches and
read orders.

**Observation.** The proposed comparison extends B29 to shared collections. Two node positions are equivalent when they hold
the same authored node. The proposed comparison matches shared decoded objects exactly
with equivalent positions:

- an equivalent pair of a shared collection holds the collection that
  the mapper made at the first home, at the first home and at each
  alias slot;
- each collection is made once, by the mapper at its one marker, each
  other chunk node and inline node once (B19, once-only allocation),
  and an alias slot allocates nothing. So distinct authored nodes
  decode to distinct allocations.

A Map value or a Set member at an alias slot of a list is the
collection itself, because the mapper of that list reads the patched
list (LLP 0161 B22). Each decoded collection has the entries or members
of its list in order (B13). The proposed comparison requires agreement with the authored
partition at each position of the new work. This is the alias
partition of LLP 0107 B3 and LLP 0117 B3, with no new observation.

**Proposed completed agreement.** The B7 extension for `MRM` would compare
the same schedule dimensions as B29 and needs the same values, presence, order and alias partition,
modulo renaming of IDs.

**Reachability and liveness obligations.**

- **Source reachability.** This section gives the arm that each
  admitted visit takes at the pin and the client step that each
  admitted alias takes. It does not show that a given input or
  schedule occurs, and it runs no probe.
- **Liveness.** It needs normal completion: A2 of LLP 0161 and the
  service of B8 and B19. Under these premises the list of each shared
  collection adds no wait, and each alias is patched in the parse that
  holds it. The proposed B29 progress transfer completes each group after
  its own Blob and list waits.

**Proposed transfer.** The open B2–B9 extension for `MRM` targets the
observation of B19 and the alias partition above in both ledger profiles. This gives no general all-order coverage credit or ruling.

**First missing obligations.**

- **A deferred first-home list.** If a Blob is below `Y` on a path
  with no Promise, the list of `Y` can be `BLOCKED` at the marker. The
  first-home slot is then a slot that waits at the parse of `H`.
  LLP 0161 B11 S3 covers a self patch only when it reads no slot that
  waits, and B11 S4 puts each self patch of `H` before each fill of a
  waiting slot of `H`. So no order certificate shows that an alias slot
  gets the collection. A argument needs such a certificate. This case is
  outside `MRM`, and this LLP makes no claim on its result.
- **A collection shared across holders.** For example two Sets, a list
  and its holder, or the root and a Promise row. The first missing
  premises are those of B30 for positions with a list holder and for
  first homes in Promise rows. B32 admits a ready list with its first
  home in the root row and its other positions in distinct Promise
  rows.
- **The other cases.** Shared Blobs and Promises, a shared node at a
  Promise result, the leaves of B27 and B28 and the cross-holder nodes
  of B30 in `MRM` stay open. B35 composes the leaves of B20–B26.
  LLP 0164 admits a same-holder shared Promise
  only in an input with no shared Map or Set (`MRQ`), so a Promise
  shared with `MRM` and a Promise shared across holders stay open.
- **Hints and decoded convergence.** No hint inventory of LLP 0156 and no final-tree
  lift of LLP 0162 is given for `MRM`. The lift is deferred.

No model run checks `MRM`.

### B32: Maps and Sets shared from the root into Promise results

Prose-only. This section admits one kind of collection shared across
holders. It combines B30 and B31: a native Map or Set with a ready
list, its first home at an inline slot of the root row, and its other
positions in the rows of distinct Promises. It adds no leaf kind and
no cycle.

**The class.** Use the positions, the holders and the walks of B29.
Let `MRMX` be `MRA` with this change to item 6 of B19. A Map or a Set
`Y` of a tree can occur at `m ≥ 2` positions. Call `Y` a
**cross-holder collection**. The single-occurrence relaxation of B29
applies to `Y` and the nodes below it. In addition:

1. **Root first home.** Exactly one position of `Y` has the holder 0.
   It is a nested slot: a field of `R`, or a slot of a record or an
   array on a path from `R` that passes through no chunk node.
2. **Distinct Promise rows.** Each other position of `Y` has the
   holder `q` of a Promise of a tree. It is the result of that
   Promise, or a nested slot of holder `q`: a slot of a record or an
   array on a path from the result of `q` that passes through no chunk
   node. No two positions of `Y` have one holder, so the Promises of
   the other positions are distinct. Each of them is an exact native
   Promise that fulfills (Boundary contract).
3. **No list holder.** No position of `Y` has a list task as its
   holder. So `Y` is not a Map value or a Set member, and no Map key
   is a node (B19 item 3).
4. **Ready list.** Item 2 of B31: no Blob is below `Y` on a path that
   passes through no Promise.
5. **Scope.** The cross-holder nodes of B30 and the shared collections
   of B31 are not in `MRMX`. Each Blob and Promise keeps one position.
   The shared nodes of B29 stay, each in one holder.

Each Map and Set keeps item 3 of B19 and item 4 of B13. A node below
`Y` has the holder `L`, the list task of `Y`, if no other chunk node
is between, as in B31. This is the proposed holder definition for
the graph in B29 item 1 with Promise-to-result edges.
For example, `R` can have the fields `a: Y` and `p: Promise⟨Y⟩`, or
`a: {m: Y}`, `p: Promise⟨{y: Y}⟩` and `r: Promise⟨[Y]⟩`.

**First home and Promise scheduling.** W1 visits the first home in the
root job. Only the retry of `q` visits a position with the holder `q`:
W4 if it is the result, and W2 otherwise. By N2 and P2 of B19 the
retry of `q` runs in a work batch after the job of the holder of its
Promise, and so, by induction on the nesting of Promises, after the
root job. No list walk visits `Y` (item 3). The proposed correspondence uses the first home as the first visit of `Y`, with other visits in their Promise walks after the root job. The retries of the
Promises have any order (P1–P3 give none), and each of them visits one
position of `Y`.

**Server: the entry, then the list.** At its first home `Y` misses
(4998). As in B31, `Y` has no `then` function, so the thenable arm
does not run. The parent has an entry and the key has no colon (B29),
so the walk writes the path entry of `Y` with the ID 0 and the
reference `$0:k1:…:kn` (5059). The keys `k1 … kn` with `n ≥ 1` go from
the value of row 0 to the first home. Only then does the walk take the
Map or Set branch (5098, 5101). `serializeMap` or `serializeSet` makes
the list `E`, and `outlineModel` creates the list task `L` with a
`null` key path and no implicit slot (4234). So `createTaskWithID`
writes the entry of `E` at `L` (3512), and `outlineModel` retries `L`
at once (4226). The retry sets the running unit to the unit of `L` and
then restores the unit of the root task (7724). So:

- `L` is reserved once, in the root job, with one ID, one pending
  unit, one task and one list row. With the flag on, its unit has the
  unit of the root task as its creator (B19). The first-home slot in row 0 holds `$Q` or `$W`
  with the hex ID `L`;
- the walk of `L` visits `E`, not `Y`, so no path entry has `Y` as its
  parent, and no reference passes through `Y`.

**Server: no writer replaces the entry.** Take the writers of B30. A
path entry is written only at a miss, and `Y` has an entry after its
first home. The models of the new tasks are `R`, a Promise, a list `E`
and the task array of a Blob, and each `E` is a new array, not `Y`.
The value reaction of a Promise sets the model of `q` to `Y` with no
write (1846). A retry writes the by-value entry of an object result
(7800). The retry of `L` has the result `E`, and a retry with the
result `Y` has a string result (below). The thenable arm does not run
for `Y`. The excluded producer writers of B30 write no entry of a
node. The proposed correspondence uses these cases to retain the
first-home entry for later visits of `Y` (4998).

**Server: a nested slot of `q`.** Take a visit of `Y` at a nested slot
of `q`, in W2. `modelRoot` is `null` there (walk lemma of B19), so the
visit takes the plain hit arm. With the flag on, the arm calls
`recordUnitReference` with the running unit, which is the unit of `q`
(7713), and the ID 0. It returns `$0:k1:…:kn` (5057) before the Map
or Set branch. `resolveModel` puts that string in the row at `q` and
does not descend (3558).

**Server: the result of `q`.** Take the visit of `Y` as the result of
`q`, in W4. `modelRoot` is `Y` (7754). `Y` has no `then` function, so
the thenable arm does not run. The lookup hits with `modelRoot` equal
to `Y`, so the visit takes the arm of the current root. The entry
reference has a colon, because `n ≥ 1`, and `$q` has none, so they
differ. With the flag on, the arm calls `recordUnitReference` with the
unit of `q` and the ID 0. It returns `$0:k1:…:kn` (5043) before the Map
or Set branch. The retry sets `modelRoot` to that string (7778),
writes no entry, runs no W2 and queues the row at `q` with `stringify`
of the string (7817, 7818). That row is the JSON string
`"$0:k1:…:kn"`, an untagged model row at `q`, as in B30.

So:

- the list of `Y` is made once, at the first home. Each Promise
  position of `Y` makes no outline, list, task, ID, pending unit, row,
  pair or ledger unit. It adds only the bytes of the string to the row
  at `q`;
- the walk of `L` visits `E` once, so each node below `Y` is visited
  once;
- the only reads of a root path entry by another walk are these hits.
  The walks of the base input and of the handles reach no new node,
  which is the premise for the proposed B19 isolation transfer.

**Tokens, IDs, debt and order.** Each chunk node is visited once. So
the rows, their IDs, their creators, the charges, `AR`, the pending
count and P1–P3 of B19 are those of the input of `MRF` with a short
string at each Promise position of each cross-holder collection. The
hit returns before the string branch of the walk, so the reference
takes no text row at any length. Only the text of the rows at the
Promises changes. Each such row stays a model row with a newline end
and no length header, and each reference is a JSON string with no raw
newline. The proposed B5 transfer uses the LLP 0100 framing cases across
FIFO partitions. The row at `L` precedes row 0 in the regular queue (B19). By P2
and induction, row 0 precedes each row at `q`. These cases explain the proposed target-before-holder order and reference correspondence, using ID 0 and the fixed keys for `$0:k1:…:kn`. It does not name `L`. The ID `q` of the row can change between
schedules (B5).

**Ledger flag.** The proposed transfer uses the ledger cases of B30. Each Promise position
of a cross-holder collection makes one call of `recordUnitReference`
with the unit `uq` of `q` and the row 0. The first such call of the
request creates the ledger state, if it is `null`. The first call for
`uq` appends `uq` to the dirty list, because its dirty deltas are
`null` (1286), and stores 0 as its dirty reference. A later call for
`uq`, from a position of another cross-holder collection in the same
row, returns at the test for a repeated reference (1291). Each other
hit in a walk of `q` is a same-holder hit or an own-root hit and
writes nothing (B29, B19). So the dirty references of `uq` are
exactly the ID 0, never `L`. The declarations stay `null`, and each
completion returns at the test for `null` declarations (6106). So no
unit is declared, no reference is emitted and no ledger row is queued.
This is the buffered edge of LLP 0112 B8. The unit of `L` gets no
dirty reference from a Promise position in this source case. The
proposed bridge needs preservation of `J1`–`J6` of LLP 0156 B12. The ledger-off build makes no call and returns the same
string in the proposed J5 comparison.

**Client.** LLP 0161 B25 describes the parse and the delivery. In short,
the row at `L` is complete before row 0, and it is parsed only at the
one marker of `L`, nested in the parse of row 0. By item 4 that parse
ends `INITIALIZED`, so the marker maps the list once, and the
first-home slot holds the new collection `Y′` after the revival of
row 0. The program can hold a chunk `q` only after it receives the
value of chunk 0, which motivates the proposed requirement that chunk 0 be `INITIALIZED` before parsing a row at `q`. At each reference, `getOutlinedModel` reads the path through own
fields of the first-home shells of the value of chunk 0 and returns
`Y′` with no wait, no reference and no entry on a resolve list. A row
at `q` that is the reference alone completes in its parse with `Y′`
as the value of `q`.

**Byte cuts.** The proposed transfer quantifies over every byte
partition of the word. A model row is parsed only when it is complete
(LLP 0100). The row at `L`
precedes row 0, and row 0 precedes each row at `q`. Item 4 is a fact
of the input, not of the schedule. The proposed framing transfer requires the list of `Y` to be ready at the parse of row 0 and chunk 0 to be `INITIALIZED` before parsing a row at `q`. General transfer across byte cuts, batches and read orders remains open.

**Observation.** The proposed comparison extends B30 to cross-holder collections. Two node positions are equivalent when they hold
the same authored node, and the result of a Promise is a position.
The proposed comparison matches shared decoded objects exactly
with equivalent positions:

- an equivalent pair of a cross-holder collection holds `Y′`: the
  collection that the mapper made at the first home, and at each
  Promise position the value that the path read returns, which is
  `Y′`;
- each collection is made once, by the mapper at its one marker, and
  each other chunk node and inline node once (B19, once-only
  allocation). A cross-holder read allocates nothing. So distinct
  authored nodes decode to distinct allocations.

`Y′` has the entries or members of its list in order (B13). A Promise
whose result is `Y` decodes to a thenable that fulfills with `Y′`,
which is the result slot of LLP 0107 B1 with its payload identity. The proposed comparison requires agreement with the authored
partition at each position, including Promise results. This is the alias partition of
LLP 0107 B3 and LLP 0117 B3, with no new observation.

**Proposed completed agreement.** The B7 extension for `MRMX` would compare
the same schedule dimensions as B29 and needs the same values, presence, order and alias partition,
modulo renaming of IDs.

**Reachability and liveness obligations.**

- **Source reachability.** This section gives the arm that each
  admitted visit takes at the pin and the client step that each
  admitted reference takes. It does not show that a given input or
  schedule occurs, and it runs no probe.
- **Liveness.** It needs normal completion: A2 of LLP 0161 and the
  service of B8 and B19. Under these premises each Promise is retried
  and its row is written, and the response closes only after that
  (B5). The list of a cross-holder collection adds no wait, a
  reference adds no pending unit and no wait, and the buffered ledger
  edge is never flushed or waited on. The proposed B19 progress transfer completes each group after
  its own Blob and list waits.

**Proposed transfer.** The open B2–B9 extension for `MRMX` targets the
observation of B19 and the alias partition above in both ledger profiles. This gives no general all-order coverage credit or ruling.

**First missing obligations.**

- **A deferred first-home list.** If a Blob is below `Y` on a path with
  no Promise, the list of `Y` can be `BLOCKED` at the marker. The
  first-home slot then holds the placeholder of a slot that waits
  after the revival of row 0, and only the wake of `L` fills it. A
  argument needs to show that this fill writes `Y′` into the slot that
  the path read reaches before chunk 0 is `INITIALIZED`. This section
  gives none, and this LLP makes no claim on that result.
- **Two positions in one holder.** A second position of `Y` in the root
  row is a same-row alias of B31 beside the reads of this section, and
  a second position in one row at `q` is a second read in that row.
  Each combination needs its own argument. B34 gives it for ready lists.
- **Aliases into the internals of a collection.** A reference whose
  path goes into the list `E` of `Y` has the holder `L`, which items 2
  and 3 exclude. The first missing premises are those of B30 for
  positions with a list holder.
- **The other cases.** First homes in Promise rows, shared Blobs and
  Promises, the leaves of B27 and B28, cycles and hostile or malformed
  inputs stay open. B34 admits the cross-holder nodes of B30 and the
  shared collections of B31 in one input with `MRMX`, and B35 adds the
  leaves of B20–B26.
- **Hints and decoded convergence.** No hint inventory of LLP 0156 and no final-tree
  lift of LLP 0162 is given for `MRMX`. The lift is deferred.

No model run checks `MRMX`.

### B33: Leaves of `MRD` in same-holder shared records and arrays

Prose-only. This section combines the leaves of B20–B26 with the
shared records and arrays of B29. It adds no leaf kind, no shared kind
and no holder kind.

**The class.** Let `MRAD` be `MRD` (B26) with the change of B29 to
item 6 of B19, under items 1–3 of B29. So a record or an array `X` of
a tree can be at `m ≥ 2` positions, all nested slots of one holder `H`,
with no cycle. The leaves are those of `MRD`: long texts (B20),
`undefined` (B21), special numbers at value positions (B22) and as
Map keys and Set members (B23), BigInt values (B24), BigInt keys and
members (B25), and fresh valid Dates at value positions (B26), each
with the premises of its section. Every other node, each Blob, Map,
Set and Promise, and each new Date keeps one position. Invalid Dates
(B27), Dates at two slots (B28), and the shared nodes of B30–B32 are
not in `MRAD`.

A leaf is not a node, so it has no identity in the walk (B20 item 1).
Call the parent and the key of a leaf its **slot**. A leaf below `X`
is at one slot of `X` or of a node below `X`. That slot is reachable
through each position of `X`, but it is one slot. No leaf is at a
position of `X`, because each position of `X` holds `X`. A Date below
`X` is a Date that is shared through a shared record (B28, first
missing obligations). Here it is still at one slot.

**Reduction.** Let `ρ(I)` be the input of `MRD` that has a short
string at each later position of each shared node of an input `I` of
`MRAD`, under the placeholder and bound conditions of B29. Each leaf
of `I` is at the same slot in `ρ(I)`. The argument compares the two
walks at those slots and accounts for the later visits of B29.

**Server: first home and paths.** The walk of `H` visits each slot of
a node at the first visit of that node only (B29, first home). A leaf
step makes no lookup, writes no path entry and reads no `modelRoot`
(B19 short scalar, B20, B21, B22 and B24 steps). A nested Date is
converted by `resolveModel` before the render, so it gets no entry
either (B26, B28, no Date entry). So the leaf steps do not read or
write the dedupe map. The first home of each shared node, its path
entry and its reference `$H:k1:…:kn` are those of `ρ(I)`. Each key
`ki` names a slot that holds a record, an array, a list `E` or a pair.
No path goes to or through a leaf.

**Server: later visits.** At each later position of `X` the walk of
`H` takes the plain hit arm of B29 and visits no slot of `X`. So no
long text below `X` takes a second ID or pair, no Date below `X` gets
a second `toJSON` call (3572), and no leaf marker below `X` is written
again. The hit arm returns the string `$H:k1:…:kn` (5057).
`renderModel` returns it as it is
(`Source packages/react-server/src/ReactFlightServer.js:4636@f732f2ad70f3`),
and `resolveModel` returns a value that is not an object with no
further step
(`Source packages/react-server/src/ReactFlightServer.js:3653@f732f2ad70f3`).
So the reference does not reach the string branch (5250). With 1024
or more units it takes no text row (5265), and with a final `Z` it
takes no Date test.

**Tokens, IDs and debt.** Let `nT` be the number of slots of the
authored graph that hold a long text, each slot counted once,
whatever the number of positions of the nodes above it. Each such slot
is visited once, at the first visit of its parent, so it takes one ID
and two pending units, as in B20. So

`AT = A0 + nP + nC + Σβ (1 + mβ + hβ) + nT ≤ 2^31 - 1`,

with each term counted over slots or nodes, not over paths. The other
leaves reserve nothing (B21–B26), and the later positions reserve
nothing (B29). The lifetime pending count and the debt are those of
`ρ(I)`. In one job the IDs are in visit order (B20), and no later
position reserves one. The tee pair counter is as in B20.

**Ledger flag.** A leaf step makes no ledger call and reads no unit
(B20–B26). Each later visit calls `recordUnitReference` with the unit
of `H` and the ID `H`, and the call returns at the own-row test (B29).
The proposed ledger transfer requires preservation of `J1`–`J6`
of LLP 0156 B12. The flag adds no ID,
pending unit, row, dirty unit or dirty reference.

**Text pairs and publication.** The holder of a long-text slot below
`X` is `H` if no chunk node is between the slot and `X`, or else the
task of the nearest such chunk node (B29 item 2). By P4 of B20 its
pair is pushed in the walk of that holder, before the row of that
holder, and only that row names `t`. If that holder is a list below
`X`, its row precedes the row of `H` (P1). If it is a Promise below
`X`, its row is the row at `q`. No alias names `t`. The proposed P1–P4 transfer requires the pair before its referring
row across cuts and partitions (B20), using the rows and pairs of
`ρ(I)`. Only the text of the row of `H` changes, by the
alias strings, so LLP 0100 frames each row as in B29.

**Client: deletion and alias slots.** The plain-record branch of
`reviveModel` deletes a field only when its revived value is
`undefined` (6551). An alias slot holds the placeholder `null` from the
revival until the completion of the parse of `H`
(`Source packages/react-client/src/ReactFlightClient.js:2396@f732f2ad70f3`,
LLP 0161 B11 S2). `null` is not `undefined`, so the revival keeps each
alias slot (6548). A deleted field held `undefined`, a leaf, so it is
on no alias path. Array, list and pair indices are written back and
never deleted (B21). So R-087 removes no key of an alias path and no
alias slot.

**Client: readiness.** Each leaf below `X` takes its own case once, in
the parse of the row of its own holder. If no chunk node is between
the leaf and `X`, that row is the row of `H`, and the leaf is in the
one first-home shell of `X` or of an inline node below it. If a list
or a Promise below `X` holds the leaf, that row is the row at `L` or
at `q`, which is revived in its own parse, not in the shell of `X`.
`"$t"` reads a text chunk that is `INITIALIZED` at every parse of its
holder (B20), `$undefined` returns `undefined` (B21), the
special-number and BigInt markers return their values (B22–B25), and
`$D` allocates a Date (B26). LLP 0161 B13–B19 give the delivery of
each leaf kind.
`"$t"` is a readiness edge to a ready chunk and never waits. The other
markers name no chunk. So the leaves add no wait, and the count of the
handler of `H` is `s + e` with `e` the count of `ρ(I)` (LLP 0161 B11
S2, B22). At the completion each alias slot gets the shell of `X`,
with its leaves already in place, before `H` is `INITIALIZED`. A long
text, special-number or BigInt Map key is fixed before the mapper runs
(B20, B23, B25).

**Observation.** The proposed comparison uses the `MRD` observation at each slot
and B29 alias partition at each node position:

- two node positions hold one decoded object exactly when they hold
  one authored node (B29);
- each leaf slot holds the decoded leaf of B20–B26: the string, the
  value `undefined` at an index, a pair or a result, a SameValue
  special number or BigInt, or a native Date with the authored epoch;
- R-087 removes each `undefined` field of each plain record once, in
  the one shell of that record, so each position of a shared record
  shows the same record. R-087 is not applied elsewhere;
- a leaf slot below `X` is read through each position of `X` in one
  shell. So all paths to that slot give the same value. For a Date
  this is the one allocation of its one marker (B26). This follows
  from the node partition. It is not a Date identity observation, and
  this section adds none.

**Proposed completed agreement.** The B7 extension for `MRAD` would compare
the same schedule dimensions as B29 and needs the same values, presence, order, R-087 projection,
Date kind and epoch at each slot, and alias partition, modulo renaming
of IDs. DS of B26 is needed only for claims on
producer bytes at a Date slot.

**Proposed transfer.** The open B2–B9 extension for `MRAD` targets the
observation of `MRD` and the alias partition above in both ledger profiles. This gives no general all-order coverage credit or ruling.

**First missing obligations.**

- **Invalid and shared Dates in `MRA`.** B27 below `X` needs DN for a
  `"$Dnull"` result and a reading of its `null` slots beside aliases.
  A Date at two slots beside a shared node needs B28 read with the
  alias partition.
- **A renderer rule for a Date below `X`.** The renderer rule of the
  obligation in B28 is not given.
- **Leaves in `MRAX`, `MRM` and `MRMX`.** Not composed here.
- **Hints and decoded convergence.** No hint inventory of LLP 0156 and no final-tree
  lift of LLP 0162 is given for `MRAD`. The lift is deferred.

No model run checks `MRAD`.

### B34: The compatible union of `MRA`, `MRAX`, `MRM` and `MRMX`

Prose-only. This section puts the shared nodes of B29–B32 in one
input. It also lets a cross-holder record, array, Map or Set have
several positions in the root row and several positions in one
Promise row. It adds no leaf kind, no cycle and no list holder for a
cross-holder node.

**The class.** Use the positions, the holders and the walks of B29.
Let `MRAMX` be `MRA` with this change to item 6 of B19. Any finite
number of records, arrays, Maps and Sets of the trees can be shared.
Each shared node `Z` is one of these kinds:

1. **Same-holder node or collection.** All positions of `Z` have one
   holder `H`, and each is a nested slot. If `Z` is a Map or a Set, its
   list is ready (item 2 of B31). These are the shared nodes of B29
   and the shared collections of B31.
2. **Cross-holder node or collection.** At least one position of `Z`
   has the holder 0, and each such position is a nested slot on a path
   from `R` that passes through no chunk node. Each other position has
   the holder `q` of an exact native Promise of a tree that fulfills:
   it is the result of `q`, or a nested slot of holder `q`. No position
   has a list holder. If `Z` is a Map or a Set, its list is ready
   (item 2 of B31). These are the cross-holder nodes of B30 and the
   cross-holder collections of B32, without the rule "exactly one
   position of `Y` has the holder 0" of item 1 of B32 and the rule
   "no two positions of `Y` have one holder" of its item 2.

A slot of a cross-holder record or array has the holder 0 (B30). A
node below a Map or a Set `Y` has the holder `L` of `Y` if no other
chunk node is between (B31). These rules give the candidate definition of `h` for the proposed extension of B29 item 1, including the edge from each Promise to its result. Each Blob and each Promise keeps one position. The
leaves are those of B19, so the leaves of B20–B28 and of `MRAD` (B33)
are not in `MRAMX`.

**Whole-result lemma.** If a cross-holder node `Z` is the result of
`q`, then `Z` has exactly one position with the holder `q`. argument: a
nested slot of holder `q` is a slot on a path from the result of `q`
through no chunk node. The result is `Z`, and each slot of `Z` has the
holder 0 (a record or an array) or `L` (a Map or a Set). So no slot
has the holder `q`. So "several positions in one Promise row" means
several nested slots, in W2.

**First home.** W1 visits each position with the holder 0 in the root
job, in walk order. So the first home of each cross-holder `Z` is the
first of them, and the input fixes it. By N2 and P2 of B19 the retry
of `q` runs in a work batch after the job of the holder of its
Promise, and so, by induction on the nesting of Promises, after the
root job (B30). No list walk visits a cross-holder `Z`. A same-holder
`Z` has its first home in the walk of its one holder, as in B29 and
B31. The proposed correspondence uses the same first home across schedules and the reference text determined by the input up to the B5 renaming of `H`. For a cross-holder node the
text `$0:k1:…:kn` has no renamed ID.

**Server: one entry per shared node.** The dedupe map is keyed by the
object. Each writer in the list of B30 writes the entry of its own
value, so a write for one shared node never changes the entry of
another. For each `Z` the writer audit of B30 (records and arrays) or
of B32 (Maps and Sets) applies unchanged. A path entry is written only
at a miss (5059). Task entries (3512) are written for `R`, Promises,
lists `E` and Blob task arrays. A retry writes the by-value entry of
an object result (7800), and a retry whose result is a cross-holder
`Z` gets a string from the hit (5043), so it writes nothing at 7800.
The thenable arm does not run for `Z`, and the excluded producer
writers are outside the class. The proposed writer correspondence uses 4998 to account
for a later visit of `Z` hitting its first-home entry.

**Server: proposed path correspondence.** The walk cases explain why a path entry would
pass only through first-home slots:

- a path entry is written at the first visit of a node, with the
  entry of its parent (5059). The parent is then in its own first
  visit. So each parent on a path is at its first home;
- a later visit of a shared node returns the reference string (5043,
  5057), and `resolveModel` does not descend (3558). So no node below
  a later position is visited there, and no entry has an alias slot or
  a cross-holder read slot on its path;
- a Map or a Set takes its branch (5098, 5101) after its entry is
  written, and the walk of `L` visits `E`, with the by-value entry `$L`
  (3512). So no path entry has a Map or a Set as its parent, and no
  reference names a slot of `E` through `Y`;
- a Promise has the entry `$@q` (5034), and its result has the entry
  `$q` (7800) or, as a cross-holder node, its first-home entry. So no
  path from row 0 passes through a Promise, and no reference into
  row 0 names a Promise row;
- a Blob is a leaf of the walk.

The proposed correspondence requires both `$0:k1:…:kn` and a same-row reference
`$H:k1:…:kn` to name a chain of first-home records and arrays ending at the node’s
first-home slot. The parents on the chain are
records and arrays. The last slot holds a record, an array, or the
marker `$Q` or `$W` of a ready list.

**Server: later positions.**

- A later position in the walk of the holder `H` of its first home is
  a same-holder hit: the plain hit arm (5054, 5057). With the flag on,
  `recordUnitReference` gets the unit of `H` and the ID `H`, and it
  returns at the test for the unit's own row
  (`Source packages/react-server/src/ReactFlightServer.js:1279@f732f2ad70f3`).
  The running unit is the unit of `H`, because the retry of `H` sets
  it (7720) and each nested list retry restores it (7724). This
  includes each later root position of a cross-holder `Z`, with
  `H` = 0.
- A later position of a cross-holder `Z` at a nested slot of `q` is a
  plain hit in W2 with the unit of `q`. It returns `$0:k1:…:kn` (5057).
- A cross-holder `Z` as the result of `q` takes the arm of the current
  root (5043) in W4, and the row at `q` is the JSON string (7817,
  7818).

No later position makes an outline, list, task, ID, pending unit, row,
pair or ledger unit. The list of each shared Map or Set is reserved
once, at its first home.

**Tokens, IDs, debt and order.** Each chunk node is visited once. So
the rows, their IDs, their creators, the charges, `AR`, the pending
count and P1–P3 of B19 are those of the input of `MRF` with a short
string at each later position of each shared node. Each changed row
is a model row with a newline end and no length header, and each
reference is a JSON string with no raw newline, which is the premise for the proposed LLP 0100 framing transfer
across FIFO partitions. Each row at `L` precedes the row of
its holder (B19). Row 0 precedes each row at `q` (P2 and induction).
These orders put the root row before a cross-holder path read and the
list row before its marker. A same-holder reference instead needs the
intra-row patch order of B29 or B31. Receipt of an earlier row by itself
does not establish initialization.

**Ledger flag: one deduplicated dirty reference to row 0.** Take the
unit `uq` of a Promise `q`. The only calls of `recordUnitReference`
with `uq` and a row other than `q` come from cross-holder hits in the
walk of `q`, and each has the row 0. A same-holder hit in the walk of
`q` has the row `q` and returns at 1279. A same-holder hit in a nested
list walk uses the unit of that list (7720). Shared Promises are
outside, so the Promise arm with another ID (5021) does not run. So:

- the first call for `uq` finds no dirty reference and appends `uq` to
  the dirty list once, because its dirty deltas are `null` (1286). It
  then stores the number 0 as the dirty reference of `uq`;
- each later call for `uq`, from another position of the same node or
  of another cross-holder node in the same row, finds the number 0 and
  returns at the test for a repeated reference
  (`Source packages/react-server/src/ReactFlightServer.js:1291@f732f2ad70f3`).
  The stored 0 is a number, not `null`, so the test for no reference
  does not take it;
- so the dirty reference of `uq` is exactly the number 0 if the walk
  of `q` has a cross-holder hit, and `null` otherwise. `uq` is on the
  dirty list at most once, and no Set is made.

The root unit and each list unit get no dirty reference: each hit in
their walks is a same-holder hit or an own-root hit. The declarations
stay `null`, and each completion returns at the test for `null`
declarations (6106). This is the buffered edge of LLP 0112 B8. The proposed flag transfer needs each case to preserve `J1`–`J6`
of LLP 0156 B12. The ledger-off case skips or returns from the call.
The proposed J5 comparison needs the same reference strings.

**Client.** LLP 0161 B27 describes the parse and the delivery.

**Observation.** The proposed comparison adds this alias partition to B19. Two node positions are equivalent when they hold the same
authored node, and the result of a Promise is a position. The proposed comparison matches shared decoded objects exactly
with equivalent positions:

- at the first home of `Z` the parse of the holder row allocates `Z′`:
  the inline shell, or the collection that the mapper makes at the one
  marker of a ready list;
- at each same-row alias the completion of the parse of that row
  writes `Z′` (LLP 0161 B22, B24);
- at each cross-holder reference the path read returns `Z′`
  (LLP 0161 B23, B25), also for several references in one row at `q`;
- each inline node and each chunk node is allocated once (B19), and
  an alias slot or a read allocates nothing.

The proposed alias correspondence compares the decoded partition with the authored
partition across all shared positions, including Promise results. This is the alias
partition of LLP 0107 B3 and
LLP 0117 B3, with the result slots of LLP 0107 B1, with no new
observation.

**Proposed completed agreement.** Compare two completed schedules
of an input of `MRAMX` with any job order, batch composition, read completion order,
flush cut, byte partition and interleaving of calls. The open B7 obligation compares
the two decoded observations by values, presence, order and alias partition, modulo
renaming of IDs.

**Reachability and liveness obligations.**

- **Source reachability.** This section gives the arm that each
  admitted visit takes at the pin and the client step that each
  admitted reference takes. It does not show that a given input or
  schedule occurs, and it runs no probe.
- **Liveness.** It needs normal completion: A2 of LLP 0161 and the
  service of B8 and B19. Under these premises each Promise is retried
  and its row is written before close (B5). Each list of a shared
  collection is ready, a reference adds no pending unit and no wait,
  and the buffered ledger edge is never flushed or waited on. The proposed liveness
  obligation uses the B19 release conditions for each group after its own Blob and list
  waits.

**Open obligations.** The proposed B2–B9 transfer to `MRAMX` concerns both ledger
profiles, the observation of B19 and the alias partition above. All-order coverage correspondence for
this family remains open.

**First missing obligations.**

- **A deferred first-home list.** As in B31 and B32.
- **A position with a list holder, a first home in a Promise row, and
  aliases into a list `E`.** As in B30 and B32.
- **Shared Blobs and Promises, the leaves of B20–B28, cycles, and
  hostile or malformed inputs.** Not in this section. B35 composes the
  leaves of B20–B26, and B36 the shared Promises of LLP 0164 B12.
- **Hints and decoded convergence.** No hint inventory of LLP 0156 and no final-tree
  lift of LLP 0162 is given for `MRAMX`. The lift is deferred.

No model run checks `MRAMX`.

### B35: Leaves of `MRD` in `MRAMX`

Prose-only. This section combines the leaves of B20–B26 with the
shared nodes of B34. It adds no leaf kind, no shared kind and no
holder kind. It reuses the reduction and the leaf steps of B33.

**The class.** Let `MRAMXD` be `MRAMX` (B34) with the leaves of `MRD`
(B26): long texts (B20), `undefined` (B21), special numbers at value
positions (B22) and as Map keys and Set members (B23), BigInt values
(B24), BigInt keys and members (B25), and fresh valid Dates at value
positions (B26). Each leaf has the premises of its section. A leaf can
be at a slot of any node of B34, a slot of a list `E` or of a pair
included, and at the whole result of a Promise. A cross-holder node is
never a leaf, so a whole result is a leaf, a cross-holder node or an
unshared node, as in B19 and B34. Each Blob, each Promise and each
Date keeps one position. `MRAD` (B33), and `MRAX`, `MRM` and `MRMX`
with these leaves, are subsets of `MRAMXD`. Invalid Dates (B27), Dates
at two slots (B28), Date keys and members, shared Promises, and the
cases outside B34 are not in `MRAMXD`.

**Slots and holders.** A leaf is not a node (B20 item 1). Its slot is
its parent and key. Each slot is one slot of the authored graph,
whatever the number of positions of the shared nodes above it. The
holder of a slot is the holder of its parent by the rules of B34: 0
for a slot of a cross-holder record or array, `L` for a slot of `E` or
of a pair of a Map or a Set `Y`, `q` for a nested slot of `q` or the
result of `q`, and `H` for a slot of a same-holder node with no chunk
node between. So `h` is well defined on slots, and P4 of B20 reads
each slot with this holder.

**Reduction.** Let `ρ(I)` be the input of `MRD` that has a short string
at each later position of each shared node of `I`, as in B33 and B34.
The proposed reduction preserves each leaf's slot and holder under
the placeholder and bound conditions of B29.

**Server: first homes and paths.** A leaf step makes no lookup, writes
no path entry and reads no `modelRoot` (B20–B25). A nested Date is
converted before the object branch (B26). A whole-result Date misses
the dedupe map, because the Date is at one position, so no earlier
visit wrote its entry. Its parent is the empty root, which has no
entry, so the visit writes no path entry (5059, B26). Thus the leaf
steps leave the map unchanged, including the unsuccessful lookups
for a whole-result Date. The first home of each shared node, its path entry and
its reference are those of B34. The proposed B34 path transfer requires that each
parent on a path is a first-home record or array, and the last slot
holds a record, an array or the marker of a ready list. No path goes
to or through a leaf.

**Server: later positions.** Each later position of a shared node
takes the plain hit arm (5054, 5057) or, at a whole result, the arm of
the current root (5043), as in B34. It visits no slot of that node.
So no leaf below it is visited again: no long text takes a second ID
or pair, no Date gets a second `toJSON` call, and no marker is written
again. The reference is returned with no further step, so it does not
reach the string branch (5250), the text test (5265) or the Date test
(B33).

**Tokens, IDs, debt and the pair counter.** Let `nT` be the number of
long-text slots of the authored graph, each slot counted once. Each
such slot is visited once, at the first visit of its parent, which is
in the first-home walk of each shared node above it. So it takes one
ID and two pending units (4332, B20). So `AT = AR + nT ≤ 2^31 - 1`,
where `AR` is the count of B19 for the input of `MRF` that has a short
string at each later position of each shared node and at each leaf
slot (B34). The other leaves reserve nothing (B21–B26). The later
positions reserve nothing (B34). There is no tee, so the pair counter
of `queueAtomicPair` changes no step (B20).

**Queue order per authored slot.** The pair of a long-text slot is
pushed once, in the job of the holder of that slot, at the visit of
that slot in the first-home walk, before the row of that holder (P4
of B20):

- holder 0, a root slot or a slot below a cross-holder node: in the
  root job, before row 0. Row 0 precedes each row at `q` (B34);
- holder `L`, a slot of `E` or of a pair of a shared Map or Set, or a
  slot below it with no other chunk node between: in the walk of `E`
  in the one retry of `L`, at its first home, before the row at `L`.
  That row precedes the row of the holder of `Y` (P1);
- holder `q`: in W2 or W4, before the row at `q`;
- holder `H` of a same-holder node: as in B33.

The reference `"$t"` occurs once, at the slot, in the row of its
holder. No alias or cross-holder reference names `t`. The proposed
P1–P4 transfer uses the rows and pairs of `ρ(I)` and requires the
pair before the unique referring row under the cuts and partitions
of B20. Later-position reference strings affect the row text, and
the proposed framing uses the LLP 0100 cases through B34.

**Ledger flag.** A leaf step makes no ledger call and reads no unit
(B20–B26). The calls of `recordUnitReference` are those of B34. So the
dirty reference of each Promise unit is at most the number 0, and each
step keeps `J1`–`J6` of LLP 0156 B12. The ledger-off build gives the
same strings.

**Native collection keys and members.** The list `E` of each Map or Set
holds the keys and members of `[[MapData]]` or `[[SetData]]` in order,
once, at the first home (B13, B31). A key or a member can be a short
scalar, a long text, `undefined`, `NaN`, `Infinity`, `-Infinity` or a
BigInt. Negative zero is never a key or a member (B23). A Date is
never a key or a member (B26). The keys of each Map and the scalar
members of each Set are distinct by SameValueZero, and so by
SameValue, because no key or member is negative zero (B20 item 3,
B21, B23, B25). The client revives each key and member in place in
the parse of the row at `L` (B20, B21, B23, B25), and the mapper runs
once at the one marker (2821). So `new Map` and `new Set` add each key
and member once, in list order, with the authored size. A later
position of `Y` reads that one collection. It does not run the mapper
again.

**Dates.** Each Date is fresh, valid, at one value position and not a
key or a member (B26). A Date below a shared node is at one slot of
its first home. It is converted once, with one `toJSON` call, in the
job of its holder. Its parent at that visit is the authored node, so
the test of the original slot sees the Date (5259, 5260). Its marker
is in the row of that holder only. A whole-result Date is converted in
W4 and misses the dedupe map. So the time value at each slot is the
authored one. DS is needed only for claims on producer bytes (B26). No
Date identity observation is added.

**Client: R-087, first-home keys and placeholders.** The plain-record
branch deletes a field only when its revived value is `undefined`
(6548, 6551). Array, list and pair indices are never deleted (6532).
A path read checks that each key is an own field of a plain record or
array (2783). So R-087 is safe for each path:

- each key on a path and the last key hold a record, an array or a
  ready-list marker. Their revived value is the shell, the array or
  the collection (2821), never `undefined`. So R-087 keeps each
  first-home key;
- each same-row alias slot holds the placeholder `null` until the
  completion of the parse of its holder (2396). `null` is not
  `undefined`, so R-087 keeps each alias slot, and the self patch
  writes the node into it;
- each cross-holder reference revives to the node `Z′` in its parse
  (LLP 0161 B27), so its slot is kept;
- a deleted field held `undefined`, a leaf. A leaf is never on a path.

So R-087 cannot remove or change a first-home key, a key on a path, an
alias slot or a placeholder. Each deletion is in the one shell of its
record. Each position of a shared record shows that one shell, and
each cross-holder read sees it after chunk 0 is `INITIALIZED`, with
its deletions done.

**Client: readiness.** Each leaf is revived once, in the parse of the
row of its holder. `"$t"` is an edge to a text chunk that is
`INITIALIZED` at each parse of its holder (B20), and the other markers
name no chunk (B21–B26). So the leaves add no wait. A list with leaf
keys, values or members is still ready: item 2 of B31 is unchanged,
and its parse ends `INITIALIZED`. The count of each handler is that of
`ρ(I)`. LLP 0161 B28 gives the delivery.

**Observation.** The proposed comparison uses the `MRD` observation at each leaf
slot and the B34 alias partition at each node position, including
Promise results:

- two node positions hold one decoded object exactly when they hold
  one authored node (B34);
- each leaf slot holds the decoded leaf of B20–B26;
- R-087 removes each `undefined` field of a plain record once, in its
  one shell. It is not applied elsewhere;
- a leaf slot below a shared node is read through each position of
  that node, in one decoded object. For a Date this is its one
  allocation. This is not a Date identity observation.

**Proposed completed agreement.** The B7 extension for `MRAMXD` would compare
the same schedule dimensions as B29 and needs the same values, presence, order, R-087 projection, Date kind and epoch at
each slot, keys and members in order, and alias partition, modulo the
renaming of IDs.

**Reachability and liveness obligations.**

- **Source reachability.** This section gives the arm of each admitted
  step at the pin. It does not show that an input or a schedule
  occurs. It runs no probe.
- **Liveness.** It needs normal completion, as in B34. Each text pair
  is pushed in a job and written by a flush, which releases its two
  pending units (B20). The proposed B34 progress transfer uses leaves with no added wait
  and targets completion after each group’s own Blob and list waits.

**Proposed transfer.** The open B2–B9 extension for `MRAMXD` targets
the `MRD` observation and B34 alias partition in both ledger profiles.
The source cases supply no general all-order coverage credit and add no ruling.

**First missing obligations.**

- **Invalid and shared Dates.** B27 and B28 in `MRAMX`, as in B33.
- **A renderer rule for a Date below a shared node.** As in B28.
- **Date keys and members.** As in B26.
- **Shared Promises.** B36 composes the shared Promises of
  [LLP 0164](0164-flight-same-holder-shared-promise.explainer.md) B12
  with `MRAMXD` (`MRAMQXD`). Other shared Promises stay open.
- **The cases outside B34.** As in B34.
- **Hints and decoded convergence.** No hint inventory of LLP 0156 and no final-tree
  lift of LLP 0162 is given for `MRAMXD`. The lift is deferred.

No model run checks `MRAMXD`.

### B36: Shared Promises of `MRQXD` in `MRAMXD`

Prose-only. This section puts the shared Promises of
[LLP 0164](0164-flight-same-holder-shared-promise.explainer.md) B12
in one input with the shared nodes and the leaves of B35. It adds no
leaf kind, no holder kind and no shared kind. The kinds S and X are
those of LLP 0164 B12.

**The class.** Let `MRAMQXD` be `MRD` (B26) with this change to item 6
of B19. Any finite number of records, arrays, Maps, Sets and Promises
of the trees can be shared. Each Blob, each Date and each node that is
not shared keeps one position. In addition:

1. **Positions are authored slots.** A position is one slot `(p, k)`
   of the authored graph: a field of `R`, a record key, an array
   index, a Map value, a Set member or the result of a Promise. A slot
   of a shared parent is one position, whatever the number of paths to
   that parent. The holder of a slot is the holder of its parent at the
   first home of that parent, by the rules of B34 and B35: 0 for a
   slot of `R` or of a cross-holder record or array, `L` for a slot of
   a list `E` or of a pair of a Map or a Set, `q` for the result of
   `q` and for a slot of a node with the holder `q`, and `H` for a
   slot of a same-holder node with the holder `H`. The paths through
   which a slot is reachable do not change its holder.
2. **Structural kinds.** Each shared record, array, Map or Set is a
   same-holder node or collection or a cross-holder node or
   collection, as in items 1 and 2 of B34, with the holders of item 1.
   Each shared Map or Set has a ready list (item 2 of B31).
3. **Promise kinds.** Each shared Promise is of kind S or of kind X
   (LLP 0164 B12), with the holders of item 1. A kind S Promise has all
   of its positions at nested slots of one holder `H`, which is 0, a
   Promise task `q′` or a list task `L`. A kind X Promise has its first
   home at a nested slot of holder 0, at least one position at a
   nested slot of the holder `q′` of another Promise, and no position
   with a list holder. No position of a Promise is the result of a
   Promise (B19 item 4). Each Promise is exact, fresh and successful
   (LLP 0164 B1 item 3).
4. **Leaves.** The leaves are those of `MRD`, each with the premises
   of its section, at the slots that B35 admits. A leaf is not a node,
   so each leaf is at one slot.
5. **Acyclic.** The union graph, with an edge from each parent to the
   node at each of its positions and an edge from each Promise to its
   result, is finite and acyclic.

The two structural kinds are disjoint (B34), and the two Promise kinds
are disjoint (LLP 0164 B12). A Promise is not a record, an array, a Map
or a Set, so the four kinds are disjoint. `MRAMXD` (B35) and `MRQXD`
(LLP 0164 B12) are subclasses of `MRAMQXD`. For example, `R` can have
the fields `a: Z`, `b: [P, S, S]` and
`p: Promise⟨{z: Z, x: P, y: [Y, Y]}⟩`. Here `Z = {s: S, t: τ}` is a
cross-holder record with a long text `τ`, `S` is a kind S Promise with
the holder 0 at three slots, one of them the slot `(Z, s)`, `P` is a
kind X Promise, and `Y = Map⟨1n ↦ T, NaN ↦ T⟩` is a same-holder Map
with the holder of `p`, whose two values hold the kind S Promise `T`
with the holder `L` of `Y`. The slot `(Z, s)` has the holder 0, also
when it is read through the row of `p`.

**Reduction.** Let `ρ(I)` be the input of `MRD` that has a short string
at each later position of each shared node and each shared Promise of
an input `I`. Each leaf, each Blob and each Date is at the same slot in
`ρ(I)`, with the same holder, and each node and Promise is at its first
home in the proposed reduction. The placeholder and bound conditions
of B29 apply to later Promise positions too. The explanation compares
the walks at their corresponding authored slots, with the additional
later visits below.

**First homes.** The cited source cases motivate the proposed induction on the walk:

- a walk visits the slots of a node only at the first visit of that
  node. A later position of a shared node returns a reference string
  (5043, 5057), a later position of a shared Promise returns `$@q`
  (5021), and `resolveModel` does not descend into either (4636,
  3653). The proposed walk correspondence uses one retry per
  Promise task (LLP 0164 B2) and one visit per authored slot, in the
  walk of its holder on the first visit of its parent;
- each task is made in the walk of a holder: a Promise task at the
  first visit of its Promise (LLP 0164 B2), a list task at the first
  home of its Map or Set, which retries it at once in that walk (4226,
  B31), and a Blob task at its one slot. By N2 and P2 of B19 the retry
  of a Promise task runs in a work batch after the job in which the
  task is made. The proposed induction uses item 5 and Promise
  nesting to order each retry after the root job;
- so the first home of each same-holder node, collection and kind S
  Promise is its first position in the walk of its holder, and the
  first home of each cross-holder node, collection and kind X Promise
  is its first position in W1. Each visit of a position with the
  holder `q′` is in the one retry of `q′`, after the root job.

The proposed first-home correspondence uses the walk order set by the input (B29, first home). A first home can be a slot of
another shared node, at the first visit of that node. For example the
first home of `S` above is `(Z, s)`, in W1 at the first home of `Z`.

**Server: entries.** The dedupe map is keyed by the object. A shared
node gets its path entry at its first home (5059). A shared Promise
gets `{q, $@q}` (3512, 5034) and no path entry, because the thenable
arm (5000) returns before the object arm. The proposed entry correspondence uses the cases of B30 and B32 for nodes and collections and LLP 0164 B2 and B11 for Promises:

- each writer writes the entry of its own value, and a path entry is
  written only at a miss (5059);
- the task entries (3512) are those of `R`, of a Promise at its first
  visit, of a list `E` and of a Blob task array;
- a retry writes the by-value entry of an object result only (7800).
  The result of a Promise is a leaf, an unshared node or a
  cross-holder node or collection, and the render of the last gives a
  string (below). The value reaction writes no entry (1846);
- the leaves add no key (B35).

The proposed later-visit correspondence uses the first-home entry for a shared node and
the task entry for a shared Promise, which reads `{q, $@q}`
(`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).

**Path lemma.** The proposed path transfer uses the B34 cases with one addition. A
Promise has no path entry, and its result is walked from the empty
root by the retry of its task. The proposed transfer starts a path entry below a
Promise result at `$q` (7800) or uses the first-home entry of a cross-holder node. Its
path condition excludes Promise, alias, cross-holder read and waiting slots (Blob slots
and markers of lists that can be `BLOCKED`), as well as leaves. A candidate path is a
chain of first-home records and arrays ending at a first-home record, array or
ready-list marker. This condition excludes `$@q` slots throughout.

**Server: later visits.** Each later visit is one of these, and only
these:

- **A same-holder node or collection, or a later root position of a
  cross-holder one.** The plain hit arm (5054, 5057) calls
  `recordUnitReference` with the unit of the holder `H` and the ID
  `H`, and the call returns at the own-row test
  (`Source packages/react-server/src/ReactFlightServer.js:1279@f732f2ad70f3`).
- **A cross-holder node or collection at a nested slot of `q′`.** The
  plain hit arm in W2 calls `recordUnitReference` with the unit `uq′`
  of `q′` and the ID 0, and returns `$0:k1:…:kn` (5057).
- **A cross-holder node or collection as the whole result of `q′`.**
  In W4 `modelRoot` is `Z`
  (`Source packages/react-server/src/ReactFlightServer.js:7754@f732f2ad70f3`).
  `Z` has no `then` function. The entry reference has a colon and
  `$q′` has none, so the arm of the current root
  (`Source packages/react-server/src/ReactFlightServer.js:5043@f732f2ad70f3`)
  calls `recordUnitReference` with `uq′` and the ID 0, and returns
  `$0:k1:…:kn`. The retry sets `modelRoot` to that string (7778),
  writes no entry (7800), and queues the row at `q′` with `stringify`
  of the string (7817, 7818). By the whole-result lemma of B34 that row
  is the string alone. The proposed transfer uses the same one-retry condition for an
  unshared `q′` and a shared Promise of either kind.
- **A shared Promise of either kind.** The lookup hits, the context
  test is false (5006), and `modelRoot` is `R`, the result of the row,
  a list `E` or `null`, never `P`, because no Promise result is a
  Promise. So the visit takes the reuse arm (5015) and calls
  `recordUnitReference` with the running unit and the ID `q`
  (`Source packages/react-server/src/ReactFlightServer.js:5022@f732f2ad70f3`).
  It returns `$@q` (5021), with no read of `P.status` and no descent.

No later visit makes a task, ID, pending unit, reaction, outline, list,
row, pair or path entry. A leaf step makes no lookup that hits and no
ledger call (B35, LLP 0164 B10). Each other hit is an own-root hit with
no call (B19, ledger item 3).

**Ledger flag: the dirty references of each unit.** Each retry sets the
running unit to the unit of its own task
(`Source packages/react-server/src/ReactFlightServer.js:7720@f732f2ad70f3`)
and restores the earlier unit on exit
(`Source packages/react-server/src/ReactFlightServer.js:7724@f732f2ad70f3`),
and a nested list retry restores the unit of the walk around it. So the
running unit at a later visit is the unit of the row that holds the
position (1176). Take the unit `u` of a row `r`. The calls
`recordUnitReference(u, x)` with `x ≠ r` are exactly these:

- **`u0`, with `r = 0`.** `x = q` for each kind S Promise with the
  holder 0, and for each kind X Promise with a later position in
  row 0. A structural hit in row 0 has `x = 0 = r` and returns at 1279;
- **`uq′`.** `x = q` for each kind S Promise with the holder `q′` and
  for each kind X Promise with a position in the row at `q′`, and
  `x = 0` for each cross-holder node or collection with a position in
  that row, at a nested slot or as the whole result. A same-holder hit
  with the holder `q′` returns at 1279;
- **`uL`.** `x = q` for each kind S Promise with the holder `L`. No
  cross-holder node, collection or Promise has a list holder, and a
  same-holder hit with the holder `L` returns at 1279.

The proposed ledger relation takes the dirty references of `u` to
be the union of the IDs of the kind S Promises of its row, the IDs of the kind X Promises with a later
position in its row, and the ID 0 when its row is a Promise row with a
cross-holder position. The steps are those of
`recordUnitReference`
(`Source packages/react-server/src/ReactFlightServer.js:1275@f732f2ad70f3`).
The first call for `u` appends `u` to the dirty list once, because its
dirty deltas are `null` (1286), and stores the number `x`. A call with
the same number returns at the test for a repeated reference (1291).
A call with another ID replaces the number with a Set of both IDs
(1294), and a later call adds a new ID once or returns. The test for
no reference compares with `null`, and the test for one ID is a type
test, so the number 0 is stored and kept like any other ID. A Promise
unit that records 0 and the ID of a Promise, in either order, gets a
Set that holds 0. This replaces the remark of B34 that no Set is
made: in `MRAMQXD` a Set can be made, and it can hold 0.

Each ID is reserved before its call: 0 at the start, and `q` at the
first visit of its Promise, which precedes later visits in the
proposed walk correspondence. The flag bridge needs each call to
preserve `J1`–`J6` of LLP 0156 B12. J3 admits one reserved ID or a
set of reserved IDs. The declarations stay `null`, so each completion
returns at the buffered test
(`Source packages/react-server/src/ReactFlightServer.js:6106@f732f2ad70f3`),
before the loop over the dirty list. No unit is declared, no reference
is emitted and no ledger row is queued (LLP 0112 B8, buffered edge).
The order of the dirty list and of a Set depends on the order of the
retries, and no step reads it. The ledger-off build makes no call and
would return the same strings under the proposed J5 correspondence,
with no additional ID, pending unit, row, wait or service dependency.

**Tokens, IDs and debt.** Each Promise, list and Blob is a chunk node
and reserves once, at its first visit, and each long-text slot reserves
once, at the first visit of its parent. So
`AT = AR + nT ≤ 2^31 - 1`, where `AR` is the count of B19 for `ρ(I)`,
with `nP` the number of distinct Promise nodes (LLP 0164 B4), and `nT`
is the number of long-text slots of the authored graph, each counted
once. The lifetime pending count adds `2 nT`. The later positions
reserve nothing. The pending unit of each `q` is paid only when its row
is written, and the two units of each pair at its flush. The response
does not close while one of them is pending (B19, B20). This motivates the proposed requirement that each row at `q` and
each pair be written before close.

**Order and FIFO.** The proposed reduction uses the rows, IDs,
creators and P1–P4 ordering of `ρ(I)`. Only the text of each row that holds a later position
changes. Each reference is a JSON string with no raw newline, and each
changed row stays a model row with a newline end and no length header,
which is the premise for the proposed LLP 0100 framing transfer
across FIFO partitions. The order
facts are these:

- each list row precedes the row of its holder (P1);
- the proposed target-before-holder order uses P2 and the induction cases for row 0 and each row at `q`;
- for kind S the row of `H` precedes the row at `q` (P2). For kind X
  only row 0 precedes the row at `q`, and a row at `q′` can come before
  or after it (LLP 0164 B11). No step of the explanation uses an order
  between the row at `q′` and the row at `q`;
- the pair of each long-text slot is pushed once, in the walk of the
  holder of that slot, before the row of that holder (P4). The marker
  `"$t"` is in that one row. No alias, cross-holder reference or `$@q`
  names `t`. The regular queue is FIFO under every flush cut
  (LLP 0135 B5), and the regular loop writes a pair in one step (B20).
  The proposed FIFO transfer requires each pair to precede its
  unique referring row.

**Client.** LLP 0161 B29 describes the parse and the delivery. In short:

- the proposed LLP 0164 B12 transfer uses one retained chunk per
  `q` for each `$@q` revival;
- the proposed readiness condition requires chunk 0 to be
  `INITIALIZED` at each Promise-row parse, regardless of Promise
  sharing or the number of `$@` markers for the chunk.
  The argument goes through the exposure of the chunk in a delivered
  value, not through the number of `$@`;
- the proposed list condition requires each shared Map or Set list
  to end `INITIALIZED` at its marker, with `$@` adding no use;
- each first-home slot keeps its value from the revival on, each self
  patch runs before its chunk is `INITIALIZED`, and each cross-holder
  read returns the decoded node with no wait.

**Client: R-087.** The proposed transfer of B35 includes the
Promise slots. The plain-record branch deletes a field only when its revived
value is `undefined` (6548, 6551). A `$@q` slot holds a chunk, which is
an object, an alias slot holds the placeholder `null` until its patch,
a cross-holder read slot holds the decoded node, and each key on a path
holds a record, an array or a collection. An `undefined` result of `q`
is the value of chunk `q`, not a record field. So R-087 deletes only an
`undefined` field of a plain record, once, in the one shell of that
record. It never deletes a path key, an alias slot, a read slot or a
Promise slot.

**Maps and Sets.** Map keys are leaves or short scalars (B19 item 3),
distinct by SameValueZero, and no key is negative zero (B35). A Map
value or a Set member can be a leaf, a short scalar, a node or a
Promise. A kind S Promise with a list holder can be a Map value or a
Set member. A kind X Promise and a cross-holder node or collection
cannot, because they have no list holder. The decoded members of each
Set are distinct:

- the leaf and scalar members are distinct by SameValueZero as
  authored, and they are primitives;
- a Promise member decodes to its chunk. Distinct Promises have
  distinct chunks (LLP 0164 B7), and a native Set holds one Promise at
  most once;
- a node member decodes to its one allocation, and distinct authored
  nodes decode to distinct allocations (B34). A member at an alias slot
  of the list row is patched before the mapper reads `E` (LLP 0161
  B24).

No primitive is SameValueZero to an object, and a chunk is not a
decoded node. So `new Set` adds each member once and `new Map` adds
each key once, in list order, with the authored size. The mapper runs
once for each list (B15).

**Dates.** Each Date is valid, fresh, at one value position, and not a
key or a member (B26). A nested Date is converted once, with one
`toJSON` call, in the walk of the holder of its slot, and a later
position above it visits no slot (B35). A Date that is the whole result
of a Promise, shared or not, misses the dedupe map, writes no path
entry, and is one `$D` in the row at `q` (LLP 0164 B10). The proposed registration correspondence would deliver that one
Date to each registration on the chunk. The comparison is kind
and epoch. No Date identity observation is added.

**Observation.** The proposed comparison uses `MRD` at each leaf
slot, B34 at each structural position including Promise results,
and LLP 0164 B7 at each Promise position. It requires that two
positions share a decoded object or chunk exactly when they share
the corresponding authored node or Promise. A chunk is not a
decoded node, so the two partitions do not mix. A Promise below a
shared node is at one slot. It is read through each position of that
node in one decoded object, so it is one chunk, by the node partition.
R-087 is applied at plain-record fields only. This is the alias
partition of LLP 0107 B3 and LLP 0117 B3 with the result slots and the
Promise handle identity of LLP 0107 B1, with no new observation.

**Proposed completed agreement.** The B7 extension for `MRAMQXD`
would compare completing schedules over job orders, batches, read
orders, flush cuts, byte partitions, Promise retry orders and call
interleavings. The target observation includes the same values,
presence, order, R-087 projection, SameValue special numbers and
BigInts, Date kind and epoch by slot, collection keys and members in
order, Promise outcomes and both alias partitions, modulo renaming
of IDs.

**Reachability and liveness.** These are separate results.

- **Source reachability.** This section gives the arm of each admitted
  step at the pin. It does not show that an input or a schedule
  occurs. It runs no probe.
- **Liveness.** It needs normal completion: A2 and A5 of LLP 0161 B1,
  the service of B8 and B19, the fulfillment of each Promise
  (LLP 0164 B1 item 3), and the flush service that writes each pair
  (B20). Under these premises the one value reaction of each Promise
  runs, each `q` is retried once, its row is written and its pending
  unit is paid, each pair is written, and the close follows. `$@q`, the
  references, the leaves and the buffered ledger edge add no wait, and
  each list of a shared Map or Set is ready in the proposed
  correspondence. The candidate completion uses `ρ(I)` to target
  progress after each group’s own Blob and list waits.

Liveness does not give reachability, and agreement does not give
liveness.

**Proposed transfer.** The open B2–B9 extension for `MRAMQXD`
targets the `MRD` observation, B34 alias partition and LLP 0164 B7
Promise alias partition in both ledger profiles. The source cases
supply no general all-order coverage credit and add no ruling or observation.

**First missing obligations.** Each case is outside `MRAMQXD`.

- **A cross-holder position with a list holder,** for a node, a
  collection or a Promise. As in B30, B32 and LLP 0164 B11.
- **A first home in a Promise row** for a cross-holder node, a
  collection or a Promise. As in B30 and LLP 0164 B11.
- **A list of a shared Map or Set that can be `BLOCKED` at its
  first-home marker.** As in B31 and B32.
- **Shared Blobs.** As in B29.
- **A shared Promise as the whole result of a Promise.** Excluded by
  B19 item 4, as in LLP 0164 B9.
- **Invalid Dates, Dates at two slots, and Date keys and members.** As
  in B35.
- **decoded convergence.** LLP 0156 B26 gives the hint inventory of `MRAMQXD`
  (`MRAMQXDH`). No final-tree lift of LLP 0162 is given for `MRAMQXD`
  or `MRAMQXDH`. The renderer identity reads stay undeclared. The lift
  is deferred.

No model run checks `MRAMQXD`.

### B37: Check the root-Blob grant with a finite successful iterator program

[LLP 0271](0271-flight-blob-render.explainer.md) checks the bounded
Composition and decoded convergence cell under R-095 for separate positional renderer
programs with serviced later submission, using these two Blob authors.

Add one direct Blob field and one exact native Promise-of-Blob field to
the one-`X` base `MX1` of LLP 0157 B12. Use one reader, non-reentrant
program steps, inline record items without definitions, and an absent
return payload. Check (one item, two positive reads per Blob) and (two
items, one positive read per Blob), followed in each Blob by a done read.
`FlightRootBlobOwed.cfg` selects one item and two windows.
`FlightRootBlobOwed.alt.cfg` selects two items and one window. The
reachable finite prefixes permit demand and attachment to stop at any
cut. `Fair` additionally owes four or five calls respectively, through
the terminal and two extras. Buffered results need an attachment if
they would otherwise remain recipes. A fast surplus result is already
settled and has no `Attach` transition. The controller records
initialization and reservation, with no callback log. Root subscription
is eager. `ResultReady` means receipt of the Promise holder and its
Blob owner. There is no Promise-result subscription state in this model.

- TLA tree/l4/flight-wire/FlightRootBlobOwed.tla#HolderSafety checks
  close after all writers, FIFO receipt of Blob definitions before the
  model and holder before the Blob model, and root grant at direct-Blob
  receipt. The sender starts the direct reader at the root job and the
  other reader at the exact Promise retry. A Blob retry queues one block.
  Receipt works by logical row, not by byte, and independent ready jobs
  can append in either order.
- TLA tree/l4/flight-wire/FlightRootBlobOwed.tla#TerminalSafety and
  TLA tree/l4/flight-wire/FlightRootBlobOwed.tla#SurplusSafety check the
  ordinals, write-once results, and late versus reserved surplus routing
  of the reused LLP 0155 client. Only item and C rows write its cells.
  The last root dependency grants entry but does not overwrite a cell.
- TLA tree/l4/flight-wire/FlightRootBlobOwed.tla#OwedCompletion checks
  joint completion under weak fairness of root creation, iterator
  production, fulfillment and retry, reads and retry per Blob, flush,
  writable close, receipt and EOF, close loop, wake ending, demand and
  attachment per eligible site. The response has
  closed and drained, the root and Promise result are ready, and every
  owed ordinal is initialized, including surplus.
- TLA tree/l4/flight-wire/FlightRootBlobOwed.tla#ExcludeWitness is a
  reachability control. Each variant forbids one reachable state. Call
  and attach one extra before C, let the close loop initialize it, then
  take the fast extra and drain to reach `mixed`. Receive through C
  before the direct block to reach `late`. Receive the direct block
  and C, then call and initialize the terminal ordinal before the
  result block to reach `promise`.

This finite bound has no cutoff argument reduction. B2–B9 motivate
the abstraction from pin jobs, pending tasks and receipt to the row
model. The public Node API replays sample that link with actual pinned
production bytes and native Blob payloads. They do not establish its
refinement for all byte partitions, host or application schedules.
See [the checked profiles and replay record](0159-flight-blob-root-fields.explainer.md#llp-0159-root-blob-iterator-bound).

### B38: Deliver callbacks at the second yield of the bounded root

Use just the two-item, one-window-per-Blob author of B37. Both configs
use `Profile = "root-blob-two"` and `Focus = 2`. The primary checks
invariants on `BlobSpec`. The alternate checks `BlobCompleted` on
`BlobFair`. Eagerly
subscribe to the root. The single reader calls twice and retains the
second cell. Attach callbacks to that cell only. Observe the first
result separately, after the callback program. Direct registrations
are the same function twice with a marker in between. On its first
invocation the function attaches a nested direct callback and then
resumes. An independent native Promise assimilation of the cell has
its own registration and subsequent reaction. No other calls,
registrations or re-entry are varied.

- TLA tree/l4/flight-wire/FlightRootBlobCallbacks.tla#BlobGate separates
  root grant, made by the direct Blob model, from receipt of either
  holder, either byte definition and the Promise-result model. No
  `next()` precedes the grant, but either item and C can precede it.
- TLA tree/l4/flight-wire/FlightRootBlobCallbacks.tla#BlobDelivery
  checks the selected ordinal separately. Only the second item
  makes it eligible for fulfillment. A pending registration waits.
  An unlistened model is an initialization recipe until an attachment.
  The FIFO direct wake delivers the selected result in registration
  order.
- TLA tree/l4/flight-wire/FlightRootBlobCallbacks.tla#BlobOrder checks
  callback uniqueness by registration, synchronous nested attachment,
  and reaction only after the assimilation registration is granted.
  The wake runs atomically with its nested callbacks. Native jobs can
  run between separate registration steps.
- TLA tree/l4/flight-wire/FlightRootBlobCallbacks.tla#BlobCompleted
  checks that normal EOF and all owed program steps and deliveries
  complete under weak fairness of a receive from the finite outstanding
  rows, EOF, demand, each of the three direct registrations, native
  subscription, assimilation and reaction.
- TLA tree/l4/flight-wire/FlightRootBlobCallbacks.tla#BlobWitness
  exercises root still blocked after C and the result Blob, pending
  listeners after the first item, a reaction before the result Blob,
  an unlistened recipe, a post-EOF reaction that is the first callback
  event, and a reaction between early and late direct registrations.
  For the pending witness, receive Y1, grant root, issue twice and
  register first, marker, second and assimilation before Y2. For the
  recipe witness, issue the second call with Y2 received and no selected
  registration before C. To witness the split, let Y2 release the first
  direct registration and the assimilation, run the reaction, then
  add the marker and second direct registration. The Promise-result
  owner can be postponed through the reaction. For the blocked-root
  witness both C and that owner arrive while the direct model is still
  missing, and for the late witness all rows precede EOF and the reaction.

The check begins at logical-row receipt and reuses the B37 writer
ordering and the LLP 0126 B13 callback driver. Public pinned replay
checks actual result and Blob identity and contents before any trace
projection. See [the bounded check and replay evidence](0159-flight-blob-root-fields.explainer.md#root-blob-callback-measurements).

### B39: Check the word, publication blocks and byte slices for B37

Keep only the two exact B37 positive owned-buffer profiles. Each Blob
has four fixed bytes and a short inline type. The one-item config uses
two two-byte windows, and the alternate uses one four-byte window.
The fixture gives each window its own storage and the receiver gets
fresh contiguous slices. The root
job publishes the iterator start and row 0. The Promise retry publishes
its marker before its Blob block. Each Blob retry publishes adjacent
Uint8Array definitions in read order followed by its Blob model. The
iterator publishes inline records in order and then the payload-free
C. The direct Blob model grants the eagerly subscribed root. The
Promise-result Blob model makes its rows available independently of that
grant. The replay can observe its fulfillment only after obtaining the
handle from the root and subscribing. A holder release requires a complete
owner model row.

- TLA tree/l4/flight-wire/FlightRootBlobSlices.tla#Publication checks
  job dependencies, adjacent definition blocks, distinct non-iterator
  IDs, and monotone FIFO availability and receipt through the full word.
  The constraints give 30 normalized words for one item and 60 for two.
- TLA tree/l4/flight-wire/FlightRootBlobSlices.tla#SlicePrefix checks
  independent framing, dispatch at complete rows, retained binary
  length and remaining payload, and the two distinct readiness cuts.
  Atoms preserve the framing landmarks, every positive binary byte,
  and the first and last byte of each model body. An interior model
  body run is one length-bearing atom. Ending a slice retains parser
  state. Continuing the slice can dispatch more rows. Publication and
  availability advance between slices.
- TLA tree/l4/flight-wire/FlightRootBlobSlices.tla#ExcludeSliceWitness
  supplies expected counterexamples to separate exclusions. Cut after
  a positive length digit or inside its payload with bytes remaining,
  or make two rows available before consuming both in one slice.
  Publish and consume the iterator through C before the direct block,
  or deliver either owner block ahead of the other. After full receipt,
  cut the final slice and take `Finish` for the EOF witness. `Spec`
  allows prefixes and stuttering and has no progress obligation.

B2–B6 supply the job and holder rules. The server pairs the binary
header and payload in the regular queue
(`Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
The client retains the framing registers between input chunks and
dispatches a positive length row at exhaustion, not at its comma
(`Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`).
A binary row may install an input view or a copy depending on the cut
(`Source packages/react-client/src/ReactFlightClient.js:5880@f732f2ad70f3`).
The check observes installed definitions and Blob bytes, not that
representation. See the [finite profiles and replay evidence](0159-flight-blob-root-fields.explainer.md#root-blob-slices).
Only this word/blocks/slicing cell is added. No cutoff, decoded convergence,
composition, callback timing or new gate claim follows.

<a id="b40"></a>
### B40: Vary the first completion in a mixed Blob root

TLA tree/l4/flight-wire/TraceMixedBlobs.tla#BlobHolders

At bd1b10d8245d send pairs of native Blobs in the root,
a Promise result, a single-shot yield and its return. Release
the Promise before the generator or the generator before the Promise.
Use fresh equal leaves or the same leaf twice within each pair.
Each Blob has type test/blob and bytes identifying its site. Issue
demand before input or after EOF. Deliver whole rows or withhold
the last byte of each row for one turn. Require no delivery on a
withheld byte. With early demand and repeated leaves, root delivery is at row 4
or 8 and Promise delivery at row 11 or 17 respectively. With fresh
pairs these cuts are 6 or 10 and 15 or 23. Both repeated holders
have a null second field on early demand and retain identity on
late demand. The earlier root-only alias cuts remain separate in [LLP 0098 B6](0098-flight-wire-constructors.explainer.md#b6).

## Boundary contract

The proposed source domain starts with `MR` of B1, `MRN` of B12, `MRC` of B13, `MRT`
of B14, `MRP` of B17, `MRF` of B19, `MRL` of B20, `MRU` of B21,
`MRS` of B22, `MRK` of B23, `MRI` of B24, `MRG` of B25, `MRD` of B26,
`MRDN` of B27, `MRDS` of B28, `MRA` of B29, `MRAX` of B30, `MRM` of B31,
`MRMX` of B32, `MRAD` of B33, `MRAMX` of B34, `MRAMXD` of B35 and
`MRAMQXD` of B36, in the pinned
build with the ledger flag on and no authored ledger use, and in the
ledger-off profile of LLP 0134. The fresh-tree cases use disjoint,
single-occurrence nodes. B28–B36 relax occurrence only for their stated
kinds of sharing, under their holder, first-home and readiness
premises. Containers, collections and Promises are non-proxy objects
of the stated realm. Every array has only its own dense indices and
`length`. Each Promise is exact and native and fulfills with an
admitted result. The proposed comparison uses the observation of B7, with the additions of B12 for nested paths, of B13 for
collections, of B14 for collections at the end of paths, of B17 for a
collection as a whole Promise result, of B19 for fresh trees and of
B20 for long texts, of B21 for `undefined`, of B22 for the special
numbers, of B23 for the special-number keys and members, of B24 for
the BigInt values, of B25 for the BigInt keys and members, and of
B26 for Date kind and epoch, and of B27 under DN for plain `null` at
a nested invalid Date slot and Date kind and time value at an invalid
whole result. The B27 proposal compares completed runs. An authored round trip
at a nested slot remains a separate open obligation. B28 applies the observation of
B26 at each slot of a shared valid Date, with no identity claim. B29
adds the alias partition of each shared record or array of `MRA`, and
B30 the alias partition of each cross-holder node of `MRAX`, Promise
results included, B31 that of each shared collection of `MRM`,
B32 that of each cross-holder collection of `MRMX`, Promise results
included, and B33 the observation of `MRD` at each leaf slot below a
shared record or array of `MRAD`, with the alias partition of B29,
and B34 the alias partition of all shared nodes of `MRAMX` together,
Promise results included, and B35 the observation of `MRD` at each
leaf slot of `MRAMXD`, with the alias partition of B34, and B36 the
observation of `MRD` at each leaf slot of `MRAMQXD`, with the alias
partition of B34 and the Promise alias partition of LLP 0164 B7. Every
long text has no
lone surrogate and is in the bounds of B20 item 5. Each `undefined` is
at an own slot, never a hole, and the observation removes an
`undefined` field of a plain record by R-087 and nothing else. Each
special number is at a value position, or is `NaN` or an infinity as a
Map key or a Set member, never negative zero as a key or a member, and
the observation compares it by SameValue. Each BigInt is at a value
position, or is a Map key or a Set member, its decimal text is in the
premise of B24 item 5, and the observation compares it by SameValue.
Every other input is open, as in LLP 0134
B7. B10, B12–B14, B17 and B19–B36 name the first missing premise of
the known open cases, and B18
the obligations for further nesting. The list is not complete.

## Sources

- OBSERVED B40, `Source packages/react-server/src/ReactFlightServer.js:4496@bd1b10d8245d`.
- OBSERVED B40, `Source packages/react-client/src/ReactFlightClient.js:2664@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:951@f732f2ad70f3`
  creates the root task.
- `Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`
  run the first pass and a work batch.
- `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5163@f732f2ad70f3`
  look up the dedupe map, write a path entry and take the Blob branch.
- `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`
  make the Blob task and reserve its ID.
- `Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1680@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`
  take the default thenable arm, create the Promise task and write the
  entry of its model.
- `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7711@f732f2ad70f3`
  retry a task from the shared empty root.
- `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  closes the response at zero pending units.
- `Source packages/react-client/src/ReactFlightClient.js:546@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`
  get the root, return a Promise chunk and revive `$B`.
- `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  add a dependency for a missing model and fulfill it.
- `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`
  parse a model in its fill or at a later `then`, keep one handler per
  parse and complete the chunk at zero dependencies.
- `Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4732@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2656@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5202@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4004@f732f2ad70f3`
  walk nested records and arrays inline and write their path entries.
- `Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`
  write the entry of a Promise result object and emit its row.
- `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  parse a row and revive its records and arrays in place.
- `Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3660@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`
  render a value and resolve the elements and own keys of the result.
- `Source packages/react-server/src/ReactFlightServer.js:5098@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5101@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4346@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4371@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`
  take the Map and Set branches, make the list and retry its outline
  task at once.
- `Source packages/react-server/src/ReactFlightServer.js:5265@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`
  test for a long string and queue a model row.
- `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3180@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  keep an unread row as a recipe, revive `$W`, construct a Map or a
  Set and initialize a blocked chunk.
- `Source packages/react-server/src/ReactFlightServer.js:7754@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7778@f732f2ad70f3`
  set `modelRoot` before and after the first render of a retry.
  `Source packages/react-server/src/ReactFlightServer.js:5015@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5039@f732f2ad70f3`
  read it at a hit of a thenable or an object and clear it at the
  current root.
- `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`
  get or make a chunk, wake its listeners, and keep the listeners of a
  blocked chunk (B15).
- `Source packages/react-client/src/ReactFlightClient.js:3175@f732f2ad70f3`
  revives `$Q`.
- `Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`
  clears the current handler at the start of a parse (B15).
- `Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`
  enters the outline of a list (B16).
- `Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5034@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4576@f732f2ad70f3`
  take the thenable arm, register a Promise by its reference and
  escape a leading `$` (B19).
- `Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`
  sets the task model, and
  `Source packages/react-server/src/ReactFlightServer.js:7813@f732f2ad70f3`
  queues a string model with no walk (B17).
- `Source packages/react-server/src/ReactFlightServer.js:3567@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4764@f732f2ad70f3`
  read `toJSON` and `$$typeof` of an object (B1, B19).
- `Source packages/react-server/src/ReactFlightServer.js:4760@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5274@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5278@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`
  render `null`, booleans, numbers and strings (B19).
- `Source packages/react-server/src/ReactFlightServer.js:5283@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4079@f732f2ad70f3`
  render `undefined` as the `$undefined` marker (B19, open case).
- `Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4894@f732f2ad70f3`
  read the row size only for an element or a lazy value (B19).
- `Source packages/react-server/src/ReactFlightServer.js:7812@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7685@f732f2ad70f3`
  queue an object model row (B19).
- `Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`
  select the tagged rows, and
  `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`
  removes the escape of a string (B19).
- `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:226@f732f2ad70f3`
  reserve a text ID and queue the text pair behind a sentinel, and
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  writes the pair with no cut inside it (B20).
- `Source packages/react-server/src/ReactFlightServer.js:1020@f732f2ad70f3`
  returns from the tee close test with no tee (B20).
- `Source packages/react-client/src/ReactFlightClient.js:6339@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6022@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`
  keep the views of a row, decode them at its end and make the text
  chunk `INITIALIZED` (B20).
- `Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6535@f732f2ad70f3`
  read a plain `$` reference, return its model and test index 0 for
  the element tag (B20).
- `Source packages/react-server/src/ReactFlightServer.js:5283@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3243@f732f2ad70f3`
  encode and decode `undefined`, and
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  deletes an `undefined` record field at
  `Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`
  and keeps an `undefined` array index (B21).
  `Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`
  queue the row at `q` for a result that is not an object (B21).
- `Source packages/react-server/src/ReactFlightServer.js:5278@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`
  encode a special number,
  `Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`
  decodes it, and
  `Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`
  writes it back to a record field (B22).
- `Source packages/react-server/src/ReactFlightServer.js:4346@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4371@f732f2ad70f3`
  list the entries and members of a collection in order, and
  `Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`
  construct it from the decoded list (B23).
- `Source packages/react-server/src/ReactFlightServer.js:5377@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4095@f732f2ad70f3`
  give the BigInt branch of the walk and its decimal marker, and
  `Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`
  decodes the marker (B24), also at a key or a member (B25). The
  ECMAScript specification, 2025 edition and current draft, gives
  `BigInt.prototype.toString`, `BigInt::toString`, the `BigInt`
  function, `ToBigInt`, `StringToBigInt`, the `StringIntegerLiteral`
  grammar and its MV, `BigInt::equal`, `QuoteJSONString`, the String
  and BigInt types and the attributes of the built-in properties, and
  for B25 `CanonicalizeKeyedCollectionKey`, `SameValue`,
  `SameValueZero`, `Map.prototype.set` and `Set.prototype.add`.
- `Source packages/react-server/src/ReactFlightServer.js:5057@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5043@f732f2ad70f3`
  return an existing reference from the plain hit arm and from the
  arm of the current root (B29, B30), and
  `Source packages/react-server/src/ReactFlightServer.js:4004@f732f2ad70f3`
  overwrites a dedupe entry (B30).
- `Source packages/react-server/src/ReactFlightServer.js:7724@f732f2ad70f3`
  restores the running unit after a nested list retry (B31).
- `Source packages/react-server/src/ReactFlightServer.js:4234@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3512@f732f2ad70f3`
  give a list task a `null` key path and no implicit slot and write
  the entry of its list (B31, B32).
- `Source packages/react-server/src/ReactFlightServer.js:4888@f732f2ad70f3`
  gives the object that an element renders the entry of the element,
  and `Source packages/react-server/src/ReactFlightServer.js:2805@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6273@f732f2ad70f3`
  keep the debug stack and component information writers to a
  development build (B30).
- `Source scripts/rollup/bundles.js:462@f732f2ad70f3` and
  `Source scripts/rollup/build.js:290@f732f2ad70f3` give the webpack
  Node server only the bundle types `NODE_DEV` and `NODE_PROD`, which
  are not profiling bundle types (B30).
- `Source packages/react-server/src/ReactFlightServer.js:1291@f732f2ad70f3`
  returns at a repeated dirty reference (B30, B32).
- `Source packages/react-server/src/ReactFlightServer.js:4636@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3653@f732f2ad70f3`
  put the string of a dedupe hit in the row with no string step (B33).
- `Source packages/react-client/src/ReactFlightClient.js:2396@f732f2ad70f3`
  leaves the placeholder `null` in a slot that waits (B33).
- `Source packages/react-server/src/ReactFlightServer.js:1279@f732f2ad70f3`
  returns at the test for the unit's own row (B34).

## Invariants

The proposed source invariant requires the holder row of each new Blob to precede its input block. The proposed list order puts each new list before its holder row: the root row, the row at `q` or
the row of an outer list. The proposed Promise order puts its holder row before `q`. The proposed progress correspondence uses one pending unit per Blob or Promise task until its retry to rule out closing while either task is pending. The proposed root-group relation counts the base
dependencies of the root parse, each Blob use of the root row whose
model is missing at the parse, and each collection use of the root row
whose list waits at the parse. It is one group for all fields of `R`,
and it counts no Promise result. The proposed Promise-group relation counts only the
missing Blob uses and the waiting list uses of its own row, or the one
waiting use of its whole result. The proposed list-group relation counts the missing Blob
uses and the waiting inner list uses of its own row. The intended list wait is exactly when a Blob of its subtree is missing at the parse of the
list, where the subtree does not pass through a Promise. Short
scalars and empty containers add no dependency. The proposed release condition completes a zero-count group in its
parse, in the fill of its row or in the call of the program at a
subscription. For a nonzero count, the proposed release is in the dispatch of the row that
removes its last dependency, a row at some `b` or, for the root, a late
writer of the base input. The proposed grouping assigns one dependency group to each holder row and list at arbitrary depth. A nested slot waits in the group of
its holder, and a list or a Promise is an independent chunk with its
own group. The proposed allocation invariant gives separate chunk IDs
to Promise tasks, collection lists and Blob owners. Inline record and
array shells have no chunk ID. The alias partition tracks object identity
at admitted slots according to the rule for each kind. At the empty key
the proposed release order requires setting the handler value before
initializing its chunk, so listeners receive the final value. The proposed
long-text correspondence requires the pair to precede its holder and stay whole across flush cuts.
The proposed long-text correspondence requires initialization
before the holder parse, no added dependency, one ID and two pending
units per slot. The proposed accounting assigns no reservation or
dependency to an `undefined`, special-number or BigInt slot. The
proposed observations use R-087 for `undefined` plain-record fields,
retain `undefined` at array, collection and result slots, and compare
special numbers and BigInts by SameValue at admitted slots. The
proposed collection comparison requires the authored keys and members
in the same order, including special-number and BigInt positions. The proposed alias transfer for a later position of a shared
record or array requires no new reservation or dependency. The proposed `MRAX` transfer
requires a cross-holder node’s first home to be in the root row and chunk 0 to be
`INITIALIZED` when a referring Promise row is parsed. The proposed `MRM` accounting
assigns one reservation to a shared Map or Set list and requires it to be `INITIALIZED`
at its marker. Later positions would add no reservations or dependencies. The proposed accounting assigns no reservation or dependency to a
Promise position of a cross-holder `MRMX` collection. The proposed `MRMX` transfer requires one list reservation in the
root job, an `INITIALIZED` list at its marker in row 0, and an `INITIALIZED` chunk 0 at
each referring Promise parse. The proposed `MRAD` leaf transfer uses one visit to its authored
slot and no dependency. The open `MRAD` accounting would charge one ID and two pending
units per long-text slot regardless of the number of positions of its ancestors.
In `MRAMX` the proposed first-home relation uses the input for each shared node,
each later position reserves nothing and adds no dependency, each list
of a shared Map or Set is reserved once and is `INITIALIZED` at its
one marker, and the unit of each Promise has at most one dirty
reference, to row 0. The proposed `MRAMXD` accounting uses one visit per leaf in its
parent’s holder with no added dependency, and one ID and two pending
units per long-text slot. The proposed `MRAMQXD` invariant requires one task, one ID and one pending unit per shared Promise at its input-defined first home. Its proposed ledger relation keeps the recorded shared Promise IDs
buffered, with ID 0 for a Promise row with a cross-holder position,
as one ID or a Set.

## Model

B1–B36 are prose composition. B37 checks the finite grant and controller
by projecting item and C receipt into `FlightSurplusClient` with an
absent return writer and no definition references. The root-grant
dispatch sets only `qroot`. The other Blob and Promise receipts leave
controller state unchanged. B38 starts the ordinal driver of
`FlightIteratorCallbacks` at row 0, gates demand on direct owner receipt,
and attaches to ordinal two only. B39 checks the normalized publisher
and framing machine at the stated landmarks, with no application steps.
The models use different state and observation boundaries. A proof that
one concrete run refines all three needs a shared correspondence across
their word, receipt, demand and callback events.

The proposed source ordering uses O1–O4 of LLP 0158 B3 and the
per-handle comparison would use the base classes. No model run checks the full classes `MR`, `MRN`, `MRC`, `MRT`, `MRP`,
`MRF`, `MRL`, `MRU`, `MRS`, `MRK`, `MRI`, `MRG`, `MRD`, `MRDN`,
`MRDS`, `MRA`, `MRAX`, `MRM`, `MRMX`, `MRAD`, `MRAMX`, `MRAMXD` or
`MRAMQXD`.

## Rulings

the surplus-read and late-pipe failures keep their counted FAILs
and allowances. All-order coverage remains unmet, with no qualified pass. No proof reuse: B7
applies the Blob observation of LLP 0128 B1 to each new Blob, and the
Promise result observation of LLP 0134 B1 item 5 to each
Promise-result field, with no new observation. B12 adds the ordinary
records and arrays of LLP 0107 around such Blobs, which is no new
observation either. B13 adds the Map and Set observation of LLP 0117
B3 around such Blobs, with no new observation. B14 places such
collections in the records and arrays of B12 and in a Promise result,
and B17 as the whole result of a Promise, with no new observation.
B19 composes these observations and the LLP 0107 observation of short
scalars by induction over a fresh tree, with no new observation. B20
adds the LLP 0107 observation of long text, with no new observation.
B21 adds the LLP 0107 observation of `undefined`. It uses R-087 only
for own enumerable string-keyed `undefined` fields of plain records,
as that ruling states, and adds no ruling and no observation.
B22 adds the LLP 0107 observation of the special numbers, SameValue,
with no projection, and adds no ruling and no observation.
B23 applies the same leaf rule to `NaN` and the infinities as Map keys
and Set members, with the LLP 0117 B3 order and size of each
collection, and adds no ruling and no observation.
B24 adds the LLP 0107 observation of a BigInt, SameValue, with no
projection, and adds no ruling and no observation.
B25 applies the same leaf rule to BigInt Map keys and Set members,
with the LLP 0117 B3 order and size of each collection, and adds no
ruling and no observation.
B26 applies the LLP 0133 observation of Date kind and epoch at the
new slots, with no identity observation, and adds no ruling and no
observation.
B27 compares completed runs by the LLP 0107 observation of `null` at
a nested slot and the LLP 0133 kind and data of a whole-result Date
under DN. It adds no ruling and no observation. The authored round
trip at a nested slot stays open without a ruling.
B28 applies the B26 observation at each slot of a shared valid Date,
with no identity observation, and adds no ruling and no observation.
It does not extend R-092. The authored alias between slots stays open
without a ruling.
B29 applies the alias partition of LLP 0107 B3 and LLP 0117 B3 to the
shared records and arrays of `MRA`, and adds no ruling and no
observation.
B30 applies the same alias partition to the cross-holder nodes of
`MRAX`, with the result slots of LLP 0107 B1, and adds no ruling and no
observation.
B31 applies the same alias partition to the shared Maps and Sets of
`MRM`, and adds no ruling and no observation.
B32 applies the same alias partition to the cross-holder Maps and Sets
of `MRMX`, with the result slots of LLP 0107 B1, and adds no ruling and
no observation.
B33 applies the observation of `MRD`, with R-087 only at plain-record
fields, at each leaf slot below the shared records and arrays of
`MRAD`, with the alias partition of B29. It adds no ruling and no
observation.
B34 applies the alias partition of B29–B32 to all shared nodes of
`MRAMX` together, with the result slots of LLP 0107 B1, and adds no
ruling and no observation.
B35 applies the observation of `MRD`, with R-087 only at plain-record
fields, at each leaf slot of `MRAMXD`, with the alias partition of
B34. It adds no ruling and no observation.
B36 applies the observation of `MRD`, with R-087 only at plain-record
fields, at each leaf slot of `MRAMQXD`, with the alias partition of B34
and the Promise handle identity of LLP 0107 B1. It adds no ruling and
no observation.
B15,
B16 and B18 add no observation. The
[failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) names the next question and the
counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight mixed-blobs` checks sixteen deliveries. Changed root and child times violate `BlobHolders`. These are R-129 observations.

### Current checkout

From the root, use lock-matched dependencies and Everystate 0.4.7.
Set `s37_artifacts` to the absolute path of `.react` from `pnpm build react`
and `pnpm build flight`. Reused artifacts must match `react.sha` in
`built.sha`, `flight.sha` and source HEAD. The loader needs built React,
React DOM and webpack Node Flight in `source/build/node_modules`. B39
uses the project's Flight client row, stage and close probes.

```sh
s37_reports=$(mktemp -d)
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
pnpm --config.verify-deps-before-run=false --offline check \
  --only FlightRootBlobOwed --only FlightRootBlobOwed.alt \
  --only FlightRootBlobCallbacks --only FlightRootBlobCallbacks.alt \
  --only FlightRootBlobSlices --only FlightRootBlobSlices.alt --timings
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks -- \
  --root-blob "$s37_reports/callback-model"
pnpm --config.verify-deps-before-run=false --offline flight root-blob-source \
  --mode production -- "$s37_artifacts"
pnpm --config.verify-deps-before-run=false --offline flight root-blob-callbacks-source \
  --mode production -- "$s37_artifacts"
pnpm --config.verify-deps-before-run=false --offline flight root-blob-slices-source \
  --mode production -- "$s37_artifacts"
```

The selectors run six profiles and 33 registered controls. All six
disable deadlock reporting. B37 and B38 check progress only in their
fair specifications and B39 checks prefix safety. An exclusion
counterexample reaches its specified guard. A fault counterexample
shows that the chosen property detects the seeded change.
[R-128](0004-conformance-and-verification.explainer.md#r-128) credits the configured
properties in their passing profiles.

| Production replay | Samples and controls |
| --- | --- |
| B37 | 24 public runs, including conformance of 12 fragmented traces. The edited early-grant trace is rejected. |
| B38 | Six callback traces. Two edited traces are rejected. |
| B39 | Three words per profile, 12,492 landmark edges, six all-landmarks runs and 12 conforming projected traces. |

Exhaustion covers abstract transitions and cuts. Concrete replay covers
sampled words and paths and can detect React defects that change asserted
observations. Conformance projects events including inferred writer,
availability and controller steps.

### Historical reproduction

The launchers are at `bfff9d49` (B37), `83e78e1c` (B38) and `9dd81ad6`
(B39). The evidence records' task bases are `5baac2a`, `7ad0398` and
`a2369cc`. Extract whole trees for the relative imports, dependencies,
probes and `react.sha`. Set `s37_historical_artifacts` to the absolute
path of stamped `.react` output for
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. If needed, run
`pnpm build:react` then `pnpm build:flight` in the isolated historical
tree. Apply the same stamp, checkout, bundle and probe checks. Reuse
installed root dependencies only after matching each archive's lockfile.

```sh
s37_archive=$(mktemp -d)
(
  set -eu
  for s37_rev in bfff9d49 83e78e1c 9dd81ad6; do
    mkdir "$s37_archive/$s37_rev"
    git archive "$s37_rev" | tar -x -C "$s37_archive/$s37_rev"
    cmp pnpm-lock.yaml "$s37_archive/$s37_rev/pnpm-lock.yaml"
    ln -s "$PWD/node_modules" "$s37_archive/$s37_rev/node_modules"
  done
  cd "$s37_archive/bfff9d49"
  NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
    scripts/check-flight-root-blob-source.mjs "$s37_historical_artifacts"
  cd "$s37_archive/83e78e1c"
  pnpm --config.verify-deps-before-run=false --offline exec node \
    scripts/check-flight-iterator-callbacks.mjs --root-blob "$s37_archive/callback-model"
  NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
    scripts/check-flight-root-blob-callbacks-source.mjs "$s37_historical_artifacts"
  cd "$s37_archive/9dd81ad6"
  NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
    scripts/check-flight-root-blob-slices-source.mjs "$s37_historical_artifacts"
)
```

`--mode production` belongs to the current `pnpm flight` parent. The
archived source launchers take one positional artifact directory, use
`NODE_ENV=production`, and print summaries to standard output. The
separate model callback launcher needs `--root-blob` before a new report
directory. It otherwise defaults to the base iterator callback fixture.
The source launchers choose their own conform config and call
Everystate from `tree/l4/flight-wire`, with internal timeouts of up to
15 seconds for B37, 10 seconds for B38 and 5 seconds for B39 per trace.

### Open proof obligations

- **Producer and decoder.** B1–B11 need a correspondence from source
  jobs and concrete pending units through FIFO flushing and parser
  dispatch to the normalized states. B12–B19 also need the holder/list
  release induction, stable host reads, and fulfillment and retry
  service for every admitted Promise. Account for actual byte ownership,
  definition installation before use, and parsing or delivery after
  the matching owner arrives. Extend the framing argument before using
  B39 for long type text, empty windows, live pressure or other endpoints.
- **Leaves and aliases.** B20–B28 need the leaf-specific wire and
  observation cases, including R-087's record-only deletion, Date host
  premises and authored Date aliasing. B29–B36 additionally need the
  first-home and patch-order arguments, in particular a ready list at
  its marker and an initialized root at each cross-holder path read.
  Row 0 preceding a Promise row only proves receipt order. For a
  repin of the prose argument, recheck B20's long-text test and charges.
  The current server tests string well-formedness before outlining large
  text, and the bounded replay uses short inline Blob types.
- **Library and rewrite claims.** For library safety, enforce the
  producer and caller premises and compare the actual ordinals, values
  and presence, identities, and required delivery events. A rewrite
  proof needs a relation between both runs over the same admitted calls,
  transport cuts and service, plus preservation of progress for each
  admitted caller. Formal library verification also needs a proof
  that concrete writer, parser, dependency and callback transitions
  refine the checked abstractions. The executable projections can check
  individual runs of that correspondence. Authored round
  trip, wider schedule equivalence, cutoff argument and all-order coverage remain open. Gate
  grading follows the existing rulings.

<!-- Ruling records -->

## LLP 0159 root Blob iterator bound

[LLP 0159 B37](0159-flight-blob-root-fields.explainer.md#b37-check-the-root-blob-grant-with-a-finite-successful-iterator-program)
checks a successful `MX1` iterator with one direct Blob and one exact
native Promise-of-Blob root field, on the pinned webpack Node main
production path, ledgers on without authored ledger use. The base is
`5baac2a` and the React pin is `f732f2ad70f3`.

### Finite verification finite ruling

| Iterator cell | Checked slice |
| --- | --- |
| Calls through terminal | One reader, one or two ordinary inline-record items, absent return payload, eager root subscription, arbitrary non-reentrant call and attachment cuts at logical-row and controller boundaries. No iterator demand until the direct Blob grants root. C may arrive before that grant. |
| Surplus calls | Two more ordinals per reader in the same profiles. Includes reserve before C, late attachment to a loop-filled cell, and post-loop fast allocation. The mixed witness requires listener initialization of a reserved extra and a distinct fast result in the same completed run. |
| Completion | Joint writable close, full FIFO receipt and clean EOF, root and Promise result readiness, finished close loop, and initialized results for every owed call. Weak fairness for positive and done reads, task fulfillment and retries, iterator production, flush and receipt, and the listed controller/program obligations. |

These are three bounded candidates in LLP 0159 only. The other three
cells are not eligible. The model starts at a logical-row alphabet, and
does not check byte partitions, pressure, callback delivery or order,
composition equality or decoded convergence. It is not a cutoff. No producer row,
other iterator family, rejecting or abnormal path, multi-reader
controller, other return writer, nested placement, lazy-root demand,
or development profile is covered.

### Model and source correspondence

The model queues the X and root rows in the first job and the Promise
holder row in its retry. One job queues each Blob block in order after
its holder. A queued row must flush before it can be received, and
EOF cannot overtake receipt or initialize a result. The direct model row
grants the root to the otherwise unchanged LLP 0155 controller.
The result Blob model instead contributes to the separate Promise-result
readiness test. This abstracts the relevant B2–B9 jobs, guards, debt
and grants. Independent sender/receiver steps can interleave. Byte
encoding, exact ID allocation and concrete accepting-writable batches
are not model dimensions.

Using the public Node APIs, the replay supplies actual production flush
bytes with gated native Promise fulfillment, generator outcomes and
Blob host reads. It checks the fixed source IDs and references, positive
window contents, and equal type and bytes at the two distinct Blob
destinations. It samples three producer orders per profile, both whole
rows and one-byte fragments, and a mixed/earliest-available demand
program and a post-EOF program. The early-grant trace control must be
rejected. The conform traces project the replay into legal abstract
steps. Specifically, they reconstruct reads, retries, row flushes and
close-loop microsteps at the model boundary. They do not instrument
those microsteps in React or carry the model's exhaustive quantifier to
the pin. The runtime oracle checks observed root/result readiness and
the actual payload and done bit at each sampled ordinal.

### Reproduction

Use the existing lock-matched dependencies and stamp-matched React
artifacts. No install, rebuild, or fetch is needed.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightRootBlobOwed --only FlightRootBlobOwed.alt --timings
pnpm --config.verify-deps-before-run=false --offline flight root-blob-source --mode production -- <local-.react>
```

For action coverage run the lock-matched native everystate 0.4.7 in
`tree/l4/flight-wire` with `-workers 4 -coverage 1 -config <config> FlightRootBlobOwed.tla`.
Both configurations exhausted the queue, with the same invariants and
fairness property and no symmetry or state constraints.

| Config | Items / windows per Blob | Generated / distinct |
| --- | --- | --- |
| `FlightRootBlobOwed.cfg` | 1 / 2 | 496,639 / 197,351 |
| `FlightRootBlobOwed.alt.cfg` | 2 / 1 | 4,905,201 / 2,096,412 |

Selected action coverage (distinct / generated) verifies that the
gates and both parts of the close path were exercised.

| Action | 1 / 2 profile | 2 / 1 profile |
| --- | ---: | ---: |
| ReadBlob | 168 / 41,544 | 176 / 307,264 |
| RetryBlob | 66 / 13,848 | 108 / 153,632 |
| Receive | 20,679 / 86,647 | 100,825 / 680,873 |
| ReceiveEOF | 960 / 12,520 | 9,180 / 234,540 |
| Demand | 36,306 / 51,628 | 348,054 / 483,336 |
| Attach | 122,694 / 147,390 | 1,523,144 / 1,784,884 |
| Loop | 7,370 / 7,700 | 55,754 / 59,780 |
| EndWake | 7,073 / 8,525 | 56,029 / 73,411 |

Nine controls were caught. These are early root grant and early writable
close by `HolderSafety`, a dropped C by `TerminalSafety`, a repeated
terminal row in the surplus loop by `SurplusSafety`, removed EOF and
last-attachment service by `OwedCompletion`, and three forbidden
witnesses by `ExcludeWitness`. The latter reach mixed surplus routes,
C before root grant, and terminal settlement before Promise-result
readiness. The pin had 24 public replays, 12 conforming traces and
one rejected trace control.

The earlier Date–Blob B8 evidence is unchanged. Its two delivery
configs and six controls passed a focused rerun. Its replay still
passes 858 schedules and 45 conforming traces with two rejected
controls after extracting the shared bundle loader and row scanner.

## Root Blob slices

[LLP 0159 B39](0159-flight-blob-root-fields.explainer.md#b39-check-the-word-publication-blocks-and-byte-slices-for-b37)
closes one bounded word/blocks/slicing cell to the two previously ruled B37
profiles. The task base is `a2369cc`, and the production webpack Node
pin is `f732f2ad70f3`. One `X` iterator yields one or two inline
`{"n":i}` records and a payload-free C. An eagerly subscribed root
holds one direct Blob and a separate exact native Promise of another
Blob. Each Blob has four bytes and a short inline type. The one-item
profile uses two fresh two-byte windows per Blob, and the two-item
profile uses one fresh four-byte window per Blob. All reads succeed,
then end, and neither the producer windows nor the consumer slices are
mutated. The B37 terminal, surplus and completion results are unchanged.

Only the direct Blob owner row grants root. The Promise owner row
makes its result ready even if the program does not yet have the root
from which to subscribe. The model does not drive the iterator
controller or check service, callbacks, or Promise attachment order.

| Config | Items / windows per Blob | Generated / distinct |
| --- | --- | --- |
| Primary | 1 / 2 | 168,415 / 80,285 |
| Alternate | 2 / 1 | 324,286 / 153,325 |

The pinned client consumes fresh copies of contiguous slices via the
public Node API. For each word the replay checks every landmark edge
in a complete prefix–edge–suffix replay and one all-landmarks path.
The existing probes check exact newline-row dispatch and binary
definition installation at each cut, including no dispatch inside a
binary length or payload. Public observations check root readiness,
Promise result readiness once the root is available, distinct native
Blobs with the authored type and ordered bytes, and EOF separately.
The source parser retains framing registers and buffers across
calls. Within a positive length row, a cut changes only the grouping
of the buffered bytes and the remaining count. For a newline row the
row dispatches only on the newline. This is why a model with saved
framing state can check partitions while source replay samples paths,
including coalesced rows and every edge, without claiming to execute
every sequence of cuts against React. Native conformance traces for
the all-landmarks and whole-word paths project queue publication,
FIFO availability and parser cuts. They do not measure live flush
batches or expose internal client transitions.

| Items / windows | Words | Bytes per word | Landmarks per word | Edge replays per word |
| --- | ---: | ---: | ---: | ---: |
| 1 / 2 | 3 | 164 | 67 | 2,211 |
| 2 / 1 | 3 | 154 | 63 | 1,953 |

That is 12,492 edge replays, six all-landmarks replays and twelve
conforming trace projections. This does not certify other authors,
empty, failed or canceled reads, alias-sensitive or mutated storage,
other endpoints, live host pressure, development, LLP 0158 outcome
Blobs, attachments/callbacks, composition, or decoded convergence. No cutoff or
gate ruling follows.

### Reproduction

With the lock-matched dependencies and stamp-matched artifacts:

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightRootBlobSlices --only FlightRootBlobSlices.alt --timings
pnpm --config.verify-deps-before-run=false --offline flight root-blob-slices-source --mode production -- <local-.react>
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

## Root Blob callback measurements

This checked-bound ruling closes one bounded LLP 0159 attachment/callback cell.
[LLP 0159 B38](0159-flight-blob-root-fields.explainer.md#b38-deliver-callbacks-at-the-second-yield-of-the-bounded-root)
uses the two-item, one-window B37 fixture at local base `7ad0398` and
React pin `f732f2ad70f3`. The production webpack Node root holds the
same one-reader X fixture, one direct Blob and one exact native
Promise-of-Blob, with ledgers on and no authored ledger use. The
iterator yields `{n: 0}` then `{n: 1}`, with absent terminal payload.
The callback program selects only ordinal two.

### Verification

Use lock-matched offline dependencies and the existing stamp-matched
React artifacts.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightRootBlobCallbacks --only FlightRootBlobCallbacks.alt
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks -- --root-blob <new-report-dir>
pnpm --config.verify-deps-before-run=false --offline flight root-blob-callbacks-source --mode production -- <local-.react>
```

Native everystate 0.4.7 exhausted safety and liveness, each at 1,252
generated and 570 distinct states with zero left on the queue and no
symmetry or state constraints. Native action coverage included receipt,
demand, both registration routes and native jobs. The 14 controls check early root
grant, waking on the first item, lost and reversed registrations,
wrong arguments, deferred nested delivery, premature and unserved
native reaction, and six forbidden-witness variants. Six pinned
public traces conformed, including pending, split, recipe, blocked
root and post-EOF attachment routes. Trace conformance rejected
grant at a definition and reordered nested delivery.

This is not a ruling or a cutoff. Byte slicing, composition and
Decoded convergence remain open for the B37 slice. Callbacks at other ordinals,
the other B37 author, other programs, aliases, failures, and other
root shapes are outside this candidate.
