# Blob leaves at root fields and Promise results of the mixed Flight root

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

[LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) proves
benign public Blob leaves in the successful outcomes of the iterator
fields of the mixed root. Its B10 names Blob leaves outside iterator
outcomes as open, with a Blob token in the induction of
[LLP 0134](0134-flight-producer-word-certificate.explainer.md) B8 as
the first missing premise.

This LLP proves, at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`,
a narrow class: a fresh unshared benign public Blob held directly by a
root field, and one that is the whole result of an unshared native
Promise held directly by a root field, beside the iterator fields of
the mixed root. B2 traces the server work. B3 separates the dependency
that a job fixes in advance from the actual publish order. B4 shows the
isolation. B5 gives tokens, IDs, pending units, close, pressure and
framing. B6 gives client routing, rank composition and the late root
grant. B7 gives outcomes and identity, B8 service and B9 the ledger
flag bridge. B10 lists open cases and B11 separates proof, family
lemmas and premises.

This is a source proof in prose for every finite number of such
fields, iterator fields, readers, items, Blob leaves and windows under
the premises of B1. It advances Q62 coverage for this class only. The
Q62 coverage requirement is still unmet. This LLP gives no qualified
pass and no Q60 cutoff.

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
     walk takes the default thenable arm.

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
   input, the new ones and those of iterator outcomes. No read
   completion time, number of windows or order between the reads of
   different Blobs follows from the source, and none is assumed.
5. **Bounds.** For each `β` with `mβ` windows, `1 + mβ ≤ 2^32 - 1`.
   The ID bound of B5 and the length bounds of LLP 0128 B3 hold.
6. **Ledger flag.** The premise of no authored ledger use is the
   execution premise of LLP 0156 B12. Host read code is not authored
   code of the request and adds no such execution.

Blobs in collections, below a root field in a nested record or array,
in a Promise that is held elsewhere or shared, shared Blobs, failed or
canceled reads and the other open cases of B10 are outside the class.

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
task model to `β` and pings the task. The retry of task `q` sets
`modelRoot` to `β` and walks it with the shared empty root as parent
(`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7711@f732f2ad70f3`).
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
  queued by the job that made the task. So the holder row precedes the
  input block of `β` in the regular queue, in every schedule.

The writers are those of LLP 0158 B3, with the Blob tasks of `MR` as
more tasks of its item 4. The order facts are O1–O4 of LLP 0158 B3.
With the holder as the job that made the task, O2 gives these
constraints, and no others:

- The input block of a direct field follows the root job. So it
  follows the start rows, the rows of the root walk and the root row.
- The input block of a Promise result follows the retry of `q`, which
  follows the value reaction of `p` and the root job.
- The read steps of each Blob start after the job that made its task
  ends. A read step never runs inside a job, and no job runs inside a
  read step. A Blob retry runs in a batch, never in the root job, an
  iterator job or the retry of `q` that made it.

The input block of `β` can come before or after any block of any
handle, any other Promise retry block, any other input block, and any
`C`. Two Blob retries can share one batch, also with Promise retries,
and then run in ping order. This LLP does not claim that every order
that satisfies O1–O4 is realizable. The proof holds for every
completing trace, because it uses only O1–O4.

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
   before their walk. The retry of `q` leaves the marker string as its
   value. Each later job reads it only after a hit at its own root, so
   no job reads a value of another owner (LLP 0158 B4 item 3).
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
new key. So the token sum of LLP 0134 B8 holds under every
interleaving of jobs, retries and read steps.

**IDs.** Let `A0` be the ID bound of the base input: `AM`, `AX` or
`AB` of its class. Let `hβ` be one if the type of `β` takes the
long-text branch, and zero otherwise. Let `nP` be the number of
Promise-result fields. The maximum ID is

`AR = A0 + nP + Σβ (1 + mβ + hβ)`,

with the sum over the new Blobs. Require `AR ≤ 2^31 - 1` and the
length bounds of LLP 0128 B3, so every row ID is a lowercase hex
number of at most eight digits, and LLP 0100 frames every row. The ID
of a handle need not be `si = i`, because the root walk can reserve a
`b` or a `q` before it. No step of the proof uses which ID a role gets.

**Pending conservation.** The lifetime pending count adds
`nP + Σβ (1 + 2(mβ + hβ))` to that of the base input: one unit for
each Promise task, one for each Blob task and two for each
definition. At each job boundary, `pendingChunks` is the sum of the
debt terms of LLP 0158 B5. The new Promise tasks count in its term of
pending Promise tasks, and the new Blob tasks in its term of Blob
tasks that have not been retried. The zero test is at a flush end
(`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).

