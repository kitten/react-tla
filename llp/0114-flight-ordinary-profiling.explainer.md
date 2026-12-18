# Ordinary Flight with inline profiling

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development transport and client (Node webpack)

## Intent and status

Turn on the profiler timer and component performance track in the
main-only source profile of [LLP 0113](0113-flight-ordinary-development.explainer.md).
Keep the same authored DAG, warning and host premises, with ledgers,
console replay and split output off. Distinguish **task timing** from
**async-sequence forwarding**. Task timing composes with the ordinary
certificate under the host cut below. Plain native Promises alone do not
justify that cut.

## Behaviour

### B1: Identify both profiling inputs before accounting

Prose-only. The root enters the initial ping list directly, with
`timed = false`. Each distinct strong Promise gets its existing ordinary
result task and inherits its parent's timestamp. The fulfilled fast path
looks up the Promise's async sequence. The normal native reaction looks
up the current async context before installing the fulfilled value and
pinging the task. Neither lookup tests whether the authored Promise
has an own debug field before consulting Node's tracking map.

The webpack Node fork installs the development async hook at module
initialization, separately from the timer flag. It can track Promises
outside a render and link later reactions to their triggers. For the
timing-only theorem fix a host where the lookups at **both** forwarding
sites return null in every compared execution, before selecting a
schedule. One sufficient setup is plain Promises allocated before any
copy of the hook is enabled, with no tracked entry for their IDs and
ordinary Flight reactions whose trigger is the corresponding untracked
Promise and differs from the executing ID at registration. The hook's
early return for an untracked trigger then leaves those reaction IDs
untracked too. This uses the normal Node async-ID and reaction-context
mapping, not a test for whether there is external I/O in the authored
value. Successful ordinary settlement, including settlement after hook
installation, remains allowed. Arbitrary Promise provenance is not
certified.

### B2: Charge task timing and retain framing witnesses

Prose-only. Let P count authored Promise identities. The request queues
one newline time origin on main using the implicit zero header. It
advances only the pending debug-chunk count, so the first reservation
is still the root. A Promise's single successful ping sets its existing
task's `timed` bit. Only that task's successful retry can emit its end
time, before appending its model. The unpinged root does not emit an
end time, and ancillary warning outlines use the debug serializer,
not pinged render tasks. Thus there are at most P inline newline timing
entries carrying finite scalar times. Use ordinary finite host clocks.
Each such entry names that Promise's reserved model ID. Neither clock
reads nor these entries allocate a new ID or serialize a reference.

The split timing outline and split debug-entry wrapper are unreachable.
So are async-sequence I/O IDs and their nested helpers by B1. The
deferred store is absent and the ledger guards are off. No residual
profiling reservation, visible or invisible, remains. Count every
warning reservation at allocation, including failed attempts, as in
LLP 0113. Thus the additive inputs to LLP 0109 are
`D = 2R × (4S + 7)`, `T = 0`, `G = 0`, with R authored record
identities and S the fixed warning stack bound.

The main length bound is the same as LLP 0113, max(H, 3,000,000),
or H in the absence of warnings. Origin and scalar timing add no
length fields. The ordinary later referring models still follow their
empty native definitions on main. There is no ancillary empty length
frame and no second emitted word. Use the existing LLP 0100 field
range premises per word. Pending counts are drain bookkeeping, not
reservation charges.

### B3: Distinguish task attachment from a readiness prerequisite

Prose-only. Origin initializes response timing state. A timing entry
does touch the ordinary destination: the client gets or creates the
pending task slot, attaches a separate debug chunk, and immediately
initializes the scalar-time record. It does not resolve the parent slot
or run the parent's listeners. The time adjustment and optional response
owner metadata are diagnostic writes, not authored fields. On model
initialization the attached entry is already initialized. No diagnostic
reference, handler debt or second endpoint is needed. The ordinary
strong handle still points to the same slot and its value still requires
the ordinary model and its own writes. Profiling can also record the
handle as a performance child, without awaiting it, and the initial
performance flush is gated on replay.

Timing adds no visit to the producer walk, mutates no authored address
and inserts rows without reordering ordinary regular output. With the
same successful host, sink, FIFO, allocation and demand premises as
LLPs 0107 and 0113, the added work is finite. It drains through the
existing queues and attaches synchronously without adding a new service
dependency. The proposed transfer uses the LLP 0112 completed ordinary
observation and its specified renderer reads. This is not equality of timing,
metadata, callback times or service under starvation.

