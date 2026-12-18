# Flight repeatable async iterable with two readers

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

At React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, extend the
successful ordinary producer of [LLP 0126](0126-flight-iterator-producer.explainer.md)
and its Blob cases in [LLP 0127](0127-flight-iterator-blob-return.explainer.md)
and [LLP 0128](0128-flight-iterator-blob-yields.explainer.md) to one
repeatable handle and two independent client readers. B1–B5 cover
success; B6–B8 also cover the named ordinary rejecting X family. This is a source
correspondence for one main response, not the byte/iterator product of
[LLP 0129](0129-flight-byte-iterator-product.explainer.md). B12 and B13
transfer the successful case without Blob leaves to development builds.
B14 explains the proposed transfer to arbitrary positive reader counts,
with one reader as a separate claim. B15 adds zero readers. B16 adds
valid singly held Dates in the item trees and record returns of one
`X` as the only root field, with any finite number of readers, in
production, and B17 transfers them to the development classes of B14
and B15. LLP 0157 B18 uses B16 and B17 for `X` fields in mixed
roots.

## Behaviour

### B1: Choose the single-enumeration X family

Prose-only. Take LLP 0126 B1's fresh ordinary root with one own
`sequence` field, but put a fresh plain async iterable there. Its
only protocol method is a stable own `Symbol.asyncIterator` data
property whose function returns a fresh native async generator,
distinct from the iterable. No other protocol, hook or alias
exposes either object. The one generator chosen by this walk has
fixed finite successful yields and a successful return, possibly
undefined, independent of flush, receipt and client calls. There is
no external enumeration or producer operation. Keep LLP 0126's
ordinary value, freshness, stability, profile and host premises,
with LLPs 0127 and 0128's optional fresh Blob leaves and reader
premises. In particular the nonprofiling production main response
has ledgers off and is retained and non-partial. Exclude failure,
cancellation, user mutation and reentry into work or parser dispatch.
On the client take two distinct calls to the decoded iterable's
factory and no other factory calls. Each resulting reader uses
no-argument next calls and may subscribe to more than one outstanding
result. The calls, subscriptions and observation can be staggered.
Returning listeners may issue further demand.

### B2: Preserve the producer certificate, changing only the start tag

Prose-only. The unkeyed ordinary root task walks the single field
once. That walk reaches the async-fragment branch before an
ordinary record traversal of the iterable, calls its method once,
and hands the iterable and selected generator to the same
serializer used by LLP 0126. Object inequality selects uppercase
X. The serializer reserves one handle task, queues its start,
asks the selected generator for the first next result, and
returns the by-value handle marker. The root model queues in
that same synchronous walk, before the first native Promise
progress reaction can run. Starting the first next call inside
the walk does not make the root wait for a result. Queuing the
root model does not imply its receipt or observation.

In each successful yield reaction, the task emits the direct
text/binary item or the ordinary model-item block before requesting
the next result of that same generator. The first done reaction
makes no further request. It queues empty C for undefined or
outlines the non-undefined return at a fresh ordinary ID and queues
C with that outline's marker. A Blob's input model is independent
of the item or return occurrence, with the initiating block before
the input block. In particular C need not wait for its Blob
input. There are exactly n+1 producer next calls for n yields, even
with two readers and even if neither reader ever calls next.

The change from x to X costs the same start unit. Neither new
reader nor any call allocates a server task, wire ID or output unit.
The maximum ID, charge/debit count, successful allocation and
length-field conditions are exactly LLP 0128 B3, setting the Blob
counts to zero in LLP 0126's ordinary case. The ordinary regular
FIFO and framing argument is unchanged, including the later nonempty
successor for every empty length frame. Full stable FIFO delivery
dispatches X before the root lookup and before all same-ID items
and C. Auxiliary definitions install before first lookup. An input
model that is read early instead resolves the pending chunk in
place. Use the finite acyclic writer graph of LLP 0128 B4,
including any return-outline edges. The byte-side producer, BYOB
state and product accounting of LLP 0129 are not needed.

### B3: One slot array, two cursors

Prose-only. X dispatch passes false to startAsyncIterable, so
resolveStream stores the iterable rather than invoking its
factory to store an iterator. This creates one buffer, one write
index and one closed latch per handle. Each factory call creates
a distinct iterator with its own read index initially zero, even
if the call occurs after local C. Invoking the factory does not
read a slot. The resulting iterator's own async-iterator method
returns itself and does not reset its index. Neither factory
creation nor next contacts the producer.

Use zero-based physical indices and one-based invocation ordinals
per reader. Before C, after i item assignments and dA, dB calls
by A and B, the write index is i, the read indices are dA and dB,
and the shared length is max(i, dA, dB), not i plus a reservation
per call. Slots below i have their designated own assignment.
All other slots are pending reservations. An item fills the next
reserved chunk in place or appends its chunk at the boundary,
then increments the write index. A call selects its own next
index, appending one pending chunk only at the open boundary,
then increments just its own read index. A second reader arriving
at a reserved index takes that very chunk, without another
reservation. The equations follow by induction from the empty
state, counting a reader not yet created as having made no calls.

Require n+1 <= 2^32-1 for the designated prefix including the
terminal. Independently require L+1 <= 2^32-1 on every open
demand append at shared length L, for the combined history
including returning listeners. This permits one reader to reuse
the other's growth and charges only actual growth, but bounding
the authored list or wire fields does not bound arbitrarily far
early surplus demand. Also require successful representable
storage and allocations. Neither size condition is a cutoff.

At C latch closed before assigning the terminal at t = n+1.
Fill or append at index t-1 as for an item, marking done true.
Stop's empty payload becomes the undefined recipe. The remaining
reserved suffix, if any, is filled in place with done/undefined,
without any dependency on the terminal value. After close the
length is max(t, dA, dB) using the counts just before the latch.
Any subsequent call below that boundary reads a stored slot,
including surplus originally reserved by the other reader. At
the boundary a call gets a new initialized done/undefined
ReactPromise and result object without allocating any buffer slot
or advancing that reader's index. Thus this path is nonallocating
only with respect to backing storage. Count those calls by
invocation ordinal, not by the stopped index. The extra result
comes from the surplus slot or the fast path, never from t.

These are boundary equations, not an atomicity assumption.
A listener woken by a fill of an existing slot receives it only
after its own next advanced its cursor. A nested call by either
reader sees its own cursor and the current array. While open it
can extend the suffix subject to the same bound. After the
latch it cannot grow the array, but can select a not-yet-filled
surplus slot and subscribe. It can also invoke the fast path.
It cannot change the write index or replace the filling slot.
The close loop advances its own index before resolving each
surplus entry and reaches every reserved entry with returning
listeners. In particular a nested read on the other reader can
select the very slot being filled if it has not yet read it.

### B4: Share initialization and identity, not demand or observation

Prose-only. Lift [LLP 0110](0110-flight-iterator-service.explainer.md)'s
assignment and writer-readiness induction once per shared ordinal,
then project demand and observation separately for each reader.
For any designated ordinal that both readers select, they
receive the identical chunk object, whether it was reserved,
appended resolved or appended initialized. Selection has no
cursor-dependent effect on that chunk's recipe. A direct fill
stores one value. A model fill resolves the chunk in place,
and late subscription sees the retained recipe or answer.
Initialization and any blocked continuations belong to that
one chunk. Listeners on both readers' uses of it receive the
one stored result, including the same decoded object references
at corresponding visible sites. The same holds at t, even for a
late Blob writer. It does not follow that distinct ordinals share
objects, that the client preserves cross-response identity, or
that a fast-path extra has any shared result identity. The
concrete stored result wrapper also is shared, but the value
comparison needs only done, projected data and visible reference
identity. For extras compare reads of done and value, not own-field presence
or result-wrapper identity. A stored undefined recipe need not give
the same own fields as the fast path.

A slot needs its own complete occurrence and certified writer
closure for readiness. Calling next alone neither initializes a
lazy model nor subscribes. With subscription, a missing Blob
input can block one slot without preventing another ready slot
from settling. Receipt of C assigns t but does not grant its
missing writer. Either reader can observe a higher ordinal or
an extra before an earlier unsettled result. An indexed prefix
through t for a given reader requires observation of every
designated ordinal on that reader, not just seeing done, seeing
the other reader's result, or finding the shared slots ready.

### B5: Complete with service independently of EOF

Prose-only. Early demand after root observation may reserve
slots before the relevant item or C dispatch. Staggered demand
can select a mixture of assigned slots and pending reservations.
Both may occur with pending writer inputs. With full receipt
without EOF, all required IDs, recipes and definitions are present
and the finite writer graph discharges under successful service.
With normal transport EOF after full receipt, the non-partial
response-close sweep does not discard those retained entries,
and error routing to the installed iterable controller is inert
after its C latch. The internal result slots are not missing
wire IDs. First root observation, a new reader, a first
subscription or a resumed reader may therefore all be serviced
after EOF. EOF does not dispatch frames, assign C, produce its
return, advance a read index or observe a result. Server end is
only a producer/write milestone and does not imply receipt.

