# Blob leaves in successful iterator outcomes of the mixed Flight root

**Type:** Explainer
**Status:** Active
**Systems:** webpack Node main production transport and client at the stated React revision (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0127](0127-flight-iterator-blob-return.explainer.md) and
[LLP 0128](0128-flight-iterator-blob-yields.explainer.md) describe the source cases for native Blob leaves in the outcomes of
one single-shot iterator with ledgers off. [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) and
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
describe mixed roots with several iterator fields and no Blob leaves.
LLP 0157 B10 names the first missing premise: isolation of the Blob
read jobs from the jobs of other handles and of the ordinary part.

The source arguments and original observations use React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The reproduction commands
in [Verification and completion](#verification-and-completion) also cover
the current checkout pin. The source argument describes
a narrow class: benign public Blob leaves in successful single-shot and
`X` outcomes beside at least one other iterator field. B12–B14 cover
the one-field and multiple-Blob return cases. B15–B20 place valid Dates
beside outcome Blobs in standalone and mixed roots. B21–B32 and B34
join those outcomes with ordinary Dates, registry symbols and Promise
fields. B33 indexes the permitted Date, symbol and Blob placements
and joins without proposing a new class.
B2 traces the Blob work in the source. B3 separates the
writers and their actual schedule constraints. B4 shows the isolation.
B5 gives IDs, pending units, close, pressure and framing. B6 gives
client routing, installation, readiness and local rank. B7 gives
outcomes and identity, B8 service and B9 the ledger flag bridge. B10
lists open cases and B11 records the family lemmas and the premises of their use.
[LLP 0159](0159-flight-blob-root-fields.explainer.md) adds Blob leaves
at root fields and Promise results, also at the end of fresh nested
record and array paths and in fresh Maps and Sets at root fields, at
the end of such paths or as the whole result of a Promise.

B35–B37 add checked evidence for a finite single-shot slice of B12.
B1–B34 explain proposed extensions to finite families with the
placement, input and service premises stated for each class. It
supplies no additional all-order coverage credit beyond the checked profiles in
B35–B37. The general correspondence and a cutoff remain open.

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

Shared Blobs, Blob leaves outside iterator outcomes, failed or canceled
reads and the other open cases of B10 are outside the class. B12 and
B14 replace item 1 for one iterator field, and B13 widens item 2 to
several Blob leaves in one return.

### B2: Blob work in the source

Prose-only. The walk of an outcome reaches a Blob leaf in an item job
or in the outline retry of a done job. An item job walks the wrapper
`{'': v}`. A done job with a non-undefined return outlines it in a
synchronous retry
(`Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`).
The dedupe lookup comes before the Blob branch
(`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5163@f732f2ad70f3`).
Its result depends on the position of the leaf:

- **A leaf in a yield, or a leaf below the root of a return tree.**
  The Blob is fresh (B1 item 4), so the lookup misses. If the parent
  has an entry, the walk writes a path entry for the Blob under it.
- **A Blob as the whole return.** The outline task has the Blob as its
  model. `createTaskWithID` writes the by-value entry of that model at
  the outline ID, because the task has no key path and no implicit
  slot
  (`Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`).
  The outline retry sets `modelRoot` to the Blob. So the lookup at the
  root hits the entry of its own task, with the by-value ID of that
  task. It clears `modelRoot` and does not return. This is the
  own-root hit of LLP 0127 B2.

In both cases the walk then takes the Blob branch, which calls
`serializeBlob`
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

The explanation uses only these order facts:

- **O1.** Each job runs to its end, and each task retry inside a batch
  pushes its whole block. So no row of another owner falls inside a
  block.
- **O2.** The input block of `β` follows the block of the job that
  made the Blob task of `β`. The read steps start after that job, and
  the retry needs the done ping.
- **O3.** The blocks of one handle follow its chain of iterator jobs.
- **O4.** The proposed transport correspondence requires regular FIFO across flush cuts
  ([LLP 0135](0135-flight-flush-cut.explainer.md) B5).

O1–O4 leave the relative order of unrelated blocks unconstrained in
the proposed comparison. A yield Blob can finish before or after its
own handle’s `C`, subject to actual read, ping and batch order. A
return Blob block always follows the done job that queued its outline
and `C`. Justifying a source trace requires the actual job constraints
above in addition to its projected block order.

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
   the task. The only hit at a leaf is in the outline retry of a Blob
   that is the whole return: the Blob at the root, with the by-value
   ID of the outline task (B2). It is a hit of the own root of the
   task. The keys of LLP 0157 B2 keep their facts.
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

The proposed projection uses the LLP 0157 B2–B3 rows for a handle
with a `$B` marker per Blob leaf and an input block per Blob retry.
Its open isolation obligation excludes cross-handle and ordinary-part
dedupe entries, controllers and values from the Blob work.

### B5: IDs, pending units, close, pressure and framing

Prose-only. Let `AX` be the ID bound of `MX` without Blob leaves
(LLP 0156 B10 item 2, with the `X` handles of LLP 0157 B3). Count
the same base roles, including a return outline whenever the return
is non-undefined. Removing a Blob input block from the inventory
does not remove its holder. For leaf `β`, let `hβ` be one if its
type takes the long-text branch, and zero otherwise. The maximum ID is

`AB = AX + Σβ (1 + mβ + hβ)`.

Each reservation takes the current value of the shared counter. The
proposed extension of LLP 0156 B3 would preserve ID freshness, role
identity and role counts across job and retry orders. Require `AB ≤ 2^31 - 1` and the length bounds of LLP 0128
B3, so every row ID is a lowercase hex number of at most eight digits,
and apply the framing obligations of LLP 0100.

The lifetime pending charge adds `Σβ (1 + 2(mβ + hβ))` to that of `MX`:
one unit for each Blob task and two for each definition (LLP 0128 B3).

**No early close.** A unit is added when a task or a definition
reserves its row, and a flush debits it when it writes that row. The
stream task of a handle holds the unit of its `C`. The done job queues
`C` with no new unit
(`Source packages/react-server/src/ReactFlightServer.js:2041@f732f2ad70f3`).
So at each job boundary, `pendingChunks` is the sum of these terms:

- the units of the queued rows that no flush has written yet;
- one for each handle whose `C` is not yet queued;
- one for each Blob task that has not been retried;
- the units of the pending Promise tasks of the ordinary part.

A `C` that is queued and not yet written counts in the first term
only. Inside a job the equation can fail between an increment and the
queue push that follows it. The zero test is at a flush end
(`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
A flush only writes rows and debits their units. A batch flushes after
all of its retries and its `completeWork`. So at the zero test the
equation holds, with the rows of that flush removed.

While a generator owes a job, its `C` is not queued. While a Blob is
read, its task is not retried. In either case the count is at least
one. So the response closes and the cache signal aborts only after
every Blob task is retried. The signal reaches no Blob that is still
read, and the done step has already removed each abort listener. This
holds also after every `C` has flushed, when only a Blob of a return
is still read (LLP 0127 B2). The same terms show that the signal is
not aborted when `serializeBlob` runs (B2 item 2). An item job runs
before `C` of its handle is queued. A done job walks its return before
it queues `C`.

**Pressure.** An iterator job does not schedule a flush while tasks are
pinged
(`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`),
and the batch flushes at its end. Either way a flush writes the queue in
order. A false write result stops the loop and detaches the
destination, and the drain resumes it (LLP 0135). The proposed transport correspondence requires delivery of the queue
word across cuts, pressure stops and drains. Byte lengths count UTF-8
bytes for text and actual window bytes for parts. Each binary pair
is queued as a header and its exact payload. Its publication and a
client offer ending in the header or body are separate events.

**Empty rows.** An empty window is a length pair with an empty payload.
The later model at `b` provides nonempty successor bytes even when input
stops at the empty row’s comma. A windowless Blob still has its model
and, for a long type, a type definition. The framing transfer uses
LLP 0156 B5 for the successor bytes and LLP 0100 for the partition
cases. EOF supplies no bytes.

**Projection.** Remove every row that is not of handle `i` or of a
Blob of handle `i`. The result satisfies the order edges of LLP 0128
B2 for handle `i`: the start row, the item blocks in order, the return
block ending in `C`, and each input block after the block that made
its task. LLP 0128 B3–B5 use only these edges and the counts by role.
They identify what the proposed transfer to the projection must preserve. This LLP does not claim that the
projection is a realizable trace of the single-field run.

### B6: Client routing, installation, readiness and local rank

Prose-only. All IDs are distinct (B5), so no Blob row has an ID `si`.
The rows of an input block route by ID to the response chunks, not to
a controller. A part row installs an initialized chunk at its new ID
(`Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`).
The model at `b` resolves the pending chunk at `b` in place, or is
kept as a recipe
(`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
The proposed routing transfer requires each controller to see its
rows as described by LLP 0156 B6 and LLP 0157 B4.

**Installation.** The part and type IDs occur only in the model at
`b`, which follows them in its block. So each replacement-style row
installs before its first lookup (LLP 0128 B4). The model carries
the normalized type and ordered part references. Decoding relies on
stable FIFO input, including any retained view of a part through the
last Blob construction that reads it (LLP 0127 B3, B5 and LLP 0128
B3, B5). A definition’s dispatch alone does not establish this
lifetime premise. The model at `b` can
come after the item or outline that holds `$B`. That is a late writer
of an ordinary model, as for the symbols of LLP 0134 B8. No waiter is
lost.

**Local rank.** Add these edges to the joint graph of LLP 0156 B10 and
LLP 0134 B8: from an item cell or a return outline to the model at `b`
of each of its Blob leaves, and from that model to its part and type
definitions. The definitions have rank zero and the model at `b` has
rank one. The new edges stay inside the outcome subgraph of one handle.
The root, the ordinary part and the other handles have no edge to any
`b`. These edges motivate the proposed extension of LLP 0134 B8: keep
the graph acyclic and restrict a Blob's readiness effects to its own
handle. As in LLP 0128 B5, the ready prefix of a handle stops at its
first cell that is not granted, and a later cell or `C` can be ready
first.

**Grant wakes.** `$B` calls `getOutlinedModel` with `createBlob`
(`Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
The marker is revived when the cell that holds it is parsed. For an
item, that cell is the item cell. For a return, the terminal cell holds
`$` and the outline ID, and the parse of the outline revives the
marker. A cell is parsed at one of two times:

- **In the fill.** If a call subscribed to the cell before its row
  arrives, the fill resolves the cell and initializes it at once,
  because the cell has a resolve listener
  (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
  This is the item fill or the terminal write of `close`.
- **At a later subscription.** Otherwise the cell keeps its recipe.
  The first `then` on it initializes it, in a call of the program,
  outside every fill.

The wake of the cell then depends on the order of the row at `b` and
that parse:

1. **`b` before the parse.** The chunk at `b` is resolved or
   initialized. Its definitions precede it in its block, so
   `getOutlinedModel` initializes it, makes
   `new Blob(model.slice(1), {type: model[0]})` at once
   (`Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`)
   and adds no dependency. If no other dependency is missing, the
   parse completes the cell. With a parse in the fill, the cell wakes
   its listeners inside the fill. That is the wake transient of
   LLP 0157 B4: cell `w` is written and `w` is not yet incremented, or
   for the terminal the latch is set and `w = n`. The proposed inline-wake transfer uses the equations, latch and
   closed clauses and site law without assuming the pending clause. With a parse at a later subscription, no
   fill is active, and the Blob is made inside the call of the program.
2. **`b` after the parse.** `getOutlinedModel` calls
   `waitForReference`, which adds one dependency to the handler of the
   parse
   (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
   The cell stays blocked. In a fill, the wake attaches the listeners
   again and calls no function of the program before the fill
   increments `w` (LLP 0157 B4). Later the row at `b` resolves the
   chunk at `b`. That chunk has the reference as a listener, so it
   initializes at once, makes the Blob and fulfills the reference
   (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
   When that removes the last dependency, the cell completes and wakes
   the listeners of the program. This wake runs in the dispatch of the
   row at `b`. Row dispatch is not reentrant, so no fill or `close` of
   any controller is active. The wake is at a step boundary of every
   controller. For the handle of the cell, the proposed transfer uses LLP 0157 B4's
   open and pending clauses before `C`, and its closed and site clauses
   after the latch sets and fixes `LC`.

**Deferred return.** A return outline is pushed before `C` in the done
job, so its row precedes `C`. Its models at `b` can follow `C`. The
terminal cell is parsed in `close` or at a later subscription, so after
the latch. If that parse finds the model at some `b` missing, the cell
is blocked. In `close`, the write of the blocked terminal calls no
function of the program, and the loop resolves every reserved surplus
cell with done before the Blob exists. The wake of the terminal cell is
then in the dispatch of a row at `b`, after the latch. The proposed transfer for that listener uses the closed case of
LLP 0157 B4 with one reader: a call with
`dρ < LC` takes the retained cell `dρ`, and a call with `dρ = LC` takes
a fast-path chunk. The proposed site comparison keys the outcome by that route,
independently of the wake time.

### B7: Outcomes, identity and completed agreement

Prose-only. A single-shot handle has the outcomes of LLP 0128 B4–B5,
renamed by the projection of B5. The proposed correspondence for an `X` handle uses the site and outcome laws of LLP 0157 B4–B5. It requires one chunk per designated cell and one initialization of that chunk, so the source argument compares each reader’s call `k` against the Blob objects created by that initialization. The model at `b` is read only through the one
marker of its leaf. Surplus outcomes hold no Blob.

The proposed observation is that of LLP 0157 B5, with each Blob leaf
observed as a native Blob with the fixed bytes and normalized type, one
allocation for each leaf, as in LLP 0128 B1. The window partition, the
window views and the input array are not observed.

**Completed agreement.** Take two completed schedules of an input of
`MB` with any job order, batch composition, read completion order,
flush cut, byte partition and interleaving of calls, as in LLP 0157 B7.
The program makes the same calls. The proposed comparison requires ordinal outcomes, fixed Blob bytes and type, and the same alias partition of named allocations. Agreement would follow from that correspondence. A rewrite comparison
needs legal completed runs of both implementations on the same
authored input and demand program, and a mapping of each handle,
ordinal and leaf path. The comparison preserves bytes, normalized
type and alias classes at those sites while allowing part boundaries,
IDs and readiness times to vary.

### B8: Service and completion

Prose-only. Assume the service of LLP 0157 B6 and, for each Blob, the
service of every read step, its ping and its batch. Each list is
finite, so each Blob task is pinged, retried and written. By B5 the
response does not close before that. Under complete FIFO delivery every
input block reaches the client. For the joint completion argument,
first establish server service of every generator, read, retry and
queued output, including drain/resume and normal writable end. Then
show complete stable FIFO receipt and service of each owed call and
subscription. A rank argument must connect each demanded cell to its
own definitions through its holder, including the outline for a
return, and discharge every missing edge. B13 requires all missing
Blob models of the outline to discharge. In B21–B34, include root
imports and demanded Promise results wherever the class adds them.
Fulfillment of the authored Promises and service of their value
reactions, retries and output are additional premises there.

These obligations concern one joint run. A producer finish, a full
receive prefix and each separately completable projection cannot by
themselves show that the same run serves every owed observation.
An unrequested cell or unsubscribed recipe may remain unparsed
through EOF. EOF grants nothing (LLP 0128 B5).

### B9: The ledger flag bridge

Prose-only. Take `MB` in the pinned build with the flag on and the
premise of B1 item 7. The Blob work adds these steps to those of
LLP 0157 B8:

1. **Task creation.** A Blob task gets a new unit with its ID. The
   creator is `currentUnitForRequest`: the running unit if it belongs
   to this request, and otherwise the root unit
   (`Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1189@f732f2ad70f3`).
   In an item job `currentUnit` is `null`, so the running unit is the
   value of the async store, or `null` when the store is empty
   (`Source packages/react-server/src/ReactFlightServer.js:1175@f732f2ad70f3`).
   The pinned source does not fix the store in an iterator reaction
   (LLP 0156 B12 item 3), and this LLP does not assume which value it
   holds. Whatever it holds, the creator is a unit of this request. The
   outline task of a done job gets its creator in the same way. In an
   outline retry, `retryTask` has set `currentUnit` to the unit of the
   outline task, so that unit is the creator of each Blob task of the
   return, also of a Blob that is the whole return. In every case the
   creator read writes only the creator field of the new unit (LLP 0156
   B12, J3). Only `emitUnitDeclaration` and `declareUnit` read a
   creator, and they do not run (LLP 0156 B12 item 5).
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
   The windows miss, and a string has no entry. The outline retry of a
   Blob that is the whole return hits the Blob at its root with the
   by-value ID of the outline task (B2). It takes the same branch and
   makes no call. This is the one hit of a handle in LLP 0156 B12
   item 4, with a Blob as the outline root.
5. **Completion.** The batch calls `completeWork`, which returns at the
   first two tests of `completeLedgerWork` by J1.
6. **Client.** The rows are model rows, `o` pairs and `T` pairs. The
   marker `$B` takes its own case. None is a ledger tag or `$y`
   (`Source packages/react-client/src/ReactFlightClient.js:6088@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:3117@f732f2ad70f3`).

The proposed `MB` bridge would preserve `J1`–`J6` of LLP 0156 B12.
The case analysis tracks a clean new unit, equal dedupe entries, counters,
queues, task sets and pinged lists, and a preserved retry frame. Its open
comparison requires the same word and no added ID, pending unit, row,
wait or service dependency. LLP 0156 B12 item 3 says that an item job
makes no task. With Blob leaves an item job makes Blob tasks, and
item 1 above treats them.

### B10: Open cases

Prose-only. Each case is outside `MB`, `MB1` of B12, `MB1+` of B14,
the widening of B13, `MB1YT` of B15, `MB1UT` of B16, `MB1YUT` of B17,
the classes of B18, `MBT` of B19 and `MB1+T` of B20. The second
part names its first missing premise.
The placement restrictions within B21–B34 also apply to their own
classes.

- **Blob leaves outside iterator outcomes.** LLP 0159 covers a fresh
  unshared Blob held directly by a root field, and one that is the
  whole result of an unshared native Promise held directly by a root
  field. Its B12 covers fresh nested record and dense array paths
  below such a field or Promise result. Its B13 covers Blob values of
  a fresh Map and Blob members of a fresh Set held directly by a root
  field, its B14 such collections at the end of those paths, and its
  B17 such a collection as the whole result of a Promise. Its B19
  covers fresh trees of records, arrays, Blobs, Maps, Sets and
  fulfilled native Promises at any depth. The other placements stay
  open with the first missing premises of LLP 0159 B10, B12–B14, B17
  and B19.
- **Shared Blobs,** one Blob at two positions or in two handles. A
  constructor identity certificate (LLP 0134 open roles).
- **Failed or canceled reads, and abort.** The error path of
  `serializeBlob` queues an error row. No rejection certificate exists
  in the mixed root (LLP 0157 B10).
- **`File`, subclasses and modified built-ins.** A host premise for
  their `type` and stream.
- **Hints, rejection, aliases across outcomes, authored ledger use,
  outcome-dependent call programs and the excluded lanes.** As in
  LLP 0157 B10. LLP 0156 B14 covers public hint calls that the
  generators of `MB` make before they first suspend (`MBH`), and
  [LLP 0162](0162-flight-final-tree-lift.explainer.md) B23 carries
  `MBH` to the final tree for the container, with no claim on host
  effects. LLP 0156 B15 covers the same calls for the inputs of B12
  and B14 and with the widening of B13, and LLP 0162 B24 carries them
  to the final tree for the container, with the stable input SI of
  LLP 0162 B23 and no claim on host effects.

### B11: Source explanation, family lemmas and premises

<a id="b11-argument-family-lemmas-and-premises"></a>

Prose-only.

- **Explained in prose.** The trace of the Blob work with the own-root hit of
  a whole-return Blob (B2), the writers and the order facts O1–O4
  (B3), the isolation (B4), the ID and pending counts, the debt at job
  boundaries and the stop by Blob units, pressure, empty rows and the
  projection (B5), routing, installation, local rank, grant wakes in a
  fill and at a step boundary, and the deferred return (B6), shared
  Blob identity at the designated cells of an `X` and completed
  agreement (B7), service (B8), the extension of the ledger bridge
  (B9), the corollary for one iterator field (B12), several Blob
  leaves in one return (B13), one iterator field beside an ordinary
  part (B14), outcome Dates beside Blob leaves in the yields of one
  single-shot field (B15), outcome Dates beside Blob leaves in the
  record return of one single-shot field (B16), and both together,
  with the joint frames, IDs, debt, ledger units, local rank, blocked
  cells, EOF and Date partition (B17), and the `X` versions of B15–B17
  with the `X` key and creator, the queued callbacks and release of a
  shared blocked cell, reentrant calls, late readers and the Date and
  Blob identity at each site (B18), and outcome Dates beside Blob leaves
  of several fields, with the state across handles, scoped definition
  edges, disjoint local ranks, independent handlers, reentrant calls
  across handles, EOF and the Date and Blob identity at each site
  (B19), and outcome Dates beside Blob leaves of one field beside an
  ordinary part, with the state shared with the root job, the root
  grant, independent wakes, EOF and the Date and Blob identity at each
  site (B20).
- **Taken from family LLPs.** The single Blob return of LLP 0127, the
  Blob yields of LLP 0128 B2–B5, the mixed root of LLP 0156 B2–B7, B10
  and B12, the `X` results of LLP 0157 B2–B8 and B12, LLP 0100
  framing, the LLP 0135 flush cut and the LLP 0134 B8 rank induction.
  For B15–B18, the Date steps of LLP 0126 B10, the Date premises
  and language facts of LLP 0159 B26 and the one-parse argument of
  LLP 0130 B16. For B16–B18 also the terminal outline of LLP 0126
  B10 server item 2. For B18 also the `X` walk of LLP 0157 B2, the
  lemmas of LLP 0157 B4 and the relations of LLP 0157 B5. For B19
  also B15–B18 for the steps inside one handle, the bases `MO` and
  `MXO` of LLP 0156 B35 and LLP 0157 B18, the job isolation of LLP 0156
  B2 and the cross-handle calls of LLP 0156 B6. For B20 also B14,
  B15–B18 for the steps inside the handle, LLP 0126 B10 and LLP 0130
  B16 for a handle with no Blob leaf, the ordinary part of LLP 0156 B27
  items 1–2, and the steps of the root and the ordinary part of
  `ME1T` of LLP 0156 B38 and `MXE1T` and `MXE1T0` of LLP 0157 B21.
- **Assumed.** The premises of LLP 0157 B11, the host read premise of
  B1 item 5, the bounds of B1 item 6 and B5, and service of each read
  step, ping and batch. They restrict the argument, not all-order coverage's legal
  schedules.

### B12: Corollary for one iterator field

Prose-only. Let `MB1` be `MB` with B1 item 1 replaced by this: the root
`R` has exactly one own field. It holds a single-shot field of LLP 0156
B1 with its one reader, or an `X` field of LLP 0157 B1 with any finite
number `r ≥ 0` of readers with fixed call counts. `R` has no other
iterator field and no ordinary part. Items 2–7 of B1 are unchanged, so
the outcomes of the field can hold Blob leaves.

**Proposed transfer.** The B2–B9 obligations for `MB1` concern the
pinned flag-on build without authored ledger use and the ledger-off
profile of LLP 0134, with the observation of B7.

*Check that no step uses a second field.* No step of B2–B9 cites
B1 item 1 for a second field. Each step that mentions other handles or
the ordinary part becomes vacuous or keeps its argument with `k = 1`:

1. **B2.** The trace is a trace of one leaf. Its task, reader, pings
   and retry name no other field. A batch then holds only Blob tasks of
   the one handle.
2. **B3.** The writers are the root job, the chain of iterator jobs of
   the one handle, the read steps, the batches and the flushes. O1, O2
   and O4 do not mention a second handle. O3 is the one chain. The
   clauses about blocks of another handle and Promise retry blocks are
   vacuous.
3. **B4.** Isolation from other handles and from the ordinary part is
   vacuous. Isolation of each leaf from the other leaves and from the
   walks of its own handle uses only B1 items 4 and 5.
4. **B5.** `MB1` without Blob leaves is `MX1` of LLP 0157 B12, or for a
   single-shot field the input `M` of LLP 0156 B10 with `k = 1` and an
   empty ordinary part. The proposed transfer uses the one-handle case of LLP 0156 B3
   for `AX` and adds the Blob terms for `AB`. The debt terms have one
   handle and no Promise task. With no row to project away, the LLP 0128 B2 edges are the proposed
   order obligations on the word itself.
5. **B6.** Routing is by ID. The new rank edges stay inside the one
   handle. The wake cases are facts about one controller and the rows
   at `b`.
6. **B7–B8.** The outcomes are those of LLP 0128 B4–B5 for a
   single-shot field and of LLP 0157 B4–B5 for an `X`. Service is per
   handle and per read. The clauses for the ordinary part are vacuous.
7. **B9.** LLP 0157 B12 item 5 describes the proposed transfer of the LLP 0156
   B12 induction to `k ≥ 1`. Its alias arms run only in the ordinary part,
   which is empty. The hits of the one handle are its return outline
   root and the roots of its Blob retries, which take the branch of the
   current root with no call. For an `X`, the three steps of LLP 0157 B8
   are steps of the one field. The steps of B9 are per leaf.

The proposed transfer includes the source class of LLPs 0127–0128
and considers the pinned flag-on build, an `X` with any finite number
of readers and Blob leaves, and, with B13, several Blob leaves in one
return. No model checks the whole `MB1` family. B35–B37 cover only their
fixed single-shot slice.

### B13: Several Blob leaves in one return

Prose-only. Widen B1 item 2 for `MB` and for `MB1`: the return of a
field can hold any finite number `p ≥ 2` of Blob leaves. Then the
return is not itself a Blob. Items 3–7 of B1 hold for each leaf. Fix
one such field and its return tree `r`.

**Server.** The done job outlines `r` in a task `u` and retries `u`
synchronously in the frame of its unit, before it queues `C`. The root
of `r` hits its own entry with the by-value ID of `u`, as in LLP 0127
B2. The walk is synchronous, and its visit order is fixed by `r`. Each
Blob leaf misses the dedupe map, because it is fresh, and gets a path
entry under its parent if the parent has an entry. Then `serializeBlob`
reserves its task ID `bj` (B2). So the IDs `b1 < … < bp` follow the
visit order, with definition IDs of other leaves of `r` between them.
No step of the explanation uses which leaf gets which ID. The model at `u`
holds `p` markers, and the block of the done job is the definitions of
`r`, the model at `u` and `C`.

Each leaf has its own task, model array, reader, abort listener and
unit, with the unit of `u` as creator (B9 item 1). The read chains of
different leaves are independent, and the host decides their order.
Each done step pings its own task. The pings of several leaves, and of
other tasks, can share one batch. The retries then run in ping order,
and each pushes its whole input block (O1). By O2 each input block
follows the block of the done job. No order among the `p` input blocks
follows from the source, and none is assumed. The proposed accounting sums the terms of B5 over the leaves. Its
close obligation keeps the response open until each of the `p` tasks
is retried, including those still owed after `C` flushes.

**Client.** The terminal cell holds `$` and the ID `u`. The row at `u`
precedes `C`, so the parse of the terminal finds the chunk at `u`
resolved or initialized. The parse of `u` revives each of its `p`
markers with `getOutlinedModel` (B6):

1. For each leaf whose model at `bj` is already dispatched, the parse
   makes the Blob at once.
2. For each other leaf, `waitForReference` adds one dependency to the
   one handler of the parse of `u`. So the handler counts exactly the
   leaves whose model is missing at that parse. If the count is zero,
   `u` completes in that parse. Otherwise `u` stays blocked, and the
   parse of the terminal waits on `u` with one dependency.
3. Each later row at a missing `bj` initializes its chunk from its
   definitions, makes the Blob, fills its own position in `u` and
   removes one dependency. The row that removes the last one completes
   `u`. That fulfills the reference of the terminal, which completes
   the terminal cell and wakes its listeners. This is the release
   through the outline to the `C` recipe of LLP 0128 B4, with `p`
   dependencies on one handler.

The proposed result associates each position with its own marker
and one construction. It compares the values independently of which
`bj` row completes `u`. The wake is the deferred return
of B6 when the last missing row follows `C`, and otherwise one of the
wake cases of B6. Rank: `u` has an edge to each `bj`, and each `bj` to
its own definitions, so the graph stays acyclic and local to the
handle.

**Proposed transfer.** The B2–B9 obligations extend to this widening
of `MB` and `MB1` in both profiles with the B7 observation. The proposed
LLP 0128 B3–B5 transfer uses this outline in place of the single Blob
return of LLP 0127. Their counts
are by role, and the dependency argument of LLP 0128 B4 already admits
several missing inputs of one model. The certified observation of each
leaf is that of LLP 0128 B1.

### B14: One iterator field beside an ordinary part

Prose-only. Let `MB1+` be `MB` with B1 item 1 replaced by this: the
root has exactly one iterator field, a single-shot field of LLP 0156
B1 with its one reader or an `X` field of LLP 0157 B1 with any finite
number `r ≥ 0` of readers, and a nonempty ordinary part of LLP 0156
B10 item 3. Items 2–7 of B1 and the widening of B13 are unchanged.

**Base input without Blob leaves.** For a single-shot field
it is the mixed input `M` of LLP 0156 B10 with `k = 1`, which that
item admits, with the bridge of LLP 0156 B12, which is stated for
`k ≥ 1`. For an `X` field it is `MX` of LLP 0157 B1, whose item 2
admits one `X` beside a field of the ordinary part, with the bridge of
LLP 0157 B8.

**Proposed transfer.** The B2–B9 and B13 obligations for `MB1+` use
B7's observation in the pinned flag-on build without authored ledger
use and the ledger-off profile of LLP 0134.

*Check.* B12 shows that no step of B2–B9 uses a second iterator
field. The steps that name the ordinary part keep their argument as
in `MB`, because none of them uses `k ≥ 2`:

1. **B2–B3.** The trace of a leaf names only its own task, reader,
   pings and retry. The writers are those of B3 with one chain of
   iterator jobs. Work batches can hold Blob tasks and Promise tasks
   of the ordinary part, as B3 item 4 states. O1–O4 are unchanged.
2. **B4.** Isolation from the ordinary part uses B1 items 4 and 5 and
   LLP 0156 B10 item 3. The Blob keys are fresh and belong to one leaf,
   so no walk of the ordinary part meets them, and no Blob walk meets
   a key of the ordinary part. The `modelRoot`, row size and abort
   facts are per task and per leaf.
3. **B5.** `AX` is the bound `AM` of LLP 0156 B10 item 2 with `k = 1`,
   with the `X` cost of LLP 0157 B3. The debt terms have one handle
   and the Promise tasks of the ordinary part. The projection removes
   the rows of the ordinary part.
4. **B6.** Routing is by ID. The rank edges of the Blob leaves stay
   inside the one handle. The root and the ordinary part have no edge
   to any `b`.
5. **B7–B8.** The handle has the outcomes of LLP 0128 B4–B5 or
   LLP 0157 B4–B5, and the ordinary part the observation of LLP 0156
   B10. Service is per handle, per Promise and per read.
6. **B9.** The proposed bridge uses the `k = 1` case of LLP 0156 B12 for `M`.
   Its alias arms run only in the ordinary part, whose keys are
   disjoint from the Blob keys. For an `X` the three steps of
   LLP 0157 B8 are steps of the one field. The steps of B9 are per
   leaf.

The proposed B12 and B14 transfers would include `k ≥ 1` iterator
fields with or without an ordinary part. Their wider correspondence
remains open, including `MB1+`.

### B15: Outcome Dates beside Blob leaves in the yields of one single-shot field, `MB1YT`

Prose-only. B15 is a separate narrow claim. It does not widen B12,
B13 or B14, and it does not widen LLP 0126 B10 or
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md)
B35–B39. It is a positive source explanation at the pin for every
finite number of items, nodes, Blob leaves, windows and Dates. It
reads committed source with `git show`. It uses no build, probe, model
or gate, and no model checks it. It derives again from the source
each step where a Date and a Blob leaf meet. It takes the other steps
from B2–B9 with the check of B12, and from LLP 0126 B10.

**Base `MB1Y`.** An input of `MB1` of B12 with these restrictions:

1. **Field.** The one field `f1` is a single-shot field of LLP 0156
   B1 with its one reader. No `X` field.
2. **Blob leaves.** Each Blob leaf is a node of the tree of a model
   item of `g1`, or the whole item (LLP 0128 B1). The return holds no
   Blob leaf. So no Blob is the whole return, and the widening of B13
   is not used.
3. **Other premises.** Items 2–7 of B1 hold as B12 reads them. No
   hint, so the hint classes of LLP 0156 B15 are not used.

**Inputs.** An input of `MB1YT` is an input of `MB1Y` with valid
native Dates added under these conditions:

1. **Placement.** Each Date is the value of an own field of a record,
   or the element at an own index of a dense array. That record or
   array is a node of the tree of a model item of `g1`. A Date can be
   in the same item as Blob leaves, also in the same record or array.
   No Date is a whole item, a node of the return tree, `R` or a field
   of `R`. So no Date reaches the terminal outline.
2. **Date premises.** The premises of
   [LLP 0159](0159-flight-blob-root-fields.explainer.md) B26, as
   LLP 0126 B10 input item 2 states them. Each Date is held by its one
   slot only. It is disjoint from `R`, `g1`, every other Date, every
   Blob leaf, every window view of B1 item 5 and every other node of
   every outcome.
3. **Base.** With each Date replaced by `null` at its own slot, the
   input is an input of `MB1Y` with the same Blob leaves, windows,
   outcomes and call program. `null` is a leaf of the LLP 0107 domain
   (LLP 0126 B1). DS of LLP 0159 B26 is needed only for a claim that
   compares the bytes of the Date text.
4. **Profiles.** The ledger-off profile of LLP 0134, and the pinned
   build with the flag on and the premise of B1 item 7. `toJSON` of a
   Date is the unmodified built-in (item 2). It is not authored code,
   so it adds no execution to that premise.

B15 adds no other premise.

**Server.**

1. **The item frame.** Item job `m` of the handle calls `tryStreamTask`
   (`Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`).
   `emitChunk` passes the item to `resolveModel` with the holder
   `{'': item}`
   (`Source packages/react-server/src/ReactFlightServer.js:7685@f732f2ad70f3`,
   LLP 0126 B10 server item 1). An item that holds a Date is a record
   or a dense array (input item 1). `resolveModel` visits each own field or index of each
   rendered record or array in own-key order, with the authored node
   as the parent
   (`Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`).
   All visits are synchronous steps of one frame, and the frame ends
   before the job ends.
2. **A Date step.** At a Date `d` in slot `k`, `resolveModel` calls
   `d.toJSON(k)` once
   (`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`,
   line 3581). `renderModel` adds `k.length` to `serializedSize`
   (`Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`,
   line 4631). The string arm adds the text length, finds the last
   unit `Z` and `parent[k]` a Date, and returns `$D` and the text
   (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
   lines 5254–5261). The step reads the time value of `d` and the
   authored slot. It writes only `serializedSize` and the resolved
   copy. It makes no dedupe lookup or entry, no ID, no pending unit,
   no task, no row and no listener, and it reads no unit.
3. **A Blob step.** At a Blob leaf, `renderModel` adds the key length.
   The dedupe lookup misses, because the Blob is fresh
   (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).
   An item walk writes a path entry only under a parent with an entry
   (B2), and no node of an item has one. Then the Blob branch calls
   `serializeBlob`
   (`Source packages/react-server/src/ReactFlightServer.js:5163@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`).
   It reads `blob.type`, takes the ID `nextChunkId`, adds one pending
   unit, writes the entry of its task array, makes the unit of the
   task with the flag on, adds the task to the abortable set, gets the
   reader, reads `aborted` of the cache signal, adds the abort listener
   and starts the first read
   (`Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`).
   It returns `$B` and the hex ID. It reads no Date, no resolved copy
   and no value of `serializedSize`.
4. **The two steps in one frame.** The only location that both steps
   write is `serializedSize`, and both only add to it. Its value is
   read only by the limit tests of the element and lazy arms
   (`Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`,
   line 4894), and an input of `MB1` reaches neither arm. The stream
   frame restores the counter on exit (lines 7885–7889 of
   `Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`).
   So the charge of a Date stays in its item frame. It does not reach
   the Blob retry, which runs in a later batch, or a later job. In the
   base, a `null` at the slot adds `k.length` and returns `null`
   (`Source packages/react-server/src/ReactFlightServer.js:4760@f732f2ad70f3`).
   So each Blob step takes the same branch, the same ID relative to
   the start of the job, the same entry, the same unit creator and the
   same reader start, whether a Date step comes before it or after it,
   and as in the base.

   **The scratch model.** Both steps also write `task.model` of the
   stream task: `renderModelDestructive` writes there the value that it
   renders, the Date text for a Date step and the Blob for a Blob step
   (`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`).
   That write is not observably read on the admitted item branch. B15
   does not claim a complete list of the reads of `task.model`. It
   names the reads in the classes of code that `MB1YT` reaches, and
   the read sites of the other classes that it checked:
   - **Reached.** The retry start of a task that is retried (lines
     7754 and 7768 of
     `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`),
     the stream step
     (`Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`),
     and the setup of the async iterable `g1` (line 2008 of
     `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
     That setup runs once, in the root job, before every item job. It
     reads the scratch value of the root task, not of the stream task.
   - **Not reached.** The catch arm of `renderModel` (lines 4640 and
     4678 of
     `Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`),
     the setup of a readable stream and the read of a byte-stream chunk
     in a reaction of that stream (lines 1900 and 1937 of
     `Source packages/react-server/src/ReactFlightServer.js:1872@f732f2ad70f3`),
     `deferTask` and `outlineTask` (lines 2870 and 2888 of the server
     file), and the abort and halt finishers (line 7441 of the server
     file, from lines 7963 and 7995). The class has no readable stream,
     so no byte-stream reaction runs.

   For the stream task of an item:
   - Its stream step reads the model before the walk. The next item
     job writes its item there before its own stream step (lines
     2072–2074 of
     `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
     The done job reads no model.
   - Nothing pings the stream task, so it is never retried. The
     source creates it only to attempt synchronous renders (line 2005
     of
     `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   - The walk of an item of `MB1YT` does not throw, so the catch arm
     does not run. It reaches no readable stream, async iterable,
     element or lazy value, so no setup runs in it, and `deferTask` and
     `outlineTask` do not run.
   - The finishers run only on abort and halt paths. The class has no
     abort (B10). At close the cache signal reaches no Blob listener
     (B5), and the done job has removed the listener of the iterator
     (line 2063 of
     `Source packages/react-server/src/ReactFlightServer.js:2041@f732f2ad70f3`).

   So no step reads a scratch value that a Date step or a Blob step
   wrote, and the base writes `null` there with the same effect.
5. **Counters, debt and close.** A Date adds no ID, pending unit,
   import row or length field. So `AB` of B5 with `k = 1` and the
   lifetime pending count do not change. The debt terms of B5 at each
   job boundary are those of the base: the queued rows, the one `C`
   until it is queued, and one unit for each Blob task not yet
   retried. So the response closes only at a flush end with zero
   units, after every Blob task is retried and every row is written.
   A Blob task made in an item job can be retried after `C` has
   flushed (B3), and then the close follows its input block.
6. **Dedupe and the model root.** A Date gets no lookup and no entry,
   because the string arm comes before the object branch. The keys of
   the map are those of `MB1Y`: `R`, `g1`, the return root and its
   path entries, and the Blob task arrays and windows. `modelRoot` is
   read only after a hit (4998), and a Date has no lookup. The only
   hits are `R` at its root, the return root at its own outline and
   each Blob retry at its own array, as B12 item 7 states. This motivates the proposed transfer of B4.
7. **Order.** O1–O4 of B3 are proposed with one chain, as B12 item 2 states.
   A Date queues nothing and adds no order fact. The marker of a Date
   is in the item row of its job, before `C`. The input block of each
   Blob follows the item block that holds its `$B` (O2). It can come
   before or after a later item block and `C`.
8. **Counts, bytes and cuts.** Against the base, under any schedule,
   these are the same: the number of IDs and the bound `AB`, the
   pending units, the rows by role and owner, the blocks, the input
   blocks, the absence of import rows and length fields for a Date,
   and the IDs relative to the start of each job. These are not
   claimed to be the same:
   - **Bytes.** The item row holds the quoted marker of 28 or 31 ASCII
     bytes in place of `null`, with no escape and no LF. So the row
     text and length differ, and the frame facts of LLP 0100 hold
     (LLP 0126 B10 server item 3). A claim that two runs give the same
     bytes for the marker needs DS.
   - **Cuts.** The flush cuts, the Node staging and the points of a
     false write depend on byte lengths. So they can differ from those
     of the base.
   - **Absolute IDs.** Which ID each role takes depends on the order of
     jobs, read steps and retries, which the host decides (B5). B15
     claims only that all IDs are distinct.
9. **Ledgers.** With the flag on, B9 is proposed for `MB1Y` by B12 item 7.
   In an item job the creator of each Blob task is
   `currentUnitForRequest`, a unit of this request (B9 item 1). A Date
   step reads no unit, writes no ledger field and calls no
   `recordUnitReference`, because it has no lookup. `$D` is not the
   ledger case `$y`. Preserving `J1`–`J6` of LLP 0156 B12 after each
   step is the proposed ledger obligation. The flag adds no ID, pending unit, row or wait, and the
   client gets the word of the ledger-off build.

**Production client.**

1. **Routing.** The cells of the handle are made by its controller or
   by its one reader
   (`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   The rows at each `b` and the definitions route by ID to response
   chunks, not to the controller (B6). Each cell holds the text
   `{"done":false,"value":` with the row and `}`
   (`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`).
2. **Local rank, not the lemma without `$B`.** LLP 0126 B10 client
   item 2 and LLP 0156 B35 client item 4 use the readiness facts of
   LLP 0126 B4. Those facts are for cells with no `$B`. A cell of
   `MB1YT` can hold `$B`, and it can block on a missing `b`. So B15
   uses the local rank of B6: an edge from the cell to each `b` of its
   Blob leaves, and from each `b` to its definitions. Case `D` makes
   no lookup, chunk, dependency, listener or wait
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   So a Date adds no edge, and the rank and readiness of each cell are
   those of the base.
3. **One parse per cell.** `initializeModelChunk` sets the chunk to
   blocked before it parses (lines 1344–1347 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   A first `then`, a fill with listeners and `getOutlinedModel` call
   it only on a resolved model (lines 334–335 of
   `Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`,
   line 1038 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   A `then` on a blocked chunk adds a listener and does not parse
   (line 374 of
   `Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`).
   The other call sites are the argument of
   [LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16
   ("Client: one parse per chunk"), which LLP 0156 B35 client item 2
   uses. So each cell is parsed at most once, also when it blocks. The
   one reader takes each cell with one call (LLP 0126 B4).
4. **The parse of a cell.** `reviveModel` visits each own field and
   index and writes the revived value at the same key or index
   (`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
   lines 6532 and 6549). A `$D` makes a new Date by case `D`. A `$B`
   calls `getOutlinedModel` with `createBlob`
   (`Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`).
   If the chunk at `b` is resolved or initialized, the parse makes the
   Blob at once
   (`Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`).
   A resolved `b` is ready at once, because its definitions precede it
   (B6 case 1). Its model holds the type, as a string or as a reference
   to its text definition, and one reference to each part definition.
   Each definition row comes before the model at `b` in its input block
   (B2) and installs an initialized chunk at its ID
   (`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:952@f732f2ad70f3`).
   `getOutlinedModel` parses `b` at once (line 2697 of
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   That nested parse starts with no handler
   (`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
   Each reference takes the default case and `getOutlinedModel` with
   `createModel`
   (`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
   It finds an initialized chunk
   (`Source packages/react-client/src/ReactFlightClient.js:2705@f732f2ad70f3`)
   and adds no dependency. So `completeChunkInitialization` initializes
   `b` at once with a `null` reason (line 1334 of
   `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`),
   and the parse of `b` restores the handler of the outer parse
   (line 1354 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   `getOutlinedModel` then maps the initialized chunk with `createBlob`.
   Otherwise `getChunk` gives a pending chunk
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`),
   and `waitForReference` adds one dependency to the handler of the
   parse and a reference to that chunk. It returns `null`, which the
   parse stores at the Blob slot
   (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
   lines 2385–2396). Each step writes only its own slot. So the order
   of a Date and a `$B` in one node changes no value.
5. **A blocked cell keeps its Dates.** At the end of the parse,
   `completeChunkInitialization` records the parsed object and the
   cell on the handler. With a dependency left, the cell stays
   blocked
   (`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
   lines 1255–1256 and 1328). Each client Date of the cell is already
   at its slot. Later the row at `b` initializes its chunk and wakes
   the reference (B6 case 2). `fulfillReference` writes the Blob at
   the one key of that reference in its parent and removes one
   dependency (lines 2221 and 2273 of
   `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
   The reference of `$B` has no path after the ID, so no other slot is
   read or written. Its key is never `''`, because the root of a cell
   is the wrapper record. When the last dependency goes,
   `initializeChunkIfUnblocked` calls `initializeBlockedChunk` with
   the recorded object (line 2061 after
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`),
   and the cell takes that object as its value.
   So no step after the parse makes, moves or replaces a client Date,
   and the released value is the parsed object with each Blob slot
   filled.
6. **Epoch and identity.** By the language facts of LLP 0159 B26, each
   client Date has the authored time value, with no DS. Take as Date
   sites the pairs `(m, p)`, where the reader makes call `m ≤ n` and
   `p` is the path of a Date slot in item `m`. Each site has one call,
   one cell and one parse, so one client Date. Different sites give
   different `new Date` steps, so different objects. Each client Date
   is different from each client Blob, from the authored Date and from
   every other decoded node. The authored Dates are singly held (input
   item 2). The proposed comparison would preserve the authored Date partition across completed schedules. Equal epochs are not an alias test. A
   surplus outcome and the terminal hold no Date (input item 1,
   LLP 0155 B5).
7. **Normal close and late EOF.** The server closes only after every
   row (server item 5). So under the complete FIFO delivery of B8, EOF
   comes after every row, also after an input block that follows `C`.
   At EOF `settleChunkOnClose` acts only on a pending chunk, a weak
   pending chunk and an initialized chunk with a `reason` that is not
   `null` (lines 1548, 1553 and 1557 of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   No cell or chunk `b` is pending then. No cell is blocked, because
   the dispatch of each row at `b` removed its dependency before EOF.
   The stream chunk has the controller as `reason`, and its `error`
   returns at once after `C` (line 4183 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   So EOF changes no cell, no chunk `b`, no definition and no Date. A
   cell that the reader first reads after EOF is a recipe. Its parse
   finds each `b` in the chunk map, because `getChunk` makes an error
   chunk only for an ID with no chunk (lines 1968–1983 of 1966). So it
   makes each Blob with no dependency and each Date in the same parse.
   In production the response is held strongly, and no client call
   deletes an entry of its chunk map (lines 473 and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`,
   LLP 0156 B39 client item 5).
8. **Observation, agreement and liveness.** The observation of B7 for
   `MB1Y` is extended at each Date site by a native Date of the client
   realm with the authored time value, at the same own key or index.
   The proposed comparison would align completed runs on that observation, using B7 for the base, and by preserving the identity relation proposed in client item 6.
   The liveness obligation uses B8. A Date adds no step that needs service, and EOF grants
   nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, as B12 reads them, concern
`MB1YT` in the ledger-off profile of LLP 0134 and in the pinned build
with the flag on and no authored ledger use. The Date steps are those
of LLP 0126 B10 server items 1 and 4 and client items 2–3, read with
the local rank of B6. The observation is extended by Date kind and
epoch, with the partition of client item 6. Against the base, the
counts of IDs, pending units, rows, import rows and dependencies are
the same. The row text, the bytes and the flush cuts can differ. No
new outcome shape and no ruling.

**Limits.**

- **Dates in the return.** Not in `MB1YT`. The first missing fact was
  a Date step in the outline frame of the done job beside a deferred
  return of B6. B16 derives it for the separate class `MB1UT`, whose
  yields hold no Date and no Blob leaf. B17 derives the joint check
  for the separate class `MB1YUT`, whose return is a record that is
  not an array, with `p ≥ 1` Blob leaves. The other returns stay open
  with the limits of B17.
- **Blob leaves in the return beside item Dates,** with or without the
  widening of B13. Not in `MB1YT`. B17 derives the check that the Blob
  steps of the done job and the deferred return of B6 are those of the
  base when the items hold Dates, for a record return that is not an
  array. A Blob as the whole return and an array return stay open with
  the limits of B17.
- **An `X` field.** Not in `MB1YT`. The first missing fact is the
  Date identity at a designated cell that several readers share and
  that can block on a `b`. LLP 0130 B16 and LLP 0157 B18 derive it
  only for cells with no `$B`. B18 derives it for the separate class
  `MB1XYT`, with one `X` field as the only root field.
- **`MB`, `MB1+`, hints and root Blob fields.** Not in `MB1YT`. The
  first missing fact for each is the isolation of item Dates from the
  other handles, the ordinary part, the hint step or the root Blob
  work, in the form of server items 4 and 6. B19 derives the
  isolation from the other handles, and from an ordinary part of the
  form of LLP 0156 B27, for the separate class `MBT` with `k ≥ 2`.
  B20 derives the isolation from a nonempty ordinary part of that
  form for the separate class `MB1+T` with one field.
- **Development.** B15 does not transfer `MB1YT` to a development
  profile.
- **Other placements and families.** As in LLP 0126 B10: whole-item
  Dates, Maps and Sets, shared and invalid Dates, aliases across
  outcomes, failure, abort, malformed input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Byte claims.** The bytes of a Date text without DS and the flush
  cuts are not claimed.

### B16: Outcome Dates beside Blob leaves in the record return of one single-shot field, `MB1UT`

Prose-only. B16 is a separate narrow claim. It does not widen B12,
B13, B14 or B15, and it does not widen LLP 0126 B10 or
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md)
B35–B39. It does not compose with `MB1YT` of B15. It is a positive
source explanation at the pin for every finite number of items,
nodes, Blob leaves, windows and Dates. It reads committed source with
`git show`. It uses no build, probe, model or gate, and no model checks
it. It derives again from the source each step where a Date and a Blob
leaf of the return meet. It takes the other steps from B2–B9 with the
check of B12, from the widening of B13 only when `p ≥ 2`, and from
LLP 0126 B10.

**Base `MB1U`.** An input of `MB1` of B12 with these restrictions:

1. **Field.** The one field `f1` is a single-shot field of LLP 0156
   B1 with its one reader. No `X` field.
2. **Return.** The return `r` of `g1` is a record that is not an
   array. It holds `p ≥ 1` Blob leaves, and each is a node of the tree
   of `r` below its root. An own field of `r` is such a position, and
   so is a node at any depth below it. So no Blob is the whole return.
   For `p = 1`
   the base is B1 item 2 as B12 reads it: one Blob leaf at any
   position of an ordinary return tree (LLP 0127 B1). For `p ≥ 2` the
   base is the widening of B13, which B13 claims for `MB1` by the check
   of B12. B16 uses no other base for the leaves.
3. **Items.** No model item of `g1` holds a Blob leaf. So no item job
   makes a Blob task, and the item steps of B15 are not used.
4. **Other premises.** Items 3–7 of B1 hold as B12 reads them. No
   hint, so the hint classes of LLP 0156 B15 are not used.

**Inputs.** An input of `MB1UT` is an input of `MB1U` with valid
native Dates added under these conditions:

1. **Placement.** Each Date is the value of an own field of a record,
   or the element at an own index of a dense array. That record or
   array is a node of the tree of `r`. `r` is such a node, so a Date
   can be the value of an own field of `r`. A Date can be in the same
   record or array as a Blob leaf, also as an own field of `r` beside a
   Blob leaf that is another own field of `r`.
   No Date is the whole return, a whole item, a node of an item, `R` or
   a field of `R`. So each Date is in the model row of the outline
   `u`, and no Date is in an item row.
2. **Date premises.** As B15 input item 2: the premises of
   [LLP 0159](0159-flight-blob-root-fields.explainer.md) B26, as
   LLP 0126 B10 input item 2 states them. Each Date is held by its one
   slot only. It is disjoint from `R`, `g1`, every other Date, every
   Blob leaf, every window view of B1 item 5 and every other node of
   every outcome.
3. **Base.** With each Date replaced by `null` at its own slot, the
   input is an input of `MB1U` with the same Blob leaves, windows,
   outcomes and call program. DS of LLP 0159 B26 is needed only for a
   claim that compares the bytes of the Date text.
4. **Profiles.** As B15 input item 4: the ledger-off profile of
   LLP 0134, and the pinned build with the flag on and the premise of
   B1 item 7.

B16 adds no other premise.

**Server.**

1. **The outline task.** The done reaction of `g1` calls
   `outlineModel` with `r` before it queues `C` (lines 2049–2061 of
   `Source packages/react-server/src/ReactFlightServer.js:2041@f732f2ad70f3`).
   `outlineModel`
   (`Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`)
   calls its helper `outlineModelWithFormatContext`
   (`Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`),
   which creates the task `u` with no key path and no implicit slot,
   retries it at once and returns its ID
   (`Source packages/react-server/src/ReactFlightServer.js:4245@f732f2ad70f3`).
   So `u` takes the next ID and one pending unit, and the entry of `r`
   at `u` is the by-value entry of `u`
   (`Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`).
   With the flag on, `createTaskWithID` also makes the ledger unit of
   `u`. Its creator is `currentUnitForRequest` in the done job, a unit
   of this request
   (`Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
   B9 item 1). In this section "the unit of `u`" means that ledger
   unit, not the pending unit of `u`. With the flag off, `u` has no
   ledger unit. The whole retry of `u` is a
   synchronous step of the done job, before `C` is queued (LLP 0126
   B10 server item 2, B13).
2. **The task-root pass.** The retry sets `modelRoot` to `r` and calls
   `renderModelDestructive` on `r` (lines 7754 and 7763–7769 of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   `r` hits its own entry with the by-value ID of `u`, so the pass
   clears `modelRoot`
   (`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`)
   and returns `r` from the plain-object arm, with no visit to a field
   (line 5247 after
   `Source packages/react-server/src/ReactFlightServer.js:5202@f732f2ad70f3`).
   This pass calls no `toJSON`, reaches no Date and no Blob, and
   reserves no ID.
3. **One conversion, in the row walk.** The retry sets `modelRoot` to
   `r` again
   (`Source packages/react-server/src/ReactFlightServer.js:7778@f732f2ad70f3`),
   writes the entry of `r` again with the same by-value ID (line 7803
   of
   `Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`)
   and calls `emitChunk` with `byValue` true
   (`Source packages/react-server/src/ReactFlightServer.js:7812@f732f2ad70f3`).
   `r` is a record, so `emitChunk` takes none of its text, registered
   or binary arms
   (`Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`).
   With no tee it calls `emitModelRowForWire`, which calls
   `resolveModel` with the holder `{'': r}`
   (`Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7685@f732f2ad70f3`).
   At the root `r` has no `toJSON`, and the own-root hit returns `r`
   again. `resolveModel` then visits each own field or index of each
   rendered record or array in own-key order, with the authored node
   as the parent
   (`Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`,
   lines 3657–3690). This row walk is the only walk that visits a field
   of `r` or of its nodes. No item job walks `r` (input item 1 and B1
   item 4). A Blob retry walks only its own array. The row walk does
   not suspend or throw, so `u` is retried once. So each Date `d` in
   slot `k` gets the Date step of B15 server item 2 exactly once: one
   `d.toJSON(k)` call, `k.length` and the text length added to
   `serializedSize`, and `$D` with the text. That step makes no dedupe
   lookup or entry, no ID, no pending unit, no task, no row and no
   listener, and it reads no unit. A nested record or array of `r` can
   get a path entry below `u` (LLP 0126 B10 server item 2). A Date
   gets none.
4. **A Blob step in the row walk.** At a Blob leaf, `renderModel` adds
   the key length. The dedupe lookup misses, because the Blob is fresh
   (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`).
   If the parent has an entry, the walk writes a path entry for the
   Blob under it
   (`Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`).
   Then the Blob branch calls `serializeBlob`
   (`Source packages/react-server/src/ReactFlightServer.js:5163@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`).
   It makes the task `bj` with the next ID, one pending unit and the
   entry of its array, gets the reader, adds the abort listener and
   starts the first read (B2 item 1). With the flag on, the creator of
   the ledger unit of `bj` is the ledger unit of `u`, because
   `retryTask` has set `currentUnit` to it (B9 item 1). The step
   returns `$B` and the hex ID. It reads no Date, no resolved copy and
   no value of `serializedSize`.
5. **The two steps in one frame.** As in B15 server item 4, the only
   location that both steps write and that a later step reads is
   `serializedSize`. Both only add to it. Its value is read only by the
   limit tests of the element and lazy arms
   (`Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`,
   line 4894), and the row walk of `r` reaches neither arm. The retry
   restores the counter on exit
   (`Source packages/react-server/src/ReactFlightServer.js:7868@f732f2ad70f3`).
   In the base, a `null` at the slot adds `k.length` and returns `null`
   (`Source packages/react-server/src/ReactFlightServer.js:4760@f732f2ad70f3`).
   So each Blob step takes the same branch, the same ID relative to
   `u`, the same entry, the same unit creator and the same reader
   start, whether a Date step comes before it or after it, and as in
   the base. The IDs `b1 < … < bp` follow the visit order, as in B13
   for `p ≥ 2`, and no Date reserves an ID between them.
6. **The scratch model of `u`.** Each visit of the two passes writes
   `u.model` (`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`):
   `r`, a nested node, the Date text of a Date step, the Blob of a
   Blob step or another visited value. B15 server item 4 names the
   reads of `task.model` in the classes of code that the class
   reaches. None reads a scratch value of `u`:
   - The retry start reads `u.model` before the task-root pass.
   - After the row walk, the retry sets `u` to completed and removes it
     from the abortable set
     (`Source packages/react-server/src/ReactFlightServer.js:7822@f732f2ad70f3`).
     Nothing pings `u`, and a retry of a task that is not pending
     returns at once
     (`Source packages/react-server/src/ReactFlightServer.js:7733@f732f2ad70f3`).
   - The row walk does not throw, so the catch arm of `renderModel`
     does not run. It reaches no readable stream, async iterable,
     element or lazy value. `u` is not a stream task, so no stream
     step reads it.
   - The finishers run only on abort and halt paths, which the class
     does not reach (B15 server item 4). Also `abortTask` changes
     only a pending task
     (`Source packages/react-server/src/ReactFlightServer.js:7946@f732f2ad70f3`),
     and `u` is completed before the done job ends.

   Each `bj` has its own model array, which its own retry renders.
7. **Order, counts, debt and close.** The block of the done job is the
   definitions of `r`, the model row at `u` and `C` (LLP 0127 B2 for
   `p = 1`, B13 for `p ≥ 2`). A Date adds
   no row to it. Each input block follows that block (O2) and can come
   before or after `C`. A Date adds no ID, pending unit, import row or
   length field. So `AB` of B5 with `k = 1` and the lifetime pending
   count do not change. The debt terms of B5 at each job boundary are
   those of the base: the queued rows, the one `C` until it is queued,
   and one unit for each `bj` not yet retried. So the response closes
   only at a flush end with zero units, after every `bj` is retried
   and every row is written, also when an input block follows `C`
   (B5, and B13 for `p ≥ 2`).
8. **Bytes, cuts and absolute IDs.** As in B15 server item 8, with the
   quoted marker of 28 or 31 ASCII bytes in the model row at `u` in
   place of `null`. The row text, its length, the flush cuts, the Node
   staging, the points of a false write and the absolute IDs are not
   claimed to be those of the base. A claim that two runs give the
   same bytes for the marker needs DS.
9. **Ledgers.** With the flag on, B9 is proposed for `MB1U` by B12 item 7,
   with B13 for `p ≥ 2`. The only dedupe hits are `R` at its root,
   `r` at its own outline root in both passes and each `bj` retry at
   its own array.
   Each takes the branch of the current root and calls no
   `recordUnitReference` (lines 5039–5050 of
   `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   A Date step reads no unit, writes no ledger field and makes no
   lookup. `$D` is not the ledger case `$y`. Preserving `J1`–`J6` of LLP 0156
   B12 after each step is the proposed ledger obligation. The flag adds no ID, pending unit, row or
   wait, and the client gets the word of the ledger-off build.

**Production client.**

1. **Routing and the terminal cell.** The rows at `u`, at each `bj`
   and at the definitions route by ID to response chunks, not to the
   controller (B6). `C` reaches `stopStream`, which calls `close` with
   the text `"$u"`
   (`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
   `close` writes the terminal cell with `{"done":true,"value":`, that
   text and `}`
   (`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   No other row or cell holds a reference to `u`.
2. **Local rank.** The edges are those of B6, and of B13 for
   `p ≥ 2`: from the terminal cell to `u`, from `u` to each `bj` and
   from each `bj` to its definitions. Case `D` makes no lookup,
   chunk, dependency, listener or wait
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   So a Date adds no edge, and the rank and readiness of each cell are
   those of the base.
3. **One parse of `u`.** The terminal cell is parsed at most once (B15
   client item 3). Its parse reaches `$u` once, which calls
   `getOutlinedModel` with `createModel`
   (`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`).
   The row at `u` precedes `C`, and no other reference reaches `u`
   (item 1). So the chunk at `u` is resolved then, and that call parses
   it (line 2697 of
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   After that parse `u` is blocked or initialized, and
   `initializeModelChunk` is called only on a resolved chunk (B15
   client item 3). So `u` is parsed at most once, also when it blocks.
4. **The parse of `u`.** `reviveModel` visits each own field and
   index and writes the revived value at the same key or index
   (`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
   lines 6532 and 6549). A `$D` makes a new Date by case `D`. A `$B`
   calls `getOutlinedModel` with `createBlob`
   (`Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`).
   If the chunk at `bj` is resolved or initialized, the parse makes
   the Blob at once with no dependency, because its definitions precede
   it (B15 client item 4, B6 case 1). Otherwise `getChunk` gives a
   pending chunk
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`),
   and `waitForReference` adds one dependency to the handler of the
   parse of `u` and returns `null`, which the parse stores at the Blob
   slot
   (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
   lines 2357–2396). Each step writes only its own slot. So the order
   of Dates and markers in one node changes no value.
5. **A blocked `u` keeps its Dates.** If `q ≥ 1` of the `bj` are
   missing at the parse, `completeChunkInitialization` records the
   parsed object and `u` on the handler, and `u` stays blocked
   (`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
   lines 1255–1256 and 1328). No listener is on `u` then, because the
   only reference to `u` is added after its parse returns. The parse
   of the terminal then finds `u` blocked and calls `waitForReference`
   with the key `value` (line 2839 of
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   That adds one dependency to the handler of the terminal, so the
   terminal cell blocks (as in B13 client item 2, here for every
   `p ≥ 1`). Each later row at a
   missing `bj` resolves its pending chunk. That chunk has the
   reference as a listener, so it initializes at once (line 1038 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`)
   from its definitions, which precede it, and wakes the reference.
   `fulfillReference` maps the model with `createBlob`, writes the
   Blob at the one key of that reference in its parent and removes one
   dependency (lines 2215, 2221 and 2273 of
   `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
   That reference has no path after the ID. Its key is never `''`,
   because the root of `u` is the record `r`. No other slot is read or
   written. When the last dependency of `u` goes,
   `initializeChunkIfUnblocked` initializes `u` with the recorded
   object (line 2061 of
   `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`)
   and wakes the reference of the terminal. Its `fulfillReference`
   maps the object of `u` with `createModel`, which returns it
   (`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`),
   writes it at `value` of the terminal object and removes the one
   dependency. So the terminal cell takes its recorded object as its
   value. No step after the parse of `u` makes, moves or replaces a
   client Date. The reader gets the parsed object of `u` with each
   Blob slot filled, also when some `bj` follow `C`. That wake is the
   deferred return of B6, under the closed lemma.
6. **Normal close and late EOF.** The server closes only after every
   row (server item 7). So under the complete FIFO delivery of B8, EOF
   comes after every row at each `bj`, also after an input block that
   follows `C`. Before EOF the dispatch of each such row removed its
   dependency. So at EOF no cell, no `u` and no `bj` is pending or
   blocked. `u`, each `bj` and the terminal are resolved, or
   initialized with a `null` reason (items 4–5, B15 client item 4).
   Each definition chunk has a `null` reason
   (`Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:952@f732f2ad70f3`).
   `settleChunkOnClose` acts only on a pending chunk, a weak pending
   chunk and an initialized chunk with a `reason` that is not `null`
   (lines 1548, 1553 and 1557 of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   The stream chunk has the controller as `reason`, and its `error`
   returns at once after `C` (line 4183 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   So EOF changes no cell, no `u`, no `bj`, no definition and no
   Date. If the reader first reads the terminal after EOF, its parse
   parses `u` from its recipe. That parse finds each `bj` in the chunk
   map, because `getChunk` makes an error chunk only for an ID with no
   chunk (lines 1968–1983 of
   `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   So it makes each Blob with no dependency and each Date in the same
   parse. In production the response is held strongly, and no client
   call deletes an entry of its chunk map (lines 473 and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`,
   LLP 0156 B39 client item 5).
7. **Epoch and identity.** By the language facts of LLP 0159 B26, each
   client Date has the authored time value, with no DS. Take as Date
   sites the paths `p` of the Date slots in `r`, when the reader makes
   the call that takes the terminal cell. The one reader takes each
   cell with one call (LLP 0126 B4), so one call takes the terminal
   cell. A later call gets a surplus result: a reserved cell that
   `close` resolves with `$undefined`, or a fresh initialized result
   with the value `undefined` (lines 4172–4180 of
   `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`,
   lines 4208–4214 of
   `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
   It holds no Date. Each site has one terminal cell and one parse of
   `u`, so one client Date. Different sites give different `new Date`
   steps, so different objects. Each client Date is different from
   each client Blob, from the authored Date and from every other
   decoded node. The authored Dates are singly held (input item 2). The proposed comparison would preserve the authored Date partition across completed schedules. Equal epochs are not an alias test.
8. **Observation, agreement and liveness.** The observation of B7 for
   `MB1U` is extended at each Date site by a native Date of the client
   realm with the authored time value, at the same own key or index.
   The proposed comparison would align completed runs on that observation, using B7 for the base, and by preserving the identity relation proposed in client item 7.
   The liveness obligation uses B8. A Date adds no step that needs service, and EOF grants
   nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, as B12 reads them and with
the widening of B13 when `p ≥ 2`, concern `MB1UT` in the ledger-off
profile of LLP 0134 and in the pinned build with the flag on and no
authored ledger use. The Date steps are those of LLP 0126 B10 server items 1–2
and client items 2–4, read with the local rank of B6 and the outline
handler of B13. The observation is extended by Date kind and epoch,
with the partition of client item 7. Against the base, the counts of
IDs, pending units, rows, import rows and dependencies are the same.
The row text, the bytes, the flush cuts and the absolute IDs can
differ. No new outcome shape and no ruling.

**Limits.**

- **Dates or Blob leaves in the yields.** Not in `MB1UT`, and B16 does
  not compose with B15. The first missing fact was a joint check of
  the item frames of B15 and the outline frame here: that the Date
  and Blob steps of each frame leave the IDs relative to each job,
  the unit creators, the batches and the debt of the other frame as
  in the base. B17 derives it for the separate class `MB1YUT`.
- **An array return, a Date as the whole return, and a Blob as the
  whole return beside Dates.** Not in `MB1UT`. An array return and a
  whole-return Date stay open as in LLP 0126 B10. A Blob as the whole
  return leaves no Date slot in the return.
- **An `X` field.** Not in `MB1UT`. The first missing fact is the
  Date identity at a terminal cell that several readers share and that
  can block on `u`, which can block on a `bj`. LLP 0130 B16 and
  LLP 0157 B18 derive it only for cells with no `$B`. B18 derives it
  for the separate class `MB1XUT`, with one `X` field as the only root
  field.
- **`MB`, `MB1+`, hints and root Blob fields.** Not in `MB1UT`. The
  first missing fact for each is the isolation of the return Dates
  from the other handles, the ordinary part, the hint step or the root
  Blob work, in the form of server items 5, 6 and 9. B19 derives the
  isolation from the other handles, and from an ordinary part of the
  form of LLP 0156 B27, for the separate class `MBT` with `k ≥ 2`.
  B20 derives the isolation from a nonempty ordinary part of that
  form for the separate class `MB1+T` with one field.
- **Development.** B16 does not transfer `MB1UT` to a development
  profile.
- **Other placements and families.** As in LLP 0126 B10: Maps and
  Sets, shared and invalid Dates, aliases across outcomes, failure,
  abort, malformed input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Byte claims.** The bytes of a Date text without DS, equal flush
  cuts and the absolute IDs are not claimed.

### B17: Outcome Dates beside Blob leaves in the yields and the record return of one single-shot field, `MB1YUT`

Prose-only. B17 is a separate narrow claim. It joins the item frames
of B15 and the outline frame of B16 for one single-shot field with its
one reader. It does not widen B12–B16, and it does not widen LLP 0126
B10 or [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md)
B35–B39. It is a positive source explanation at the pin for every
finite number of items, nodes, Blob leaves, windows and Dates. It
reads committed source with `git show`. It uses no build, probe, model
or gate, and no model checks it. It takes the steps inside one item
frame from B15 server items 1–4 and client items 3–5, and the steps
inside the outline frame from B16 server items 1–6 and client items
3–5. It derives again from the source each step where the two kinds of
frame meet: the joint frames and their disjoint state, the IDs, the
debt and the ledger units, the local rank with the terminal cell and
`u`, the independence of blocked cells, close and the first reads after
EOF, and the Date identity and epoch.

**Base `MB1YU`.** An input of `MB1` of B12 with these restrictions:

1. **Field.** The one field `f1` is a single-shot field of LLP 0156
   B1 with its one reader. No `X` field.
2. **Yields.** The tree of each model item of `g1` can hold any finite
   number of Blob leaves, also a Blob as the whole item, as in `MB1Y`
   of B15.
3. **Return.** The return `r` of `g1` is a record that is not an
   array, with `p ≥ 1` Blob leaves, as in `MB1U` of B16. Each leaf is
   an own field of `r` or a node at any depth below one. No Blob is the
   whole return.
4. **Other premises.** Items 3–7 of B1 hold as B12 reads them, over
   the leaves of the yields and of the return together. Each Blob
   occurs once in all outcomes (B1 item 4). No hint.

*The `null` base admits both placements at once.* B1 item 2 bounds the
Blob leaves of the yields and of the return of one field in two
separate clauses, and no item of B1 or of B12 excludes leaves in both.
For `p = 1` an input of `MB1YU` is an input of `MB1` by B1 item 2 as
B12 reads it. For `p ≥ 2` it is an input of `MB1` with the widening of
B13: B13 fixes one field and its return tree, puts no condition on the
yields, and proposes the transfer to `MB1` by the checks described in B12.
The proposed transfer of B2–B9 to `MB1YU` uses B12, with B13 when
`p ≥ 2`. `MB1U` of B16
is the part of `MB1YU` with no Blob leaf in the yields. `MB1Y` of B15
is disjoint from `MB1YU`, because its return holds no Blob leaf.

**Inputs.** An input of `MB1YUT` is an input of `MB1YU` with valid
native Dates added under these conditions:

1. **Placement.** Each Date is the value of an own field of a record,
   or the element at an own index of a dense array. That record or
   array is a node of the tree of a model item of `g1`, as in B15 input
   item 1, or a node of the tree of `r`, as in B16 input item 1. `r` is
   such a node, so a Date can be an own field of `r`. A Date can be in
   the same record or array as a Blob leaf. No Date is a whole item,
   the whole return, `R` or a field of `R`. The Dates can be in the
   yields only, in `r` only, or in both.
2. **Date premises.** As B15 input item 2, over all outcomes together.
   Each Date is held by its one slot only. It is disjoint from `R`,
   `g1`, every other Date of every item and of `r`, every Blob leaf,
   every window view of B1 item 5 and every other node of every
   outcome.
3. **Base.** With each Date replaced by `null` at its own slot, the
   input is an input of `MB1YU` with the same Blob leaves, windows,
   outcomes and call program. DS of LLP 0159 B26 is needed only for a
   claim that compares the bytes of a Date text.
4. **Profiles.** As B15 input item 4: the ledger-off profile of
   LLP 0134, and the pinned build with the flag on and the premise of
   B1 item 7.

B17 adds no other premise. `MB1UT` of B16 is the part of `MB1YUT`
with no Date and no Blob leaf in the yields. `MB1YT` of B15 is
disjoint from `MB1YUT`. B17 does not replace B15 or B16.

**Server.**

1. **Frames.** The writers are those of B3 with one chain: the root
   job, the item jobs, the done job, the read steps of each leaf, the
   work batches and the flushes. A Date step runs only in two kinds of
   frame. One is the stream frame of item job `m`, which
   `tryStreamTask` opens (B15 server item 1, lines 7885–7889 of
   `Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`).
   The other is the retry frame of `u`, which the done job opens with
   `outlineModel` before it queues `C` (B16 server items 1–3, lines
   7746 and 7868 of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   The progress reaction calls `outlineModel` only in its done branch
   and `tryStreamTask` only in its item branch (lines 2049–2061 and
   2071–2080 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   Each Date is a field of a record or array node of an item tree or of
   `r`, and B15 server item 1 and B16 server item 3 visit it in the
   walk of that frame.
   The retry frame of a Blob task in a batch renders only its own array
   (B2). Each job runs to its end (O1), and no batch runs inside an
   iterator job (B3 item 4). So no two of these frames nest or
   interleave. Each item frame ends before its job ends. The frame of
   `u` ends before the done job queues `C`.
2. **Disjoint state.** For each location that a Date step or a Blob
   step writes in one frame, no step of another frame reads a value
   that differs from the base:
   - **`serializedSize`.** Each kind of frame saves the counter at its
     start and restores it at its end (item 1). The only additions are
     at lines 4631 and 5254, inside walks, and the only reads are the
     limit tests of the element and lazy arms (lines 4811 and 4894 of
     `Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`),
     which no walk of the class reaches. So the charge of a Date stays
     in its own frame. At each job boundary the counter has the value
     of the base.
   - **`task.model`.** The stream task, `u` and each Blob task are
     different task objects. The item jobs write the model of the
     stream task (line 2072 of
     `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`),
     and each visit writes the model of the task of its own walk
     (`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`).
     The reached reads of B15 server item 4 read the model of the
     stream task only in its stream step, and the model of `u` or of a
     Blob task only at its own retry start. The done job passes
     `entry.value` to `outlineModel` and reads no model of the stream
     task (line 2050 of
     `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
     The setup of `g1` reads the scratch model of the root task once,
     in the root job, before every item job (line 2008 of that source).
     That value is `g1`, which the root walk wrote, and no Date step or
     Blob step runs in the root job.
     So no step reads a scratch value of another task.
   - **`modelRoot`.** The retry of `u` and each Blob retry set it
     before each of their two passes: the task-root pass and the row
     walk (lines 7754 and 7778 of
     `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
     `tryStreamTask` does not set it. It is read only after a dedupe hit
     (`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
     An item walk has no hit, and a Date step makes no lookup. So each
     pass of the retry of `u` and of each Blob retry reads only the
     value that it set.
   - **The dedupe map.** An item frame writes the entries of the task
     arrays of its Blob leaves, and no entry for a node of an item
     (B15 server items 3 and 6). The frame of `u` writes the entry of
     `r` at `u`, path entries for nodes of `r` and for its Blob leaves,
     and the entries of the task arrays of those leaves (B16 server
     items 1–4). Each Blob retry writes the entries of its own windows.
     A Date gets no lookup and no entry in either frame. By B1 item 4,
     LLP 0157 B1 item 3 and input item 2, the nodes of the items, the
     nodes of `r`, the Blobs, the windows and the Dates are pairwise
     disjoint. So the row walk of `r` meets no key that an item frame
     wrote, and no item row holds a reference to `u`.
   - **`currentUnit` and the async store.** A Date step reads neither.
     `retryTask` sets `currentUnit` to the ledger unit of its task and
     restores it in a `finally` (lines 7720–7724 of
     `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
     The first pass does the same with the root unit
     (`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`).
     `tryStreamTask` does not change it. With the flag off no task has
     a ledger unit, and `retryTask` and the first pass run with no
     write of `currentUnit` (line 7729 of 7713, line 8305 of 8294), so
     it stays `null`.
     So each job starts with the value of the base.
   - **Counters, task sets and the pinged list.** A Date step touches
     none of them (B15 server item 2, B16 server item 3).

   So a Date step in either kind of frame writes only
   `serializedSize`, which its frame restores, the resolved copy of its
   own walk and the scratch model of its own task. No step of another
   frame reads these values.
3. **IDs relative to each job.** Each job and each retry takes its IDs
   from the one counter, in its own synchronous order (B5). A Date
   takes none. So each job takes the IDs of the base, relative to the
   counter at its start. Item job `m` takes, in the visit order of
   item `m`, the IDs of its Blob tasks and of its other definitions.
   The done job takes `u` and then, in the visit order of `r`, the IDs
   `b1 < … < bp` and the IDs of the other definitions of `r` (B13,
   B16 server item 5). Each Blob retry takes the definition IDs of its
   own input block. For the
   same order of jobs and retries, each role takes the ID that it takes
   in the base. B17 does not claim that a run and a run of its base
   have the same order. All IDs are distinct (B5).
4. **Ledger units.** With the flag on, the creator of the ledger unit
   of each Blob task of an item is `currentUnitForRequest` in that item
   job (B9 item 1). The creator of the ledger unit of `u` is
   `currentUnitForRequest` in the done job (B16 server item 1). The
   creator of the ledger unit of each `bj` is the ledger unit of `u`
   (B16 server item 4). By item 2, no Date step changes the value that
   any of these reads see. So each creator is that of the base. With
   the flag off, `resolveCreatorUnit` returns `null` and no ledger unit
   is made
   (`Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`).
5. **Batches.** Each done step pings its own task
   (`Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`).
   A Date adds no ping. One batch can hold Blob tasks of items and of
   `r` in any ping order (B3 item 4). Each retry runs in the frame of
   the ledger unit of its own task, renders only its own array and
   pushes its whole input block (O1). It reads no Date, no node of an
   item and no node of `r`. So for the same ping order a batch pushes
   the rows of the base.
6. **Debt and close.** At each job boundary `pendingChunks` is the sum
   of the terms of B5 with one handle: the units of the queued rows
   that no flush has written, one for `C` until it is queued, and one
   for each Blob task not yet retried, of the items and of `r`. A Date
   adds no term. So the response closes only at a flush end with zero
   units, after every Blob task of the items and of `r` is retried and
   every row is written, also when input blocks of both kinds follow
   `C`. The cache signal reaches no Blob listener (B5). `AB` of B5
   with `k = 1` sums over the leaves of the yields and of `r`, and the
   lifetime pending count is that of the base.
7. **Order.** O1–O4 of B3 are proposed with one chain. The item blocks, with
   the markers of the item Dates, come before the block of the done
   job: the definitions of `r`, the model row at `u` with the markers
   of the return Dates, and `C`. The input block of each leaf of an
   item follows the item block that holds its `$B`. The input block of
   each `bj` follows the block of the done job. No other order among
   the input blocks, the later item blocks and `C` follows, and a Date
   adds no order fact.
8. **Bytes, cuts and absolute IDs.** As in B15 server item 8 for the
   item rows and B16 server item 8 for the model row at `u`. The row
   texts, their lengths, the flush cuts, the Node staging, the points
   of a false write and the absolute IDs are not claimed to be those
   of the base.
9. **Ledgers.** With the flag on, B9 is proposed for `MB1YU` by B12 item 7,
   with B13 when `p ≥ 2`. The only dedupe hits are `R` at its root,
   `r` at its own outline root in both passes and each Blob retry at
   its own array. Each takes the branch of the current root and calls
   no `recordUnitReference` (lines 5039–5050 of
   `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   A Date step in either frame reads no unit, writes no ledger field
   and makes no lookup. `$D` is not the ledger case `$y`. So `J1`–`J6`
   of LLP 0156 B12 hold after each step. The flag adds no ID, pending
   unit, row or wait, and the client gets the word of the ledger-off
   build.

**Production client.**

1. **Chunks.** The item cells are made by the controller or by the one
   reader, and `close` writes the terminal cell with the text `"$u"`
   (B15 client item 1, B16 client item 1). The rows at `u`, at each `b`
   of an item, at each `bj` and at the definitions route by ID to
   response chunks (B6). All IDs are distinct (B5), so these are
   pairwise different chunks. Each `b` and each `bj` is named only by
   the one marker of its leaf, and `u` only by the text of `C` (server
   item 2).
2. **Local rank.** The edges are those of B6: from each item cell to
   the `b` of each of its Blob leaves, from the terminal cell to `u`,
   from `u` to each `bj`, and from each `b` and each `bj` to its
   definitions. Case `D` makes no lookup, chunk, dependency, listener
   or wait
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`),
   so a Date adds no edge. With rank the length of the longest path,
   a definition has rank zero, and each `b` and each `bj` has rank
   one, or zero when its model has no reference, which is when its
   list has no window and its type takes no long-text definition (B5).
   An item cell with no `$B` has rank at most one, because its
   outlined long text and native binary leaves give it edges to
   definitions. So `u` and an item cell with a `$B` have rank at most
   two, and the terminal cell at most three.
   Each edge goes to a lower rank, so the graph is acyclic. The sets
   that two different item cells reach are disjoint, and neither meets
   the set that the terminal cell reaches. As in B6, the ready prefix
   stops at the first cell that is not granted, and a later item cell
   or the terminal cell can be ready first.
3. **One parse per chunk.** Each item cell, the terminal cell and `u`
   are parsed at most once, also when they block (B15 client item 3,
   B16 client item 3). The parse of an item cell reaches no `u` and no
   `bj`, and the parse of `u` reaches no `b` of an item (item 1).
4. **Independence of blocked cells.** Each parse starts with no
   handler
   (`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`),
   and `initializeModelChunk` restores the handler of the outer parse
   at its end (line 1354 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   `waitForReference` adds a dependency only to the handler of the
   parse that runs it, and makes that handler at the first missing
   reference (lines 2358–2370 of
   `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
   Its reference is a listener of the one chunk that it waits on
   (lines 2384–2393). So a blocked item cell has its own handler, which
   counts exactly its missing `b`. A blocked `u` has its own handler,
   which counts exactly its missing `bj`, and the handler of the
   terminal counts one dependency on `u` (B16 client item 5). The row
   at a missing `b` or `bj` wakes only the reference of its own marker.
   `fulfillReference` writes only the Blob slot of that reference and
   removes one dependency from the handler of that reference
   (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
   `initializeChunkIfUnblocked` acts only on the chunk of that handler
   (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
   So the wake of one blocked chunk changes no other cell, handler or
   slot. The order of the rows at the `b` and the `bj` changes which row
   completes each chunk, not its value. The client Dates of each parse
   are already at their slots in the recorded object, and no fill makes,
   moves or replaces one (B15 client item 5, B16 client item 5). Each
   wake is one of the cases of B6. An item cell can still be blocked
   when `C` is dispatched, because its input block can follow `C`. It
   then wakes in the dispatch of its last missing `b`, after the latch,
   under the closed lemma (B6 case 2). The terminal cell completes in
   its own parse, or in the dispatch of the row that completes `u`,
   which is the deferred return of B6.
5. **Close and the first reads after EOF.** The server closes only
   after every row (server item 6). So under the complete FIFO delivery
   of B8, EOF comes after every row at each `b` and each `bj`, also
   after input blocks that follow `C`. Before EOF the dispatch of each
   such row removed its dependency. So at EOF no item cell, no terminal
   cell, no `u`, no `b` and no `bj` is pending or blocked. Each is
   resolved, or initialized with a `null` reason (B15 client items 4–5,
   B16 client items 4–6), and each definition chunk has a `null` reason
   (`Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:952@f732f2ad70f3`).
   `settleChunkOnClose` acts only on a pending chunk, a weak pending
   chunk and an initialized chunk with a `reason` that is not `null`
   (lines 1548, 1553 and 1557 of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   The stream chunk has the controller as `reason`, and its `error`
   returns at once after `C` (line 4183 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   So EOF changes no chunk and no Date. An item cell or the terminal
   cell that the reader first reads after EOF is a recipe. Its parse,
   and the nested parse of `u`, find each `b` and each `bj` in the
   chunk map, because `getChunk` makes an error chunk only for an ID
   with no chunk (lines 1968–1983 of
   `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   So each such parse makes each Blob with no dependency and each Date
   in the same parse. In production the response is held strongly, and
   no client call deletes an entry of its chunk map (lines 473 and 487
   of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`,
   LLP 0156 B39 client item 5).
6. **Epoch and identity.** By the language facts of LLP 0159 B26, each
   client Date has the authored time value, with no DS. The Date sites
   are the pairs `(m, q)`, where the reader makes call `m ≤ n` and `q`
   is the path of a Date slot in item `m`, and the paths `q` of the
   Date slots in `r`, at the one call that takes the terminal cell
   (B16 client item 7). Each item site has one call, one cell and one
   parse. Each return site has one terminal cell and one parse of `u`.
   So each site has one client Date. Different sites give different
   `new Date` steps, in different parses or at different slots of one
   parse, so different objects. Each client Date is different from
   each client Blob, from the authored Date and from every other
   decoded node. The authored Dates are singly held (input item 2). The proposed comparison would preserve the authored Date partition across completed schedules. Equal epochs are not an alias test. A surplus
   result holds no Date (B16 client item 7).
7. **Observation, agreement and liveness.** The observation of B7 for
   `MB1YU` is extended at each Date site by a native Date of the
   client realm with the authored time value, at the same own key or
   index. The proposed comparison would align completed runs on that observation, using B7 for the base, and by preserving the identity relation proposed in client item 6.
   The liveness obligation uses B8. A Date adds no step that needs service, and EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, as B12 reads them and with the
widening of B13 when `p ≥ 2`, concern `MB1YUT` in the ledger-off
profile of LLP 0134 and in the pinned build with the flag on and no
authored ledger use. The Date steps of an item frame are those of B15,
and the Date steps of the frame of `u` are those of B16. Server items
1–6 show that the two kinds of frame share no value that a Date step
writes. The observation is extended by Date kind and epoch, with the
partition of client item 6. Against the base, the counts of IDs,
pending units, rows, import rows and dependencies are the same. The
row texts, the bytes, the flush cuts and the absolute IDs can differ.
No new outcome shape and no ruling.

**Limits.**

- **A return with no Blob leaf beside item Blob leaves,** with Dates in
  the return. Not in `MB1YUT`. Not attempted. The first missing fact
  is the parse of a terminal cell whose `u` has no `$B`, beside item
  cells that block on a `b`, in the form of client items 2 and 4.
  LLP 0126 B10 has no Blob leaf, and B15 has no Date in the return.
- **An array return, a Date as the whole return, and a Blob as the
  whole return beside item Dates.** Not in `MB1YUT`. An array return
  and a whole-return Date stay open as in LLP 0126 B10. For a Blob as
  the whole return beside item Dates, the first missing fact is the
  own-root hit of the outline of that Blob (B2) beside item frames
  with Dates, in the form of server item 2.
- **An `X` field.** Not in `MB1YUT`. The first missing fact is the Date
  identity at designated cells that several readers share and that can
  block on a `b`, or on `u` and then a `bj`. LLP 0130 B16 and LLP 0157
  B18 derive it only for cells with no `$B`. B18 derives it for the
  separate class `MB1XYUT`, with one `X` field as the only root field.
- **`MB`, `MB1+`, hints and root Blob fields.** Not in `MB1YUT`. The
  first missing fact for each is the isolation of the item and return
  Dates from the other handles, the ordinary part, the hint step or
  the root Blob work, in the form of server items 2 and 9. B19
  derives the isolation from the other handles, and from an ordinary
  part of the form of LLP 0156 B27, for the separate class `MBT` with
  `k ≥ 2`. B20 derives the isolation from a nonempty ordinary part of
  that form for the separate class `MB1+T` with one field.
- **Development.** B17 does not transfer `MB1YUT` to a development
  profile.
- **Other placements and families.** As in LLP 0126 B10: whole-item
  Dates, Maps and Sets, shared and invalid Dates, aliases across
  outcomes, failure, abort, malformed input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Byte claims.** The bytes of a Date text without DS, equal row
  bytes, equal flush cuts and the absolute IDs are not claimed.

### B18: Outcome Dates beside Blob leaves in the outcomes of one `X` field, `MB1XYT`, `MB1XUT`, `MB1XYUT` and their zero-reader classes

Prose-only. B18 is a separate narrow claim. It gives the `X` versions
of B15, B16 and B17 for one `X` field as the only root field. It does
not widen B12–B17, and it does not widen LLP 0126 B10,
[LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16 or
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B18–B22. It is a positive source explanation at the pin for every
finite number of items, nodes, Blob leaves, windows, Dates, readers and
calls. It reads committed source with `git show`. It uses no build,
probe, model or gate, and no model checks it. It takes the server steps
from B15–B17 after the one step where an `X` field differs. It derives
again from the source the client steps where several readers share a
designated cell that holds a Date and can block on a `b`: the queued
callbacks of a blocked cell and their release, reentrant calls, the
terminal cell and `u`, the local rank, close and late readers, and the
Date and Blob identity at each site.

**Base `MB1X`.** An input of `MB1` of B12 whose one field `f1` is an
`X` field of LLP 0157 B1 item 1, with its iterable `I1`, its generator
`g1` and any finite number `r ≥ 0` of readers with the call program of
LLP 0157 B1 item 5. B12 admits this field with any `r ≥ 0` and Blob
leaves. Three restrictions of `MB1X` follow, with the placements of
B15–B17 read with `g1` the generator of `I1`:

1. **`MB1XY`.** The placement of `MB1Y` of B15: Blob leaves only in the
   model items of `g1`, also as a whole item, and none in the return.
2. **`MB1XU`.** The placement of `MB1U` of B16: the return `r` of `g1`
   is a record that is not an array, with `p ≥ 1` Blob leaves below its
   root, and no item holds a Blob leaf.
3. **`MB1XYU`.** The placement of `MB1YU` of B17: Blob leaves in the
   items, also as a whole item, and `p ≥ 1` Blob leaves below the root
   of a record return `r` that is not an array.

In each, items 3–7 of B1 hold as B12 reads them, over all leaves
together, and there is no hint. For `p = 1` the base is B1 item 2 as
B12 reads it. For `p ≥ 2` it is the widening of B13, which fixes one
field and its return tree, puts no condition on the yields or on the
field kind. The proposed transfer uses B12 and B2–B9 for each
restriction in both profiles, with the `X` outcomes of LLP 0157
B4–B5 (B12 item 6) and the shared Blobs of designated cells (B7).

**Inputs.** An input of `MB1XYT`, `MB1XUT` or `MB1XYUT` is an input of
`MB1XY`, `MB1XU` or `MB1XYU` with `r ≥ 1`, with valid native Dates
added under input items 1–4 of B15, B16 or B17, and with `I1` added to
the objects from which each Date is disjoint (input item 2 there). So
each Date is the value of an own field of a record or the element at
an own index of a dense array, that node is in an item tree or in the
tree of `r`, and no Date is a whole item, the whole return, `R`, a
field of `R`, `I1` or `g1`. With each Date replaced by `null` at its
own slot the input is an input of its base with the same `r`, Blob
leaves, windows, outcomes and call program. An input of `MB1XYT0`,
`MB1XUT0` or `MB1XYUT0` is such an input with `r = 0`. It is a
separate claim below. B18 adds no other premise.

**Server.**

1. **The one different step.** The root walk sets the task model to
   `I1`, misses the dedupe map and writes the path entry of `I1` below
   `R` (LLP 0157 B2). The async branch
   (`Source packages/react-server/src/ReactFlightServer.js:5185@f732f2ad70f3`)
   calls the method of `I1` once
   (`Source packages/react-server/src/ReactFlightServer.js:2778@f732f2ad70f3`)
   and passes `I1` and `g1` to `serializeAsyncIterable`, which compares
   them only to choose the start tag `X`
   (`Source packages/react-server/src/ReactFlightServer.js:2003@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`).
   The method call is authored code of the root job. It runs to its
   end before the serializer starts and changes no Flight state
   (LLP 0157 B1 item 4).
2. **The key and the creator.** The setup reads the scratch model of
   the root task once
   (`Source packages/react-server/src/ReactFlightServer.js:2006@f732f2ad70f3`,
   line 2008). That value is `I1`, which the walk wrote. So the stream
   task has the model `I1`, no key path and no implicit slot, and its
   creation writes the by-value entry of `I1` at its own ID
   (`Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`).
   `g1` is never a dedupe key, because no walk visits it. With the flag
   on, the creator of the ledger unit of the stream task is
   `currentUnitForRequest` in the root job, which is the root unit,
   because the first pass sets `currentUnit` to it
   (`Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1189@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`).
   With the flag off, `resolveCreatorUnit` returns `null`, no task has
   a ledger unit, the first pass runs with no write of `currentUnit`
   (line 8305 of 8294), and `retryTask` runs each retry with no write
   of `currentUnit` (lines 7714 and 7729 of
   `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
   So with the flag off `currentUnit` stays `null` in every job.
3. **The rest is the single-shot code.** After the choice of the tag,
   every step of the stream task, the item jobs, the done job, the
   outline `u`, the Blob tasks and the batches is the code that B15,
   B16 and B17 trace. Only `g1` is called after the setup, and the
   item and done jobs read neither `I1` nor the tag. This motivates transferring server items 1–9 of B15 to `MB1XYT`,
   of B16 to `MB1XUT`, and of B17 to `MB1XYUT`, with `I1` in place
   of `g1` as a dedupe key. The keys of the map are `R`, `I1`,
   the root of `r` and its path entries, and the task arrays and
   windows of the Blob leaves. The only hits are `R` at its root, `r`
   at its own outline root in both passes and each Blob retry at its
   own array.
4. **Readers and ledgers.** The readers and their calls touch no
   server state (LLP 0157 B3), so the server facts do not depend on
   `r`, also for `r = 0`. With the flag on, the steps are those of B9,
   with B13 when `p ≥ 2`, and the three `X` steps of LLP 0157 B8: the
   method call runs under the root unit and, by B1 item 7 and LLP 0157
   B1 item 6, reaches no cache hook, ledger API or hint. The entries of
   `I1` have no alias hit, and `X` is not a ledger tag. A Date adds no
   step. Preserving `J1`–`J6` of LLP 0156 B12 after each step is the proposed ledger obligation. The flag
   adds no ID, pending unit, row or wait, and the client gets the word
   of the ledger-off build. Against the base, the counts of IDs,
   pending units, rows by role and import rows are the same. The row
   texts, the bytes, the flush cuts and the absolute IDs are not
   claimed to be those of the base.

**Client, `r ≥ 1`.** These are production steps.

1. **Cells and chunks.** The `X` row calls `startAsyncIterable` with
   `false`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`).
   Its cells are stored only in the buffer of the controller
   (`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
   lines 4102–4180 and 4216). Each factory call makes a reader with its
   own read index
   (`Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`),
   and call `k` of any reader gets cell `k - 1` for `k ≤ LC` (the site
   law of LLP 0157 B4). The proposed site correspondence assigns the same designated cell to readers making call `k ≤ t`. The rows at `u`, at each `b`, at each `bj`
   and at the definitions route by ID to the chunk map (B6). All IDs
   are distinct (B5). Each `b` and each `bj` is named only by the one
   marker of its leaf, and `u` only by the text of `C`.
2. **Only function listeners on a cell.** `then` adds only a function
   to a pending or blocked chunk (lines 372–388 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   `waitForReference` adds a reference only to the chunk that
   `getChunk` gives for an ID
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
   line 2675,
   `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`),
   and a cell is not in the chunk map (item 1). So every listener of a
   cell is a function of the program. The cycle branches of
   `wakeChunkIfInitialized` and `completeChunkInitialization` act only
   on a listener that is not a function
   (`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`,
   lines 799–835,
   `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
   lines 1281–1318). So they do nothing for a cell. The only reference
   listener of `u` is the reference of the terminal parse.
3. **One parse of each designated cell.** The proposed one-parse correspondence uses LLP 0130 B16 and these
   client paths: a cell, the terminal
   cell and `u` are parsed only by `initializeModelChunk`, only from
   `RESOLVED_MODEL`, and the parse first sets the chunk to `BLOCKED`
   with no listeners
   (`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
   The proposed transfer would account for one parse, triggered by the
   first subscription or by a fill with listeners. It pairs later `then`
   calls, before or after release, with listener registration or a read
   of the stored value. The
   parse of an item cell reaches no `u` and no `bj`, and the parse of
   `u` reaches no `b` of an item (item 1).
4. **Queued callbacks through `BLOCKED`.** Several readers can hold one
   pending cell and each add a callback to it. A fill with listeners
   takes the list, resolves the cell and parses it
   (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
   lines 1028–1038). If a `b` of the cell is missing, the parse ends
   with a dependency. No listener was added during the parse, because
   no reference names a cell and the parse runs no function of the
   program. So the cell stays `BLOCKED` with no listeners (lines
   1259–1263 and 1328 of
   `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`).
   `wakeChunkIfInitialized` then finds `BLOCKED`, skips the cycle
   branch (item 2) and puts the whole list back on the cell in order
   (lines 837–844 of
   `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`).
   No callback runs. If the first parse is in a `then` instead, that
   `then` adds its own callback after the parse. Each later `then` on
   the blocked cell appends its callback.
5. **Release to every queued callback.** The row at the last missing
   `b` initializes its chunk and fulfills the reference of the cell
   (B6 case 2). `fulfillReference` writes the Blob at the one key of
   that reference and removes one dependency
   (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
   lines 2215, 2221 and 2273). `initializeChunkIfUnblocked` then calls
   `initializeBlockedChunk` with the recorded object
   (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
   That function takes the list, sets the cell to `INITIALIZED` with
   that object and only then calls `wakeChunk`
   (`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`,
   lines 2022–2032). `wakeChunk` calls each listener once, in order,
   with that one object
   (`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
   A `then` during or after the wake finds `INITIALIZED` and calls its
   callback at once with the same object (lines 366–370 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   If the parse completes with no missing `b`, a fill wakes the list
   with the parsed object (line 793 of
   `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`),
   and a `then` calls its callback at once. The proposed delivery
   correspondence uses these cases to assign reader callbacks at
   call `k ≤ t` the parsed object of cell `k - 1`, including its Dates
   and Blobs.
6. **Reentrant calls.** A callback can call the factory, `next()` or
   `then` at once, on any reader of the handle. These are the reentrant
   calls of LLP 0157 B4:
   - **In a release.** The wake runs in the dispatch of a row at `b` or
     `bj`, which is a step boundary of the controller (B6 case 2). A
     nested `next()` follows the open lemma before the latch and the
     closed lemma after it.
   - **In a fill or in `close`.** A wake that completes in a fill, the
     wake of the terminal cell in `close`, or the wake of a surplus cell
     in the loop of `close` is the wake transient or the latch transient
     of LLP 0157 B4. During the
     surplus loop the latch is set and `L = LC` is fixed. A nested call
     with `dρ < LC` takes cell `dρ`. That can be an item cell, the
     terminal cell, blocked or not, or a surplus cell that the loop has
     not reached. A nested call with `dρ = LC` takes a fast-path chunk.
     The loop reads only the buffer and its write index (lines
     4172–4180 of
     `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`),
     and a call after the latch never appends. So the loop resolves
     each reserved surplus cell once, with done.
   - **A nested parse.** A nested `then` on a recipe cell parses it
     inside the wake. That parse starts with no handler and restores the
     handler of the outer step at its end (line 1354 of
     `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
     It writes only its cell, its own handler and the chunks of its own
     `b`, and it reads no field of the controller. A nested `then` on a
     blocked cell appends its callback, which the release of that cell
     calls (item 5).

   These cases motivate the proposed reentrant transfer of the equations,
   the latch and closed lemmas and the site law of LLP 0157 B4.
   The candidate preservation condition leaves each designated cell
   at its existing value.
7. **The terminal cell and `u`.** The terminal is the designated cell
   `n` for call `t` of every reader. `C` writes it with the text
   `"$u"` (B16 client item 1). Its one parse reaches `$u` once, and the
   row at `u` precedes `C`, so it parses `u` once (B16 client item 3).
   If some `bj` is missing, `u` blocks with its own handler, and the
   terminal parse adds the one reference of the terminal to `u`, so the
   terminal blocks (B16 client item 5). Every reader callback on the
   terminal cell then waits on that cell as in item 4. The row at the
   last missing `bj` completes `u`, which fulfills the reference of the
   terminal and completes it with its recorded object. Item 5 then
   wakes every queued callback with that object. This wake is the
   deferred return of B6, after the latch, now with several readers. A
   nested call takes a retained cell with `dρ < LC` or a fast-path
   chunk. The proposed terminal correspondence compares each reader’s call `t` with the one decoded `r` and its Dates and Blobs.
8. **Local rank.** The edges are those of B17 client item 2, inside the
   one handle. Readers add no edge: a factory call and a `next()` read
   no chunk (LLP 0157 B4), and a `then` adds a function listener, not
   a reference. Case `D` adds no edge. With rank the length of the
   longest path, a definition has rank zero, and each `b` and each
   `bj` has rank one, or zero when its model has no reference, which
   is when its list has no window and its type takes no long-text
   definition (B5). An item cell with no `$B` has rank at most one,
   because its outlined long text and native binary leaves give it
   edges to definitions. So `u` and an item cell with `$B` have rank at
   most two, and the terminal cell has rank at most three. Each edge goes to a lower rank, so the graph
   is acyclic.
9. **Close, EOF and late readers.** Under the complete FIFO delivery of
   B8, EOF comes after every row, also after input blocks that follow
   `C` (B15–B17 server items 5, 7 and 6). At EOF `reportGlobalError`
   sets the closed flag and reason, runs `resolveLedgerTotalsAtClose`
   and then walks the chunk map
   (`Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`,
   lines 1572–1577). The ledger step is inert. It returns at its flag
   test, or when `_ledgers` is `null` (lines 4467–4471 of
   `Source packages/react-client/src/ReactFlightClient.js:4466@f732f2ad70f3`).
   Only `getResponseLedgers` makes `_ledgers`
   (`Source packages/react-client/src/ReactFlightClient.js:4445@f732f2ad70f3`),
   and only the `$y` case (line 3120 of
   `Source packages/react-client/src/ReactFlightClient.js:3117@f732f2ad70f3`)
   and the handlers of the `K`, `Y`, `Q`, `Z` and `F` rows call it
   (`Source packages/react-client/src/ReactFlightClient.js:4519@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:4543@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:4602@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:4641@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:4716@f732f2ad70f3`,
   called at lines 6090–6118 of
   `Source packages/react-client/src/ReactFlightClient.js:6088@f732f2ad70f3`).
   The word has no such row and no `$y` (B9 item 6), so `_ledgers`
   stays `null`. No cell is in the chunk map (item 1), so EOF changes
   no cell, also no blocked one. Each chunk of the map is not pending
   then. `u`, each `b` and each `bj` is resolved, or initialized with a
   `null` reason, each definition has a `null` reason, and the stream
   chunk returns at once in its `error` after the latch (B17 client
   item 5). So EOF changes no chunk and no Date. A factory call, a
   `next()` or a `then` after EOF uses the retained cells under the
   closed lemma (LLP 0157 B6). A cell that some reader already parsed
   gives its stored object. A cell that no reader parsed before EOF is
   a recipe. Its parse, and the nested parse of `u` for the terminal,
   find each `b` and each `bj` in the chunk map, because `getChunk`
   makes an error chunk only for an ID with no chunk (lines 1968–1983
   of `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   So that parse makes each Blob with no dependency and each Date in
   the same parse. In production the response is held strongly, and no
   client call deletes an entry of its chunk map (lines 473 and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`,
   LLP 0156 B39 client item 5).
10. **Sites and identity.** The Date sites and the Blob sites are the
    triples `(ρ, k, q)`, where reader `ρ` makes call `k ≤ t` and `q` is
    the path of a Date slot or of a Blob leaf in the outcome of ordinal
    `k`: item `k` for `k ≤ n` and `r` for `k = t`. By items 1 and 3–7:
    1. **Same designated cell.** Two sites `(ρ, k, q)` and `(ρ', k, q)`
       get their value from one parse of cell `k - 1`, and for `k = t`
       from one parse of `u`. So they have the same client Date or the
       same client Blob in the proposed correspondence, including a reader that is
       made or served after `C` or EOF (item 9).
    2. **Different ordinals or slots.** Different `k` are different
       cells, each parsed once, and the terminal reads `u` once.
       Different `q` in one outcome are different steps of one parse,
       or one parse and one fill of a different reference. Each Date is
       singly held, and each Blob occurs once (B1 item 4). So the client
       values are different objects. A client Date is different from
       each client Blob, from the authored Date and from every other
       decoded node. Each `$B` is read once, so each Blob is made once.
    3. **One reader.** One reader never repeats a site (LLP 0157 B5
       relation 2).
    4. **No site past `t`.** A surplus result holds no Date and no Blob
       (LLP 0157 B5).

    The proposed identity correspondence compares client Dates and Blobs by the alias
    partition of the corresponding authored objects. Preservation of that partition
    across schedules remains open. Equal epochs are not an
    alias test. By the language facts of LLP 0159 B26 each client Date
    has the authored time value, with no DS.
11. **Cells that no call demands.** B18 makes no claim for a cell that
    no reader takes, for its `b`, or for `u` and its `bj` when no reader
    makes call `t`. Such a cell can stay a recipe that no step parses,
    so no client Date and no client Blob exists for it. B18 does not
    count it as observed.
12. **Observation, agreement and liveness.** The observation of B7 for
    the base, which is that of LLP 0157 B5 with each Blob leaf as a
    native Blob, is extended at each Date site by a native Date of the
    client realm with the authored time value, at the same own key or
    index. The proposed comparison would align completed runs on that observation, using B7 for the base, and by preserving the identity relation proposed in item 10. The liveness
    obligation uses B8 under service of each reader’s own demand. A Date adds no step that
    needs service, and EOF grants nothing.

**Zero readers.** For `MB1XYT0`, `MB1XUT0` and `MB1XYUT0` the server
correspondence above has a zero-reader case. On the client no factory call is made.
So no cell is reserved, returned, subscribed or parsed, and `u` is not
parsed. `createBlob` and case `D` run only in the parse of a cell, of
`u` or of a `b` that a marker reaches, or in the fill of a reference
that such a parse added. So no client Date and no client Blob is made.
The chunks at `u`, at each `b` and at each `bj` stay recipes, and EOF
does not change a resolved chunk (lines 1548–1557 of
`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
The stream chunk is initialized with the controller as `reason`
(line 985 of
`Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`,
line 3970 of
`Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`),
so EOF calls its `error`. That returns at once, because `C` has set
the latch (line 4183 of
`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`),
so no cell is errored. The ledger step of EOF is inert, as in client
item 9.
B18 makes no claim on a client Date or a client Blob for these
classes. For these classes the proposed B2–B9 transfer would compare only the root and
the handle, as in LLP 0130 B16 for `MX1T0`.

**Proposed transfer.** Under these premises the B2–B9 obligations, as B12 reads them and with the
widening of B13 when `p ≥ 2`, concern `MB1XYT`, `MB1XUT` and
`MB1XYUT` with `r ≥ 1`, and for the zero-reader classes with `r = 0`,
in the ledger-off profile of LLP 0134 and in the pinned build with the
flag on and no authored ledger use. The server steps are those of
B15–B17 after the one `X` step. For `r ≥ 1` the observation is
extended by Date kind and epoch, with the partition of client item 10.
No new outcome shape and no ruling.

**Limits.**

- **Several `X` fields, a single-shot field beside an `X`, `MB`,
  `MB1+`, hints and root Blob fields.** Not in B18. The first missing
  fact for each is the isolation of the item and return Dates of the
  `X` from the other handles, the ordinary part, the hint step or the
  root Blob work, in the form of server item 3 and client item 6. B19
  derives the isolation from the other handles, of any kind and with
  any reader counts, and from an ordinary part of the form of
  LLP 0156 B27, for the separate class `MBT` with `k ≥ 2`. B20 derives
  the isolation from a nonempty ordinary part of that form, with any
  reader count, for the separate class `MB1+T` with one field.
- **A Blob as the whole return, an array return, a Date as the whole
  return, and a return with no Blob leaf beside item Blob leaves,** with
  Dates. Not in B18, as in the limits of B16 and B17.
- **Cells that no call demands.** No claim (client item 11).
- **Development.** B18 does not transfer these classes to a
  development profile.
- **Other placements and families.** As in LLP 0126 B10 and LLP 0130
  B16: whole-item Dates, Maps and Sets, shared and invalid Dates,
  aliases across outcomes, Ordinary Rejecting `X`, other iterables,
  failure, abort, malformed input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Byte claims.** The bytes of a Date text without DS, equal row
  bytes, equal flush cuts and the absolute IDs are not claimed.

### B19: Outcome Dates beside Blob leaves in the outcomes of several iterator fields, `MBT`

Prose-only. B19 is a separate narrow claim for `MB` of B1, with
`k ≥ 2` iterator fields. It does not widen B1–B18, and it does not
widen LLP 0126 B10,
[LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B35–B39
or [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B18–B22. It is a positive source explanation at the pin for every
finite number of fields, readers, items, nodes, Blob leaves, windows,
Dates and calls. It reads committed source with `git show`. It uses no
build, probe, model or gate, and no model checks it. It takes the
steps inside a handle with Blob leaves from B15–B18, and inside a
handle with no Blob leaf from LLP 0126 B10 for a single-shot field and
from LLP 0130 B16 for an `X` field. It derives again from the source
each step where the Dates or the Blob work of one handle meet another
handle or the root: the frames and their state, the IDs, the debt, the
ledger units and the batches, the definition edges and the local rank,
the handlers of blocked chunks, reentrant calls across handles, EOF,
and the Date and Blob identity at each site.

**Base `MBO`.** An input of `MB` of B1 with these restrictions:

1. **Fields.** The root has `k ≥ 2` iterator fields, of which `x ≥ 0`
   are `X` fields. A single-shot field has its one reader. An `X`
   field `fh` has its iterable `Ih` and a fixed finite number
   `Nh ≥ 0` of readers with the call program of LLP 0157 B1 item 5.
   For handle `h`, `gh` is its generator, `nh` its number of items,
   `th = nh + 1` and `rh` its return.
2. **Ordinary part.** The ordinary part is empty, or it satisfies
   items 1–3 of the inputs of LLP 0156 B27: LLP 0107 records, dense
   arrays, scalars, text and native binary leaves only, and no shared
   node. So it holds no Promise, no alias, no Blob and no Date. No
   return `rh` is an array.
3. **Placement of the Blob leaves.** For each handle `h`, one of these:
   - **None.** No outcome of `gh` holds a Blob leaf.
   - **Yields.** The placement of `MB1Y` of B15: Blob leaves only in
     the trees of the items, also as a whole item. The return holds
     none.
   - **Yields and return.** The placement of `MB1YU` of B17: `ph ≥ 1`
     Blob leaves below the root of `rh`, which is a record that is not
     an array, and any finite number of Blob leaves in the items, also
     none. With none in the items, this is the placement of `MB1U` of
     B16.

   So no Blob is the whole return.
4. **Other premises.** Items 2–7 of B1 hold over the leaves of all
   handles together. Each Blob occurs once in all outcomes of all
   handles (B1 item 4). No hint.

*Base membership.* `MBO` is a subclass of `MB`, with the widening of
B13 for each handle with `ph ≥ 2`. B13 fixes one field and its return
tree, and it puts no condition on the yields, on the field kind or on
the other fields. The proposed B2–B9 transfer includes `MBO` in both
profiles. With each
Blob leaf replaced by `null` at its own slot, an input of `MBO` is an
input of `MO` of LLP 0156 B35 when `x = 0`, and of `MXO` of LLP 0157
B18 when `x ≥ 1`.

**Inputs.** An input of `MBT` is an input of `MBO` with valid native
Dates added under these conditions:

1. **Placement.** The Dates of handle `h` follow input item 1 of the
   class that matches its Blob placement: LLP 0126 B10, read for `gh`,
   for none, B15 for the yields, and B17 for the yields and the return.
   So each Date is the value of an own field of a
   record, or the element at an own index of a dense array, and that
   record or array is a node of the tree of an item of some `gh`, or of
   the tree of `rh` when `h` has no Blob leaf or has the placement of
   B17 and `rh` is a record. No Date is a whole item, a whole return,
   `R`, a field of `R`, an iterable, a generator or a node of the
   ordinary part. A handle with the placement of B15 has no Date in
   its return.
2. **Date premises.** The premises of
   [LLP 0159](0159-flight-blob-root-fields.explainer.md) B26, as
   LLP 0126 B10 input item 2 states them. Each Date is held by its one
   slot only. It is disjoint from `R`, every iterable, every generator,
   every node of the ordinary part, every other Date, every Blob leaf,
   every window view of B1 item 5 and every other node of every outcome
   of every handle.
3. **Base.** With each Date replaced by `null` at its own slot, the
   input is an input of `MBO` with the same fields, reader counts, Blob
   leaves, windows, outcomes and call program. DS of LLP 0159 B26 is
   needed only for a claim that compares the bytes of a Date text.
4. **Profiles.** The ledger-off profile of LLP 0134, and the pinned
   build with the flag on and the premise of B1 item 7.

B19 adds no other premise.

*One-field runs.* For handle `h`, take the root with the one field
`fh` and the outcomes, Blob leaves, windows and Dates of `h`. For a
single-shot field it is an input of `SUT` of LLP 0126 B10 with no Blob
leaf, of `MB1YT` of B15 with the placement of B15, and of `MB1YUT` of
B17 with the placement of B17. For an `X` field with `Nh ≥ 1` it is an
input of `MX1T` of LLP 0130 B16, `MB1XYT` or `MB1XYUT` of B18, and
with `Nh = 0` of `MX1T0`, `MB1XYT0` or `MB1XYUT0`. B19 uses these
classes only as lemmas for the steps inside one handle. With each Blob
leaf replaced by `null`, an input of `MBT` is an input of `MT` of
LLP 0156 B35 when `x = 0`, and of `MXT` of LLP 0157 B18 when `x ≥ 1`.

**Server.**

1. **Frames.** The writers are those of B3 with `k` chains: the root
   job, the item jobs and the done job of each handle, the read steps
   of each leaf, the work batches and the flushes. Each job runs to its
   end with no other job inside it, and a batch never runs inside an
   iterator job (B3, LLP 0156 B2). The root job makes no Date step and
   no Blob step. At each field it takes the async route and visits no
   outcome (LLP 0156 B35, "Item 3 of B10 with Date slots", and B18
   server item 1 for an `X` field), and the ordinary part holds no Date
   and no Blob (base item 2). So, as in B17 server item 1, a Date step
   runs only in the stream frame of an item job of its own handle,
   which `tryStreamTask` opens, or in the retry frame of the outline
   `uh` of its own handle, which the done job of `h` opens before it
   queues `Ch`. No two of these frames nest or interleave, also across
   handles.
2. **State across handles.** For each location that a Date step or a
   Blob step of handle `h` writes, no step of another handle, of the
   root job or of the retry of another leaf reads a value that differs
   from the base:
   - **`serializedSize`.** Each stream frame and each retry frame
     saves the counter at its start and restores it at its end
     (lines 7885–7889 of
     `Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`,
     lines 7746 and 7868 of
     `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
     Its only reads are the limit tests of the element and lazy arms
     (lines 4811 and 4894 of
     `Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`),
     which no walk of the class reaches. So the charge of a Date stays
     in its frame, and each job of each handle starts with the value of
     the base.
   - **`task.model`.** Each call of `serializeAsyncIterable` makes its
     own stream task (line 2006 of
     `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
     The item jobs of `h` write only the model of the stream task of
     `h` (line 2072 of that source), and each visit writes the model
     of the task of its own walk
     (`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`).
     Each `uh` and each Blob task is its own task object. The reached
     reads of B15 server item 4 read the model of the stream task of
     `h` only in its stream step, and the model of `uh` or of a Blob
     task only at its own retry start. The setup of each handle reads
     the scratch model of the root task once, in the root job, before
     every item job of every handle (line 2008 of that source). So no
     step reads a scratch value that a step of another handle wrote.
   - **`modelRoot`.** A Date step reads and writes no `modelRoot`. Each
     retry of a `uh` and each Blob retry set it before each of their
     two passes (lines 7754 and 7778 of
     `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
     `tryStreamTask` does not set it, and a walk reads it only after a
     dedupe hit
     (`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
     No item walk has a hit (B4 item 2). So each pass reads only the
     value that it set, and no job of `h` reads a value that a job of
     another handle left.
   - **The dedupe map.** The keys are `R`, the nodes of the ordinary
     part, each `Ih` of an `X` field and each `gh` of a single-shot
     field, the root of each outlined `rh` and its path entries, and
     the task arrays and windows of the Blob leaves (B4 item 2,
     LLP 0157 B18 server item 2). A Date gets no lookup and no entry.
     By base item 2, B1 items 4 and 5, LLP 0157 B1 item 3 and input
     item 2, the keys of different handles, of the ordinary part and of
     different leaves are disjoint. So no walk of `h` meets a key that
     a walk of another handle or of the root job wrote.
   - **`currentUnit` and the async store.** A Date step reads neither.
     `retryTask` sets `currentUnit` to the ledger unit of its task and
     restores it in a `finally` (lines 7720–7724 of
     `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
     The first pass does the same with the root unit
     (`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`),
     and `tryStreamTask` does not change it. So each job of each handle
     starts with `currentUnit` `null`, as in the base. With the flag
     off it stays `null` in every job (B18 server item 2).
   - **Counters, task sets and the pinged list.** A Date step touches
     none of them (B15 server item 2).
3. **IDs.** Each job and each retry takes its IDs from the one counter
   in its own synchronous order (B5). A Date takes none. So each job of
   each handle and each Blob retry takes the IDs of the base, relative
   to the counter at its start. The proposed LLP 0156 B3 transfer would give distinct IDs across
   handles under each admitted order of jobs and retries.
   `AB` of B5 sums over the leaves of all handles, and a Date adds no
   term. B19 does not claim that a run and a run of its base have the
   same order or the same absolute IDs.
4. **Ledger units.** With the flag on, the creator of the ledger unit
   of each Blob task of an item of `h` is `currentUnitForRequest` in
   that item job. The creator of the ledger unit of `uh` is the same
   read in the done job of `h`, and the creator of the ledger unit of
   each Blob task of `rh` is the ledger unit of `uh` (B9 item 1, B16
   server items 1 and 4). Each stream task is made in the root job, so
   its creator is the root unit (B18 server item 2). By item 2 no Date
   step changes a value that these reads see, and no job starts with a
   unit that a job of another handle set. So each creator is that of
   the base. With the flag off no task has a ledger unit
   (`Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`).
5. **Batches.** Each done step of a read pings its own task
   (`Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`).
   A Date adds no ping. The ordinary part has no Promise, so a batch
   holds only Blob tasks, of items and returns of any handles, in ping
   order (B3 item 4). Each retry runs in the frame of the ledger unit
   of its own task, renders only its own array and pushes its whole
   input block (O1). It reads no Date, no outcome node and no state of
   a handle. So for the same ping order a batch pushes the rows of the
   base.
6. **Debt and close.** At each job boundary `pendingChunks` is the sum
   of the terms of B5: the units of the queued rows that no flush has
   written, one for each handle whose `Ch` is not yet queued, and one
   for each Blob task of any handle that has not been retried. There is
   no Promise term. A Date adds no term. So the response closes only at
   a flush end with zero units, after every `Ch` is queued, every Blob
   task of every handle is retried and every row is written, also when
   input blocks of several handles follow their `Ch`. The cache signal
   reaches no Blob listener (B5). The lifetime pending count is that of
   the base.
7. **Order.** O1–O4 of B3 are proposed with `k` chains. Inside each handle the
   order is O3 for a handle with no Blob leaf, and that of B15 server
   item 7 or B17 server item 7 otherwise. No order
   between blocks of different handles, or between an input block and
   a block of another handle, follows from the source, and a Date adds
   no order fact.
8. **Ledgers.** With the flag on, B9 is proposed for `MBO`, with B13 for each
   `ph ≥ 2` and the three `X` steps of LLP 0157 B8 for each `X` field.
   The only dedupe hits are `R` at its root, each outlined `rh` at its
   own outline root in both passes and each Blob retry at its own
   array. The ordinary part has no alias, so it adds no hit (LLP 0156
   B35, "Ledgers"). Each hit takes the branch of the current root and
   calls no `recordUnitReference` (lines 5039–5050 of
   `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   A Date step reads no unit, writes no ledger field and makes no
   lookup, and `$D` is not the ledger case `$y`. Preserving `J1`–`J6` of
   LLP 0156 B12 after each step is the proposed ledger obligation. The flag adds no ID, pending
   unit, row or wait, and the client gets the word of the ledger-off
   build.
9. **Counts, bytes and cuts.** Against the base, the counts of IDs,
   pending units, rows by role and owner, import rows and dependencies
   are the same. The row texts, their lengths, the flush cuts, the Node
   staging, the points of a false write and the absolute IDs are not
   claimed to be those of the base (B15 server item 8, B16 server
   item 8).

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–9 do not depend on any `Nh`, also for `Nh = 0`.

**Production client.**

1. **Controllers and chunks.** Each start row calls
   `startAsyncIterable`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`),
   which makes its own buffer, latch and write index (lines 4102–4104
   of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   A cell of one buffer is made only by its controller or by a reader
   of that handle (lines 4108, 4137, 4158 and 4217 of that source). The
   rows at each `uh`, at each `b` and `bj` and at the definitions route
   by ID to the chunk map (B6), and all IDs are distinct (server
   item 3). Each `b` and each `bj` is named only by the one marker of
   its leaf, and `uh` only by the text of `Ch`. So no cell, fast-path
   chunk, outline, Blob chunk or result object is shared across
   handles.
2. **Scoped definition edges.** Each definition of the word is reserved
   by one call in one walk, which returns its by-value ID once, at the
   slot that it renders: a long text, also the type of a Blob
   (`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`),
   or a native binary leaf or a window
   (`Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`).
   A native binary leaf and a window are fresh keys, so no later walk
   hits them (server item 2). So each definition ID occurs in exactly
   one model row: the root model for a definition of the ordinary part,
   an item row or the row at `uh` of the handle whose walk made it, or
   the model at the `b` or `bj` of its leaf. Each definition edge stays
   in the scope of the walk that made it, and no definition is shared
   by two scopes.
3. **Local rank.** The edges are the edges of the root of LLP 0156 B10
   and LLP 0134 B8, and inside each handle the edges of B6 and of B17
   client item 2. Case `D` adds no edge, and readers add none (B18
   client item 8). With rank the length of the longest path, a
   definition has rank zero, each `b` and each `bj` rank at most one,
   and an item cell with no `$B` rank at most one, because its outlined
   long text and native binary leaves give it edges to definitions. An
   item cell with `$B` and each `uh` have rank at most two, and each
   terminal cell rank at most three. Each edge goes to a lower rank, so
   the graph is acyclic. By items 1 and 2, no edge goes from a chunk or
   cell of one handle to a chunk or cell of another handle or to a
   definition of the root, and the root has no edge to a cell, a `uh`,
   a `b` or a `bj` (B6). So the sets that the cells of different
   handles reach are disjoint, and a Blob or a Date changes only the
   readiness of the cells of its own handle. As in B6, the ready prefix
   of each handle stops at its first cell that is not granted.
4. **One parse per chunk.** Each item cell, each terminal cell and each
   `uh` is parsed at most once, also when it blocks (LLP 0130 B16,
   "Client: one parse per chunk", B15 client item 3, B18 client
   item 3). The parse of a cell of `h` reaches only chunks of `h` and
   definitions of its scope (items 1–2).
5. **Blocked chunks across handles.** Each parse starts with no
   handler
   (`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`)
   and restores the handler of the outer step at its end (line 1354 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   `waitForReference` adds a dependency only to the handler of the
   parse that runs it, and its reference listens only on the one chunk
   that it waits on (lines 2358–2370 and 2384–2393 of
   `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
   The row at a missing `b` or `bj` wakes only the reference of its own
   marker. `fulfillReference` writes only the slot of that reference
   and removes one dependency from its handler (lines 2221 and 2273 of
   `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`),
   and `initializeChunkIfUnblocked` acts only on the chunk of that
   handler
   (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
   So a blocked chunk of `h` and a blocked chunk of another handle have
   different handlers and wait on different chunks, and the wake of one
   changes no cell, handler, slot or Date of the other. Inside a handle
   with Blob leaves the release is that of B17 client item 4 for a
   single-shot handle and of B18 client items 4, 5 and 7 for an `X`
   handle. Inside a handle with no Blob leaf the parse and Date facts
   are those of LLP 0126 B10 client items 2 and 4 for a single-shot
   handle and of LLP 0130 B16 for an `X` handle.
6. **Reentrant calls across handles.** A callback of a reader of `h`
   runs in a fill of the controller of `h`, in its `close`, in the
   dispatch of a row at a `b` or `bj` of `h`, or in a call of the
   program. It can call the factory, `next()` or `then` on any reader
   of any handle `h'`. For `h' ≠ h`:
   - **The other controller is at a step boundary.** Row dispatch is
     not reentrant, and a fill or a `close` of `h` runs in the dispatch
     of a row of `h` (B6 case 2). So no fill or `close` of `h'` is
     active. The call follows the open lemma of LLP 0157 B4 before the
     latch of `h'` and the closed lemma after it, as LLP 0156 B6
     ("Cross-handle calls") states for a single-shot reader.
   - **The wake is outside every parse of `h`.** A fill parses a cell
     before it wakes the list (lines 1038–1040 of
     `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
     `fulfillReference` writes the slot and removes the dependency
     before it calls `initializeChunkIfUnblocked` (line 2273), and
     `initializeBlockedChunk` sets the cell to `INITIALIZED` with the
     recorded object before it calls `wakeChunk` (lines 2022–2032 of
     `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
     So when a callback runs, the parse and the release of the cell of
     `h` are complete.
   - **A nested parse of `h'`.** A nested `then` on a recipe cell of
     `h'` parses it inside the callback, with its own handler, and
     restores the outer handler at its end (item 5). It writes only that
     cell, its own handler and the chunks that its markers name, which
     are chunks of `h'` (items 1–2). It reads no field of the controller
     of `h`. A nested `then` on a blocked cell of `h'` appends its
     callback, which the release of that cell calls.

   The proposed cross-handle transfer uses these cases to preserve the
   designated cells, handlers, slots, Dates and Blobs of `h`, and to
   give its listeners the same object. For `h' = h` the calls are those of
   B18 client item 6, and for a single-shot handle those of LLP 0156 B6.
7. **Close, EOF and strong references.** The server closes only after
   every row of every handle (server item 6). So under the complete
   FIFO delivery of B8, EOF comes after every row, also after input
   blocks of several handles that follow their `Ch`. At EOF
   `reportGlobalError` runs the ledger step and then walks the chunk
   map (lines 1572–1577 of
   `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`).
   The ledger step is inert, as B18 client item 9 shows: the word of
   `MBT` has no ledger row and no `$y` (B9 item 6). In the chunk map,
   each stream chunk of each handle is initialized with its controller
   as `reason` (line 985 of
   `Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`,
   line 3970 of
   `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`).
   `settleChunkOnClose` calls its `error`, which returns at once,
   because `Ch` has set the latch (line 4183 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   This holds also for an `X` handle with no reader. Under this
   delivery the proposed extension requires every chunk and cell to be
   unblocked at EOF. A parse waits only
   on a chunk that is pending or blocked (lines 2836–2839 of
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`),
   and that chunk has a lower rank (item 3). A pending chunk with
   listeners is parsed when its row arrives, and its listeners are
   woken (lines 1034–1041 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   A blocked chunk is released and wakes its listeners when its last
   dependency is removed (item 5). Under complete delivery, every row arrives before EOF. The
   candidate rank argument uses that premise to target removal of
   each parse dependency before EOF. No other chunk is pending, weak pending or initialized
   with a `reason` that is not `null`: each `uh`, `b` and `bj` and the
   root chunk is resolved or initialized with a `null` reason, and
   each definition has a `null` reason (B17 client item 5). So
   `settleChunkOnClose` acts on no other chunk (lines 1548, 1553 and
   1557 of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   No cell is in the chunk map (item 1). So EOF changes no chunk, no
   cell and no Date. A factory call, a `next()`
   or a `then` after EOF uses the retained cells under the closed lemma
   (LLP 0157 B6, LLP 0156 B6). A cell that a reader parsed gives its
   stored object. A recipe cell, and the nested parse of its `uh`,
   find each `b` and each `bj` in the chunk map, because `getChunk`
   makes an error chunk only for an ID with no chunk (lines 1968–1983
   of
   `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   So that parse makes each Blob with no dependency and each Date in
   the same parse. In production the response is held strongly, and no
   client call deletes an entry of its chunk map (lines 473 and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`,
   LLP 0156 B39 client item 5).
8. **Sites and identity.** The Date sites and the Blob sites are the
   quadruples `(h, ρ, k, q)`, where reader `ρ` of handle `h` makes call
   `k ≤ th` and `q` is the path of a Date slot or of a Blob leaf in the
   outcome of ordinal `k`: item `k` for `k ≤ nh` and `rh` for
   `k = th`. For a single-shot handle `ρ` is its one reader.
   1. **Same handle, ordinal and path.** For an `X` handle the sites
      `(h, ρ, k, q)` and `(h, ρ', k, q)` get their value from one parse
      of cell `k - 1`, and for `k = th` from one parse of `uh`, also
      for a reader that is made or served after `C` or EOF (B18 client
      item 10, and LLP 0130 B16 item 1 with no Blob leaf). A
      single-shot site has one call (B15 client item 6, B16 client
      item 7, B17 client item 6, and LLP 0126 B10 client item 4 with no
      Blob leaf).
   2. **Different ordinals or paths of one handle.** Different objects
      (B15 client item 6, B16 client item 7, B17 client item 6, B18
      client item 10, and with no Blob leaf LLP 0126 B10 client item 4
      and LLP 0130 B16 item 2).
   3. **Different handles.** The cells, the `uh` and the chunks `b` and
      `bj` of different handles are different chunks (item 1). So
      their values come from different parses or fills, at different
      `new Date` and `createBlob` steps, and are different objects.
   4. **No site past `th`.** A surplus result holds no Date and no Blob
      (LLP 0157 B5, B16 client item 7).

   Each Date is singly held, and each Blob occurs once (input item 2,
   B1 item 4). The proposed identity correspondence compares client aliasing with authored aliasing for Dates and Blobs. Each client Date is different from each client Blob,
   from the authored Date and from every other decoded node. The proposed correspondence would preserve the relation across schedules. Equal epochs are not an
   alias test. By the language facts of LLP 0159 B26 each client Date
   has the authored time value, with no DS.
9. **Zero readers and cells that no call demands.** An `X` handle with
   `Nh = 0` has no factory call. So no cell of `h` is reserved,
   returned, subscribed or parsed, and `uh` is not parsed. No callback
   of another handle reaches a cell of `h`, because only a reader of
   `h` returns one (item 1). `createBlob` and case `D` run only in a
   parse of a cell, of a `uh` or of a `b` that a marker reaches, or in
   the fill of a reference that such a parse added. So no client Date
   and no client Blob of `h` is made. The chunks at `uh`, at each `b`
   and at each `bj` of `h` stay recipes, and EOF changes none of them
   (item 7). For every handle, B19 makes no claim for a cell that no
   call takes, for its `b`, or for `uh` and its `bj` when no reader
   makes call `th`. Such a cell can stay a recipe that no step parses,
   and B19 does not count it as observed.
10. **Observation, agreement and liveness.** The observation of B7 for
    `MBO`, which is that of LLP 0157 B5 with each Blob leaf as a native
    Blob, is extended at each Date site by a native Date of the client
    realm with the authored time value, at the same own key or index.
    The proposed comparison would align completed runs on that observation, using B7 for the base, and by preserving the identity relation proposed in item 8. The liveness
    obligation uses B8 under service of each reader’s demand. A Date adds no step
    that needs service, and EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 for
each handle with `ph ≥ 2`, concern `MBT` in the ledger-off profile of
LLP 0134 and in the pinned build with the flag on and no authored
ledger use. The steps inside a handle with Blob leaves are those of
B15–B18, and inside a handle with no Blob leaf those of LLP 0126 B10
and LLP 0130 B16. Server items 1–8 show that the frames of different handles and of the root
share no value that a Date step or a Blob step writes. The observation
is extended by Date kind and epoch at each site, with the partition of
client item 8. An `X` handle with no reader has no site. Against the
base, the counts of IDs, pending units, rows, import rows and
dependencies are the same. The row texts, the bytes, the flush cuts and
the absolute IDs can differ. No new outcome shape and no ruling.

**Limits.**

- **One iterator field.** B15–B18 give `MB1` with Dates. `MB1+` with
  Dates is not in B19, which keeps `k ≥ 2`. B20 gives the separate
  class `MB1+T`: one field beside a nonempty ordinary part of the form
  of base item 2.
- **An ordinary part beyond base item 2.** Promise fields, aliases and
  the other parts of `M` of LLP 0156 B10. Not in `MBT`. The first
  missing fact is the isolation of the outcome Dates and the Blob
  retries from the Promise retries and the alias hits of the ordinary
  part, which share the batches and the dedupe map, in the form of
  server items 2, 5 and 8. LLP 0156 B37 and LLP 0157 B20 give it only
  without outcome Blob leaves. B21 gives singly held valid Dates and
  registry symbols at ordinary field and index slots as the separate
  class `MBSDT`. B23 gives root fields that each hold a fresh unshared
  exact native Promise with a fresh tree as the separate class `MBTP`.
- **Other placements in one handle.** A Blob as the whole return, an
  array return, a Date as the whole return or as a whole item, and a
  return with no Blob leaf but with Dates beside item Blob leaves. Not
  in `MBT`, with the first missing facts of B16–B18.
- **Hints and root Blob fields.** Not in `MBT`. The first missing fact
  is the isolation of the outcome Dates and Blob leaves from the hint
  step or the root Blob work, in the form of server item 2. LLP 0156
  B14 gives hints for `MB` with no Date. LLP 0156 B37 and LLP 0157 B20
  give root Blob fields beside outcome Dates with no outcome Blob leaf.
- **Cells that no call demands.** No claim (client item 9).
- **Development.** B19 does not transfer `MBT` to a development
  profile.
- **Other placements and families.** As in LLP 0126 B10, LLP 0130 B16
  and LLP 0156 B35: Maps and Sets, shared and invalid Dates, aliases
  across outcomes, Ordinary Rejecting `X`, other iterables, failure,
  abort, malformed input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Byte claims.** The bytes of a Date text without DS, equal row
  bytes, equal flush cuts and the absolute IDs are not claimed.

### B20: Outcome Dates beside Blob leaves of one iterator field beside an ordinary part, `MB1+T`

Prose-only. B20 is a separate narrow claim for `MB1+` of B14. It does
not widen B1–B19, and it does not widen LLP 0126 B10,
[LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B35–B39
or [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B18–B22. It is a positive source explanation at the pin for every
finite number of readers, ordinary nodes, items, nodes, Blob leaves,
windows, Dates and calls. It reads committed source with `git show`.
It uses no build, probe, model or gate, and no model checks it. It
takes the steps inside the one handle from B15–B18, and for a handle
with no Blob leaf from LLP 0126 B10 and LLP 0130 B16. It takes steps
of the root and the ordinary part from LLP 0156 B38 (`ME1T`) and
LLP 0157 B21 (`MXE1T`, `MXE1T0`) only where their domains meet the
domain of B20. It derives again from the source each step where the
Dates or the Blob work of the handle meet the root job or the ordinary
part: the frames and their state, the IDs, the debt, the ledger units
and the batches, the definition edges and the local rank, the root
grant and the handlers of blocked chunks, EOF, and the Date and Blob
identity at each site. This is the first missing fact that the B19
limits named for `MB1+` with Dates.

**Base `MB1+O`.** An input of `MB1+` of B14 with these restrictions:

1. **Field.** `R` has one iterator field `f1`. It is a single-shot
   field of LLP 0156 B1 with its one reader, or an `X` field of
   LLP 0157 B1 with its iterable `I1` and a fixed finite number
   `N ≥ 0` of readers with the call program of LLP 0157 B1 item 5.
   `g1` is its generator, `n1` its number of items, `t1 = n1 + 1` and
   `r1` its return, which is not an array.
2. **Ordinary part.** The ordinary part is nonempty, and it satisfies
   items 1–2 of the inputs of LLP 0156 B27: LLP 0107 records, dense
   arrays, scalars, text and native binary leaves only, and no shared
   node. So it holds no Promise, Map, Set, Date, registry symbol, alias
   or Blob, and there is no Promise retry, no collection outline and
   no alias hit. B20 narrows the ordinary part of B14 to this subset.
   It does not treat the Promise retries, the sharing or the
   collection outlines of `M` of LLP 0156 B10 as independent of the
   Blob work (limits).
3. **Placement of the Blob leaves.** One of the placements of base
   item 3 of B19, read for the one handle: none, the yields (B15), or
   the yields and a record return (B17, which contains B16). So no
   Blob is the whole return, and `p1` is the number of Blob leaves of
   `r1`.
4. **Other premises.** Items 2–7 of B1 hold as B14 reads them. Each
   Blob occurs once in all outcomes (B1 item 4). No hint, and no root
   Blob field of [LLP 0159](0159-flight-blob-root-fields.explainer.md)
   B1.

*Base membership.* `MB1+O` is a subclass of `MB1+`, with the widening
of B13 when `p1 ≥ 2`. The proposed transfer to `MB1+O` uses B2–B9 and B13 in both
profiles (B14). The ordinary part is in the first family of item 2 of
`ME1` of LLP 0156 B38. With each Blob leaf replaced by `null` at its
own slot, an input of `MB1+O` is an input of `ME1` of LLP 0156 B38 for
a single-shot field and of `MXE1` of LLP 0157 B21 for an `X` field.

**Inputs.** An input of `MB1+T` is an input of `MB1+O` with valid
native Dates added under these conditions:

1. **Placement.** The Dates follow input item 1 of B19, read for the
   one handle: LLP 0126 B10 for no Blob leaf, B15 for the yields and
   B17 for the yields and the return. So each Date is the value of an
   own field of a record, or the element at an own index of a dense
   array, and that record or array is a node of the tree of an item of
   `g1`, or of the tree of `r1` when `r1` is a record and the handle
   has no Blob leaf or the placement of B17. No Date is a whole item,
   the whole return, `R`, a field of `R`, `I1`, `g1` or a node of the
   ordinary part. With the placement of B15 the return holds no Date.
2. **Date premises.** The premises of LLP 0159 B26, as LLP 0126 B10
   input item 2 states them. Each Date is held by its one slot only. It
   is disjoint from `R`, `I1`, `g1`, every node of the ordinary part,
   every other Date, every Blob leaf, every window view of B1 item 5 and
   every other node of every outcome.
3. **Base.** With each Date replaced by `null` at its own slot, the
   input is an input of `MB1+O` with the same ordinary part, reader
   count, Blob leaves, windows, outcomes and call program. DS of
   LLP 0159 B26 is needed only for a claim that compares the bytes of a
   Date text.
4. **Profiles.** The ledger-off profile of LLP 0134, and the pinned
   build with the flag on and the premise of B1 item 7.

B20 adds no other premise.

*Lemma runs.* B20 uses two runs as lemmas, each only for the steps
that it names.

- **The one-field run.** The root with the one field `f1` and the
  outcomes, Blob leaves, windows and Dates of `f1`. For a single-shot
  field it is an input of `SUT` of LLP 0126 B10 with no Blob leaf, of
  `MB1YT` of B15 with the placement of B15, and of `MB1YUT` of B17
  with the placement of B17. For an `X` field it is an input of `MX1T`
  of LLP 0130 B16, `MB1XYT` or `MB1XYUT` of B18 with `N ≥ 1`, and of
  `MX1T0`, `MB1XYT0` or `MB1XYUT0` with `N = 0`. B20 uses it for the
  steps inside the handle.
- **The no-Blob run.** The input with each Blob leaf replaced by
  `null` at its own slot. It is an input of `ME1T` of LLP 0156 B38 for
  a single-shot field, and of `MXE1T` (`N ≥ 1`) or `MXE1T0` (`N = 0`)
  of LLP 0157 B21 for an `X` field, with the ordinary part of base
  item 2. B20 uses it for the steps of the root and the ordinary part.

**Server.**

1. **Frames.** The writers are those of B3 with one chain: the root
   job, the item jobs and the done job of the handle, the read steps
   of each leaf, the work batches and the flushes. Each job runs to its
   end with no other job inside it, and a batch never runs inside an
   iterator job (B3, LLP 0156 B2). The root job walks `R` and the
   ordinary part. At `f1` it takes the async route and visits no
   outcome (LLP 0156 B38 server item 1, LLP 0157 B21 server item 1).
   The ordinary part has no Promise and no collection outline (base
   item 2), so no other job walks it, and the root job opens no other
   frame. It holds no Date and no Blob. So the root job makes no Date
   step and no Blob step. As in B19 server item 1, a Date step runs only
   in the stream frame of an item job, which `tryStreamTask` opens, or
   in the retry frame of the outline `u`, which the done job opens
   before it queues `C`. A Blob step runs only in these frames and in
   the read steps and retries of its own leaf (B2). No two of these
   frames nest or interleave, and each starts after the root job ends.
2. **State shared with the root job.** For each location that a Date
   step or a Blob step writes, no step of the root job reads it, and no
   step of the handle reads a value that the root job wrote, other than
   the values that it reads in the base:
   - **`serializedSize`.** The root job runs first, so no Date step
     precedes it. Each stream frame and each retry frame saves the
     counter at its start and restores it at its end (lines 7885–7889
     of
     `Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`,
     lines 7746 and 7868 of
     `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
     Its only reads are the limit tests of the element and lazy arms
     (lines 4811 and 4894 of
     `Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`).
     The ordinary part and the outcomes have no element and no lazy
     node, so no walk of the class reaches them.
   - **`task.model`.** The root job writes the scratch model of the
     root task only. The setup of the handle reads it once, in the root
     job (line 2008 of
     `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
     The item jobs write only the model of the stream task, and each
     visit writes the model of the task of its own walk
     (`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`).
     `u` and each Blob task are their own task objects. So no step reads
     a scratch value that a step of another task wrote.
   - **`modelRoot`.** A Date step reads and writes no `modelRoot`. The
     retry of `u` and each Blob retry set it before each of their two
     passes (lines 7754 and 7778 of
     `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
     A walk reads it only after a dedupe hit
     (`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
     The root walk has one hit, `R` at its root, because the ordinary
     part has no shared node (base item 2). No item walk has a hit
     (B4 item 2). So each pass reads only the value that it set.
   - **The dedupe map.** The keys are `R`, the records, arrays and
     native binary leaves of the ordinary part, `I1` of an `X` field or
     `g1` of a single-shot field, the root of `u` and its path
     entries, and the task arrays and windows of the Blob leaves (B4
     item 2, LLP 0157 B21 server item 2). A Date gets no lookup and no
     entry. By base item 2, the disjointness of LLP 0156 B10 item 3 in
     both directions, B1 items 4 and 5 and input item 2, the keys of
     the root job, of the outcome walks and of different leaves are
     disjoint. So no walk of the handle meets a key that the root job
     wrote, and the root job, which runs first, meets no key of the
     handle.
   - **`currentUnit` and the async store.** A Date step reads neither.
     The first pass sets `currentUnit` to the root unit and restores it
     in a `finally`
     (`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`),
     and `retryTask` does the same with the unit of its task (lines
     7720–7724 of
     `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
     `tryStreamTask` does not change it. So each job of the handle
     starts with `currentUnit` `null`, as in the base. With the flag
     off it stays `null` in every job.
   - **Counters, task sets and the pinged list.** A Date step touches
     none of them (B15 server item 2). The root job makes the stream
     task and no other task, because the ordinary part has no Promise
     and no outline (base item 2). A long text or a native binary leaf
     reserves a definition and makes no task (client item 2).
3. **IDs.** Each job and each retry takes its IDs from the one counter
   in its own synchronous order (B5). The root job reserves the stream
   ID and the definitions of the ordinary part, and it makes no Date or
   Blob step (item 1). A Date takes no ID. So the root job, each job
   of the handle and each Blob retry take the IDs of the base,
   relative to the counter at their start. The proposed LLP 0156 B3 transfer targets distinct IDs under each
   admitted order of jobs and retries. The bound
   is `AM` of LLP 0156 B10 item 2 with `k = 1` and the `X` cost of
   LLP 0157 B3 (B14 item 3), with the terms of `AB` of B5 for the
   leaves. A Date adds no term. B20 does not claim that a run and a run
   of its base have the same order or the same absolute IDs.
4. **Ledger units.** With the flag on, the creators are those of B19
   server item 4 with one handle: `currentUnitForRequest` in the item
   job for a Blob task of an item, the same read in the done job for
   `u`, the unit of `u` for a Blob task of `r1`, and the root unit for
   the stream task, which the root job makes. The ordinary part makes
   no task. By item 2 no Date step changes a value that these reads
   see, and no job of the handle starts with a unit that the root job
   set. So each creator is that of the base. With the flag off no task
   has a ledger unit
   (`Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`).
5. **Batches.** Each done step of a read pings its own task
   (`Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`).
   A Date adds no ping. The ordinary part has no Promise, so a batch
   holds only Blob tasks of the handle, in ping order (B3 item 4). Each
   retry runs in the frame of the ledger unit of its own task, renders
   only its own array and pushes its whole input block (O1). It reads
   no Date, no outcome node, no node of the ordinary part and no state
   of the root job. So for the same ping order a batch pushes the rows
   of the base.
6. **Debt and close.** At each job boundary `pendingChunks` is the sum
   of the terms of B5: the units of the queued rows that no flush has
   written, also the rows of the root job, one while `C` is not yet
   queued, and one for each Blob task that has not been retried. There
   is no Promise term. A Date adds no term. So the response closes
   only at a flush end with zero units, after `C` is queued, every Blob
   task is retried and every row, also every row of the root job, is
   written. The cache signal reaches no Blob listener (B5). The
   lifetime pending count is that of the base.
7. **Order.** O1–O4 of B3 are proposed with one chain. Inside the handle the
   order is O3 with no Blob leaf, and that of B15 server item 7 or B17
   server item 7 otherwise. The root job runs before every job of the
   handle and every batch (item 1), so it queues each of its rows
   before every row of the handle. A Date adds no order fact.
8. **Ledgers.** With the flag on, B9 is proposed for `MB1+O` (B14 item 6),
   with B13 when `p1 ≥ 2` and the three `X` steps of LLP 0157 B8 for an
   `X` field. The only dedupe hits are `R` at its root, `u` at its own
   outline root in both passes and each Blob retry at its own array.
   The ordinary part has no alias, so it adds no hit (base item 2).
   Each hit takes the branch of the current root and calls no
   `recordUnitReference` (lines 5039–5050 of
   `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   A Date step reads no unit, writes no ledger field and makes no
   lookup, and `$D` is not the ledger case `$y`. Preserving `J1`–`J6` of
   LLP 0156 B12 after each step is the proposed ledger obligation. The flag adds no ID, pending
   unit, row or wait, and the client gets the word of the ledger-off
   build.
9. **Counts, bytes and cuts.** Against the base, the counts of IDs,
   pending units, rows by role and owner, import rows and dependencies
   are the same. The row texts, their lengths, the flush cuts, the Node
   staging, the points of a false write and the absolute IDs are not
   claimed to be those of the base.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–9 do not depend on `N`, also for `N = 0`.

**Production client.**

1. **Controllers and chunks.** The start row calls
   `startAsyncIterable`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`),
   which makes one buffer, one latch and one write index (lines
   4102–4104 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   A cell is made only by the controller or by a reader of the handle
   (lines 4108, 4137, 4158 and 4217 of that source). The root row, the
   definitions and the rows at `u`, at each `b` and at each `bj` route
   by ID to the chunk map (B6), and all IDs are distinct (server
   item 3). Each `b` and each `bj` is named only by the one marker of
   its leaf, and `u` only by the text of `C`. The field `f1` of the
   root row holds the by-value ID of the stream task (line 2137 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   The ordinary part has no marker of a cell, of `u`, of a `b` or of a
   `bj` (B14 item 4), and no outcome has a reference to a chunk of the
   ordinary part (LLP 0156 B38 client item 1). So no cell, outline,
   Blob chunk or result object is shared with the root.
2. **Scoped definition edges.** The proposed scoped definition edges use B19 client item 2 with one
   handle. Each definition is reserved by one call in one walk, which
   returns its by-value ID once, at the slot that it renders
   (`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`).
   So each definition ID occurs in exactly one model row: the root
   model for a definition of the ordinary part, an item row or the row
   at `u` for a definition of an outcome walk, and the model at the `b`
   or `bj` of its leaf for its type and windows.
3. **Root waits and the ordinary-root grant.** By items 1–2 the parse
   of chunk 0 reaches only the definitions of the ordinary part and
   the stream chunk at `s1`. The start row makes that chunk
   initialized, with its controller as `reason` and no edge (line 985
   of
   `Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`).
   No item row, no row at `u`, `b` or `bj` and no Date is in that
   reach. So the dependencies of chunk 0 are those of the no-Blob run
   (LLP 0156 B38 client item 2, LLP 0157 B21 client item 2, LLP 0134
   B8), no row of the handle other than the start row can wake it, and
   the root is granted at the same step as in that run. The program
   gets the handle only from the root value, so a call of a reader
   comes only after the grant.
4. **Local rank.** The edges are those of the root of LLP 0134 B8 and,
   inside the handle, the edges of B6 and of B17 client item 2. Case
   `D` adds no edge, and readers add none (B18 client item 8). With
   rank the length of the longest path, a definition and the stream
   chunk have rank zero, chunk 0 rank at most one, each `b` and each
   `bj` rank at most one, an item cell with no `$B` rank at most one,
   an item cell with `$B` and `u` rank at most two, and the terminal
   cell rank at most three. Each edge goes to a lower rank, so the
   graph is acyclic. By items 1–3, no edge goes from a chunk or cell of
   the handle to chunk 0 or to a definition of the ordinary part, and
   chunk 0 has no edge to a cell, `u`, a `b` or a `bj`. So the set that
   chunk 0 reaches and the sets that the cells reach are disjoint. A
   Blob or a Date changes only the readiness of the cells of the
   handle, and the readiness of chunk 0 is that of the base. As in B6,
   the ready prefix stops at the first cell that is not granted.
5. **One parse per chunk.** Each item cell, the terminal cell and `u`
   are parsed at most once, also when they block (LLP 0130 B16,
   "Client: one parse per chunk", LLP 0126 B10 client item 2, B15
   client item 3, B18 client item 3). The count depends only on the
   status of the chunk, and no step of the root changes the status of
   a cell (LLP 0156 B38 client item 3). The proposed parse-count transfer includes demand from a listener
   of chunk 0. The parse of a cell reaches only
   chunks of the handle and definitions of its scope (items 1–2).
6. **Independent wakes.** Each parse starts with no handler
   (`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`)
   and restores the handler of the outer step at its end (line 1354 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   `waitForReference` adds a dependency only to the handler of the
   parse that runs it, and its reference listens only on the one chunk
   that it waits on (lines 2358–2370 and 2384–2393 of
   `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
   `fulfillReference` writes only the slot of that reference and
   removes one dependency from its handler (lines 2221 and 2273 of
   `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`),
   and `initializeChunkIfUnblocked` acts only on the chunk of that
   handler
   (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
   By items 1–4, a dependency of chunk 0 waits on a definition of the
   ordinary part or on the stream chunk, and a dependency of a cell or
   of `u` waits on a chunk of the handle or a definition of its scope.
   So the row at a `b` or a `bj` wakes only the reference of its own
   marker, and a row of the root job wakes only references of the parse
   of chunk 0. A blocked chunk 0 and a blocked chunk of the handle have
   different handlers and wait on different chunks, and the wake of one
   changes no cell, handler, slot or Date of the other. Inside a handle
   with Blob leaves the release is that of B17 client item 4 for a
   single-shot field and of B18 client items 4, 5 and 7 for an `X`
   field. With no Blob leaf the parse and Date facts are those of
   LLP 0126 B10 client items 2 and 4 and of LLP 0130 B16.
7. **Program calls.** A listener of chunk 0 and a callback of a reader
   are functions of the program. A call to the handle from either of
   them is a call of the program, under the lemmas of B15–B18 for the
   one handle, of LLP 0156 B6 for a single-shot reader and of
   LLP 0157 B4 for an `X` reader. The grant runs in the dispatch of
   row 0 when the program subscribed before it, and otherwise inline
   in the first `then` of the program on the recipe of chunk 0 (lines
   334–335 and 366–371 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   Before the grant the program has no handle and no callback on a
   chunk other than chunk 0, so that `then` runs outside every row
   dispatch. Row dispatch is not reentrant. So at the grant no fill or
   `close` of the controller is active (B6 case 2). A read of the root
   value in a callback reads the initialized chunk 0 and its decoded
   ordinary part. It parses no cell, and it changes no designated
   cell, handler, slot, client Date or client Blob of the handle. The
   root has no controller and no cell, so the cross-handle cases of
   B19 client item 6 are vacuous.
8. **Close, EOF and strong references.** The server closes only after
   every row (server item 6). So under the complete FIFO delivery of
   B8, EOF comes after every row, also after the rows of the root job
   and the input blocks that follow `C`. At EOF `reportGlobalError`
   runs the ledger step and then walks the chunk map (lines 1572–1577
   of
   `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`).
   The ledger step is inert: the word has no ledger row and no `$y`
   (B9 item 6, B18 client item 9). The stream chunk is initialized with
   its controller as `reason` (line 985 of
   `Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`,
   line 3970 of
   `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`).
   `settleChunkOnClose` calls its `error`, which returns at once,
   because `C` has set the latch (line 4183 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   This holds also for an `X` field with no reader. Under this delivery, the proposed EOF extension would apply the
   rank argument of B19 client item 7 with the ranks of item 4 to
   leave no chunk or cell blocked. Chunk 0, each
   definition of the ordinary part and of the handle, `u`, each `b`
   and each `bj` is resolved or initialized with a `null` reason (B17
   client item 5). So `settleChunkOnClose` acts on no other chunk
   (lines 1548, 1553 and 1557 of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   No cell is in the chunk map (item 1). So EOF changes no chunk, no
   cell and no Date, and the decoded root and ordinary part are those
   that the grant gave. A factory call, a `next()` or a `then` after
   EOF uses the retained cells under the closed lemma (LLP 0157 B6,
   LLP 0156 B6). A recipe cell, and the nested parse of `u`, find each
   `b` and each `bj` in the chunk map, because `getChunk` makes an
   error chunk only for an ID with no chunk (lines 1968–1983 of
   `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   So that parse makes each Blob with no dependency and each Date in
   the same parse. In production the response is held strongly, and no
   client call deletes an entry of its chunk map (lines 473 and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`,
   LLP 0156 B38 client item 6).
9. **Sites and identity.** The Date sites and the Blob sites are the
   triples `(ρ, m, q)`, where reader `ρ` makes call `m ≤ t1` and `q` is
   the path of a Date slot or of a Blob leaf in the outcome of ordinal
   `m`: item `m` for `m ≤ n1` and `r1` for `m = t1`. For a single-shot
   field `ρ` is its one reader. Readers are distinct only for an `X`
   field.
   1. **Same ordinal and path.** For an `X` field the sites `(ρ, m, q)`
      and `(ρ', m, q)` get their value from one parse of cell `m - 1`,
      and for `m = t1` from one parse of `u`, also for a reader that is
      made or served after `C` or EOF (B18 client item 10, and
      LLP 0130 B16 item 1 with no Blob leaf). A single-shot site has
      one call (B15 client item 6, B16 client item 7, B17 client
      item 6, and LLP 0126 B10 client item 4 with no Blob leaf).
   2. **Different ordinals or paths.** Different objects (B15 client
      item 6, B16 client item 7, B17 client item 6, B18 client item 10,
      and with no Blob leaf LLP 0126 B10 client item 4 and LLP 0130 B16
      item 2).
   3. **The root and the ordinary part.** The ordinary part has no Date
      and no Blob (base item 2). So the parse of chunk 0 makes no
      client Date and no client Blob. The client Dates and Blobs of the
      sites are made by parses of cells, of `u` and of the chunks `b`
      and `bj` (item 1), so each is different from every decoded node
      of the root and of the ordinary part.
   4. **No site past `t1`.** A surplus result holds no Date and no Blob
      (LLP 0157 B5, B16 client item 7).

   Each Date is singly held, and each Blob occurs once (input item 2,
   B1 item 4). The proposed identity correspondence compares client aliasing with authored aliasing for Dates and Blobs. Each client Date is different from each client Blob,
   from the authored Date and from every other decoded node. The proposed correspondence would preserve the relation across schedules. Equal epochs are not an
   alias test. By the language facts of LLP 0159 B26 each client Date
   has the authored time value, with no DS.
10. **Zero readers and cells that no call demands.** An `X` field with
    `N = 0` has no factory call. So no cell is reserved, returned,
    subscribed or parsed, and `u` is not parsed (LLP 0157 B21 client
    item 4). A listener of chunk 0 gets no cell, because only a reader
    returns one (item 1). `createBlob` and case `D` run only in a parse
    of a cell, of `u` or of a `b` that a marker reaches, or in the fill
    of a reference that such a parse added. So no client Date and no
    client Blob is made. The chunks at `u`, at each `b` and at each
    `bj` stay recipes, and EOF changes none of them (item 8). The
    observation of the root and the ordinary part reads chunk 0 and
    its definitions, not a cell (item 3). For every reader count, B20
    makes no claim for a cell that no call takes, for its `b`, or for
    `u` and its `bj` when no reader makes call `t1`. Such a cell can
    stay a recipe that no step parses, and B20 does not count it as
    observed.
11. **Observation, agreement and liveness.** The observation of B7 for
    `MB1+O`, which B14 gives as the outcomes of LLP 0128 B4–B5 or
    LLP 0157 B4–B5 for the handle and the observation of LLP 0156 B10
    for the ordinary part, is extended at each Date site by a native
    Date of the client realm with the authored time value, at the same
    own key or index. The proposed comparison would align completed runs on that observation, using B14 for the base,
    and by preserving the identity relation proposed in item 9. The
    liveness obligation uses B8 under service of each reader’s demand. A Date adds
    no step that needs service, and EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 when
`p1 ≥ 2`, concern `MB1+T` in the ledger-off profile of LLP 0134 and
in the pinned build with the flag on and no authored ledger use. The
steps inside the handle are those of B15–B18, or with no Blob leaf
those of LLP 0126 B10 and LLP 0130 B16. Server items 1–8 show that the
root job, which walks the ordinary part, shares no value that a Date
step or a Blob step writes. Client items 1–7 show that the root grant
and the waits of chunk 0 are those of the no-Blob run and independent
of the waits of the handle. The observation is extended by Date kind
and epoch at each site, with the partition of client item 9. An `X`
field with no reader has no site. Against the base, the counts of IDs,
pending units, rows, import rows and dependencies are the same. The
row texts, the bytes, the flush cuts and the absolute IDs can differ.
No new outcome shape and no ruling.

**Limits.**

- **An empty ordinary part.** That is `MB1` with Dates, which B15–B18
  give. It is not in `MB1+T`, which needs a nonempty ordinary part.
- **Several iterator fields.** B19 gives `MBT`. Not in `MB1+T`.
- **Promise fields.** Not in `MB1+T`. The first missing fact is the
  isolation of the outcome Dates and the Blob retries from the Promise
  retries, which share the batches, the pinged list, the debt and the
  creators of the ledger units, in the form of server items 2, 4, 5
  and 6, and the independence of the waits of a Promise chunk from the
  rows at a `b` or `bj`, in the form of client item 6. LLP 0156 B38
  and LLP 0157 B21 give the Promise retries only without outcome Blob
  leaves. B22 gives fresh unshared exact native Promises at root fields
  that fulfill with fresh disjoint records or dense arrays of the
  LLP 0107 domain as the separate class `MB1+TP`. Other Promise fields
  stay open with the first missing facts of the limits of B22.
- **Shared nodes and aliases in the ordinary part.** Not in `MB1+T`.
  The first missing fact is the isolation of the alias hits, which
  read `modelRoot` and can call `recordUnitReference`, from the Blob
  retries and the retry of `u`, in the form of server items 2 and 8.
- **Collection outlines.** Maps and Sets of LLP 0117 in the ordinary
  part. Not in `MB1+T`. The first missing fact is the check of the
  outline frames, which write `modelRoot` and take IDs in the root
  job, in the form of server items 1–3, and of the list chunks in the
  rank of client item 4.
- **Ordinary Dates and registry symbols.** Not in `MB1+T`. B21 gives
  singly held valid Dates and registry symbols other than the element
  sentinel, at ordinary field and index slots, as the separate class
  `MB1+SDT`. Shared ordinary Dates stay open with the first missing
  fact of the limits of B21.
- **Other placements in the handle.** A Blob as the whole return, an
  array return, a Date as the whole return or as a whole item, and a
  return with no Blob leaf but with Dates beside item Blob leaves. Not
  in `MB1+T`, with the first missing facts of B16–B18.
- **Hints and root Blob fields.** Not in `MB1+T`. The first missing
  fact is the isolation of the outcome Dates and Blob leaves from the
  hint step or the root Blob work, in the form of server item 2.
  LLP 0156 B15 gives hints for `MB1+` with no Date. LLP 0156 B39 and
  LLP 0157 B22 give root Blob fields beside outcome Dates with no
  outcome Blob leaf.
- **Cells that no call demands.** No claim (client item 10).
- **Development.** B20 does not transfer `MB1+T` to a development
  profile.
- **Other placements and families.** As in B19.
- **Byte claims.** The bytes of a Date text without DS, equal row
  bytes, equal flush cuts and the absolute IDs are not claimed.

### B21: Ordinary Dates and registry symbols beside the outcome Dates and Blob leaves of `MBT` and `MB1+T`, `MBSDT` and `MB1+SDT`

Prose-only. B21 is a separate narrow claim for the inputs of `MBT` of
B19 and of `MB1+T` of B20 whose ordinary part also holds valid Dates
and registry symbols. It does not widen B1–B20, and it does not widen
LLP 0133, [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md)
B37–B38 or [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B20–B21. It is a positive source explanation at the pin for every
finite number of fields, readers, ordinary nodes, ordinary Dates,
symbol slots, keys, items, Blob leaves, windows, outcome Dates and
calls. It reads committed source with `git show`. It uses no build,
probe, model or gate, and no model checks it. It takes the steps
inside each handle, the Blob work and the outcome Dates from B19 for
`MBSDT` and from B20 for `MB1+SDT`. It derives again from the source
each step where an ordinary Date or a registry symbol meets them: the
root frame, the IDs, units and import rows of each key, the import
queue beside the regular queue, close and EOF, the waits of chunk 0
for each slot, the fill and the subscription of chunk 0, the grant,
the wakes of the symbol chunks and the Date identity by source slot.

**Inputs.** An input of `MBSDT` is an input of `MBT` of B19, and an
input of `MB1+SDT` is an input of `MB1+T` of B20, with valid native
Dates and registry symbols added to the ordinary part under these
conditions:

1. **Placement.** Each new value is the value of an own field of `R`
   other than an iterator field, the value of an own field of a record
   of the ordinary part, or the element at an own index of a dense
   array of the ordinary part. All other nodes of the ordinary part
   keep base item 2 of B19 or of B20: no Promise, Map, Set, Blob, alias
   or shared node. So a new value is not a Promise result, a
   collection member, a whole root, or a node or slot of an outcome, an
   iterable or a generator. The outcomes keep the placements of B19 or
   B20, so they hold no symbol.
2. **Ordinary Dates.** Each new Date is a valid native Date of the
   realm with the native `toJSON` and no added properties, as
   LLP 0156 B10 item 1 and LLP 0133 admit it. Each one is held by its
   one slot only. It is disjoint from `R`, every iterable, every
   generator, every other node of the ordinary part, every other Date,
   also every outcome Date, every Blob leaf, every window view of B1
   item 5 and every node of every outcome.
3. **Registry symbols.** Each new symbol is `Symbol.for(key)` for a
   string `key` other than `'react.transitional.element'`, which gives
   the element sentinel of the pin (LLP 0133, Boundary contract). Keys
   can repeat, so several slots can hold one symbol. A symbol is a
   primitive, so a repeat is not a shared node. Let `S` be the set of
   distinct keys. On the server `Symbol.for` and the `description`
   getter of `%Symbol.prototype%` are unmodified. On the client
   `Symbol.for` and string `slice` are unmodified.
4. **Bases.** Three runs are inputs of classes that are already
   described above:
   - **(a) The Blob run.** With each new Date and each new symbol
     replaced by `null` at its own slot, the input is an input of
     `MBT` or `MB1+T` with the same fields, reader counts, Blob leaves,
     windows, outcome Dates, outcomes and call program.
   - **(b) The no-Blob run.** With each Blob leaf replaced by `null` at
     its own slot, the input is an input of `MET` of LLP 0156 B37 when
     `k ≥ 2` and every field is single-shot, of `MXET` of LLP 0157 B20
     when `k ≥ 2` and some field is an `X` field, of `ME1T` of
     LLP 0156 B38 for one single-shot field, and of `MXE1T` (`N ≥ 1`)
     or `MXE1T0` (`N = 0`) of LLP 0157 B21 for one `X` field. The
     ordinary part of these classes is an ordinary part of `M` of
     LLP 0156 B10, which admits valid Dates and registry symbols other
     than the sentinel at ordinary field and index slots (LLP 0133).
   - **(c) The class with no outcome Date.** With each outcome Date
     replaced by `null` at its own slot, the input is an input of `MB`
     of B1 when `k ≥ 2` and of `MB1+` of B14 when `k = 1`, whose
     ordinary part is that of `M` of LLP 0156 B10. The proposed B2–B9
     correspondence includes both profiles and the B13 widening for
     each `ph ≥ 2`.

   DS of LLP 0159 B26 is needed only for a claim that compares the
   bytes of a Date text.
5. **Profiles.** The ledger-off profile of LLP 0134, and the pinned
   build with the flag on and the premise of B1 item 7. The profile of
   LLP 0156 B1 item 5 holds: no tee, no debug destination and no
   temporary references.

B21 adds no other premise. It keeps every guard of B19 and B20: no
Promise, Map, Set, alias or shared node in the ordinary part, no root
Blob field, no hint, no development step, no renderer lift and no
outcome placement other than those of B19 and B20.

B21 uses run (a) for the steps inside the handles, the Blob work and
the outcome Dates, run (b) for the decode of the ordinary Dates and
symbols (LLP 0133 B1–B4), and run (c) for B2–B9. It does not join
these runs as black boxes. The cases below explain the proposed correspondence where they meet.

**Server.**

1. **The root job.** The first pass retries the root task
   (lines 7905–7907 of
   `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`),
   and `retryTaskWithRequest` saves `serializedSize` at its start and
   restores it at its end (lines 7746 and 7868 of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   The walk of `R` visits each own slot of the ordinary part once,
   because the ordinary part has no shared node. At each iterator field
   it takes the async route and visits no outcome (B19 server item 1,
   B20 server item 1). No outcome walk, no retry of a `u` and no Blob
   retry reaches the ordinary part, and the ordinary part has no
   Promise and no outline. So the root walk is the only walk that
   visits a new Date or a symbol slot.
   - **A Date slot.** `resolveModel` calls the native `toJSON` (lines
     3572–3582 of
     `Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`).
     The string arm adds the length of the text to `serializedSize`
     and returns the `$D` marker (lines 5254–5261 of
     `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:4089@f732f2ad70f3`).
     It takes no ID, pending unit or row, makes no dedupe lookup or
     entry, and reads no `writtenSymbols`, `modelRoot` or unit.
   - **A symbol slot.** A symbol is not an object, so `resolveModel`
     calls no `toJSON` (line 3574 of the same source). The sentinel test is false by input
     item 3 (line 4756 of
     `Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`).
     The symbol branch reads `writtenSymbols`
     (`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`).
     At a later slot of a key it finds the ID and returns its by-value
     marker only (lines 5352–5354,
     `Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).
     At the first slot of a key the registry test passes by input
     item 3 (line 5359). The branch then adds one pending unit
     (line 5370), reserves one ID (line 5371), calls `emitSymbolChunk`
     and records the ID (line 5373). `emitSymbolChunk` encodes the row
     as the hex ID, a colon, the JSON string of `$S` and the key, and
     LF, and queues it with `queueImportRow`
     (`Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`).
     `queueImportRow` pushes the row on the import queue and calls
     `teeWireRow` (lines 5580–5583 of the same file), which writes
     nothing without a tee
     (`Source packages/react-server/src/ReactFlightServer.js:1000@f732f2ad70f3`).
     The branch reads no unit, calls no ledger code, adds nothing to
     `serializedSize`, makes no task and queues no regular row.

   So each distinct key costs exactly one ID, one pending unit and one
   import row, at its first slot in the order of the root walk, and a
   repeated slot costs none. The root row holds one by-value marker for
   each symbol slot and one `$D` marker for each Date slot.
2. **State shared with the handles and the Blob work.** For each
   location that a step of item 1 writes, no step of a handle, of a
   Blob read or of a Blob retry reads a value that differs from run (a):
   - **`serializedSize`.** The root frame restores it at its end
     (item 1). Its only reads are the limit tests of the element and
     lazy arms (B19 server item 2), which no walk of the class reaches.
   - **`writtenSymbols` and the import queue.** Only the symbol branch
     reads or writes `writtenSymbols`, and only the symbol branch
     pushes on the import queue. No walk of a handle, a `u` or a Blob
     retry reaches a symbol (input item 1), so none runs the branch.
     The flush reads the import queue (item 6).
   - **The counter and `pendingChunks`.** Items 3 and 5.
   - **The dedupe map, `modelRoot`, `task.model`, `currentUnit`, the
     task sets and the pinged list.** A Date step and a symbol step of
     item 1 write none of them, other than the scratch `task.model` of
     the root task in each visit, which B19 and B20 server item 2
     already treat.

   The root job ends before every job of every handle, because the
   first `next()` of each generator gives its result through a Promise
   reaction (LLP 0156 B2), and before every batch, because each Blob
   read starts in a job of a handle (B2, B3 item 1). So no root step
   reads a value that a step of a handle wrote. The steps of B19 and
   B20 server items 1–8 inside the handles are those of run (a).
3. **IDs and bound.** The root job reserves the ID of each key between
   its other reservations, in the order of the first slots. Each job of
   a handle and each Blob retry takes its IDs from the one counter in
   its own synchronous order, so they are those of run (a), relative to
   the counter at its start. The proposed LLP 0156 B3 transfer would give distinct IDs in each
   admitted order of jobs and retries. The bound is `AB`
   of B5, whose `AX` takes the term `|S|` from `AM` of LLP 0156 B10
   item 2, with one term for each distinct key. A Date adds no term.
   B21 does not claim the order or the absolute IDs of run (a).
4. **Ledgers.** With the flag on, the root job runs in the first pass
   with `currentUnit` set to the root unit
   (`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`).
   A Date step and a symbol step read no unit, call no
   `recordUnitReference` and write no ledger field (item 1). A hit in
   `writtenSymbols` calls no ledger code (LLP 0156 B12 item 4), and the
   first slot of a key calls none either (item 1). The root job makes
   no task for a Date or a symbol, so the creators of the ledger units
   are those of B19 or B20 server item 4. The proposed transfer to run (c) uses preservation of `J1`–`J6`
   from LLP 0156 B12 as the basis for B9. The flush of the
   flag-on build has a ledger loop between the hint loop and the
   regular loop, which returns early on a false write (lines 8078–8103
   of
   `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
   The ledger queue is empty (J2), so it writes nothing and does not
   return. So the flag adds no ID, pending unit, row or wait, and the
   client gets the word of the ledger-off build.
5. **Debt and close.** At each job boundary `pendingChunks` is the sum
   of B19 or B20 server item 6. An import row that no flush has written
   counts in the first term, the units of the queued rows. The import
   loop removes one unit for each row that it takes (line 8053 of
   `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
   The response closes only at a flush end with zero units
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
   So it closes only after every import row is written, also after
   every regular row, every `C` and every Blob retry. The lifetime
   pending count is that of run (a) plus `|S|`.
6. **The two queues.** The root job queues all `|S|` import rows, in
   the order of item 1, and the regular rows of run (a) in the same
   order. A Date or a symbol queues no regular row. Each flush runs the
   import loop first (lines 8050–8062), then the hint loop, the ledger
   loop of item 4 and the regular loop (lines 8148–8186). A false write
   in the import loop clears `request.destination` and keeps the local
   destination, so the regular loop of the same flush can still write
   (LLP 0133 B2, LLP 0135 B2). So B21 claims no order between an import
   row and a regular row. An import row can come before or after the
   root row, a start row, an item row, the row at a `u`, a `C` or an
   input block. B21 claims only FIFO inside each queue, the regular
   order of B19 or B20 server item 7, and that every import row
   precedes close (item 5). It uses no bound on the number of regular
   rows that precede an import row.
7. **Counts, bytes and cuts.** Against run (a), the request has `|S|`
   more IDs, pending units and import rows. The regular rows by role
   and owner are those of run (a). The text of the root row differs.
   The row texts, their lengths, the flush cuts, the Node staging, the
   points of a false write and the absolute IDs are not claimed. The
   dependencies are in client item 3, with no claim of equal counts.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–7 do not depend on the reader counts, also with no reader.

**Production client.**

1. **Symbol and Date chunks.** An import row has no tag, so it reaches
   `resolveModel` at its ID
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
   If the ID has no chunk, the row installs a recipe (lines 3746–3754).
   If a parse of chunk 0 has made the chunk, it is pending
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`),
   and `resolveModelChunk` makes it a recipe, parses it at once when it
   has listeners and wakes them (lines 1031–1040 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   Each symbol ID gets one row (server item 1), so lines 1019–1025,
   which give a second row at a resolved ID to a stream controller,
   never run for a symbol ID. The parse of the row gives case `S`,
   which returns `Symbol.for` of the key and reads no chunk
   (`Source packages/react-client/src/ReactFlightClient.js:3113@f732f2ad70f3`).
   Each symbol ID occurs only in the root row (server item 1), so only
   the parse of chunk 0 reads it. A `$D` of the root row is revived by
   case `D` in the parse of chunk 0, with no lookup, chunk, dependency
   or wait
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
2. **Reach and rank.** A symbol chunk has no edge, so it has rank zero.
   The parse of chunk 0 reaches the definitions of the ordinary part,
   the stream chunks and the symbol chunks, all of rank zero. So chunk
   0 has rank at most one, in the proposed extension of B19 client item 3 and B20 client item 4. No cell, `u`, `b` or `bj` has an edge to a
   symbol chunk, because no outcome holds a symbol and a Blob model
   holds none (input item 1, B2). So the reach of chunk 0 and the
   reaches of the cells stay disjoint.
3. **Waits of chunk 0, one for each slot.** Chunk 0 is parsed at most
   once: `initializeModelChunk` makes it `BLOCKED` before the parse
   (lines 1205–1213 of
   `Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`),
   and no step makes it a recipe again. In that parse each symbol slot
   takes the default case of `parseModelString`
   (`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`),
   which calls `getOutlinedModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   At that moment the chunk of the key is in one of these states:
   - **A recipe.** The row has arrived. `getOutlinedModel` parses it
     inline (lines 2696–2697) and returns the symbol. No dependency.
   - **Initialized.** An earlier slot of the same key, in the same
     parse, has parsed it. The symbol is returned at once. No
     dependency.
   - **Pending.** The row has not arrived. `waitForReference` adds one
     dependency to the handler of the parse of chunk 0 and one
     reference to the chunk of the key, and the slot holds `null`
     (lines 2358–2396 of
     `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).

   So each pending slot adds one dependency, also when another slot of
   the same key waits on the same chunk. A key with several pending
   slots gives several dependencies and several references on its one
   chunk. Each reference on a symbol chunk belongs to the handler of
   chunk 0. The other slots of chunk 0 reach the definitions and the
   stream chunks as in run (a), and a Date slot adds no dependency. The
   number of dependencies depends on which import rows are dispatched
   before the parse, so on the flush cuts, the false writes and the
   time of the subscription. B21 claims no equal count of dependencies
   across schedules, and none against run (a) or run (b).
4. **The wake of a symbol row.** When the row of a key arrives after a
   pending read, `resolveModelChunk` parses the chunk to the symbol,
   with no handler, and wakes its references in order
   (`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
   Each `fulfillReference` maps the value with `createModel`, which
   returns the symbol
   (`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`),
   writes the one slot of its reference in the parsed root and removes
   one dependency of the handler of chunk 0 (lines 2215–2221 and 2273
   of
   `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
   `initializeChunkIfUnblocked` acts only on chunk 0
   (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
   These steps call no method of a controller, make or parse no cell
   and no `u`, and read or write no `b`, `bj`, Date or Blob. So the
   references of a repeated key wake one by one, one dependency each,
   and no controller step runs. When the last dependency goes,
   `initializeBlockedChunk` sets chunk 0 to `INITIALIZED` with the
   parsed object and calls its listeners
   (`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   That is grant (b) of item 5.
5. **Fill and subscription of chunk 0.** These are separate steps.
   - **Fill.** Row 0 arrives. If chunk 0 has no listener, the row
     installs a recipe and nothing is parsed (lines 3746–3754 of
     `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
     line 1034 of
     `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
     If the program subscribed before row 0, `resolveModelChunk`
     parses chunk 0 in the dispatch of row 0 (line 1038).
   - **Subscription.** The program calls `then` on chunk 0
     (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
     On a recipe, `then` parses chunk 0 inline (lines 334–335). If that
     parse adds no dependency, chunk 0 is `INITIALIZED`, and `then`
     calls the callback in the same call (lines 366–371). Otherwise,
     and on a pending or `BLOCKED` chunk 0, `then` queues the callback
     (lines 372–380). On an `INITIALIZED` chunk 0 it calls the callback
     at once.

   So the grant is one of these steps: (a) the dispatch of row 0, when
   its parse adds no dependency; (b) the dispatch of the import row
   that removes the last dependency (item 4); (c) a `then` of the
   program that parses a recipe chunk 0 with no dependency. The parse
   reads every symbol ID, and the grant needs zero dependencies, so
   every import row is dispatched before the grant or is the row of
   (b). Case (c) occurs in particular for a first demand of the root
   after the last required row, after the last `C` or after EOF.

   At the grant no fill or `close` of a controller is active. Cases
   (a) and (b) run in the dispatch of row 0 or of an import row, which
   is not a row at a stream ID, and row dispatch is not reentrant. For
   case (c): before the grant the program has no handle, and its only
   callbacks on a chunk are on chunk 0, which run only at the grant. So
   no program code runs inside a row dispatch before the grant, and the
   `then` of case (c) runs outside every row dispatch. A listener that
   the grant calls is a call of the program under B19 client item 6
   or B20 client item 7.
6. **Independent wakes.** The proposed transfer of B19 client item 5 and B20 client item 6
   puts the symbol chunks on the root side. A reference
   on a symbol chunk is a dependency of chunk 0 (item 3), and a
   dependency of a cell or of a `u` waits on a chunk of its handle or a
   definition of its scope. So an import row wakes only references of
   chunk 0, and a row of a handle wakes no reference on a symbol chunk.
   The wake of one changes no cell, handler, slot, Date or Blob of the
   other.
7. **EOF and service after `C` or EOF.** The open transfer would extend B19 client item 7 and B20 client
   item 8 with these cases. EOF comes after
   every import row (server item 5). Under the complete FIFO delivery
   of B8, chunk 0 is a recipe if no `then` parsed it, or `INITIALIZED`
   with a `null` reason. It is not `BLOCKED`, because each of its
   dependencies waits on a symbol chunk whose row precedes EOF
   (items 3–5). Each symbol chunk is a recipe or `INITIALIZED` with a
   `null` reason (line 1334 of
   `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`).
   So `settleChunkOnClose` acts on neither (lines 1548, 1553 and 1557
   of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   Every symbol ID is in the chunk map before EOF, so a parse of chunk
   0 after EOF makes no error chunk for it (lines 1968–1983 of
   `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   So a first demand of the root after the last `C` or after EOF parses
   chunk 0 with no dependency and grants it in that `then` (item 5,
   case (c)). The handles are then served from the retained cells
   under the closed lemma, as B19 client item 7 and B20 client item 8
   state, also for a reader made after EOF. The fills of the cells and
   the subscriptions of the readers are those of run (a), because no
   cell reads a symbol chunk or an ordinary Date (items 1–2).
8. **Sites and identity.**
   - **Ordinary Date sites.** A site is a source slot `σ`: an own field
     of `R` or of a record of the ordinary part, or an own index of a
     dense array of the ordinary part. Case `D` in the one parse of
     chunk 0 makes one client Date for each `σ` (items 1 and 3). Every
     read of the root value reads that object: a listener at any grant
     of item 5, a later `then`, which reads the value of the
     initialized chunk (lines 366–371), and a read after EOF. A symbol
     wake writes only its own slot. So different slots have different
     client Dates, and one slot has one client Date. Each Date is
     singly held (input item 2), so two ordinary client Dates are the
     same object exactly when their authored Dates are the same object.
     Here the relation of LLP 0133 B1, one Date for each materialized
     slot, is the authored relation, because no slot is materialized
     twice and no Date is held twice.
   - **Outcome Date sites.** The sites `(h, ρ, m, q)` of B19 client
     item 8, and `(ρ, m, q)` of B20 client item 9, keep their
     partition. For an `X` field the reader `ρ` does not separate two
     sites: their value comes from the one parse of the designated
     cell `m - 1`, or of `uh` at `m = th`. So for an `X` field the
     client Date of a site is given by the handle, the ordinal and the
     path. A single-shot site has one call.
   - **Across the two kinds.** An ordinary client Date is made by the
     parse of chunk 0, and an outcome client Date by the parse of a
     cell or of a `u`. So they are different objects. The authored
     Dates are also different (input item 2). Each client Date is
     different from each client Blob, from each authored Date and from
     every other decoded node.
   - **Symbols.** Each symbol slot holds `Symbol.for` of its key after
     the grant, whether its chunk was parsed inline (item 3) or woke
     the slot (item 4). In the proposed correspondence the symbol partition is equality
     of keys, using the language fact in LLP 0133 B4.

   The proposed correspondence would preserve this relation across schedules. Equal epochs are not
   an alias test. Each client Date has the authored time value, with
   no DS (LLP 0133 B1, LLP 0159 B26).
9. **Zero readers and cells that no call demands.** B19 client item 9
   and B20 client item 10 supply the proposed transfer. The ordinary Dates and the symbols are
   decoded at the grant from chunk 0 and the symbol chunks, not from a
   cell. So an `X` field with no reader still has no client Date and no
   client Blob of its handle, and B21 makes no claim for a cell that no
   call takes.
10. **Observation, agreement and liveness.** The observation of B19
    client item 10 or B20 client item 11 is extended at each ordinary
    Date slot by a native Date of the client realm with the authored
    time value, and at each symbol slot by the registry symbol of its
    key, at the same own key or index. A pending symbol slot holds
    `null` until its wake writes it in place, so the parsed record keeps
    its own fields and their order, and an array keeps its index
    (LLP 0133 B3). The program reads chunk 0 only after the grant, when
    every slot is written. The proposed completed-run comparison would use B19 or B20 for run
    (a), LLP 0133 B4 for symbols and the identity relation in item 8.
    The liveness obligation uses B8 under service of the root and
    each reader’s demand. The root needs only rows
    that the server writes before close (server item 5). A Date adds
    no step that needs service, and EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 for
each handle with `ph ≥ 2`, concern `MBSDT` and `MB1+SDT` in the
ledger-off profile of LLP 0134 and in the pinned build with the flag on
and no authored ledger use. The steps inside the handles are those of
B19 and B20. Each distinct key costs one ID, one pending unit and one
import row, and a repeated slot costs none. No order between the import
rows and the regular rows is claimed, other than that each import row
precedes close. Chunk 0 waits once for each pending symbol slot, the
wakes of a symbol row run no controller step, and the grant is in the
dispatch of row 0, in the dispatch of an import row or inline in a
`then` of the program, also after the last `C` or EOF. The observation
is extended by an ordinary client Date at each source slot and by a
registry symbol at each symbol slot, with the partition of client
item 8. Against run (a), the request has `|S|` more IDs, pending units
and import rows, and the same regular rows by role and owner. The
dependency counts, the row texts, the bytes, the flush cuts and the
absolute IDs are not claimed. No new outcome shape and no ruling.

**Limits.**

- **Shared ordinary Dates.** A Date held by two slots, or a Date in a
  shared node. Not in B21. The first missing fact is the partition of
  LLP 0133 B1 beside the Blob work, which needs the alias hits that the
  limits of B19 and B20 name.
- **Promise fields, collections, shared nodes and aliases in the
  ordinary part.** Not in B21, with the first missing facts of the
  limits of B19 and B20. A symbol or a Date as a Promise result also
  needs the Promise retries beside the Blob retries. B22 and B23 give
  these retries for `MB1+TP` and `MBTP`, with no ordinary Date and no
  symbol. B24 adds the Promise fields of B22 and B23 to `MBSDT` and
  `MB1+SDT`, with no Date and no symbol in a result. B25 and B26 add
  valid singly held Dates at field and index slots of a result. B27
  adds registry symbols at field and index slots of a result of
  `MB1+TP`, with no root symbol.
- **The element sentinel.** Not in B21. Its key has the element
  behaviour of the Boundary contract of LLP 0133.
- **Other leaves.** Local and well-known symbols, invalid Dates and
  Dates with added properties. Not in B21, as LLP 0134 B7 states.
- **Symbols and Dates in other places.** Symbols in outcomes, and
  outcome Dates outside the placements of B19 and B20. As in the limits
  of B19 and B20.
- **Hints and root Blob fields.** Not in B21, as in the limits of B19
  and B20.
- **Cells that no call demands.** No claim (client item 9).
- **Development and the renderer lift.** B21 does not transfer
  `MBSDT` or `MB1+SDT` to a development profile or to the renderers of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order and count claims.** An order between an import row and a
  regular row, a bound on that order, and equal dependency counts
  across schedules are not claimed.
- **Byte claims.** The bytes of a Date text without DS, equal row
  bytes, equal flush cuts and the absolute IDs are not claimed.

### B22: Promise root fields with fresh trees beside the outcome Dates and Blob leaves of `MB1+T`, `MB1+TP`

Prose-only. B22 is a separate narrow claim for the inputs of `MB1+T`
of B20 with root fields that hold Promises. It does not widen B1–B21,
and it does not widen LLP 0107,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B38,
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B21 or [LLP 0159](0159-flight-blob-root-fields.explainer.md) B1–B9.
It is a production claim, in both ledger profiles. It is a positive
source explanation at the pin for every finite number of readers,
ordinary nodes, Promise fields, result nodes, items, Blob leaves,
windows, outcome Dates and calls. It reads committed source with
`git show`. It uses no build, probe, model or gate, and no model checks
it. It takes the steps inside the handle, the Blob work, the outcome
Dates and the ordinary part from B20. It derives again from the source
each step where a Promise field meets them: the discovery in the root
job, the two reactions, the ping and the batch, the creator of the
Promise task, the retry frame and its scratch state, the dedupe keys,
the IDs, the definitions and the debt, close, the `$@` parse, the
state of the result chunk, the synchronous boundaries of its parse and
its callbacks, EOF and a late demand. This is the first missing fact
that the B20 limits name for Promise fields, for this narrow form only.

**Inputs.** An input of `MB1+TP` is an input of `MB1+T` of B20 with
`nP ≥ 1` new own fields `e1`, …, `enP` of `R`. Field `ej` holds a
Promise `pj`, under these conditions:

1. **Exact native Promise.** `pj` is a native Promise of the request
   realm whose prototype is the unmodified `Promise.prototype`. It is
   not a Proxy and not an instance of a subclass. It has no own
   property before its discovery, so no own `then`, `status`, `value`
   or `reason`. The built-ins are unmodified. This is the exact Promise
   of LLP 0159 B1 item 1, so the premise of LLP 0156 B10 item 1 holds.
2. **Fresh and unshared.** `pj` is held only by `ej`. It is not
   reachable from another field, an outcome, an iterable, a generator,
   a node of the ordinary part, another result or a key. The `pj` are
   distinct.
3. **Direct fulfillment with a fresh tree.** `pj` fulfills, and it
   does not reject. Its value `Tj` is a record or a dense array that
   is not a thenable. `Tj` and every node that it reaches satisfy
   base item 2 of B20: LLP 0107 records, dense arrays, scalars, text
   and native binary leaves only, with the key restrictions of
   LLP 0107, and no shared node. So `Tj` holds no Blob, Date, registry
   symbol, Promise, other thenable, Map, Set or alias. `pj` can settle
   before or after its discovery.
4. **Disjointness.** Each node of `Tj` is disjoint from `R`, `I1`,
   `g1`, every `pi`, every node of the ordinary part, every node of
   every `Ti` with `i ≠ j`, every outcome node, every outcome Date,
   every Blob leaf and every window view of B1 item 5.
5. **Bases.** Two runs are inputs of classes covered by the preceding source description:
   - **(a) The `MB1+T` run.** With each `pj` replaced by `null` at
     `ej`, the input is an input of `MB1+T` of B20 with the same
     ordinary part, reader count, Blob leaves, windows, outcome Dates,
     outcomes and call program.
   - **(b) The no-Blob run.** With each Blob leaf replaced by `null` at
     its own slot, the input is an input of `ME1T` of LLP 0156 B38 for
     a single-shot field, and of `MXE1T` (`N ≥ 1`) or `MXE1T0`
     (`N = 0`) of LLP 0157 B21 for an `X` field. Its ordinary part is
     in the list of item 2 of `ME1`: each `pj` is a successful native
     Promise at a field slot, fulfilled with a value of that list that
     is not a thenable.
6. **Profiles.** Input item 4 of B20. The profile of LLP 0156 B1
   item 5 holds: no tee, no debug destination and no temporary
   references.

B22 adds no other premise. It keeps every other guard of B20: no
Promise, Map, Set, Date, symbol, alias or shared node in the rest of
the ordinary part, no root Blob field, no hint, no development step, no
renderer lift and no new outcome placement.

**Server.**

1. **Discovery in the root job.** Only the root job visits `pj`, once
   (input item 2). The lookup of `pj` in the dedupe map misses, and
   `then` of `pj` is the function of `Promise.prototype`, so the walk
   takes the thenable branch with no entry and calls `serializeThenable`
   (lines 5000, 5005 and 5029 of
   `Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`).
   `pj` has no `status`, so the switch takes the default arm (line 1704
   of
   `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`).
   The arm takes these steps in this order, in the root job:
   - **Task.** `createThenableTask` calls `createTask` with the model
     `pj` and the key path and implicit slot of the root task
     (`Source packages/react-server/src/ReactFlightServer.js:1680@f732f2ad70f3`),
     which are `null` and false
     (`Source packages/react-server/src/ReactFlightServer.js:951@f732f2ad70f3`).
     `createTask` takes the next ID `qj` and the creator unit
     (`Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`).
     `createTaskWithID` adds one pending unit, writes the entry of `pj`
     with the by-value ID of `qj`, makes the unit of the task when the
     flag is on and adds the task to the abortable set (lines 3504,
     3512, 3522 and 3554 of
     `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`).
   - **No abort.** The request status is not `ABORTING`, because the
     class has no abort (line 1809).
   - **Instrumentation.** `typeof pj.status` is not `'string'`, so the
     arm writes the own field `status` of `pj` and adds a first native
     reaction pair, which writes only `status` and `value` or `reason`
     of `pj` (lines 1822–1845).
   - **Value reaction.** The arm adds a second native reaction pair
     (lines 1846–1866) and returns `qj` (line 1867).

   Back in the walk, the arm returns `$@` and the hex ID `qj`, and the
   walk sets the entry of `pj` to that reference (lines 5030–5035). The
   thenable branch returns before the path-entry branch (line 5059 of
   `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`),
   so `pj` gets no path entry below `R`. The root job reads no node of
   `Tj` and pings no task. A native reaction never runs inside the
   `then` call that adds it. So the root row holds `$@qj` at `ej` in
   place of the `null` of run (a), and the root job makes the stream
   task and the `nP` Promise tasks, and no other task.
2. **The reactions.** Each reaction is a native Promise job. It runs
   after the root job ends, and no job, batch or read step runs inside
   it. `pj` fulfills, so only the two value reactions run, each once.
   The first writes `status` and `value` of `pj`, which no later step
   reads, because no later walk visits `pj` (item 1). The second calls
   `forwardDebugInfoFromCurrentContext`, which acts only under
   `__DEV__` and `enableProfilerTimer`
   (`Source packages/react-server/src/ReactFlightServer.js:7417@f732f2ad70f3`).
   Both are off in this profile: `enableProfilerTimer` is `__PROFILE__`
   (`Source packages/shared/ReactFeatureFlags.js:236@f732f2ad70f3`).
   Then it sets the model of task `qj` to `Tj` and calls `pingTask`
   (lines 1847–1851 of
   `Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`).
   The reaction reads no unit, pushes no row, reserves no ID and adds
   no pending unit.
3. **Ping and batch order.** `pingTask` appends `qj` to the pinged
   list. If the list was empty, it sets `flushScheduled` from the
   destination and schedules one work batch in the request context: a microtask while the request
   status is `OPENING`, and otherwise an immediate (lines 3438–3451 of
   `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:8311@f732f2ad70f3`).
   The status changes from `OPENING` to `OPEN` in an immediate that
   `startWork` schedules after the microtask of the first pass
   (`Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`).
   The source does not fix when `pj` settles, so it does not fix which
   of the two forms the batch of `qj` takes, and B22 assumes neither. A
   batch takes the whole pinged list, retries each task in list order,
   then completes the work and flushes
   (`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`).
   So a batch can hold Promise tasks `qj` beside Blob tasks of the
   handle, in ping order, as B3 item 4 allows. The only order facts for
   `qj` are these: its batch runs after the root job and after the value
   reaction of `pj`. No order is claimed between that batch and an
   iterator job, a read step, another batch, a `C` or another Promise
   task, other than O1 and O4 of B3.
4. **Retry frame.** With the flag on, `retryTask` sets `currentUnit` to
   the unit of `qj` and runs the retry inside `unitStorage.run` with
   that unit. It restores `currentUnit` in a `finally` block (lines
   7714–7726 of
   `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
   With the flag off it runs the retry with no frame (line 7729). The
   task is pending, so `retryTaskWithRequest` runs
   (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   It saves `serializedSize` (line 7746), sets `modelRoot` to `Tj`
   (line 7754) and renders `Tj` with the shared empty root as parent
   (lines 7763–7769,
   `Source packages/react-server/src/ReactFlightServer.js:7711@f732f2ad70f3`).
   `Tj` has no entry, because no task was made with `Tj` as its model,
   and the empty root has no entry (LLP 0159 B2). So this pass has no
   hit and writes no path entry for `Tj`. Then the retry sets
   `modelRoot` to the rendered `Tj` (line 7778), writes the entry of
   `Tj` with the by-value ID of `qj` (lines 7800–7808) and emits the
   row (line 7812). `Tj` is not a string, not a registered reference
   and not a binary view, so `emitChunk` goes past its text, reference
   and binary arms (lines 7574, 7581 and 7593–7656 of
   `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`).
   With no tee it renders the row walk with the parent `{'': Tj}` and
   pushes one model row at `qj` (lines 7685–7688 of
   `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`).
   The row walk hits `Tj` at its own root. The reference is the
   by-value ID of `qj`, so the walk clears `modelRoot` and calls no
   `recordUnitReference` (lines 5039–5050 of
   `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   Every other node of `Tj` misses and gets a path entry below its
   parent (line 5059). Each long text and each binary leaf reserves one
   definition and queues its row before the model row at `qj`
   (`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`).
   `Tj` holds no thenable, element or lazy value, so the retry does not
   suspend. It makes no task. It sets the task completed, removes it
   from the abortable set (lines 7821–7823) and restores
   `serializedSize` (line 7868). So one retry pushes the whole **block**
   of `qj`: the definition rows of `Tj` and then the model row at `qj`.
   These are the steps of the same retry in run (b), with the IDs
   relative to the counter at its start.
5. **State shared with the handle and the Blob work.** For each
   location that a Promise step writes, no step of the handle, of a
   Blob leaf or of the root job reads it, other than as in run (a) or
   run (b):
   - **`serializedSize`.** The retry frame saves and restores it (item
     4). Its only reads are the limit tests of the element and lazy arms
     (B20 server item 2), which no walk of the class reaches.
   - **`task.model`.** The value reaction writes the model of task `qj`
     only. Each visit of the retry writes the model of task `qj` only
     (`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`).
     No other step reads it.
   - **`modelRoot`.** The retry sets it before each of its two passes,
     and it reads it only at its one hit, after it set it (item 4). It
     leaves `null`. Each other job and each other retry reads it only
     after a hit at its own root, which it sets first (B20 server
     item 2). So each pass reads only the value that it set.
   - **The dedupe map.** The new keys are each `pj`, written in the root
     job, and `Tj` with its records, arrays and binary leaves, written
     in the retry of `qj`. By input items 2–4 they are disjoint from
     the keys of the root job of run (a), of the outcome walks, of the
     Blob leaves and of every other `pi` and `Ti`. The root walk meets
     `pj` once, so it has no hit on it. No other walk reaches a key of
     `pj` or `Tj`, and the retry of `qj` meets no key of another owner.
     So the only new hit is `Tj` at its own root.
   - **`currentUnit` and the async store.** The reactions read and set
     neither. The retry sets both only inside its frame, which ends
     with the retry (item 4, LLP 0156 B12 item 3). So each job of the
     handle and each other retry starts with `currentUnit` `null` and
     sees the store of run (a).
   - **Counters, task sets and the pinged list.** The root job reserves
     `qj`, one pending unit and one task for each `j`. The retry
     reserves only the definitions of `Tj`. Each `qj` is pinged once.
   - **The abort signal.** The Promise path adds no abort listener.
6. **IDs.** Each job and each retry takes its IDs from the one counter
   in its own synchronous order. The proposed LLP 0156 B3 transfer would give distinct IDs across
   the admitted job and retry orders. Against run (a)
   the root job reserves one more ID for each `j`, and the retry of
   `qj` reserves the definitions of `Tj`. The bound is `AB` of B5 with
   `AM` of LLP 0156 B10 item 2 for the ordinary part of run (b), which
   counts the Promise tokens and the definitions of the results
   (LLP 0134 B8). Require that bound to be at most `2^31 - 1`, with the
   length bounds of LLP 0134 B8 for the definitions of each `Tj`. So
   LLP 0100 frames every row. B22 does not claim that a run and run
   (a) or run (b) have the same order or the same absolute IDs.
7. **Ledger units and creators.** With the flag on, `createTask` reads
   the creator once for each `qj`, in the root job, through
   `resolveCreatorUnit` and `currentUnitForRequest`
   (`Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1189@f732f2ad70f3`).
   There `currentUnit` is the root unit, which the first pass and the
   retry of the root task set
   (`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`,
   line 7720 of
   `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
   So `resolveRunningUnit` returns the root unit from `currentUnit` and
   reads no async store (lines 1176–1178 of
   `Source packages/react-server/src/ReactFlightServer.js:1175@f732f2ad70f3`),
   and the root unit is the creator of each `qj`. The retry of `qj`
   makes no task and has no hit other than its own root, so it calls
   neither `resolveCreatorUnit` nor `resolveRunningUnit`. The reactions
   call neither. With the flag off `resolveCreatorUnit` returns `null`
   before it reads a unit, and no task has a unit (line 3484). The
   creators of the Blob tasks, of `u` and of the stream task are those
   of B20 server item 4, because no Promise step changes a value that
   their reads see (item 5).
8. **Batches.** A batch holds Blob tasks of the handle and Promise
   tasks in ping order. Each retry runs in the unit frame of its own
   task, renders only its own model and pushes its whole block: the
   input block of its leaf (B2) or the block of `qj` (item 4). Neither
   reads a value that the other wrote (item 5). So a Blob retry pushes
   the rows of the same retry in run (a), and a Promise retry pushes
   the rows of the same retry in run (b), relative to the counter at
   its start.
9. **Debt and normal close.** At each job boundary `pendingChunks` is
   the sum of the terms of B5. The term of the pending Promise tasks
   is now the number of `qj` whose retry has not run. When the retry
   queues the block, its units move to the term of the queued rows. So
   the response closes only at a flush end with zero units
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`),
   after `C` is queued, every Blob task and every `qj` is retried and
   every row, also each block of a `qj`, is written. Each `pj` fulfills
   (input item 3), so no error row is made and each `qj` completes by
   its retry. The close is the normal close at zero pending units: the
   cache signal is aborted, which no Promise step listens to, and the
   destination is closed. The lifetime pending count adds one unit for
   each `qj` and the units of the definitions of `Tj` to that of run
   (a).
10. **Order.** O1–O4 of B3 are proposed, with the block of each `qj` as one
    more block. O1 makes it contiguous. It follows the root job and the
    value reaction of `pj`. There is no other order fact for it.
11. **Ledgers.** With the flag on, B20 server item 8 is proposed for run (a),
    and the Promise steps are those of LLP 0156 B12 item 3: the
    creator read of item 7, the value reaction and the ping, which read
    no unit, and the retry in its own frame. The only new hit is `Tj`
    at its own root, which takes the branch of the current root and
    calls no `recordUnitReference`. No walk takes the Promise arm with
    an entry (lines 5005–5025 of
    `Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`),
    because `pj` is visited once. `$@` is not the ledger case `$y`.
    Preserving `J1`–`J6` of LLP 0156 B12 after each step is the proposed ledger obligation. The flag adds no
    ID, pending unit, row or wait, and the client gets the word of the
    ledger-off build.
12. **Counts.** Against run (a), the request has for each `j` one more
    ID, pending unit and model row at `qj`, and the IDs, pending units
    and definition rows of `Tj`. The counts of the handle, of the Blob
    leaves and of the import rows are those of run (a). The row texts,
    the bytes, the flush cuts and the absolute IDs are not claimed.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–12 do not depend on `N`, also for `N = 0`.

**Production client.**

1. **Routing.** All IDs are distinct (server item 6), so the rows at
   `qj` and the definition rows of `Tj` route by ID to the chunk map,
   and no row of the handle has such an ID. No outcome and no Blob
   model holds `$@` (B20 base item 2 and input item 1). The only
   marker of `qj` is `$@qj` in the root row. The row at `qj` reaches no
   controller: it finds its chunk absent or pending, never initialized,
   because only that one row resolves it (item 3).
2. **No root wait on `$@`.** The parse of chunk 0 revives `$@qj` by
   case `@`, which calls `getChunk` and returns the chunk itself
   (lines 3084–3094 of
   `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`).
   The branch at lines 3086–3093 acts only when `enableProfilerTimer`
   is on, and it is off. `getChunk` returns the chunk of `qj` if the
   map has it, and otherwise makes a pending chunk
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   Case `@` calls no `waitForReference`, adds no dependency to the
   handler of chunk 0 and does not parse chunk `qj`. So the
   dependencies of chunk 0, its fill, its subscription and its grant are
   those of run (a) (B20 client item 3). The root does not wait for any
   `pj`.
3. **Row of `qj`.** `resolveModel` at the row of `qj` makes a recipe
   chunk if the map has no chunk at `qj`, and otherwise resolves the
   pending chunk
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
   `resolveModelChunk` makes it a recipe with the response in its
   `reason`. If it has resolve listeners, it parses it at once and then
   wakes them (lines 1031–1041 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   Each such listener is a function of the program, because no parse
   waits on `qj`: case `@` adds no reference (item 2), and no other row
   names `qj` (item 1).
4. **The parse of `qj`.** It is one call of `initializeModelChunk`,
   which saves `initializingHandler` and `initializingChunk` and
   restores both in its `finally` block (lines 1338, 1339, 1354 and
   1356 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   `beginChunkInitialization` sets the handler to `null` and the chunk
   to blocked with no listener
   (`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
   The JSON of `qj` refers to no chunk other than the definitions of
   `Tj`, and it has no path reference, because `Tj` has no shared node
   (server item 4). Each
   definition row precedes the row at `qj` (server item 4, O4), so the
   parse finds each definition installed and adds no dependency
   (LLP 0107 B2, LLP 0156 B38). So the handler stays `null`, no
   listener is added to `qj` during the parse, and
   `completeChunkInitialization` initializes `qj` with a `null` reason
   and wakes no listener (lines 1237–1263 and 1328–1334 of
   `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   The parse calls no function of the program and no controller step.
   It reads and writes no buffer, latch, write index, cell, handler,
   slot or Date of the handle, no Blob chunk and no chunk of the root.
   Chunk `qj` is parsed at most once, because only a recipe is parsed,
   and the parse leaves it initialized. Rank: `qj` has edges only to the
   definitions of `Tj`, so it has rank at most one. No chunk of the
   root or of the handle has an edge to `qj`, and `qj` has no edge to
   them. The proposed rank assignment uses B20 client item 4 with these chunks
   added.
5. **Row wake and inline `then`.** A callback of the program on `qj`
   runs in one of two ways, and B22 keeps them apart:
   - **Row wake.** The program called `then` on `qj` before its row.
     The callback is queued (lines 372–380 of
     `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`)
     and runs in the dispatch of the row at `qj`, after the parse of
     item 4 (item 3). The row at `qj` belongs to no controller, and row
     dispatch is not reentrant. So at this wake no fill and no `close`
     of the controller is active.
   - **Inline `then`.** The program calls `then` on `qj` after its row.
     If `qj` is a recipe, `then` parses it inline (lines 333–336) and
     then calls the callback in the same call, because the parse leaves
     it initialized (lines 366–371). If `qj` is initialized, `then`
     calls the callback at once. The program can make this call from
     any of its functions, also from a callback of a reader on a cell.
     That callback can run in the wake of the cell inside
     `enqueueModel` or `close` of the controller, because
     `resolveIteratorResultChunk` calls `resolveModelChunk`
     (`Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`).
     The write index and the latch at that wake depend on the cell
     (`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`):
     - **A cell in `enqueueModel`.** The wake runs before the write
       index advances (lines 4143–4150), and the latch is not set.
     - **The closing cell in `close`.** The latch is set first (line
       4156). The wake runs before the write index advances (lines
       4164–4171).
     - **A surplus cell in the loop of `close`.** The call evaluates
       `buffer[nextWriteIndex++]` before it resolves the cell, so the
       write index has already advanced past that cell when the wake
       runs (lines 4172–4180). The latch is already set.

     So the parse of `qj` and the callback can run inline inside a
     controller step. The write index at the wake is at the woken cell
     or already past it. B22 does not claim that every parse of `qj` or
     every Promise callback runs outside the steps of the controller.

   In both ways the parse of `qj` is that of item 4, which changes no
   state of the controller and calls no function of the program. The
   callback is a function of the program, and a call on the handle from
   it is a call of the program, under the lemmas that B20 client item 7
   names for the callbacks of a reader. So `qj` adds no step to the
   controller and no call between its steps that the program could not
   make from a callback of a reader.
6. **Independent wakes.** The parse of `qj` has no handler (item 4).
   The row at `qj` wakes only the function listeners of `qj` (item 3).
   The rows at a `b` and at a `bj` wake only the reference of their
   own marker, and the rows of the root job wake only references of the
   parse of chunk 0 (B20 client item 6). None of them is a listener of
   `qj`, and no listener of `qj` is a reference. So the wake of `qj`
   changes no handler, slot, cell, client Date or client Blob of the
   handle and no slot of chunk 0, and no other wake changes `qj`.
7. **Close, EOF and a late demand.** The server closes only after every
   row, also each block of a `qj` (server item 9). So under the
   complete FIFO delivery of B8 the row at `qj` comes before EOF. At
   EOF chunk `qj` is a recipe, or it is initialized with a `null`
   reason (item 4). It is not pending and not blocked. So
   `settleChunkOnClose` acts on neither form (lines 1548, 1553 and 1557
   of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`).
   The definitions of `Tj` are as each definition of the ordinary part
   at EOF (B20 client item 8). The proposed B20 client item 8 transfer would leave `qj` and the
   definitions of `Tj` unchanged at EOF. A late demand finds the chunk:
   - **Root parse after EOF.** `getChunk` makes an error chunk only for
     an ID with no chunk (lines 1968–1983 of
     `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
     The row at `qj` has put a chunk at `qj` before EOF. So case `@`
     returns that chunk, also when the root is first parsed after EOF.
   - **`then` after EOF.** It is the inline `then` of item 5. The parse
     finds each definition of `Tj` installed, so the callback gets the
     decoded `Tj` in the same call.

   In production the response is held strongly, and no client call
   deletes an entry of its chunk map (lines 473 and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`).
8. **Sites and identity.** The sites of B20 client item 9 are
   unchanged, and B22 adds for each `j` the result of `pj`.
   1. **One result object.** The one parse of `qj` makes the decoded
      `Tj`, and each `then` on `qj` gets that one object (item 4,
      lines 366–371 of
      `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   2. **Distinct nodes.** `Tj` has no shared node, and the JSON of
      `qj` has no path reference (item 4). So each node of the decoded
      `Tj` is a different object.
   3. **Against every other value.** The decoded `Tj` is made only by
      the parse of `qj`, and that parse reads only the definitions of
      `Tj`. So each of its nodes is different from every decoded node of
      the root, of the ordinary part, of every `Ti` with `i ≠ j`, of
      every outcome, from every client Date and from every client Blob.
      The parses of chunk 0, of the cells, of `u`, of each `b` and of
      each `bj` read no chunk of `qj` other than through case `@` in
      chunk 0, which returns the chunk and not its value (item 2).

   The authored nodes are fresh and disjoint (input items 3 and 4). The proposed partition would agree for decoded and authored nodes
   across admitted schedules.
9. **Zero readers and cells that no call demands.** B20 client item 10 supplies the proposed transfer. The results of the `pj` are decoded from the chunks `qj`, not
   from a cell. So an `X` field with no reader still has no client Date
   and no client Blob of its handle. B22 makes no claim for a cell that
   no call takes. A chunk `qj` on which the program calls no `then` can
   stay a recipe that no step parses, and B22 does not count its result
   as observed.
10. **Observation, agreement and liveness.** The observation of B20
    client item 11 is extended at each field `ej` by a thenable, the
    chunk `qj`, that fulfills on demand with the decoded `Tj`: a value
    of the LLP 0107 result of `pj`, with its own fields and their order,
    its dense indices and its leaves, and the partition of item 8.
    The proposed comparison would align completed runs on that observation, using B20 for run (a), by run (b) for each
    result (LLP 0134 B5 with ledgers off, LLP 0156 B12 with the flag on,
    LLP 0107 B3), and by preserving the identity relation proposed in
    item 8. The liveness obligation uses B8 under service of each reader’s demand,
    with, for each `j`, the fulfillment of `pj`, its value reaction, its
    ping and its batch. Each list is finite, so each `qj` is retried and
    its block is written before close (server item 9). A demand on `qj`
    after its row or after EOF is served inline (item 7). EOF grants
    nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 when
`p1 ≥ 2`, concern `MB1+TP` in the ledger-off profile of LLP 0134 and
in the pinned build with the flag on and no authored ledger use. The
steps inside the handle, the Blob work and the outcome Dates are those
of B20. Server items 1–12 show that each Promise field is discovered
once in the root job by the default arm, that its task has the root
unit as creator with the flag on, that its value reaction and its ping
read no unit, that its retry runs in its own frame with its own scratch
state and key set, and that it shares no value that a step of the
handle or of the Blob work writes. Client items 1–7 show that the root
does not wait on `$@`, that the parse of `qj` adds no dependency and
changes no state of the controller, also when it runs inline inside a
controller step, and that EOF leaves each `qj` for a late demand. The
observation is extended by the decoded result of each `pj`, with the
partition of client item 8. Against run (a), the request has for each
`j` one more ID, pending unit and model row and the definitions of
`Tj`. The row texts, the bytes, the flush cuts and the absolute IDs are
not claimed. No new outcome shape and no ruling.

**Limits.**

- **Several iterator fields.** `MBT` of B19 with Promise fields. Not in
  `MB1+TP`. B23 gives the separate class `MBTP`, with the Promise
  fields of B22 beside `k ≥ 2` handles.
- **Ordinary Dates and registry symbols beside Promise fields.**
  `MB1+SDT` of B21 with Promise fields. Not in `MB1+TP`. B24 gives the
  separate class `MB1+SDTP`.
- **Other Promises.** A rejected Promise, a Promise that never settles,
  a Promise with an own property or a `status` before its discovery, a
  subclass, a Proxy, another thenable and a weak thenable. Not in
  `MB1+TP`. For a rejection the first missing fact is the error row and
  its debt in the reject reaction of the default arm (lines 1852–1865
  of
  `Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`)
  beside the Blob work and the handle. For a set `status` it is the
  other arms of `serializeThenable` (lines 1705–1806 of
  `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`).
  For a thenable it is the execution of authored `then` code under the
  request.
- **Shared Promises and shared or aliased results.** A Promise held by
  two slots, or a result node shared with the root, the ordinary part,
  an outcome or another result. Not in `MB1+TP`. The first missing fact
  is the isolation of the alias hits, which read `modelRoot` and call
  `recordUnitReference`
  (`Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`),
  from the Blob retries and the retry of `u`, in the form of server
  items 5 and 11.
- **Other results.** A result or a result node that is a Blob, a Date,
  a registry symbol, a Promise, a Map or a Set. Not in `MB1+TP`. For a
  Blob the first missing fact is the root Blob work beside outcome Blob
  leaves, as in the limits of B20. B25 gives valid singly held Dates at
  field and index slots of a result as the separate class `MB1+TPD`.
  For a whole Date result and a shared Date it is the Date partition
  of LLP 0133 B1 by result owner beside the outcome Dates. B31 gives
  distinct valid whole Date results, with every Promise field so
  fulfilled, as the separate class `MB1+TPWD`. B27 gives
  registry symbols other than the element sentinel at field and index
  slots of a result as the separate class `MB1+TPS`. For a whole symbol
  result it is the symbol branch of the first pass, the untagged model
  row at `qj` and the wait at the empty parser key (B27 limits). B32
  gives whole registry symbol results, with every Promise field so
  fulfilled, as the separate class `MB1+TPWS`. B28 gives these result Dates and result symbols
  together as `MB1+TPDS`. For a Promise or a collection it is the
  task or the outline frame that the retry of `qj` makes, with the unit
  of `qj` as creator.
- **A whole result that is not a record or an array.** A scalar, a
  text or a binary leaf as the whole result. Not in `MB1+TP`. The first
  missing fact is the text or binary row at `qj` (lines 7574–7656 of
  `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`)
  or the untagged model row that the retry queues for the string that
  the first pass returns (lines 7813–7818 of
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`),
  in place of the row walk of a record or an array, and its client
  routing.
- **Promises in other places.** A Promise at a field of a nested record
  or at an index of an array of the ordinary part, or in an outcome.
  Not in `MB1+TP`. The first missing fact is the key path and the dedupe
  entry of the walk that discovers it.
- **Collections, shared nodes and aliases in the rest of the ordinary
  part, hints and root Blob fields.** Not in `MB1+TP`, with the first
  missing facts of the limits of B20.
- **Results that no `then` demands and cells that no call demands.** No
  claim (client item 9).
- **Development and the renderer lift.** B22 does not transfer
  `MB1+TP` to a development profile or to the renderers of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order and byte claims.** An order between the block of a `qj` and a
  row of the handle, an input block, a `C` or another block, equal row
  bytes, equal flush cuts and the absolute IDs are not claimed.

### B23: Promise root fields with fresh trees beside the outcome Dates and Blob leaves of `MBT`, `MBTP`

Prose-only. B23 is a separate narrow claim for the inputs of `MBT` of
B19 with the Promise fields of B22. It does not widen B1–B22, and it
does not widen LLP 0107,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B37,
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B20 or [LLP 0159](0159-flight-blob-root-fields.explainer.md) B1–B9.
It is a production claim, in both ledger profiles. It is a positive
source explanation at the pin for every finite number of fields,
readers, ordinary nodes, Promise fields, result nodes, items, Blob
leaves, windows, outcome Dates and calls. It reads committed source
with `git show`. It uses no build, probe, model or gate, and no model
checks it. It takes the steps inside each handle, the Blob work and
the outcome Dates from B19. It takes from B22 unchanged only the steps
of one Promise field that name no handle: server items 1, 2 and 4 and
client items 3 and 4. Where it cites another item of B22, it reads
that item for every handle and checks again each step that names the
handle. It derives again from the source each step where a
Promise field meets several handles: the batches, the creators and the
ledgers, the state of each handle, the debt and the normal close, the
root grant against the readiness of the results, the reentrant calls
across handles from inline Promise callbacks, with the write index at
each wake, the local ranks, EOF, and the identity and zero-reader
facts. This is the first missing fact that the B22 limits name for
several iterator fields, for this narrow form only.

**Inputs.** An input of `MBTP` is an input of `MBT` of B19 with
`nP ≥ 1` new own fields `e1`, …, `enP` of `R`. Field `ej` holds a
Promise `pj`, under these conditions:

1. **Promise and result.** Input items 1–3 of B22 hold for each `pj`:
   an exact native Promise with no own property before its discovery,
   held only by `ej`, that fulfills directly with a fresh record or
   dense array `Tj` of base item 2 of B19, which holds no Blob, Date,
   registry symbol, Promise, other thenable, Map, Set, alias or shared
   node. In input item 2 of B22, "another field, an outcome, an
   iterable, a generator" is read for every handle.
2. **Disjointness.** Each node of `Tj` is disjoint from `R`, every
   `Ih` of an `X` field, every `gh`, every `pi`, every node of the
   ordinary part, every node of every `Ti` with `i ≠ j`, every node of
   every outcome of every handle, every outcome Date, every Blob leaf
   and every window view of B1 item 5.
3. **Handles.** The guards of B19 hold for each handle, unchanged: the
   field kinds, readers and call programs of base item 1, the
   placements of base item 3 and the Date placements and premises of
   input items 1–2. No outcome holds a Promise.
4. **Bases.** Two runs are inputs of classes covered by the preceding source description:
   - **(a) The `MBT` run.** With each `pj` replaced by `null` at `ej`,
     the input is an input of `MBT` of B19 with the same fields, reader
     counts, Blob leaves, windows, outcome Dates, outcomes and call
     program.
   - **(b) The no-Blob run.** With each Blob leaf replaced by `null` at
     its own slot, the input is an input of `MET` of LLP 0156 B37 when
     `x = 0`, and of `MXET` of LLP 0157 B20 when `x ≥ 1`. Its ordinary
     part is in the ordinary part of `M` of LLP 0156 B10: each `pj` is
     a fulfilled native Promise at a field slot, with an LLP 0107 value
     that is not a thenable.
5. **Profiles.** Input item 4 of B19. The profile of LLP 0156 B1
   item 5 holds: no tee, no debug destination and no temporary
   references.

B23 adds no other premise. It keeps every other guard of B19: no
Promise, Map, Set, Date, symbol, alias or shared node in the rest of
the ordinary part, so none of the enriched roots of B21, no root Blob
field, no hint, no development step, no renderer lift and no new
outcome placement.

*Exact base intersection.* `MBTP` is the set of inputs that satisfy
items 1–3 and 5 and whose runs (a) and (b) are in the classes of
item 4. `MBTP` and `MB1+TP` of B22 are disjoint, because `MBTP` has
`k ≥ 2` iterator fields and `MB1+TP` has one. `MBTP` and `MBT` are
disjoint, because `nP ≥ 1`. `MBTP` and `MBSDT` of B21 are disjoint,
because an input of `MBSDT` has no Promise. With both substitutions
the input is an input of `MT` of LLP 0156 B35 or of `MXT` of
LLP 0157 B18 (B19, "One-field runs"). Run (a) has every Blob task and
no Promise task. Run (b) has every Promise task and no Blob task. So
no lemma run has a Blob task and a Promise task in one request, and
the steps where they meet are derived below. For each handle `h`, the
one-field run of B19 is a lemma for the steps inside `h` only.

**Server.**

1. **Discovery in the root job.** The proposed discovery transfer uses B22 server item 1 for each
   `pj`. The root job visits `R` once. At each field `fh` it takes the
   async route of B19 server item 1, which makes the stream task of
   `h`, adds the abort listener of `h` and calls the first `next`
   (lines 2006, 2130 and 2134 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   At each field `ej` it takes the default arm of `serializeThenable`.
   So the root job makes the `k` stream tasks and the `nP` Promise
   tasks, and no other task. The order of these steps is the field
   order of `R`, and B23 claims no order of their IDs. The visit of
   `pj` writes the scratch model of the root task
   (`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`).
   The setup of each handle reads that model in the visit of its own
   field (line 2008 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   That visit writes the value of `fh` at its start and reaches the
   read through `renderAsyncFragment` with no other visit
   (`Source packages/react-server/src/ReactFlightServer.js:2778@f732f2ad70f3`).
   So the setup reads the value of `fh` as in run (a). The Promise path
   adds no abort listener.
2. **Reactions.** The proposed reaction transfer uses B22 server item 2 for each `pj`. A reaction
   is a native Promise job. It runs after the root job ends, and no
   item job, done job, read step or batch of any handle runs inside it.
   It writes only `status` and `value` of `pj` and the model of task
   `qj`, and it pings `qj` once.
3. **Ping, batch and flush.** Server item 3 of B22 supplies the proposed transfer, with Blob
   tasks of every handle. A batch takes the whole pinged list, so it
   can hold Promise tasks and Blob tasks of several handles in ping
   order (`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`).
   The source does not fix that order. While a Promise task is
   pinged, an item job or a done job of any handle that calls
   `enqueueFlush` schedules no flush, because the pinged list is not
   empty (line 8330 of
   `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`).
   The batch that takes the list calls `completeWork` and then
   `flushCompletedChunks` (lines 7909–7910 of
   `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`).
   So that flush or a later flush writes the rows that such a job
   queued, and the pressure facts of B5 are proposed with that batch as one
   more flush point. B23 claims no particular rows for a particular
   flush: a flush with no destination writes no row
   (`Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`),
   and a false write ends the loop of its queue.
   The only order facts for the block of `qj` are those of B22 server
   item 3.
4. **Retry frame.** The proposed retry transfer uses B22 server item 4 for each `qj`. The retry
   renders only `Tj`, makes no task and pushes its whole block.
5. **State of each handle.** For each location that a Promise step
   writes, no step of any handle, of any Blob leaf or of the root job
   reads it, other than as in run (a) or run (b):
   - **`serializedSize`.** The retry of `qj` saves and restores it
     (B22 server item 4). Each stream frame and each retry frame of a
     handle does the same (B19 server item 2). Its only reads are the
     limit tests that no walk of the class reaches.
   - **`task.model`.** A reaction and the retry of `qj` write the model
     of task `qj` only (B22 server item 5). The item jobs of `h` write
     the model of the stream task of `h`, and each visit writes the
     model of its own task (B19 server item 2). Task `qj` is not a
     stream task, not a `uh` and not a Blob task. So no step of a
     handle reads a model that a Promise step wrote, and the retry of
     `qj` reads no model that a step of a handle wrote.
   - **`modelRoot`.** Each retry sets it before each of its passes and
     reads it only after a hit at its own root (B22 server item 5, B19
     server item 2). No item walk has a hit. So each pass reads only
     the value that it set.
   - **The dedupe map.** The new keys are each `pj`, written in the
     root job, and `Tj` with its records, arrays and binary leaves,
     written in the retry of `qj`. By input items 1–2 and base item 2
     of B19, they are disjoint from the keys of every handle: each `Ih`
     and `gh`, the root of each `uh` and its path entries, and the task
     arrays and windows of every Blob leaf. So no walk of a handle
     meets a key of `pj` or `Tj`, and the retry of `qj` meets no key of
     a handle.
   - **`currentUnit` and the async store.** The reactions read and set
     neither. The retry of `qj` sets `currentUnit` only inside its frame
     (B22 server item 4). So each job of each handle and each Blob
     retry starts with `currentUnit` `null`, as in run (a).
   - **Counters, task sets and the pinged list.** The root job reserves
     `qj`, one pending unit and one task for each `j`, beside the `k`
     stream tasks of run (a). The retry of `qj` reserves only the
     definitions of `Tj`. A Promise step makes no Blob task and pings
     no task of a handle.
   - **The abort signal.** The Promise path adds no listener. The
     listeners of the handles are those of run (a).
6. **IDs.** Each job and each retry takes its IDs from the one counter
   in its own synchronous order. The proposed LLP 0156 B3 transfer would give distinct IDs across all
   handles, Blob leaves and `qj` under the admitted job and retry orders. The bound is `AB` of B5 over the
   leaves of all handles, with `AM` of LLP 0156 B10 item 2 for the
   ordinary part of run (b), which counts the Promise tokens and the
   definitions of the results. Require that bound to be at most
   `2^31 - 1`, with the length bounds of LLP 0134 B8 for the
   definitions of each `Tj`. So LLP 0100 frames every row. B23 does not
   claim that a run and run (a) or run (b) have the same order or the
   same absolute IDs.
7. **Ledger units and creators.** With the flag on, the root job reads
   the creator of each `qj` and of each stream task from `currentUnit`,
   which is the root unit there, and reads no async store (B22 server
   item 7, B19 server item 4). So the root unit is the creator of each
   `qj` and of each stream task. The creators of the Blob tasks of
   items, of each `uh` and of the Blob tasks of each `rh` are read in
   the item job or the done job of `h`, or are the unit of `uh`, as in
   B19 server item 4. No Promise step changes a value that these reads
   see (item 5). The reactions and the retry of `qj` call neither
   `resolveCreatorUnit` nor `resolveRunningUnit`. With the flag off no
   task has a unit
   (`Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`).
8. **Batches.** A batch holds Blob tasks of any handles and Promise
   tasks in ping order. Each retry runs in the unit frame of its own
   task, renders only its own model and pushes its whole block. A Blob
   retry of `h` reads no value that a Promise retry or a retry of
   another handle wrote, and a Promise retry reads no value that a Blob
   retry wrote (item 5, B19 server items 2 and 5). So a Blob retry
   pushes the rows of the same retry in run (a), and a Promise retry
   pushes the rows of the same retry in run (b), relative to the
   counter at its start.
9. **Debt and normal close.** At each job boundary `pendingChunks` is
   the sum of the terms of B19 server item 6 and one term for the
   Promise tasks: the number of `qj` whose retry has not run. When the
   retry queues the block, its units move to the term of the queued
   rows. So the response closes only at a flush end with zero units
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`),
   after every `Ch` is queued, every Blob task of every handle is
   retried, every `qj` is retried and every row is written. Each `pj`
   fulfills, so no error row is made, and each `qj` completes by its
   retry. The close is the normal close at zero pending units. The
   cache signal is aborted. The listeners of the handles act as in
   run (a) (B5), and no Promise step listens. The lifetime pending
   count adds one unit for each `qj` and the units of the definitions
   of `Tj` to that of run (a).
10. **Order.** O1–O4 of B3 are proposed with `k` chains and the block of each
    `qj` as one more block. O1 makes it contiguous. It follows the root
    job and the value reaction of `pj`. No order between it and a row
    of any handle, an input block, a `Ch` or another block follows from
    the source.
11. **Ledgers.** With the flag on, B19 server item 8 is proposed for run (a),
    and B22 server item 11 is the proposed ledger transfer for each `qj`: the only new hit is
    `Tj` at its own root, which calls no `recordUnitReference`, and no
    walk takes the Promise arm with an entry. Preserving `J1`–`J6` of LLP 0156
    B12 after each step is the proposed ledger obligation. The flag adds no ID, pending unit, row or
    wait, and the client gets the word of the ledger-off build.
12. **Counts.** Against run (a), the request has for each `j` one more
    ID, pending unit and model row at `qj`, and the IDs, pending units
    and definition rows of `Tj`. The counts of each handle, of the Blob
    leaves and of the import rows are those of run (a). The row texts,
    the bytes, the flush cuts and the absolute IDs are not claimed.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–12 do not depend on any `Nh`, also for `Nh = 0`.

**Production client.**

1. **Routing.** All IDs are distinct (server item 6). So the rows at
   `qj` and the definition rows of `Tj` route by ID to the chunk map,
   and no row of any handle has such an ID. No outcome of any handle
   and no Blob model holds `$@` (input item 3). The only marker of
   `qj` is `$@qj` in the root row. The row at `qj` reaches no
   controller (B22 client item 1). B19 client item 1 is proposed for the
   handles: no cell, outline, Blob chunk or result object is shared
   across handles.
2. **Root grant and the readiness of the results.** The parse of
   chunk 0 revives each `$@qj` by case `@`, which returns the chunk
   and adds no dependency (B22 client item 2). So the dependencies of
   chunk 0, its fill and its grant are those of run (a), in which the
   root has no edge to a cell, a `uh`, a `b` or a `bj` (B19 client
   item 3, B6). The readiness of chunk 0 and of each `qj` are
   independent:
   - The root can be granted while a `qj` is pending or a recipe. It
     is not absent, because case `@` in the parse of chunk 0 has put a
     chunk at `qj`. At the grant the field `ej` holds the chunk `qj` in
     that state, and no step of the grant reads its value.
   - Chunk `qj` has edges only to the definitions of `Tj` (B22 client
     item 4). So its row and its parse do not wait on chunk 0, on a
     stream chunk, on a cell, on a `uh`, on a `b` or on a `bj`.

   The program gets each handle and each `qj` only from the root value.
   So a call on a reader or a `then` on a `qj` comes only after the
   grant.
3. **Row of `qj`.** Client item 3 of B22 supplies the proposed transfer. Each resolve listener
   of `qj` is a function of the program.
4. **The parse of `qj` and local ranks.** Client item 4 of B22 supplies the proposed transfer:
   one call of `initializeModelChunk` with no handler, which adds no
   dependency and no listener, calls no function of the program, and
   reads and writes no buffer, latch, write index, cell, handler, slot
   or Date of any handle, no Blob chunk and no chunk of the root. Chunk
   `qj` has rank at most one. The proposed rank assignment uses B19 client item 3 with
   these chunks added: no chunk or cell of a handle and no root chunk
   has an edge to a `qj`, and no `qj` has an edge to them.
5. **Inline Promise callbacks and controller steps.** A callback of the
   program on `qj` runs in the row wake of `qj` or inline in `then`
   (B22 client item 5):
   - **Row wake.** It runs in the dispatch of the row at `qj`, after the
     parse. That row belongs to no controller, and row dispatch is not
     reentrant. So at this wake no fill and no `close` of any
     controller is active.
   - **Inline `then`.** It runs in the call of `then`, after the inline
     parse, from any function of the program. When that function is a
     callback of a reader of `h` that runs in a wake inside
     `enqueueModel` or `close` of the controller of `h`, the write
     index and the latch of `h` are those of B22 client item 5 at that
     wake: the write index is still at the woken cell in `enqueueModel`
     and for the closing cell, and already past it for a surplus cell
     in the loop of `close`
     (`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
     lines 4143–4150, 4156–4171 and 4172–4180). The parse of `qj`
     changes no state of any controller (item 4). So when the Promise
     callback runs, the buffer, the latch and the write index of every
     controller are those at the point where the reader callback
     called `then`.

   So a call from a Promise callback is a call that the program could
   make at that point from the enclosing function. For `h' ≠ h`, it
   follows the cross-handle lemmas of B19 client item 6: the
   controller of `h'` is at a step boundary, and a nested parse of a
   cell of `h'` has its own handler. For `h' = h`, it follows B18
   client item 6 for an `X` handle and LLP 0156 B6 for a single-shot
   handle, as a call from that reader callback. A `then` on another
   `qi` from a Promise callback parses `qi` with its own handler and
   changes no `qj` (item 4). B23 does not claim that every parse of a
   `qj` or every Promise callback runs outside the steps of a
   controller.
6. **Independent wakes.** The parse of `qj` has no handler, and the row
   at `qj` wakes only the function listeners of `qj` (B22 client items
   3 and 4). B19 client item 5 is proposed for the handles: a row at a `b` or
   a `bj` of `h` wakes only the reference of its own marker, and a
   blocked chunk of `h` and a blocked chunk of another handle have
   different handlers. No listener of `qj` is a reference, and no
   reference listens on `qj`. So the wake of `qj` changes no handler,
   slot, cell, client Date or client Blob of any handle and no slot of
   chunk 0, and no wake of a handle changes `qj`.
7. **Close, EOF and a late demand.** The server closes only after every
   row of every handle and every block of a `qj` (server item 9). So
   under the complete FIFO delivery of B8, EOF comes after every row.
   The proposed EOF transfer uses B19 client item 7 for the handles: the stream chunk of each
   handle calls `error`, which returns at once because `Ch` has set the
   latch, also for an `X` handle with no reader, and the candidate closure condition leaves no chunk or cell blocked
   at EOF. The proposed transfer also uses B22 client item 7 for each `qj`: at
   EOF it is a recipe or initialized with a `null` reason, so
   `settleChunkOnClose` acts on neither form, and the definitions of
   `Tj` are as each definition of the ordinary part. A root parse
   after EOF finds each `qj` in the chunk map, and a `then` after EOF
   decodes `Tj` inline. In production the response is held strongly,
   and no client call deletes an entry of its chunk map (lines 473 and
   487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`).
8. **Sites and identity.** The Date sites and the Blob sites of B19
   client item 8 are unchanged, and B23 adds for each `j` the result
   of `pj`. One parse of `qj` makes the decoded `Tj`, and each `then`
   on `qj` gets that one object. Its nodes are different objects. Each
   node is different from every decoded node of the root, of the
   ordinary part, of every `Ti` with `i ≠ j` and of every outcome of
   every handle, from every client Date and from every client Blob,
   because that parse reads only the definitions of `Tj` and no parse
   of a cell, a `uh`, a `b` or a `bj` of any handle reads a chunk of
   `qj` (B22 client item 8, items 1 and 4). The authored nodes are
   fresh and disjoint (input items 1–2). The proposed comparison would preserve the authored node partition
   in the decoded nodes across schedules.
9. **Zero readers and values that no call demands.** B19 client item 9 supplies the proposed transfer. A Promise callback reaches a cell of `h` only through a
   reader of `h`, because only a reader of `h` returns one (B19 client
   item 1). So an `X` handle with `Nh = 0` still has no reserved,
   returned or parsed cell, no client Date and no client Blob, also
   when the program calls `then` on every `qj`. B23 makes no claim for
   a cell that no call takes or for a `qj` on which the program calls
   no `then`. Such a chunk can stay a recipe that no step parses, and
   B23 does not count it as observed.
10. **Observation, agreement and liveness.** The observation of B19
    client item 10 is extended at each field `ej` by a thenable, the
    chunk `qj`, that fulfills on demand with the decoded `Tj`, with the
    partition of item 8. The proposed comparison would align completed runs on that observation, using B19 for run
    (a), by run (b) for each result (LLP 0156 B37 for `x = 0`,
    LLP 0157 B20 for `x ≥ 1`, LLP 0107 B3), and by preserving the identity relation proposed in item 8. The
    liveness obligation uses B8 under service of each reader’s demand, with, for each `j`, the
    fulfillment of `pj`, its value reaction, its ping and its batch.
    Each list is finite, so each `qj` is retried and its block is
    written before close (server item 9). A demand on `qj` after its
    row or after EOF is served inline (item 7). EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 for
each handle with `ph ≥ 2`, concern `MBTP` in the ledger-off profile of
LLP 0134 and in the pinned build with the flag on and no authored
ledger use. The steps inside each handle, the Blob work and the outcome
Dates are those of B19. Server items 1–12 show that each Promise field
is discovered once in the root job beside the `k` stream setups, that
its task has the root unit as creator with the flag on, that its
reactions and its ping read no unit and no state of a handle, that its
retry can share a batch with Blob tasks of several handles and runs in
its own frame with its own scratch state and key set, and that the
response closes normally only after every handle and every block.
Client items 1–7 show that the root does not wait on `$@`, that the
root grant and the readiness of each result are independent, that the
parse of `qj` adds no dependency and changes no state of any
controller, also when it runs inline inside a step of one controller,
that a Promise callback adds no call that the program could not make
from the enclosing function, and that EOF leaves each `qj` for a late
demand. The observation is extended by the decoded result of each
`pj`, with the partition of client item 8. Against run (a), the
request has for each `j` one more ID, pending unit and model row and
the definitions of `Tj`. The row texts, the bytes, the flush cuts and
the absolute IDs are not claimed. No new outcome shape and no ruling.

**Limits.**

- **Ordinary Dates and registry symbols beside Promise fields.**
  `MBSDT` and `MB1+SDT` of B21 with Promise fields. Not in `MBTP` or
  `MB1+TP`. B24 gives the separate classes `MBSDTP` and `MB1+SDTP`.
- **Other Promises, shared Promises, aliased results and other
  results.** Not in `MBTP`, with the first missing facts of the limits
  of B22, read for every handle.
- **Promises in other places.** A Promise at a field of a nested record
  or at an index of an array of the ordinary part, or in an outcome.
  Not in `MBTP`. The first missing fact is the key path and the dedupe
  entry of the walk that discovers it.
- **Collections, shared nodes and aliases in the rest of the ordinary
  part, hints and root Blob fields.** Not in `MBTP`, with the first
  missing facts of the limits of B19.
- **Results that no `then` demands and cells that no call demands.** No
  claim (client item 9).
- **Development and the renderer lift.** B23 does not transfer `MBTP`
  to a development profile or to the renderers of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order and byte claims.** An order between the block of a `qj` and a
  row of a handle, an input block, a `Ch` or another block, equal row
  bytes, equal flush cuts and the absolute IDs are not claimed.

### B24: Ordinary Dates, registry symbols and Promise root fields beside the outcome Dates and Blob leaves of `MBT` and `MB1+T`, `MBSDTP` and `MB1+SDTP`

Prose-only. B24 is a separate narrow claim for the inputs of B21 with
the Promise fields of B22 and B23 added. It does not widen B1–B23, and
it does not widen LLP 0107, LLP 0133,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B37–B38,
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B20–B21 or [LLP 0159](0159-flight-blob-root-fields.explainer.md)
B1–B9. It is a production claim, in both ledger profiles. It is a
positive source explanation at the pin for every finite number of
fields, readers, ordinary nodes, ordinary Dates, symbol slots, keys,
Promise fields, result nodes, items, Blob leaves, windows, outcome
Dates and calls. It reads committed source with `git show`. It uses no
build, probe, model or gate, and no model checks it. It takes the
steps inside each handle, the Blob work and the outcome Dates from B19
for `MBSDTP` and from B20 for `MB1+SDTP`, the steps of the ordinary
Dates and the symbols from B21, and the steps of one Promise field from
B22 and, across several handles, from B23. It derives again from the
source each step where a Date or symbol step meets a Promise step: the
one root job that makes the import rows and the Promise tasks, the
counter, the debt and the ledgers, the scratch state and the frames,
the two queues beside the blocks of the `qj`, the waits of chunk 0
beside `$@`, the grant of chunk 0 with a `then` on a `qj` inside it,
EOF, and the identity and zero-reader facts. This is the first missing
fact that the B22 and B23 limits name for ordinary Dates and registry
symbols beside Promise fields, for this narrow form only.

**Inputs.** An input of `MBSDTP` is an input of `MBT` of B19, and an
input of `MB1+SDTP` is an input of `MB1+T` of B20, with both of these
additions:

1. **Ordinary Dates and symbols.** At least one valid native Date or
   registry symbol is added to the ordinary part under input items 1–3
   of B21: the placement, the singly held Dates and the registry keys
   other than the element sentinel. In item 1 of B21, "the ordinary
   part" does not include a Promise field or its result. So a new value
   is not at a field `ej` of item 2 and not a node or slot of a `Tj`.
2. **Promise fields.** `nP ≥ 1` new own fields `e1`, …, `enP` of `R`,
   each with a Promise `pj` under input items 1–4 of B22 for
   `MB1+SDTP` and input items 1–2 of B23 for `MBSDTP`. So `Tj` is a
   fresh record or dense array of the LLP 0107 domain, and it holds no
   Blob, Date, registry symbol, Promise, other thenable, Map, Set, alias
   or shared node. In the disjointness item of B22 or B23, "every node
   of the ordinary part" includes every new Date of item 1.
3. **Handles.** The guards of B19 or B20 hold for each handle,
   unchanged. No outcome holds a Promise or a symbol.
4. **Bases.** Three projections are inputs of classes that are
   described above:
   - **(a) The Promise projection.** With each `pj` replaced by `null`
     at `ej`, the input is an input of `MBSDT` or `MB1+SDT` of B21
     with the same fields, reader counts, ordinary Dates, symbols, Blob
     leaves, windows, outcome Dates, outcomes and call program.
   - **(b) The Date and symbol projection.** With each new Date and
     each new symbol of item 1 replaced by `null` at its own slot, the
     input is an input of `MBTP` of B23 when `k ≥ 2` and of `MB1+TP`
     of B22 when `k = 1`, with the same Promise fields and results.
   - **(c) The no-Blob projection.** With each Blob leaf replaced by
     `null` at its own slot, the input is an input of `MET` of
     LLP 0156 B37 when `k ≥ 2` and `x = 0`, of `MXET` of LLP 0157 B20
     when `k ≥ 2` and `x ≥ 1`, of `ME1T` of LLP 0156 B38 when `k = 1`
     and `f1` is a single-shot field, and of `MXE1T` (`N ≥ 1`) or
     `MXE1T0` (`N = 0`) of LLP 0157 B21 when `f1` is an `X` field.
     Its ordinary part is an ordinary part of `M` of
     LLP 0156 B10, the LLP 0134 joint domain, which admits fulfilled
     native Promises at field slots with LLP 0107 values that are not
     thenables, valid Dates and registry symbols other than the
     sentinel in one root.
5. **Profiles.** Input item 5 of B21. The profile of LLP 0156 B1
   item 5 holds: no tee, no debug destination and no temporary
   references.

B24 adds no other premise. It keeps every other guard of B19–B23: no
Promise other than at a field `ej`, no Map, Set, alias, shared node or
shared Date, no element sentinel, no Date or symbol in a result or an
outcome other than the outcome Dates of B19 and B20, no root Blob
field, no hint, no development step, no renderer lift and no new
outcome placement.

*Exact base intersection.* `MBSDTP` and `MB1+SDTP` are the sets of
inputs that satisfy items 1–3 and 5 and whose projections (a), (b) and
(c) are in the classes of item 4. `MBSDTP` has `k ≥ 2` iterator fields
and `MB1+SDTP` has one, so they are disjoint. Each is disjoint from
`MBSDT` and `MB1+SDT` of B21, because `nP ≥ 1`, and from `MBTP` of B23
and `MB1+TP` of B22, because it has at least one ordinary Date or
symbol. With the substitutions of (a) and (b) together the input is an
input of `MBT` or `MB1+T`. Projection (a) has import rows and Blob
tasks and no Promise task. Projection (b) has Promise tasks and Blob
tasks and no import row. Projection (c) has import rows and Promise
tasks and no Blob task. So no lemma run has all three in one request,
and each step where they meet is derived below.

**Server.**

1. **The root job.** The first pass retries the root task, and one
   walk visits `R` once (B21 server item 1). At each field `fh` it
   takes the async route of B19 or B20 server item 1. At each field
   `ej` it takes the default arm of `serializeThenable` (B22 server
   item 1). At each Date slot and each symbol slot it takes the steps
   of B21 server item 1. The order of these steps is the order of the
   walk, and B24 claims no order of their IDs. The steps write these
   locations:
   - **The counter and `pendingChunks`.** The first slot of a key
     reserves one ID and adds one unit (lines 5370–5371 of
     `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`).
     The discovery of `pj` reserves `qj` and adds one unit (B22 server
     item 1). A Date step reserves none. No step of the root job reads
     the two values other than to increment them.
   - **The scratch model of the root task.** Each visit writes it
     (`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`).
     The setup of a handle reads the value of its own visit (B23
     server item 1). A Date step, a symbol step and the discovery of a
     `pj` read no model that another visit wrote.
   - **`serializedSize`.** Each key and each Date text adds its length
     (`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`,
     line 5254 of
     `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`).
     The discovery of `pj` adds nothing other than its key. The root
     frame restores the value at its end (line 7868 of
     `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
     Its only reads are the limit tests of the element and lazy arms,
     which no walk of the class reaches.
   - **`writtenSymbols` and the import queue.** Only the symbol branch
     reads or writes them. The discovery of `pj` touches neither.
   - **The dedupe map and the abortable set.** Only the discovery of
     `pj` writes them: the entry of `pj` and task `qj`. A Date step and
     a symbol step make no entry and no task.
   - **`currentUnit`.** It is the root unit in the whole root job. The
     creator read for each `qj` and each stream task reads it (B22
     server item 7, B23 server item 7). A Date step and a symbol step
     read no unit and set none (B21 server item 4).

   So a Date or symbol step and a Promise discovery read no value that
   the other wrote, other than the counter and `pendingChunks`. The root
   row holds the by-value marker of a key at each symbol slot, `$D` at
   each Date slot and `$@qj` at each `ej`. The root job makes the
   stream tasks and the `nP` Promise tasks and no other task, and it
   queues the `|S|` import rows of B21 server item 1 and no other
   import row.
2. **Reactions and Promise retries.** B22 server items 2 and 4, and
   B23 server items 2 and 4, describe the proposed transfers for each `pj`. The value reaction
   writes only `status` and `value` of `pj` and the model of task `qj`.
   The retry of `qj` renders only `Tj`, which holds no symbol and no
   Date (input item 2). So the retry does not take the symbol branch,
   reads and writes no `writtenSymbols` and pushes no import row. It
   runs in its own unit frame and restores `serializedSize` (lines
   7746 and 7868). So the import rows of the request are exactly those
   of the root job, as in projection (a).
3. **Handles and the Blob work.** B21 server item 2 is proposed for the Date
   and symbol steps, and B22 server item 5 or B23 server item 5 holds
   for the Promise steps. No step of a handle, a Blob read or a Blob
   retry reaches a symbol slot, a Date slot of the ordinary part, a
   `pj` or a node of a `Tj` (input items 1–3). The root job ends before
   every job of a handle, every reaction and every batch. So the steps
   inside each handle and of the Blob work are those of projection (a)
   and projection (b), relative to the counter at their start.
4. **IDs and bound.** Each job and each retry takes its IDs from the
   one counter in its own synchronous order. The proposed LLP 0156 B3 transfer would keep IDs for handles, Blob
   leaves, symbol keys and `qj` distinct under the admitted job and
   retry orders. The bound is `AB` of B5
   with `AM` of LLP 0156 B10 item 2 for the ordinary part of projection
   (c), which counts the term `|S|`, the Promise tokens and the
   definitions of the results. Require that bound to be at most
   `2^31 - 1`, with the length bounds of LLP 0134 B8 for the
   definitions of each `Tj`. So LLP 0100 frames every row. B24 does
   not claim the order or the absolute IDs of a projection.
5. **Ledgers.** With the flag on, the root job runs with `currentUnit`
   set to the root unit. A Date step and a symbol step read no unit and
   call no ledger code (B21 server item 4). The root unit is the
   creator of each `qj` and each stream task (item 1). The retry of
   `qj` runs in its own frame, and its only hit is `Tj` at its own
   root, which calls no `recordUnitReference` (B22 server item 11).
   The ledger queue is empty, so the ledger loop of each flush writes
   nothing and does not return (B21 server item 4). Preserving `J1`–`J6` of
   LLP 0156 B12 after each step is the proposed ledger obligation. The flag adds no ID, pending
   unit, row or wait, and the client gets the word of the ledger-off
   build.
6. **Debt and normal close.** At each job boundary `pendingChunks` is
   the sum of the terms of B19 or B20 server item 6, with the import
   rows that no flush has written in the term of the queued rows (B21
   server item 5), and one term for the Promise tasks: the number of
   `qj` whose retry has not run (B22 server item 9). The import loop
   and the regular loop each remove one unit for each row that they
   write (line 8053 and lines 8148–8186 of
   `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
   The response closes only at a flush end with zero units
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
   So it closes only after every import row, every block of a `qj`,
   every other regular row, every `C` and every Blob task. Each `pj`
   fulfills, so no error row is made, and the close is the normal close
   of B22 server item 9 and B23 server item 9. The lifetime pending
   count is that of projection (a) plus one unit for each `qj` and the
   units of the definitions of each `Tj`.
7. **The two queues and the flushes.** The import rows are on the
   import queue. The block of each `qj`, its definition rows and its
   model row, is on the regular queue, contiguous (B22 server item 10,
   O1). A batch that retries a `qj` calls `flushCompletedChunks`
   (lines 7909–7910 of
   `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`),
   which runs the import loop before the regular loop. But a flush with
   no destination writes no row
   (`Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`),
   and a false write in the import loop clears `request.destination`
   and keeps the local destination for the later loops of that flush
   (B21 server item 6). So B24 claims no particular rows for a
   particular flush. It claims no order between an import row and a
   block of a `qj`, and none between an import row and any other
   regular row. It claims only FIFO inside each queue, O1–O4 of B3 for
   the regular rows with each block of a `qj` as one more block, and
   that every import row and every block precedes close (item 6).
8. **Counts.** Against projection (a), the request has for each `j` one
   more ID, pending unit and model row at `qj`, and the IDs, pending
   units and definition rows of `Tj`. Against projection (b), it has
   `|S|` more IDs, pending units and import rows. The rows of each
   handle and of the Blob leaves by role and owner are those of both
   projections. The row texts, the bytes, the flush cuts and the
   absolute IDs are not claimed.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–8 do not depend on the reader counts, also with no reader.

**Production client.**

1. **Routing.** All IDs are distinct (server item 4). An import row
   routes to its symbol ID, and the row at `qj` and the definition rows
   of `Tj` route to their IDs (B21 client item 1, B22 client item 1).
   No row of a handle has such an ID. No outcome and no Blob model
   holds `$@` or a symbol marker (input item 3). Each symbol ID and
   each `qj` occurs only in the root row.
2. **Waits of chunk 0.** Chunk 0 is parsed at most once (lines
   1205–1213 of
   `Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
   In that parse each symbol slot takes one of the three cases of B21
   client item 3, and each field `ej` takes case `@`, which calls
   `getChunk` and returns the chunk with no wait (lines 3084–3094 of
   `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`,
   B22 client item 2). So each symbol slot that finds its chunk
   pending adds one dependency and one reference, also when another
   slot of the same key waits on the same chunk, and no `$@` adds a
   dependency. The dependencies of chunk 0 wait only on symbol chunks,
   not on a `qj`, a definition of a `Tj`, a cell, a `uh`, a `b` or a
   `bj`. Their number depends on the schedule, and B24 claims no equal
   count across schedules or against a projection.
3. **Symbol wakes.** B21 client item 4 supplies the proposed transfer. Each reference on a
   symbol chunk belongs to the handler of chunk 0. A symbol wake writes
   only its own slot of chunk 0 and reads or writes no `qj`, no
   definition of a `Tj` and no state of a controller.
4. **The grant of chunk 0 and the state of each `qj`.** The grant is
   one of the cases (a), (b) and (c) of B21 client item 5: the dispatch
   of row 0, the dispatch of the import row that removes the last
   dependency, or a `then` of the program on a recipe chunk 0. It needs
   no row at a `qj` and no definition of a `Tj`. At the grant each
   chunk `qj` is pending or a recipe. It is not absent, because case
   `@` in the parse of chunk 0 has put a chunk at `qj`
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   It is not initialized, because only a `then` of the program parses
   it (B22 client item 3), and the program gets `qj` only from the root
   value (B23 client item 2). So the readiness of chunk 0 and of each
   `qj` are independent, as in B23 client item 2.
5. **A `then` on a `qj` inside an import-row grant.** In case (b), the
   listener of chunk 0 runs inside these calls, in this order: the
   dispatch of the import row, `resolveModel` at its ID
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`),
   `resolveModelChunk` of the symbol chunk, which parses it and then
   calls `wakeChunkIfInitialized` (lines 1038 and 1040 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`),
   `wakeChunk` of the symbol chunk
   (`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`),
   `fulfillReference` of the last reference, which writes its slot and
   removes the last dependency (lines 2273–2274 of
   `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`),
   `initializeChunkIfUnblocked`
   (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`),
   and `initializeBlockedChunk`, which sets chunk 0 to `INITIALIZED`
   and calls `wakeChunk` with the listeners of chunk 0 (lines
   2028–2032 of
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   This reference is the last listener of the symbol chunk: each
   listener of a symbol chunk is a reference of the handler of chunk 0
   (item 3), each counts one dependency, and the count is zero only
   when every reference is fulfilled.

   The listener can call `then` on a `qj`
   (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`):
   - **`qj` pending.** The callback is queued (lines 372–380). It runs
     later in the row wake of `qj` (B22 client item 5).
   - **`qj` a recipe.** `then` parses `qj` inline (lines 333–336) and
     then calls the callback in the same call (lines 366–371). The
     parse is one call of `initializeModelChunk`, which saves and
     restores `initializingHandler` and `initializingChunk` (lines
     1338, 1339, 1354 and 1356 of
     `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`),
     starts with no handler, adds no dependency and leaves `qj`
     initialized (B22 client item 4). It reads and writes no slot or
     handler of chunk 0, no symbol chunk and no listener list other
     than that of `qj`.
   - **`qj` initialized.** An earlier listener of chunk 0 in the same
     wake, or an earlier `then` in this listener, has parsed `qj`.
     `then` calls the callback at once (lines 366–371), with no parse
     and no new listener.

   After the callback returns, the remaining steps of these calls are
   the calls of the other listeners of chunk 0, which are calls of the
   program, the returns of `initializeBlockedChunk`,
   `initializeChunkIfUnblocked` and `fulfillReference`, the end of the
   loop of the symbol chunk, which has no listener left, and the end of
   the dispatch. Other than those calls of the program, these steps
   read only the two listener lists that `wakeChunk` took. A `then` on the
   initialized chunk 0 calls its callback at once and adds no listener
   (lines 366–371), and the program holds no symbol chunk. So no
   remaining step reads a value that the parse of `qj` or the callback
   wrote. The import row is not a row at a stream ID, and row dispatch
   is not reentrant, so no fill and no `close` of a controller is
   active (B21 client item 5). A call on a handle from the callback is
   a call of the program at that point, under B19 client item 6 or B20
   client item 7, as from the listener of chunk 0. In cases (a) and (c)
   of the grant, and for a `then` on a `qj` from a reader callback
   inside a step of a controller, B22 client item 5 and B23 client item
   5 supply the proposed inline transfers, because no symbol chunk takes part.
6. **Independent wakes.** There are three kinds of wake, and each kind
   acts on its own chunks. An import row wakes only references of
   chunk 0 (item 3). The row at `qj` wakes only function listeners of
   `qj` (B22 client items 3 and 6). A row of a handle wakes only
   references of the parses of that handle (B21 client item 6, B19
   client item 5 or B20 client item 6). No reference listens on a `qj`,
   and no listener of a `qj` is a reference. So no wake of one kind
   changes a handler, slot, cell, client Date, client Blob or chunk of
   another kind.
7. **One parse per chunk and local ranks.** Chunk 0 is parsed once,
   each symbol chunk and each `qj` at most once, because only a recipe
   is parsed and a parse leaves it initialized. The cells and the `uh`
   are as in B19 client item 4 or B20 client item 5. Symbol chunks have
   rank zero (B21 client item 2), and each `qj` has rank at most one
   with edges only to the definitions of `Tj` (B22 client item 4).
   Case `@` gives chunk 0 no edge to a `qj`. So chunk 0 has rank at
   most one, the proposed local-rank transfer adds these chunks to B19 client
   item 3 or B20 client item 4 while requiring disjoint reach for
   chunk 0, each `qj` and the cells.
8. **Close, EOF and a late demand.** The server closes only after every
   import row, every block of a `qj` and every row of every handle
   (server item 6). So under the complete FIFO delivery of B8, EOF comes
   after every row. At EOF chunk 0 is a recipe or `INITIALIZED`, not
   `BLOCKED` (B21 client item 7). Each symbol chunk and each `qj` is a
   recipe or initialized with a `null` reason (B21 client item 7, B22
   client item 7). So `settleChunkOnClose` acts on none of them (lines
   1548, 1553 and 1557 of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   The handles are as in B19 client item 7 or B20 client item 8. Every
   symbol ID and every `qj` has a chunk before EOF, so a root parse
   after EOF makes no error chunk for them (lines 1968–1983 of
   `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   A first demand of the root after EOF parses chunk 0 with no
   dependency and grants it in that `then` (case (c)). A `then` on a
   `qj` after EOF decodes `Tj` inline. In production the response is
   held strongly, and no client call deletes an entry of its chunk map
   (lines 473 and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`).
9. **Sites and identity.** The sites are those of B21 client item 8
   and of B22 or B23 client item 8, together:
   - **Ordinary Dates.** One client Date for each source slot, made by
     the one parse of chunk 0.
   - **Outcome Dates and Blobs.** By handle, designated cell and path,
     as B19 client item 8 or B20 client item 9 states.
   - **Symbols.** `Symbol.for` of its key at each symbol slot, so two
     slots hold the same value exactly when their keys are equal.
   - **Results.** One decoded `Tj` for each `j`, made by the one parse
     of `qj`, with distinct nodes.

   A node of a decoded `Tj` is different from each ordinary client Date,
   because the parse of `qj` reads only the definitions of `Tj`, and
   the parse of chunk 0 reads no chunk of `qj` other than through case
   `@`, which returns the chunk and not its value. It is also different
   from each outcome client Date, each client Blob and each other
   decoded node (B22 or B23 client item 8). The authored values are
   fresh, singly held and disjoint (input items 1–2). The proposed comparison would preserve the authored partition in
   the decoded values across schedules.
10. **Zero readers and values that no call demands.** B19 client item 9
    or B20 client item 10 supplies the proposed transfer. The ordinary Dates and the symbols are
    decoded from chunk 0 and the symbol chunks, and the results from
    the chunks `qj`, not from a cell. So an `X` handle with no reader
    still has no reserved, returned or parsed cell, no client Date and
    no client Blob, also when the program calls `then` on every `qj`.
    B24 makes no claim for a cell that no call takes or for a `qj` on
    which the program calls no `then`.
11. **Observation, agreement and liveness.** The observation of B19
    client item 10 or B20 client item 11 is extended at each ordinary
    Date slot and each symbol slot as B21 client item 10 states, and at
    each field `ej` as B22 or B23 client item 10 states. The proposed comparison would align completed runs on that observation, using B21 for projection (a), by B22 or B23 for
    projection (b), by LLP 0133 B4 and LLP 0107 B3 for the symbols and
    the results, and by preserving the proposed relation of item 9.
    The liveness obligation uses B8 under service of the root and each reader’s demand, with,
    for each `j`, the fulfillment of `pj`, its value reaction, its ping
    and its batch. The root needs only the import rows and row 0, which
    the server writes before close. EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 for
each handle with `ph ≥ 2`, concern `MBSDTP` and `MB1+SDTP` in the
ledger-off profile of LLP 0134 and in the pinned build with the flag
on and no authored ledger use. The steps inside the handles, the Blob
work and the outcome Dates are those of B19 and B20. One root job
reserves the IDs and units of the symbol keys and of the `qj`, and its
Date, symbol and Promise steps share only the counter and
`pendingChunks`. The retries of the `qj` push no import row. The
ledgers, the scratch state and the frames are independent. Each
distinct key costs one ID, one pending unit and one import row, and
each `j` costs one ID, one pending unit, one model row and the
definitions of `Tj`. No order between an import row and a regular row,
also a block of a `qj`, is claimed, and no flush is claimed to write a
particular row. Chunk 0 waits once for each pending symbol slot and
never on `$@`. At the grant each `qj` is pending or a recipe. A `then`
on a `qj` inside an import-row grant parses `qj` and runs its callback
with no controller step active and no effect on the remaining steps of
that dispatch. Each chunk is parsed at most once, EOF leaves chunk 0,
each symbol chunk and each `qj` for a late demand, and the observation
is extended by the ordinary Dates, the symbols and the decoded results
with the partition of client item 9. The dependency counts, the row
texts, the bytes, the flush cuts and the absolute IDs are not claimed.
No new outcome shape and no ruling.

**Limits.**

- **Dates and symbols in results.** A Date or a registry symbol in a
  `Tj`. Not in B24. B26 gives valid singly held Dates at field and
  index slots of a `Tj` as the separate classes `MBSDTPD` and
  `MB1+SDTPD`. B27 gives result symbols only for `MB1+TP`, as
  `MB1+TPS`. For a symbol in a result of `MBSDTP` or `MB1+SDTP` the
  first missing fact is the one `writtenSymbols` map across the root
  job and the retries, and the one wake loop of a symbol chunk with
  references of chunk 0 and of the `qj` (B27 limits). B30 gives it as
  `MBSDTPS` and `MB1+SDTPS`, and with result Dates as `MBSDTPDS` and
  `MB1+SDTPDS`.
- **Other Promises, shared Promises, aliased results, other results
  and Promises in other places.** Not in B24, with the first missing
  facts of the limits of B22 and B23.
- **Shared ordinary Dates, the element sentinel and other leaves.** Not
  in B24, with the first missing facts of the limits of B21.
- **Collections, shared nodes and aliases in the ordinary part, hints
  and root Blob fields.** Not in B24, with the first missing facts of
  the limits of B19 and B20.
- **Values that no call demands.** No claim (client item 10).
- **Development and the renderer lift.** B24 does not transfer
  `MBSDTP` or `MB1+SDTP` to a development profile or to the renderers
  of [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order, flush and count claims.** An order between an import row and
  a regular row, also a block of a `qj`, an order between blocks, the
  rows that a particular flush writes, and equal dependency counts
  across schedules are not claimed.
- **Byte claims.** The bytes of a Date text without DS, equal row
  bytes, equal flush cuts and the absolute IDs are not claimed.

### B25: Valid Dates in the Promise results of `MB1+TP`, `MB1+TPD`

Prose-only. B25 is a separate narrow claim for the inputs of `MB1+TP`
of B22 whose Promise results also hold valid Dates. It does not widen
B1–B24, and it does not widen LLP 0107, LLP 0133,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B38,
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B21 or [LLP 0159](0159-flight-blob-root-fields.explainer.md) B1–B9.
It is a production claim, in both ledger profiles. It is a positive
source explanation at the pin for every finite number of readers,
ordinary nodes, Promise fields, result nodes, result Dates, items,
Blob leaves, windows, outcome Dates and calls. It reads committed
source with `git show`. It uses no build, probe, model or gate, and no
model checks it. It takes the steps inside the handle, the Blob work,
the outcome Dates and the ordinary part from B20, and the steps of
each Promise field from B22. It derives again from the source each
step where a Date in a result meets them: the two passes of the retry
of `qj`, the scratch state, the dedupe keys, the ledgers, the size,
the IDs and the debt, the parse of `qj`, its readiness edges, its
inline `then`, EOF and the identity of each client Date by result
owner. This is the first missing fact that the B22 limits name for a
Date in a result, for this narrow form only.

**Inputs.** An input of `MB1+TPD` is an input of `MB1+T` of B20 with
the Promise fields `e1`, …, `enP` (`nP ≥ 1`) of B22. Input items 1, 2,
4 and 6 of B22 hold. Input item 3 of B22 holds with these result Dates
added, and item 3 below replaces input item 5 of B22:

1. **Placement.** Let `Tj` be the value of `pj`. `pj` fulfills
   directly with `Tj`, and it does not reject. `Tj` is a record or a
   dense array. It is not a thenable and not a Date. At least one own
   field of a record, or own index of a dense array, of some `Tj` holds
   a Date, a **result Date**. That record or array can be `Tj` itself.
   Every other slot and node of `Tj` satisfies input item 3 of B22: the
   LLP 0107 records, dense arrays, scalars, text and native binary
   leaves of base item 2 of B20, with the key restrictions of LLP 0107,
   also at the key of a result Date, and no shared node. So no `Tj` is
   a whole Date, and no `Tj` holds a Blob, a registry symbol, a
   Promise, another thenable, a Map, a Set or an alias.
2. **Valid, singly held Dates.** Each result Date is a valid native
   Date of the request realm with the native `toJSON` and no added
   properties, as input item 2 of B21 and LLP 0133 admit it. Its time
   value does not change during the request. It is held by its one
   slot only. It is disjoint from `R`, `I1`, `g1`, every `pi`, every
   other node of every `Ti`, every other result Date, every node of the
   ordinary part, every outcome node, every outcome Date, every Blob
   leaf and every window view of B1 item 5.
3. **Bases.** Two projections are inputs of classes that are already
   described above:
   - **(a) The result-Date projection.** With each result Date replaced
     by `null` at its own slot, the input is an input of `MB1+TP` of
     B22 with the same ordinary part, Promise fields, reader count,
     Blob leaves, windows, outcome Dates, outcomes and call program.
   - **(b) The no-Blob projection.** With each Blob leaf replaced by
     `null` at its own slot, the input is an input of `ME1T` of
     LLP 0156 B38 when `f1` is a single-shot field, of `MXE1T` of
     LLP 0157 B21 when `f1` is an `X` field with `N ≥ 1` readers, and
     of `MXE1T0` when `N = 0`.

   DS of LLP 0159 B26 is needed only for a claim that compares the
   bytes of a Date text.

*Admission of projection (b).* B25 does not assume it. The handle, the
outcome Dates and the rest of the ordinary part are those of
projection (b) of B22, which is in these classes. Only the results
change. Item 2 of `ME1` of LLP 0156 B38, which `MXE1` of LLP 0157 B21
reads with its list of families and no other, admits a successful
native Promise at a slot that LLP 0107 admits, fulfilled with a value
of that list that is not a thenable, and a valid native Date with no
added properties at an ordinary field, index or result slot, as
LLP 0133 admits it. LLP 0133 admits a valid Date at a plain field or a
dense index of an LLP 0107 record or array (LLP 0133 B1 and its
Boundary contract), and a Promise result is such a record or array.
Its B4 example puts Dates at fields of Promise results. So each `Tj`
with its result Dates is a value of that list, and `pj` is a Promise
of that list at a field slot of `R`. B10 items 1–3 of LLP 0156 hold:
each `pj` has no `status` before its discovery (input item 1 of B22),
each result Date has the native `toJSON` (input item 2), a Date adds no
term to the bound `AM` (LLP 0133 B2), and the disjointness holds by
input item 2 and input item 4 of B22. Input item 2 of `ME1T` holds,
because each outcome Date is disjoint from every Promise and its
result, also from each result Date (input item 2). Item 3 of `ME1`
holds, because the projection has no Blob. `ME1T` and `MXE1T` do not
require that a Date of the ordinary part is singly held, so the
projection is in a subclass. So the admission is exact, and B25 needs
no narrower class.

B25 adds no other premise. It keeps every other guard of B20 and B22:
no Date or symbol in the ordinary part outside the results, no whole
Date result, no symbol, Blob, Promise, other thenable, Map, Set, alias
or shared node in a result, no shared, aliased or other Promise, no
root Blob field, no hint, no development step, no renderer lift and no
new outcome placement.

*Exact base intersection.* `MB1+TPD` is the set of inputs that satisfy
items 1–2 and input items 1, 2, 4 and 6 of B22, and whose projections
(a) and (b) are in the classes of item 3. It is disjoint from
`MB1+TP`, because it has at least one result Date, and from every
other class of B1–B24, because none of them has a Date in a result.
With both substitutions the input is in projection (b) of B22.
Projection (a) has Blob tasks and Promise tasks and no result Date.
Projection (b) has Promise tasks with result Dates and no Blob task. So
no lemma run has a Blob task and a result Date in one request, and each
step where they meet is derived below.

**Server.**

1. **Root job, reactions and pings.** The root job visits `pj` once and
   reads no node of `Tj` (B22 server item 1). The value reaction sets
   the model of task `qj` to `Tj` and pings it, and it reads no node of
   `Tj` (B22 server item 2). So no step visits a result Date before the
   retry of `qj`, and B22 server items 1–3 are the proposed transfers.
2. **First pass: no child visit.** The retry of `qj` renders `Tj` with
   the destructive form and the shared empty root as parent (lines
   7763–7769 of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   This pass does not call `resolveModel`, so it calls no `toJSON`.
   `Tj` is not a Date. Its type tests read the keys `$$typeof` and
   `then`, which the LLP 0107 key restrictions exclude from an own
   field, the symbol keys of the iterators, which a record of LLP 0107
   does not own, and the text key `@@iterator`. A result Date at that
   key is not a function, so `getIteratorFn` returns `null`, as for the
   `null` of projection (a)
   (`Source packages/shared/ReactSymbols.js:57@f732f2ad70f3`). So the
   tests take the branches of projection (a). For a record the pass takes the prototype test and
   returns `Tj` itself (lines 5201–5212 and 5247 of
   `Source packages/react-server/src/ReactFlightServer.js:5197@f732f2ad70f3`).
   For a dense array it calls `renderFragment` (line 5095 of
   `Source packages/react-server/src/ReactFlightServer.js:5094@f732f2ad70f3`),
   which returns the array itself, because the key path of `qj` is
   `null` (lines 2677 and 2732 of
   `Source packages/react-server/src/ReactFlightServer.js:2656@f732f2ad70f3`,
   B22 server item 1). So the first pass visits no child of `Tj` and
   no result Date. The rest of the pass is that of B22 server item 4.
3. **Row walk: one `toJSON` for each slot.** `emitChunk` renders the row
   walk with the parent `{'': Tj}`
   (`Source packages/react-server/src/ReactFlightServer.js:7685@f732f2ad70f3`).
   The hit of `Tj` at its own root returns `Tj` itself (B22 server
   item 4). `resolveModel` then visits each own index and each own
   field of each node of `Tj` once, in order (lines 3657–3689 of
   `Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`),
   because `Tj` has no shared node. At a slot that holds a result Date
   it calls the native `toJSON` of the Date once, with the key as
   argument
   (`Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`).
   The value is the ISO text of the valid Date, which ends in `Z`.
   `renderModel` adds the length of the key to `serializedSize`
   (`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`).
   The destructive walk writes the text to the scratch model of task
   `qj`
   (`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`)
   and takes the string arm. The arm adds the length of the text to
   `serializedSize`, finds a Date at the parent slot and returns `$D`
   and the text (lines 5254–5261 of
   `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4089@f732f2ad70f3`).
   This return comes before the long-text test, and before the symbol
   branch
   (`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`).
   `resolveModel` does not descend into a string (line 3653). So a
   result Date never reaches the object arm. It gets no dedupe lookup,
   no path entry, no task and no definition. It reserves no ID, adds no
   pending unit, queues no row and calls no `recordUnitReference`,
   `resolveRunningUnit` or symbol step. The retry walks `Tj` once and
   completes its task with no suspension (B22 server item 4). No other
   walk reaches a result Date (input item 2). So each result Date gets
   exactly one `toJSON` call in the request.
4. **No shared state.** A result Date step writes only
   `serializedSize` and the scratch model of task `qj`.
   - **`serializedSize`.** The retry saves it and restores it (lines
     7746 and 7868 of
     `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
     Its only reads are the limit tests of the element and lazy arms
     (B20 server item 2), which no walk of the class reaches.
   - **`task.model`.** It is the model of task `qj` only, which no
     other step reads (B22 server item 5).

   A result Date step reads no `modelRoot`, dedupe entry, unit, async
   store, counter, `pendingChunks`, task set, pinged list,
   `writtenSymbols` or import queue, and it writes none of them. So the
   keys of the retry of `qj` are those of projection (a), with no Date,
   and B22 server item 5 is proposed with the result Dates. No Date ledger,
   Date dedupe and Date state is shared across slots, results or
   handles.
5. **Frames, batches, IDs, debt and close.** The retry with its result
   Dates is one synchronous step in the unit frame of `qj` (lines
   7714–7726 of
   `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
   It pushes the same block as in projection (a): the definition rows
   of `Tj` and then the model row at `qj`. Only the text of that model
   row differs, with `$D` and a text in place of each `null`. The proposed server transfer uses B22 items 3 and 6–10. The IDs are those of
   projection (a) relative to the counter at each step. The bound is
   `AB` of B5 with `AM` of LLP 0156 B10 item 2 for the ordinary part of
   projection (b), in which a Date adds no term. The debt has one term
   for each `qj` whose retry has not run, and the response closes
   normally only after every block.
6. **Ledgers.** B22 server item 11 supplies the proposed transfer. A result Date step calls no
   ledger code (item 3), and `$D` is not the ledger case `$y`. So
   Preserving `J1`–`J6` of LLP 0156 B12 after each step is the proposed ledger obligation. The flag adds no ID,
   pending unit, row or wait, and the client gets the word of the
   ledger-off build.
7. **Counts.** Against projection (a), the request has the same IDs,
   pending units and rows by role and owner. The row texts, the bytes,
   the flush cuts and the absolute IDs are not claimed. The bytes of a
   Date text are claimed only with DS.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–7 do not depend on `N`, also for `N = 0`.

**Production client.**

1. **Routing.** B22 client item 1 supplies the proposed transfer. A result Date is inside the
   row at `qj`. It has no row and no ID.
2. **The parse of `qj`: no readiness edge.** The parse is one call of
   `initializeModelChunk` (B22 client item 4). It calls `parseModel`
   (line 1347 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`),
   which parses the JSON and revives the value
   (`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`).
   `reviveModel` visits each own index and field once, and gives each
   text that starts with `$` to `parseModelString` (lines 6521–6523 of
   `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
   A `$D` text takes case `D`, which returns a new Date of the parsed
   text
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   Case `D` makes no lookup, chunk, dependency, listener or wait, and it
   reads no handler. So the handler stays `null`, and the parse
   initializes `qj` with a `null` reason as in B22 client item 4. `qj`
   keeps edges only to the definitions of `Tj`, so it has rank at most
   one. No chunk of the root or of the handle has an edge to `qj`, and
   `qj` has none to them.
3. **One parse, one client Date for each slot.** `qj` is parsed at
   most once (B22 client item 4). Each client Date of `Tj` is made in
   that parse by its own `new Date` step, at its slot, before `qj` is
   initialized. No later step makes, moves or replaces one, because the
   parse adds no reference and no other step writes a node of the
   decoded `Tj` (B22 client items 4 and 6). Each `then` on `qj` gets the
   one decoded `Tj` with the same client Dates (lines 366–371 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
4. **Row wake and inline `then`.** B22 client item 5 is the proposed transfer.
   A parse of `qj` in an inline `then` inside a fill or `close` of the
   controller now also runs case `D`, which reads and writes no buffer,
   latch, write index, cell, handler, slot or Date of the handle, no
   Blob chunk and no chunk of the root. So the write index and the latch
   at each wake are those of B22 client item 5, and a callback on `qj`
   adds only calls that the program could make from a callback of a
   reader.
5. **Wakes, EOF and a late demand.** B22 client items 6 and 7 supply the proposed transfer. At
   EOF `qj` is a recipe or initialized with a `null` reason. A `then`
   after EOF parses a recipe `qj` inline with its result Dates and
   calls the callback in the same call. Case `D` reads no chunk, so EOF
   changes no result Date.
6. **Sites and identity.** The sites are those of B22 client item 8,
   and B25 adds the **result Date sites**: the pairs `(j, p)`, where
   `p` is the path of a result Date slot in `Tj`. The owner of a site
   is the result of `qj`, and its slot is the container and key of `p`
   (LLP 0133 B1). Each site has one parse and one `new Date` step, so
   one client Date. Different sites give different steps, so different
   objects. A result client Date is made by the parse of `qj`, and an
   outcome client Date by the parse of a cell or of a `u` (B20 client
   item 9). So they are different objects. Each result client Date is
   also different from each client Blob, from each authored Date and
   from every other decoded node. The authored result Dates are singly
   held and disjoint (input item 2). The proposed comparison would preserve the authored partition in
   the decoded values across schedules. Equal
   epochs are not an alias test. Each client Date has the authored time
   value, with no DS (LLP 0133 B1, LLP 0159 B26).
7. **Zero readers and values that no call demands.** B22 client item 9 supplies the proposed transfer. The result Dates are decoded from the chunks `qj`, not from a
   cell. So an `X` field with no reader still has no client Date and no
   client Blob of its handle. B25 makes no claim for a `qj` on which
   the program calls no `then`, or for a cell that no call takes.
8. **Observation, agreement and liveness.** The observation of B22
   client item 10 is extended at each result Date site by a native Date
   of the client realm with the authored time value, at the same own
   key or index. The proposed comparison would align completed runs on that observation, using B22 for projection (a),
   by projection (b) for the decode of each result (LLP 0133 B1 and B4
   with ledgers off, LLP 0156 B12 with the flag on), and by the
   identity relation proposed in item 6. The liveness obligation uses
   B22 client item 10. A result
   Date adds no step that needs service, and EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 when
`p1 ≥ 2`, concern `MB1+TPD` in the ledger-off profile of LLP 0134 and
in the pinned build with the flag on and no authored ledger use. The
steps inside the handle, the Blob work and the outcome Dates are those
of B20, and the steps of each Promise field are those of B22. The first
pass of the retry of `qj` visits no child of `Tj`. Its row walk calls
`toJSON` once for each result Date slot and makes `$D`, with no dedupe
lookup, ledger step, ID, pending unit, row or state shared with another
slot, result or handle. The parse of `qj` makes one client Date for
each slot, adds no readiness edge and changes no state of the
controller, also inline inside a controller step, and EOF leaves it for
a late demand. The observation is extended by the result Dates, by
result owner and slot. Against projection (a), the request has the
same IDs, pending units and rows by role and owner. The row texts, the
bytes, the flush cuts and the absolute IDs are not claimed. No new
outcome shape and no ruling.

**Limits.**

- **Several iterator fields, ordinary Dates and registry symbols.**
  `MBTP` of B23 and `MBSDTP` and `MB1+SDTP` of B24 with result Dates.
  Not in `MB1+TPD`. B26 gives them as separate classes.
- **A whole Date result.** Not in `MB1+TPD`. The first pass sees the
  Date itself and returns a string (lines 5197–5198 of
  `Source packages/react-server/src/ReactFlightServer.js:5197@f732f2ad70f3`),
  so the first missing fact is the untagged model row of that string
  at `qj` (lines 7813–7818 of
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`)
  in place of the row walk, as in the limits of B22. B31 gives it, with
  no result Date at a slot, as `MB1+TPWD`: `MB1+T` with Promise fields
  of the form of B22, each fulfilled with a distinct valid whole Date.
- **Shared result Dates.** A Date held by two slots, or by a result slot
  and another slot. Not in `MB1+TPD`. The first missing fact is the
  partition of LLP 0133 B1 by result owner and slot beside the outcome
  Dates and the Blob work, with the round-trip loss of R-092, as in the
  limits of B21.
- **Other leaves and nodes in a result.** A registry symbol, a Blob, a
  Promise, a collection, an alias, an invalid Date or a Date with added
  properties. Not in `MB1+TPD`, with the first missing facts of the
  limits of B21 and B22. B27 gives result symbols with no result Date
  as `MB1+TPS`. B28 gives result symbols beside result Dates as
  `MB1+TPDS`.
- **Values that no call demands.** No claim (client item 7).
- **Development and the renderer lift.** B25 does not transfer
  `MB1+TPD` to a development profile or to the renderers of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order and byte claims.** The bytes of a Date text without DS, an
  order between the block of a `qj` and another row, equal row bytes,
  equal flush cuts and the absolute IDs are not claimed.

### B26: Valid Dates in the Promise results of `MBTP`, `MBSDTP` and `MB1+SDTP`, `MBTPD`, `MBSDTPD` and `MB1+SDTPD`

Prose-only. B26 is a separate narrow claim for the inputs of `MBTP` of
B23 and of `MBSDTP` and `MB1+SDTP` of B24 with the result Dates of
B25. It does not widen B1–B25, and it does not widen LLP 0107,
LLP 0133, LLP 0156 B37–B38, LLP 0157 B20–B21 or LLP 0159 B1–B9. It is
a production claim, in both ledger profiles. It is a positive source
source explanation at the pin for every finite number of fields, readers,
ordinary nodes, ordinary Dates, symbol slots, keys, Promise fields,
result nodes, result Dates, items, Blob leaves, windows, outcome Dates
and calls. It reads committed source with `git show`. It uses no
build, probe, model or gate, and no model checks it. It takes the steps
of B23 and B24, and from B25 only server items 1–4 and client items
2–3, which name no handle, no ordinary Date and no symbol. It derives
again each step of B23 and B24 that reads a fact of the retry or the
parse of a `qj`: the import rows of the retries, the inline `then`
inside a controller step and inside an import-row grant, and the
identity of the three kinds of client Date.

**Inputs.**

1. **`MBTPD`.** An input of `MBTP` of B23 whose results hold result
   Dates under input items 1–2 of B25, with `Ih`, `gh` and the outcome
   nodes of every handle `h` in place of `I1`, `g1` and the outcome
   nodes in input item 2 of B25.
2. **`MBSDTPD` and `MB1+SDTPD`.** An input of `MBSDTP` or `MB1+SDTP` of
   B24 whose results hold result Dates under input items 1–2 of B25,
   read for every handle as in item 1. In input item 2 of B25, "every
   node of the ordinary part" includes every ordinary Date and is
   disjoint from every result Date. An ordinary Date is not in a result
   (B24 input item 1).
3. **Bases.** These projections are inputs of classes that are already
   described above:
   - **`MBTPD`.** (a) With each result Date replaced by `null`, an
     input of `MBTP` of B23. (b) With each Blob leaf replaced by
     `null`, an input of `MET` of LLP 0156 B37 when `x = 0`, and of
     `MXET` of LLP 0157 B20 when `x ≥ 1`.
   - **`MBSDTPD` and `MB1+SDTPD`.** (a) With each `pj` replaced by
     `null`, an input of `MBSDT` or `MB1+SDT` of B21: the result Dates
     go with their results. (b) With each ordinary Date and each symbol
     replaced by `null`, an input of the Date-result base: `MBTPD` of
     item 1 when `k ≥ 2`, and `MB1+TPD` of B25 when `k = 1`. (c) With
     each Blob leaf replaced by `null`, an input of `MET` when `k ≥ 2`
     and `x = 0`, of `MXET` when `k ≥ 2` and `x ≥ 1`, of `ME1T` when
     `k = 1` and `f1` is a single-shot field, of `MXE1T` when `f1` is
     an `X` field with `N ≥ 1` readers, and of `MXE1T0` when `N = 0`.
     (d) With each result Date replaced by `null`, an input of `MBSDTP`
     or `MB1+SDTP` of B24.

   *Admission of the no-Blob projections.* `ME` of LLP 0156 B37 and
   `MXE` of LLP 0157 B20 take any ordinary part of `M` of LLP 0156 B10,
   and `ME1` and `MXE1` take the list of item 2 of `ME1`. Both admit,
   in one root, valid Dates and registry symbols other than the
   sentinel at ordinary field, index and result slots, and fulfilled
   native Promises at field slots with values of that domain (LLP 0134,
   Boundary contract). So the result Dates are admitted as in the
   admission of B25, also beside ordinary Dates and symbols. Input
   item 2 of `MET` and of `MXET` holds, because each outcome Date is
   disjoint from every Promise and its result. B10 items 1–3 of
   LLP 0156 are the proposed obligations from B25, and a Date adds no term to `AM`.

B26 adds no other premise. It keeps every other guard of B23 and B24.

*Exact base intersection.* Each class is the set of inputs that satisfy
items 1–2 and whose projections are in the classes of item 3. `MBTPD`
has `k ≥ 2`, no ordinary Date and no symbol. `MBSDTPD` has `k ≥ 2` and
`MB1+SDTPD` has `k = 1`, and both have an ordinary Date or a symbol. So
the three are disjoint, and each is disjoint from `MB1+TPD` and from
every class of B1–B24, because it has a result Date. In each lemma run
of item 3 at least one of these is missing: the Blob tasks, the result
Dates, the import rows or the Promise tasks. So no lemma run has them
all in one request, and each step where they meet is derived below.

**The retry and the parse of `qj`.** B23 takes server items 1, 2 and 4
and client items 3 and 4 of B22 unchanged, and B24 takes them through
B22 and B23. With result Dates, B25 server items 1–4 and client items
2–3 replace them. They keep every fact of those items that B23 and B24
read:

- **Server.** The retry of `qj` runs in its own unit frame, restores
  `serializedSize`, sets `modelRoot` before each pass and reads it only
  at the hit of `Tj` at its own root, writes the scratch model of `qj`
  only, has the keys of `Tj` other than its Dates, makes no task, does
  not suspend, reserves only the definitions of `Tj` and pushes one
  contiguous block. A result Date step returns `$D` from the string arm
  before the symbol branch, so the retry still takes no symbol branch,
  reads and writes no `writtenSymbols` and pushes no import row
  (B24 server item 2). So the import rows of the request are exactly
  those of the root job.
- **Client.** The parse of `qj` is one parse, with no handler, no
  dependency and no reference, and it leaves `qj` initialized. `qj` has
  rank at most one, with edges only to the definitions of `Tj`. The
  parse calls no function of the program. It reads and writes no state
  of any controller, no chunk of the root, no slot or handler of chunk
  0, no symbol chunk and no listener list other than that of `qj`,
  because case `D` reads no chunk and no handler (B25 client item 2).

The root job reads no node of a `Tj` (B25 server item 1), so B23 server
item 1 and B24 server item 1 are the proposed transfers. A result Date adds no ID,
pending unit, row, term of `AM`, import row or ledger step (B25 server
items 3–6). The proposed server transfers of B23 items 2–12 and B24 items 2–8
use the counts of B24 server item 8 against projection (a) or (d).

**Client composition.**

1. **Inline `then` inside a controller step.** The proposed transfer uses B23 client item 5:
   the parse of `qj` with its result Dates changes no state of any
   controller, so the write index and the latch at each wake, across
   handles, are those of B23.
2. **Inline `then` inside an import-row grant.** B24 client item 5
   is proposed for `MBSDTPD` and `MB1+SDTPD`, with all three cases of `qj`
   that it now states: pending, a recipe and initialized. For a recipe
   the parse of `qj` makes its client Dates, and it reads and writes
   no slot or handler of chunk 0, no symbol chunk and no listener list
   other than that of `qj`. So no remaining step of that dispatch reads
   a value that the parse or the callback wrote.
3. **Sites and identity.** The sites are those of B23 or B24 client
   item 9, and the result Date sites of B25 client item 6, read for
   every `j`. Three kinds of client Date are made by three kinds of
   parse: an ordinary client Date by the parse of chunk 0, an outcome
   client Date by the parse of a cell or of a `uh`, and a result client
   Date by the parse of `qj`. So they are different objects. The
   authored Dates are singly held and disjoint (item 2, B21 input
   item 2). Each symbol slot holds the registry symbol of its key. The proposed comparison would preserve the authored partition in
   the decoded values across schedules. Each client Date has the authored time
   value, with no DS.
4. **EOF, zero readers and observation.** The proposed transfer uses
   B23 client items 6–10 or B24 client items 6–11, with B25 client items
   5, 7 and 8 for the result Dates. The observation is extended at each result Date
   site of a demanded `qj`. The proposed completed-run comparison
   uses B23 or B24 for projection (a) of `MBTPD` or (d) of the B24
   classes, the no-Blob projection for each result, and the candidate
   identity relation in item 3.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 for
each handle with `ph ≥ 2`, concern `MBTPD`, `MBSDTPD` and
`MB1+SDTPD` in the ledger-off profile of LLP 0134 and in the pinned
build with the flag on and no authored ledger use. Each result Date has
the steps of B25. The retries of the `qj` push no import row, the
parse of a `qj` changes no state of a controller, of chunk 0 or of a
symbol chunk, also inline inside a controller step or an import-row
grant, and the three kinds of client Date are distinct. The dependency
counts, the row texts, the bytes, the flush cuts and the absolute IDs
are not claimed. No new outcome shape and no ruling.

**Limits.** The limits of B25, read for every handle, and the limits of
B23 and B24, other than Dates in results. A registry symbol in a result
stays open for `MBSDTPD` and `MB1+SDTPD`. B27 gives it only for
`MB1+TP`, as `MB1+TPS`, B28 only for `MB1+TPD`, as `MB1+TPDS`, and B29
only for `MBTP` and `MBTPD`, as `MBTPS` and `MBTPDS`. The limits of B29
name the first missing fact beside root symbols, and B30 gives it for
`MBSDTPD` and `MB1+SDTPD`, as `MBSDTPDS` and `MB1+SDTPDS`.

### B27: Registry symbols in the Promise results of `MB1+TP`, `MB1+TPS`

Prose-only. B27 is a separate narrow claim for the inputs of `MB1+TP`
of B22 whose Promise results also hold registry symbols. It does not
widen B1–B26, and it does not widen LLP 0107, LLP 0133,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B38,
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B21 or [LLP 0159](0159-flight-blob-root-fields.explainer.md) B1–B9.
It is a production claim, in both ledger profiles. It is a positive
source explanation at the pin for every finite number of readers,
ordinary nodes, Promise fields, result nodes, symbol slots, keys,
items, Blob leaves, windows, outcome Dates and calls. It reads
committed source with `git show`. It uses no build, probe, model or
gate, and no model checks it. It takes the steps inside the handle, the
Blob work, the outcome Dates and the ordinary part from B20, and the
steps of each Promise field from B22, other than the steps of the retry
and the parse of a `qj` that B27 derives again. It derives again from
the source each step where a symbol in a result meets them: the two
passes of the retry of `qj`, the one `writtenSymbols` map of the
request across the retries, the charge of each key, the import queue
beside the regular queue, the IDs, the debt and close, the ledgers, the
parse of `qj` with its waits on import rows, the `BLOCKED` state of
`qj` with its listeners, the import-row wake, nested `then` calls
inside that wake, the inline `then` inside a controller step, EOF and
the identity of each symbol slot by result owner. This is the first
missing fact that the B22 limits name for a symbol in a result, the
wait of `qj` on an import row, for this narrow form only.

**Inputs.** An input of `MB1+TPS` is an input of `MB1+T` of B20 with
the Promise fields `e1`, …, `enP` (`nP ≥ 1`) of B22. Input items 1, 2,
4 and 6 of B22 hold. Input item 3 of B22 holds with these symbols
added, and item 3 below replaces input item 5 of B22:

1. **Placement.** Let `Tj` be the value of `pj`. `pj` fulfills
   directly with `Tj`, and it does not reject. `Tj` is a record or a
   dense array. It is not a thenable and not a symbol. At least one own
   field of a record, or own index of a dense array, of some `Tj` holds
   a registry symbol, a **result symbol**. That record or array can be
   `Tj` itself. The key of the slot satisfies the key restrictions of
   LLP 0107, so it is not `__proto__`, `then`, `toJSON` or `$$typeof`.
   Every other slot and node of `Tj` satisfies input item 3 of B22: the
   LLP 0107 records, dense arrays, scalars, text and native binary
   leaves of base item 2 of B20, and no shared node. So no `Tj` is a
   whole symbol, and no `Tj` holds a Date, a Blob, a Promise, another
   thenable, a Map, a Set or an alias.
2. **Registry keys.** Each result symbol is `Symbol.for(key)` for a
   string `key` other than `'react.transitional.element'`, as input
   item 3 of B21 states. Keys can repeat in one result and across
   results. A symbol is a primitive, so a repeat is not a shared node,
   and input item 4 of B22 holds. Let `Sj` be the set of distinct keys
   of `Tj`, and `S` the union of the `Sj`. On the server `Symbol.for`
   and the `description` getter of `%Symbol.prototype%` are unmodified.
   On the client `Symbol.for` and string `slice` are unmodified.
3. **No other symbol and no Date.** The ordinary part outside the
   results and every outcome hold no symbol, as base item 2 of B20 and
   B22 state. No result holds a Date. So `MB1+TPS` has no root symbol,
   no ordinary Date and no result Date.
4. **Bases.** Two projections are inputs of classes that are already
   described above:
   - **(a) The symbol projection.** With each result symbol replaced by
     `null` at its own slot, the input is an input of `MB1+TP` of B22
     with the same ordinary part, Promise fields, reader count, Blob
     leaves, windows, outcome Dates, outcomes and call program.
   - **(b) The no-Blob projection.** With each Blob leaf replaced by
     `null` at its own slot, the input is an input of `ME1T` of
     LLP 0156 B38 when `f1` is a single-shot field, of `MXE1T` of
     LLP 0157 B21 when `f1` is an `X` field with `N ≥ 1` readers, and
     of `MXE1T0` when `N = 0`.

*Admission of projection (b).* B27 does not assume it. The handle, the
outcome Dates and the rest of the ordinary part are those of
projection (b) of B22, which is in these classes. Only the results
change. Item 2 of `ME1` of LLP 0156 B38, which `MXE1` of LLP 0157 B21
reads with its list of families and no other, admits a successful
native Promise at a slot that LLP 0107 admits, fulfilled with a value
of that list that is not a thenable, and registry symbols other than
the element sentinel at an ordinary field, index or result slot, as
LLP 0133 admits them. LLP 0133 admits registry symbols as values at
plain fields and dense indices of an LLP 0107 record or array (its
Boundary contract), and it charges each key of a result at its first
visit (LLP 0133 B2). A Promise result is such a record or array. So
each `Tj` with its result symbols is a value of that list, and `pj` is
a Promise of that list at a field slot of `R`. B10 items 1–3 of
LLP 0156 hold: each `pj` has no `status` before its discovery (input
item 1 of B22), the bound `AM` takes the term `|S|` (LLP 0133 B2,
LLP 0134 B8), and the disjointness holds by input item 4 of B22,
because a symbol is a primitive. Input item 2 of `ME1T` holds, because
each outcome Date is disjoint from every Promise and its result. Item 3
of `ME1` holds, because the projection has no Blob. The outcome trees
of `ME1` are free of symbols, and input item 3 keeps them so. So the
admission is exact, and B27 needs no narrower class.

B27 adds no other premise. It keeps every other guard of B20 and B22:
no Date or symbol in the ordinary part outside the results, no whole
symbol or Date result, no Date, Blob, Promise, other thenable, Map,
Set, alias or shared node in a result, no shared, aliased or other
Promise, no element sentinel, no root Blob field, no hint, no
development step, no renderer lift and no new outcome placement.

*Exact base intersection.* `MB1+TPS` is the set of inputs that satisfy
items 1–3 and input items 1, 2, 4 and 6 of B22, and whose projections
(a) and (b) are in the classes of item 4. It is disjoint from
`MB1+TP`, because it has at least one result symbol, and from every
other class of B1–B26, because none of them has a symbol in a result.
With both substitutions the input is in projection (b) of B22.
Projection (a) has Blob tasks and Promise tasks and no import row.
Projection (b) has Promise tasks with result symbols and import rows,
and no Blob task. So no lemma run has a Blob task and a result symbol
in one request, and each step where they meet is derived below.

**Server.**

1. **Root job, reactions and pings.** The root job visits `pj` once and
   reads no node of `Tj` (B22 server item 1). The ordinary part holds
   no symbol (input item 3), so the root job takes no symbol branch,
   and `writtenSymbols` and the import queue are empty when it ends.
   The value reaction sets the model of task `qj` to `Tj` and pings it,
   and it reads no node of `Tj` (B22 server item 2). So no step visits
   a result symbol before the retry of `qj`, and B22 server items 1–3 supply the proposed transfer.
2. **First pass: no child visit.** The retry of `qj` renders `Tj` with
   the destructive form and the shared empty root as parent (lines
   7763–7769 of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   `Tj` is not a symbol and not a Date. Its type tests read the keys
   `$$typeof` and `then`, which the key restrictions exclude from an
   own field, the symbol keys of the iterators, which a record of
   LLP 0107 does not own, and the text key `@@iterator`. A result
   symbol at that key is not a function, so `getIteratorFn` returns
   `null`, as for the `null` of projection (a)
   (`Source packages/shared/ReactSymbols.js:57@f732f2ad70f3`). So the
   tests take the branches of projection (a), and the first pass
   returns `Tj` itself with no child visit, as B25 server item 2
   derives for a record and a dense array
   (`Source packages/react-server/src/ReactFlightServer.js:5197@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:2656@f732f2ad70f3`).
   It visits no result symbol and takes no symbol branch.
3. **Row walk: the symbol branch at each slot.** `emitChunk` renders the
   row walk with the parent `{'': Tj}`
   (`Source packages/react-server/src/ReactFlightServer.js:7685@f732f2ad70f3`).
   `resolveModel` visits each own index and each own field of each node
   of `Tj` once, in order (lines 3657–3689 of
   `Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`),
   because `Tj` has no shared node. A symbol is not an object, so it
   calls no `toJSON` (line 3574 of
   `Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`).
   `renderModel` adds the length of the key to `serializedSize`
   (`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`),
   as for the `null` of projection (a). The walk writes the symbol to
   the scratch model of task `qj`. The sentinel test is false by input
   item 2 (line 4756 of
   `Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`),
   and the object, string, boolean, number, `undefined` and function
   arms do not match. So the walk reaches the symbol branch
   (`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`):
   - **Hit.** `writtenSymbols` has the symbol. The branch returns the
     by-value marker of its ID only (lines 5352–5354,
     `Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).
   - **Miss.** The registry test passes by input item 2 (line 5359).
     The branch adds one pending unit (line 5370), reserves one ID
     (line 5371), calls `emitSymbolChunk`, records the ID (line 5373)
     and returns the marker. `emitSymbolChunk` encodes the row as the
     hex ID, a colon, the JSON string of `$S` and the key, and LF, and
     queues it with `queueImportRow`
     (`Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`),
     which pushes it on the import queue and writes nothing without a
     tee
     (`Source packages/react-server/src/ReactFlightServer.js:1000@f732f2ad70f3`).

   Either arm returns a string, and `resolveModel` does not descend
   into a string (line 3653). The branch reads no unit, calls no ledger
   code, makes no dedupe lookup, entry or task, adds nothing to
   `serializedSize` and queues no regular row. The branch cannot throw
   for a registry key, so the retry walks `Tj` once and completes its
   task with no suspension (B22 server item 4). No other walk reaches
   a result symbol (input items 1 and 3).
4. **One map, per-retry charges and the fixed total.** `writtenSymbols`
   is one map of the request
   (`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`,
   line 5351). In the production profile the symbol branch of the
   destructive walk is the only step of the class that reads or writes
   it. Its other read is in the debug walk
   (`Source packages/react-server/src/ReactFlightServer.js:7091@f732f2ad70f3`),
   which `serializeDebugModel` and `emitOutlinedDebugModelChunk` call
   (line 7131 of
   `Source packages/react-server/src/ReactFlightServer.js:7130@f732f2ad70f3`,
   line 7191 of
   `Source packages/react-server/src/ReactFlightServer.js:7161@f732f2ad70f3`).
   `emitOutlinedDebugModelChunk` and every caller of
   `serializeDebugModel` throw outside `__DEV__` before that call
   (`Source packages/react-server/src/ReactFlightServer.js:6233@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7246@f732f2ad70f3`,
   line 7167 of
   `Source packages/react-server/src/ReactFlightServer.js:7161@f732f2ad70f3`,
   and line 6353 of `emitIOInfoChunk`, which makes the call at
   `Source packages/react-server/src/ReactFlightServer.js:6389@f732f2ad70f3`).
   The root job, the jobs of the handle, the Blob reads and the Blob
   retries take no symbol branch (item 1, input item 3). So the keys in
   the map at the start of the retry of `qj` are `Wj`, the union of the
   `Si` of the retries that ran before it. Each `qj` is retried once
   (item 3). So:
   - **Per-retry charge.** The retry of `qj` charges exactly the keys
     of `Sj` that are not in `Wj`. Each costs one ID, one pending unit
     and one import row, at its first slot in the order of the walk of
     `Tj`. Each other slot of the retry, also a later slot of a key that
     it charged, takes the hit arm and costs none.
   - **Proposed accounting.** The source cases motivate a partition of
     `S` by charged sets and a charge of one ID, pending unit and
     import row per key across batch orders.
   - **Not claimed.** Which retry charges a key, its ID and the marker
     text at each slot depend on the order of the batches, which the
     source does not fix (B22 server item 3). The marker of a key is
     the same text at each of its slots in every result of one run.
     LLP 0133 B4 shows such a swap of IDs between two work orders.
5. **State shared with the handle and the Blob work.** For each
   location that a symbol step writes, no step of the handle, of a Blob
   leaf or of the root job reads it, other than as in projection (a):
   - **`serializedSize`.** The retry saves it and restores it (lines
     7746 and 7868 of
     `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
     Its only reads are the limit tests of the element and lazy arms
     (B20 server item 2), which no walk of the class reaches.
   - **`task.model`.** It is the model of task `qj` only, which no other
     step reads (B22 server item 5).
   - **`writtenSymbols` and the import queue.** Only the retries of the
     `qj` read or write them (item 4). The flush reads the import queue
     (item 8).
   - **The counter and `pendingChunks`.** Items 6 and 7.

   A symbol step reads no `modelRoot`, dedupe entry, unit, async store,
   task set or pinged list, and it writes none of them. So the keys of
   the retry of `qj` are those of projection (a), and B22 server item 5 is the proposed transfer with the symbols. A retry of a `qj` reads a value that another
   retry of a `qi` wrote only in `writtenSymbols`, the counter and
   `pendingChunks`, and only as item 4 states.
6. **Frames, batches and IDs.** The retry with its symbol steps is one
   synchronous step in the unit frame of `qj` (lines 7714–7726 of
   `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
   It pushes the same regular block as in projection (a): the
   definition rows of `Tj` and then the model row at `qj`, whose text
   holds a marker in place of each `null`. The import rows of its
   charges go to the import queue in the order of the walk. Each job
   and each retry takes its IDs from the one counter in its own
   synchronous order, so the definitions of `Tj` and the keys that the
   retry charges interleave in the order of the walk. The proposed LLP 0156 B3 correspondence would keep IDs distinct in
   each admitted job and retry order.
   The bound is `AB` of B5 with `AM` of LLP 0156 B10 item 2 for the
   ordinary part of projection (b), which counts the Promise tokens,
   the definitions of the results and the term `|S|` (LLP 0133 B2).
   Require that bound to be at most `2^31 - 1`, with the length bounds
   of LLP 0134 B8 for the definitions of each `Tj`. So LLP 0100 frames
   every row. B22 server items 3 and 8 are the proposed transfers. B27 does not
   claim the order or the absolute IDs of a projection.
7. **Debt and normal close.** At each job boundary `pendingChunks` is
   the sum of the terms of B22 server item 9, with each import row that
   no flush has written in the term of the queued rows. The import loop
   removes one unit for each row that it takes (line 8053 of
   `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
   The response closes only at a flush end with zero units
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
   So it closes only after every import row, every block of a `qj`,
   every other regular row, `C` and every Blob task. Each `pj`
   fulfills, so no error row is made, and the close is the normal close
   of B22 server item 9. The lifetime pending count is that of
   projection (a) plus `|S|`.
8. **The two queues.** The import rows are on the import queue in FIFO
   order of their charges across all retries. The block of each `qj` is
   on the regular queue, contiguous (B22 server item 10, O1). Each
   flush runs the import loop first, then the hint loop, the ledger
   loop of the flag-on build and the regular loop. A flush with no destination writes no row
   (`Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`),
   and a false write in the import loop clears `request.destination`
   and keeps the local destination for the later loops of that flush
   (B21 server item 6, LLP 0133 B2). So B27 claims only FIFO inside each
   queue, O1–O4 of B3 for the regular rows with each block of a `qj` as
   one more block, and that every import row and every block precedes
   close (item 7). It claims no order between an import row and a
   regular row, also the block of the `qj` that charged it, no bound on
   that order, no particular rows for a particular flush and no byte or
   cut claim. In particular the row at a `qj` can reach the client
   before the import row of one of its keys.
9. **Ledgers.** With the flag on, B22 server items 7 and 11 supply the proposed transfer. The
   retry of `qj` runs in its own frame. A symbol step reads no unit and
   calls no ledger code, at a hit and at a miss (item 3, LLP 0156 B12
   item 4). The retry makes no task, so the creators are those of B22
   server item 7. The ledger queue is empty (J2), so the ledger loop of
   each flush writes nothing and does not return (B21 server item 4).
   A by-value marker is not the ledger case `$y`. Preserving `J1`–`J6` of
   LLP 0156 B12 after each step is the proposed ledger obligation. The flag adds no ID, pending
   unit, row or wait, and the client gets the word of the ledger-off
   build.
10. **Counts.** Against projection (a), the request has `|S|` more IDs,
    pending units and import rows. The regular rows by role and owner
    are those of projection (a). Only the text of each model row at a
    `qj` with a symbol differs. The row texts, the bytes, the flush
    cuts and the absolute IDs are not claimed.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–10 do not depend on `N`, also for `N = 0`.

**Production client.**

1. **Routing and symbol chunks.** All IDs are distinct (server item 6).
   An import row has no tag, so it reaches `resolveModel` at its ID
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
   If the ID has no chunk, the row installs a recipe (lines 3746–3754).
   If a parse of a `qj` has made the chunk, it is pending
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`),
   and `resolveModelChunk` makes it a recipe, parses it at once when it
   has listeners and then wakes them (lines 1031–1041 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   Each symbol ID gets one row (server item 4), so lines 1019–1025
   never run for it. The parse of the row gives case `S`, which returns
   `Symbol.for` of the key and reads no chunk
   (`Source packages/react-client/src/ReactFlightClient.js:3113@f732f2ad70f3`).
   So a symbol chunk has no edge and rank zero, and its parse leaves it
   `INITIALIZED` with a `null` reason. A symbol ID occurs only in the
   rows at the `qj` whose results hold its key. No row of the handle,
   no Blob model and row 0 hold a symbol marker (input item 3). The
   rows at the `qj` route as in B22 client item 1.
2. **No root wait on `$@`.** B22 client item 2 supplies the proposed transfer. Chunk 0 has no
   symbol slot (input item 3), and case `@` returns the chunk of `qj`
   with no wait
   (`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`).
   So the dependencies of chunk 0, its fill, its subscription and its
   grant are those of projection (a). The root waits on no `pj` and on
   no symbol chunk.
3. **The parse of `qj`: one dependency for each pending slot.** The
   parse is one call of `initializeModelChunk`, which saves and
   restores `initializingHandler` (lines 1338, 1339, 1354 and 1356 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   `beginChunkInitialization` sets the handler to `null` and `qj` to
   `BLOCKED` with no listener
   (`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
   `reviveModel` writes each revived value in place in the parsed JSON
   (lines 6532 and 6547–6549 of
   `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
   A symbol slot holds a by-value marker, whose first hex digit is not a
   case of `parseModelString`, so it takes the default case
   (`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`),
   which calls `getOutlinedModel` with `createModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   The reference has no `:`, so its path is empty (line 2674). At that
   moment the chunk of the key is in one of these states:
   - **A recipe.** The import row has arrived. `getOutlinedModel` parses
     it inline (lines 2696–2697), in a nested `initializeModelChunk`
     that restores the handler of `qj`, and returns the symbol through
     `createModel`
     (`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
     No dependency.
   - **Initialized.** An earlier read, or the dispatch of its row with
     listeners, has parsed it. The symbol is returned at once. No
     dependency.
   - **Pending.** The import row has not arrived. `waitForReference`
     adds one dependency to the handler of the parse of `qj`, makes the
     handler at the first wait, and adds one reference to the resolve
     and reject lists of the chunk of the key. The slot holds `null`
     (lines 2358–2396 of
     `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).

   A symbol chunk is never `BLOCKED` at such a read, because its own
   parse adds no dependency and calls no code of the program. So each
   pending slot adds one dependency, also when another slot of the same
   key, in `Tj` or in another `Ti`, waits on the same chunk. The parse
   finds each definition of `Tj` installed (B22 client item 4) and adds
   no other dependency. The `null` placeholder keeps the own field and
   its order, and the index of an array (LLP 0133 B3). An index 0 that
   holds a symbol or `null` is not the sentinel, so no array is read as
   an element tuple (line 6535). Then `completeChunkInitialization`
   runs (`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`):
   - **No dependency.** The handler is `null`, and `qj` becomes
     `INITIALIZED` with a `null` reason, as in B22 client item 4.
   - **Some dependency.** It sets `handler.value` to the parsed `Tj` and
     `handler.chunk` to `qj` (lines 1255–1256). No listener was added
     to `qj` during the parse, because the parse reads only the
     definitions of `Tj` and symbol chunks. So `qj` stays `BLOCKED`
     with no listener (lines 1328–1332).

   The parse calls no function of the program and no controller step.
   It reads and writes no buffer, latch, write index, cell, handler,
   slot or Date of the handle, no Blob chunk and no chunk of the root.
   It can add a pending chunk for a symbol ID to the chunk map and a
   reference to the lists of a symbol chunk. `qj` has edges only to the
   definitions of `Tj` and to symbol chunks, which have rank zero, so
   it has rank at most one, and the proposed rank comparison uses B20 client item 4.
   `qj` is parsed at most once, because only a recipe is parsed, and the
   parse leaves it `BLOCKED` or `INITIALIZED`. The number of
   dependencies depends on which import rows are dispatched before the
   parse, so on the flush cuts and the time of the `then` calls. B27
   claims no equal count across schedules or against a projection.
4. **Listeners of a `BLOCKED` `qj`, in order.** The program gets `qj`
   only from the root value, and every listener of `qj` is a function
   of the program, added by `then`, because no parse waits on `qj`
   (B22 client items 2 and 3). The program sees the parsed `Tj` only
   through such a listener or a later `then`, after `qj` is
   `INITIALIZED`. A `BLOCKED` `qj` keeps its value in `handler.value`,
   not in the chunk.
   - **Row wake.** The program called `then` before the row at `qj`.
     `resolveModelChunk` takes the listener lists, parses `qj` and calls
     `wakeChunkIfInitialized` (lines 1028–1040 of
     `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
     If the parse leaves `qj` `BLOCKED`, the cycle test of that arm acts
     only on references, and every listener is a function. So the arm
     falls through. The parse left both lists of `qj` `null` (lines
     1259–1262 of
     `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`),
     so the arm sets the two taken lists as the lists of `qj`, in their
     order (lines 795–854, with 843 and 853, of
     `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`).
     No callback runs.
   - **Inline `then` on a recipe.** `then` parses `qj` (lines 333–336 of
     `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
     If the parse leaves `qj` `BLOCKED`, `then` appends the callback
     (lines 372–380), and it does not call it.
   - **`then` on a `BLOCKED` `qj`.** `then` appends the callback (lines
     372–380 of
     `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).

   So while `qj` is `BLOCKED` its listeners are the callbacks of the
   `then` calls in the order of the calls, and no callback runs.
5. **The import-row wake.** The import row of a key `s` arrives while
   its chunk is pending with references. `resolveModelChunk` takes the
   lists of the chunk, parses it to the symbol, which leaves it
   `INITIALIZED`, and calls `wakeChunk` on the resolve list
   (`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
   Every entry is a reference of the handler of a parse of some `qj`,
   because the program holds no symbol chunk and no other parse reads a
   symbol ID (item 1). `wakeChunk` takes the entries in the order that
   the waits added them. Each `fulfillReference`, with the empty path,
   maps the symbol with `createModel`, writes the one slot of its
   reference in the parsed `Tj` (line 2221; the key is not `__proto__`
   by the key restrictions of LLP 0107), and removes one dependency of
   its handler (lines 2215–2228 and 2273–2274 of
   `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
   The update of line 2226 does not act. It needs the key `''` and a
   `null` `handler.value`. The key alone does not decide it: the parser
   root has the key `''` (line 6512 of
   `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`),
   and so would an authored empty field. But
   `completeChunkInitialization` set `handler.value` to the parsed `Tj`,
   which is not `null`, when the parse of `qj` ended (lines 1255–1256
   of
   `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`),
   before any wake of its references (item 6). That suffices for every
   key.
   `initializeChunkIfUnblocked` then acts only when that handler has no
   dependency left, and only on its own `qj`, which is `BLOCKED`
   (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
   `initializeBlockedChunk` sets `qj` to `INITIALIZED` with the parsed
   `Tj` and a `null` reason, and calls `wakeChunk` on the listeners of
   `qj` in their order (lines 2028–2032 of
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   The proposed callback correspondence uses this release for the
   item 4 callbacks in registration order, each with the one parsed
   `Tj` after its slots are written. The
   references of a repeated key wake one by one, one dependency each.
   The wake reads and writes no state of the controller, no cell, `u`,
   `b` or `bj`, no chunk of the root and no Date or Blob.

   The list that `wakeChunk` takes for `s` is not changed during its
   loop. The chunk of `s` is `INITIALIZED` before the loop, so a later
   read of `s` returns the symbol and adds no reference (item 3), and
   an empty path adds no listener in `fulfillReference`. The list of
   `qj` that the inner `wakeChunk` takes is also not changed, because
   `qj` is `INITIALIZED` before that loop and a `then` on it calls its
   callback at once (lines 366–371 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
6. **Nested `then` calls inside the import-row wake.** A callback of
   item 5 is a function of the program. It runs inside the dispatch of
   the import row, which is not a row at a stream ID, and row dispatch
   is not reentrant. So no fill and no `close` of the controller is
   active. It can call `then` on a Promise chunk:
   - **The same `qj`.** It is `INITIALIZED`, so `then` calls the new
     callback at once, with the same `Tj`, and adds no listener (lines
     366–371 of
     `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   - **Another `qi`, initialized.** `then` calls the callback at once
     (lines 366–371).
   - **Another `qi`, pending.** The callback is queued. It runs in the
     row wake of `qi`, or after a later import-row wake of `qi`.
   - **Another `qi`, a recipe.** `then` parses `qi` inline under item 3,
     with `initializingHandler` saved and restored. A slot of the key `s`
     finds its chunk `INITIALIZED` and adds no dependency. A slot of a
     key whose row has not arrived adds a reference to that other
     chunk, never to `s`. If the parse adds no dependency, `then` calls
     the callback in the same call. Otherwise `qi` is `BLOCKED` and the
     callback is queued.
   - **Another `qi`, `BLOCKED`.** `then` appends the callback after the
     other listeners of `qi`. If a reference of the handler of `qi` is
     later in the list of `s`, the loop of item 5 fulfills it later. If
     that removes the last dependency of `qi`, `qi` is initialized in
     the same dispatch, and every listener of `qi`, also the new
     callback, runs in its order. Otherwise `qi` waits for the rows of
     its other keys.

   A nested parse of a `qi` writes only `qi`, its handler, the chunk
   map and the lists of pending symbol chunks other than `s`. None of
   them is the list of `s` or of `qj` that a loop holds (item 5). So
   after a callback returns, the loops of item 5 continue on the same
   lists. A call on the handle from such a callback is a call of the
   program at that point, under B20 client item 7, as from the
   listener of chunk 0.
7. **Inline `then` from the wakes of the controller.** B22 client
   item 5 supplies the proposed transfer, with the parse of item 3. A callback of a reader that
   runs inside `enqueueModel` or `close` of the controller can call
   `then` on a recipe `qj`. That parse changes no state of the
   controller (item 3), so the write index and the latch at each wake
   are those of B22 client item 5. If the parse adds no dependency,
   `then` calls the callback inline, inside the controller step. If it
   adds some, the callback is queued and runs later in an import-row
   wake, which is outside every controller step (item 6). So `qj` adds
   no step to the controller and no call between its steps that the
   program could not make from a callback of a reader.
8. **Independent wakes.** An import row wakes only references of the
   handlers of the parses of the `qj` (item 5). The row at `qj` wakes
   only function listeners of `qj`, or none when the parse leaves `qj`
   `BLOCKED` (item 4). The rows of the handle wake only references of
   the parses of the handle, and row 0 wakes only the listeners of
   chunk 0 (B20 client item 6). No reference of the handle or of chunk
   0 is on a symbol chunk, and no reference of a parse of a `qj` is on
   a chunk of the handle or of the root. So the wake of one kind
   changes no handler, slot, cell, client Date, client Blob or chunk of
   another kind.
9. **EOF and a late demand.** The server closes only after every import
   row and every block (server item 7). So under the complete FIFO
   delivery of B8 every import row and every row at a `qj` precede EOF.
   At EOF each symbol chunk is a recipe or `INITIALIZED` with a `null`
   reason. Each `qj` is a recipe or `INITIALIZED` with a `null` reason.
   It is not `BLOCKED`, because each of its dependencies waits on a
   symbol chunk whose row has arrived and woken it (item 5). So
   `settleChunkOnClose` acts on none of them (lines 1548, 1553 and 1557
   of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   Every symbol ID has a chunk before EOF, so a parse after EOF makes no
   error chunk for it (lines 1968–1983 of
   `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   A `then` on a recipe `qj` after EOF parses it with no dependency and
   calls the callback in the same call. The definitions of `Tj` and the
   handle are as in B22 client item 7. In production the response is
   held strongly, and no client call deletes an entry of its chunk map
   (lines 473 and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`).
10. **Sites and identity.** The sites are those of B22 client item 8,
    and B27 adds the **result symbol sites**: the pairs `(j, p)`, where
    `p` is the path of a result symbol slot in `Tj`. The owner of a
    site is the result of `qj`, and its slot is the container and key
    of `p`. The proposed correspondence assigns each initialized result symbol site
    `Symbol.for` of its key in both the inline and wake cases, so the target partition
    is key equality within and across results (LLP 0133 B4). The nodes
    of each decoded `Tj` would remain fresh and distinct under the
    proposed B22 client item 8 transfer, since a symbol is a primitive
    and no symbol step makes or shares a node. The proposed delivery
    target is one parsed `Tj` for the callbacks on `qj` (item 5). The proposed correspondence would preserve the relation across schedules.
11. **Zero readers and values that no call demands.** B22 client item 9 supplies the proposed transfer. The result symbols are decoded from the chunks `qj` and the
    symbol chunks, not from a cell. So an `X` field with no reader
    still has no client Date and no client Blob of its handle. B27
    makes no claim for a `qj` on which the program calls no `then`, or
    for a cell that no call takes. An import row whose chunk no parse
    reads stays a recipe, which EOF does not change.
12. **Observation, agreement and liveness.** The observation of B22
    client item 10 is extended at each result symbol site by the
    registry symbol of its key, at the same own key or index. The open comparison would
    use B22 for projection (a), projection (b) for the decode of each result (LLP 0133
    B3 and B4 with ledgers off, LLP 0156 B12 with the flag on), and the proposed
    partition in item 10.
    The open liveness obligation uses B22 client item 10 with service
    of each import row that a demanded `qj` waits on. The server writes every
    import row before close (server item 7), and each such row removes
    its dependencies of every `qj` (item 5). EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 when
`p1 ≥ 2`, concern `MB1+TPS` in the ledger-off profile of LLP 0134 and
in the pinned build with the flag on and no authored ledger use. The
steps inside the handle, the Blob work and the outcome Dates are those
of B20, and the steps of each Promise field are those of B22. The
first pass of the retry of `qj` visits no child of `Tj`. Its row walk
takes the symbol branch at each symbol slot, with one `writtenSymbols`
map for the request: each retry charges the keys of its result that no
earlier retry charged, and the request charges each key of `S` once,
`|S|` IDs, pending units and import rows in all. The import rows are
FIFO on their own queue and precede close, and no order with a regular
row is claimed. No ledger step, no state of the handle or of the Blob
work and no wait of chunk 0 is added. The parse of `qj` adds one
dependency for each slot whose key row has not arrived, keeps `qj`
`BLOCKED` with its listeners in order, and an import row wakes it with
every slot written, outside every controller step. Nested `then` calls
inside that wake, on the same or another `qj`, keep the loops of the
wake on unchanged lists. EOF leaves each `qj` and each symbol chunk for
a late demand. The observation is extended by the registry symbol of
its key at each result symbol site. Against projection (a), the
request has `|S|` more IDs, pending units and import rows, and the same
regular rows by role and owner. The dependency counts, which retry
charges a key, the row texts, the bytes, the flush cuts and the
absolute IDs are not claimed. No new outcome shape and no ruling.

**Limits.**

- **Several iterator fields.** `MBTP` of B23 with result symbols. Not
  in `MB1+TPS`. The first missing fact is the import-row wake of a
  `qj` and its nested `then` calls of client items 5–7 beside `k ≥ 2`
  handles, under B23 client item 5 for each handle. B29 gives it as
  `MBTPS`.
- **Root symbols and ordinary Dates beside result symbols.** `MB1+SDTP`
  and `MBSDTP` of B24 with result symbols. Not in `MB1+TPS`. The first
  missing fact is the one `writtenSymbols` map across the root job and
  the retries, where a result slot of a root key takes the hit arm with
  no charge, and the one wake loop of a symbol chunk whose references
  belong to the handler of chunk 0 and to the handlers of the `qj`, so
  that the grant of chunk 0 and the wake of a `qj` interleave in one
  dispatch. B30 gives it as `MB1+SDTPS` and `MBSDTPS`.
- **Result Dates beside result symbols.** `MB1+TPD` of B25 and the
  classes of B26 with result symbols. Not in `MB1+TPS`. The first
  missing fact is the client Dates of B25 client item 3 in a parsed
  `Tj` that stays in `handler.value` of a `BLOCKED` `qj` until an
  import-row wake. B28 gives it for `MB1+TPD` only, as `MB1+TPDS`, and
  B29 for `MBTPD`, as `MBTPDS`. B30 gives `MBSDTPD` and `MB1+SDTPD`
  with result symbols, as `MBSDTPDS` and `MB1+SDTPDS`.
- **A whole symbol result.** Not in `MB1+TPS`. The first pass sees the
  symbol itself and returns the marker string, so the first missing
  fact is the untagged model row of the retry for that string (lines
  7813–7818 of
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`)
  in place of the row walk, and on the client the wait at the empty
  parser key with the update of `handler.value` (line 2226 of
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
  B32 gives it, with no symbol at a result slot, as `MB1+TPWS`.
- **The element sentinel and other symbols.** Not in `MB1+TPS`. The
  sentinel has the element behaviour of the Boundary contract of
  LLP 0133. Local and well-known symbols are not admitted
  (LLP 0134 B7).
- **Other leaves and nodes in a result.** A Blob, a Promise, a
  collection, an alias or a shared node. Not in `MB1+TPS`, with the
  first missing facts of the limits of B22.
- **Values that no call demands.** No claim (client item 11).
- **Development and the renderer lift.** B27 does not transfer
  `MB1+TPS` to a development profile or to the renderers of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order, count and byte claims.** An order between an import row and
  a regular row, a bound on that order, the rows that a particular
  flush writes, which retry charges a key, equal dependency counts
  across schedules, equal row bytes, equal flush cuts and the absolute
  IDs are not claimed.

### B28: Valid Dates and registry symbols in the Promise results of `MB1+TP`, `MB1+TPDS`

Prose-only. B28 is a separate narrow claim for the inputs of `MB1+TP`
of B22 whose Promise results hold both the result Dates of B25 and the
result symbols of B27. It does not widen B1–B27, and it does not widen
LLP 0107, LLP 0133,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B38,
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B21 or [LLP 0159](0159-flight-blob-root-fields.explainer.md) B1–B9.
It is a production claim, in both ledger profiles. It is a positive
source explanation at the pin for every finite number of readers,
ordinary nodes, Promise fields, result nodes, result Dates, symbol
slots, keys, items, Blob leaves, windows, outcome Dates and calls. It
reads committed source with `git show`. It uses no build, probe, model
or gate, and no model checks it. It takes the steps of B25 and B27. It
derives again from the source each step where a result Date meets a
result symbol: the type tests of both passes of the retry of `qj`, the
two step kinds in one row walk and their scratch state, the import
charges and the debt against each projection, the parse of `qj` with
its client Dates and its waits, the client Dates in `handler.value` of
a `BLOCKED` `qj`, the import-row wake that writes only symbol slots,
callbacks that run inside that wake before later references of another
`qi`, EOF and the identity of each Date and symbol site by result
owner. This is the first missing fact that the B27 limits name for
result Dates beside result symbols, for `MB1+TP` only.

**Inputs.** An input of `MB1+TPDS` is an input of `MB1+T` of B20 with
the Promise fields `e1`, …, `enP` (`nP ≥ 1`) of B22. Input items 1, 2,
4 and 6 of B22 hold, and items 1–4 below replace input items 3 and 5
of B22:

1. **Placement.** Let `Tj` be the value of `pj`. `pj` fulfills
   directly with `Tj`, and it does not reject. `Tj` is a record or a
   dense array. It is not a thenable, not a Date and not a symbol. Own
   fields of records and own indices of dense arrays of the `Tj` hold
   result Dates under input item 1 of B25 and result symbols under
   input item 1 of B27, in one result or in different results. Such a
   record or array can be `Tj` itself. The request has at least one
   result Date and at least one result symbol. Each key satisfies the
   key restrictions of LLP 0107. Every other slot and node of `Tj`
   satisfies input item 3 of B22. So no `Tj` holds a Blob, a Promise,
   another thenable, a Map, a Set, an alias or a shared node.
2. **Dates and keys.** Each result Date satisfies input item 2 of B25:
   valid, native, with the native `toJSON`, no added properties, a
   fixed time value, singly held and disjoint from every other value of
   the input. Each result symbol satisfies input item 2 of B27: it is
   `Symbol.for(key)` for a key other than `'react.transitional.element'`,
   keys can repeat in one result and across results, and the built-ins
   that B27 names are unmodified. `Sj` and `S` are as in B27.
3. **No other Date or symbol.** The ordinary part outside the results
   holds no Date and no symbol, and no outcome holds a symbol (base
   item 2 of B20, B22). So `MB1+TPDS` has no root symbol and no
   ordinary Date.
4. **Bases.** Three projections are inputs of classes that are already
   described above:
   - **(a) The Date projection.** With each result Date replaced by
     `null` at its own slot, the input is an input of `MB1+TPS` of B27
     with the same ordinary part, Promise fields, result symbols, reader
     count, Blob leaves, windows, outcome Dates, outcomes and call
     program.
   - **(b) The symbol projection.** With each result symbol replaced by
     `null` at its own slot, the input is an input of `MB1+TPD` of B25,
     with the same other parts and the same result Dates.
   - **(c) The no-Blob projection.** With each Blob leaf replaced by
     `null` at its own slot, the input is an input of `ME1T` of
     LLP 0156 B38 when `f1` is a single-shot field, of `MXE1T` of
     LLP 0157 B21 when `f1` is an `X` field with `N ≥ 1` readers, and
     of `MXE1T0` when `N = 0`.

   With both substitutions of (a) and (b) the input is an input of
   `MB1+TP` of B22.

*Admission of the projections.* B28 does not assume them. Projection
(a) satisfies input items 1–3 of B27: it keeps at least one result
symbol, it has no Date in a result, and its other parts are those of
the input. Projection (b) satisfies input items 1–2 of B25: it keeps at
least one result Date and has no symbol in a result. The admissions of
B25 and B27 assume nothing beyond these items and input items 1, 2, 4
and 6 of B22, so (a) is in `MB1+TPS` and (b) is in `MB1+TPD`. For (c),
item 2 of `ME1` of LLP 0156 B38, which `MXE1` of LLP 0157 B21 reads
with its list of families and no other, admits in one root valid Dates
and registry symbols other than the sentinel at ordinary field, index
and result slots (the admissions of B25, B26 and B27, LLP 0134
Boundary contract). So each `Tj` with its result Dates and its result
symbols is a value of that list. B10 items 1–3 of LLP 0156 hold: each
`pj` has no `status` before its discovery, each result Date has the
native `toJSON`, the bound `AM` takes the term `|S|` and no term for a
Date (LLP 0133 B2, LLP 0134 B8), and the disjointness holds by input
item 2 and input item 4 of B22. Input item 2 of `ME1T` holds, because
each outcome Date is disjoint from every Promise and its result, also
from each result Date. Item 3 of `ME1` holds, because the projection has
no Blob. So the admission is exact, and B28 needs no narrower class.

B28 adds no other premise. It keeps every other guard of B20, B22, B25
and B27: no Date or symbol in the ordinary part outside the results, no
whole Date or symbol result, no Blob, Promise, other thenable, Map,
Set, alias or shared node in a result, no shared, aliased or other
Promise, no element sentinel, no invalid Date and no Date with added
properties, no root Blob field, no hint, no development step, no
renderer lift and no new outcome placement.

*Exact base intersection.* `MB1+TPDS` is the set of inputs that satisfy
items 1–3 and input items 1, 2, 4 and 6 of B22, and whose projections
(a)–(c) are in the classes of item 4. It is disjoint from `MB1+TPD`,
because it has a result symbol, and from `MB1+TPS`, because it has a
result Date. It is disjoint from `MBTPD` and `MBSDTPD` of B26, because
`k = 1`, and from `MB1+SDTPD` of B26, because it has no ordinary Date
and no root symbol. No other class of B1–B27 has a Date or a symbol in
a result. Projection (a) has Blob tasks, result symbols and import rows
and no result Date. Projection (b) has Blob tasks and result Dates and
no import row. Projection (c) has result Dates and result symbols and
no Blob task. So no lemma run has a Blob task, a result Date and a
result symbol in one request, and each step where they meet is derived
below.

**Server.**

1. **Root job, reactions and pings.** B25 server item 1 and B27 server
   item 1 supplies the proposed transfer. The root job visits `pj` once, reads no node of `Tj`
   and takes no symbol branch, so `writtenSymbols` and the import queue
   are empty when it ends. The value reaction reads no node of `Tj`. So
   no step visits a result Date or a result symbol before the retry of
   `qj`.
2. **The type tests of both passes.** The first pass of the retry of
   `qj` renders `Tj` with the destructive form and the shared empty
   root as parent (lines 7763–7769 of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   `Tj` is not a Date and not a symbol. A dense array takes
   `renderFragment` (line 5095 of
   `Source packages/react-server/src/ReactFlightServer.js:5094@f732f2ad70f3`)
   before the iterator test, and it returns the array itself (B25
   server item 2). A record reads `$$typeof` and `then`, which the key
   restrictions exclude from an own field. Then `getIteratorFn` reads
   the symbol key of the iterators, which a record of LLP 0107 does not
   own, and the text key `@@iterator` (line 5167 of
   `Source packages/react-server/src/ReactFlightServer.js:5163@f732f2ad70f3`,
   `Source packages/shared/ReactSymbols.js:57@f732f2ad70f3`). At that
   key a result Date is an object that is not a function, and a result
   symbol is not a function. So `getIteratorFn` returns `null`, as for
   the `null` of each projection. The async iterator key is a symbol
   key that the record does not own (lines 5185–5187). The Date test is
   false for a record, and the pass returns `Tj` itself after the
   prototype test (lines 5201–5212 and 5247 of
   `Source packages/react-server/src/ReactFlightServer.js:5197@f732f2ad70f3`).
   So the first pass visits no child, calls no `toJSON` and takes no
   symbol branch.

   In the row walk the hit of `Tj` at its own root clears `modelRoot`
   and goes on to the same tests (lines 5039–5050 of
   `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`),
   and each nested record of `Tj` takes them after its path entry (line
   5059). So the row walk reads `@@iterator` again for a record `Tj`
   and once for each nested record. Each read takes the branch of the
   projections, for the reason above. A nested dense array takes
   `renderFragment` before the test. A result Date or a result symbol
   is never the tested value. A Date slot reaches
   `renderModelDestructive` as its `toJSON` text, and a symbol slot as a
   symbol, so neither reaches the object arm (server item 3).
3. **Row walk: Date steps and symbol steps in one walk.**
   `resolveModel` visits each own index and each own field of each node
   of `Tj` once, in order (lines 3657–3689 of
   `Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`).
   At a result Date slot it takes the step of B25 server item 3: the
   test of lines 3572–3578 passes, one call of the native `toJSON`
   (line 3581), then the string arm, which
   returns `$D` and the text (lines 5254–5261 of
   `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`)
   before the long-text test and the symbol branch. At a result symbol
   slot it takes the step of B27 server item 3: no `toJSON` (line
   3574), a false sentinel test (line 4756 of
   `Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`)
   and the symbol branch with its hit or miss arm
   (`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`).
   The two kinds of step are at different slots, and neither calls the
   other. Every other slot takes the step of both projections. The walk
   visits `Tj` once, and the retry completes its task with no suspension
   (B22 server item 4).
4. **Scratch state, shared symbol state and the charges.** A Date step
   writes only `serializedSize` and the scratch model of task `qj` (B25
   server item 4). A symbol step writes the scratch model of task `qj`,
   the shared symbol state and the counts (B27 server item 5). These
   are three kinds of state:
   - **The scratch state of the retry.** Each visit writes the scratch
     model (line 4742), and no other step reads it (B22 server item 5).
     Only a Date step adds to `serializedSize`, beside the key lengths
     of the walk. The retry saves it and restores it (lines 7746 and
     7868 of
     `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`),
     and no walk of the class reaches its limit tests (B20 server
     item 2).
   - **The shared symbol state.** `writtenSymbols` and the import queue
     are shared by all retries of the request. Only symbol steps read or
     write them, and the flush reads the import queue (B27 server
     items 4 and 8).
   - **The counts.** The ID counter and `pendingChunks` are shared by
     every job and retry. A symbol step adds one to each only at a miss.

   A Date step reads and writes no state of the second and third kinds.
   The string arm reads the authored slot (line 5259), which holds the
   Date and no value that a symbol step wrote.

   So the symbol steps of the retry, in the order of the walk, are those
   of projection (a), and the Date steps are those of projection (b).
   The retry of `qj` charges exactly the keys of `Sj` that are not in
   `Wj`, and the charged sets partition `S` over all retries, as in B27
   server item 4. Which retry charges a key is not claimed.
5. **IDs, import accounting, debt and close.** A Date step reserves no
   ID and adds no pending unit (B25 server item 3). So the IDs, pending
   units and import rows are those of projection (a), and against
   projection (b) the request has `|S|` more of each. The proposed LLP 0156 B3 transfer would keep IDs distinct across
   admitted job and retry orders.
   The bound is `AB` of B5 with `AM` of LLP 0156 B10 item 2 for the
   ordinary part of projection (c), which counts the Promise tokens, the
   definitions of the results and the term `|S|`, and no term for a
   Date. Require that bound to be at most `2^31 - 1`, with the length
   bounds of LLP 0134 B8 for the definitions of each `Tj`. So LLP 0100
   frames every row. The debt is that of B27 server item 7: each import
   row that no flush has written holds one unit, and a Date adds no
   term. The response closes only at a flush end with zero units, so
   after every import row, every block of a `qj`, every other regular
   row, `C` and every Blob task, and the close is the normal close of
   B22 server item 9.
6. **Queues and ledgers.** B27 server items 8 and 9 supply the proposed transfer. The import
   rows are FIFO on their own queue. The block of each `qj` is
   contiguous on the regular queue, and its model row holds `$D` and a
   text at each Date slot and a by-value marker at each symbol slot.
   B28 claims no order between an import row and a regular row, no
   bound on that order and no rows of a particular flush. The row at a
   `qj` can reach the client before the import row of one of its keys.
   Neither step calls ledger code, and neither `$D` nor a by-value
   marker is the ledger case `$y`. Preserving `J1`–`J6` of LLP 0156 B12
   after each step is the proposed ledger obligation. The flag adds no ID, pending unit, row or wait, and
   the client gets the word of the ledger-off build.
7. **Counts.** Against projection (a), the request has the same IDs,
   pending units, import rows and regular rows by role and owner.
   Against projection (b), it has `|S|` more IDs, pending units and
   import rows, and the same regular rows by role and owner. Only the
   text of each model row at a `qj` with a result Date or a result
   symbol differs. The row texts, the bytes, the flush cuts, the
   absolute IDs and which retry charges a key are not claimed. The
   bytes of a Date text are claimed only with DS of LLP 0159 B26.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–7 do not depend on `N`, also for `N = 0`.

**Production client.**

1. **Routing.** B27 client items 1 and 2 supply the proposed transfer. A result Date is inside
   the row at `qj`, with no row and no ID. A symbol ID occurs only in
   the rows at the `qj` whose results hold its key. The root waits on no
   `pj` and on no symbol chunk.
2. **The parse of `qj`.** The parse is one call of
   `initializeModelChunk`, which saves and restores
   `initializingHandler` (lines 1338, 1339, 1354 and 1356 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   `beginChunkInitialization` sets the handler to `null` and `qj` to
   `BLOCKED` with `null` lists (lines 1205–1213 of
   `Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
   `reviveModel` visits each own index and field once, in order, and
   writes each revived value in place (lines 6532 and 6547–6549 of
   `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
   - **A Date slot.** Case `D` returns a new Date of the parsed text.
     It reads no chunk and no handler
     (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   - **A symbol slot.** The by-value marker takes the default case
     (`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`)
     and the three states of B27 client item 3: a recipe chunk of the
     key, parsed inline in a nested `initializeModelChunk` that
     restores the handler of `qj`; an initialized chunk; or a pending
     chunk, where `waitForReference` adds one dependency to the handler
     of the parse and one reference with the container and key of the
     slot, and the slot holds `null` (lines 2358–2396 of
     `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).

   A Date step does not read `initializingHandler`, and a wait reads no
   Date. So the order of the Date and symbol slots in the walk changes
   nothing. At the end of the parse each Date slot holds its client
   Date, each symbol slot holds its symbol or `null` with one reference,
   and the handler is `null` exactly when no slot waited. A client Date,
   a symbol or `null` at index 0 is not the sentinel, so no array is
   read as an element tuple (line 6535). Then
   `completeChunkInitialization` runs
   (`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`).
   With no dependency, `qj` becomes `INITIALIZED` with a `null` reason,
   as in B25 client item 2. With some dependency, it sets
   `handler.value` to the parsed `Tj` and `handler.chunk` to `qj`
   (lines 1255–1256), and `qj` stays `BLOCKED` with `null` lists,
   because no listener was added during the parse (lines 1259–1262 and
   1328–1332). The parse calls no function of the program and no
   controller step. `qj` has edges only to the definitions of `Tj` and
   to symbol chunks of rank zero, so it has rank at most one. `qj` is
   parsed at most once. The number of dependencies is not claimed equal
   across schedules.
3. **The client Dates in `handler.value` while `qj` is `BLOCKED`.**
   While `qj` is `BLOCKED`, the parsed `Tj` and its client Dates are
   reached only from `handler.value` of the one parse of `qj` and from
   the containers of its references. `qj` keeps its listener list in
   its `value`, not `Tj`. The program holds only `qj`, and `then` on a
   `BLOCKED` `qj` appends the callback (lines 372–380 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   No step of the class writes a Date slot or replaces `handler.value`
   before the release:
   - **The slot write.** `fulfillReference` writes `parentObject[key]`
     only for the slot of its own reference (line 2221 of
     `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
     Only a symbol slot waits, and a Date slot has a different key or
     container. So no reference writes a Date slot.
   - **The path and lazy loops.** The path is empty, and the value is a
     symbol, so the loops of lines 2092–2213 read no `handler.value`.
   - **The empty key.** Line 2226 acts only when the key is `''` and
     `handler.value` is `null`. The parser root has the key `''`, and
     so would an authored empty field, so B28 does not use the key.
     `handler.value` is the parsed `Tj`, which is not `null`, because
     each reference of this handler is fulfilled in the wake of an
     import row after the parse has ended (B27 client items 5–6). That
     suffices for every key.
   - **The element update.** Lines 2233–2237 act only when
     `handler.value` has `$$typeof` equal to the element type. The
     parsed `Tj` is a record with no own `$$typeof`, by the key
     restrictions, or an array. The debug transfer acts only under
     `__DEV__`.
   - **Errors and cycles.** The `try` block does not throw for these
     references, because `createModel` returns the symbol for a key
     other than `then`
     (`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
     So `rejectReference` does not run (line 2269). No reference is on
     `qj` (B27 client item 4), so no cycle test reads the handler of
     `qj`.

   At the last dependency `initializeChunkIfUnblocked` passes
   `handler.value` to `initializeBlockedChunk` (line 2061 of
   `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`),
   which sets it as the value of `qj` (lines 2028–2030 of
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   The proposed release correspondence would retain each Date at its
   slot, with its object and time value from parse through release,
   and give the retained `Tj` to callbacks on `qj`.
4. **The import-row wake writes only symbol slots.** B27 client item 5 is the proposed transfer with the result Dates. `wakeChunk` takes the references of the
   list of a key `s` in the order that the waits added them
   (`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
   Each one writes its own symbol slot and removes one dependency of its
   handler. Two slots of a repeated key, in one `Tj` or in two results,
   have two references, so each slot is written once and each removes
   one dependency. No reference writes a Date slot (item 3). At the last
   dependency of `qj`, `qj` becomes `INITIALIZED` with the parsed `Tj`,
   in which every symbol slot holds its symbol and every Date slot holds
   the client Date of the parse. Then its listeners run in the order of
   their `then` calls.
5. **Callbacks before later references of another `qi`.** The list of
   `s` can hold a reference of `qa` before a reference of another `qb`.
   If the earlier reference removes the last dependency of `qa`, the
   callbacks of `qa` run inside the loop of `s`, before the later
   reference (lines 2031–2032 of
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   Each such callback gets the complete `Ta`. At that moment `qb` is
   still `BLOCKED`. Its parsed `Tb`, with its client Dates, is in
   `handler.value` of `qb`, and some of its symbol slots hold `null`.
   The callback cannot reach `Tb` (item 3). A nested `then` on `qb`
   appends the callback after the other listeners of `qb`. When the loop
   later fulfills the last reference of `qb`, `qb` is released with the
   same `Tb` and the same client Dates, and its listeners, also the new
   callback, run in their order. A nested `then` on `qa` calls the
   callback at once with the same `Ta` (lines 366–371 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   A nested `then` on a recipe `qi` parses it under item 2. That parse
   makes the client Dates of `Ti` and adds references only to pending
   chunks other than `s`. The other cases are those of B27 client
   item 6. The loops of the wake continue on unchanged lists (B27 client
   items 5–6). A call on the handle from such a callback is a call of
   the program, under B20 client item 7.
6. **Inline `then` from the wakes of the controller.** B27 client item 7 is the proposed transfer with the parse of item 2. Case `D` reads and writes no state of
   the controller, so the write index and the latch at each wake are
   those of B22 client item 5. A callback that the parse queues runs
   later in an import-row wake, outside every controller step.
7. **Independent wakes.** B27 client item 8 supplies the proposed transfer. A wake of one kind
   changes no handler, slot, cell, client Date, client Blob or chunk of
   another kind, and no reference writes a Date slot of a result
   (item 3).
8. **EOF and a late demand.** The proposed B27 client item 9 transfer
   would leave each `qj` at EOF as a recipe or `INITIALIZED` with a
   `null` reason, with no result Date held only by a handler. Each
   symbol chunk is a recipe or `INITIALIZED`. A `then` on a recipe `qj`
   after EOF parses it with no dependency, makes its client Dates in
   that parse and calls the callback in the same call. Case `D` reads no
   chunk, so EOF changes no result Date.
9. **Sites and identity.** The sites are those of B22 client item 8,
   the result Date sites of B25 client item 6 and the result symbol
   sites of B27 client item 10. A Date site and a symbol site are
   different slots.
   - **Result Date sites.** Each has one client Date, made by its own
     `new Date` step in the one parse of `qj` (item 2) and kept through
     the `BLOCKED` state (item 3). Different sites give different
     objects. A result client Date is different from each outcome client
     Date, which the parse of a cell or of `u` makes (B20 client item
     9), from each client Blob and from every other decoded node. Equal
     epochs are not an alias test. Each has the authored time value,
     with no DS (LLP 0133 B1, LLP 0159 B26).
   - **Result symbol sites.** Each holds `Symbol.for` of its key after
     `qj` is initialized, whether the parse read it inline or a wake
     wrote it. Two sites hold the same value exactly when their keys are
     equal, in one result or across results (LLP 0133 B4).

   The authored result Dates are singly held and disjoint, and no
   symbol step makes or shares a node. The proposed comparison would preserve the authored partition in
   the decoded values across schedules.
10. **Zero readers and values that no call demands.** B22 client item 9 supplies the proposed transfer. The result Dates and symbols are decoded from the chunks `qj`
    and the symbol chunks, not from a cell. So an `X` field with no
    reader still has no client Date and no client Blob of its handle.
    B28 makes no claim for a `qj` on which the program calls no `then`,
    or for a cell that no call takes.
11. **Observation, agreement and liveness.** The observation of B22
    client item 10 is extended at each result Date site by a native
    Date of the client realm with the authored time value, and at each
    result symbol site by the registry symbol of its key, at the same
    own key or index. The proposed comparison would align completed runs on that observation, using B27 for projection
    (a), by B25 for projection (b), by projection (c) for the decode of
    each result (LLP 0133 B1, B3 and B4 with ledgers off, LLP 0156 B12
    with the flag on), and by preserving the relation proposed in item 9. The liveness
    obligation uses B27 client item 12. A result Date adds no step that needs
    service, and EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 when
`p1 ≥ 2`, concern `MB1+TPDS` in the ledger-off profile of LLP 0134 and
in the pinned build with the flag on and no authored ledger use. The
steps inside the handle, the Blob work and the outcome Dates are those
of B20, and the steps of each Promise field are those of B22, with the
result Date steps of B25 and the result symbol steps of B27. Both
passes of the retry of `qj` take the type tests of the projections,
also at an `@@iterator` key. Its row walk takes the Date step and the
symbol step at different slots, with no state that the other reads
other than the scratch model of `qj`. The request has the IDs, pending
units and import rows of projection (a), and `|S|` more than projection
(b). The parse of `qj` makes one client Date for each Date slot, adds
one dependency for each symbol slot whose key row has not arrived, and
keeps its client Dates at their slots in `handler.value` while `qj` is
`BLOCKED`. An import-row wake writes only symbol slots, also for
repeated keys. Callbacks can run inside that wake before later
references of another `qi`, and they cannot reach a result that is
still `BLOCKED`. EOF leaves each `qj` and each symbol chunk for a late
demand. The observation is extended by result Dates and result symbols
by result owner and slot. The dependency counts, which retry charges a
key, the row texts, the bytes, the flush cuts and the absolute IDs are
not claimed. No new outcome shape and no ruling.

**Limits.**

- **Several iterator fields, ordinary Dates and root symbols.** `MBTPD`,
  `MBSDTPD` and `MB1+SDTPD` of B26 with result symbols. Not in
  `MB1+TPDS`. The first missing facts are those of the limits of B27:
  the import-row wake beside `k ≥ 2` handles, and the one
  `writtenSymbols` map and wake loop shared with the root job and
  chunk 0. B29 gives the first for `MBTPD`, as `MBTPDS`, and B30 gives
  the second for `MBSDTPD` and `MB1+SDTPD`, as `MBSDTPDS` and
  `MB1+SDTPDS`.
- **A whole Date or symbol result and shared result Dates.** Not in
  `MB1+TPDS`, with the first missing facts of the limits of B25 and
  B27.
- **The element sentinel, other symbols, invalid Dates and Dates with
  added properties.** Not in `MB1+TPDS`, with the first missing facts of
  the limits of B21 and B27.
- **Other leaves and nodes in a result.** A Blob, a Promise, a
  collection, an alias or a shared node. Not in `MB1+TPDS`, with the
  first missing facts of the limits of B22.
- **Values that no call demands.** No claim (client item 10).
- **Development and the renderer lift.** B28 does not transfer
  `MB1+TPDS` to a development profile or to the renderers of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order, count and byte claims.** An order between an import row and
  a regular row, a bound on that order, the rows that a particular
  flush writes, which retry charges a key, equal dependency counts
  across schedules, the bytes of a Date text without DS, equal row
  bytes, equal flush cuts and the absolute IDs are not claimed.

### B29: Registry symbols, alone or with valid Dates, in the Promise results of `MBTP`, `MBTPS` and `MBTPDS`

Prose-only. B29 is a separate narrow claim for the inputs of `MBTP` of
B23 and of `MBTPD` of B26 whose Promise results also hold the result
symbols of B27. It does not widen B1–B28, and it does not widen
LLP 0107, LLP 0133,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B37,
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B20 or [LLP 0159](0159-flight-blob-root-fields.explainer.md) B1–B9.
It is a production claim, in both ledger profiles. It is a positive
source explanation at the pin for every finite number of fields,
readers, ordinary nodes, Promise fields, result nodes, result Dates,
symbol slots, keys, items, Blob leaves, windows, outcome Dates and
calls. It reads committed source with `git show`. It uses no build,
probe, model or gate, and no model checks it.

It takes the steps inside each handle, the Blob work and the outcome
Dates from B19, and the steps of each Promise field from B23. From B27
it takes unchanged only server items 2 and 3 and client items 3 and 4,
and from B28 only server items 2 and 3 and client item 2. These name no
handle: they are the two passes and the row walk of one retry of `qj`,
the parse of one `qj` and the listeners of one `BLOCKED` `qj`. Where
it cites another item of B27 or B28, it reads that item for every
handle and checks again each step that names the handle or the one
field of `MB1+TP`. It derives again from the source each step where a
result symbol meets several handles: the one `writtenSymbols` map across the retries in
batches that also hold Blob tasks of several handles, the charge of
each key and the total `|S|`, the shared state of the retries against
the jobs of the handles, the import queue beside the regular queue, the
debt and close, the ledgers, the root grant, the local ranks, the
client Dates of a `BLOCKED` `qj` against the wakes of the handles, the
import-row wake with its nested calls on every handle, the inline
`then` inside a step of one controller, EOF, the identity by result
owner and the zero-reader facts. This is the first missing fact that
the B27 and B28 limits name for several iterator fields, for these two
narrow forms only. Root symbols and ordinary Dates stay out of B29.
B30 gives them, with the import-row wake that B24 and B26 share with
chunk 0.

**Inputs.**

1. **`MBTPS`.** An input of `MBTP` of B23 whose results hold result
   symbols under input items 1 and 2 of B27, with `MBTP` in place of
   `MB1+TP`. Input item 1 of B23 holds with these symbols added: a
   result symbol is at an own field of a record, or an own index of a
   dense array, of some `Tj`, at a key that satisfies the key
   restrictions of LLP 0107. No `Tj` is a whole symbol. `Sj` and `S`
   are as in B27. The rest of the ordinary part and every outcome of
   every handle hold no symbol (B19 base item 2, B23), and no result
   holds a Date. So `MBTPS` has no root symbol, no ordinary Date and no
   result Date.
2. **`MBTPDS`.** An input of `MBTPD` of B26 item 1 whose results also
   hold result symbols as in item 1. The request has at least one
   result Date and at least one result symbol, in one result or in
   different results. Each result Date satisfies input items 1 and 2 of
   B25, read for every handle as in B26 input item 1. So `MBTPDS` has
   no root symbol and no ordinary Date.
3. **Bases.** These projections are inputs of classes that are already
   described above:
   - **`MBTPS`.** (a) With each result symbol replaced by `null` at its
     own slot, an input of `MBTP` of B23 with the same fields, reader
     counts, ordinary part, Promise fields, Blob leaves, windows,
     outcome Dates, outcomes and call program. (b) With each Blob leaf
     replaced by `null` at its own slot, an input of `MET` of LLP 0156
     B37 when `x = 0`, and of `MXET` of LLP 0157 B20 when `x ≥ 1`.
   - **`MBTPDS`.** (a) With each result Date replaced by `null`, an
     input of `MBTPS` of item 1. (b) With each result symbol replaced
     by `null`, an input of `MBTPD` of B26. (c) With each Blob leaf
     replaced by `null`, an input of `MET` when `x = 0`, and of `MXET`
     when `x ≥ 1`. With both substitutions of (a) and (b), an input of
     `MBTP`.

   *Admission of the projections.* B29 does not assume them. A `null`
   at a result slot is a scalar of base item 2 of B19, so projection
   (a) of `MBTPS` satisfies input item 1 of B23, and its other parts are
   those of the input. Projection (a) of `MBTPDS` keeps at least one
   result symbol and no result Date, so it satisfies item 1.
   Projection (b) of `MBTPDS` keeps at least one result Date and no
   result symbol, so it satisfies B26 input item 1. For the no-Blob
   projections, `ME` of LLP 0156 B37 and `MXE` of LLP 0157 B20 take any
   ordinary part of `M` of LLP 0156 B10. That admits, in one root,
   valid Dates and registry symbols other than the sentinel at
   ordinary field, index and result slots, and fulfilled native
   Promises at field slots with values of that domain (LLP 0156 B37,
   the admission of B26). So each `Tj` with its result symbols, and
   with its result Dates for `MBTPDS`, is such a value. B10 items 1–3
   of LLP 0156 hold: each `pj` has no `status` before its discovery
   (B22 input item 1), each result Date has the native `toJSON`, the
   bound `AM` takes the term `|S|` and no term for a Date (LLP 0133 B2,
   LLP 0134 B8), and the disjointness holds by B23 input item 2,
   because a symbol is a primitive. Input item 2 of `MET` and of
   `MXET` holds, because each outcome Date is disjoint from every
   Promise and its result. The projection has no Blob. So the admission
   is exact, and B29 needs no narrower class.

B29 adds no other premise. It keeps every other guard of B19, B23, B25,
B26 and B27: no Date or symbol in the ordinary part outside the
results, so none of the enriched roots of B21 and B24, no whole Date or
symbol result, no Blob, Promise, other thenable, Map, Set, alias or
shared node in a result, no shared, aliased or other Promise, no
element sentinel, no invalid Date and no Date with added properties, no
root Blob field, no hint, no development step, no renderer lift and no
new outcome placement.

*Exact base intersection.* Each class is the set of inputs that satisfy
items 1–2 and whose projections are in the classes of item 3. `MBTPS`
is disjoint from `MBTP`, because it has a result symbol, from `MBTPD`,
`MBSDTPD` and `MB1+SDTPD`, because it has no result Date, and from
`MB1+TPS` and `MB1+TPDS`, because `k ≥ 2`. `MBTPDS` is disjoint from
`MBTPS`, because it has a result Date, from `MBTPD`, because it has a
result symbol, from `MBSDTPD`, because it has no ordinary Date and no
root symbol, and from `MB1+TPDS`, because `k ≥ 2`. No other class of
B1–B28 has a symbol in a result. Projection (a) of `MBTPS` has Blob
tasks of several handles and Promise tasks, and no import row.
Projection (b) of `MBTPDS` has Blob tasks and result Dates, and no
import row. Each no-Blob projection has result symbols and import rows
beside several handles, and no Blob task. So no lemma run has a Blob
task and a result symbol in one request, and each step where they meet
is derived below.

**Server.**

1. **Root job, reactions and pings.** B23 server items 1 and 2 supply the proposed transfer.
   The root job visits `R` once, makes the `k` stream tasks and the
   `nP` Promise tasks, and reads no node of a `Tj`. The ordinary part
   outside the results holds no symbol (item 1), so the root job takes
   no symbol branch, and `writtenSymbols` and the import queue are
   empty when it ends. The value reaction of `pj` reads no node of
   `Tj`. So no step visits a result symbol or a result Date before the
   retry of `qj`.
2. **The retry of `qj`.** B27 server items 2 and 3 are proposed for each `qj`
   of `MBTPS`, and B28 server items 2 and 3 for each `qj` of `MBTPDS`.
   The first pass visits no child of `Tj`. The row walk takes the
   symbol branch at each symbol slot, with its hit or miss arm
   (`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`),
   and at each Date slot the test of lines 3572–3578, one call of the
   native `toJSON` (line 3581 of
   `Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`)
   and the string arm. The retry completes its task with no suspension.
3. **The jobs of the handles take no symbol branch.** The item jobs and
   the done jobs of each handle, each `uh`, each Blob read and each
   Blob retry render only outcomes and Blob models, which hold no
   symbol (item 1). In production the only other read of
   `writtenSymbols` is in the debug walk, which throws outside
   `__DEV__` (B27 server item 4). So the symbol steps of the request
   are those of the retries of the `qj`, and the keys in the map at the
   start of the retry of `qj` are `Wj`, the union of the `Si` of the
   Promise retries that ran before it. The jobs of the handles and the
   Blob retries that run between two Promise retries add no key.
   - **Per-retry charge.** The retry of `qj` charges exactly the keys
     of `Sj` that are not in `Wj`. Each costs one ID, one pending unit
     and one import row, at its first slot in the order of the walk of
     `Tj`. Each other slot takes the hit arm and costs none.
   - **Proposed accounting.** The single-retry premise from B23 server
     item 4 motivates partitioning `S` by charged sets and charging
     one ID, pending unit and import row per key across job and batch
     orders.
   - **Schedule dependence.** Which retry charges a key depends on the
     order of the Promise retries. A batch takes the whole pinged list,
     with Promise tasks and Blob tasks of several handles in ping order
     (B23 server item 3), and the order of the value reactions and of
     the read steps of the Blob leaves is not fixed by the source. So
     the charging retry, the ID of a key and the marker text at each of
     its slots are not claimed. The marker of a key is the same text at
     each of its slots in every result of one run.
4. **Three kinds of state.** For each location that a symbol step or a
   Date step writes, no step of any handle, of any Blob leaf or of the
   root job reads it, other than as in projection (a):
   - **The scratch state of each retry.** The scratch model of task
     `qj`, `modelRoot` and `serializedSize`, which the retry saves and
     restores (B23 server item 5, B28 server item 4). Task `qj` is not a
     stream task, not a `uh` and not a Blob task. No step of a handle
     reads a model that a Promise step wrote.
   - **The shared symbol state.** `writtenSymbols` and the import
     queue. Only the symbol steps of the retries of the `qj` read or
     write the map (item 3). Only they push on the import queue,
     because the other steps are those of projection (a), which has no
     import row. The flush reads the import queue (item 7). No step of a handle, a Blob leaf
     or the root job reads either.
   - **The counts.** The ID counter and `pendingChunks`. Every job and
     retry of the class writes them, also the jobs of the handles and
     the Blob retries. Each step reads the counter only to take its next
     ID, and reads `pendingChunks` only in the close test at a flush end
     (items 5–6).

   A symbol step reads and writes no dedupe entry, unit, async store,
   task set, pinged list, abort listener or state of a handle, and a
   Date step writes only scratch state (B27 server item 5, B25 server
   item 4). So B23 server item 5 is proposed with the symbols and the Dates.
   A step of a handle or a Blob retry reads a value that a symbol step
   wrote only in the counts, and a Promise retry reads a value that
   another Promise retry wrote only in the counts and `writtenSymbols`,
   as item 3 states.
5. **Shared batches and IDs.** A batch holds Blob tasks of any handles
   and Promise tasks in ping order. Each retry runs in the unit frame
   of its own task and pushes its whole regular block (B23 server
   item 8). So a Blob retry pushes the rows of the same retry in
   projection (a), and a Promise retry pushes the regular block of the
   same retry in the no-Blob projection, relative to the counter at its
   start, and the import rows of its charges, relative to the map at
   its start. Each job and each retry takes its IDs from the one
   counter in its own synchronous order, so the definitions of `Tj` and
   the keys that its retry charges interleave in the order of the walk.
   The proposed LLP 0156 B3 transfer would keep IDs for handles, Blob
   leaves, `qj` and keys distinct across job and retry orders. The
   bound is `AB` of B5 over the leaves of all handles, with `AM` of
   LLP 0156 B10 item 2 for the ordinary part of the no-Blob projection,
   which counts the Promise tokens, the definitions of the results and
   the term `|S|`, and no term for a Date. Require that bound to be at
   most `2^31 - 1`, with the length bounds of LLP 0134 B8 for the
   definitions of each `Tj`. So LLP 0100 frames every row. The order
   and the absolute IDs are not claimed.
6. **Debt and normal close.** At each job boundary `pendingChunks` is
   the sum of the terms of B23 server item 9 and one unit for each
   import row that no import loop has taken. The import loop removes
   the unit of each row that it takes before it writes that row (line
   8053 of
   `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
   A row whose write returns false is still taken: the loop counts it
   and stops (lines 8056–8059), and the splice removes the taken rows
   (line 8062). A row that no loop has taken keeps its unit.
   The response closes only at a flush end with zero units
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`),
   so after every `Ch` is queued, every Blob task of every handle is
   retried, every `qj` is retried, every import row is written and
   every regular row is written. Each `pj` fulfills, so no error row is
   made, and the close is the normal close of B23 server item 9. The
   lifetime pending count is that of projection (a) of `MBTPS` plus
   `|S|`, and that of `MBTPDS` is the same as for its projection (a).
7. **The two queues and the flushes.** The import rows are on the
   import queue in FIFO order of their charges across all retries. The
   block of each `qj` is on the regular queue, contiguous, and the proposed O1–O4 order of
   B3 uses `k` chains and that block as one more block (B23
   server item 10). Each flush runs the import loop first, then the
   hint loop, the ledger loop of the flag-on build and the regular
   loop. The flushes are the flush at the end of each batch (lines
   7909–7910 of
   `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`)
   and the flushes that `enqueueFlush` schedules from an item job or a
   done job of a handle
   (`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`).
   `enqueueFlush` schedules one only when `flushScheduled` is false,
   the pinged list is empty and `request.destination` is set (lines
   8327–8335; the arm of the debug destination is development-only).
   The flush runs later, in a task of `scheduleWork`, as
   `performScheduledFlush` (lines 8339 and 8343–8345). Only when its
   push makes the pinged list one long does `pingTask` set
   `flushScheduled` to whether a destination is set (lines 3440–3441 of
   `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`),
   and the end of a flush with a destination clears it (line 8205 of
   `Source packages/react-server/src/ReactFlightServer.js:8001@f732f2ad70f3`).
   So whether a job of a handle schedules a flush, and which rows that
   flush finds, depend on the schedule. B29 uses only that each flush
   runs the import loop first and the close test at its end.
   A flush with no destination writes no row
   (`Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`),
   and a false write in the import loop clears `request.destination`
   and keeps the local destination for the later loops of that flush
   (B27 server item 8). So B29 claims only FIFO inside each queue, O1–O4
   for the regular rows and that every import row and every block
   precedes close (item 6). It claims no order between an import row
   and a regular row, also a row of a handle, an input block, a `Ch` or
   the block of the `qj` that charged it, no bound on that order and no
   particular rows for a particular flush. The row at a `qj` can reach
   the client before the import row of one of its keys.
8. **Ledgers.** With the flag on, B23 server items 7 and 11 supply the proposed transfer. A
   symbol step and a Date step read no unit and call no ledger code
   (B27 server item 9, B28 server item 6). The retries make no task, so
   the creators are those of B23 server item 7. The ledger queue is
   empty, so the ledger loop of each flush writes nothing and does not
   return. Neither `$D` nor a by-value marker is the ledger case `$y`.
   Preserving `J1`–`J6` of LLP 0156 B12 after each step is the proposed ledger obligation. The flag adds no
   ID, pending unit, row or wait, and the client gets the word of the
   ledger-off build.
9. **Counts.** Against projection (a) of `MBTPS`, the request has `|S|`
   more IDs, pending units and import rows, and the same regular rows
   by role and owner. `MBTPDS` has the IDs, pending units, import rows
   and regular rows of its projection (a), and against its projection
   (b) `|S|` more IDs, pending units and import rows. The counts of
   each handle and of the Blob leaves are those of B23 run (a). Only
   the text of each model row at a `qj` with a result symbol or a
   result Date differs. The row texts, the bytes, the flush cuts, the
   absolute IDs and which retry charges a key are not claimed. The
   bytes of a Date text are claimed only with DS of LLP 0159 B26.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–9 do not depend on any `Nh`, also for `Nh = 0`.

**Production client.**

1. **Routing and symbol chunks.** All IDs are distinct (server item 5).
   B27 client item 1 supplies the proposed transfer: an import row reaches `resolveModel` at its
   ID and installs a recipe or resolves a pending chunk, and its parse
   gives case `S` with no edge. A symbol ID occurs only in the rows at
   the `qj` whose results hold its key. No row of any handle, no Blob
   model and row 0 hold a symbol marker (input item 1). A result Date
   is inside the row at `qj`, with no row and no ID. B23 client item 1 gives the proposed routing comparison for the rows at the `qj` and for the handles.
2. **Root grant and readiness.** The proposed readiness comparison uses B23 client item 2. Chunk 0 has no
   symbol slot, and case `@` returns the chunk of `qj` with no wait. So
   the dependencies of chunk 0, its fill and its grant are those of
   projection (a). The root waits on no `pj`, on no symbol chunk and on
   no chunk of a handle beyond those of B19. The grant of chunk 0, the
   readiness of each `qj` and the arrival of each import row are
   independent.
3. **The parse of `qj` and local ranks.** The proposed rank comparison uses B27 client item 3 for `MBTPS`
   and B28 client item 2 for `MBTPDS`. The parse adds one
   dependency for each symbol slot whose chunk is pending, and makes one
   client Date for each Date slot. It calls no function of the program
   and no controller step. It reads and writes no buffer, latch, write
   index, cell, handler, slot or Date of any handle, no Blob chunk and
   no chunk of the root. It can add a pending chunk for a symbol ID to
   the chunk map and a reference to the lists of a symbol chunk. A
   symbol ID is not the ID of a chunk of any handle (item 1). `qj` has
   rank at most one, and a symbol chunk rank zero. The proposed rank transfer from B19 client item 3 includes these chunks: no chunk or cell of a
   handle and no root chunk has an edge to a `qj` or a symbol chunk,
   and no `qj` or symbol chunk has an edge to them.
4. **Listeners of a `BLOCKED` `qj`.** B27 client item 4 supplies the proposed transfer. The
   program gets `qj` only from the root value, and every listener of
   `qj` is a function of the program, added by `then` from any of its
   functions, also from a callback of a reader of any handle. While
   `qj` is `BLOCKED` its listeners are in the order of the `then`
   calls, and no callback runs.
5. **The client Dates of a `BLOCKED` `qj` across handles.** For
   `MBTPDS`, the proposed rank comparison uses B28 client item 3 for the handles. The parsed `Tj`
   and its client Dates are reached only from `handler.value` of the
   one parse of `qj` and from the containers of its references. No step
   of a handle writes them: each parse of a cell, a `uh`, a `b` or a
   `bj` of any handle has its own handler, and each reference of such a
   parse writes only its own slot in a decoded object of that handle
   (B19 client items 4 and 5). A reference of the parse of `qj` writes
   only its own symbol slot (line 2221 of
   `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
   The update of line 2226 acts only when the key is `''` and
   `handler.value` is `null`. The key does not decide it: the parser
   root has the key `''` (line 6512 of
   `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`),
   and so would an authored empty field. `handler.value` is the parsed
   `Tj`, which is not `null` once the parse has ended (lines 1255–1256
   of
   `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`),
   and each reference of the handler is fulfilled in an import-row wake
   after that (item 6). That suffices for every key. The element update
   and the error path do not act, as in B28 client item 3. At the last
   dependency `initializeChunkIfUnblocked` passes `handler.value` to
   `initializeBlockedChunk` (line 2061 of
   `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
   The proposed release correspondence would retain each client Date
   in its slot of the parsed `Tj` across intervening rows and calls.
6. **The import-row wake beside `k` handles.** B27 client item 5 supplies the proposed transfer,
   and for `MBTPDS` B28 client item 4. `wakeChunk` takes the references
   of the list of a key `s` in the order that the waits added them
   (`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
   Each one is a reference of the handler of a parse of some `qj`,
   because the program holds no symbol chunk and no parse of chunk 0 or
   of any handle reads a symbol ID (item 1). Each writes its own symbol
   slot and removes one dependency. At the last dependency of `qj`,
   `qj` becomes `INITIALIZED` with the parsed `Tj`, and its listeners
   run in their order (lines 2028–2032 of
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   The wake runs in the dispatch of an import row. That row is at no
   stream ID and belongs to no controller, and row dispatch is not
   reentrant. So no fill and no `close` of any of the `k` controllers
   is active, and each controller is at a step boundary. The wake
   itself reads and writes no state of a controller, no cell, `uh`, `b`
   or `bj` of any handle, no chunk of the root and no outcome Date or
   client Blob.
7. **Nested calls inside the import-row wake.** A callback of item 6 is
   a function of the program, and it runs while each controller is at
   a step boundary (item 6). It can call `then` on a Promise chunk or
   the factory, `next()` or `then` on any reader of any handle `h`:
   - **On a `qi`.** The proposed transfer uses the cases of B27 client item 6, and for
     `MBTPDS` those of B28 client item 5. A `qi` that is still `BLOCKED`
     keeps its `Ti` and its client Dates in `handler.value`, and the
     callback cannot reach them. A nested `then` on it appends the
     callback, which runs at its release in its order.
   - **On a reader of `h`.** The controller of `h` is at a step
     boundary, so the call follows the open lemma of LLP 0157 B4 before
     the latch of `h` and the closed lemma after it, and LLP 0156 B6
     for a single-shot reader, as B19 client item 6 states for a
     controller at a step boundary. A nested `then` on a recipe cell of
     `h` parses it with its own handler and restores the outer handler
     at its end. That parse writes only that cell, its own handler and
     the chunks of `h` that its markers name. A nested `then` on a
     blocked cell of `h` appends its callback, which the release of
     that cell calls.

   No nested call writes the list of `s` or of the released `qj` that a
   loop of item 6 holds: `s` and that `qj` are `INITIALIZED` before
   their loops, a nested parse of a `qi` adds references only to
   pending symbol chunks, and a nested parse of a cell of `h` adds
   references only to chunks of `h`. So after a callback returns, the
   loops continue on the same lists, and the other references and
   listeners get the same slots and the same `Tj`.
8. **Inline `then` from the wakes of the handles.** A callback of a
   reader of `h` can run in a fill or `close` of the controller of `h`,
   or in the dispatch of a row at a `b` or `bj` of `h` (B19 client
   item 6). It can call `then` on a recipe `qj`. That parse is that of
   item 3 and changes no state of any controller. So the write index
   and the latch of `h` at that wake are those of B22 client item 5,
   and every other controller is at a step boundary, as in B23 client
   item 5. If the parse adds no dependency, `then` calls the callback
   inline, inside that step of `h`, and a call from it is a call that
   the program could make from the enclosing reader callback (B23
   client item 5). If it adds some, the callback is queued and runs
   later in an import-row wake, outside every controller step of every
   handle (item 6). So `qj` adds no step to any controller and no call
   between its steps that the program could not make from a callback of
   a reader. B29 does not claim that every parse of a `qj` runs outside
   the steps of a controller.
9. **Independent wakes.** An import row wakes only references of the
   handlers of the parses of the `qj` (item 6). The row at `qj` wakes
   only function listeners of `qj`, or none when the parse leaves `qj`
   `BLOCKED`. B19 client item 5 is proposed for the rows of each handle, and
   row 0 wakes only the listeners of chunk 0. No reference of a handle
   or of chunk 0 is on a symbol chunk or on a `qj`, and no reference of
   a parse of a `qj` is on a chunk of a handle or of the root. So the
   wake of one kind changes no handler, slot, cell, client Date, client
   Blob or chunk of another kind, and no reference writes a result Date
   slot (item 5).
10. **EOF and a late demand.** The server closes only after every row of
    every handle, every block of a `qj` and every import row (server
    item 6). So under the complete FIFO delivery of B8, EOF comes after
    every row. The proposed transfer uses B23 client item 7 for the
    handles: each stream
    chunk calls `error`, which returns at once because `Ch` has set the
    latch, also for an `X` handle with no reader, and no chunk and no
    cell of a handle would be blocked at EOF under the candidate
    closure condition. The proposed transfer uses B27 client item 9
    for each `qj` and each symbol chunk: each is a recipe or `INITIALIZED`
    with a `null` reason, and no `qj` is `BLOCKED`, so
    `settleChunkOnClose` acts on none of them (lines 1548, 1553 and 1557
    of
    `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
    The corresponding EOF target leaves no result Date held only by a
    handler. A `then`
    on a recipe `qj` after EOF parses it with no dependency, makes its
    client Dates in that parse and calls the callback in the same call.
    In production the response is held strongly, and no client call
    deletes an entry of its chunk map (lines 473 and 487 of
    `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`).
11. **Sites and identity.** The sites are those of B23 client item 8,
    the result symbol sites of B27 client item 10 and, for `MBTPDS`,
    the result Date sites of B26 client item 3, read for every `j`. The
    owner of a result site is the result of `qj`. A Date site and a
    symbol site are different slots.
    - **Result Date sites.** Each has one client Date, made by its own
      `new Date` step in the one parse of `qj` and kept through the
      `BLOCKED` state (item 5). It is different from each outcome
      client Date of every handle, which the parse of a cell or of a
      `uh` of that handle makes (B19 client item 8), from each client
      Blob and from every other decoded node. Equal epochs are not an
      alias test. Each has the authored time value, with no DS.
    - **Result symbol sites.** Each holds `Symbol.for` of its key after
      `qj` is initialized, whether the parse read it inline or a wake
      wrote it. Two sites hold the same value exactly when their keys
      are equal, in one result or across results (LLP 0133 B4).

    The nodes of each decoded `Tj` are fresh and distinct, and the
    partition of B23 client item 8 is the proposed comparison, because a symbol is a
    primitive and no symbol step makes or shares a node. The authored
    result Dates are singly held and disjoint. The proposed comparison would preserve the authored partition in
    the decoded values across schedules.
12. **Zero readers and values that no call demands.** B23 client item 9 supplies the proposed transfer. The result symbols and the result Dates are decoded from the
    chunks `qj` and the symbol chunks, not from a cell. A Promise
    callback, also one that runs inside an import-row wake, reaches a
    cell of `h` only through a reader of `h`. So an `X` handle with
    `Nh = 0` still has no reserved, returned or parsed cell, no client
    Date and no client Blob, also when the program calls `then` on
    every `qj` and every import row wakes a result. B29 makes no claim
    for a `qj` on which the program calls no `then`, or for a cell that
    no call takes. An import row whose chunk no parse reads stays a
    recipe, which EOF does not change.
13. **Observation, agreement and liveness.** The observation of B23
    client item 10 is extended at each result symbol site by the
    registry symbol of its key, and for `MBTPDS` at each result Date
    site by a native Date of the client realm with the authored time
    value, at the same own key or index. The proposed completed-run
    comparison has two parts:
    - **`MBTPS`.** By B23 for projection (a), by the no-Blob projection
      for the decode of each result (LLP 0133 B1, B3 and B4 with
      ledgers off, LLP 0156 B12 with the flag on), by items 5–7 for the
      slots that an import-row wake writes, and by the relation of
      item 11.
    - **`MBTPDS`.** By the first step for projection (a), which is an
      input of `MBTPS`, by B26 for projection (b), by the no-Blob
      projection and by the relation of item 11.

    The liveness obligation uses B23 client item 10 with service of each
    import row that a demanded `qj` waits on. The
    server writes every import row before close (server item 6), and
    each such row removes its dependencies of every `qj` (item 6). EOF
    grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 for
each handle with `ph ≥ 2`, concern `MBTPS` and `MBTPDS` in the
ledger-off profile of LLP 0134 and in the pinned build with the flag on
and no authored ledger use. The steps inside each handle, the Blob work
and the outcome Dates are those of B19, and the steps of each Promise
field are those of B23, with the result symbol steps of B27 and, for
`MBTPDS`, the result Date steps of B25 and B28. Only the retries of the
`qj` take the symbol branch, against one `writtenSymbols` map: each
retry charges the keys of its result that no earlier retry charged, in
an order of batches that also hold Blob tasks of several handles, and
the request charges each key of `S` once, `|S|` IDs, pending units and
import rows in all. The scratch state of each retry, the shared symbol
state and the counts are kept apart, and no step of a handle reads the
first two. The import rows are FIFO on their own queue and precede
close, and no order with a regular row is claimed. The parse of `qj`
changes no state of any handle, keeps its client Dates in
`handler.value` while `qj` is `BLOCKED`, and an import-row wake writes
only symbol slots while each controller is at a step boundary. Nested
calls inside that wake, on a `qi` or on any reader of any handle, keep
the loops of the wake on unchanged lists. EOF leaves each `qj` and each
symbol chunk for a late demand, and an `X` handle with no reader still
has no client Date and no client Blob. The observation is extended by
result symbols and result Dates by result owner and slot. The
dependency counts, which retry charges a key, the row texts, the bytes,
the flush cuts and the absolute IDs are not claimed. No new outcome
shape and no ruling.

**Limits.**

- **Root symbols and ordinary Dates beside result symbols.** `MBSDTP`
  and `MB1+SDTP` of B24, and `MBSDTPD` and `MB1+SDTPD` of B26, with
  result symbols. Not in `MBTPS` or `MBTPDS`. The first missing fact is
  the one `writtenSymbols` map across the root job and the retries,
  where a result slot of a root key takes the hit arm with no charge,
  and the one wake loop of a symbol chunk whose references belong to
  the handler of chunk 0 and to the handlers of the `qj`. There the
  grant of chunk 0, whose listeners can call the readers of every
  handle, and the release of a `qj` interleave in one dispatch (B24
  client item 5). B30 gives these classes as `MBSDTPS`, `MB1+SDTPS`,
  `MBSDTPDS` and `MB1+SDTPDS`. It shows that no wait list mixes the two
  kinds of reference: no parse of a `qj` precedes the grant, and at the
  grant the chunk of every root key is initialized.
- **A whole Date or symbol result and shared result Dates.** Not in
  `MBTPS` or `MBTPDS`, with the first missing facts of the limits of
  B25 and B27.
- **The element sentinel, other symbols, invalid Dates and Dates with
  added properties.** Not in `MBTPS` or `MBTPDS`, with the first
  missing facts of the limits of B21 and B27.
- **Other leaves and nodes in a result, and other Promises.** A Blob, a
  Promise, a collection, an alias or a shared node in a result, and
  shared, aliased or nested Promises. Not in `MBTPS` or `MBTPDS`, with
  the first missing facts of the limits of B22 and B23, read for every
  handle.
- **Values that no call demands.** No claim (client item 12).
- **Development and the renderer lift.** B29 does not transfer `MBTPS`
  or `MBTPDS` to a development profile or to the renderers of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order, count and byte claims.** An order between an import row and
  a regular row, a bound on that order, the rows that a particular
  flush writes, which retry charges a key, equal dependency counts
  across schedules, the bytes of a Date text without DS, equal row
  bytes, equal flush cuts and the absolute IDs are not claimed.

### B30: Root symbols and ordinary Dates beside registry symbols in the Promise results, `MBSDTPS`, `MB1+SDTPS`, `MBSDTPDS` and `MB1+SDTPDS`

Prose-only. B30 is a separate narrow claim for the inputs of `MBSDTP`
and `MB1+SDTP` of B24, and of `MBSDTPD` and `MB1+SDTPD` of B26, whose
Promise results also hold the result symbols of B27. It does not widen
B1–B29, and it does not widen LLP 0107, LLP 0133,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B37–B38,
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B20–B21 or [LLP 0159](0159-flight-blob-root-fields.explainer.md)
B1–B9. It is a production claim, in both ledger profiles. It is a
positive source explanation at the pin for every finite number of
fields, readers, ordinary nodes, ordinary Dates, root symbol slots,
Promise fields, result nodes, result Dates, result symbol slots, keys,
items, Blob leaves, windows, outcome Dates and calls. It reads
committed source with `git show`. It uses no build, probe, model or
gate, and no model checks it.

It takes the steps inside each handle, the Blob work and the outcome
Dates from B19 when `k ≥ 2` and from B20 when `k = 1`, the root job
with its ordinary Dates, root symbols and Promise discoveries from B24,
and the steps of each Promise field from B22 and B23. From B27 it takes
unchanged only server items 2 and 3 and client items 3 and 4, from B28
only server items 2 and 3 and client item 2, and from B21 only client
items 3–5. These are the two passes and the row walk of one retry of
`qj`, the parse of one `qj`, the listeners of one `BLOCKED` `qj`, and
the waits, wakes and grant of chunk 0. Where it cites another item of
B21–B29, it reads that item for every handle and checks again each step
that names a key. It derives again from the source each step where a
root symbol meets a result symbol: the one `writtenSymbols` map across
the root job and the retries, the charge of each key and the total, the
import queue with the rows of the root job before those of the
retries, the debt and close, the state of each symbol chunk at a parse
of a `qj`, the wait list of each symbol chunk, an inline `then` on a
`qj` inside the import-row grant of chunk 0, the three ways a `qj` is
released, the wakes of result-only keys with their nested calls, the
controllers, EOF and the identity. This is the first missing fact that
the limits of B24, B26, B27 and B29 name for root symbols and ordinary
Dates beside result symbols, for these narrow forms only.

**Inputs.**

1. **`MBSDTPS` and `MB1+SDTPS`.** An input of `MBSDTP` (`k ≥ 2`) or of
   `MB1+SDTP` (`k = 1`) of B24 whose results also hold result symbols
   under input items 1 and 2 of B27, read for every handle. So input
   item 2 of B24 holds with these symbols added: a result symbol is at
   an own field of a record, or an own index of a dense array, of some
   `Tj`, at a key that satisfies the key restrictions of LLP 0107, and
   no `Tj` is a whole symbol. No result holds a Date. The ordinary Dates
   and the root symbols keep input item 1 of B24, so none of them is in
   a result.
2. **`MBSDTPDS` and `MB1+SDTPDS`.** An input of `MBSDTPD` or of
   `MB1+SDTPD` of B26 item 2 whose results also hold result symbols as
   in item 1. The request has at least one result Date and at least one
   result symbol, in one result or in different results. Each result
   Date satisfies input items 1 and 2 of B25, read for every handle as
   in B26 input item 2.
3. **Keys.** Let `SR` be the set of distinct keys of the root symbols,
   the `S` of B21 input item 3, and `SP` the union of the sets `Sj` of
   distinct keys of the results, the `S` of B27 input item 2. `SR` is
   empty when the root holds only ordinary Dates. A key in `SR` and in
   `SP` is a **shared key**. A key in `SP` and not in `SR` is a
   **result-only key**. A key can repeat at several slots of the root,
   of one result and of several results. The intrinsics of B21 input
   item 3 are unmodified on the server and on the client.
4. **Bases.** These projections are inputs of previously described
   classes, or, for (c) of the second group, of item 1:
   - **`MBSDTPS` and `MB1+SDTPS`.** (a) With each result symbol
     replaced by `null` at its own slot, an input of `MBSDTP` or of
     `MB1+SDTP` of B24 with the same fields, reader counts, ordinary
     Dates, root symbols, Promise fields, Blob leaves, windows, outcome
     Dates, outcomes and call program. (b) With each ordinary Date and
     each root symbol replaced by `null` at its own slot, an input of
     `MBTPS` of B29 when `k ≥ 2` and of `MB1+TPS` of B27 when `k = 1`.
     (c) With each Blob leaf replaced by `null` at its own slot, an
     input of `MET` of LLP 0156 B37 when `k ≥ 2` and `x = 0`, of `MXET`
     of LLP 0157 B20 when `k ≥ 2` and `x ≥ 1`, of `ME1T` of LLP 0156
     B38 when `k = 1` and `f1` is a single-shot field, and of `MXE1T`
     (`N ≥ 1`) or `MXE1T0` (`N = 0`) of LLP 0157 B21 when `f1` is an
     `X` field.
   - **`MBSDTPDS` and `MB1+SDTPDS`.** (a) With each result symbol
     replaced by `null`, an input of `MBSDTPD` or of `MB1+SDTPD` of
     B26. (b) With each ordinary Date and each root symbol replaced by
     `null`, an input of `MBTPDS` of B29 when `k ≥ 2` and of `MB1+TPDS`
     of B28 when `k = 1`. (c) With each result Date replaced by `null`,
     an input of `MBSDTPS` or of `MB1+SDTPS` of item 1. (d) With each
     Blob leaf replaced by `null`, an input of the no-Blob class of (c)
     of the first group.

   *Admission of the projections.* B30 does not assume them. A `null`
   at a slot is a scalar of base item 2 of B19 or B20. So projection
   (a) satisfies input item 2 of B24, and for the second group input
   item 2 of B26 with its result Dates, and keeps the rest of the
   input. Projection (b) has the ordinary part of B19 or B20 outside
   the results, with no ordinary Date and no root symbol, and keeps the
   Promise fields with their result symbols, and for the second group
   their result Dates. That is input item 1 of B29 or the inputs of
   B27, and for the second group input item 2 of B29 or the inputs of
   B28. Projection (c) of the second group keeps at least one result
   symbol, no result Date, and its ordinary Dates and root symbols, so
   it satisfies item 1. For the no-Blob projections, `ME` of LLP 0156
   B37 and `MXE` of LLP 0157 B20 take any ordinary part of `M` of
   LLP 0156 B10, and `ME1` and `MXE1` the list of item 2 of `ME1`. Both
   admit, in one root, valid Dates and registry symbols other than the
   sentinel at ordinary field, index and result slots, and fulfilled
   native Promises at field slots with values of that domain (the
   admissions of B26 and B29). LLP 0133 charges each distinct reachable
   key once, at its first visit, also when the key is at a root slot
   and at a result slot (LLP 0133 B2). So a shared key is admitted. B10
   items 1–3 of LLP 0156 hold: each `pj` has no `status` before its
   discovery (B22 input item 1), each Date has the native `toJSON`, the
   bound `AM` takes the term `|SR ∪ SP|` and no term for a Date
   (LLP 0133 B2, LLP 0134 B8), and the disjointness holds by input item
   2 of B24 and of B26, because a symbol is a primitive. Input item 2
   of `MET`, `MXET`, `ME1T` and `MXE1T` holds, because each outcome Date
   is disjoint from every ordinary Date, every Promise and its result.
   The outcome trees hold no symbol, and the projection has no Blob. So
   the admission is exact, and B30 needs no narrower class.

B30 adds no other premise. It keeps every other guard of B19–B29: no
whole Date or symbol result, no Blob, Promise, other thenable, Map,
Set, alias or shared node in a result, no shared, aliased or other
Promise, no shared ordinary or result Date, no element sentinel, no
invalid Date and no Date with added properties, no Date or symbol in an
outcome other than the outcome Dates of B19 and B20, no collection,
alias or shared node in the ordinary part, no root Blob field, no hint,
no development step, no renderer lift and no new outcome placement.
The profile is that of B24 input item 5.

*Exact base intersection.* Each class is the set of inputs that
satisfy items 1–3 and whose projections are in the classes of item 4.
`MBSDTPS` and `MBSDTPDS` have `k ≥ 2`, and `MB1+SDTPS` and
`MB1+SDTPDS` have `k = 1`. The classes of item 1 have no result Date,
and those of item 2 have one. So the four classes are disjoint. Each
has a result symbol, so it is disjoint from `MBSDTP`, `MB1+SDTP`,
`MBSDTPD`, `MB1+SDTPD` and every class of B1–B26. Each has an ordinary
Date or a root symbol (B24 input item 1), so it is disjoint from
`MB1+TPS`, `MB1+TPDS`, `MBTPS` and `MBTPDS`. Projection (a) has root
symbols, Promise tasks and Blob tasks, and no result symbol. Projection
(b) has result symbols, Promise tasks and Blob tasks, and no root
symbol. The no-Blob projection has root and result symbols, also shared
keys, and no Blob task. So no lemma run has a Blob task, a root symbol
and a result symbol in one request, and each step where they meet is
derived below.

**Server.**

1. **The root job charges `SR` first.** B24 server item 1 supplies the proposed transfer. The
   first pass walks `R` once. At the first slot of each key of `SR`, in
   the order of the walk, the symbol branch misses: it adds one pending
   unit, reserves one ID, queues one import row and records the ID in
   `writtenSymbols` (lines 5370–5373 of
   `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`).
   A later root slot of the key hits and returns the same marker. The
   root job reads no node of a `Tj` (B22 server item 1). So when the
   root job ends, the keys of `writtenSymbols` are exactly `SR`, and
   the import queue holds exactly the `|SR|` rows of the root keys, in
   the order of their first slots. The root job ends before every
   reaction, every job of a handle and every batch (B24 server item 3),
   so before every retry of a `qj`.
2. **The retry of `qj`.** B27 server items 2 and 3 are proposed for each `qj`
   of the classes of item 1, and B28 server items 2 and 3 for each `qj`
   of the classes of item 2. The first pass visits no child of `Tj`.
   The row walk takes the symbol branch at each result symbol slot,
   with its hit or miss arm, and at each result Date slot the string
   arm with one call of the native `toJSON`. The retry completes its
   task with no suspension.
3. **One map, root-first charges and the total.** In production only
   the symbol branch of the destructive walk reads or writes
   `writtenSymbols` (B27 server item 4). The jobs of the handles, the
   Blob reads and the Blob retries take no symbol branch, because no
   outcome and no Blob model holds a symbol (B24 input item 3). So the
   keys in the map at the start of the retry of `qj` are `SR ∪ Wj`,
   where `Wj` is the union of the `Si` of the retries that ran before
   it.
   - **Per-slot arms.** At each slot of a shared key the retry takes
     the hit arm and returns the marker of the ID that the root job
     reserved. It charges nothing, also at the first slot of the key in
     `Tj`. At the first slot of a result-only key of `Sj` that is not in
     `Wj` it takes the miss arm, with one ID, one pending unit and one
     import row. Each later slot of that key, in `Tj` or in a later
     result, takes the hit arm. So a key at several slots is charged
     once, at its first slot in the order of the root walk and then of
     the retries.
   - **Proposed total.** With one retry per `qj` (B23 server item 4),
     the candidate accounting charges `SR` in the root job and
     partitions `SP \ SR` across retries, targeting `|SR ∪ SP|` IDs,
     pending units and import rows across job and batch orders.
   - **Schedule dependence.** The root job reserves the ID of each key
     of `SR`. Which retry charges a result-only key, its ID and the
     marker text at its slots depend on the order of the Promise
     retries (B29 server item 3), and are not claimed. A shared key has
     one ID, so one marker text, at every root slot and every result
     slot of one run. No equality of an ID or of a charging job with a
     run of a projection is claimed: in projection (b) a retry charges
     each shared key.
4. **Three kinds of state.** B29 server item 4 is proposed with the root job
   added. The root job writes `writtenSymbols` and the import queue
   only in its symbol steps, before every retry (item 1), and a retry
   writes them only in its symbol steps (item 3). The scratch state of
   the root task and of each retry, the shared symbol state and the
   counts are kept apart as B24 server item 1 and B29 server item 4
   state. No step of a handle, of a Blob leaf or of a value reaction
   reads `writtenSymbols` or the import queue. A retry reads a value
   that the root job wrote only in the counts and in `writtenSymbols`.
5. **IDs and bound.** Each job and each retry takes its IDs from the
   one counter in its own synchronous order. The proposed LLP 0156 B3 transfer would keep IDs for handles, Blob
   leaves, `qj` and keys distinct across job and retry orders. The bound is `AB` of B5 with
   `AM` of LLP 0156 B10 item 2 for the ordinary part of the no-Blob
   projection, which counts the Promise tokens, the definitions of the
   results and the term `|SR ∪ SP|`, and no term for a Date. Require
   that bound to be at most `2^31 - 1`, with the length bounds of
   LLP 0134 B8 for the definitions of each `Tj`. So LLP 0100 frames
   every row. The order and the absolute IDs are not claimed.
6. **Debt and normal close.** At each job boundary `pendingChunks` is
   the sum of the terms of B24 server item 6 and one unit for each
   import row of a result-only key that no import loop has taken. The
   import loop removes the unit of each row that it takes before it
   writes that row (line 8053 of
   `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
   A row whose write returns false is still taken: the loop counts it
   and stops (lines 8056–8059), and the splice removes the taken rows
   (line 8062). A row that no loop has taken keeps its unit. The
   response closes only at a flush end with zero units
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`),
   so only after every import row of `SR ∪ SP`, every block of a `qj`,
   every other regular row, every `Ch` and every Blob task. Each `pj`
   fulfills, so the close is the normal close of B24 server item 6. The
   lifetime pending count is that of projection (a) plus `|SP \ SR|`,
   and for the classes of item 2 it is that of their projection (c).
7. **The import queue and the flushes.** The import queue is FIFO
   (lines 8050–8062), and the root job pushes all its rows before any
   retry pushes one (item 1). So the import loops take the `|SR|` rows
   of the root keys first, in the order of their first slots in the
   walk of `R`, and then the rows of the result-only keys, in the order
   of their charges across the retries. The block of each `qj` is on
   the regular queue, contiguous, and O1–O4 of B3 are proposed with `k` chains
   and these blocks (B23 server item 10). The flushes are those of
   B29 server item 7, a flush with no destination writes no row
   (`Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`),
   and B30 uses no particular flush. B30 claims no order and no equal
   position between a row of the import queue and a row of the regular
   queue: not between a root import row and row 0, and not between a
   result-only import row and the block of the `qj` that charged it, a
   row of a handle, a `Ch` or an input block. The row at a `qj` can
   reach the client before the import row of one of its result-only
   keys. The client items below do not use the root prefix of the
   import queue.
8. **Ledgers.** With the flag on, B24 server item 5 is proposed for the root
   job and B29 server item 8 for the retries. A symbol step and a Date
   step read no unit and call no ledger code (B21 server item 4, B27
   server item 9, B28 server item 6). The ledger queue is empty, so the
   ledger loop of each flush writes nothing and does not return. So
   Preserving `J1`–`J6` of LLP 0156 B12 after each step is the proposed ledger obligation. The flag adds no ID,
   pending unit, row or wait, and the client gets the word of the
   ledger-off build.
9. **Counts.** Against projection (a), the request has `|SP \ SR|` more
   IDs, pending units and import rows. Against projection (b), it has
   `|SR \ SP|` more. The regular rows by role and owner are those of
   both projections, and for the classes of item 2 also those of
   projection (c). The row texts, the bytes, the flush cuts, the
   absolute IDs and which retry charges a result-only key are not
   claimed. The
   bytes of a Date text are claimed only with DS of LLP 0159 B26.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–9 do not depend on any `Nh`, also for `Nh = 0`.

**Production client.**

1. **Routing and the IDs of the two kinds of key.** All IDs are
   distinct (server item 5). The proposed routing correspondence uses B27 client item 1 for the
   import rows. The ID of a key of `SR` occurs in row 0 and, for a shared key,
   in the rows at the `qj` whose results hold it. The ID of a
   result-only key occurs only in the rows at the `qj` whose results
   hold it. No row of a handle and no Blob model holds a symbol marker
   (B24 input item 3). Row 0 holds `$@qj` at each `ej`, `$D` at each
   ordinary Date slot and the marker of a key of `SR` at each root
   symbol slot. An ordinary Date and a result Date are inside their
   rows, with no ID.
2. **No parse of a `qj` before the grant.** B24 client items 2–4 supply the proposed transfer.
   The program gets `qj` only from the root value, so only at or after
   the grant of chunk 0 (B23 client item 2). Before the grant `qj` has
   no listener, so the row at `qj` installs or keeps a recipe and
   parses nothing (lines 3746–3754 of
   `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
   line 1034 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   No other parse reads `qj`: case `@` returns the chunk with no parse
   (`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`),
   and no row other than row 0 names `qj`. So at the grant each `qj` is
   pending or a recipe, and every parse of a `qj` starts after the
   grant.
3. **Every chunk of a key of `SR` is initialized at the grant.** In the
   one parse of chunk 0 each root symbol slot finds the chunk of its
   key a recipe, initialized or pending (B21 client item 3, lines
   2695–2702, 2704–2835 and 2836–2847 of
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   A recipe is parsed in place to `INITIALIZED`. A pending chunk gets a
   reference of the handler of chunk 0. The grant needs zero
   dependencies of that handler (B21 client item 5). Each reference is
   fulfilled only in the dispatch of the import row of its key, after
   `resolveModelChunk` has parsed the chunk to `INITIALIZED` and before
   it calls `wakeChunk` (lines 1038 and 1040 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
   B24 client item 5). The chunk gets no second row (B27 client
   item 1), and EOF does not act on an `INITIALIZED` chunk with a
   `null` reason (lines 1548, 1553 and 1557 of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   So in each grant case (a), (b) and (c) of B21 client item 5, from
   the grant on, the chunk of every key of `SR` is `INITIALIZED`. In
   case (b) the chunk of the key whose row is dispatched is
   `INITIALIZED` before the loop that runs the grant.
4. **One kind of reference on each symbol chunk.** By items 2 and 3, a
   parse of a `qj` finds the chunk of each shared key `INITIALIZED` and
   reads its symbol inline, with no dependency (lines 2704–2835 of
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   So a reference of a parse of a `qj` waits only on the chunk of a
   result-only key. A reference of the parse of chunk 0 waits only on
   the chunk of a key of `SR`, because row 0 names no other symbol ID
   (item 1). The program holds no symbol chunk, so no function listener
   is on one. So the list of the chunk of a key of `SR` holds only
   references of the handler of chunk 0, all added in its one parse,
   before the grant. The list of the chunk of a result-only key holds
   only references of handlers of parses of `qj`, all added after the
   grant. A shared key has one ID and one chunk, and that chunk never
   holds a reference of a `qj`. The proposed transfer would exclude mixed chunk 0 and `qj`
   references from a wake loop. It uses B21 client item 4 and B24
   client item 3 for `SR` and B27 client item 5 and B29 client item 6
   for result-only keys.
5. **The parse of `qj`.** B27 client item 3 is proposed for the classes of
   item 1, and B28 client item 2 for the classes of item 2, with the
   state of each key that items 3 and 4 fix. Each slot of a shared key
   reads the symbol inline. Each slot of a result-only key whose chunk
   is pending adds one dependency and one reference, also when another
   slot of the same key, in `Tj` or in another `Ti`, waits on the same
   chunk. Each other slot reads its symbol inline. Each result Date
   slot gets one client Date in this parse (case `D`,
   `Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   The parse calls no function of the program and no controller step.
   It reads and writes no state of a handle, no slot or handler of
   chunk 0 and no ordinary client Date, and it only reads the value of
   a chunk of a key of `SR`. `qj` has rank at most one, a symbol chunk
   has rank zero, and the proposed rank comparison uses B24 client item 7.
6. **Three ways to release a `qj`.** `qj` becomes `INITIALIZED` with
   its one parsed `Tj` in exactly one of these ways, and its function
   listeners then run in the order of their `then` calls (B27 client
   item 4):
   - **Inline release.** A `then` on a recipe `qj` parses it, the parse
     adds no dependency, and `then` calls the callback in the same call
     (lines 333–336 and 366–371 of
     `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
     The parse writes every symbol slot and every Date slot.
   - **Row release.** The row at `qj` arrives after a `then` on the
     pending `qj`. `resolveModelChunk` parses it, the parse adds no
     dependency, and `wakeChunkIfInitialized` runs the listeners in the
     dispatch of that row (lines 1028–1040 of
     `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
     `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`).
     The parse writes every slot.
   - **Blocked reference release.** The parse, inline or in the row
     dispatch, adds some dependency. `qj` stays `BLOCKED` with its
     parsed `Tj` and its client Dates in `handler.value` (B28 client
     item 3, B29 client item 5), and no callback runs. Each pending slot
     is written later by `fulfillReference` in the dispatch of the
     import row of its result-only key (line 2221 of
     `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
     The reference that removes the last dependency calls
     `initializeChunkIfUnblocked` and `initializeBlockedChunk`, which
     run the listeners in that dispatch
     (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
     lines 2028–2032 of
     `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
     The update of line 2226 does not act, because `handler.value` is
     the parsed `Tj` (B29 client item 5).

   A reference writes only its own symbol slot, and no reference is on
   a Date slot. So a symbol wake makes and writes no client Date: the
   result Dates are those of the parse of `qj` in all three ways, and
   the ordinary Dates are those of the parse of chunk 0. A blocked
   reference release runs only in the dispatch of the import row of a
   result-only key (item 4), never in that of a key of `SR`.
7. **An inline `then` on a `qj` inside a root import-row grant.** In
   grant case (b) the listeners of chunk 0 run inside the dispatch of
   the import row of a key `s` of `SR`, in the calls of B24 client
   item 5. The reference that removes the last dependency is the last
   entry of the list of `s`, because each entry is a reference of chunk
   0 that counts one dependency (item 4). A listener can call `then` on
   a `qj`:
   - **`qj` pending.** The callback is queued (lines 372–380 of
     `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
     It runs at a row release or a blocked reference release of `qj`
     (item 6), in a later dispatch.
   - **`qj` a recipe.** `then` parses `qj` inline under item 5. Each
     slot of a key of `SR`, also of `s`, reads its symbol inline
     (item 3). So the parse can block only on result-only keys whose
     rows have not been dispatched. If it adds no dependency, this is an
     inline release, and `then` calls the callback in the same call.
     Otherwise `qj` is `BLOCKED`, `then` queues the callback (lines
     372–380), and the parse has added references only to the lists of
     chunks of result-only keys, never to the list of `s` or of chunk
     0.
   - **`qj` initialized.** `then` calls the callback at once (lines
     366–371).

   The parse writes only `qj`, its handler, its client Dates, the chunk
   map and the lists of pending chunks of result-only keys. The
   remaining steps of the dispatch read only the list of `s`, which has
   no entry left, and the list of chunk 0 that `wakeChunk` took (B24
   client item 5). So no remaining step reads a value that the parse or
   the callback wrote. No fill and no `close` of a controller is
   active, and a call on a handle from the callback is a call of the
   program under B19 client item 6 or B20 client item 7. In grant cases
   (a) and (c), and for a `then` on a `qj` from a reader callback inside
   a step of a controller, B29 client item 8 holds when `k ≥ 2` and
   B27 client item 7 when `k = 1`, with the parse of item 5.
8. **Reentrant wakes of result-only keys.** The import row of a
   result-only key `t` can arrive before or after the grant. Before
   the grant the chunk of `t` has no listener (item 4), so the row
   installs or keeps a recipe and runs nothing. After the grant, B29
   client items 6 and 7 hold when `k ≥ 2`, and B27 client items 5 and
   6, with B28 client items 4 and 5 for the classes of item 2, when
   `k = 1`. The
   loop of `t` takes only references of handlers of parses of `qj`
   (item 4), writes their slots and releases each `qj` whose last
   dependency it removes. A listener of a released `qj` can call:
   - `then` on chunk 0, which is `INITIALIZED`, so the callback runs at
     once, with no parse and no listener added;
   - `then` on a recipe `qi`, which parses `qi` under item 5: the slots
     of keys of `SR` and of `t` read inline, because the chunk of `t`
     is `INITIALIZED` before its loop, and the parse adds references
     only to the chunks of other pending result-only keys;
   - `then` on a `BLOCKED` `qi`, which appends the callback; if a
     reference of `qi` is later in the list of `t`, the loop releases
     `qi` in the same dispatch, and the callback runs in its order;
   - `next()` or `then` on any reader of any handle, under B29 client
     item 7 or B27 client item 6.

   No nested call writes the list of `t`, of chunk 0 or of a released
   `qj` that a loop holds. So the loops continue on unchanged lists.
   These wakes are reentrant only in this sense: a release in the loop
   of `t` can run program code that starts new parses and new waits on
   other result-only keys, which later import rows wake.
9. **Controller isolation.** Each import row is dispatched outside
   every fill and `close` of each of the `k` controllers, and each
   controller is at a step boundary. A symbol wake, of chunk 0 or of a
   `qj`, reads and writes no buffer, latch, write index, cell, `uh`,
   `b` or `bj` of any handle, no outcome client Date and no client Blob
   (B21 client item 4, B29 client item 6). A row of a handle wakes only
   references of the parses of that handle (B19 client item 5, B20
   client item 6). So the wakes of B24 client item 6 act on disjoint
   chunks, handlers and slots, with the import rows split into those of
   `SR`, which wake only chunk 0, and those of result-only keys, which
   wake only parses of `qj`.
10. **EOF and a late demand.** The server closes only after every row
    (server item 6). So under the complete FIFO delivery of B8, EOF
    comes after every import row, row 0, every row at a `qj` and every
    row of every handle. At EOF chunk 0 is a recipe or `INITIALIZED`
    (B24 client item 8). Each `qj` is a recipe or `INITIALIZED` with a
    `null` reason: a `BLOCKED` `qj` waits only on chunks of result-only
    keys (item 4), whose rows precede EOF and wake it. Each symbol
    chunk is a recipe or `INITIALIZED` with a `null` reason. So
    `settleChunkOnClose` acts on none of them (lines 1548, 1553 and
    1557 of
    `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
    The handles are as in B19 client item 7 or B20 client item 8. A
    first demand of the root after EOF grants it in that `then` (case
    (c)), and a `then` on a recipe `qj` after EOF parses it with no
    dependency, makes its client Dates and calls the callback in the
    same call. In production the response is held strongly, and no
    client call deletes an entry of its chunk map (lines 473 and 487 of
    `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`).
11. **Sites and identity.** The sites are those of B24 client item 9,
    the result symbol sites of B27 client item 10 and, for the classes
    of item 2, the result Date sites of B26 client item 3, read for
    every `j`. A Date site and a symbol site are different slots.
    - **Client Dates.** There are three kinds, made by three kinds of
      parse: an ordinary client Date by the parse of chunk 0, an
      outcome client Date by the parse of a cell or a `uh`, and a
      result client Date by the parse of `qj` (B26 client item 3). No
      symbol wake makes or writes a Date (item 6). So they are
      different objects. Each has the authored time value, with no DS.
      Equal epochs are not an alias test.
    - **Symbols.** Each root symbol slot and each result symbol slot
      holds `Symbol.for` of its key once chunk 0 or `qj` is
      `INITIALIZED`, whether the parse read it inline or a wake wrote
      it. Two slots hold the same value exactly when their keys are
      equal, also a root slot and a result slot of a shared key
      (LLP 0133 B4).

    The nodes of chunk 0 and of each decoded `Tj` are fresh and
    distinct, a symbol is a primitive, and no symbol step makes or
    shares a node. The authored Dates are singly held and disjoint. The proposed comparison would preserve the authored partition in
    the decoded values across schedules.
12. **Zero readers and values that no call demands.** B24 client item
    10 supplies the proposed transfer. The ordinary Dates, the root symbols, the result symbols
    and the result Dates are decoded from chunk 0, the `qj` and the
    symbol chunks, not from a cell. A callback that runs in an
    import-row wake reaches a cell of `h` only through a reader of `h`.
    So an `X` handle with `Nh = 0` still has no reserved, returned or
    parsed cell, no client Date and no client Blob, also when the
    program calls `then` on every `qj`. B30 makes no claim for a `qj`
    on which the program calls no `then`, or for a cell that no call
    takes.
13. **Observation, agreement and liveness.** The observation of B24
    client item 11 is extended at each result symbol site by the
    registry symbol of its key, and for the classes of item 2 at each
    result Date site by a native Date of the client realm with the
    authored time value, at the same own key or index. The proposed
    completed-run comparison has two parts:
    - **Item 1 classes.** By B24 for projection (a), by the no-Blob
      projection for the decode of chunk 0 and of each result
      (LLP 0133 B1, B3 and B4 with ledgers off, LLP 0156 B12 with the
      flag on), by items 4–6 for the slots that a wake writes, and by
      the relation of item 11.
    - **Item 2 classes.** By B26 for projection (a), by the first step
      for projection (c), by the no-Blob projection and by the relation
      of item 11.

    The liveness obligation uses B24 client item 11 with service of each
    import row that a demanded `qj` waits on. The server writes every
    import row before close (server item 6), and each such row removes
    its dependencies of every `qj` (item 8). EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 for
each handle with `ph ≥ 2`, concern `MBSDTPS`, `MB1+SDTPS`, `MBSDTPDS`
and `MB1+SDTPDS` in the ledger-off profile of LLP 0134 and in the
pinned build with the flag on and no authored ledger use. The steps
inside each handle, the Blob work and the outcome Dates are those of
B19 and B20, the root job is that of B24, and the steps of each Promise
field are those of B22 and B23, with the result symbol steps of B27
and, for the classes of item 2, the result Date steps of B25 and B28.
The root job charges each key of `SR` before every retry, and each
retry charges only the result-only keys that no earlier retry charged,
so the request charges `|SR ∪ SP|` IDs, pending units and import rows
in all. A shared key has one ID. The import queue is FIFO with the
rows of the root keys first, and no order or equal position with a
regular row is claimed. No parse of a `qj` precedes the grant of chunk
0, and at the grant the chunk of every root key is `INITIALIZED`. So
chunk 0 waits only on root keys, each `qj` waits only on result-only
keys, and no wait list mixes the two. An inline `then` on a `qj` inside
a root import-row grant can block only on result-only keys. A `qj` is
released inline, at its row or by its last reference, and a symbol wake
writes no Date. The wakes of result-only keys and their nested calls
keep their loops on unchanged lists, each controller is at a step
boundary in every import-row dispatch, EOF leaves chunk 0, each `qj`
and each symbol chunk for a late demand, and an `X` handle with no
reader still has no client Date and no client Blob. The observation is
extended by result symbols and result Dates by result owner and slot.
The dependency counts, which retry charges a result-only key, the row
texts, the bytes, the flush cuts and the absolute IDs are not claimed.
No new outcome shape and no ruling.

**Limits.**

- **A whole Date or symbol result and shared Dates.** Not in B30, with
  the first missing facts of the limits of B21, B25 and B27.
- **The element sentinel, other symbols, invalid Dates and Dates with
  added properties.** Not in B30, with the first missing facts of the
  limits of B21 and B27.
- **Aliases, shared nodes, collections and other Promises.** In the
  ordinary part or in a result, and shared, aliased, nested or other
  Promises. Not in B30, with the first missing facts of the limits of
  B19–B23, read for every handle.
- **Hints and root Blob fields.** Not in B30, with the first missing
  facts of the limits of B19 and B20.
- **Values that no call demands.** No claim (client item 12).
- **Development and the renderer lift.** B30 does not transfer its
  classes to a development profile or to the renderers of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order, count and byte claims.** An order between an import row and
  a regular row, also between a root import row and row 0, a bound on
  that order, the rows that a particular flush writes, which retry
  charges a result-only key, equal IDs or charges against a
  projection, equal dependency counts across schedules, the bytes of a
  Date text without DS, equal row bytes, equal flush cuts and the
  absolute IDs are not claimed.

### B31: Distinct valid Dates as the whole results of Promise fields beside `MB1+T`, `MB1+TPWD`

Prose-only. B31 is a separate narrow claim for the inputs of `MB1+T`
of B20 with Promise root fields of the form of B22, each of which
fulfills directly with a whole valid Date. It does not widen B1–B30,
and it does not widen LLP 0107, LLP 0133,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B38,
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B21 or [LLP 0159](0159-flight-blob-root-fields.explainer.md) B1–B9 and
B26. It is a production claim, in both ledger profiles. It is a
positive source explanation at the pin for every finite number of
readers, ordinary nodes, Promise fields, items, Blob leaves, windows,
outcome Dates and calls. It reads committed source with `git show`. It
uses no build, probe, model or gate, and no model checks it. It takes
the steps inside the handle, the Blob work, the outcome Dates and the
ordinary part from B20, and the steps of each Promise field before its
retry from B22. It derives again from the source each step where a
whole Date result meets them: the default arm and its value reaction,
the retry of `qj` with the Date as its model, the dedupe lookup, the
call of the native `toJSON`, the row at `qj` and the value that it
leaves in `modelRoot`, the IDs and the debt, the ledgers, the client
route of the row, the parse at the empty root key, the identity of the
client Date by result owner, the inline `then`, EOF and a late demand.
This is the first missing fact that the B22 and B25 limits name for a
whole Date result, for this narrow form only.

**Inputs.** An input of `MB1+TPWD` is an input of `MB1+T` of B20 with
`nP ≥ 1` new own fields `e1`, …, `enP` of `R`. Field `ej` holds a
Promise `pj`. Input items 1, 2 and 6 of B22 hold. Items 1–3 below
replace input items 3–5 of B22:

1. **Direct fulfillment with a whole Date.** Each `pj` fulfills
   directly with a Date `Dj`, and it does not reject. `Dj` is the whole
   result of `pj`, not a node of a record or an array. No `pj` fulfills
   with a record, an array or another value. So `MB1+TPWD` has no
   Promise of `MB1+TP` and no result tree. `pj` can settle before or
   after its discovery.
2. **Distinct valid Dates.** Each `Dj` is a valid native Date of the
   request realm with a finite time value, the unmodified
   `Date.prototype` with the native `toJSON`, and no own property, as
   LLP 0159 B26 and LLP 0133 admit it. It is not a Proxy. It is not a
   registered client or server reference, and neither it nor its ISO
   text is tainted. Its time value does not change during the request.
   The `Dj` are distinct objects. No slot of the input holds a `Dj`:
   each `Dj` is disjoint from `R`, `I1`, `g1`, every `pi`, every node
   of the ordinary part, every outcome node, every outcome Date, every
   Blob leaf and every window view of B1 item 5. Two `Dj` can have
   equal time values.
3. **Bases.** Two projections are inputs of classes that are already
   described above:
   - **(a) The Promise projection.** With each `pj` replaced by `null`
     at `ej`, the input is an input of `MB1+T` of B20 with the same
     ordinary part, reader count, Blob leaves, windows, outcome Dates,
     outcomes and call program. This is run (a) of B22.
   - **(b) The no-Blob projection.** With each Blob leaf replaced by
     `null` at its own slot, the input is an input of `ME1T` of
     LLP 0156 B38 when `f1` is a single-shot field, of `MXE1T` of
     LLP 0157 B21 when `f1` is an `X` field with `N ≥ 1` readers, and
     of `MXE1T0` when `N = 0`.

   DS of LLP 0159 B26 is needed only for a claim on the bytes of a
   Date text.

*Admission of projection (b).* B31 does not assume it. The handle, the
outcome Dates and the rest of the ordinary part are those of projection
(b) of B22, which is in these classes. Only the Promise fields change.
Item 2 of `ME1` of LLP 0156 B38, which `MXE1` of LLP 0157 B21 reads
with its list of families and no other, admits a successful native
Promise at a slot that LLP 0107 admits, fulfilled with a value of that
list that is not a thenable. The list has valid native Dates with no
added properties at ordinary field, index or result slots, as LLP 0133
admits them. The Boundary contract of LLP 0133 includes bare root and
result values, and its B1 traces a Date as the whole result of a strong
Promise task. `Dj` has no `then`, so it is not a thenable. So each `pj`
is a Promise of that list at a field slot of `R`. B10 items 1–3 of
LLP 0156 hold: each `pj` has no `status` before its discovery (input
item 1 of B22), each `Dj` has the native `toJSON` (input item 2), a
Date adds no term to the bound `AM` (LLP 0133 B2), and the disjointness
holds by input item 2 of B22 and input item 2 above. Input item 2 of
`ME1T` holds, because each outcome Date is disjoint from every Promise
and its result (input item 2). Item 3 of `ME1` holds, because the
projection has no Blob. So the admission is exact, and B31 needs no
narrower class.

B31 adds no other premise. It keeps every other guard of B20 and B22:
no Date or symbol in the ordinary part, no Promise with a record or
array result, no shared, invalid or extended Date result, no other
result, no shared, aliased or other Promise, no root Blob field, no
hint, no development step, no renderer lift and no new outcome
placement.

*Exact base intersection.* `MB1+TPWD` is the set of inputs that satisfy
items 1–2 and input items 1, 2 and 6 of B22, and whose projections (a)
and (b) are in the classes of item 3. It is disjoint from `MB1+TP` and
from each class of B23–B30, because each Promise of those classes
fulfills with a record or a dense array, and from every class of
B1–B21, because none of them has a Date as a Promise result.
Projection (a) has Blob tasks and no Promise task. Projection (b) has
Promise tasks with whole Date results and no Blob task. So no lemma run
has a Blob task and a whole Date result in one request, and each step
where they meet is derived below.

**Server.**

1. **Root job and the default arm.** B22 server item 1 is the proposed transfer.
   The root job visits each `pj` once, and its dedupe lookup misses.
   `pj` has no `status`, so `serializeThenable` takes the default arm
   (line 1704 of
   `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`).
   The arm makes task `qj` with the model `pj`, writes the entry of
   `pj` with the by-value ID of `qj` and adds the instrumentation pair
   and the value pair. Back in the walk, line 5034 overwrites that entry
   of `pj` with the reference `$@qj`, and the walk writes `$@qj` at `ej`
   (`Source packages/react-server/src/ReactFlightServer.js:1680@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`).
   The entry is that of `pj`, not of `Dj`: a strong Promise task
   registers its Promise and not its result (LLP 0133 B1). The root job
   reads no `Dj`.
2. **The value reaction.** `pj` fulfills with `Dj`, so only the two
   value reactions run, each once, after the root job. The first writes
   `status` and `value` of `pj`, which no later step reads, because no
   later walk visits `pj`. The second forwards no debug information in
   this profile (B22 server item 2), sets the model of task `qj` to
   `Dj` and calls `pingTask` (lines 1847–1851 of
   `Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`).
   Neither reaction reads a property of `Dj`, a unit or a counter.
3. **Ping and batch.** `pingTask` appends `qj` to the pinged list. Only
   when this push makes the list one long does it set `flushScheduled`
   to whether a destination is set and schedule one work batch (lines
   3439–3451 of
   `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`).
   A ping that finds the list nonempty adds its task to the batch that
   is already scheduled. The batch forms and order facts of B22 server
   item 3 supplies the proposed transfer: a batch can hold `qj` beside Blob tasks of the handle,
   in ping order, and runs after the root job and the value reaction of
   `pj`.
4. **The retry renders the Date directly.** The retry frame of B22
   server item 4 supplies the proposed transfer: with the flag on the retry runs in the unit
   frame of `qj`, and `currentUnit` is restored in a `finally` block.
   `retryTaskWithRequest` saves `serializedSize` (line 7746), sets
   `modelRoot` to `Dj` (line 7754) and calls `renderModelDestructive`
   directly with the shared empty root as parent, the empty key and
   `Dj` as the value (lines 7763–7769 of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   No `resolveModel` step and no `toJSON` call comes before this call.
   `renderModelDestructive` writes `Dj` to the scratch model of `qj`
   (line 4742 of
   `Source packages/react-server/src/ReactFlightServer.js:4732@f732f2ad70f3`).
   `Dj` is not the element sentinel and not `null`, and it is an
   object (lines 4756, 4760 and 4764). Its tests then take these
   branches, in this order:
   - **No tag.** `Dj.$$typeof` is `undefined`, so the switch takes no
     case (lines 4765–4965).
   - **No reference.** `Dj` is not a client reference and not a
     registered server reference, the profile has no temporary
     references, and `Dj` is not tainted (input item 2). So lines
     4967–4995 return nothing.
   - **Benign dedupe miss.** The lookup of `Dj` misses
     (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`):
     no walk visits `Dj` before this retry (input item 2), and the
     root job wrote the entry of `pj` only (item 1). `Dj.then` is
     `undefined`, so the walk skips the thenable branch (line 5000).
     With no entry it takes the path-entry branch. The empty key has
     no `:`, and the shared empty root has no entry (LLP 0159 B2), so
     the branch writes no entry (lines 5059–5092 of
     `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   - **No other built-in.** `Dj` is not an array, a Map, a Set, a
     `FormData`, an `Error`, an `ArrayBuffer`, a typed array, a
     `DataView` or a Blob (lines 5094–5165 of
     `Source packages/react-server/src/ReactFlightServer.js:5094@f732f2ad70f3`).
     `getIteratorFn` finds no function at `Symbol.iterator` or
     `@@iterator` and returns `null`
     (`Source packages/shared/ReactSymbols.js:57@f732f2ad70f3`). `Dj`
     is not a `ReadableStream`, and it has no `Symbol.asyncIterator`
     method (lines 5167–5191).
   - **The Date branch.** `Dj` is a Date, so the walk returns
     `serializeDate(Dj)` (lines 5197–5198 of
     `Source packages/react-server/src/ReactFlightServer.js:5197@f732f2ad70f3`).
5. **`serializeDate` calls the native `toJSON` with no argument.**
   `serializeDate` returns `$D` and the value of `Dj.toJSON()`
   (`Source packages/react-server/src/ReactFlightServer.js:4083@f732f2ad70f3`).
   It calls `toJSON` once, with no argument. That `toJSON` is the native
   one of `Date.prototype`, because `Dj` has no own property (input
   item 2). It takes the number-hint primitive of `Dj`, which is its
   finite time value, and returns the ISO text of that value, which
   ends in `Z` (LLP 0159 B26, language facts). The native `toJSON` does
   not use its argument, so the missing key argument changes nothing.
   No other step calls `toJSON` on `Dj`: the retry has no row walk
   (item 6), and no other walk reaches `Dj` (input item 2). So `Dj`
   gets exactly one `toJSON` call in the request. The call goes through
   neither `renderModel` nor the string arm, so it adds neither a key
   nor the ISO text to `serializedSize` (lines 5250–5254 of
   `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
   LLP 0159 B26 W4).
6. **No result definition and no result key.** The retry sets
   `modelRoot` to the returned marker text (line 7778 of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   The marker is a string, so the retry skips the object branch (line
   7800): it writes no dedupe entry for the result and calls no
   `emitChunk`. So neither `Dj` nor its marker is a key of the dedupe
   map at any time in the request. The retry makes no row walk, no
   task and no definition. It reserves no ID and adds no pending unit.
   It stringifies the marker (line 7817) and calls `emitModelChunk`
   with the ID `qj` (line 7818). Then it sets the task completed,
   removes it from the abortable set (lines 7821–7823) and restores
   `serializedSize` (line 7868). The retry does not suspend.
7. **An untagged model row, not a `T` row.** `emitModelChunk` queues
   one row on the regular queue: the hex ID `qj`, `:`, the JSON text of
   the marker and a newline. It puts no tag letter after `:`
   (`Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`).
   The JSON text of a string starts with `"`. With no tee,
   `teeWireRow` does nothing
   (`Source packages/react-server/src/ReactFlightServer.js:1000@f732f2ad70f3`).
   The text arm of `emitChunk`, which makes a `T` row for a string when
   `byteLengthOfChunk` is set, is not reached, because the retry calls
   `emitChunk` only for an object (line 7574 of
   `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
   item 6). The marker is `$D` and the ISO text of 24 or 27 ASCII code
   units of LLP 0159 B26. It has no character that JSON escapes and no
   newline, so its JSON token is 28 or 31 bytes. So the block of `qj`
   is this one untagged model row, and LLP 0100 frames it. Its bytes
   are claimed only with DS.
8. **The residual string in `modelRoot`.** After the retry `modelRoot`
   holds the marker text, not `null`, because the retry has no
   own-root hit that clears it. In B22 the row walk clears it at the
   hit of `Tj`. The source reads `modelRoot` only at lines 4776, 5015
   and 5039, each time as `modelRoot === value` inside the object
   branch of line 4764, where `value` is an object
   (`Source packages/react-server/src/ReactFlightServer.js:4619@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4732@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`).
   A string is never strictly equal to an object. So a read that finds
   the marker takes the branch of a read that finds `null`, and the
   marker can make no hit. The retry of `qj` itself reads `modelRoot`
   at none of these lines, because `Dj` has no entry (item 4). Each
   other retry sets `modelRoot` before its first read (line 7754), and
   each other job and retry reads only a value that it set (B22 server
   item 5). So the residual string changes no branch of the root job,
   of the handle, of a Blob leaf or of another `qi`.
9. **State shared with the handle and the Blob work.** The proposed transfer of B22 server item 5 uses these changes:
   - **`serializedSize`.** The retry saves and restores it, and the Date
     step adds nothing to it (item 5).
   - **`task.model`.** The value reaction and line 4742 write the model
     of task `qj` only, which no other step reads.
   - **`modelRoot`.** Item 8.
   - **The dedupe map.** The new keys are the `pj` only, written in the
     root job. A whole Date result adds no key (item 6).
   - **`currentUnit` and the async store.** As in B22 server item 5.
   - **Counters, task sets and the pinged list.** The root job reserves
     `qj`, one pending unit and one task for each `j`. The retry
     reserves nothing. Each `qj` is pinged once.
   - **The abort signal.** The Promise path adds no abort listener.
10. **IDs, debt and close.** Each job and each retry takes its IDs from
    the one counter in its own synchronous order. The proposed LLP
    0156 B3 transfer would preserve distinct IDs across job orders. The retry of `qj`
    takes no ID. Against projection (a) the root job reserves one more
    ID for each `j`. The bound is `AB` of B5 with `AM` of LLP 0156 B10
    item 2 for the ordinary part of projection (b), in which a Date
    adds no term (LLP 0133 B2). Require that bound to be at most
    `2^31 - 1`. B31 does not claim that a run and a projection have the
    same order or the same IDs. The term of the pending Promise tasks
    is the number of `qj` whose retry has not run. When the retry
    queues the row at `qj`, its unit moves to the term of the queued
    rows. So the response closes only at a flush end with zero units
    (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`),
    after `C` is queued, every Blob task and every `qj` is retried and
    every row, also each row at a `qj`, is written. Each `pj` fulfills,
    so no error row is made, and the close is the normal close of B22
    server item 9. The lifetime pending count adds one unit for each
    `qj` to that of projection (a).
11. **Order.** O1–O4 of B3 are proposed, with the row at each `qj` as one more
    block of one row. It follows the root job and the value reaction
    of `pj`. There is no other order fact for it, and B31 does not
    claim which flush writes it.
12. **Ledgers.** With the flag on, B20 server item 8 is the proposed transfer for
    projection (a), and the Promise steps before the retry are those of
    B22 server items 7 and 11: the creator read in the root job, which
    finds the root unit, and the reactions and the ping, which read no
    unit. The retry runs in its own frame. It makes no task and has no
    hit, so it calls no `resolveCreatorUnit`, `resolveRunningUnit` or
    `recordUnitReference`. `serializeDate` calls no ledger code, and
    `$D` and `$@` are not the ledger case `$y`. Preserving `J1`–`J6` of
    LLP 0156 B12 after each step is the proposed ledger obligation. The flag adds no ID, pending
    unit, row or wait, and the client gets the word of the ledger-off
    build. With the flag off `resolveCreatorUnit` returns `null`, no
    task has a unit, and the retry runs with no frame (B22 server
    items 4 and 7).
13. **Counts.** Against projection (a), the request has for each `j`
    one more ID, one more pending unit and one model row at `qj`, and
    no definition. The counts of the handle, of the Blob leaves and of
    the import rows are those of projection (a). The IDs, the flush
    cuts and the bytes other than the Date text under DS are not
    claimed.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–13 do not depend on `N`, also for `N = 0`.

**Production client.**

1. **Routing of an untagged row.** All IDs are distinct (server item
   10). The byte after `:` in the row at `qj` is `"`, which is not a
   tag letter. So the parser sets the tag to `0` and reads the row up
   to its newline (lines 6250–6254 of
   `Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`).
   The dispatch takes its default arm, which gives the row to
   `resolveModel` (lines 6124–6131 of
   `Source packages/react-client/src/ReactFlightClient.js:6124@f732f2ad70f3`;
   the empty-row branch is development-only). So the row is a model
   row and not a text row. No row of the handle has the ID `qj`. B22
   client items 1 and 2 supply the proposed transfer: the only marker of `qj` is `$@qj` in the
   root row, case `@` returns the chunk with no wait, and the root
   does not wait for any `pj`.
2. **Row of `qj`.** B22 client item 3 supplies the proposed transfer. `resolveModel` makes a
   recipe chunk at `qj`, or resolves the pending chunk there, and
   parses it at once only when it has resolve listeners, which are
   functions of the program
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
   lines 1031–1041 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
3. **The parse at the empty root key.** The parse is one call of
   `initializeModelChunk`, which sets the handler to `null` and the
   chunk to blocked with no listener, and restores the handler in its
   `finally` block
   (`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
   `parseModel` gets the marker string from `JSON.parse` and calls
   `reviveModel` with the wrapper `{'': marker}` and the empty key
   (lines 6508–6512 of
   `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`).
   The marker starts with `$`, so `reviveModel` calls
   `parseModelString` with that wrapper and the key `''` (lines
   6521–6523 of
   `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
   The marker is not `$`, so the element step at key `'0'` does not
   run, and the switch on its second character takes case `D` (lines
   3052–3061 of
   `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`).
   Case `D` returns `new Date(Date.parse(value.slice(2)))`
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   It reads neither the key nor the wrapper. It makes no lookup, chunk,
   dependency, listener or wait, and it reads no handler. So the empty
   root key changes nothing here, unlike the wait of a whole symbol
   result at that key (B27 limits). The client Date is the whole value
   of the parse. The handler stays `null`, so
   `completeChunkInitialization` initializes `qj` with that Date and a
   `null` reason and wakes no listener (lines 1237–1263 and 1328–1334
   of
   `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   The parse calls no function of the program and no controller step.
   It reads and writes no buffer, latch, write index, cell, handler,
   slot or Date of the handle, no Blob chunk and no chunk of the root.
   `qj` has no edge, so it has rank zero, and no chunk of the root or
   of the handle has an edge to it. The proposed transfer of B20 client item 4 adds these chunks.
4. **One client Date for each result owner.** `qj` is parsed at most
   once, because only a recipe is parsed and the parse leaves it
   initialized (B22 client item 4). So the client Date of `qj` is made
   by one `new Date` step in that parse. Each `then` on `qj`, by a row
   wake or inline, gets that same Date object (lines 366–371 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   No later step makes, moves or replaces it. Different `qj` have
   different parses, so different client Dates, also when two `Dj` have
   equal time values. An outcome client Date is made by the parse of a
   cell or of a `u` (B20 client item 9), so it is a different object
   from each result client Date. Each result client Date is also
   different from each client Blob, from each authored Date and from
   every decoded node of the root and the ordinary part. The `Dj` are
   distinct and disjoint (input item 2). The proposed comparison would preserve the authored partition by
   result owner across schedules. Equal epochs are not an alias test. Each client
   Date has the authored time value, with no DS (LLP 0133 B1,
   LLP 0159 B26).
5. **Row wake and inline `then`.** B22 client item 5 is the proposed transfer.
   A parse of `qj` in an inline `then` inside a fill or `close` of the
   controller runs only the steps of item 3. So the write index and the
   latch at each wake are those of B22 client item 5, and a callback on
   `qj` adds only calls that the program could make from a callback of
   a reader.
6. **Wakes, EOF and a late demand.** B22 client item 6 supplies the proposed transfer. The
   server closes only after every row at a `qj` (server item 10), so
   under the complete FIFO delivery of B8 the row at `qj` comes before
   EOF. At EOF `qj` is a recipe, or it is initialized with a `null`
   reason, so `settleChunkOnClose` acts on neither form (lines 1548,
   1553 and 1557 of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`).
   A root parse after EOF gets that chunk by case `@`, because
   `getChunk` makes an error chunk only for an ID with no chunk
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   A `then` after EOF parses a recipe `qj` inline and calls the
   callback with its client Date in the same call. Case `D` reads no
   chunk, so EOF changes no result Date. In production no client call
   deletes an entry of the chunk map
   (`Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`).
7. **Zero readers and values that no call demands.** B22 client item 9 supplies the proposed transfer. The result Dates are decoded from the chunks `qj`, not from a
   cell. So an `X` field with no reader still has no client Date and no
   client Blob of its handle. B31 makes no claim for a `qj` on which
   the program calls no `then`, or for a cell that no call takes.
8. **Observation, agreement and liveness.** The observation of B20
   client item 11 is extended at each field `ej` by a thenable, the
   chunk `qj`, that fulfills on demand with a native Date of the client
   realm with the authored time value. The proposed correspondence would use one Date per `qj` and
   distinguish different result owners. The open completed-run
   comparison uses B20 for projection (a), projection (b) for each
   result (LLP 0133 B1 and B4 with ledgers off, LLP 0156 B12 with the
   flag on), and the candidate relation in item 4. The liveness
   obligation uses B22 client item 10: for each `j`, the
   fulfillment of `pj`, its value reaction, its ping and its batch. A
   demand on `qj` after its row or after EOF is served inline. EOF
   grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 when
`p1 ≥ 2`, concern `MB1+TPWD` in the ledger-off profile of LLP 0134
and in the pinned build with the flag on and no authored ledger use.
The steps inside the handle, the Blob work and the outcome Dates are
those of B20, and the steps of each Promise field before its retry are
those of B22. The retry of `qj` renders `Dj` directly, misses in the
dedupe map, writes no entry and calls the native `toJSON` once with no
argument. It queues one untagged model row at `qj` with the `$D`
marker, with no definition, no result key, no row walk, no `T` row and
no ledger step. The marker that it leaves in `modelRoot` changes no
branch of another step. The parse of `qj` at the empty root key makes
one client Date by case `D`, adds no edge and changes no state of the
controller, also inline inside a controller step, and EOF leaves it for
a late demand. Each `then` on `qj` gets that one Date, and different
result owners and outcomes get different Dates. Against projection
(a), the request has for each `j` one more ID, pending unit and model
row. The IDs, the flush cuts and the bytes other than the Date text
under DS are not claimed. No new outcome shape and no ruling.

**Limits.**

- **Whole Date results beside Promises with record or array results.**
  `MB1+TP` of B22, or the classes of B25, B27 and B28, with some `pj`
  fulfilled with a whole Date. Not in `MB1+TPWD`. The first missing
  fact is a base projection with both kinds of Promise field:
  projection (a) of B31 removes every Promise, and no class analyzed in
  this LLP has both.
- **Several iterator fields, ordinary Dates and registry symbols.**
  `MBTP` of B23 and `MBSDTP` and `MB1+SDTP` of B24 with whole Date
  results, and the classes of B25–B30 with them. Not in `MB1+TPWD`,
  with the first missing facts of the limits of B22–B24, read for a
  whole Date result. B34 gives `MBT` with these Promise fields and no
  other Promise as `MBTPWD`.
- **A shared whole Date result.** One Date as the result of two `pj`,
  or as a result and at another slot. Not in `MB1+TPWD`. The first
  missing fact is the partition of LLP 0133 B1 by result owner beside
  the outcome Dates and the Blob work, with the round-trip loss of
  R-092 (LLP 0133 B4).
- **An invalid Date or a Date with added properties as the whole
  result.** Not in `MB1+TPWD`. For an invalid Date the first missing
  fact is the marker `$Dnull` and its host parse (LLP 0133 B1,
  LLP 0159 B27).
- **A whole symbol result and other whole results.** Not in
  `MB1+TPWD`. B32 gives whole registry symbol results, with every
  Promise field so fulfilled, as `MB1+TPWS`. The other cases keep the
  first missing facts of the limits of B22.
- **Other Promises.** As in the limits of B22.
- **Values that no call demands.** No claim (client item 7).
- **Development and the renderer lift.** B31 does not transfer
  `MB1+TPWD` to a development profile or to the renderers of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order, count and byte claims.** The bytes of a Date text without
  DS, the flush that writes a row at a `qj`, an order between that row
  and another row, equal IDs against a projection, equal row bytes,
  equal flush cuts and the absolute IDs are not claimed.

### B32: Registry symbols as the whole results of Promise fields beside `MB1+T`, `MB1+TPWS`

Prose-only. B32 is a separate narrow claim for the inputs of `MB1+T`
of B20 with Promise root fields of the form of B22, each of which
fulfills directly with a whole registry symbol. It does not widen
B1–B31, and it does not widen LLP 0107, LLP 0133,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B38,
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B21 or [LLP 0159](0159-flight-blob-root-fields.explainer.md) B1–B9. It
is a production claim, in both ledger profiles. It is a positive source
source explanation at the pin for every finite number of readers, ordinary
nodes, Promise fields, keys, items, Blob leaves, windows, outcome Dates
and calls. It reads committed source with `git show`. It uses no build,
probe, model or gate, and no model checks it. It takes the steps inside
the handle, the Blob work, the outcome Dates and the ordinary part from
B20, and the steps of each Promise field before its retry from B22. It
derives again from the source each step where a whole symbol result
meets them: the symbol branch in the first pass of the retry of `qj`,
the one `writtenSymbols` map across the retries with the charge of each
key at its first retry, the untagged model row at `qj`, the import
queue beside the regular queue, the IDs, the debt and close, the
ledgers, the parse of `qj` at the empty parser key with its wait on an
import row, the update of `handler.value` before the release of that
dependency, the import-row wake with nested `then` calls for a repeated
key, the inline `then` inside a controller step, EOF and the identity
of each result. This is the first missing fact that the B22 and B27
limits name for a whole symbol result, for this narrow form only.

**Inputs.** An input of `MB1+TPWS` is an input of `MB1+T` of B20 with
`nP ≥ 1` new own fields `e1`, …, `enP` of `R`. Field `ej` holds a
Promise `pj`. Input items 1, 2 and 6 of B22 hold. Items 1–3 below
replace input items 3–5 of B22:

1. **Direct fulfillment with a whole symbol.** Each `pj` fulfills
   directly with a symbol `sj`, and it does not reject. `sj` is the
   whole result of `pj`, not a value at a slot of a record or an array.
   No `pj` fulfills with a record, an array or another value. So
   `MB1+TPWS` has no Promise of `MB1+TP`, no result tree and no result
   Date. `pj` can settle before or after its discovery.
2. **Registry keys, with repeats.** Each `sj` is `Symbol.for(kj)` for a
   string `kj` other than `'react.transitional.element'`, as input
   item 3 of B21 states. Two `pj` can have the same key, so the same
   symbol. A symbol is a primitive, so a repeat is not a shared node.
   Let `S` be the set of distinct `kj`.
   The ordinary part outside the Promise fields and every outcome hold
   no symbol, as base item 2 of B20 and B22 state. So the `sj` are the
   only symbols of the request. On the server `Symbol.for` and the
   `description` getter of `%Symbol.prototype%` are unmodified. On the
   client `Symbol.for` and string `slice` are unmodified.
3. **Bases.** Two projections are inputs of classes that are already
   described above:
   - **(a) The Promise projection.** With each `pj` replaced by `null`
     at `ej`, the input is an input of `MB1+T` of B20 with the same
     ordinary part, reader count, Blob leaves, windows, outcome Dates,
     outcomes and call program. This is run (a) of B22 and of B31. The
     projection replaces the whole Promise slot with `null`. It does not
     fulfill `pj` with `null`, so it has no Promise task.
   - **(b) The no-Blob projection.** With each Blob leaf replaced by
     `null` at its own slot, the input is an input of `ME1T` of
     LLP 0156 B38 when `f1` is a single-shot field, of `MXE1T` of
     LLP 0157 B21 when `f1` is an `X` field with `N ≥ 1` readers, and
     of `MXE1T0` when `N = 0`.

*Admission of projection (b).* B32 does not assume it. The handle, the
outcome Dates and the rest of the ordinary part are those of projection
(b) of B22, which is in these classes. Only the Promise fields change.
Item 2 of `ME1` of LLP 0156 B38, which `MXE1` of LLP 0157 B21 reads
with its list of families and no other, admits a successful native
Promise at a slot that LLP 0107 admits, fulfilled with a value of that
list that is not a thenable. The list has registry symbols other than
the element sentinel at ordinary field, index or result slots, as
LLP 0133 admits them. The Boundary contract of LLP 0133 includes bare
root and result values. Its B2 charges a key at a bare result slot, and
its B3 fills a bare result through the empty-key wrapper and the update
of `handler.value`. A symbol is not an object, so it is not a thenable.
So each `pj` is a Promise of that list at a field slot of `R`. B10
items 1–3 of LLP 0156 hold: each `pj` has no `status` before its
discovery (input item 1 of B22), the bound `AM` takes the term `|S|`
(LLP 0133 B2, LLP 0134 B8), and the disjointness holds by input item 2
of B22, because a symbol is a primitive. Input item 2 of `ME1T` holds,
because each outcome Date is disjoint from every Promise and a symbol is
not a Date. Item 3 of `ME1` holds, because the projection has no Blob.
The outcome trees of `ME1` are free of symbols, and item 2 keeps them
so. So the admission is exact, and B32 needs no narrower class.

B32 adds no other premise. It keeps every other guard of B20 and B22:
no Date or symbol in the ordinary part outside the Promise results, no
Promise with a record or array result, no whole Date or other whole
result, no element sentinel, no local or well-known symbol, no shared,
aliased or other Promise, no root Blob field, no hint, no development
step, no renderer lift and no new outcome placement.

*Exact base intersection.* `MB1+TPWS` is the set of inputs that satisfy
items 1–2 and input items 1, 2 and 6 of B22, and whose projections (a)
and (b) are in the classes of item 3. It is disjoint from `MB1+TP` and
from each class of B23–B30, because each Promise of those classes
fulfills with a record or a dense array, from `MB1+TPWD` of B31,
because each Promise of that class fulfills with a Date, and from every
class of B1–B21, because none of them has a symbol as a Promise result.
Projection (a) has Blob tasks and no Promise task and no import row.
Projection (b) has Promise tasks with whole symbol results and import
rows, and no Blob task. So no lemma run has a Blob task and a whole
symbol result in one request, and each step where they meet is derived
below.

**Server.**

1. **Root job, default arm and reactions.** B31 server items 1–3 supply the proposed transfer
   with `sj` in place of `Dj`. The root job visits each `pj` once, and
   the default arm makes task `qj` with the model `pj`.
   `createTaskWithID` writes the entry of `pj` with the by-value ID of
   `qj` (line 3512 of
   `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`).
   Back in the walk, line 5034 overwrites that entry of `pj` with the
   reference `$@qj`, and the walk writes `$@qj` at `ej` (lines
   5029–5035 of
   `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`),
   as in B22 server item 1. The ordinary part holds no symbol (input
   item 2), so the root job takes no symbol branch, and
   `writtenSymbols` and the import queue are empty when it ends. The
   value reaction sets the model of task `qj` to `sj` and pings it
   (lines 1847–1851 of
   `Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`).
   It reads no property of `sj`. So no step visits a symbol before the
   retry of a `qj`.
2. **The first pass takes the symbol branch.** The retry saves
   `serializedSize` (line 7746), sets `modelRoot` to `sj` (line 7754)
   and calls `renderModelDestructive` directly with the shared empty
   root as parent, the empty key and `sj` as the value (lines 7763–7769
   of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   No `resolveModel` step, no `toJSON` call and no `renderModel` key
   charge comes before this call. `renderModelDestructive` writes `sj`
   to the scratch model of `qj` (line 4742 of
   `Source packages/react-server/src/ReactFlightServer.js:4732@f732f2ad70f3`).
   `sj` is not the element sentinel by input item 2 (line 4756). It is
   not `null`, and it is not an object, a string, a boolean, a number,
   `undefined` or a function (lines 4760, 4764, 5250, 5274, 5278, 5282
   and 5286). So the first pass reaches the symbol branch
   (`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`):
   - **Hit.** `writtenSymbols` has `sj`. The branch returns the
     by-value marker of its ID only (lines 5352–5354,
     `Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).
   - **Miss.** The `description` getter gives `kj` (line 5357), and the
     registry test passes by input item 2 (line 5359). The branch adds
     one pending unit (line 5370), reserves one ID (line 5371), calls
     `emitSymbolChunk`, records the ID (line 5373) and returns the
     marker. `emitSymbolChunk` encodes the row as the hex ID, a colon,
     the JSON string of `$S` and the key, and LF, and queues it with
     `queueImportRow`
     (`Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`,
     `Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`),
     which pushes it on the import queue and writes nothing without a
     tee
     (`Source packages/react-server/src/ReactFlightServer.js:1000@f732f2ad70f3`).

   Either arm returns the text `$` and the lowercase hex digits of the
   ID. The branch reads no `modelRoot` and no unit, calls no ledger
   code, makes no dedupe lookup or entry, adds nothing to
   `serializedSize` and queues no regular row. It cannot throw for a
   registry key, so the retry does not suspend.
3. **No result definition and no result key.** The retry sets
   `modelRoot` to the returned marker (line 7778 of
   `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
   The marker is a string, so the retry skips the object branch (line
   7800): it writes no dedupe entry for the result and calls no
   `emitChunk`. So neither `sj` nor its marker is a key of the dedupe
   map at any time in the request. The retry makes no row walk, no task
   and no definition. It stringifies the marker (line 7817) and calls
   `emitModelChunk` with the ID `qj` (line 7818). Then it sets the task
   completed, removes it from the abortable set (lines 7821–7823) and
   restores `serializedSize` (line 7868).
4. **An untagged model row.** `emitModelChunk` queues one row on the
   regular queue: the hex ID `qj`, `:`, the JSON text of the marker and
   a newline. It puts no tag letter after `:`
   (`Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`).
   The JSON text of a string starts with `"`. With no tee,
   `teeWireRow` does nothing
   (`Source packages/react-server/src/ReactFlightServer.js:1000@f732f2ad70f3`).
   The text arm of `emitChunk` is not reached, because the retry calls
   `emitChunk` only for an object (line 7574 of
   `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
   item 3). The marker has no character that JSON escapes and no
   newline. So the block of `qj` is this one untagged model row, and
   LLP 0100 frames it. This is the row that the limits of B22, B25 and
   B27 name for a primitive whole result. It is an untagged model row,
   not a separate kind of row. Its text holds the hex ID of the symbol
   row of `kj`, which depends on the order of the retries (item 6), so
   its bytes are not claimed.
5. **The residual string in `modelRoot`.** B31 server item 8 holds with
   the symbol marker in place of the Date marker. The source reads
   `modelRoot` only in strict comparisons with an object, so the marker
   can make no hit. The retry of `qj` reads `modelRoot` at none of
   those lines, because `sj` is not an object (item 2). So the residual
   string changes no branch of the root job, of the handle, of a Blob
   leaf or of another `qi`.
6. **One map, first-key charges and the fixed total.** `writtenSymbols`
   is one map of the request (line 5351 of
   `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`).
   In the production profile the symbol branch of the destructive walk
   is the only step of the class that reads or writes it. Its other
   read is in the debug walk
   (`Source packages/react-server/src/ReactFlightServer.js:7091@f732f2ad70f3`),
   which `serializeDebugModel` and `emitOutlinedDebugModelChunk` call
   (line 7131 of
   `Source packages/react-server/src/ReactFlightServer.js:7130@f732f2ad70f3`,
   line 7191 of
   `Source packages/react-server/src/ReactFlightServer.js:7161@f732f2ad70f3`).
   `emitOutlinedDebugModelChunk` and every caller of
   `serializeDebugModel` throw outside `__DEV__` before that call
   (`Source packages/react-server/src/ReactFlightServer.js:6233@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7246@f732f2ad70f3`,
   line 7167 of
   `Source packages/react-server/src/ReactFlightServer.js:7161@f732f2ad70f3`,
   and line 6353 of `emitIOInfoChunk`, which makes the call at
   `Source packages/react-server/src/ReactFlightServer.js:6389@f732f2ad70f3`).
   The root job, the jobs of the handle, the Blob reads and the Blob
   retries take no symbol branch (item 1, input item 2). Each `qj` is
   retried once, and its retry takes the symbol branch exactly once, at
   the empty key (items 2 and 3). Let `Wj` be the set of keys of the
   retries that ran before the retry of `qj`. So:
   - **First-key charge.** The retry of `qj` charges `kj` exactly when
     `kj` is not in `Wj`, with one ID, one pending unit and one import
     row. Otherwise it takes the hit arm, costs none, and its row holds
     the marker of the earlier charge.
   - **Proposed total.** The first-key charge case motivates one ID,
     pending unit and import row per key in `S` across batch orders.
   - **Shared marker.** In one run the rows at all `qj` with the same
     key hold the same marker text.
   - **Not claimed.** Which retry charges a key, its ID and the marker
     text depend on the order of the batches, which the source does not
     fix (B22 server item 3). LLP 0133 B4 shows such a swap of IDs
     between two work orders.
7. **State shared with the handle and the Blob work.** The proposed transfer of B31 server item 9 uses these changes:
   - **`serializedSize`.** The retry saves and restores it, and the
     symbol step adds nothing to it (item 2).
   - **`task.model`.** The value reaction and line 4742 write the model
     of task `qj` only, which no other step reads.
   - **`modelRoot`.** Item 5.
   - **The dedupe map.** The new keys are the `pj` only, written in the
     root job. A whole symbol result adds no key (item 3).
   - **`writtenSymbols` and the import queue.** Only the retries of the
     `qj` read or write them (item 6). The flush reads the import queue
     (item 10).
   - **The counter and `pendingChunks`.** Items 8 and 9.
   - **`currentUnit`, the async store and the abort signal.** As in B31
     server item 9.

   A retry of a `qj` reads a value that the retry of a `qi` wrote only
   in `writtenSymbols`, the counter and `pendingChunks`, and only as
   item 6 states.
8. **Frames, batches and IDs.** The retry with its symbol step is one
   synchronous step in the unit frame of `qj` (lines 7714–7726 of
   `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`).
   It pushes one regular row, and at a miss one import row. Each job
   and each retry takes its IDs from the one counter in its own
   synchronous order. The proposed LLP 0156 B3 transfer would preserve
   distinct IDs across job and retry orders. The bound is `AB` of B5 with
   `AM` of LLP 0156 B10 item 2 for the ordinary part of projection (b),
   which counts the Promise tokens and the term `|S|` (LLP 0133 B2).
   Require that bound to be at most `2^31 - 1`. So LLP 0100 frames every
   row, and each import row is framed as in LLP 0133 B2. B31 server item 3 is the proposed transfer for pings and batches. B32 does not claim that
   a run and a projection have the same order or the same IDs.
9. **Debt and normal close.** At each job boundary `pendingChunks` is
   the sum of the terms of B22 server item 9 and B31 server item 10, with
   each import row that no flush has written in the term of the queued rows. The import loop
   removes one unit for each row that it takes (line 8053 of
   `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
   The response closes only at a flush end with zero units
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
   So it closes only after every import row, every row at a `qj`, every
   other regular row, `C` and every Blob task. Each `pj` fulfills, so no
   error row is made, and the close is the normal close of B22 server
   item 9. The lifetime pending count is that of projection (a) plus
   `nP + |S|`.
10. **The two queues.** The import rows are on the import queue in FIFO
    order of their charges across all retries. The row at each `qj` is
    on the regular queue. Each flush runs the import loop first, then
    the hint loop, the ledger loop of the flag-on build and the regular
    loop. A flush with no destination writes no row
    (`Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`),
    and a false write in the import loop clears `request.destination`
    and keeps the local destination for the later loops of that flush
    (B21 server item 6, LLP 0133 B2). So B32 claims only FIFO inside
    each queue, O1–O4 of B3 with the row at each `qj` as one more block
    of one row, and that every import row and every row precede close
    (item 9). It claims no order between an import row and a regular
    row, also the row at the `qj` that charged its key or at a `qi` that
    hit it, no bound on that order and no particular rows for a
    particular flush. In particular the row at a `qj` can reach the
    client before the import row of its key.
11. **Ledgers.** With the flag on, B20 server item 8 is the proposed transfer for
    projection (a), and the Promise steps before the retry are those of
    B22 server items 7 and 11. The retry runs in its own frame. It
    makes no task and has no dedupe hit, so it calls no
    `resolveCreatorUnit`, `resolveRunningUnit` or `recordUnitReference`.
    The symbol branch reads no unit and calls no ledger code, at a hit
    and at a miss (item 2, LLP 0156 B12 item 4). The ledger queue is
    empty (J2), so the ledger loop of each flush writes nothing and does
    not return (B21 server item 4). `$@` and a by-value marker are not
    the ledger case `$y`. Preserving `J1`–`J6` of LLP 0156 B12 after each
    step is the proposed ledger obligation. The flag adds no ID, pending unit, row or wait, and the client
    gets the word of the ledger-off build. With the flag off
    `resolveCreatorUnit` returns `null`, no task has a unit, and the
    retry runs with no frame (B22 server items 4 and 7).
12. **Counts.** Against projection (a), the request has for each `j`
    one more ID, one more pending unit and one untagged model row at
    `qj`, and `|S|` more IDs, pending units and import rows in all. It
    has no definition for a result. The counts of the handle, of the
    Blob leaves and of the other rows are those of projection (a). The
    IDs, the marker texts, the flush cuts and the bytes are not
    claimed.

The readers and their calls touch no server state (LLP 0157 B3), so
items 1–12 do not depend on `N`, also for `N = 0`.

**Production client.**

1. **Routing.** All IDs are distinct (server item 8). In the row at a
   `qj` and in an import row the byte after `:` is `"`, which is not a
   tag letter. So the parser sets the tag to `0` and reads the row up
   to its newline (lines 6250–6254 of
   `Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`),
   and the dispatch gives the row to `resolveModel` (lines 6124–6131 of
   `Source packages/react-client/src/ReactFlightClient.js:6124@f732f2ad70f3`).
   At an ID with no chunk the row installs a recipe (lines 3746–3754 of
   `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
   At a pending chunk `resolveModelChunk` makes it a recipe, parses it
   at once when it has listeners and then wakes them (lines 1031–1041
   of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   Each symbol ID and each `qj` gets one row (server items 4 and 6), so
   lines 1019–1025 never run for them. The parse of an import row gives
   case `S`, which returns `Symbol.for` of the key and reads no chunk
   (`Source packages/react-client/src/ReactFlightClient.js:3113@f732f2ad70f3`).
   So a symbol chunk has no edge and rank zero, and its parse leaves it
   `INITIALIZED` with a `null` reason. A symbol ID occurs only in the
   rows at the `qj` of its key. No row of the handle, no Blob model and
   row 0 hold a symbol marker (input item 2). B22 client item 2 supplies the proposed transfer:
   the only marker of `qj` is `$@qj` in the root row, case `@` returns
   the chunk with no wait
   (`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`),
   and the root waits on no `pj` and no symbol chunk.
2. **The parse of `qj` at the empty parser key.** The parse is one call
   of `initializeModelChunk`, which saves and restores
   `initializingHandler` (lines 1338, 1339, 1354 and 1356 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   `beginChunkInitialization` sets the handler to `null` and `qj` to
   `BLOCKED` with no listener
   (`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
   `parseModel` gets the marker from `JSON.parse` and calls
   `reviveModel` with the wrapper `{'': marker}` and the empty key
   (lines 6508–6512 of
   `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`).
   The marker starts with `$`, so `reviveModel` calls
   `parseModelString` with that wrapper and the key `''` (lines
   6521–6523 of
   `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
   The marker is not `$`, so the element step at key `'0'` does not run
   (lines 3052–3060 of
   `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`).
   Its second character is a hex digit `0`–`9` or `a`–`f`, and none of
   them is a case of the switch. So the switch takes the default case
   (`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`),
   which calls `getOutlinedModel` with the wrapper, the key `''` and
   `createModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   The reference has no `:`, so its path is empty (line 2674). At that
   moment the chunk of `kj` is in one of these states:
   - **A recipe.** The import row has arrived. `getOutlinedModel` parses
     it inline (lines 2696–2697), in a nested `initializeModelChunk`
     that restores the `null` handler of the parse of `qj`, and returns
     the symbol through `createModel`, which returns it unchanged for
     the key `''`
     (`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
     No dependency.
   - **Initialized.** An earlier read, or the dispatch of its row with
     listeners, has parsed it. The symbol is returned at once. No
     dependency.
   - **Pending.** The import row has not arrived. `getOutlinedModel`
     calls `waitForReference` (lines 2836–2847). It makes the handler of
     the parse of `qj` with one dependency, `value` `null`, `chunk`
     `null` and `reason` `null`, adds one reference with the wrapper and
     the key `''` to the resolve and reject lists of the chunk of `kj`,
     and returns the `null` placeholder (lines 2358–2396 of
     `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).

   A symbol chunk is never `BLOCKED` at such a read, because its own
   parse adds no dependency and calls no code of the program. The result
   of `qj` has one slot, so the parse adds at most one dependency. So
   `parseModel` returns the symbol or `null`, and
   `completeChunkInitialization` runs
   (`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`):
   - **No dependency.** The handler is `null`. `qj` becomes
     `INITIALIZED` with the symbol and a `null` reason, and no listener
     is woken (line 1334,
     `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   - **One dependency.** It sets `handler.value` to the parse value,
     which is the `null` placeholder, and `handler.chunk` to `qj` (lines
     1255–1256). No listener was added to `qj` during the parse, because
     the parse reads only a symbol chunk. The handler has a dependency,
     so `qj` stays `BLOCKED` with no listener (lines 1259–1262 and
     1328–1332).

   The parse calls no function of the program and no controller step.
   It reads and writes no buffer, latch, write index, cell, handler,
   slot or Date of the handle, no Blob chunk and no chunk of the root.
   It can add a pending chunk for a symbol ID to the chunk map and one
   reference to the lists of that chunk. `qj` has an edge only to the
   chunk of `kj`, which has rank zero, so it has rank at most one, and
   the proposed rank comparison uses B20 client item 4. `qj` is parsed at most once,
   because only a recipe is parsed, and the parse leaves it `BLOCKED`
   or `INITIALIZED`. Whether the parse waits depends on the flush cuts
   and the time of the `then` calls. B32 claims no equal count of
   dependencies across schedules or against a projection.
3. **Listeners of a `BLOCKED` `qj`.** B27 client item 4 holds
   unchanged: a row wake puts the taken listener lists back on `qj` in
   their order, and an inline `then` on a recipe and a `then` on a
   `BLOCKED` `qj` append the callback. So while `qj` is `BLOCKED` its
   listeners are the callbacks of the `then` calls in the order of the
   calls, and no callback runs. A `BLOCKED` `qj` holds `null` in
   `handler.value` until its wake.
4. **The import-row wake: `handler.value` before the release.** The
   import row of a key `s` arrives while its chunk is pending with
   references. `resolveModelChunk` takes the lists of the chunk, parses
   it to the symbol, which leaves it `INITIALIZED`, and calls
   `wakeChunk` on the resolve list (lines 1028–1040 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
   Every entry is the one reference of the handler of the parse of a
   `qj` with `kj = s`, because the program holds no symbol chunk and no
   other parse reads a symbol ID (item 1). `wakeChunk` takes the entries
   in the order that the waits added them. For each entry
   `fulfillReference` runs these steps of
   `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
   in this order:
   - **Map and write.** The path is empty, so the path loop does not
     run. `createModel` returns the symbol, and line 2221 writes it to
     the wrapper at the key `''`, which is not `__proto__` (lines
     2215–2222).
   - **Update of `handler.value`.** The key is `''`, and
     `handler.value` is the `null` placeholder that
     `completeChunkInitialization` set (item 2). So line 2227 sets
     `handler.value` to the symbol (line 2226). This is the empty parser
     key of the wrapper of `parseModel`, not an authored empty field: a
     whole result has no field. In B27 the same test does not act,
     because there `handler.value` holds the parsed record or array.
   - **No element step.** The wrapper is not the element-field object,
     and its index `0` is not the sentinel, so the element test of lines
     2233–2237 is false.
   - **Release.** Only then line 2273 removes the one dependency, and
     `initializeChunkIfUnblocked` (line 2274) finds no dependency, no
     error and `handler.chunk` `qj` in the state `BLOCKED`
     (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
     It calls `initializeBlockedChunk` with `handler.value` and
     `handler.reason`, which is `null` (line 2061). `qj` becomes
     `INITIALIZED` with the symbol and a `null` reason, and `wakeChunk`
     runs the listeners of `qj` in their order (lines 2028–2032 of
     `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).

   The proposed callback correspondence delivers `Symbol.for(s)` in
   place of the `null` placeholder, using the line 2227 update before
   the line 2273 release in the same call. The wake reads and writes no
   state of the controller, no cell, `u`, `b` or `bj`, no chunk of the
   root and no Date or Blob.

   The list that `wakeChunk` takes for `s` is not changed during its
   loop. The chunk of `s` is `INITIALIZED` before the loop, so a later
   read of `s` returns the symbol and adds no reference (item 2), and an
   empty path adds no listener in `fulfillReference`. The list of `qj`
   that the inner `wakeChunk` takes is also not changed, because `qj`
   is `INITIALIZED` before that loop and a `then` on it calls its
   callback at once (lines 366–371 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
5. **A repeated key and nested `then` calls inside the wake.** When
   several `qj` have the key `s`, each parse that waited has its own
   handler and its own wrapper with one reference, in the list of `s`
   in the order of the parses. The loop of item 4 takes them one by
   one. Each update of line 2227 writes only its own handler, and each
   release initializes only its own `qj` and runs its listeners before
   the loop takes the next reference. A callback of item 4 is a
   function of the program. It runs inside the dispatch of the import
   row, which is not a row at a stream ID, and row dispatch is not
   reentrant. So no fill and no `close` of the controller is active. It
   can call `then` on a Promise chunk:
   - **The same `qj`.** It is `INITIALIZED`, so `then` calls the new
     callback at once with the same symbol and adds no listener (lines
     366–371 of
     `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   - **Another `qi`, initialized.** `then` calls the callback at once.
   - **Another `qi` with the key `s`, `BLOCKED`.** Its one reference is
     later in the list of `s`, because each earlier reference has
     already initialized its `qi`. `then` appends the callback after the
     other listeners of `qi`. The loop fulfills that reference later in
     the same dispatch, under item 4, and every listener of `qi`, also
     the new callback, runs in its order.
   - **Another `qi` with the key `s`, a recipe.** `then` parses `qi`
     inline under item 2, with `initializingHandler` saved and restored.
     The chunk of `s` is `INITIALIZED`, so the parse adds no dependency,
     and `then` calls the callback in the same call.
   - **Another `qi` with the key `s`, pending.** The row at `qi` has not
     arrived. The callback is queued, and it runs in the row wake of
     `qi`, whose parse then reads `s` inline.
   - **Another `qi` with another key.** A recipe parse can add one
     reference to the chunk of that key, never to the chunk of `s`. A
     `BLOCKED` or pending `qi` queues the callback, and it runs after
     the row of that key or of `qi`.

   A nested parse of a `qi` writes only `qi`, its handler, its wrapper,
   the chunk map and the lists of pending symbol chunks other than `s`.
   None of them is the list of `s` or of `qj` that a loop holds (item
   4). So after a callback returns, the loops of item 4 continue on the
   same lists. A call on the handle from such a callback is a call of
   the program at that point, under B20 client item 7, as from the
   listener of chunk 0.
6. **Inline `then` from the wakes of the controller.** B22 client
   item 5 supplies the proposed transfer, with the parse of item 2. A callback of a reader that
   runs inside `enqueueModel` or `close` of the controller can call
   `then` on a recipe `qj`. That parse changes no state of the
   controller (item 2), so the write index and the latch at each wake
   are those of B22 client item 5. If the parse adds no dependency,
   `then` calls the callback inline, inside the controller step, with
   the symbol. If it adds one, the callback is queued and runs later in
   an import-row wake, which is outside every controller step (item 5).
   So `qj` adds no step to the controller and no call between its steps
   that the program could not make from a callback of a reader.
7. **Independent wakes.** An import row wakes only references of the
   handlers of the parses of the `qj` (item 4). The row at `qj` wakes
   only function listeners of `qj`, or none when the parse leaves `qj`
   `BLOCKED` (item 3). The rows of the handle wake only references of
   the parses of the handle, and row 0 wakes only the listeners of
   chunk 0 (B20 client item 6). No reference of the handle or of chunk
   0 is on a symbol chunk, and no reference of a parse of a `qj` is on a
   chunk of the handle or of the root. So the wake of one kind changes
   no handler, slot, cell, client Date, client Blob or chunk of another
   kind.
8. **EOF and a late demand.** The server closes only after every import
   row and every row at a `qj` (server item 9). So under the complete
   FIFO delivery of B8 they all precede EOF. At EOF each symbol chunk is
   a recipe or `INITIALIZED` with a `null` reason. Each `qj` is a recipe
   or `INITIALIZED` with a `null` reason. It is not `BLOCKED`, because
   its one dependency waits on a symbol chunk whose row has arrived and
   woken it (item 4). So `settleChunkOnClose` acts on none of them
   (lines 1548, 1553 and 1557 of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`).
   Every symbol ID has a chunk before EOF, so a parse after EOF makes no
   error chunk for it (lines 1968–1983 of
   `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   A `then` on a recipe `qj` after EOF parses it with no dependency and
   calls the callback with the symbol in the same call. In production
   the response is held strongly, and no client call deletes an entry
   of its chunk map (lines 473 and 487 of
   `Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`).
9. **Identity.** After `qj` is `INITIALIZED` its value is
   `Symbol.for(kj)`, whether the parse read it inline or a wake wrote
   it to `handler.value`. Each `then` on `qj` gets that value (lines
   366–371 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
   item 4). The proposed correspondence would compare the result symbols by key
   equality across schedules, using LLP 0133 B4. A symbol is a primitive, so no object
   identity by result
   owner applies. No symbol step makes or shares a node, so the proposed comparison
   retains the B22 client item 8 partition for the handle and ordinary part. The result
   symbols are primitives and the Dates, Blobs and decoded nodes are objects.
10. **Zero readers and values that no call demands.** B22 client item 9 supplies the proposed transfer. The results are decoded from the chunks `qj` and the symbol
    chunks, not from a cell. So an `X` field with no reader still has no
    client Date and no client Blob of its handle. B32 makes no claim for
    a `qj` on which the program calls no `then`, or for a cell that no
    call takes. An import row whose chunk no parse reads stays a recipe,
    which EOF does not change.
11. **Observation, agreement and liveness.** The observation of B20
    client item 11 is extended at each field `ej` by a thenable, the
    chunk `qj`, that fulfills on demand with the registry symbol of
    `kj`. The proposed comparison would align completed runs on that observation, using B20 for projection (a), by
    projection (b) for the decode of each result (LLP 0133 B3 and B4
    with ledgers off, LLP 0156 B12 with the flag on), and by the
    relation proposed in item 9. The liveness obligation uses B22 client
    item 10 for each `j`, with the service of the import row of `kj` when a demanded `qj`
    waits on it. The server writes every import row before close
    (server item 9), and each such row removes the dependency of every
    `qj` that waits on it (item 4). A demand on `qj` after its rows or
    after EOF is served inline. EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 when
`p1 ≥ 2`, concern `MB1+TPWS` in the ledger-off profile of LLP 0134
and in the pinned build with the flag on and no authored ledger use.
The steps inside the handle, the Blob work and the outcome Dates are
those of B20, and the steps of each Promise field before its retry are
those of B22. The first pass of the retry of `qj` takes the symbol
branch at the empty key, with one `writtenSymbols` map for the request:
the first retry of each key charges it, and the request charges each
key of `S` once, `|S|` IDs, pending units and import rows in all. The
retry queues one untagged model row at `qj` with the by-value marker of
the key, with no definition, no result key, no row walk, no `T` row and
no ledger step, and the marker that it leaves in `modelRoot` changes no
branch. The import rows are FIFO on their own queue and precede close,
and no order with a regular row is claimed. The parse of `qj` at the
empty parser key reads the symbol inline or waits with one dependency.
An import row wakes it outside every controller step, and the update
of `handler.value` comes before the release of that dependency, so each
`then` on `qj` gets the symbol. A repeated key wakes its waiting `qj`
one by one, and nested `then` calls inside that wake keep the loops on
unchanged lists. EOF leaves each `qj` and each symbol chunk for a late
demand. The observation is extended by the registry symbol of `kj` at
each field `ej`. Against projection (a), the request has for each `j`
one more ID, pending unit and model row, and `|S|` more IDs, pending
units and import rows. The dependency counts, which retry charges a
key, the marker texts, the row bytes, the flush cuts and the absolute
IDs are not claimed. No new outcome shape and no ruling.

**Limits.**

- **Whole symbol results beside Promises with record or array results.**
  `MB1+TP` of B22, or the classes of B25, B27 and B28, with some `pj`
  fulfilled with a whole symbol. Not in `MB1+TPWS`. The first missing
  fact is a base projection with both kinds of Promise field:
  projection (a) of B32 removes every Promise, and no class analyzed in
  this LLP has both.
- **Whole symbol results beside whole Date results.** `MB1+TPWD` of B31
  with some `pj` fulfilled with a whole symbol. Not in `MB1+TPWS`. The
  first missing fact is the derivation of both kinds of retry in one
  request: B31 and B32 each derive one kind beside the Blob work only.
- **Several iterator fields, ordinary Dates and root symbols.** `MBTP`
  of B23 and `MBSDTP` and `MB1+SDTP` of B24 with whole symbol results.
  Not in `MB1+TPWS`. For `MBTP` the first missing fact is the import-row
  wake of a `qj` and its nested `then` calls beside `k ≥ 2` handles,
  under B23 client item 5 for each handle. For `MBSDTP` and `MB1+SDTP`
  it is the one `writtenSymbols` map across the root job and the
  retries, where the whole result of a root key takes the hit arm with
  no charge, and the one wake loop of a symbol chunk whose references
  belong to the handler of chunk 0 and to the handlers of the `qj`
  (B27 limits, B30).
- **The element sentinel and other symbols.** Not in `MB1+TPWS`. The
  sentinel as a whole result returns the bare `$` at line 4756 of
  `Source packages/react-server/src/ReactFlightServer.js:4732@f732f2ad70f3`
  with no charge, and it has the element behaviour of the Boundary
  contract of LLP 0133. For a local or well-known symbol the registry
  test throws (lines 5359–5367 of
  `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`).
  They are not admitted (LLP 0134 B7).
- **Other whole results.** A scalar, a text, a binary leaf, a Map, a
  Set or a Promise as the whole result. Not in `MB1+TPWS`, with the
  first missing facts of the limits of B22.
- **Other Promises.** As in the limits of B22.
- **Values that no call demands.** No claim (client item 10).
- **Development and the renderer lift.** B32 does not transfer
  `MB1+TPWS` to a development profile or to the renderers of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order, count and byte claims.** An order between an import row and
  a regular row, also the row at the `qj` that charged or hit the key, a
  bound on that order, the rows that a particular flush writes, which
  retry charges a key, the marker texts, equal dependency counts across
  schedules, equal IDs against a projection, equal row bytes, equal
  flush cuts and the absolute IDs are not claimed.

### B33: Footprint table of Date, symbol and Blob leaves across the proposed positions

Prose-only. B33 is an index lemma for source correspondence under the
All-order coverage coverage requirement. It indexes the source cases of B1–B32. For three leaf kinds and five positions it restates the
footprint that B1–B32 derive from the source at the pin, and it names
the rule by which the steps of two owners meet at each shared location.
Its scope is that of B1–B32: the pinned webpack Node main transport and
client in production, main-only, with no tee, no debug destination and
no temporary references (LLP 0156 B1 item 5), in the ledger-off profile
of LLP 0134 and in the pinned build with the flag on and no authored
ledger use. It has no failure, abort, malformed input, alias, hint,
development step or renderer lift. It uses no build, probe, model or
gate. It gives no justified bound, no claim for all orders and no qualified
pass. The all-order coverage coverage requirement is still unmet.

**Kinds.**

- **`D`.** A valid native Date of the request realm with the native
  `toJSON` and no own property, held by its one slot only (LLP 0159
  B26, LLP 0133).
- **`S`.** `Symbol.for(k)` for a key `k` other than
  `'react.transitional.element'` (LLP 0133 B2). Two slots can have the
  same key.
- **`B`.** A fresh benign public Blob of B1 items 3–5, which occurs
  once.

**Positions.**

- **`RS`.** An own field of `R` that is not an iterator field or a
  Promise field, or an own field or index of a node of the ordinary
  part (B21 input item 1).
- **`PS`.** An own field or index of a node of the result tree `Tj` of
  a Promise field (B25, B27).
- **`PW`.** The whole result of a Promise field `pj` (B31, B32).
- **`Y`.** A slot of the tree of a yield, and for `B` also the whole
  yield (B1 item 2, B15).
- **`UR`.** A slot below the root of a return that is a record and not
  an array, and for one `B` also the whole return (B1 item 2, B13,
  B16).

**Table 1: cells.** Each cell names the sections and classes whose
source cases explain the proposed correspondence under their exact
premises.
`U` marks a cell that this LLP does not cover, with the first missing
fact where a section names it.

| Kind | `RS` | `PS` | `PW` | `Y` | `UR` |
|---|---|---|---|---|---|
| `D` | B21, B24, B26, B30 | B25 (`k = 1`), B26, B28–B30 | B31 (`k = 1`), B34 (`k ≥ 2`). `U` beside a Promise with a record or array result (B31 limits) | B15, B17–B20 | B16–B20 |
| `S` | B21, B24, B30 | B27 (`k = 1`), B28, B29 (`k ≥ 2`), B30 | B32 (`k = 1`). `U` for `k ≥ 2` and beside other Promise kinds (B32 limits) | `U`. No class admits a symbol in an outcome. No first missing fact is named | `U`, as for `Y` |
| `B` | `U` (B10, first item) | `U` (B10, first item) | `U` (B10, first item) | B1, B12, B14, B15, B17–B20 | B1, B12–B14, B16–B20 |

**Table 2: server footprint of one leaf.** Each row gives what one leaf
adds to its owner step, against the input with that leaf replaced by
`null` at its slot. For `PW` the base is the input with `pj` replaced
by `null` at `ej`, so the row adds the Promise field too.

| Leaf | Owner step | IDs and pending units | Rows | Dedupe keys | `writtenSymbols` | `modelRoot` | `serializedSize` | Derived in |
|---|---|---|---|---|---|---|---|---|
| `D` at `RS`, `PS`, `Y`, `UR` | The walk of the owner: the root job, the row walk of the retry of `qj`, an item job or an outline retry | None | None. A `$D` text in the row of the owner | None | Not read | Not read | Added inside the owner frame, which restores it | B21, B25 server items 2–4, B15, B16 |
| `D` at `PW` | The first pass of the retry of `qj` | One ID and one unit for `qj`, in the root job | One untagged model row at `qj` | None. The lookup misses and writes no entry | Not read | Left as the marker string | Nothing added | B31 server items 1–10 |
| `S` at `RS`, `PS` | The walk of the owner | One ID and one unit at a miss | One import row at a miss. The marker in the row of the owner | None | Read. Written at a miss | Not read | Nothing added | B21, B27 server items 2–3, LLP 0133 B2 |
| `S` at `PW` | The first pass of the retry of `qj` | For `qj` in the root job, and one ID and one unit at a miss | One untagged model row at `qj`, and one import row at a miss | None | Read. Written at a miss | Left as the marker string | Nothing added | B32 server items 1–9 |
| `B` at `Y`, `UR` | The walk of the owner makes the task. Its own read steps and its own retry follow | `1 + mβ + hβ` IDs and `1 + 2(mβ + hβ)` units | One input block, pushed by the Blob retry | The Blob, with a path entry under a parent with an entry, its task array and its windows, all fresh | Not read | Set by the Blob retry and cleared at its own root | Restored by the retry frame | B2, B4, B5 |

A `B` leaf also adds one task in the abortable set, one abort listener,
one ping and, with the flag on, one ledger unit with the creator of B9
item 1. A `D` or `S` leaf adds none of them.

**Table 3: client footprint of one leaf.**

| Leaf | Parse | Readiness | Wake source | Identity |
|---|---|---|---|---|
| `D` at `RS`, `PS`, `Y`, `UR` | The parse of the owner chunk (chunk 0, `qj`, a cell or `u`), case `D` at the slot | No edge | None | One new Date for each site. Equal epochs are not an alias test (B21, B25 client items 2–3, B15 client item 6) |
| `D` at `PW` | The parse of `qj` at the empty parser key, case `D` | No edge. `qj` has rank zero | None | One Date for each `qj` (B31 client items 3–4) |
| `S` at `RS`, `PS` | The parse of the owner chunk. The default case calls `getOutlinedModel` on the chunk of `k` | Inline when that chunk is a recipe or initialized. Otherwise one dependency on the handler of that parse | The import row of `k` | `Symbol.for(k)`, equal exactly when the keys are equal (B21, B27 client items 2–5) |
| `S` at `PW` | As for `PS`, at the empty parser key | As for `PS`. `handler.value` is updated before the release | The import row of `k` | As for `PS` (B32 client items 2–4 and 9) |
| `B` at `Y`, `UR` | The parse of a cell or `u`. `$B` calls `getOutlinedModel` with `createBlob` on the chunk `b` | One dependency when `b` is missing. Edges stay inside the handle | The row at `b` wakes only the reference of its own marker | One Blob for each leaf, shared by the readers of a designated `X` cell (B6, B7, B13) |

**Table 4: shared locations and meet rules.** A location is owner-local
when only the steps of one owner read or write it. B33 does not assume
that the counters or queues are disjoint across owners, or that steps of
different owners commute. Each rule identifies an obligation or
local source step used in the proposed correspondence.

- **FT1, the ID counter. Shared.** Each reservation takes the current
  value in the synchronous order of its step. The proposed LLP 0156 B3
  transfer requires distinct IDs across admitted orders. A run and a projection are compared by
  role and count, with IDs relative to the counter at the start of each
  step. Absolute IDs are not claimed (B5, B19 server item 3, B23 server
  item 6).
- **FT2, `pendingChunks`. Shared.** At each job boundary it is the sum
  of the terms of each owner: the queued rows that no flush has written,
  import rows included, one for each handle whose `C` is not queued, one
  for each Blob task not retried, and one for each `qj` not retried. The
  zero test is only at a flush end
  (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`,
  B5, B23 server item 9, B32 server item 9).
- **FT3, the regular queue. Shared.** The proposed correspondence
  requires FIFO under each admitted flush cut (LLP 0135 B5). Each job or retry pushes one contiguous block (O1).
  O2 and O3 order some blocks of one owner. The block of a `qj` follows
  the root job and the value reaction of `pj`. No other order between
  blocks of different owners follows from the source (B3, B23 server
  item 10).
- **FT4, the import queue. Shared.** It is FIFO. Each flush runs the
  import loop first. A false write there clears `request.destination`
  and keeps the local destination for the later loops of that flush.
  So no order between an import row and a regular row is claimed, and
  every import row precedes close (B21 server item 6, B32 server
  item 10, LLP 0133 B2).
- **FT5, pressure.** An iterator job schedules no flush while tasks are
  pinged
  (`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`),
  and each batch flushes at its end. A false write stops the loop of its
  queue, and the drain resumes it (LLP 0135). The proposed transport comparison would preserve each queue’s word
  across cuts, pressure stops and drains (B5, B23 server item 3).
- **FT6, `writtenSymbols`. Shared, one map of the request.** A step
  charges `k` exactly when `k` is not in the map at that step, with one
  ID, one unit and one import row. The set of keys at the end is fixed
  by the input, so the total charge is fixed. Which step charges a key,
  its ID and the marker text depend on the order. The root job charges
  every root key before every retry
  (`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`,
  B21, B27, B29, B30, B32 server item 6).
- **FT7, the pinged list and the batches. Shared.** One batch holds the
  pinged tasks of any owners in ping order. The first ping schedules it
  (`Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`).
  Each retry in it pushes its whole block (B3 item 4, B23 server
  items 3 and 8, B31 server item 3).
- **FT8, the dedupe map. Shared map, owner-local keys.** Under the
  disjointness premises of each class, each key belongs to one owner. A
  `D` or `S` leaf adds no key. A hit is only at the own root of a task
  (B4 item 2, B23 server item 5).
- **FT9, `modelRoot`. Shared scratch, restored by no frame.** Each retry
  sets it before its walk and sets it to its result after the walk
  (lines 7754 and 7778 of
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`).
  The variable is declared at
  `Source packages/react-server/src/ReactFlightServer.js:4619@f732f2ad70f3`.
  The source reads it only at lines 4776, 5015 and 5039, each time as
  `modelRoot === value` with an object `value`, and clears it only after
  such a hit (B31 server item 8). Item jobs do not set it. So the string
  that a `PW` retry leaves can make no hit. A later iterator job reads a value left by another step only
  after a hit, and an item job has no hit (B4 item 3, B23 server item 5,
  B32 server item 5).
- **FT10, `serializedSize`. Shared scratch, restored by each frame.**
  Each retry and stream frame saves and restores it. Its only reads are
  the limit tests of the element and lazy arms, which no walk of these
  classes reaches (B4 item 4, B20 server item 2, B25 server item 4).
- **FT11, owner-local server state.** The scratch model of each task,
  each abort listener of a Blob, and `currentUnit`, which only the frame
  of a retry sets and restores (B9 item 1, B19 server item 4, B23 server
  item 7).
- **FT12, the client chunk map. Shared map.** IDs are distinct, so each
  chunk has one owner, except a symbol chunk. Every owner whose leaf has
  key `k` reads the one chunk of `k`. A handler belongs to one parse,
  which saves and restores it (B6, B32 client item 2).
- **FT13, wake exposure.** A row at a `b` wakes only the reference of
  its own marker. A row at a `qj` wakes only the function listeners of
  `qj`. An import row of `k` wakes every reference on the chunk of `k`,
  in the order that the waits added them
  (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
  This is the one shared wake. Its described configurations are the
  references of the parses of the `qj` only (B27 client items 5–7, B29,
  B32 client items 4–5), the references of chunk 0 only (B21), and
  both in one dispatch, where chunk 0 waits only on root keys and each
  `qj` only on keys that only results hold (B30). No class has a
  reference of a cell or of a `u` on a symbol chunk (Table 1).
- **FT14, controller state.** No parse of a `qj` or of a symbol chunk
  reads or writes a buffer, latch, write index or cell. An inline `then`
  inside a controller step keeps the write index and the latch (B22
  client item 5, B23 client items 4–5, B32 client items 1–2). A row at a
  `b` can complete a blocked cell, under the wake cases of B6.

**Proposed Lemma F, local correspondence.** For a class `C` of
Table 1 and an input satisfying its premises, the source cases
identify these obligations (B23 server item 8 and B32 server item 7):

1. **F1, blocks.** The rows that one job or retry pushes depend only on
   the input of its owner, on the counter at its start and, for an `S`
   leaf, on the set of keys in `writtenSymbols` at its start. It changes
   `pendingChunks` only by its own units (FT2). Each other shared
   location that it reads to decide which rows to push is covered by
   FT8–FT10. FT5 and FT7 may change when those rows are flushed.
2. **F2, totals.** Counts of non-import IDs, pending units and rows are fixed by
   role and owner. Import IDs, units and rows are fixed only in total,
   one of each per distinct key. The charging owner can vary with
   the schedule (FT6).
3. **F3, client values.** The decoded value at each site depends only
   on the rows of its owner, on the rows at the `b` of its own Blob
   leaves and, for an `S` leaf, on the key. Interleaving rows of different owners can change when
   a dependency is discharged, without changing its certified value.
4. **F4, wakes.** A wake changes only the state of the owners that
   FT13 names.

The proposed comparison would allow absolute IDs, charging steps,
marker texts, flush cuts, dependency counts and wake times to vary
while preserving the observation of `C` across completed schedules. Lemma F does not state that each
interleaving of steps is realizable, and it does not swap steps of
different owners.

**Use for a new class.** A proposed extension of Lemma F to `C'`
requires these three premises:

1. Each leaf of `C'` is in a described cell, with the premises of the
   section of that cell.
2. Its base projections are in described classes. Lemma F does not supply
   this admission. It comes from the family LLPs, as in B25–B32.
3. For each shared location of Table 4 that two owner kinds of `C'`
   meet at, the described class proposes that meet for the same owner kinds and
   multiplicities, or the new class must discharge the changed case.
   In particular, B34 checks the one-handle premise against every
   handle of the multi-handle base.

When item 3 fails, the first missing fact is the derivation of that
meet. For a proof using the table, also lift each admitted owner
projection to the same joint run. Check that omitted rows leave the
required installation, consumption and demand relations intact at
retained sites, including reentrant demand. Prove service and rank
discharge there under B8 before comparing the completed observations.

**B25–B32 and B34 as grouped examples.** The arguments stay in their sections.

- **Corollaries of one cell and one base.** `MBTPD` of B26 is the
  `D`-at-`PS` row of B25 (server items 1–4, client items 2–3) over
  `MBTP` of B23. B26 takes only these items from B25, and it adds the
  identity of the kinds of client Date. `MBSDTPD` and
  `MB1+SDTPD` of B26 are the same row over B24, with one meet: a `D`
  leaf takes no symbol branch, so the import rows are only those of the
  root job (FT6). `MBTPWD` of B34 is the `D`-at-`PW` row of B31 over
  `MBT`, after checking the changed handle multiplicity.
- **Sections that derive a cell row.** B25 for `D` at `PS`, B27 for
  `S` at `PS`, B31 for `D` at `PW` with the residual string of FT9, and
  B32 for `S` at `PW` with the update of `handler.value` before the
  release at the empty parser key.
- **Sections that derive a new meet.** B28 for `D` and `S` in one
  owner: the client Dates of a `BLOCKED` `qj` in `handler.value` until
  an import-row wake. B29 for FT6 and FT13 beside `k ≥ 2` handles, with
  nested calls on every handle. B30 for FT6 with the root keys first,
  and for FT13 with chunk 0 and the `qj` in one dispatch.

**Meets that no class derives.** Each is outside Lemma F:

- `D` or `S` at `PW` beside a Promise with a record or array result.
  First missing fact: a base projection with both kinds of Promise field
  (B31 and B32 limits).
- `D` at `PW` beside `S` at `PW`. First missing fact: the derivation of
  both kinds of retry in one request (B32 limits).
- `S` at `PW` with `k ≥ 2`. First missing fact: the import-row wake of
  a whole-result `qj` and its nested `then` calls beside `k ≥ 2`
  handles (B32 limits). B29 derives that wake for `S` at `PS`. B33 does
  not claim that it transfers.
- `S` at `Y` or `UR`, and `B` at `RS`, `PS` or `PW` beside outcome Blob
  leaves. Not admitted (Table 1).

### B34: Distinct valid Dates as the whole results of Promise fields beside `MBT`, `MBTPWD`

Prose-only. B34 is a separate narrow claim. It is the one new class that
B33 tries under its rule. It does not widen B1–B33, and it does not
widen LLP 0107, LLP 0133,
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B37,
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B20 or [LLP 0159](0159-flight-blob-root-fields.explainer.md) B1–B9 and
B26. It is a production claim, in both ledger profiles. It is a
positive source explanation at the pin for every finite number of
fields, readers, Promise fields, items, Blob leaves, windows, outcome
Dates and calls. It reads committed source with `git show`. It uses no
build, probe, model or gate, and no model checks it. It takes the steps
inside each handle, the Blob work and the outcome Dates from B19, the
steps of each Promise field before its retry from B23, and the retry and
the parse of each `qj` from B31. It checks the existing meet for each handle. Each meet that
it uses is one that B26 derives for `MBTPD` or that B31 derives for
`MB1+TPWD`.

**Inputs.** An input of `MBTPWD` is an input of `MBT` of B19 with
`nP ≥ 1` new own fields `e1`, …, `enP` of `R`. Field `ej` holds a
Promise `pj`. These items hold:

1. **Promise fields.** Input items 1–2 of B22. In input item 2 of B22,
   "another field, an outcome, an iterable, a generator" is read for
   every handle, as in B23 input item 1.
2. **Whole Date results.** Input items 1–2 of B31, with `Ih`, `gh` and
   the outcome nodes and outcome Dates of every handle `h` in place of
   `I1`, `g1` and the outcome nodes and outcome Dates.
3. **Handles and profiles.** Input items 3 and 5 of B23.
4. **Bases.**
   - **(a) The Promise projection.** With each `pj` replaced by `null`
     at `ej`, the input is an input of `MBT` of B19 with the same
     fields, reader counts, Blob leaves, windows, outcome Dates,
     outcomes and call program. This is run (a) of B23.
   - **(b) The no-Blob projection.** With each Blob leaf replaced by
     `null` at its own slot, the input is an input of `MET` of
     LLP 0156 B37 when `x = 0`, and of `MXET` of LLP 0157 B20 when
     `x ≥ 1`.

*Admission of projection (b).* B34 does not assume it. The handles, the
outcome Dates and the rest of the ordinary part are those of run (b) of
B23, which is in these classes. Only the Promise results change. `ME`
of LLP 0156 B37 and `MXE` of LLP 0157 B20 take any ordinary part of `M`
of LLP 0156 B10, which admits valid Dates at result slots as LLP 0133
admits them (B26, admission of the no-Blob projections). The Boundary
contract of LLP 0133 includes bare result values, and its B1 traces a
Date as the whole result of a strong Promise task. `Dj` has no `then`,
so it is not a thenable. This is the reading of B31 for `ME1`, here for
`ME` and `MXE`. B10 items 1–3 of LLP 0156 supply the proposed comparison from B31. Input item 2
of `MET` and of `MXET` holds, because each outcome Date of every handle
is disjoint from every `pj` and every `Dj` (item 2). So the admission is
exact, and B34 needs no narrower class.

B34 adds no other premise. It keeps every other guard of B19, B22 and
B31: no Date, symbol, Promise, Map, Set, alias or shared node in the
rest of the ordinary part, no Promise with a record or array result, no
shared, invalid or extended Date result, no other result, no root Blob
field, no hint, no development step, no renderer lift and no new
outcome placement.

*Exact base intersection.* `MBTPWD` is the set of inputs that satisfy
items 1–3 and whose projections (a) and (b) are in the classes of
item 4. It is disjoint from `MB1+TPWD` of B31, because it has `k ≥ 2`
iterator fields, from `MBT`, because `nP ≥ 1`, and from `MBTP` and each
class of B22–B30 and B32, because no Promise of `MBTPWD` fulfills with a
record, an array or a symbol. With both substitutions the input is an
input of `MT` of LLP 0156 B35 or of `MXT` of LLP 0157 B18. Projection
(a) has Blob tasks and no Promise task. Projection (b) has Promise tasks
with whole Date results and no Blob task. So no lemma run has a Blob
task and a whole Date result in one request.

**The retry and the parse of `qj`.** B23 takes server items 1, 2 and 4
and client items 3 and 4 of B22 unchanged, because they name no handle.
For a whole Date result, B31 server items 1, 2 and 4–8 and client items
1–4 replace them. These items also name no handle, other than the
clause "the handle" in B31 server item 8 and client items 1 and 3. That
clause is a proposed transfer to each handle. It uses the FT9 guard
in the cited source and the absence of a chunk read in case `D`. They keep each fact of those items
that B23 reads, with these changes:

- **Server.** The retry of `qj` runs in its own unit frame, renders only
  `Dj`, makes no task, does not suspend and pushes one untagged model
  row. It reserves no ID, adds no pending unit and writes no dedupe
  entry. It adds nothing to `serializedSize`. It reads `modelRoot` at
  none of the lines of FT9, and it leaves the marker string there.
- **Client.** The parse of `qj` is one parse at the empty parser key by
  case `D`, with no handler, dependency, reference or listener. It
  leaves `qj` initialized with rank zero. It calls no function of the
  program, and it reads and writes no state of any controller, no chunk
  of the root and no chunk of any handle.

**Server.** The proposed transfer uses B23 server items 1–12 with
these readings:

1. **Items 1–3.** Unchanged. The root job reads no `Dj` (B31 server
   item 1). The reactions write only `pj` and the model of `qj`, and
   each `qj` is pinged once (B31 server items 2–3).
2. **Item 4.** The retry renders only `Dj` (B31 server items 4–7).
3. **Item 5.** `serializedSize` and `task.model` as in B31 server
   item 9. `modelRoot`: each other retry, of an outline or a Blob task
   of any handle or of another `qi`, sets it before its first read, and
   an item job of any handle reads it only after a hit, which it does
   not have. So
   the residual string changes no branch (FT9, B31 server item 8). The
   dedupe map gets the `pj` only. The retry reserves nothing.
4. **Items 6 and 9.** The bound is `AB` of B5 over the leaves of all
   handles, with `AM` of LLP 0156 B10 item 2 for the ordinary part of
   projection (b), in which a Date adds no term (LLP 0133 B2). Require
   it to be at most `2^31 - 1`. The debt has one term for each `qj` whose
   retry has not run, and no term for a definition of a result (FT1,
   FT2). The response closes only at a flush end with zero units, after
   every `Ch`, every Blob task, every `qj` and every row.
5. **Items 7, 8 and 11.** Unchanged for the creators. The retry has no
   hit and makes no task, so it calls no `resolveCreatorUnit`,
   `resolveRunningUnit` or `recordUnitReference` (B31 server item 12).
   A Promise retry pushes the row of the same retry in projection (b).
6. **Item 10.** The block of `qj` is one row. It follows the root job
   and the value reaction of `pj`, and no other order follows (FT3,
   B31 server item 11).
7. **Item 12.** Against projection (a), the request has for each `j`
   one more ID, pending unit and model row at `qj`, and no definition.

The readers and their calls touch no server state (LLP 0157 B3), so
these items do not depend on any `Nh`, also for `Nh = 0`.

**Client.** The proposed transfer uses B23 client items 1–10 with
these readings:

1. **Items 1 and 3.** The row at `qj` takes the default arm as a model
   row (B31 client items 1–2). No row of any handle has the ID `qj`.
2. **Items 2 and 4.** Case `@` adds no dependency to chunk 0. Chunk
   `qj` has no edge, so the root grant and the readiness of each `qj`
   are independent, and the ranks of B19 client item 3 are proposed with these
   chunks added.
3. **Items 5 and 6.** The parse of `qj` changes no state of any
   controller, so an inline `then` inside a fill or `close` of any
   controller keeps the write index and the latch of B23 client item 5.
   The row at `qj` wakes only function listeners of `qj`.
4. **Item 7.** B31 client item 6 for each `qj`, and B19 client item 7
   for the handles.
5. **Item 8.** The sites are those of B19 client item 8 and, for each
   `j`, the result of `pj`. Each `qj` is parsed at most once, so each
   `then` on `qj` gets one client Date (B31 client item 4). An outcome
   client Date is made by the parse of a cell or of a `uh` of some
   handle, and a result client Date by the parse of `qj`. So they are
   different objects. Different `qj` give different client Dates, also
   for equal time values. The ordinary part holds no Date. Each client
   Date is also different from each client Blob and from each decoded
   node. The authored `Dj` are distinct and disjoint (item 2). The proposed correspondence would preserve the authored partition
   in the decoded values across schedules. Each client Date has the authored time
   value, with no DS.
6. **Item 9.** An `X` handle with `Nh = 0` still has no client Date and
   no client Blob, also when the program calls `then` on every `qj`.
7. **Item 10.** The observation of B19 client item 10 is extended at
   each field `ej` by a thenable, the chunk `qj`, that fulfills on
   demand with a native Date of the client realm with the authored time
   value. It is the same object for each `then` on `qj`. The proposed comparison would align completed runs on that observation, using B19 for projection (a), by projection (b) for the
   decode of each result (LLP 0133 B1 and B4 with ledgers off,
   LLP 0156 B12 with the flag on), and by the relation of item 5.
   The proposed liveness transfer uses B23 client item 10. EOF grants
   nothing.

**Meets used.** FT1–FT3, FT7–FT10, FT13 and FT14. The `qj` of B34 meet
the handles at the same locations as the `qj` of `MBTPD` in B26, and
one `qj` meets the handle and the Blob work at the same locations as in
B31. No `S` leaf is present, so FT4 and FT6 add nothing. These are the cases proposed for item 3 of B33.

**Proposed transfer.** Under these premises the B2–B9 obligations, with the widening of B13 for
each handle with `ph ≥ 2`, concern `MBTPWD` in the ledger-off profile
of LLP 0134 and in the pinned build with the flag on and no authored
ledger use. The steps inside each handle, the Blob work and the outcome
Dates are those of B19, the steps of each Promise field before its
retry are those of B23, and the retry and the parse of each `qj` are
those of B31. The residual marker string in `modelRoot` changes no
branch of any handle. The parse of `qj` changes no state of any
controller. Each `then` on `qj` gets one client Date, and different
result owners and outcomes of every handle get different Dates.
Against projection (a), the request has for each `j` one more ID,
pending unit and model row. The IDs, the flush cuts and the bytes other
than the Date text under DS are not claimed. No new outcome shape and
no ruling.

**Limits.**

- **Whole Date results beside Promises with record or array results.**
  `MBTP` of B23 and the classes of B26 and B29 with some `pj` fulfilled
  with a whole Date. Not in `MBTPWD`. The first missing fact is a base
  projection with both kinds of Promise field, as in the limits of B31.
- **Ordinary Dates and registry symbols in the root.** `MBSDTP` of B24
  with whole Date results. Not in `MBTPWD`. B34 does not try it. B31
  limits name the first missing facts of B22–B24, read for a whole Date
  result.
- **Whole symbol results.** Not in `MBTPWD`, with the first missing
  fact of the B32 limits for `k ≥ 2`.
- **Shared, invalid or extended whole Date results, and other
  Promises.** As in the limits of B31.
- **Values that no call demands.** No claim (client item 6).
- **Development and the renderer lift.** B34 does not transfer
  `MBTPWD` to a development profile or to the renderers of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Order, count and byte claims.** As in the limits of B31, with every
  handle.

### B35: Check single-shot Blob outcomes with terminal and surplus demand

[LLP 0271](0271-flight-blob-render.explainer.md) separately checks
Composition and decoded convergence for its bounded serviced full-list submission
under R-095. Its retained chunks, actual registration and primary
commit obligations belong to that program.

Take the B12 single-shot class in the pinned production webpack Node
main path without authored ledger use. The eager root is
`{sequence: g}` with no other fields. The generator yields one whole
native Blob and returns a second, distinct whole native Blob. Every
Blob has a short normalized MIME type and either one positive read
window (`FlightOutcomeBlobOwed.cfg`, `Windows = 1`) or two
(`FlightOutcomeBlobOwed.alt.cfg`, `Windows = 2`), then done. Both
configurations select `Fair` and the same invariants and temporal
property. Four ordered zero-argument calls are owed after root receipt.
Each retained cell needs one attachment, before or after its recipe
write or EOF. The abstract fast surplus is settled at issue and has
no separate attachment action. The runtime samples observe fast
results by attaching to the fresh chunks. The program does not
reenter the controller during dispatch.

This finite profile uses B2–B6 and B12. It uses the B8 FIFO receipt
seam of LLP 0166, with a real return outline before `C` rather than
that seam's undefined return. As in the LLP 0159 B37 controller
profile, a reserved surplus reads its own loop-filled cell while a
post-close surplus bypasses the buffer. Here, neither the root nor a
surplus cell waits for a Blob. The item parse reads one model and the
terminal parse follows its outline to the other model. Because the
outline is already dispatched at `C`, its dependency on the return
Blob is projected into the terminal cell. The model records installation
of a model *recipe*, not eager creation of a Blob. In particular, a
cell can be resolved with its model already received and still await
its own subscription. Only a subscribed parse may initialize a result,
or leave it blocked for the release by its own model. The close dispatch
groups the terminal write and the surplus loop because there is no
program observation inside them in this profile (B6 and B12).

- TLA tree/l4/flight-wire/FlightOutcomeBlobOwed.tla#WireSafety checks FIFO
  receipt, the outline before `C`, and holder and definitions before Blob
  installation. `CloseWritable` requires a queued `C`, both complete
  Blob blocks, and a fully sent word. `EOF` separately requires writable
  close and receipt of every sent row.
- TLA tree/l4/flight-wire/FlightOutcomeBlobOwed.tla#OutcomeSafety checks
  terminal and item ordinals, owner-local blocking and settlement,
  and the ordinal-derived done bit and symbolic payload of every
  initialized result. An attached yield needs its own holder and
  model. An attached return needs `C` and its own model. A definition
  alone cannot settle the cell.
- TLA tree/l4/flight-wire/FlightOutcomeBlobOwed.tla#SurplusSafety checks
  the reserved and fast paths and the undefined surplus value even
  with an explicit return.
- TLA tree/l4/flight-wire/FlightOutcomeBlobOwed.tla#OwedCompletion checks
  eventual permanent EOF and settlement of all four calls.
  `WF_vars(Next)` applies to the union of actions. The finite word,
  counters, closure flags and cell phases advance without a
  nonstuttering cycle. Before producer finish, a missing holder,
  read (including done), or retry has a next step. A queued suffix can
  flush, a sent suffix can be received, and the close and EOF guards
  then open. After clean EOF, root receipt enables any remaining call
  and every unparsed issued buffer cell still admits its attachment.
  A missing fast result requires its call. These enabled steps rule
  out a fair noncomplete sink.
- TLA tree/l4/flight-wire/FlightOutcomeBlobOwed.tla#ExcludeWitness is
  normally true because `Witness = "off"`. The controls exclude and
  reach each of five target states. With calls 1 and 2 attached, delay
  one owner model until the other result settles. With call 3 reserved
  and attached before `C`, let its fill settle it while the attached
  return waits. Issue call 4 after `C` to reach completed mixed
  routes. Alternatively reserve 3, leave it unattached, and reach
  EOF with its recipe intact and call 4 still unissued.

The two profiles retain an item and an explicit return so that each can
wait independently, and two surplus calls so that one program can use
both paths. They quantify over logical row flush and receipt cuts and
the permitted call and subscription cuts, including arbitrary cross-Blob
ordering after each holder. The word permits different retry orders
after read completion, without claiming that each such order is realized
by the native ping batches (B3). This is a finite check, not a cutoff argument
projection or cutoff. Callback order and wake reentrancy, byte slicing
and pressure, value/byte transport argument and composition equality
remain outside the model, as do more fields or readers, more items or
leaves, other outcome shapes, other window counts, abnormal paths and
development. See the [verification record](0158-flight-blob-leaves-mixed-root.explainer.md#llp-0158-outcome-blob-iterator-bound)
for the checked results and separate runtime observations.

### B36: Check attachments and callbacks for the two Blob outcomes

Use the one-window and two-window B35 roots and begin the dispatch
projection at root acquisition. Four zero-argument calls are owed
on one retained reader. Select either the yield (first call) or the
explicit return (second call), in separate programs. The exact words
after root acquisition are `Y BY R C BU`, `Y R C BY BU` and
`Y R C BU BY`, where `Y` is the yield holder, `R` the return outline,
and `BY` and `BU` the ordered definitions followed by each owner’s model.
Only the selected result participates in the callback program. Use the
LLP 0126 B13 registrations `f, marker, f`, with one nested same-cell
registration during the first `f` and one native Promise assimilation
and reaction. Callbacks return normally and do not drive input or
modify the client. The direct registrations and native subscription
can straddle dispatches or occur after EOF.

The yield row writes the first recipe. The return outline only
provides the target for C, which writes the second recipe. If an
attachment parses its recipe before its own Blob model arrives, the
cell is blocked until that model dispatch. The other Blob's model and
the selected model's byte definitions cannot grant it. Dispatch of the
selected model without a listener still leaves an unparsed recipe.
With waiting listeners, initialization and the direct wake occupy one
dispatch step. Nested attachment sees the initialized result inline.
The native reaction is a separate job, even when native assimilation
joined the same waiting list.

- TLA tree/l4/flight-wire/FlightBlobOutcomeCallbacks.tla#BlobBoundary checks
  the distinction between a pending write, an unparsed recipe, a blocked
  parse and a ready result at the selected ordinal.
- TLA tree/l4/flight-wire/FlightBlobOutcomeCallbacks.tla#BlobDelivery checks
  grants and the symbolic done bit and Blob owner.
- TLA tree/l4/flight-wire/FlightBlobOutcomeCallbacks.tla#BlobOrder checks
  nested delivery, per-registration multiplicity and native reaction ordering.
- TLA tree/l4/flight-wire/FlightBlobOutcomeCallbacks.tla#BlobCallbacksCompleted
  checks EOF, all four calls and the selected program’s complete
  delivery log. `Fair` applies weak fairness individually to root,
  issue, fill, the three direct registrations, native subscription,
  assimilation, reaction and end. Issuing the selected call enables
  the first registration and native subscription. Each direct
  registration enables the next. Assimilation either grants inline
  or waits for the selected write and model. Once granted, the native
  reaction remains enabled even after EOF.
- TLA tree/l4/flight-wire/FlightBlobOutcomeCallbacks.tla#BlobWitness is
  normally true with `Witness = "off"`. Each exclusion control has
  a reachable target. Attach all registrations before the selected
  model to reach the blocked list. Dispatch the model with the
  selected call issued but no registration for the unparsed case.
  Delay the enabled reaction until after EOF and all calls for the
  late case, or run it between the first and later direct
  registrations for the split case.

The ordinary safety config selects `Profile = "blob-1-uy"` and
`Focus = 1` with `Spec`. The alternate selects `"blob-2-yu"` and
`Focus = 2` with `Fair` and `BlobCallbacksCompleted`. The
`iterator-callbacks --blob-outcomes` batch checks safety and fair
completion at all twelve word/ordinal pairs. It runs the controls at
both window counts on the yield with `BU` first and the return with
`BY` first, with each selected recipe written before its model.

The evidence covers **Attachments and callbacks** for a single
selected ordinal. The atomic parse and wake include the specified
same-cell nested attachment. Model labels carry done and owner,
while production samples check actual Blob outcomes, MIME types,
bytes, result identity across registrations and distinct Blobs at
the two owners.
See the [verification record](0158-flight-blob-leaves-mixed-root.explainer.md#outcome-blob-callback-measurements)
for the profiles and limits.

### B37: Check the fixed Blob outcome words at positive FIFO cuts

Use the B35 producer with the two fixed read profiles and the three
captured schedules. The fixtures use MIME types `text/x-y` and
`text/x-u` with bytes `[58, 10, 0, 250]` and `[58, 10, 0, 251]`,
respectively. Each owner supplies either one four-byte window or
two two-byte windows split after byte two, then done. The yield's Blob block may precede the return
writer, or the writer and `C` may precede both Blob blocks in either
block order. This is evidence for that word/blocks/slicing cell only.

The yield holder precedes its block. The return writer holds the
return Blob marker and precedes its own block and the closing row
that references the writer. Each block contains one or two positive
`o` definitions in window order and then the model referencing those
definitions in the same order. The server queues each binary header
and content as one pair. FIFO delivery may end at a partial length
header or body even though publication makes the whole pair
available. The newline row dispatches at its newline and the binary
row at its last body byte. The binary payload
contains colon, newline, zero and high bytes without being scanned
for newline delimiters.

- TLA tree/l4/flight-wire/FlightOutcomeBlobSlices.tla#SlicePrefix
  checks dispatch order, binary bytes and framing across all modeled
  positive FIFO slices up to the availability watermark. `Publish`
  advances that watermark by one whole row of the fixed word.
  `Receive` advances to any later available landmark. `EOF` requires
  every row published and every atom received. The parser checks
  literal binary data and counted newline-body widths at the chosen
  cuts. `Spec` checks these safety guards with no fairness premise.
- TLA tree/l4/flight-wire/FlightOutcomeBlobSlices.tla#OwnerOrder
  checks the owner holder and ordered definitions before its model
  and the outline writer immediately before `C`.
- TLA tree/l4/flight-wire/FlightOutcomeBlobSlices.tla#ExcludeSliceWitness
  supplies separate controls for a parsed length digit before the
  comma, a nonempty partial payload, a received prefix ending exactly
  at its currently published definition or return writer, receipt
  of multiple rows in a slice, and EOF. Choose those row or interior
  landmarks after publishing enough rows. For EOF, publish and
  consume the whole word before taking its action.

See the [verification record](0158-flight-blob-leaves-mixed-root.explainer.md#outcome-blob-slices)
for the exact landmarks, source witnesses and model scope. The word
check does not model arbitrary byte endpoints, unobserved producer
schedules, pressure, or other window sizes and counts. Its replay
uses stable input slices with separate backing allocations. It
exercises each increasing landmark pair with its contiguous prefix
and suffix, plus the all-cuts path. It observes line dispatch and EOF
through the probe and checks public result availability and Blob
bytes and MIME type. Binary dispatch at the exact row boundary is a
model observation. The replay samples the framing seam, independently
of callback delivery, jointly owed completion and renderer composition.

<a id="b38"></a>
### B38: Retain the same-holder return failure

TLA tree/l4/flight-wire/TraceMixedBlobs.tla#AliasSites

Use [LLP 0159 B40](0159-flight-blob-root-fields.explainer.md#b40).
Fresh equal leaves always remain distinct. Repeating one Blob
within the yield still gives two decoded objects at both demand
times. Repeating one within the return leaves its second field
null on early demand and shares the first Blob on late demand.

A separate production author returns {a,b:a} without a yield, where
a is a Blob of the string x. Check the exact bytes including the
return record `2:{"a":"$B3","b":"$2:a"}`, then `1:C"$2"` before
the part and list. Demand the root before the one write and issue
next from its callback, or demand after EOF. The same null versus
identity split holds. This is a negative result outside the fresh
leaf premise. It changes neither R-096 nor the gate.

## Boundary contract

The proposed source correspondence includes `MB` of B1, `MB1` of B12, `MB1+` of B14, their
widening by B13, `MB1YT` of B15, `MB1UT` of B16, `MB1YUT` of B17, and
`MB1XYT`, `MB1XUT`, `MB1XYUT` and their zero-reader classes of B18,
`MBT` of B19, `MB1+T` of B20, `MBSDT` and `MB1+SDT` of B21,
`MB1+TP` of B22, `MBTP` of B23, `MBSDTP` and `MB1+SDTP` of B24,
`MB1+TPD` of B25, `MBTPD`, `MBSDTPD` and `MB1+SDTPD` of B26,
`MB1+TPS` of B27, `MB1+TPDS` of B28, `MBTPS` and `MBTPDS` of B29 and
`MBSDTPS`, `MB1+SDTPS`, `MBSDTPDS` and `MB1+SDTPDS` of B30,
`MB1+TPWD` of B31, `MB1+TPWS` of B32 and `MBTPWD` of B34, in the pinned
build with the ledger flag on and no authored ledger use, and in
the ledger-off profile of LLP 0134. B33 adds no class. The candidate
observation is that of B7, extended for `MB1YT`, `MB1UT`, `MB1YUT`,
with at least one reader the `X` classes of B18, `MBT`, `MB1+T`,
`MBSDT`, `MB1+SDT`, `MB1+TP`, `MBTP`, `MBSDTP`, `MB1+SDTP` and the
classes of B25–B32 and `MBTPWD` by
Date kind and epoch at each Date site (B15–B32, B34), for `MBSDT`,
`MB1+SDT`, `MBSDTP`, `MB1+SDTP`, `MBSDTPD`, `MB1+SDTPD` and the
classes of B30 also by Date kind and epoch
at each ordinary Date slot and by the registry symbol of its key at
each symbol slot (B21, B24, B26, B30), and for `MB1+TP`, `MBTP`, `MBSDTP`,
`MB1+SDTP`, the classes of B25–B32 and `MBTPWD` also by the decoded result of
each Promise field that the program demands, with Date kind and epoch
at each result Date site (B22–B26, B28–B30), for `MB1+TPWD` and
`MBTPWD` by a client Date with the authored epoch as the whole result,
one object for each result owner (B31, B34), and, for `MB1+TPS`,
`MB1+TPDS`, `MBTPS`, `MBTPDS` and the classes of B30, the registry
symbol of its key at each result symbol site (B27–B30), and for
`MB1+TPWS` the registry symbol of its key as the whole result (B32).
The zero-reader classes of B18 and the `X` handles of `MBT`,
`MB1+T`, `MBSDT`, `MB1+SDT`, `MB1+TP`, `MBTP`, `MBSDTP`, `MB1+SDTP`,
the classes of B25–B32 and `MBTPWD` with no reader claim no client Date and no
client Blob of the handle. Every other input
is open, as in LLP 0134 B7. B10 names the first missing premise of the
known open cases. The list is not complete.

## Sources

- OBSERVED B38, `Source packages/react-client/src/ReactFlightClient.js:2664@bd1b10d8245d`.
- OBSERVED B38, `Source packages/react-server/src/ReactFlightServer.js:4496@bd1b10d8245d`.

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
- `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`
  writes the by-value entry of a task model, also of a Blob that is the
  whole return, and
  `Source packages/react-server/src/ReactFlightServer.js:5163@f732f2ad70f3`
  takes the Blob branch after the dedupe lookup.
- `Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:1189@f732f2ad70f3`
  choose the creator unit of a new task.
- `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  initialize a subscribed cell in its fill, add a dependency for a
  missing model and fulfill it.
- `Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`
  convert a Date slot to its marker (B15). The restore of
  `serializedSize` is at lines 7885–7889 of
  `Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`.
- `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`
  keep a blocked cell's parsed object, release it, and revive a Date
  (B15).
- `Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`
  writes the scratch value of `task.model` in each visit (B15–B17).
- `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7778@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7812@f732f2ad70f3`
  outline the return, set the root again and emit the row walk of `u`
  (B16).
- `Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  revive a by-value reference and install the definitions of a Blob
  model (B15, B16).
- `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`
  set `currentUnit` for a retry and for the first pass and restore it
  in a `finally` (B17).
- `Source packages/react-server/src/ReactFlightServer.js:2778@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2003@f732f2ad70f3`
  call the method of an `X` iterable once and choose the start tag
  (B18).
- `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  queue a callback on a blocked chunk and wake every queued callback
  with one value at release, and
  `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`
  runs the ledger step and then walks the chunk map at EOF (B18).
- `Source packages/react-client/src/ReactFlightClient.js:4466@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4445@f732f2ad70f3`
  finish the ledger totals at EOF only when a ledger row or `$y` made
  them (B18).
- `Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`
  stores the controller of a stream chunk as its `reason` (B18, B19).
- `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  reserve one definition for each long text and each binary value, and
  return its ID once (B19).
- `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`
  reserve one ID, one pending unit and one import row at the first
  slot of a registry key, and return the same marker at a later slot
  (B21).
- `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`
  writes the import queue first in each flush and removes one unit for
  each import row (B21).
- `Source packages/react-client/src/ReactFlightClient.js:3113@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`
  revive a symbol row and add one dependency for each slot that finds
  its chunk pending (B21).
- `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`
  parses a recipe chunk inline in `then` and calls the callback in the
  same call when the parse adds no dependency (B20, B21, B22).
- `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1807@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:1680@f732f2ad70f3`
  take the default arm for a Promise with no `status`, make its task
  and add its two reaction pairs (B22).
- `Source packages/react-server/src/ReactFlightServer.js:7417@f732f2ad70f3`
  and `Source packages/shared/ReactFeatureFlags.js:236@f732f2ad70f3`
  forward debug information only under `__DEV__` and the profiling
  flag (B22).
- `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`
  emit a record or array result as one model row at the task ID (B22).
- `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`
  return the chunk of a `$@` reference with no wait, and make or
  resolve that chunk at its row (B22).
- `Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`
  resolves an iterator cell through `resolveModelChunk`, so a callback
  of a reader can run inside a fill or `close` of the controller (B22,
  B23).
- `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  schedules a flush only when none is scheduled, no task is pinged and
  a destination is set, and
  `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`
  flushes at the end of the batch (B23, B29).
- `Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`
  writes no row in a flush with no destination (B23, B24).
- `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`
  wake the listeners of a parsed chunk and release the blocked root at
  its last dependency, so a listener of chunk 0 can run inside the
  dispatch of an import row (B24).
- `Source packages/react-server/src/ReactFlightServer.js:2656@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5197@f732f2ad70f3`
  return a result array or record from the first pass of a retry with
  no child visit, and
  `Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`
  calls `toJSON` once at each Date slot of the row walk (B25).
- `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  revive each `$D` of a result in its one parse (B25, B26).
- `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7685@f732f2ad70f3`
  charge a registry key at its first visit in the row walk of a Promise
  retry against the one `writtenSymbols` map of the request, and
  `Source packages/react-server/src/ReactFlightServer.js:7091@f732f2ad70f3`
  reads that map only in the debug walk (B27).
- `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`
  keep a parsed result chunk `BLOCKED` while its handler waits on symbol
  chunks and put its function listeners back in order, and
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`
  write each waiting slot and release the result at its last
  dependency in the dispatch of an import row (B27).
- `Source packages/react-server/src/ReactFlightServer.js:5163@f732f2ad70f3`
  and `Source packages/shared/ReactSymbols.js:57@f732f2ad70f3` read
  `@@iterator` of a record in both passes of a retry, and
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`
  write only the waiting symbol slot of a reference and release the
  parsed result from `handler.value` with its client Dates (B28).
- `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`
  parses a row with the key `''` at its root, and
  `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`
  schedule the flushes that write the import rows of the Promise
  retries beside the rows of several handles (B28, B29).
- `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  reads an initialized or recipe symbol chunk inline and waits only on
  a pending one, and
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  parses a symbol chunk to `INITIALIZED` before it wakes its
  references, so a parse of a Promise result after the grant of the
  root reads every root key inline (B30).
- `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5197@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4083@f732f2ad70f3`
  miss the dedupe map for a whole Date result, write no entry for it
  and call its native `toJSON` once with no argument, and
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`
  leave the marker in `modelRoot` and queue it as one untagged model
  row at the task ID (B31).
- `Source packages/react-server/src/ReactFlightServer.js:4619@f732f2ad70f3`
  declares `modelRoot`, which the walk reads only in strict comparisons
  with an object (B31).
- `Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6124@f732f2ad70f3`
  route an untagged row as a model row, and
  `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`
  revive the whole `$D` result at the empty root key by case `D` (B31).
- `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`
  takes the symbol branch in the first pass for a whole symbol result
  and charges its key only at the first retry of that key, and
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  sets `handler.value` at the empty parser key before it releases the
  dependency of the parse (B32).

## Invariants

The proposed family invariants require one pending unit per Blob task
until retry, preventing close during that read. They require contiguous
input blocks following their task creation jobs, keys and rows owned
by one leaf of one handle, and grants confined to cells of that handle.
The proposed repeatable-reader transfer would share a designated
cell’s Blob across readers. B35–B37 check the listed finite single-shot
profiles and receipt or callback cuts. B35 checks symbolic library
safety and owed settlement. B36 adds selected delivery safety and
native-reaction service. B37 checks the FIFO dispatch prefix under
whole-row availability. Their formal subjects are the TLA+ transition
systems. Relating the React library to them requires the producer,
parser and callback correspondences at the observation points they use.

## Model

B35–B37 check finite slices of B12. The prose composition uses
order facts O1–O4 and per-handle results from LLPs 0127, 0128 and 0157.
The checks cover neither the full `MB1` of B12 nor the proposed
classes of B13–B32 and B34. B33 is a source-correspondence index.
B33 and B34 remain open under executable verification pending checked formal evidence and
mutants.

## Rulings

[R-105](0090-flight.explainer.md#r-105) records the fixed successful sequence profiles, including the two root-Blob cases. The wider Blob leaf compositions remain open.

the surplus-read and late-pipe failures keep their counted FAILs
and allowances. All-order coverage remains open with no qualified pass. No proof reuse: B7
applies the Blob observation of LLP 0128 B1 as it stands, and B12–B14
use it for each leaf with no new observation. B15–B20 apply the
Date observation of LLP 0126 B10 as it stands and make no ruling. B21
applies it and the Date and symbol observation of LLP 0133 as they
stand and makes no ruling. B22 applies the observation of
Promise results of LLP 0107 and the Date observation of LLP 0126 B10
as they stand and makes no ruling, and B23 does the same. B24 applies
the observations that B21–B23 apply, as they stand, and makes no
ruling. B25 and B26 apply the observations that B22–B24 apply and
the Date observation of LLP 0133 B1 for result slots, as they stand,
and make no ruling. B27 applies the observations that B22 applies and
the symbol observation of LLP 0133 B4 for result slots, as they stand,
and makes no ruling. B28 applies the observations that B25 and B27
apply, as they stand, and makes no ruling. B29 applies the
observations that B23, B26 and B27 apply, as they stand, and makes no
ruling. B30 applies the observations that B24, B26 and B27 apply, as
they stand, and makes no ruling. B31 applies the observations that
B22 applies and the Date observation of LLP 0133 B1 for a bare result,
as they stand, and makes no ruling. B32 applies the observations that
B22 applies and the symbol observation of LLP 0133 B4 for a bare
result, as they stand, and makes no ruling. B33 and B34 make no
ruling. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) names the next question and the
counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight mixed-blobs` checks the sixteen runs and the two minimal replays. Repairing the early alias, losing the late alias joining the yield pair or changing a root or child alias violates `AliasSites`. These are R-129 observations.

### Current checkout

Use the workspace dependencies and the actual built webpack Node Flight
bundles whose `built.sha`, `flight.sha` and React source HEAD match
[react.sha](../react.sha). The Flight client needs the row and close probes
from the project build for the callback and slicing replays. Set
`s36_artifacts` to the absolute path to that stamped `.react` directory.
Use a fresh report directory for each batch.

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

```sh
s36_reports=$(mktemp -d)
pnpm check --only FlightOutcomeBlobOwed --only FlightOutcomeBlobOwed.alt \
  --only FlightBlobOutcomeCallbacks --only FlightBlobOutcomeCallbacks.alt \
  --only FlightOutcomeBlobSlices --timings
pnpm flight iterator-callbacks -- --blob-outcomes "$s36_reports/callback-model"
pnpm flight outcome-blob-source --mode production -- "$s36_artifacts"
pnpm flight iterator-callbacks-source --mode production -- \
  --blob-outcomes "$s36_artifacts" "$s36_reports/callback-source"
pnpm flight outcome-blob-slices-source --mode production -- "$s36_artifacts"
```

The model selectors include registered mutants for their configurations.
All five configurations disable checker deadlock reporting. B35 and
temporal B36 check progress by their explicit fairness and completion
predicates. [R-128](0004-conformance-and-verification.explainer.md#r-128) credits each
configured operator at its passing profiles in the property table.

B35–B37 give the witness constructions. An expected exclusion failure
shows its target is reachable. A fault-control failure shows detection
of the named model change. Positive production replays exercise pinned
library behavior.

| Production replay | Samples and controls |
| --- | --- |
| B35 | 48 runs, of which 24 are fragmented traces conforming with zero hidden steps. The projection reconstructs writer and read steps from fixture cuts. The premature-result trace is rejected. |
| B36 | 60 traces with zero hidden steps and public outcome and identity checks. Sixteen altered traces are rejected. |
| B37 | Six words, each with its 1,431 or 2,016 landmark edges and the all-cuts path. |

The replays can detect a React defect when a real observation violates
a sampled assertion. Edited observations test rejection by the conformance
oracle. The original records use the historical React pin below.

### Historical reproduction

Set `s36_historical_artifacts` to the absolute path of stamped `.react`
artifacts with built Flight bundles and probes for
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Extract these trees from the
current checkout, then run from each archive root with lock-matched
dependencies and Everystate 0.4.7. Reuse the current install only if the
lockfile matches each extracted tree.

```sh
s36_archive=$(mktemp -d)
for s36_rev in 3b052d83 be844e8e e370a16f; do
  mkdir "$s36_archive/$s36_rev"
  git archive "$s36_rev" | tar -x -C "$s36_archive/$s36_rev"
  cmp pnpm-lock.yaml "$s36_archive/$s36_rev/pnpm-lock.yaml" || break
  ln -s "$PWD/node_modules" "$s36_archive/$s36_rev/node_modules"
done
```

With all three archives and their dependencies present, run the
original entry points directly. The historical B35 launcher calls
`pnpm exec everystate` from the archive's model directory. B36's
`--blob-outcomes` selects the full Blob batch. Omit the optional
fourth argument to its source launcher. That position is an internal
capture-child selector for other fixture paths, and supplying it
bypasses the callback replay. B35 and B37 take just the artifact
directory and write their summaries to standard output.

```sh
(
  cd "$s36_archive/3b052d83"
  NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
    scripts/check-flight-outcome-blob-source.mjs "$s36_historical_artifacts"
)
(
  cd "$s36_archive/be844e8e"
  pnpm --config.verify-deps-before-run=false --offline exec node \
    scripts/check-flight-iterator-callbacks.mjs --blob-outcomes "$s36_archive/callback-model"
  NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
    scripts/check-flight-iterator-callbacks-source.mjs --blob-outcomes \
    "$s36_historical_artifacts" "$s36_archive/callback-source"
)
(
  cd "$s36_archive/e370a16f"
  NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
    scripts/check-flight-outcome-blob-slices-source.mjs "$s36_historical_artifacts"
)
```

Use the audited B37 archive `e370a16f`. The initial `8e488018`
launcher imports `produce`, while its fixture exports
`produceOutcomeBlobs`. For the separate historical renderer replay,
[LLP 0271](0271-flight-blob-render.explainer.md#verification-and-completion)
uses evidence commit `7f3295c9`. Its two arguments are the offline
worktree root containing the lockfile, dependencies and stamped
`.react` with DOM and Flight bundles, and a new report directory.

For a wider library verification or a rewrite claim, the next
obligations are stable byte availability through construction,
owner-local installation and alias preservation, and a common run
that reaches the required results and EOF under the proposed caller
and host service. Composing B35–B37 additionally requires a
correspondence across symbolic owner labels, framed byte prefixes,
and actual callback and submission events. The separate checks do
not supply that correspondence or a gate result.

<!-- Ruling records -->

## LLP 0158 outcome Blob iterator bound

[LLP 0158 B35](0158-flight-blob-leaves-mixed-root.explainer.md#b35-check-single-shot-blob-outcomes-with-terminal-and-surplus-demand)
checks a finite slice of B12 at base `43c00e1` and React
`f732f2ad70f3`. The root has one single-shot field, with one whole
native Blob yield, a distinct whole native Blob return, one reader,
and no other fields. Both blobs have one positive read window in the
primary profile and two in the alternate. Each read list ends in done.

### Finite verification finite ruling

| Iterator evidence cell | Bounded result |
| --- | --- |
| Calls through terminal | `OutcomeSafety` checks both ordinal results with their own Blob dependencies. A terminal write is not terminal initialization, and the terminal result can initialize before the item. |
| Surplus calls | `SurplusSafety` checks two more calls, including an extra reserved before the latch and initialized by the close fill or a later subscription, and a fresh post-close result with undefined value. The close loop is not held up by a blocked terminal result. |
| Completion | `OwedCompletion` checks clean EOF plus all four actual result initializations, under the stated fairness and owed program. `WireSafety` checks the holder/definition/model seam, outline before C, and close and drain guards. |

This ruling closes these three cells in LLP 0158 only, at the two checked
profiles. The [separate callback ruling](0158-flight-blob-leaves-mixed-root.explainer.md#outcome-blob-callback-measurements)
covers one selected ordinal at a time. The [separate slicing ruling](0158-flight-blob-leaves-mixed-root.explainer.md#outcome-blob-slices)
covers six exact words and their landmarks. Composition remains open.
No proof of arbitrary byte partitions, pressure, exact batch order,
or equality of separate and composed runs is attempted. The profile
adds no cutoff, no wider producer-role support and no decoded convergence lift.
It does not cover X, multiple handles/readers/items, mixed roots,
Dates or other leaves, abnormal paths or other read cardinalities.

### Evidence

Run with lock-matched dependencies and locally stamped artifacts, without
installing or rebuilding.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightOutcomeBlobOwed --only FlightOutcomeBlobOwed.alt --timings
pnpm --config.verify-deps-before-run=false --offline flight outcome-blob-source --mode production -- <local-.react>
```

Native everystate 0.4.7 exhausted both configurations with all invariants
and the temporal property together, no symmetry or state constraints.

| Configuration | Generated | Distinct | Queue remaining |
| --- | ---: | ---: | ---: |
| `FlightOutcomeBlobOwed.cfg` | 117,251 | 28,569 | 0 |
| `FlightOutcomeBlobOwed.alt.cfg` | 206,865 | 49,166 | 0 |

`outcome-blob-owed.mutants.mjs` registers seven negative controls and five
reachability controls across the two configurations. They detect early
writable close, premature publication, wrong-owner release, discarded
terminal value, return leakage to fast surplus, an omitted close loop
and an unserved last attachment. The witness runs reach both orders of
settlement, a settled extra while the return is blocked, reserved and
fast extras in one completed run, and a reserved extra still unparsed
after EOF.

The replay uses a generator and two fresh native Blobs, no authored
React calls, and the public webpack Node production server and client.
A replay-only host-read shim gates actual byte windows. The server
produces real retry and flush bytes, with one order where the yield
model precedes C and both orders of model arrival after C. The scanner
checks real IDs, markers, outline/close and block order. A separate
client receives those bytes in FIFO order and checks blocked versus
settled calls at the selected cuts, done bits, freshness, Blob MIME
and byte content. It samples all-early reservations, mixed reservation
and fast paths, delayed attachment to a reserved extra, and demand
after EOF.

There were 48 replays with whole rows or one-byte fragments. The 24
fragmented replays conformed to finite abstract traces with zero hidden
steps and one premature-result trace was rejected. Row actions and read
steps in these traces are reconstructed from the producer cuts, not
native instrumentation. Replay fragmentation is source evidence for
these inputs only, not closure of the slicing cell or a live
backpressure check.

## Outcome Blob slices

[LLP 0158 B37](0158-flight-blob-leaves-mixed-root.explainer.md#b37-check-the-fixed-blob-outcome-words-at-positive-fifo-cuts)
records the finite verification word/blocks/slicing ruling for the exact scope below, checked on base `dad1d84`.
Use React `f732f2ad70f3`, production webpack Node, the single-shot
root `{sequence: g}` without authored ledger use, and one whole Blob
yield and a distinct whole Blob return. Each Blob has one positive
four-byte window or two positive two-byte windows followed by done.
The MIME types are `text/x-y` and `text/x-u`. Their byte lists are
`[58, 10, 0, 250]` and `[58, 10, 0, 251]` respectively.

### Exact producer witnesses

The six words reuse the B35 gated host-read fixture. Every capture
starts with `1:x\n`, `0:{"sequence":"$1"}\n`, and `1:"$B2"\n`.
The replay assembles each expected row independently of the captured
byte stream, then compares the actual row bytes. For `w` windows per
Blob, the following table gives the order after the initial rows and the
allocated IDs. Each block emits the consecutive part IDs starting at
the listed ID, then its own Blob model.

| Schedule | Later rows | Yield first part | Return writer | Return model | Return first part |
| --- | --- | ---: | ---: | ---: | ---: |
| Yield model before return | Y block, writer, C, U block | 3 | 3+w | 4+w | 5+w |
| Both models after C, yield first | writer, C, Y block, U block | 5 | 3 | 4 | 5+w |
| Both models after C, return first | writer, C, U block, Y block | 5+w | 3 | 4 | 5 |

Pinned source sites for the successful paths:

- `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`
  collects windows and pings the Blob task on done.
- `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  allocates binary IDs and
  `Source packages/react-server/src/ReactFlightServer.js:6566@f732f2ad70f3`
  queues the atomic header/content pair.
- `Source packages/react-server/src/ReactFlightServer.js:2074@f732f2ad70f3`
  emits the yield, and
  `Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`
  put the return outline ahead of `C`.
- `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`
  drains the ordered queues, and
  `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  closes after pending output drains.
- `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`
  preserves parser state and buffered bytes across input slices.
  `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`
  dispatches a completed binary row, and
  `Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`
  constructs the Blob from the resolved parts and type.

The production replay checks each increasing landmark pair with its
contiguous prefix and suffix, plus one path taking every cut. Each
receive uses an independent backing allocation and stable bytes. The
instrumented client reports exact decoded line dispatch at each cut.
There is no direct binary dispatch probe in this replay. The model
checks binary dispatch and bytes at the row boundary, while the native
replay checks the exact binary inputs and the reconstructed Blob bytes
and MIME types, with availability of each result checked at every cut.
Demand and observation do not reenter the parser or controller.
No EOF is delivered until all input has been received.

| Windows per Blob | Captured orders | Bytes per word | Landmarks per word | Edges per word |
| --- | ---: | ---: | ---: | ---: |
| 1 | 3 | 106 | 54 | 1,431 |
| 2 | 3 | 126 | 64 | 2,016 |

Native everystate 0.4.7 exhausted the shared configuration with
64,930 generated states, 3,262 distinct and none left on the queue.
There are no symmetry or state constraints. The three fault controls
lose the accumulated length, lose the buffered payload, or move
`C` before the writer. The six exclusion controls reach their
respective cuts. All nine trigger their designated invariant.

Eligible only for these six captured words, their row blocks and
landmark cuts. The exhaustive model is not an all-partitions native
replay or a scope transfer to arbitrary bytes, read profiles, callback
schedules, pressure, composition or renderer environments.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightOutcomeBlobSlices --timings
pnpm --config.verify-deps-before-run=false --offline flight outcome-blob-slices-source --mode production -- <stamped-.react-dir>
```

## Outcome Blob callback measurements

[LLP 0158 B36](0158-flight-blob-leaves-mixed-root.explainer.md#b36-check-attachments-and-callbacks-for-the-two-blob-outcomes)
closes the **Attachments and callbacks** cell only for the following
slice of the [B35 profiles](0158-flight-blob-leaves-mixed-root.explainer.md#llp-0158-outcome-blob-iterator-bound). The
root is `{sequence: g}` in the pinned production webpack Node main
path, with no authored ledger use. The single-shot generator yields
one whole native Blob and returns a distinct whole native Blob. Both
have one positive read window, or both have two, followed by done.
Four ordered zero-argument calls are owed. In each run one selected
cell (ordinal 1 or 2) receives the callback program of B36.

### Reproduce

```sh
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks -- --blob-outcomes <new-model-report-dir>
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks-source --mode production -- --blob-outcomes <pinned-.react-dir> <new-source-report-dir>
pnpm --config.verify-deps-before-run=false --offline check --only FlightBlobOutcomeCallbacks \
  --only FlightBlobOutcomeCallbacks.alt --only blob-outcome-callbacks-unserved-reaction
```

The native everystate 0.4.7 batch exhausts safety and weakly fair
completion on each of the twelve word/ordinal pairs, without state
constraints. Both checks yield these generated/distinct counts with
zero states left on the queue.

| Windows | Word | Yield | Return |
| ---: | --- | ---: | ---: |
| 1 | `Y BY R C BU` | 3141/1218 | 1662/685 |
| 1 | `Y R C BY BU` | 2701/1058 | 1662/685 |
| 1 | `Y R C BU BY` | 2261/898 | 1982/805 |
| 2 | `Y BY R C BU` | 3777/1444 | 1970/797 |
| 2 | `Y R C BY BU` | 3337/1284 | 1970/797 |
| 2 | `Y R C BU BY` | 2677/1044 | 2450/977 |

On each window count the controls select the yield when
the return Blob model arrives first, and the return when the yield
Blob model arrives first. Nine faults detect dropping a repeated
registration, reversing the wake, using the other Blob label,
displacing nested delivery, premature or unserved native reaction,
and initializing at the recipe write, a definition, or the other
Blob's model. Four exclusion controls witness the blocked waiting
list, the unparsed recipe past its model dispatch, a reaction after
EOF and a native reaction between the first and later direct
registrations. The shared alternate configuration registers the
unserved-reaction fault with the two-window return.

The five samples per pair attach early, at the selected recipe write,
after the selected model's last definition, in a split registration
program, or after EOF. The source checks the native job boundary with
a microtask fence and compares every selected delivery's result by
reference, including nested and native delivery. It checks both
outcomes' done bits, MIME types and bytes, and checks that the decoded
Blobs are distinct from each other and from the authored Blobs. The
other retained outcome is read only after the traced callback program
for that comparison. Everystate accepts 60 traces with zero hidden
steps and rejects 16 altered traces for early delivery, a missing
repeat, a wrong Blob owner and a reaction inside the wake.

This does not extend the other finite verification cells, prove arbitrary byte
partitions or host scheduling, cover simultaneous observed ordinals
or other callback programs, or transfer to other producer families,
read counts, aliases, failures, development, composition or decoded convergence.