### B4: Record the open branch when Node forwards async sequences

Prose-only. A non-null lookup can visit a graph of awaited and previous
operations, which is not the authored destination DAG. The visitor can
reserve and serialize an I/O descriptor before deciding where to attach
an await, including while visiting a pre-cutoff await. A reservation is
charged even if there is no ordinary reader or the attachment does not
use it. The descriptor can carry the dereferenced Promise as its value.
The serializer can reuse an existing ordinary reference or reserve a
debug Promise, which then owns its own fulfillment, rejection or halt
work. An I/O reservation, nested owner, stack, text or value outline and
any deferred or abandoned reservation must be counted at its own site,
not by counting visible timing entries or result models. In this
main-only profile null deferred storage prevents retained-object IDs,
but it does not prevent the debug Promise reservation. Newline origin,
timing, await, I/O, model, error and halt occurrences are distinct
from text or native-binary length fields. A debug binary reached through
a serialized result needs its own length and, if empty, later main input
proof. The ordinary first-reference witness is not automatically its
witness.

An await entry targets the existing ordinary task ID but can carry a
by-value prerequisite on the I/O descriptor. The client initializes J
descriptors even with console replay off. Pending debug references can
add handler debt when the ordinary model initializes, and debug errors
can affect the parent. The scalar timing argument does not erase those
edges. Showing that a descriptor happens to be queued first is not a
proof that its initialization and transitive prerequisites are ready.
No general numerical bound or noninterference and joint service theorem
is claimed for this branch. [LLP 0118](0118-flight-ordinary-async-diagnostic.explainer.md)
proves a separate one-descriptor main-only case. It needs a uniform host graph and payload
inventory independent of the generated word and a concrete
producer/decoder proof for those dependencies. B5 derives its
visitation premises for one narrow case from stated host facts.

### B5: Derive one value-less forwarded descriptor from host facts

Prose-only. B5 is a conditional positive case of B4 at archived React
revision `f732f2ad70f3`. It
reads committed source with `git show`. It does not use a build, a
probe, a model run or a gate.

**Profile.** Use the B1 profile with main only, replay off, ledgers
off, no tee, no split, a null deferred store and a request that is
not aborting. The selected ordinary task has an existing strong slot
and a scalar result, as required by LLP 0118 B1. Keep the LLP 0113 seed: each task starts with a null
`debugOwner` and `debugStack`, and there are no warnings.

**Host premises.** These are assumptions. B5 does not derive them.

- H1. Exactly one lookup in the compared render is non-null: the
  fulfilled fast path (line 1707) or the reaction (line 1848). Every
  other lookup is null.
- H2. The graph reached through `previous` and `awaited` is finite and
  fits the host stack for the recursive `awaited` visit. Each node not
  made by Flight's own `then` calls (lines 1828 and 1846) was
  initialized with `resolveOwner()` null and `resolveRequest()` null.
- H3. Each node made by Flight's own `then` calls is an await node,
  and `isAwaitInUserspace` is false for its captured stack.
- H4. Neither the authored thenable nor a tracked Promise that the
  visit dereferences has a string `displayName`. Each has null or
  undefined `_debugInfo`.
- H5. If the visit returns an I/O node N, then
  0 ≤ `timeOrigin` < N.end.
- H6. N's filtered stack has F ≤ 1 frames. Among the string fields of
  J (name, environment and frame strings) and of D (environment),
  exactly one occurrence has length 1024 or more. It is in J, and its
  length is at most 1,000,000 UTF-16 units.
- H7. The environment name, the clocks and the stack filter are fixed
  and do not throw. Call sites have the V8 shape, and no foreign
  `Error.prepareStackTrace` is set during a capture of the hook.
- H8. The sink premise of LLP 0118 B3 (continuing capacity through
  the origin and the J prefix in their flushes), complete main
  service and the service premises of LLP 0118 B5.

**Hook nodes.** See lines 65–204 and 272–332 of
`Source packages/react-server/src/ReactFlightServerConfigDebugNode.js:62@f732f2ad70f3`.
By H2 and H3 every Promise node has a null owner, so its stack is
null (line 133). An await node gets the empty-stack marker
only when its trigger is an await with a non-null stack (lines 86–93).
Otherwise its stack is null when the request is null (lines 103–105)
or the userspace test fails (lines 107–113). By H2, H3 and induction
on creation order, every await node has a null stack. The fork in
`promiseResolve` copies that null stack (lines 312–321). An I/O node
has a null `promise` when made (lines 177 and 194) and in its clones
(line 228), and no other hook writes it. By H2 an I/O node has a null
owner, so it gets a private capture (lines 174 and 191). By H7 that
capture is a non-null array (lines 52–118 and 156–172 of
`Source packages/react-server/src/ReactFlightStackConfigV8.js:58@f732f2ad70f3`).