Under eventual successful generator, Blob read and retry,
write/drain, full stable FIFO delivery and writer initialization
service, require root observation and each reader's own demand,
subscription and observation through t to obtain both full
designated prefixes. The proposed comparison requires those prefixes to reproduce the
authored sequence and explicit return and retain the cross-reader
identity relation at corresponding sites. Serviced extras would be
compared as done/undefined. Compare neither numeric IDs nor the timing of
assignments, wakes or observations. No assumption that every
abstract interleaving is reachable, or that every execution
supplies that service, is needed. [LLP 0141](0141-flight-observation-service.explainer.md)
B11 states the premises under which a subscription is observed.

### B6: Ordinary rejecting X has one same-handle terminal

Prose-only. Name the family **Ordinary Rejecting X**. Use B1's root,
iterable, single native async generator, two client factories and production
profile, with LLP 0126 B1's ordinary yield trees (no Blob leaves). Fix
any finite list of successful yields, including none, followed by one
ordinary application throw from the generator body. Fix the reason and a
successful, non-reentrant error reporter with a stable string digest
(or no digest, normalized to the empty string). Keep all other authoring,
representability and successful-service premises. Use an accepting Node
writable with no capacity stop during regular submission in the flush
that sees E. For example, the fixed family can use a writable that
accepts every write without backpressure. Earlier flushes may stop and
resume. This is a premise for the producer certificate below, not a
restriction on public schedule legality. This is a rejected native
next promise, not a failed item walk, failed writer, abort or fatal request.

B2's start, root and each yield block follow unchanged. There are exactly
n+1 native next calls. The last promise takes the serializer's error branch
while the handle task is pending. It removes the cache abort listener and
calls erroredTask on that very task. The task becomes errored and leaves the
abortable set, and the production E row contains only the digest at the
handle ID. The completion and flush hooks run, and native generator throw
is attempted with both outcomes ignored. The generator has already exited;
this is neither another next nor another terminal. There is no C, return
outline, error outline or additional ID. The terminal uses the pending unit
reserved at handle creation, not a second terminal charge.

Use LLP 0126 B3's counts with R=0, D counting only ordinary yield-model
definitions and J the direct items. The maximum allocated ID is 1+D and
charges and debits total 3+n+J+2D. The same signed field bounds and host
allocation premises apply; the E payload is newline framed, with JSON
escaping the digest. The only nonempty output classes are regular and error.
The regular queue has X, root and the yield blocks in order. All are queued
before E. Each flush submits and removes a regular prefix, keeping length
pairs contiguous. Before E is queued there is no error to submit. In the
flush that sees E, the capacity premise ensures that the remaining regular
suffix is submitted before the error loop, which debits and submits E.
Node staging preserves that order and completeWriting submits the final
staged suffix. If E itself stops capacity, resume service is still needed
to end a detached destination. Under successful write, buffered flush and
drain/resume service the finite debt reaches zero and the destination can
end normally despite the local application error.

The order of the two loops alone would not prove this certificate under
arbitrary capacity stops. The regular loop can break and leave a suffix,
and the error loop still uses the captured destination. This argument does
not cover such a stop with E queued and a regular suffix remaining.

Every empty length definition has its referring model as a later nonempty
successor, and every empty direct item has at least E. Apply LLP 0100 to
the whole ordered word under stable full FIFO delivery, including a cut
just after an empty length field's comma. E dispatch needs its own newline,
not EOF. The proposed framing transfer requires complete receipt to dispatch
X, root, the item blocks and E in that order. LLP 0277 checks the
three exact complete words; transfer to the general family remains open. End on the server is neither
receipt nor readiness. Normal EOF may follow complete receipt but is not
needed for it.

### B7: Local error freezes a shared rejection frontier

Prose-only. E dispatch finds the already initialized X chunk at that ID.
It constructs one production Error with the fixed digest and routes it
to the installed controller, not to the root or to a new chunk at the
handle ID. X itself stays readable and still supplies factories. The
controller starts error handling with write index n, after every item
assignment, even if no item has been initialized by a subscriber.

Let t=n+1. At the error latch let dA and dB count invocations so far,
including any calls from returning listeners before the latch. B3 gives
pre-latch length max(n,dA,dB). The controller closes first and appends a
pending terminal only if the write index is at the boundary. The exact
post-latch shared length and rejection frontier is
F=max(t,dA,dB). Its loop advances the write index before rejecting each
slot from zero-based index n through F-1, using the same Error reference
for all. Those suffix slots were pending reservations or the just-appended
terminal, so this sets and retains the rejection in each cell before
notifying its listeners. Closed reads cannot grow storage, even in a
returning rejection listener. Such a listener can select a pending slot
the loop has not yet reached, but that slot still gets the same rejection.
With returning listeners the loop reaches F. This does not assume that the
entire suffix rejects atomically.

For either cursor, invocation ordinal k from 1 through n selects its
retained item, t through F selects the shared rejected cell at index k-1,
and every invocation beyond F takes the fresh done/undefined fast path
without index movement. A reader can get a rejected extra on a call made
after E if the other reader reserved that ordinal before E. A pre-E
extra necessarily reserved or reused an open slot and therefore rejects
under service. The error does not touch indices below n. Direct values,
uninitialized item recipes and their definitions, initialized values and
earlier result cells all remain available. Both readers selecting the
same item get its one result and corresponding decoded references, and
both selecting any rejected index get the same stored reason. None of
these guarantees relies on equality of read indices or settlement order.

After full receipt all ordinary writer inputs are present and the finite
LLP 0126 B4 dependency graph without the return branch gives successful
item initialization under service. Normal non-partial EOF does not replace
retained input entries or internal result cells; any close-sweep call to
the installed controller returns at its already closed latch. Root
observation, either factory, demand, subscription and result observation
can be late, even after EOF. Neither full receipt nor EOF pays that
consumer service debt. Each reader obtains its designated prefix only
when it observes its own n items and rejection at t. A rejection or a
done result seen first is not evidence of earlier observations.

### B8: Extra-call service is schedule-sensitive, not an identity loss

Prose-only. Fix one ordinary scalar yield and the same throw and digest.
Allow A three no-argument invocations and B two, with independent
subscriptions and returning listeners. In one schedule deliver X and root,
let A make its three calls, then deliver the remaining item and E. B may
make both calls after E. The frontier is 3 and A's third call rejects.
In a second schedule deliver the same entire word before either reader's
calls. The frontier is 2 and A's third call reads done true and value
undefined. These are FIFO cuts of the same production word. The first
cut allows demand while the rest of the word is still owed, and the
second allows late demand on a retained handle. Both prefixes can be
observed in full in both schedules and all the stated calls can be
serviced; no outcome or call count needs to change. This is a source
derivation, not an execution witness. It compares rejection to
fulfillment, not just own fields, wrapper identity or timing.

The schedule-independent decoded projection established here is the retained root and
handle, the authored items and the first terminal at t, including the
same within-response reference relations at corresponding designated
sites. The consumer call history is a separate projection that also
records serviced extras. It need not agree, and the retained frontier
can make that difference observable by future calls even when both
compared readers have completed their designated prefixes. Excluding
settlement time from the comparison does not exclude this distinction.

Node webpack fixes the binding, not the observation membership. the identity and content projections and the
round-trip rulings do not permit erasing a reject-versus-fulfill
difference between schedules. Decoded convergence and R-088 address history retained by
the renderer, not history made visible by the decoder's returned handle.
All-order coverage neither justifies equating frontiers nor authorizes incomplete
coverage. Post-rejection service includes all serviced consumer `next()` outcomes in
completed decoded equality, including calls beyond each reader’s first
rejection and late calls into retained slots. Thus the two legal
schedules disagree. Equality of the designated prefix and terminal is
only a local result, not equality of the completed decoded model.

### B9: The pinned state machine preserves the receipt frontier

TLA tree/l4/flight-wire/FlightRejectingX.tla#Storage.
TLA tree/l4/flight-wire/FlightRejectingX.tla#Observations.

Write n for the fixed item count, t for n+1, w for the number of item
assignments before E, dᵣ for reader r's invocation count, and cᵣ for
its actual slot cursor. Keys are one-based. Treat the decoded authored
items and their reference graph as fixed tokens, not as a second decode.
A result cell allocated for a key is never replaced. Initializing it
changes its state, not its identity. A fresh done cell has the invocation
site (reader, ordinal) as its key in a separate namespace.

The proposed prefix induction uses these cases. The source explanation supplies no cutoff:

1. Initially every count is zero and no cell or observation exists.
   Open demand takes the next cᵣ key, allocating a pending cell only
   at the boundary, and increments only that reader. An assignment
   writes the next w key, allocating only at the boundary and never
   overwriting an earlier assignment. Thus cᵣ=dᵣ and the dense cell
   length is max(w,dA,dB). For a synchronous item callback use the
   logical assignment count, which includes the current cell after
   it is written even if the source write index increments on return.
   Nested demand can only read or append, not initiate another input
   dispatch under the FIFO non-reentrant input premise.
