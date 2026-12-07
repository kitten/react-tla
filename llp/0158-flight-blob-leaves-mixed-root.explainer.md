# Blob leaves in successful iterator outcomes of the mixed Flight root

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

[LLP 0127](0127-flight-iterator-blob-return.explainer.md) and
[LLP 0128](0128-flight-iterator-blob-yields.explainer.md) prove native
Blob leaves in the outcomes of one single-shot iterator, with ledgers
off. [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) and
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
prove several iterator fields in the mixed root without Blob leaves.
LLP 0157 B10 names the first missing premise: isolation of the Blob
read jobs from the jobs of other handles and of the ordinary part.

This LLP proves, at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`,
a narrow class: benign public Blob leaves in the successful outcomes of
single-shot and `X` fields of the mixed root, beside at least one other
iterator field. B2 traces the Blob work in the source. B3 separates the
writers and their actual schedule constraints. B4 shows the isolation.
B5 gives IDs, pending units, close, pressure and framing. B6 gives
client routing, installation, readiness and local rank. B7 gives
outcomes and identity, B8 service and B9 the ledger flag bridge. B10
lists open cases and B11 separates proof, family lemmas and premises.

This is a source proof in prose for every finite number of fields,
readers, items, Blob leaves and windows under the premises of B1. It
advances Q62 coverage for this class only. The Q62 coverage requirement
is still unmet. This LLP gives no qualified pass and no Q60 cutoff.

## Behaviour

### B1: Fix the class

Prose-only. Let the **mixed input with Blob leaves**, `MB`, be the
mixed input `MX` of LLP 0157 B1, with its premises, but with these
changes:

1. **At least two iterator fields.** The root has `k ≥ 2` iterator
   fields. Each is a single-shot field of LLP 0156 B1 or an `X` field
   of LLP 0157 B1. The ordinary part of LLP 0156 B10 can be empty.
2. **Blob leaves.** The outcome tree of any yield can hold any finite
   number of Blob leaves, also a Blob as the whole yield (LLP 0128 B1).
   The return of a field can hold at most one Blob leaf, also as the
   whole return (LLP 0127 B1). LLP 0157 B1 item 1 excluded Blob leaves.
   This item admits them, and LLP 0157 B1 item 1 holds otherwise.
3. **Benign public Blobs.** Each leaf is a fresh object that the
   realm's own `Blob` constructor made. It is not a `File` or an
   instance of a subclass, and it has no own property. The `Blob`
   prototype and the stream built-ins are unmodified. The bytes and the
   normalized `type` of each leaf are fixed before scheduling.
4. **Identity.** Each Blob occurs once in all outcomes of all fields.
   No Blob is reachable from `R`, the ordinary part, another field or
   another outcome. So LLP 0157 B1 item 3 holds with the Blobs as
   outcome objects of their own handle.
5. **Host reads.** For each leaf, the reader premise of LLP 0127 B1
   holds: a successful finite list of fresh `Uint8Array` windows and
   then done, with stable windows until output takes their bytes and
   ordered concatenation equal to the fixed bytes. The view identities
   are disjoint across all lists of all leaves of all fields, and from
   every authored object of every part. Client construction from the
   windows and the normalized type keeps the bytes and the type. Host
   read code runs no authored code, calls no React API and does not
   enter Flight synchronously. No read completion time, number of
   windows or order between the reads of different Blobs follows from
   the source, and none is assumed.
6. **Bounds.** For each leaf `β` with `mβ` windows,
   `1 + mβ ≤ 2^32 - 1`. The ID bound of B5 and the length bounds of
   LLP 0128 B3 hold.
7. **Ledger flag.** The premise of no authored ledger use is the
   execution premise of LLP 0156 B12. By item 5, host read code is not
   authored code of the request and adds no such execution.

Shared Blobs, Blob leaves outside iterator outcomes, two Blob leaves in
one return, failed or canceled reads and the other open cases of B10
are outside the class.

### B2: Blob work in the source

Prose-only. The walk of an outcome reaches a Blob leaf in an item job
or in the outline retry of a done job. An item job walks the wrapper
`{'': v}`. A done job with a non-undefined return outlines it in a
synchronous retry
(`Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`).
The walk misses the dedupe map at the Blob, because the Blob is fresh
(`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`),
and the Blob branch calls `serializeBlob`
(`Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`).
That function does these steps in the walk:

1. **Task.** It makes the array `[blob.type]` and creates a task with
   that model
   (`Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`).
   The task takes the next ID `b`, adds one pending unit and, because
   it has no key path and no implicit slot, writes the by-value entry
   of the array at `b`
   (`Source packages/react-server/src/ReactFlightServer.js:4004@f732f2ad70f3`).
   The task joins the abortable set.
2. **Reader.** It gets the default reader of `blob.stream()`. The
   cache signal of the request is not aborted then (B5), so it adds an
   abort listener to that signal and starts the first read.
3. **Marker.** It returns `$B` and the hex ID `b` at once. The walk does
   not suspend.

Each read step is a native Promise reaction of the host read. A step
with a window pushes the window onto the array and starts the next
read. The done step removes the abort listener and pings the task.
These steps push no row, reserve no ID and add no pending unit. A step
that finds the task not pending returns at once.

`pingTask` appends the task to the pinged list. If the list was empty,
it schedules a work batch in the request context: a microtask while the
request status is `OPENING`, and otherwise an immediate
(`Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`,
`Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`).
A batch takes the whole pinged list, retries each task in list order,
completes the work and flushes
(`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`).

The retry of the Blob task sets `modelRoot` to the array and walks it
(`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
At the root the walk finds the entry of the array with the by-value ID
of the task, so it clears `modelRoot` and renders the array
(`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
The type is a string. It takes the long-text definition at 1024 UTF-16
units or more
(`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`).
Each window takes a new binary definition
(`Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`).
The retry cannot suspend, because the array holds only a string and
byte windows. So one retry pushes the whole **input block** of `β`:
the optional type definition, the part definitions in reader order and
the model at `b` (LLP 0128 B2).

### B3: Writers and their actual schedule constraints

Prose-only. Five kinds of job write to the regular queue or schedule
writers. Each job runs to its end with no other job inside it.

1. **The root job.** The first pass, a microtask that `startWork`
   schedules. It queues the start rows, the rows of the ordinary part
   that its walk makes and the root model (LLP 0156 B4, B10).
2. **Iterator jobs.** The native reactions of `next()` of each
   generator `gi`. The job `m + 1` of handle `i` is requested only by
   job `m`, after its emission
   (`Source packages/react-server/src/ReactFlightServer.js:2072@f732f2ad70f3`).
   The jobs of one handle form a chain. The jobs of different handles
   have no order between them except what the generators wait on.
3. **Read steps.** The native reactions of the host reads of one Blob.
   The first read starts in the job that made the Blob task, so every
   read step runs after that job ends. The steps of one Blob form a
   chain. The host decides when each read settles. The reads of
   different Blobs can be ordered by the host or not. This LLP assumes
   neither.
4. **Work batches.** A batch retries every task that was pinged since
   the last batch started, in ping order. One batch can hold the Blob
   tasks of several handles, and Promise tasks of the ordinary part.
   So two Blob retries are not independent jobs: when both pings come
   before the batch runs, they share it and run in ping order. A batch
   is a microtask or an immediate (B2). It never runs inside an
   iterator job, and no iterator job or read step runs inside it.
5. **Flushes.** A scheduled flush, or the flush at the end of a batch.
   A flush writes queued rows and pushes no row.

The proof uses only these order facts:

- **O1.** Each job runs to its end, and each task retry inside a batch
  pushes its whole block. So no row of another owner falls inside a
  block.
- **O2.** The input block of `β` follows the block of the job that
  made the Blob task of `β`. The read steps start after that job, and
  the retry needs the done ping.
- **O3.** The blocks of one handle follow its chain of iterator jobs.
- **O4.** The regular queue is FIFO under every flush cut
  ([LLP 0135](0135-flight-flush-cut.explainer.md) B5).

There is no other order fact. The input block of `β` can come before or
after any block of another handle, any Promise retry block, any other
input block and any later block of its own handle, also its `C`. This
LLP does not claim that every order that satisfies O1–O4 is
realizable. The proof holds for every completing trace, because it
uses only O1–O4.

### B4: Isolation of the Blob work

Prose-only. LLP 0156 B2 lists the shared server state. The Blob work
touches it as follows.

1. **Counters and queues.** The Blob task reserves one ID and one unit
   in the job that walks the leaf (B2 item 1). The retry reserves the
   definition IDs and units of its block. B5 counts them.
2. **The dedupe map.** The new keys are the Blobs, the task arrays and
   the windows. A Blob can get a path entry under a parent that has an
   entry. A window gets a path entry under its task array. By B1
   items 4 and 5 these keys are fresh and owned by one leaf of one
   handle. So a walk of an iterator job, an outline, a Promise retry or
   a collection outline meets no key of another owner. The only hit of
   a Blob retry is its own array at its root, with the by-value ID of
   the task. The keys of LLP 0157 B2 keep their facts.
3. **The model root.** A Blob retry sets `modelRoot` before its walk,
   clears it at its root and leaves the value of its own walk. A later
   iterator job starts with that value and reads it only after a hit.
   An item job has no hit (item 2). Each outline and each Promise retry
   sets its own value first. So no job reads a value of another owner.
4. **The row size.** The retry frame restores it on exit
   (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   The Blob work has no element and no lazy value.
5. **Task sets, the pinged list and the abort signal.** Each Blob task
   is in the abortable set, and its retry completes it. The pinged list
   is shared, which is why B3 item 4 puts several retries in one batch.
   Each abort listener is the listener of one Blob, and only its own
   done step removes it. The cache signal aborts only at a flush end
   with zero pending units (B5), which is after every Blob retry.
6. **Generators.** The read steps call no generator, and an iterator
   job calls no read. By B1 item 5 the host reads run no authored code.

Thus each iterator job pushes the rows of LLP 0157 B2–B3 for its handle,
with a `$B` marker in place of each Blob leaf. Each Blob retry pushes
the input block of its own leaf. No Blob work reads or writes a dedupe
entry, a controller or a value of another handle or of the ordinary
part.

### B5: IDs, pending units, close, pressure and framing

Prose-only. Let `AX` be the ID bound of `MX` without Blob leaves
(LLP 0156 B10 item 2, with the `X` handles of LLP 0157 B3). For leaf
`β` let `hβ` be one if its type takes the long-text branch, and zero
otherwise. The maximum ID is

`AB = AX + Σβ (1 + mβ + hβ)`.

Each reservation takes the current value of the one counter, so the
induction of LLP 0156 B3 gives fresh IDs in every order of jobs and
retries. The order changes which ID a role gets, not the roles or
their count. Require `AB ≤ 2^31 - 1` and the length bounds of LLP 0128
B3, so every row ID is a lowercase hex number of at most eight digits,
and LLP 0100 frames every row.

The lifetime pending count adds `Σβ (1 + 2(mβ + hβ))` to that of `MX`:
one unit for each Blob task and two for each definition (LLP 0128 B3).

**No early close.** At every point, `pendingChunks` is the units of the
queued rows, plus one for each handle whose `C` is not yet written, plus
one for each Blob task that has not been retried, plus the units of
the pending Promise tasks of the ordinary part. So while any generator
owes a job or any Blob is still read, the count is at least one. The
response closes and the cache signal aborts only at a flush end with
zero units
(`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
So the signal reaches no Blob that is still read, and the done step has
already removed each abort listener. This holds also after every `C`
has flushed, when only a Blob of a return is still read (LLP 0127 B2).

**Pressure.** An iterator job does not schedule a flush while tasks are
pinged
(`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`),
and the batch flushes at its end. Either way a flush writes the queue in
order. A false write result stops the loop and detaches the
destination, and the drain resumes it (LLP 0135). So the written word is
the queue word for every cut, pressure and drain.

**Empty rows.** An empty window is a length pair with an empty payload,
and the model at `b` follows it in the same block. A list with no
window gives only the model at `b`. With LLP 0156 B5, every empty row
has a later nonempty row on the main endpoint, and LLP 0100 gives the
same rows for every byte partition.

**Projection.** Remove every row that is not of handle `i` or of a
Blob of handle `i`. The result satisfies the order edges of LLP 0128
B2 for handle `i`: the start row, the item blocks in order, the return
block ending in `C`, and each input block after the block that made
its task. LLP 0128 B3–B5 use only these edges and the counts by role.
So they apply to the projection. This LLP does not claim that the
projection is a realizable trace of the single-field run.

### B6: Client routing, installation, readiness and local rank

Prose-only. All IDs are distinct (B5), so no Blob row has an ID `si`.
The rows of an input block route by ID to the response chunks, not to
a controller. A part row installs an initialized chunk at its new ID
(`Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`).
The model at `b` resolves the pending chunk at `b` in place, or is
kept as a recipe
(`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
So the controller of each handle sees the rows of LLP 0156 B6 and
LLP 0157 B4, and their lemmas hold as they are.

**Installation.** The part and type IDs occur only in the model at
`b`, which follows them in its block. So each replacement-style row
installs before its first lookup (LLP 0128 B4). The model at `b` can
come after the item or outline that holds `$B`. That is a late writer
of an ordinary model, as for the symbols of LLP 0134 B8. No waiter is
lost.

**Local rank.** Add these edges to the joint graph of LLP 0156 B10 and
LLP 0134 B8: from an item cell or a return outline to the model at `b`
of each of its Blob leaves, and from that model to its part and type
definitions. The definitions have rank zero and the model at `b` has
rank one. The new edges stay inside the outcome subgraph of one handle.
The root, the ordinary part and the other handles have no edge to any
`b`. So the graph stays acyclic, the rank induction of LLP 0134 B8
holds, and a Blob changes only the readiness of the cells of its own
handle. As in LLP 0128 B5, the ready prefix of a handle stops at its
first cell that is not granted, and a later cell or `C` can be ready
first.

**Grant wakes.** `$B` calls `getOutlinedModel` with `createBlob`
(`Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
When the model at `b` arrives after a subscription, its dispatch makes
`new Blob(model.slice(1), {type: model[0]})`
(`Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`),
fills the waiting position and can wake listeners of the program. That
wake runs in the dispatch of the row at `b`, not in a fill or a `close`
of any controller. So a call from such a listener is a call at a step
boundary of every controller, where the open lemma of LLP 0157 B4
holds with its pending clause.

### B7: Outcomes, identity and completed agreement

Prose-only. A single-shot handle has the outcomes of LLP 0128 B4–B5,
renamed by the projection of B5. An `X` handle has the site law and
the outcome law of LLP 0157 B4–B5. A designated cell of an `X` is one
chunk for all readers. That chunk is initialized once, so each `$B` in
it calls `createBlob` once, and every reader that makes call `k` gets
the same Blob objects. The model at `b` is read only through the one
marker of its leaf. Surplus outcomes hold no Blob.

The certified observation is that of LLP 0157 B5, with each Blob leaf
observed as a native Blob with the fixed bytes and normalized type, one
allocation for each leaf, as in LLP 0128 B1. The window partition, the
window views and the input array are not observed.

**Completed agreement.** Take two completed schedules of an input of
`MB` with any job order, batch composition, read completion order,
flush cut, byte partition and interleaving of calls, as in LLP 0157 B7.
The program makes the same calls. Each call has the outcome of its
ordinal, each Blob has its fixed bytes and type, and the alias
partition of the named allocations is the same. So the schedules agree
on the certified observation.

### B8: Service and completion

Prose-only. Assume the service of LLP 0157 B6 and, for each Blob, the
service of every read step, its ping and its batch. Each list is
finite, so each Blob task is pinged, retried and written. By B5 the
response does not close before that. Under complete FIFO delivery every
input block reaches the client. Each subscribed call then discharges
its own finite rank, and the observation of B7 follows. Complete
receipt alone gives no demand, and EOF grants nothing (LLP 0128 B5).

### B9: The ledger flag bridge

Prose-only. Take `MB` in the pinned build with the flag on and the
premise of B1 item 7. The Blob work adds these steps to those of
LLP 0157 B8:

1. **Task creation.** A Blob task gets a new unit with its ID. In an
   item job `currentUnit` is `null`, and `resolveCreatorUnit` reads the
   async store. If the store holds no unit of this request, the creator
   is the root unit
   (`Source packages/react-server/src/ReactFlightServer.js:1189@f732f2ad70f3`).
   In an outline retry the creator is the unit of the outline task. In
   both cases the creator read writes only the creator field of the new
   unit (LLP 0156 B12, J3).
2. **Host calls.** The `type` getter, `stream`, `getReader` and the
   reads are host code. By B1 item 5 they call no `cache` wrapped
   function, no ledger API and no hint.
3. **Read steps.** They push windows, start reads, remove the abort
   listener and ping. `pingTask` reads no unit and schedules the batch
   in the request context
   (`Source packages/react-server/src/ReactFlightServer.js:8311@f732f2ad70f3`).
   No read step reads a ledger field.
4. **The retry.** `retryTask` runs it in the frame of the task unit
   (`Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`),
   as for a Promise retry in LLP 0156 B12 item 3. Its only hit is its
   own root with the by-value ID of the task, which takes the branch of
   the current root and does not call `recordUnitReference`
   (`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   The windows miss, and a string has no entry.
5. **Completion.** The batch calls `completeWork`, which returns at the
   first two tests of `completeLedgerWork` by J1.
6. **Client.** The rows are model rows, `o` pairs and `T` pairs. The
   marker `$B` takes its own case. None is a ledger tag or `$y`
   (`Source packages/react-client/src/ReactFlightClient.js:6088@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:3117@f732f2ad70f3`).

Each step keeps `J1`–`J6` of LLP 0156 B12. The new unit is clean (J3).
The dedupe entries, counters, queues, task sets and the pinged list are
the same in both builds (J5). The retry frame keeps J6. So the
consequences of LLP 0156 B12 hold for `MB`: the flag adds no ID,
pending unit, row, wait or service dependency, and the client gets the
word of the ledger-off build. LLP 0156 B12 item 3 says that an item job
makes no task. With Blob leaves an item job makes Blob tasks, and
item 1 above treats them.

### B10: Open cases

Prose-only. Each case is outside `MB`. The second part names its first
missing premise. The list is not complete.

- **One iterator field with Blob leaves, with or without an ordinary
  part.** The class requires `k ≥ 2`. This LLP makes no check for
  `k = 1`. LLPs 0127, 0128 and 0130 cover their own single-handle
  classes with ledgers off.
- **Blob leaves outside iterator outcomes,** in root fields, Promise
  results or collections. A Blob token in the induction of LLP 0134 B8,
  and the order of a Blob retry against ordinary Promise blocks that
  read it.
- **Shared Blobs,** one Blob at two positions or in two handles. A
  constructor identity certificate (LLP 0134 open roles).
- **Two or more Blob leaves in one return.** An outline proof with
  several Blob tasks (LLPs 0127–0128).
- **Failed or canceled reads, and abort.** The error path of
  `serializeBlob` queues an error row. No rejection certificate exists
  in the mixed root (LLP 0157 B10).
- **`File`, subclasses and modified built-ins.** A host premise for
  their `type` and stream.
- **Hints, rejection, aliases across outcomes, authored ledger use,
  outcome-dependent call programs and the excluded lanes.** As in
  LLP 0157 B10.

### B11: Proof, family lemmas and premises

Prose-only.

- **Proved here.** The trace of the Blob work (B2), the writers and
  the order facts O1–O4 (B3), the isolation (B4), the ID and pending
  counts, the stop by Blob units, pressure, empty rows and the
  projection (B5), routing, installation, local rank and grant wakes
  (B6), shared Blob identity at the designated cells of an `X` and
  completed agreement (B7), service (B8) and the extension of the
  ledger bridge (B9).
- **Taken from family LLPs.** The single Blob return of LLP 0127, the
  Blob yields of LLP 0128 B2–B5, the mixed root of LLP 0156 B2–B7, B10
  and B12, the `X` results of LLP 0157 B2–B8, LLP 0100 framing, the
  LLP 0135 flush cut and the LLP 0134 B8 rank induction.
- **Assumed.** The premises of LLP 0157 B11, the host read premise of
  B1 item 5, the bounds of B1 item 6 and B5, and service of each read
  step, ping and batch. They restrict the proof, not Q62's legal
  schedules.

## Boundary contract

The covered class is `MB` of B1, in the pinned build with the ledger
flag on and no authored ledger use, and in the ledger-off profile of
LLP 0134. Its certified observation is that of B7. Every other input
is open, as in LLP 0134 B7. B10 names the first missing premise of the
known open cases. The list is not complete.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`
  makes the Blob task, starts the reader and returns the marker.
- `Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4004@f732f2ad70f3`
  reserve the task ID and write the entry of its array.
- `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`
  ping a task and retry the pinged list in one batch.
- `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`
  retry the task and render its own root.
- `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  closes the response at zero pending units.
- `Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`
  revive `$B` and make the Blob.

## Invariants

Each Blob task holds one pending unit until its retry, so the response
does not close while a Blob is read. Each input block is contiguous and
follows the job that made its task. Blob keys and rows belong to one
leaf of one handle. Each Blob grants only cells of its own handle, and
the readers of an `X` share the Blob of a designated cell.

## Model

Prose-only composition. No new finite model. The order facts O1–O4
are few, and the per-handle results come from LLPs 0127, 0128 and 0157.

## Rulings

Q1–Q65 and R-088 are unchanged. Q64 and Q65 keep their counted FAILs
and allowances. Q62 remains open with no qualified pass. No Q66: B7
applies the Blob observation of LLP 0128 B1 as it stands. The
[decision index](../docs/decisions.md) names the next question and the
counted failures.

## Verification and completion

Keep three results apart.

1. **Checked abstract rules.** None. This LLP has no model.
2. **Source correspondence.** B2–B9 with the cited source lines and
   family LLPs. No model run checks it. Run `pnpm check:llp-refs` and
   `pnpm check:pairing` on the exact committed archive.
3. **Gate grading.** Unchanged. This LLP adds no gate row and no pass.