**Visit.** See lines 3079–3358 of
`Source packages/react-server/src/ReactFlightServer.js:3360@f732f2ad70f3`.
A Promise node is its own match only with an unfiltered own stack or
a string `displayName` (lines 3192–3204). H2 and H4 exclude both.
Line 3186 needs an inner Promise match, which does not occur by
induction. An await node with a null stack takes neither serializing
branch (lines 3265–3279 and 3281–3335), so it passes the I/O node
through. H4 excludes the forwards at lines 3234 and 3346, and at
lines 7404 and 7425 of
`Source packages/react-server/src/ReactFlightServer.js:7394@f732f2ad70f3`.
The request is not aborting, so no branch returns `undefined`. Only
the five hook tags occur, so line 3354 does not throw. The visit
queues nothing. It returns null or an I/O node N. With null the emitter queues nothing, which is the source branch
used by the proposed B1–B3 transfer.

**Emit.** The fallback (lines 3379–3430) calls `serializeIONode` with
N's null `promise`
(`Source packages/react-server/src/ReactFlightServer.js:6436@f732f2ad70f3`).
N is fresh, because nothing else serializes a descriptor in this
render. The value stays undefined, so J has no value field
(line 6385). The owner is null, so there is no owner outline. The
stack is a fresh filtered array
(`Source packages/react-server/src/ReactFlightServer.js:308@f732f2ad70f3`)
and is set on J (line 6377). The seed gives D only `awaited` and the
environment (lines 3388–3406). D writes `awaited` as J's reference,
which line 6514 records
(`Source packages/react-server/src/ReactFlightServer.js:6682@f732f2ad70f3`).
Thus H1–H7 imply the LLP 0118 B1 visitation premises with no
descriptor value: one fresh resolved I/O match, no other serialized
descriptor, no forwarded debug information, and no owner or callsite
stack. B5 derives these. It does not assume them.

**Reservations and wire units.** These counts are exact for B5.

- IDs: three per admitted render. J is reserved at line 6501, before
  its fields are serialized. The stack outline is reserved during J
  (`Source packages/react-server/src/ReactFlightServer.js:7227@f732f2ad70f3`,
  line 7240). The text is reserved at line 4341
  (`Source packages/react-server/src/ReactFlightServer.js:4339@f732f2ad70f3`).
  There is no Promise, binary, owner, deferred, warning or ledger ID.
  With no debug channel, origin, timing and D reserve no ID
  (`Source packages/react-server/src/ReactFlightServer.js:6233@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7498@f732f2ad70f3`).
- Object units: J has a limit of 10 + F (line 6361). It uses one unit
  for its record, one for the stack array (line 6755), one per frame
  tuple and one for the long string (line 7021 of
  `Source packages/react-server/src/ReactFlightServer.js:7026@f732f2ad70f3`).
  The total is 3 + F ≤ 4, so nothing is deferred. The stack is
  outlined (lines 6726–6737), and its tuple uses the path `:0` of that
  outline (line 6725). D uses one unit of its 500.
- Debug queue: one length pair and two newline rows, in this order.
  The text is a length pair: a header `<id>:T<hex byte length>,` and
  a body, with no LF, as two chunks behind the atomic marker
  (`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`).
  Then the stack row and the J row follow, each ended by LF. The text
  comes first whether the long string is J's name or a frame string.
- Debug debt: +4, from J (line 6500), the stack (line 7241) and two
  for the text (lines 4340 and 6590). The drain removes 2 for the pair
  and 1 for each newline row (lines 8119 and 8133).
- Regular queue: zero or one leading timing row, then D, then one
  trailing timing row (lines 3424 and 3429, lines 7524–7560 of
  `Source packages/react-server/src/ReactFlightServer.js:7544@f732f2ad70f3`).
  The leading row occurs only if the task was not timed. Each is a
  newline `D` row with no length field. Regular debt: +1 for D
  (line 3382) and +1 for each timing row (line 7506), so +2 or +3.
- Length fields: exactly one, the text body. H6 keeps the string out
  of the omission at line 7003. The body is at most 3,000,000 bytes,
  three bytes per UTF-16 unit at most. The main length bound is
  max(H, 3,000,000).