2. E is delivered after all n assignments. The latch closes before
   callbacks, adds t if it is missing, and fixes the length
   F=max(t,dA,dB) using counts at that instant. At every successive
   rejection step, the assigned item prefix is intact, the visited
   suffix is rejected with the same retained reason, and the rest
   of the suffix is still pending. The source advances its write
   index and stores the reason in the selected cell before calling
   listeners. The proposed correspondence tracks that intermediate invariant inside callbacks as well as after E returns.
3. At closed demand, if cᵣ<F, the call selects cᵣ+1 and advances cᵣ.
   Otherwise it returns a fresh done/undefined cell without moving
   the cursor or extending storage. Thus cᵣ=min(dᵣ,F), independently
   of the other reader or whether the rejection loop has returned.
   The first dᵣ invocation sites bind to their matching ordinal up
   to F and to their fresh cells thereafter. A returning listener
   can demand or subscribe again, including selecting a still-pending
   surplus while E is between two cells. Such demand cannot change
   F, which reason is installed, or which cells the loop still owes.
   With finite nested calls and returning listeners, each iteration
   finishes and the remaining suffix length strictly decreases.
4. Item service initializes its own retained cell when its ordinary
   prerequisites and service are supplied. Subscribing or observing
   does not change a binding or a settled value. An observation
   records a read of the selected ready cell once for that invocation,
   not a grant based on receipt or an implication about another call.
   Later EOF is silent on this storage, so late subscriptions and
   late readers use the same induction. Complete receipt with
   normal service discharges all finitely many owed observations,
   but neither receipt nor EOF alone implies even one observation.

The proposed observation law assigns the bound item (k≤n), the retained reason (t≤k≤F), or done/undefined (k>F) to each serviced site k.
This includes every serviced extra, not just each designated prefix.
Readiness, order of callbacks and the act of returning do not identify
different observation sites with one another.

### B10: The bounded check preserves the disagreement

TLA tree/l4/flight-wire/FlightRejectingX.tla#ExcludeWitness.

The abstract checker starts with one combined X/root availability
step and has separate receipt, item readiness, subscription, effect
entry and return, and normal EOF. It models a single observation
listener per call, not ECMAScript callback machinery. Its effect stack
allows nested demand and nested delivery. It permits interleavings of
ready effects without claiming all those timings are concrete React
traces. Receipt cannot reenter an active effect, and suffix advancement
waits for subscribed effects of the current cell to return. Completion
for a witness requires EOF, an empty effect stack and an observation
for every invocation. The checker checks safety and reachability, not
liveness, byte framing, payload decoding or a simulation of every
callback step. B9 explains the proposed extension to arbitrary finite prefixes. The bounded profiles do not establish that extension.

The primary, asymmetric alternate and zero-item profiles use item
and per-reader call bounds `(n, A, B) = (1, 3, 2)`, `(2, 1, 4)`
and `(0, 3, 1)`. All three disable the `ExcludeWitness` guard.
The standalone run enables it separately for each witness. The early and late controls negate
reachability of the two completed observations from B8, respectively
at latch counts (3,0) and (0,0). Both negations must fail, with
A's third outcome rejected and fulfilled with done/undefined,
respectively. The separate
nested control reaches B's third demand into the pending third cell
during a terminal listener, followed by B observing that same cell's
rejection. Closed growth must break storage and a distinct surplus
reason must break the observation invariant. These expected failures
are fidelity and sensitivity checks, not a convergence assertion on
the pin.

### B11: A fixed-ordinal defense has a schedule-independent observation

Prose-only. The fixed-ordinal machine is a proposal. The B10 checks and
archived B8 replay use the receipt-time frontier. The proposed machine
gives each reader a logical invocation ordinal
that advances even on late done. Give each ordinal one canonical
cell, irrespective of which reader creates it or when. Keep normal
item assignment, readiness, result identities and decoded aliases for
keys 1 through n. Fix t=n+1 at the terminal. Retain one decoded reason
for t only. All k>t fulfill with {done: true, value: undefined}.
Use one canonical result wrapper per surplus ordinal to make alias
relations independent of whether either reader reserved it before
receipt. Distinct ordinals have distinct wrappers. These keys can be
allocated lazily, including after receipt. Fresh wrappers on just the
late path would not in general preserve identity across cuts.

Before the terminal is known, unresolved reservations stay pending.
At the latch, install the t and surplus classification before running
effects. Existing reserved suffix cells become eligible for service
with their classified result. New post-latch calls obtain or allocate
the same canonical cell and use that same classification. A reservation
and a settlement need not be atomic together. Make a cell's assigned
status and result available before invoking its listeners, and install
it at most once. Keep classification and canonical lookup after EOF.
This is a semantic storage rule for the finite histories considered
here, not a bounded-space data structure proposal.

For any finite demand profile, induct on arbitrary steps. Demand
selects the reader's next ordinal and creates at most one cell at its
key. It cannot change a previous binding. Item assignment cannot
change a key or a prior assignment. The latch fixes the classification
from n and the reason, with no demand-count input. Settlement chooses
only the classified outcome, whether a cell was reserved, created
during a returning effect or created later. Subscription, delivery,
return and EOF cannot change the classification or an observed
result. Under full input and normal service every invoked site's
observation eventually exists: item prerequisites finish, the terminal
is classified, and all finitely many owed effects can return. There
is no premise about the relative order in which those effects run.

Compare two such completed schedules for the same authored prefix,
decoded reference graph and reason, and the same reader-indexed call
sites. Map root and handle to their counterparts, the canonical
result cells and wrappers by ordinal, and the retained reason and
item references by the fixed decoded graph, not by cross-response
JavaScript object identity. At each serviced site both schedules
therefore return the same classified outcome and preserve the same
identity relations. This is equality of the entire post-rejection service observation,
including any surplus and any late service. Different call domains
are different observations, not made equal by dropping unmatched
sites. The argument does not compare prefixes with outstanding service,
trace order, timing, resource use or termination of arbitrary
consumer programs. Nor does it infer equality under reentrant input,
throwing or non-returning listeners, a different producer word or
payload outcome, or other grammar and failure families. It uses no
source premise beyond the stipulated fixed input and normal service
of this abstract rule. It does not show that the pin implements the
rule, that React should adopt it, or that the rest of all-order coverage is discharged.

### B12: Development inputs `SXD`

Prose-only. B12 is a conditional development source explanation at the pin
for the successful inputs `SXD` below. It reads committed source with
`git show`. It uses no build, probe, model or gate, and it adds no
runtime evidence. It does not establish coverage for the default Rollup `NODE_DEV`
bundle of the pin. B13 gives a separate explanation for that bundle.

**Inputs.** An input of `SXD` is a successful input of B1 with these
restrictions and additions:

1. **No Blob leaf.** The yields and the return are outcomes of LLP 0126
   B1, with no Blob leaf of LLPs 0127–0128. The return `r` is not an
   array.
2. **Profile.** The matching development builds of the webpack Node
   server and client in the conditional profile of
   [LLP 0126](0126-flight-iterator-producer.explainer.md) B5 item 1:
   profiling and ledgers off, its fixed server and client options, the
   host premises of LLP 0113 B1 and the stack bound `S`.
3. **DN, AH and MS** of LLP 0126 B5 items 2–4. DN also covers the
   method function of the iterable `I` and every job of the generator.
4. **DX: no debug field on the iterable.** `I` is an ordinary object
   with no own `_debugInfo` property. With default intrinsics,
   `Object.prototype` gives none. B1 does not state this, because the
   production path never reads that key.
5. **Default intrinsics** of LLP 0126 B5. So a native async generator,
   a decoded plain record and a client result object `{done, value}`
   inherit no `_debugInfo` and no `then`.

The two readers of B1, their calls, the storage premises of B3 and the
service premises of B5 stay.

**Server.**

1. **Walk.** The walk of `sequence` makes only the `__proto__` key
   check (line 4744 of
   `Source packages/react-server/src/ReactFlightServer.js:4732@f732f2ad70f3`).
   It reaches the async branch at
   `Source packages/react-server/src/ReactFlightServer.js:5185@f732f2ad70f3`
   before the development plain-object checks at lines 5213–5243. So
   `I` makes no capture. The root task has a null key path, so
   `Source packages/react-server/src/ReactFlightServer.js:2735@f732f2ad70f3`
   makes no fragment and calls the method once (line 2778), in both
   modes.
