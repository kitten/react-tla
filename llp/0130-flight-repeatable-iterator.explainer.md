# Flight repeatable async iterable with two readers

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

At React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, extend the
successful ordinary producer of [LLP 0126](0126-flight-iterator-producer.explainer.md)
and its Blob cases in [LLP 0127](0127-flight-iterator-blob-return.explainer.md)
and [LLP 0128](0128-flight-iterator-blob-yields.explainer.md) to one
repeatable handle and two independent client readers. B1–B5 cover
success; B6–B8 also cover the named ordinary rejecting X family. This is a source
correspondence for one main response, not the byte/iterator product of
[LLP 0129](0129-flight-byte-iterator-product.explainer.md).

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
FIFO and framing proof is unchanged, including the later nonempty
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
storage and allocations. Neither size condition is a Q60 cutoff.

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
designated prefixes. For every admitted completing execution
these prefixes reproduce the same authored sequence and explicit
return, with the same cross-reader identity relation at their
corresponding reference sites. Any serviced extras are
done/undefined. Compare neither numeric IDs nor the timing of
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
and the error loop still uses the captured destination. This proof does
not cover such a stop with E queued and a regular suffix remaining.

Every empty length definition has its referring model as a later nonempty
successor, and every empty direct item has at least E. Apply LLP 0100 to
the whole ordered word under stable full FIFO delivery, including a cut
just after an empty length field's comma. E dispatch needs its own newline,
not EOF. Thus complete receipt dispatches X, root, the n item blocks and
E in that order for every admitted partition. End on the server is neither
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

Q18 fixes the binding, not the observation membership. Q52–Q54 and the
round-trip rulings do not permit erasing a reject-versus-fulfill
difference between schedules. Q61 and R-088 address history retained by
the renderer, not history made visible by the decoder's returned handle.
Q62 neither justifies equating frontiers nor authorizes incomplete
coverage. Q63 includes all serviced consumer `next()` outcomes in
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

Induct over arbitrary finite prefixes, with no small-checker cutoffs:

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
   listeners. This intermediate invariant holds inside callbacks,
   not just once E returns.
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

Consequently, at every serviced site k the observation is the bound
item (k≤n), the retained reason (t≤k≤F), or done/undefined (k>F).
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
callback step. The arbitrary-finite claim uses B9, not extrapolation
from the profiles.

The primary, asymmetric alternate and zero-item profiles externalize
item and per-reader call bounds. The early and late controls negate
reachability of the two completed observations from B8, respectively
at latch counts (3,0) and (0,0). Both negations must fail, with
A's third outcome rejected and fulfilled, respectively. The separate
nested control reaches B's third demand into the pending third cell
during a terminal listener, followed by B observing that same cell's
rejection. Closed growth must break storage and a distinct surplus
reason must break the observation invariant. These expected failures
are fidelity and sensitivity checks, not a convergence assertion on
the pin.

### B11: A fixed-ordinal defense has a schedule-independent observation

Prose-only. Specify a different abstract machine, not a patch or a
claim about the pin. Give each reader a logical invocation ordinal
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
identity relations. This is equality of the entire Q63 observation,
including any surplus and any late service. Different call domains
are different observations, not made equal by dropping unmatched
sites. The proof does not compare prefixes with outstanding service,
trace order, timing, resource use or termination of arbitrary
consumer programs. Nor does it infer equality under reentrant input,
throwing or non-returning listeners, a different producer word or
payload outcome, or other grammar and failure families. It uses no
source premise beyond the stipulated fixed input and normal service
of this abstract rule. It does not show that the pin implements the
rule, that React should adopt it, or that the rest of Q62 is discharged.

## Boundary contract

The correspondence maps one successful or ordinarily rejecting producer enumeration to
one retained slot sequence, with two independent client
projections. Complete receipt closes the writer-input universe
for that sequence but neither implies observation nor needs EOF. The error
latch additionally fixes a demand-dependent shared rejection frontier.
There is no client-to-producer demand edge.

## Sources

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

## Invariants

One producer enumeration and one assignment per designated ordinal.
Readers choose their own ordinal without changing the other reader's
cursor or the stored assignment. Every stored ordinal has a single
result cell, and each observed prefix is local to its reader.

## Model

B9–B10 model only abstract pinned slot service. B11 is a separate
paper assessment. Other failures and cancellation,
resource exhaustion, out-of-range reservations, arbitrary iterables
and unrelated grammar, and the renderer boundary remain outside this
proof. This does not establish general INV-WIRE.

## Rulings

Q1–Q63 and R-088 are unchanged. Q63 retains the serviced surplus outcome
in completed decoded equality. [Q64](../docs/decisions.md) classifies the
audited pair as a pinned React bug and allow-lists only its gate failure.
See the [local draft and seals](../docs/support/react-bug-q64-draft.md).
Q62 has no qualified pass. The [decision index](../docs/decisions.md) names the next question
and the counted failures.

## Verification and completion

The B6–B8 audit is at `611ff304f94876e3c34baeb3b531fc3b7190278b`.
The [coverage record](../docs/support/flight-wire-coverage-matrix.md#q63-rejecting-repeatable-iterable)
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
