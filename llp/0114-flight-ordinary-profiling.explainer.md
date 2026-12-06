# Ordinary Flight with inline profiling

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development transport and client (Q18)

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
dependency. LLP 0112 applies to the completed ordinary observation and
only its certified renderer reads. This is not equality of timing,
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
producer/decoder proof for those dependencies.

## Boundary contract

This is a source theorem with explicitly fixed feature flags and host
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
B4 does not instantiate either composition.

## Rulings

Q62 has no qualified pass. The [decision index](../docs/decisions.md) names the next question
and the counted failures. Q1–Q61 and R-088 are unchanged.
No public schedule restriction or release parity follows. [LLP 0116](0116-flight-ordinary-replay-profiling.explainer.md) covers
scoped scalar-warning replay with inline timing. Ledgers, split routing,
broader diagnostic inputs, forwarded sequences, and arbitrary lifecycle
and service remain separate obligations.

## Verification and completion

Verify references, pairing and the existing abstract resource checks
on an isolated committed snapshot. These checks do not execute React,
infer Node hook behavior from traces or establish general runtime
correspondence. The prior LLP 0113 evidence manifest SHA-256 is
`c164940003e99928fa94de818743954d702d72f1e52afe845f6a11bcdb21390e`.