2. **The one added read.** In development, `serializeAsyncIterable`
   reads `_debugInfo` of its iterable argument (lines 2019–2024 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   For `X` that argument is `I`, not the generator. This is the only
   development step that an `X` field adds to LLP 0126 B6. By DX the
   read gives `undefined` and runs no authored code, so nothing is
   forwarded. The start tag is `X` (line 2029) in both modes.
3. **Steps.** Each later step calls `next()` through line 70 of
   `Source packages/react-server/src/ReactFlightCallUserSpace.js:60@f732f2ad70f3`,
   which runs `iterator.next().then(progress, error)` as production
   does. LLP 0126 B6 items 1, 3 and 4 hold unchanged: the task fields,
   no Promise forwarding and no read of the state of the hook, and the
   item and return walks.
4. **Captures, IDs and debt.** `P` counts the authored record
   identities in the root, in the model items and in a non-undefined
   `r`, as in LLP 0126 B6. `I` and the generator are not records of
   that count (item 1). So there are at most `2P` captures, and
   `Δ = 2P × (4S + 7)`. The ordinary charge is `A = 1 + R + D` of
   LLP 0126 B3, which B2 keeps for `X`. The readers and their calls
   allocate no server task, ID or unit (B2). So the main word is the
   merge of LLP 0126 B6, and the IDs, lengths, successors, debt and
   close of LLP 0126 B7 hold.

**Client.**

1. **Handle.** The `X` row calls `startAsyncIterable` with `false`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`).
   So the chunk value is the client iterable, and the client does not
   call its factory. The start row makes a new initialized stream
   chunk (lines 3915–3921 of
   `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`),
   which adds one to the pending count
   (`Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`).
   After the IO-start timer, the start row and each model item row at
   `s` add one entry
   (`Source packages/react-client/src/ReactFlightClient.js:3699@f732f2ad70f3`).
   The value has an async-iterator method, so
   `Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3`
   puts the entry on `_debugInfo` of the decoded iterable. The first
   entry defines that property as non-enumerable, non-configurable and
   writable. Whether it exists, and its length, depend on the schedule.
   A direct item row enqueues before any debug call (lines 3771–3777
   and 3797–3803 of
   `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`).
   This is the handle fact of LLP 0126 B8, with the iterable in place
   of the iterator.
2. **Readers.** Each factory call makes an iterator with
   `Source packages/react-client/src/ReactFlightClient.js:4082@f732f2ad70f3`.
   That iterator is not a chunk value, so no debug call writes to it.
   It has the production fields only. A reserved cell comes from
   `createPendingChunk` (line 565 of
   `Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`),
   which adds one to the pending count once per cell, whichever reader
   reserves it. A model fill or a close-loop fill releases it (line 1027
   of `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   A direct fill does not. A fast-path extra after the latch is an
   initialized chunk that is not counted (lines 4207–4215 of
   `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`).
   Each chunk, extras included, has the development fields of
   `Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`.
3. **Other values.** A cell value is a result object. It is not an
   array and has no async-iterator method. So `addAsyncInfo`, the move
   of `Source packages/react-client/src/ReactFlightClient.js:675@f732f2ad70f3`
   and the transfer of referenced entries
   (`Source packages/react-client/src/ReactFlightClient.js:2622@f732f2ad70f3`)
   write only fields of chunks. The entries of chunk 0 stay on that
   chunk, because `R` is a record. A definition value is a string or a
   binary view. The outline `u` holds `r`, which is not an array. So
   no decoded item, return or record gets a `_debugInfo` property, and
   the eager root of LLP 0126 B8 gives the production value.
4. **Development `then`.** After the production initialization,
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`
   makes a fresh native wrapper Promise and attaches the passed
   callbacks to it (line 363). In their place it keeps two closures
   over the wrapper (lines 351–362), and only these closures go to the
   listener list of the chunk. The resolve closure sets `_debugInfo` of
   the wrapper to the array of the chunk and calls the native resolve
   function of the wrapper. That resolves the wrapper with the stored
   chunk value: the shared result object of a cell, the fresh
   `{done: true, value: undefined}` of a fast-path extra, or `R`. None
   has `then` (item 5 of the inputs). So under MS each passed resolve
   callback gets exactly one call, in a later job, with that same
   object. The listeners of both readers on one designated cell thus get
   the one stored result object, as in B4. No listener runs inside a row
   step, an item fill or the close loop. So each listener call of
   `next()` or of the factory comes at a step boundary of the
   controller. This is a case of the B3 equations. The close loop calls
   only resolve closures of wrappers, which return, so it reaches every
   reserved entry. `trackUsedThenable` writes nothing to these chunks,
   because each has an array `_debugInfo` (LLP 0126 B8).
5. **Retention and close.** The pending count is at least one from
   `getRoot` to C. Chunk 0 counts until the root row. The stream counts
   from the start row, which comes first, until `stopStream` (lines
   4245–4252 of
   `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
   Reserved cells only add to the count. So every regular row through C
   is processed with a strong reference to the response. After C, main
   carries only diagnostic rows and EOF (LLP 0126 B6 and B7). They have
   no reader. If the response was collected, the data entry drops them
   and `close` returns early
   (`Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`).
   Otherwise
   `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`
   runs. Its development branch acts only on a debug channel, and
   `SXD` has none. The sweep of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
   does not visit the reserved cells, which are in the buffer, not in
   the chunk map. Its call to the installed controller returns at the
   closed latch, as in B5.
6. **Late service.** Service after C or EOF reads no weak reference. A
   closed controller does not reach `createPendingChunk` (line 4208). A
   fast-path extra reads no response. A resolved cell initializes with
   the response that its reason holds strongly (line 1033 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`
   and line 1342 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   With no debug row, the development initialization of
   `Source packages/react-client/src/ReactFlightClient.js:1117@f732f2ad70f3`
   does nothing. So root observation, a new reader, a first
   subscription and a resumed reader can be serviced after EOF, as in
   B5.

**Result.** Under these premises B2–B5 hold for `SXD`: the word of B2
merged with the diagnostic rows by LLP 0126 B6, every byte partition,
installation, one slot array with two cursors (B3), shared identity at
designated ordinals (B4) and completion under service, independent of
EOF (B5). The bounds are those of LLP 0126 B7 with `A` of B2. No
decoded authored value differs from production. The differences are
the debug fields of chunks, the wrappers and the `_debugInfo` property
of the decoded iterable. They are outside the authored projection of
B5, which holds, with each serviced extra done with `undefined`. B12
makes no ruling on whether a comparison includes them.

### B13: `SXD-P`, the default development bundle with profiling on

Prose-only. B13 is a positive source explanation at the pin for the
successful inputs `SXD-P` below. It reads the unpatched source with
`git show`. It uses no build, probe, model or gate.

**Inputs.** An input of `SXD-P` is an input of `SXD` (B12) with LLP
0126 B9 items 1–6 in place of B12 input item 2: the unpatched Rollup
`NODE_DEV` bundles of the webpack Node server and client, the options
of that item 2 with no `startTime` option, DN for every job from the
creation of the request to the client close, AH, MS, `S` and finite
clocks. The ledger premise of LLP 0126 B9 item 3 is the execution
premise of [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md)
B12 for `k = 1`, applied also to the method function of `I`
([LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B1 item 6). DX, the absence of Blob leaves and a return that is not an
array stay.

**Source explanation.** Take the steps of LLP 0126 B9 for this input.

- **Time origin `N`.** The constructor queues `N` before the root task.
  `SXD-P` has no client reference and no hint, and the ledger queue
  stays empty. So `N` is the first row on main.
- **No timing `D` row.** The tasks are the root task, the stream task
  and at most one return outline. Each is made with `timed` false. The
  stream task is made at lines 2006–2017 of
  `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`
  and is never retried. No step reaches `pingTask`, `deferTask`, a
  thenable path, the Blob path, a component render, an error or an
  abort. `forwardDebugInfo` at line 2022 needs `_debugInfo` on `I`,
  which DX excludes. The other call sites are those of LLP 0126 B9. The
  readers touch no server state (B2). So no timing row is queued and no
  regular unit is added.
- **No forwarding.** No thenable forwarder runs, so no async-sequence
  lookup is evaluated (LLP 0126 B9).
- **Ledgers on.** The flag steps are those of LLP 0126 B9 and the three
  added steps of an `X` field in LLP 0157 B8: the method call, the
  dedupe entries of `I` and the start tag `X`. LLP 0157 B12 applies
  them to one `X` as the only root field. They are the same code in
  development. The two development reads of LLP 0126 B9 hold: the
  `$$typeof` test of the debug serializer is false, and a warning runs
  with `currentRequest` set.
- **Word, order and close.** These are the merge, order and close of
  B12 server item 4, with `N` first. `N` adds one debug unit, and close
  waits for it.
- **Client.** The `N` row only sets the time origin. Each chunk, every
  cell and fast-path extra included, gets an own `_children` array, and
  a reference parse pushes to the `_children` of the initializing chunk
  (LLP 0126 B9). When the pending count falls to zero, which a fill of
  a reserved cell can also cause, `releasePendingChunk` sets the 100 ms
  initial-render timer (lines 588–591 of
  `Source packages/react-client/src/ReactFlightClient.js:578@f732f2ad70f3`),
  and a new reserved cell clears it (lines 557–560 of
  `Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`).
  The flush returns at its replay gate. These writes touch chunks and
  the response, not decoded values. The timer can only extend the
  retention of B12. The rest of the client is that of B12.
- **Bounds.** The bounds of B12, with one more debug unit for `N`. `N`
  and the absent timing rows reserve no ID.

**Result.** Under these premises B2–B5 hold for `SXD-P`, with the main
word of B12 and `N` first, and the authored projection of B5 holds. The
client metadata of B12 and the bookkeeping above are outside that
projection. B13 makes no ruling on whether a comparison includes them.

**Limits of B12 and B13.** Each names its first missing fact where it
is known.

- **Array returns.** The `_debugInfo` property that the move defines on
  a decoded array `r` (LLP 0126 B8). No ruling.
- **Blob leaves.** B12 and B13 do not check the development steps of a
  Blob task in an outcome.
- **Ordinary Rejecting X.** B12 and B13 do not check the development
  error path of B6–B8. Surplus-read failure stays a counted FAIL.
- **Other reader counts.** B12 and B13 claim only the two readers of
  B1. B14 covers every finite number `r ≥ 2` of readers and,
  separately, one reader. B15 covers zero readers.
- **Other iterables.** An iterable outside DX: the development read of
  `_debugInfo` can run authored code or forward debug data.
- **Other profiles.** Replay, a debug channel, a `startTime` option,
  the patched build, authored console calls, authored ledger use,
  failure, abort and release builds, as in LLP 0126 B9.
- **Renderer lift.** No LLP 0162 lift to development and no decoded convergence claim.
  `RJ` of LLP 0162 B3 for the development reconciler and React DOM is
  the first missing fact, as in LLP 0126 B8.

### B14: Development readers for any positive count, `SXR`, `SXR-P`, `SXR1` and `SXR1-P`

Prose-only. B14 explains the proposed extension of B12 and B13 from two readers to an arbitrary finite
positive number of readers. It is a positive source explanation at the pin.
It reads committed source with `git show`. It uses no build, probe,
model or gate, and it adds no runtime evidence. No model checks it.

**Production base.** B1 has exactly two readers, so B3–B5 do not give
other counts. The production base of B14 is `MX1` of
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B12. That corollary admits any finite number `r ≥ 0` of readers of one
`X` as the only root field, with no Blob leaf, in the ledger-off
profile of LLP 0134 and in the pinned build with the flag on and no
authored ledger use. Its certified observation is that of LLP 0157 B5.
For `r = 2` and ledgers off, `MX1` is inside B1 (LLP 0157 B12).

**Inputs.**

1. **`SXR`.** An input of `MX1` whose `X` field has a fixed finite
   number `r ≥ 2` of readers, with the call program of LLP 0157 B1
   item 5, and with input items 2–5 of B12: the conditional
   development profile, DN, AH, MS and `S`, DX and default intrinsics.
   The return is not an array.
2. **`SXR-P`.** An input of `SXR` with the profile of B13: LLP 0126 B9
   items 1–6, with the execution premise of LLP 0156 B12 for `k = 1`
   applied also to the method function of `I` (LLP 0157 B1 item 6).
3. **`SXR1` and `SXR1-P`.** The same as items 1 and 2, with exactly
   `r = 1`. These classes are separate claims below.

`r = 0` is in `MX1` but not in B14. B15 covers it. `SXR` and `SXR1`
do not establish coverage for the default bundle of the pin. `SXR-P` and `SXR1-P`
are. With `r = 2`, `SXR` is inside `SXD` and `SXR-P` is inside
`SXD-P`.

**Server.** Server items 1–4 of B12 and the steps of B13 hold as they
are. No step reads a reader. The readers and their calls allocate no
server task, ID or unit (LLP 0157 B3). So the word, `N` in `SXR-P`,
the IDs, the debt and the close are those of B12 and B13. The
diagnostic bounds also do not change. `P`, the stack bound `S`,
`Δ = 2P × (4S + 7)` and the debug units of B13 come only from the
server walk. No timing `D` row is queued and nothing is forwarded, for
any `r`.

**Client.** Client items 1, 3 and 5 of B12 and the client step of B13
hold as they are. Items 2, 4 and 6 are derived again here for `r`
readers.

1. **Private cursor.** Each factory call runs line 4200 of
   `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`
   in a new closure. So each reader has its own `nextReadIndex`,
   initially `0`. Only that reader's `next()` reads or writes it. The
   buffer, the latch and the write index are variables of the one
   `startAsyncIterable` call (lines 4102–4104 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   All readers share them. The new iterator comes from
   `Source packages/react-client/src/ReactFlightClient.js:4082@f732f2ad70f3`.
   It is not a chunk value, so no debug call writes to it.
2. **Shared cells, one retain each.** A call appends only when its own
   index equals the buffer length, and then only through
   `createPendingChunk` (lines 4207 and 4216 of
   `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
   Otherwise it returns the cell that is there (line 4219) and adds no
   retain. So each reserved cell adds one to the pending count once
   (`Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`),
   whichever of the `r` readers reserves it. A model fill or a
   close-loop fill releases it once (line 1027 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   A direct fill and a fast-path extra do not change the count. So
   the number of retains is at most the buffer length, not a count per
   reader.
3. **Native wrapper closures.** Each `then` call of any reader makes
   its own wrapper (line 351 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   The chunk keeps only the closure of that wrapper (line 379), or
   calls it at once if the chunk is initialized (line 369). The passed
   callback is attached to the wrapper (line 363), so it runs in a
   later job. A wake calls each closure in list order
   (`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
   The closure writes `_debugInfo` of its wrapper, resolves the
   wrapper and returns. So with any number of listeners from any
   number of readers, no function of the program runs inside a row
   step, a fill, a wake or the close loop. Every factory call and
   every `next()` call comes at a step boundary. There the open lemma
   of LLP 0157 B4 holds with its pending clause, and the wake
   transient of LLP 0157 B4 does not occur for program calls. The
   close loop reaches every reserved cell.
4. **Observed partition per reader.** The stored value of a cell, a
   fast-path extra or `R` has no `then` (B12 input item 5). So each
   passed resolve callback of reader `ρ` gets exactly one call, with
   the stored object. Each reader observes the production outcome at
   each of its sites. The alias partition that each reader observes,
   and the shared cells across readers at designated ordinals, are
   those of the outcome law and relations 1–3 of LLP 0157 B5.
5. **Guards.** `r` and each count of calls are finite (LLP 0157 B1
   item 5). The bounds of LLP 0157 B4 apply: `t ≤ 2^32 - 1` and
   `L + 1 ≤ 2^32 - 1` at every append before the latch. `L` is the
   largest cursor or the write index, not the sum of the cursors. So
   each index that a reader selects is an array index below `L`, and
   each reservation is a new array index. Neither bound is a cutoff argument
   cutoff.
6. **Late service.** A new reader after `C` or EOF reads only the
   shared variables of item 1. A call below the fixed length reads a
   stored cell, and a call at it takes the fast path. A closed
   controller does not reach `createPendingChunk` (line 4208). A
   resolved cell initializes with the response that its reason holds
   strongly, as in B12 client item 6. So root observation, a new
   reader, a first subscription and a resumed reader of any of the
   `r` readers can be serviced after EOF.

**Result for `SXR` and `SXR-P`.** Under these premises LLP 0157
B2–B7 hold for `SXR`, and B2–B8 for `SXR-P`, through LLP 0157 B12, with
the main word of B12 (`N` first in `SXR-P`), the bounds of B12 and the
debt of B13. No ID, debt unit, row, capture or debug entry depends on
`r`. The certified observation of LLP 0157 B5 holds. The client
metadata of B12 and the bookkeeping of B13 are outside it. B14 makes
no ruling on whether a comparison includes them.

**One reader, `SXR1` and `SXR1-P`.** LLP 0157 B12 admits `r = 1`, so
the production base exists. Client items 1–6 do not use `r ≥ 2`. With
one reader, that reader reserves every reserved cell. Relations 1 and
3 of LLP 0157 B5 have no second reader, and no retained read after
`C` occurs (LLP 0157 B5). The development transfer does not need
them. These cases explain the proposed transfer for `SXR1` and `SXR1-P`. These inputs
are not inside B1, which has two readers.

**Limits.** The limits of B12 and B13 stay, except other reader
counts. `r = 0` is in B15. Blob leaves are outside `MX1`.
Ordinary Rejecting X is not checked, and surplus-read failure stays a counted FAIL.

### B15: Development root with no reader, `SXR0` and `SXR0-P`

Prose-only. B15 extends B14 to an `X` field with no reader. It is a
positive source explanation at the pin. It reads committed source with
`git show`. It uses no build, probe, model or gate, and it adds no
runtime evidence. No model checks it.

**Inputs.** An input of `SXR0` or `SXR0-P` is an input of `SXR` or
`SXR-P` (B14) with exactly `r = 0`. The program makes no call of the
factory of the decoded iterable, so it makes no `next()` call on the
handle. It can observe the root and the handle at any time, also after
`C` or EOF. It can read the own members of the handle, but it does not
call the factory. The other items of B14 stay: the production base
`MX1`, DX, default intrinsics, no Blob leaf, a return that is not an
array, and the profile of B12 or of B13.

`MX1` of LLP 0157 B12 admits `r = 0`, so the production base exists.
With no reader, LLP 0157 B4 gives `L = w` before the latch and
`LC = t`. `SXR0` does not establish coverage for the default bundle of the pin.
`SXR0-P` is.

**Server.** Server items 1–4 of B12 and the steps of B13 hold as they
are. No step reads a reader. The method of `I` is still called once in
the root walk (line 2778 of
`Source packages/react-server/src/ReactFlightServer.js:2735@f732f2ad70f3`), and the generator still gets exactly
`n + 1` calls (B2). The stream task still reads `_debugInfo` of `I`
(lines 2019–2024 of
`Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`), so DX is still necessary. The word,
`N` in `SXR0-P`, the IDs, `Δ`, the debt and the close are those of B14
for every `r`.

**Client.**

1. **No factory call.** The client calls the factory of an iterable
   only at line 4228 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`, and only when `iterator` is true,
   that is for `x`. The `X` row passes `false`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`). Other client code reads the
   `Symbol.asyncIterator` member of a decoded value only in `typeof`
   tests (line 687 of
   `Source packages/react-client/src/ReactFlightClient.js:675@f732f2ad70f3`, line 3676 of
   `Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3` and line 5612 of
   `Source packages/react-client/src/ReactFlightClient.js:5556@f732f2ad70f3`). For the decoded iterable these
   tests read the own data property that line 4199 defines, and they
   call nothing. The program calls nothing either. So no iterator of
   `Source packages/react-client/src/ReactFlightClient.js:4082@f732f2ad70f3` is made for this handle, and no
   `nextReadIndex` exists.
2. **No program-reserved cell.** A cell is reserved only at line 4216
   of `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`, inside a `next()` call of a
   factory-made iterator. No such call runs. So `w = L` at every point
   before the latch. Each item takes the append branch of
   `enqueueValue` or `enqueueModel` (lines 4108 and 4137 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`). A text or binary item makes an
   initialized result chunk (lines 960–967 of `ReactFlightClient.js`).
   A model item makes a resolved model chunk whose reason holds the
   response strongly
   (`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`). Neither changes the pending count.
   No cell has a listener, so no fill wakes a listener, and the wake
   transient of LLP 0157 B4 does not occur.
3. **Normal close.** At `C`, `stopStream` subtracts one from the
   pending count before it calls `close` (lines 4245–4252 of
   `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`). `close` sets the latch and, because
   `w = L`, appends the terminal as a resolved model chunk (line 4158).
   It increments `w` to `t`. The loop at line 4176 makes no iteration,
   because `w = L = t`. So `LC = t`, the buffer holds exactly `t` cells,
   and no close-loop fill or release runs for this handle. The input is
   successful, so `error` is not reached.
4. **Retained cells, no decoded outcome.** No call returns a cell, so
   no `then` and no read reaches one. A resolved model cell is parsed
   only by such a read
   (`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`). So the items and the return are
   never decoded on the client. The outline of a non-undefined return
   is a resolved chunk in the chunk map with no retain (line 928 of
   `ReactFlightClient.js`,
   `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`), and no parse reads it. The buffer
   keeps the `t` cells while the controller or the iterable is
   reachable. The close sweep does not visit the buffer, and its call
   to the controller returns at the closed latch (B12 client item 5).
5. **Debug writes and retention.** Client items 1, 3 and 5 of B12 hold.
   The entries of the handle go to `_debugInfo` of the decoded iterable
   (`Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3`). This decoded handle metadata
   stays on the iterable, and it depends on the schedule. The pending
   count is at least one from `getRoot` to `C`, from chunk 0 and the
   stream. No reserved cell adds to it. At `C` the count can fall to
   zero in `stopStream`, which drops the strong reference and sets no
   timer.
6. **Callbacks and late service.** The program calls `then` only on
   the root. Client item 4 of B12 applies to it: one call in a later
   job with `R`, which has no `then`. Root observation and handle
   observation after `C` or EOF read the initialized chunk 0 and the
   handle. They read no weak reference and no cell.
7. **`SXR0-P` bookkeeping.** The client step of B13 holds. The handle
   has no reserved cell, so it calls `releasePendingChunk` for no cell,
   and no cell of it clears or sets the initial-render timer. These
   writes touch chunks and the response, not decoded values.

**Liveness, agreement and reachability.** These are separate claims.

1. **Liveness.** The only program obligation is root observation.
   Under its service (B5, LLP 0157 B6) the root settles with `R`, which
   holds the handle. No call on the handle exists, so the handle has
   no open obligation. Under producer and transport service every row
   reaches the controller and `C` latches it. That is a fact about the
   controller, not an obligation of the program.
2. **Agreement.** The proposed comparison pairs completed schedules on the certified observation of LLP 0157 B5. With `r = 0` it is the root and the
   handle, with the alias partition of the named allocations. The
   outcome law and relations 1–3 of LLP 0157 B5 are vacuous. The
   `_debugInfo` of the handle, the retained cells and the client
   bookkeeping are outside it.
3. **Reachability.** B15 claims no concrete run beyond the cited source
   steps. No program site reaches a cell of this handle, so B15 makes
   no claim on its outcomes. A program that calls the factory is in
   `SXR1` or `SXR` (B14), not in B15.

**Result.** The proposed transfer through LLP 0157 B12 concerns LLP 0157 B2–B7 for `SXR0` and B2–B8 for `SXR0-P`. The main word is that of B12
(`N` first in `SXR0-P`), with the bounds of B12 and the debt of B13.
No ID, debt unit, row, capture or debug entry depends on `r`. B15 makes
no ruling on whether a comparison includes the client metadata.

An input of `SXR1` whose one reader makes no `next()` call differs from
an input of `SXR0` only by that factory call. That call reads no cell
and writes no shared variable (B14 client item 1). B15 does not use
this. It derives the client steps above from the source.

**Limits.** The limits of B12 and B13 stay, except other reader
counts. Blob leaves are outside `MX1`. Ordinary Rejecting X is not
checked, and surplus-read failure stays a counted FAIL.

### B16: Valid Dates in the outcomes of one `X`, `MX1T` and `MX1T0`

Prose-only. B16 extends
[LLP 0126](0126-flight-iterator-producer.explainer.md) B10 from one
single-shot field to one `X` as the only root field. It is a positive
source explanation at the pin for every finite number of items,
nodes, Dates, readers and calls. It reads committed source with
`git show`. It uses no build, probe, model or gate, and no model checks
it.

**Production base.** `MX1` of
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
B12: one `X` field with any finite number `r ≥ 0` of readers and the
call program of LLP 0157 B1 item 5, no Blob leaf, in the ledger-off
profile of LLP 0134 and in the pinned build with the flag on and no
authored ledger use (LLP 0157 B1 item 6).

**Inputs.** An input of `MX1T` is an input of `MX1` with `r ≥ 1` and
with valid native Dates added to the outcomes of its generator `g`
under input items 1–3 of LLP 0126 B10, read with `g` in place of the
generator of LLP 0126 B1:

1. **Placement.** Each Date is the value of an own field of a record,
   or the element at an own index of a dense array, and that record or
   array is a node of the tree of a model item of `g`, or of the tree
   of the return `ρ0` of `g` when `ρ0` is a record that is not an
   array. No Date is a whole item, the whole return, the root `R` or
   its field, a node of an array return, a Map key or value or a Set
   member.
2. **Date premises.** The premises of LLP 0159 B26, as LLP 0126 B10
   input item 2 states them. Each Date is held by its one slot only and
   is disjoint from `R`, the iterable `I`, `g`, every other Date and
   every other node of every outcome. So shared and invalid Dates are
   not in `MX1T`.
3. **Base.** With each Date replaced by `null` at its own slot, the
   input is an input of `MX1` with the same `r` and the same call
   program. DS of LLP 0159 B26 is needed only for a claim that compares
   the bytes of the Date text.

An input of `MX1T0` is such an input with `r = 0`. It is a separate
claim below. `ρ0` names the return here, because `r` is the reader
count.

**Server.** LLP 0157 B2 shows that the walk of the field calls the
method of `I` once and passes `I` and `g` to the serializer of
single-shot fields, which compares the two objects only to choose the
start tag
(`Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
Each later step of the stream task, the item emission and the return
outline is the code of LLP 0126 B2. So server items 1–6 of LLP 0126
B10 hold as they are, with `I` in place of the generator as the handle
key:

1. Each Date of an item is converted once, by the `resolveModel` walk
   of the model row of that item, to a `$D` marker before the
   long-text test.
2. The task-root pass of the return outline `u` reads no field, and
   the row walk of `u` converts each Date of `ρ0` once.
3. `D`, `A`, the pending units, the length fields and the branches do
   not change. No Date gets an ID, a task, a row, a dedupe or path
   entry or a ledger reference. The keys of the dedupe map are those of
   LLP 0157 B12 item 1: `R`, `I` and the objects of the return tree.
4. The authored slot keeps its Date.
5. With the flag on, the steps are those of LLP 0126 B10 item 5 and
   the three steps of an `X` field in LLP 0157 B8. A Date adds none.
6. The word is that of LLP 0157 B12 item 2. A Date changes only the
   text of the model row of its holder.

The readers and their calls touch no server state (LLP 0157 B3). So
these facts do not depend on `r`, also for `r = 0`.

**Client: one parse per chunk.** The `X` row installs the controller
of LLP 0157 B4
(`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
An item model row at `s` fills or appends a cell with the text
`{"done":false,"value":` and the row and `}`. `C` fills or appends the
terminal cell with `{"done":true,"value":` and the reference to `u`
(`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`).
A resolved cell or the chunk `u` is parsed only by
`initializeModelChunk`
(`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
Each call site that this input reaches runs it only when the status is
`RESOLVED_MODEL`: the `then` of a chunk (line 335 of
`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`),
the eager parse of a fill with listeners (line 1038 of
`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`)
and `getOutlinedModel` (line 2697 of
`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
Before it parses, `initializeModelChunk` calls
`beginChunkInitialization` (line 1344 of `ReactFlightClient.js`), and
that function sets the status to `BLOCKED` (line 1211, in lines
1201–1227 of that source). The only write of
`RESOLVED_MODEL` to an existing chunk is in `resolveModelChunk`, and it
runs only on a pending chunk (lines 1019–1031 of that same source). So
each cell and `u` is parsed at most once. A blocked cell later settles
with the value of that one parse, in place (LLP 0130 B4). The close
sweep does not parse a resolved chunk
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).

**Client: the Dates of one chunk.** The parse of a cell or of `u`
revives each `$D` marker at its own key or index, by case `D`, which
returns `new Date(Date.parse(value.slice(2)))`
(`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`),
as in LLP 0126 B10 client item 2. Each such step allocates a new Date.
So the one parse of a chunk gives exactly one client Date per Date slot
of its outcome, and the Dates of two different slots are different
objects. The terminal cell reaches `ρ0` through the default case of
`parseModelString` (line 3370 of `ReactFlightClient.js`), which calls
`getOutlinedModel` with `createModel`. For the key `value`,
`createModel` returns the model itself
(`Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`).
So the terminal cell holds the one decoded `ρ0` of `u`. By LLP 0157
B2 the only dedupe hit of the handle is its return outline root at its
own ID, so the reference in `C` is the only wire reference to `u`, and
no other parse reads `u`. A Date is not a
chunk value, and no reference targets, writes or traverses a Date
(LLP 0159 B26, "Revival and induction").

**The Date identity partition.** Take as Date sites the triples
`(ρ, k, p)`, where reader `ρ` makes call `k ≤ t` and `p` is the path
of a Date slot in the outcome of ordinal `k`. Its **authored Date** is
the Date at `p` in item `k` of `g` for `k ≤ n`, and in `ρ0` for
`k = t`. Its **client Date** is the value at `p` in the outcome that
the call settles with. The proposed Date correspondence uses the LLP 0157 B4 site law to associate call `k ≤ t` with cell `k - 1`. The cases below explain that correspondence:

1. **Same designated cell across readers.** Two sites `(ρ, k, p)` and
   `(ρ', k, p)` with `ρ ≠ ρ'` have the same authored Date. The proposed comparison identifies both calls with the same designated cell, using the correspondence described in LLP 0157 B5 relation 1.
   The identity target is one parse and one stored result per shared cell (LLP 0130 B4), with the same client Date at both sites. Extending that target to readers made or served after `C` or EOF would use retained cells and the closed-controller lookup below `LC` (LLP 0157 B4 closed lemma, LLP 0130 B5). At `k = t` the target is one decoded `ρ0` shared across the readers.
2. **Distinct cells or slots.** Two sites with different `k`, or with
   the same `k` and different `p`, have different authored Dates,
   because each Date is singly held and disjoint from the others (input
   item 2). Different `k` give different cells, each parsed once, and
   the terminal cell reads `u` only once. Different `p` in one outcome
   are different `new Date` steps of one parse. These cases explain the proposed distinctness of the client Dates at these sites, including their distinctness from other decoded nodes and the authored Date. Equal epochs are not an
   alias test.
3. **One reader.** One reader never repeats a site (LLP 0157 B5
   relation 2), so it sees each client Date once.
4. **No Date past `t`.** A reserved surplus cell parses its done JSON,
   and a fast-path chunk holds `{done: true, value: undefined}`
   (LLP 0157 B5). Neither holds a Date. So relation 3 of LLP 0157 B5
   adds no Date site, and its schedule dependence does not touch a
   Date.

The source cases explain the proposed preservation of the authored Date alias relation at client sites across completed schedules. General preservation remains open. It is not
assumed from the alias partition of LLP 0157 B5, which names the
allocations of LLP 0126 B1 and adds no Date, and LLP 0159 B26 adds no
identity observation. B16 makes no ruling on whether the certified
observation includes this relation. The candidate B7 comparison would be independent of whether the relation is included if the proposed schedule correspondence is established.

**Epoch and observation.** By the language facts of LLP 0159 B26 each
client Date has the authored time value `t` of its Date, with no DS.
The observation of LLP 0157 B5 is extended at each Date site by a
native Date of the client realm with that time value, at the same own
key or index. Key order, presence and sizes are those of the base.

**Result for `MX1T`.** The proposed transfer of B2–B8 of LLP 0157 concerns
`MX1T` through LLP 0157 B12, in both ledger profiles, with the Date
steps of LLP 0126 B10, the outcome law and relations 1–3 of LLP 0157
B5, the observation extended by Date kind and epoch, and the Date
identity partition above.

**Zero readers, `MX1T0`.** The server facts above hold for `r = 0`.
On the client no factory call is made, so no cell is reserved or
returned, no cell is parsed and `u` is not parsed. B15 client items
1–4 derive this for development. The steps they use to place, close
and retain cells are not development branches (lines 4096–4231 and
6074 of `ReactFlightClient.js`, with the parse and the resolved chunk
of `u` at lines 988, 1337 and 3738). The only factory call of the
client is at line 4228, for `x`, and the other reads that B15 client
item 1 names are `typeof` tests that call nothing. So the cell facts
of these items hold in production too. Their statements on the pending
count do not. That count exists only in development:
`retainPendingChunk`, `releasePendingChunk` and the subtraction in
`stopStream` act only under `__DEV__` (lines 553, 579 and 4245 of
`ReactFlightClient.js`). So production has no pending count, and B16
uses no statement on it for `MX1T0`.
So no client Date is allocated for any Date of `g`. B16 makes no claim
on client Dates for `MX1T0`, and it does not count a Date that no
reader reaches as observed. For `MX1T0`, B2–B8 of LLP 0157 hold through
LLP 0157 B12 with the Date steps of the server only, and the
agreement is on the root and the handle, as in B15.

**Limits.** Each names its first missing fact where it is known.

- **Mixed roots.** Not attempted here.
  [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
  B18 gives these Dates in the mixed roots `MXT`, `MXFT`, `MXZT` and
  their `-P` classes, with B16 and B17 as local lemmas for each `X`
  handle and
  [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B35 for
  the restated LLP 0156 B10 item 3 and B2. LLP 0157 B19 adds the root
  Blob fields, Dates and symbols of LLP 0157 B17 beside these Dates, in
  development only. LLP 0157 B20 adds, in production, the ordinary part
  of `MX` and the root Blob fields of LLP 0159 B1 over it (`MXET` and
  `MXRET`), with `k ≥ 2`. LLP 0157 B21 joins this section, in
  production, with a nonempty ordinary part beside the one `X` field
  and no root Blob field (`MXE1T` and `MXE1T0`). LLP 0157 B22 joins it,
  in production, with the root Blob fields of LLP 0159 B1, beside such
  an ordinary part (`MXRE1T` and `MXRE1T0`) or over `MX1` of LLP 0157
  B12 (`MX1RT` and `MX1RT0`).
- **Other placements and families.** A Date as a whole item or the
  whole return, a Date in an array return, in a Map or a Set, shared
  and invalid Dates, Blob leaves, Ordinary Rejecting `X`, other
  iterables, hints, failure, abort, malformed input and the renderer
  lift of [LLP 0162](0162-flight-final-tree-lift.explainer.md) stay
  open, as in LLP 0126 B10 and LLP 0157 B10.
  [LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) B18 adds,
  in production, Blob leaves beside these Dates for one `X` field as
  the only root field, in the yields, in a record return that is not an
  array, or in both (`MB1XYT`, `MB1XUT`, `MB1XYUT` and their
  zero-reader classes). A Blob as the whole return stays open.

### B17: Development inputs with Dates, `SXRT`, `SXR1T`, `SXR0T` and their `-P` classes

Prose-only. B17 transfers B16 to the development classes of B14 and
B15. It reads committed source with `git show`. It uses no build,
probe, model or gate, and it adds no runtime evidence. No model checks
it.

**Inputs.**

1. **`SXRT` and `SXRT-P`.** An input of `SXR` or `SXR-P` (B14), with
   `r ≥ 2`, and with the Dates of B16 input items 1–3. So it is an
   input of `MX1T` with the development profile of B12 or B13, DX,
   default intrinsics and a return that is not an array.
2. **`SXR1T` and `SXR1T-P`.** The same with exactly `r = 1`, from
   `SXR1` or `SXR1-P` (B14). These are separate claims.
3. **`SXR0T` and `SXR0T-P`.** The same with exactly `r = 0`, from
   `SXR0` or `SXR0-P` (B15). So each is an input of `MX1T0`. These are
   separate claims.

The classes without `-P` are conditional and do not establish coverage for the
default bundle of the pin. The `-P` classes are.

**Server.** The development steps that a Date meets are those of
LLP 0126 B11 server items 1–4: the conversion warning of `resolveModel`
does not fire at a Date slot, because the value there is a Date
(lines 3584–3590 of
`Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`).
The Date reaches no record check and makes no capture. The development
loop of `renderFragment` writes nothing for a Date element. `P`, `Δ`
and the bounds do not change. A Date adds no W row, debug unit or
diagnostic ID. In a `-P` class a Date makes no task, ping, thenable or
forwarding call, so no timing `D` row is queued and `N` stays first on
main. These steps are steps of the item and return walks, which an
`X` field shares with a single-shot field (B16 server). The one
development step that an `X` field adds, the read of `_debugInfo` of
`I` (B12 server item 2), reads no outcome. So the server results of
B14 and B15 hold for these inputs, with the Date steps of B16.

**Client.** Case `D` has no development branch. The revival of a Date
makes no `getOutlinedModel` call, so it makes no transfer of debug
entries, no `_receivedDebugInfo` write and in a `-P` class no
`_children` push (LLP 0126 B11 client). The chunk values of this input
are the root `R`, the decoded iterable, the result objects of the
cells, the fast-path results and the return `ρ0` at `u`. No Date is a
chunk value (B16 input item 1). B12 client items 1, 3 and 4 write
`_debugInfo` only to chunks, to wrappers and to the decoded
iterable. So no decoded
Date gets `_debugInfo` or another own property. The development `then`
resolves each wrapper with the stored chunk value (B12 client item 4,
B14 client item 4). The proposed listener correspondence takes the cell’s stored result object as the common result for all its readers, including the client Dates. The
late service of B12 client item 6 and B14 client item 6 parses a
retained cell once, with no debug row. A Date adds no chunk, no
pending unit and no retain, so the pending count, the retention and
the timer of B13 do not change.

**Result.** The proposed transfer of the B14 correspondence concerns `SXRT`,
`SXRT-P`, `SXR1T` and `SXR1T-P`, with the Date steps, the observation
and the Date identity partition of B16. In the one-reader comparison, item 1 of that partition has no second reader, and the proposed transfer uses items 2–4. The zero-reader comparison for `SXR0T` and `SXR0T-P` uses B15 and the server Date steps of B16, with no client Date as in `MX1T0`. The observation target matches decoded authored values to production. The client metadata of B12 and the
bookkeeping of B13 are outside the observation, with no ruling.

**Limits.** The limits of B12–B16 stay. A two-reader input of B1 with
Dates is an input of `SXRT` with `r = 2`. B17 does not restate
`SXD` and `SXD-P` separately.

<a id="b18"></a>
### B18: Read the reserved and surplus positions through two cursors

TLA tree/l4/flight-wire/TraceRejectionCuts.tla#ReaderCells

For [LLP 0136 B8](0136-flight-rejecting-x-flush.explainer.md#b8)
subscribe to A's first three calls for the one-item word and four
otherwise. Start after root, before E or after EOF. Wait for EOF
and those answers. Then issue one more call than that count on B,
followed by one additional call on A. Check the two cursors are
distinct. Compare the returned cell identities by ordinal and
subscribe again to every saved result. Stored cells remain shared
across cursors. New fast-path done results are separate.

For the one-item word, A3 is rejected when reserved before E and
done on post-EOF demand. B3 observes the same outcome. This extended
program leaves the original surplus-read failure comparison unchanged.

## Boundary contract

The correspondence maps one successful or ordinarily rejecting producer enumeration to
one retained slot sequence, with two independent client
projections. Complete receipt closes the writer-input universe
for that sequence but neither implies observation nor needs EOF. The error
latch additionally fixes a demand-dependent shared rejection frontier.
There is no client-to-producer demand edge. In development, B12 and B13
keep this correspondence for `SXD` and `SXD-P` only. B14 keeps the
certified observation of LLP 0157 B5 for `SXR`, `SXR-P`, `SXR1` and
`SXR1-P` only, and B15 for `SXR0` and `SXR0-P` only. B16 and B17 add
the Date steps and the Date identity partition of B16 for `MX1T` and
its development classes, and the server Date steps only for zero
readers.

## Sources

- OBSERVED B18, `Source packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`.
- OBSERVED B18, `Source packages/react-client/src/ReactFlightClient.js:4201@bd1b10d8245d`.

- Producer method selection and root walk use LLP 0126 B2 and
  `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`.
  The unkeyed method call and identity test are at lines
  2778–2779 and 1993–2006, with async dispatch at 5185–5190.
- Client dispatch and indexed controller use
  `Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`.
  X dispatch is at 6074–6076, self-iteration at 4077–4093 and
  the result-recipe wrapper at 988–1012 in the same file.
- Retention follows
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`.

- Producer rejection, digest and flush order follow
  `Source packages/react-server/src/ReactFlightServer.js:2088@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7691@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5629@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8191@f732f2ad70f3`.
  The digest callback and normalization are at server lines 5390–5435.
- Error dispatch, routing and indexed rejection follow
  `Source packages/react-client/src/ReactFlightClient.js:6018@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4371@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:865@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`.
  The per-cell error assignment is at lines 917–925.
- Development (B12–B15) and Dates (B16–B17): the citations in those
  sections, read from the committed pin with `git show`.

## Invariants

One producer enumeration and one assignment per designated ordinal.
Readers choose their own ordinal without changing the other reader's
cursor or the stored assignment. Every stored ordinal has a single
result cell, and each observed prefix is local to its reader.

## Model

B9–B10 model only abstract pinned slot service. B11 is a separate
paper assessment. No model checks B12–B17. Other failures and cancellation,
resource exhaustion, out-of-range reservations, arbitrary iterables
and unrelated grammar, and the renderer boundary remain outside this
analysis. This does not establish general INV-WIRE.

## Rulings

[R-105](0090-flight.explainer.md#r-105) records the exact successful and archived rejecting bounds. The extensions described here remain open outside that checked scope.

Post-rejection service retains the serviced surplus outcome in completed decoded equality.
Surplus-read failure classifies the audited pair as a pinned React bug
and allow-lists only its gate failure. See [the paired observations](#b8). B12–B17 make no ruling and leave
Earlier assumptions, R-087 and R-088 unchanged. A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight rejection-cuts` checks thirty paired client histories. Splitting a reserved cell and rejecting a late surplus call violate `ReaderCells`. These are R-129 observations.

The B6–B8 audit is at `611ff304f94876e3c34baeb3b531fc3b7190278b`.
The [coverage record](0093-flight-wire.explainer.md#post-rejection-service-rejecting-repeatable-iterable)
identifies its verified seal and the remaining obligations.

The original audit sealed exact committed inputs and outputs, the scoped pinned source
and the static LLP reference and pairing checks against predecessor
SHA256SUMS digest
`510565379c502ef02b2423681680c8ef11c4c88337ef202699306b78fdb65b12`.
No runtime, wire, boundary or model probe.

The B10 checker gives an unresolved outcome the tagged pair
`<<"pending", "none">>`, like every other outcome. tla-ts compares
tuples element by element and stops at the first difference, so it
compares only the string tags. A bare string compared with a tuple
stops tla-ts with an exception. The change renames one value that no
observation holds. Java TLC 1.7.4 state counts and control traces are
unchanged.

On a reduced tree, `pnpm check` ran main and alt and the three mutants
in `tree/l4/flight-wire/rejecting-x.mutants.mjs`, one for each checked
property (seal digest
`4c4f909c1da20fcd0367139d97230e9b7ecc8a9278b9c107a5e8b030eb689aa4`).
The mutants make the closed growth control (in alt), the distinct
surplus reason control and the early witness control unconditional.
They violate `Storage`, `Observations` and `ExcludeWitness`. This is
not a whole-tree `pnpm check` result.

Run the standalone B10 model profiles and controls with a new report
directory using `pnpm flight rejecting-x -- "$report_dir"`. This run
includes the zero-item baseline and the three targeted reachability
controls. The wire and application observations in B6–B8 refer to
the archived production pin `f732f2ad70f3`.

B12–B17 are a source explanation only. Run the LLP reference and
pairing checks on the exact committed archive, and seal that archive,
the scoped pinned React source and the check logs. No runtime, wire,
boundary or model probe, build or gate is part of them.