**No early close.** While a new Blob is read, its task is not retried,
and the count is at least one. So the response closes and the cache
signal aborts only after every Blob task is retried and every row is
written. This holds also after every `C` has flushed and every handle
is done, when only a root Blob is still read. The signal is not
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
and the root row is not in the projection. So the per-handle results
of the base class apply.

### B6: Client routing, rank composition and the late root grant

Prose-only. All IDs are distinct (B5), so no new row has the ID of a
handle. The rows of an input block route by ID to the response chunks
(LLP 0158 B6). So each controller sees the rows of the base input, and
its lemmas hold for the rows it sees.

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
no edge to a handle, to another part or to `R`, so the graph stays a
finite DAG and the rank induction of LLP 0134 B8 holds.

**The late root grant.** `$B` calls `getOutlinedModel` with
`createBlob`
(`Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
The program gets the root through chunk 0
(`Source packages/react-client/src/ReactFlightClient.js:546@f732f2ad70f3`).
The root row precedes the model at `b` of every direct field (B3). So
the parse of the root has one of two forms:

1. **In the fill of row 0.** The program subscribed before row 0
   arrived, so the fill initializes the root at once. No model at a
   direct `b` is dispatched yet. For each direct field,
   `waitForReference` adds one dependency to the one handler of the
   root
   (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
   The root stays blocked.
2. **At a later subscription.** The first `then` initializes the root.
   Each direct field whose model at `b` is dispatched makes its Blob at
   once
   (`Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`).
   Each other one adds one dependency.

So the handler of the root counts exactly the direct fields whose model
is missing at the parse. Each later row at a missing `b` initializes
its chunk from its definitions, makes the Blob, fills its own field and
removes one dependency
(`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
The row that removes the last one completes the root and wakes the
listeners of the program. That wake runs in the dispatch of a row at
`b`, and row dispatch is not reentrant. So no fill and no `close` of
any controller is active, and the wake is at a step boundary of every
controller. If the count is zero at the parse, the root completes in
the call of the program. This is the release of LLP 0158 B13 with the
root in place of the outline `u`. The order of the rows at the `b`
changes which row completes the root, not the value.

**Effect on the handles.** The program can make a call on a handle
only after it observes the root. A late root grant removes the
schedules in which a call comes before the dispatch of the last
missing `b`. It adds no row to a controller and no call between the
steps of a controller. The lemmas of LLP 0156 B6, LLP 0157 B4 and
LLP 0158 B6 hold at every step boundary, for every interleaving of
calls with row dispatch. They also hold when every row of a handle and
its `C` come before the first call: the fast path after the latch for
a single-shot handle (LLP 0156 B6), and a factory call after `C` or
EOF for an `X` (LLP 0157 B1 item 5). So they hold for the remaining
schedules. The rows of a handle that arrive while the
root is blocked stay in its controller.

**Promise results.** The row at `q` holds the marker of `b`, and it
precedes the model at `b` (B3). The parse of chunk `q` happens in its
fill, if the program subscribed to the Promise before the row, or at a
later subscription. It finds the model at `b` missing or dispatched,
as for the root. If it is missing, chunk `q` is blocked with one
dependency, and the row at `b` completes it and wakes the listeners in
its dispatch, at a step boundary of every controller. This is the
release of a Blob that is the whole value of a chunk (LLP 0128 B4). The
root does not wait for it.

### B7: Outcomes, identity and completed agreement

Prose-only. Each marker of a new Blob is read once, in the parse of its
one holder, so each new Blob is made once. The model at `b` is read
only through that marker. The handles have the outcomes of the base
class, and the ordinary part the observation of LLP 0156 B10.

The certified observation is that of the base class, with these
additions. For a direct field `f`, the decoded root has `f` as an own
field, and its value is a native Blob with the fixed bytes and
normalized type of `β`. For a Promise-result field, the value at `f`
is a thenable that fulfills with such a Blob. Each new Blob is one
allocation, in its own class of the alias partition: it is not equal
to any other value of the observation. The window partition, the
window views and the input array are not observed.

**Completed agreement.** Take two completed schedules of an input of
`MR` with any job order, batch composition, read completion order,
flush cut, byte partition and interleaving of calls. The program makes
the same calls. Each call has the outcome of its ordinal, each Blob has
its fixed bytes and type, and the alias partition is the same. So the
schedules agree on the certified observation.

### B8: Service and completion

Prose-only. Assume the service of the base class and, for each new
Blob, the service of every read step, its ping and its batch, and for
each Promise-result field the fulfillment of `p`, its ping and its
batch. Each list is finite, so each task is pinged, retried and
written. By B5 the response does not close before that. Under complete
FIFO delivery every row reaches the client. Each missing `b` then
arrives, so the root is granted and every subscribed Promise result is
granted (B6). After the root grant the service of the base class
gives every call its outcome. Complete receipt alone gives no demand,
and EOF grants nothing (LLP 0128 B5).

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

Each step keeps `J1`–`J6` of LLP 0156 B12. So the flag adds no ID,
pending unit, row, wait or service dependency, and the client gets the
word of the ledger-off build.

### B10: Open cases

Prose-only. Each case is outside `MR`. The second part names its first
missing premise. The list is not complete.

- **Blobs in Map or Set lists.** A client step for a closed outline
  list that waits on a later regular writer. LLP 0117 B2 takes the
  outline list as a completed ordered input at its parse, and the
  model at `b` follows the outline row.
- **Blobs below a root field in a nested record or array, or in a
  Promise result below its root.** An identity premise for the
  ordinary containers on the path. LLP 0134 B8 lets them be shared, and
  a shared container makes a second path to the Blob.
- **A Promise-result Blob whose Promise is held at another slot, is
  shared, or is found by a Promise retry or a collection outline.** An
  alias certificate for the Blob through a shared Promise chunk, and
  the creator and order facts of the other discovering walks.
- **Shared Blobs, failed or canceled reads, `File`, subclasses and
  modified built-ins.** As in LLP 0158 B10.
- **Hints, rejection, aliases across outcomes, authored ledger use,
  outcome-dependent call programs and the excluded lanes.** As in
  LLP 0157 B10.

### B11: Proof, family lemmas and premises

Prose-only.

- **Proved here.** The server trace of a direct root Blob and of a
  Promise-result Blob, with the miss of the Promise-result Blob (B2),
  the separation of the prescheduled dependency from the publish order
  and the order constraints (B3), the isolation and the contexts (B4),
  the token composition, the ID and pending counts and the stop by
  Blob units (B5), rank composition, the late root grant and its
  effect on the handles, and the Promise-result release (B6), the
  observation and completed agreement (B7), service (B8) and the
  extension of the ledger bridge (B9).
- **Taken from family LLPs.** The Blob work, order facts, debt terms
  and ledger steps of LLP 0158 B2–B9 and B13, the Blob yields of
  LLP 0128 B2–B5, the mixed root of LLP 0156 B2–B7, B10 and B12, the
  `X` results of LLP 0157 B4–B8, LLP 0100 framing, the LLP 0135 flush
  cut and the LLP 0134 B8 inductions.
- **Assumed.** The premises of the base class, the host read premise
  of B1 item 4, the bounds of B1 item 5 and B5, and service of each
  read step, ping, fulfillment and batch. They restrict the proof, not
  Q62's legal schedules.

## Boundary contract

The covered class is `MR` of B1, in the pinned build with the ledger
flag on and no authored ledger use, and in the ledger-off profile of
LLP 0134. Its certified observation is that of B7. Every other input
is open, as in LLP 0134 B7. B10 names the first missing premise of the
known open cases. The list is not complete.

## Sources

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

## Invariants

The holder row of each new Blob precedes its input block. Each Blob
task holds one pending unit until its retry, so the response does not
close while a Blob is read. The root waits for the model at `b` of each
direct field and for no Promise result. Each new Blob is made once, in
its own alias class.

## Model

Prose-only composition. No new finite model. The order facts are
O1–O4 of LLP 0158 B3, and the per-handle results come from the base
classes. No model run checks `MR`.

## Rulings

Q1–Q65 and R-088 are unchanged. Q64 and Q65 keep their counted FAILs
and allowances. Q62 remains open with no qualified pass. No Q66: B7
applies the Blob observation of LLP 0128 B1 to each new Blob, and the
Promise result observation of LLP 0134 B1 item 5 to each Promise-result field, with
no new observation. The [decision index](../docs/decisions.md) names
the next question and the counted failures.

## Verification and completion

Keep three results apart.

1. **Checked abstract rules.** None. This LLP has no model.
2. **Source correspondence.** B2–B9 with the cited source lines and
   family LLPs. No model run checks it. Run `pnpm check:llp-refs` and
   `pnpm check:pairing` on the exact committed archive.
3. **Gate grading.** Unchanged. This LLP adds no gate row and no pass.