The LLP 0109 inputs are those of B2 plus three IDs per admitted
render, with zero added warning and ledger charges. Pending counts
are drain bookkeeping, not ID charges.

**Client and model.** LLP 0118 B2–B5 apply with no descriptor value
and replay off. The by-value prefix is the text and the stack model,
so its size is two. The prefix is private and acyclic. J refers to
the stack and maybe the text. The stack refers to the text only when
the long string is a frame string. No prefix row reads an ordinary
model. The committed `FlightAsyncDiagnostic.alt.cfg` contains this
instance: a forwarded sequence, replay off, an absent result and
`Prefix = 2`. B5 did not run TLC again. That configuration covers
only this prefix size and shape. No committed configuration has
`Prefix = 1` with an absent result, so a case with no long string is
outside B5.

**Not covered.** B5 does not show that Node makes such a graph. Open
host facts are the hook's init order and trigger IDs for native
awaits, the async ID read at the fast path, storage-context
propagation for H2, the executing ID of the reaction at line 1848, and
captures under a foreign `Error.prepareStackTrace`. B5 also does not
cover more than one non-null lookup or descriptor, a descriptor value,
owners, F > 1, zero or several long strings, a string over 1,000,000
units, replay, ledgers, a tee, a split or debug channel, or abort,
halt and failure paths.

## Boundary contract

This is a proposed source correspondence with fixed feature flags and host
inputs. The pin's normal Rollup development build sets `__PROFILE__`
true, not false. The shared timer follows that constant and the
performance track is enabled. Ledgers are independently selected by
`__EXPERIMENTAL__`, which defaults to true absent a release-channel
selection. Neither a development label nor replay off identifies the
LLP 0113 or the B1 timing-only profile. LLP 0113's warning-only theorem
uses profiling off as a source premise. The prior abstract checks and
the fixed-graph runtime observations described in LLP 0095 are separate
evidence, not runs establishing B1 or its service conclusion.

## Sources

- `Source scripts/rollup/build.js:439@f732f2ad70f3` and
  `Source packages/shared/ReactFeatureFlags.js:236@f732f2ad70f3`
  give the development profiling defaults. See the ledger guard at
  `Source packages/shared/ReactFeatureFlags.js:99@f732f2ad70f3`.
- `Source packages/react-server/src/forks/ReactFlightServerConfig.dom-node.js:41@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServerConfigDebugNode.js:62@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServerConfigDebugNode.js:352@f732f2ad70f3`
  give host selection, tracking and the two lookups. See the corresponding
  calls at `Source packages/react-server/src/ReactFlightServer.js:1707@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:1849@f732f2ad70f3`.
- `Source packages/react-server/src/ReactFlightServer.js:924@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7300@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7498@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7794@f732f2ad70f3`
  give origin, timing and queue order.
- `Source packages/react-server/src/ReactFlightServer.js:3277@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3360@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6436@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:1533@f732f2ad70f3`
  give async I/O and nested Promise work.
- `Source packages/react-client/src/ReactFlightClient.js:6026@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5200@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1117@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1219@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5424@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:5845@f732f2ad70f3`
  give metadata dispatch, attachment, initialization and replay gating.

## Invariants

No new checked property. LLP 0109 supplies the abstract allocation,
length and successor invariants.

## Model

No new model. B1–B3 instantiate LLP 0109 without any fresh profiling
reservations and LLP 0112 without any new application prerequisite.
B4 does not instantiate either composition. B5 uses the committed
LLP 0118 alternate configuration for its one instance and did not
run it again.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures. No public schedule restriction or release parity follows.
[LLP 0116](0116-flight-ordinary-replay-profiling.explainer.md) covers scoped
scalar-warning replay with inline timing. Ledgers, split routing, broader
diagnostic inputs, forwarded sequences, and arbitrary lifecycle and service
remain separate obligations.

## Verification and completion

Verify references, pairing and the existing abstract resource checks
on an isolated committed snapshot. These checks do not execute React,
infer Node hook behavior from traces or establish general runtime
correspondence. The prior LLP 0113 evidence manifest SHA-256 is
`c164940003e99928fa94de818743954d702d72f1e52afe845f6a11bcdb21390e`.
For B5, run the reference and pairing checks on the exact committed
archive and seal it with the check logs. The preceding LLP 0126
evidence manifest is verified separately and not bundled. Its
SHA256SUMS digest is
`77fc310f127677152a47fd7eef06665763f615a3568d17e668409d0c635c58a2`.
