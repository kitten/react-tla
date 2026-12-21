# One ordinary forwarded Flight async diagnostic

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development client and server (Node webpack, explicit configuration)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

Extend LLPs 0114 and 0116 at `f732f2ad70f3334c7631b4cf7da413b0471521ea`
to one successfully forwarded I/O descriptor attached to one ordinary
strong Promise task. Separate a descriptor's by-value readiness from
settlement of the Promise it describes. This is a conditional source-level
correspondence, not a runtime claim about which sequences Node returns.

## Behaviour

### B1: Select one successful fallback await

Prose-only. Start from LLP 0116, with no warnings, no extra diagnostic
sources, no tee, no ledgers, null deferred storage, one main writable and
one main readable. Keep timer and component performance track on. Compare
the same LLP 0112 admitted ordinary render with the selected lookup null.
The ordinary task has a scalar result and an existing strong slot, and
the comparison ends after all certified renderer reads. Consider replay
on and off independently of the producer choice.

At either successful forwarding site, assume exactly one host lookup
returns a finite sequence whose visitation returns one fresh, resolved
I/O match for the final fallback in `emitAsyncSequence`. All other
lookups are null. All previous/awaited visits finish normally, with no
other serialized descriptors, attached entries, or forwarded debug info.
The accepted match passes the time-origin cut. Task and descriptor owners
and fallback callsite stacks are absent. The descriptor's filtered stack
is null or a fresh stack containing at most one fresh ordinary frame
tuple. At most one of its string fields needs a text outline, and all
strings outside that field are short inline strings. Stack filtering,
clock results, environment and weak dereferences are fixed host inputs
for each admitted profile. Keep descriptor fields and frame metadata
valid for diagnostic initialization, with no callback effects feeding
back into the render. For empty binary writes use a host with the normal
detached-buffer check and a live, stable buffer, so this case generates
no additional writer warning.

Allow no descriptor value, or a live, distinct native Promise that is
debug-only and already fulfilled with a short scalar or a fresh empty
Uint8Array. Require the normal successful debug settlement branch if
serialization subscribes to it. In particular its success reaction must
win against the debug halt job. A native Promise alone does not prove that
ordering or the selected lookup, graph, cutoff or dereference premises.
The claim is conditional on those facts, not an extraction of a Node
hook trace or a prescription for producing one.

### B2: Charge advances independently of emitted values

TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#Reservation
TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#SameEndpointSuffix

The visitor selects the I/O node, not an authored data destination.
On the dedupe miss `serializeIONode` reserves J, serializes its private
fields, queues J, and records its by-value reference. Nested outlines
can queue before J although their IDs were reserved later. Then the
fallback queues the await D against the existing task ID, between scalar
timing entries (the leading entry is conditional). The final scalar
time is emitted before that task's value model. Origin and scalar time
reserve no IDs. Timing and the await D do not publish a task result.

Charge the J reservation once. Charge at most one private stack model
and one definition of its long text, if present. The freshly filtered
tuple is written at an interior stack path, not by a separate outline.
The descriptor starts with at least ten object units, which suffice for
this wrapper, stack, tuple and text without deferral. The await wrapper
reuses J from the debug map and needs no new ID. A live fresh Promise
reserves one more ID even when no result is emitted at that advance.
The debug result model uses that ID, and the empty view adds one separate
binary ID. Neither the Promise reservation nor the descriptor and its
private outlines advance an *ordinary value* publication. Charge these
advances at reservation, including a result still in flight, not when a
row or an application value appears. On this success cut every fresh
reservation eventually has a definition. The bound does not silently
count pending counters as IDs or assume this eventual pairing for other
routes. With null deferred storage there are no retained-object advances,
and ledgers and separate D outlines contribute zero. Outside the cut,
even a pre-cutoff visit can serialize an I/O descriptor without attaching
an await there (LLP 0114). A descriptor count is not an attachment count.

Thus the added LLP 0109 profiling account is at most five IDs per
admitted render (J, stack, text, Promise and binary), with zero added
warning and ledger charges. Use the ordinary bound A plus this account.
The main length bound is max(H, E), with E zero absent length-bearing
diagnostic payloads and otherwise bounded by 3,000,000 bytes for the
one admitted text. The binary has length zero. J, D, origin and the debug
result model use newline framing. No second endpoint contributes input.
Within the debug FIFO, the empty view's paired header/body precede its
referring Promise result model, which is nonempty input on main even
when queued in a later flush than J. Queue draining preserves the
definition-to-result order. The result header suffices even across a cut
after the empty frame header. Ordinary empty frames retain their
independent later ordinary reference witnesses. Use LLPs 0109 and 0100
with these bounds and complete main FIFO service.

### B3: Discharge the by-value dependencies before attachment

TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#DescriptorReady

J is dispatched and its model is eagerly initialized independently of
replay. Origin is already available. The stack outline and its text
are queued in J's FIFO before J. Dispatch installs the text and retains
the stack model. Reading the stack initializes it synchronously using
the installed text. These recipes are acyclic and never read an ordinary
model. Use successful nested serialization with no fallback substitution.
The nonempty text has no empty-frame suffix obligation.

The descriptor's optional value is a strong handle. Decoding it gets
or creates a slot and does not wait for that slot's fulfillment. A
pending handle can add response pending-count work and a replay
subscription, not a descriptor initialization dependency. The result
model, independently, reads the binary by value in the empty-view case.
Its own later header completes that binary first, so that read adds
no unresolved reference. With no view the result is scalar.

On main, J and its by-value definitions are enqueued before D. The
inline debug FIFO is serviced ahead of the regular queue and retains
its unsent suffix on backpressure. The loop can still proceed to
regular output after a debug write reports no capacity. For this source explanation
require the sink to report continuing capacity through the origin
and J prefix in their flushes. Queue priority alone is not a
cross-queue order guarantee. D is regular and is queued before the
target's regular value. Use complete, continuing main service.
At D dispatch J is already initialized. D's object model eagerly
revives `awaited` by value and attaches initialized metadata to the
existing ordinary slot, without resolving that slot. The main-only
unwired top-level outline fallback does not account for this result.

### B4: Distinguish ordinary debt from diagnostic work

TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#OrdinaryObservation

An unresolved by-value outline charges the handler that reads it.
In particular J's unresolved prerequisite would first block J, and
D reading blocked J would first block the private D model. An unresolved
or failed current debug attachment during ordinary initialization can in
turn block or fail its parent, through `initializeDebugChunk` before
the ordinary parse. That test reads the current debug-chain head, not
every prior entry. In particular the selected D has trailing scalar
timing, and one cannot conclude that a blocked earlier entry necessarily
charges the eventual ordinary handler. This criterion is independent
of replay. It does not assert a reachable blocked-J schedule for this
profile. Here the by-value definitions discharge all such prerequisites
at their consumers, and both the attached D and scalar times initialize
eagerly. Neither the optional result's fulfillment nor an I/O log or
performance timer is an ordinary handler prerequisite.

On the producer side the private recipes do not modify the ordinary
dedupe graph or add ordinary visits. Extra reservations change concrete
IDs, not authored addresses under the ordinary ID renaming. On the
consumer side diagnostic revival restores the previous chunk and handler,
writes private fields or attaches metadata, and does not overwrite
authored slots. Strong references in J can record children on J, not on
the ordinary chunk that the await annotates. Erase private allocations,
diagnostic rows and profiling metadata at matching ordinary steps. For the proposed erasure transfer, the LLP 0112 dependency order
identifies the ordinary writes to compare under the same authored
values and demand. General preservation of authored identity, values
and the completed renderer observation remains open. The source explanation does not equate wall-clock time,
pending counts, callback order, performance graph state or host effects.

### B5: Service diagnostics without waiting for them in the renderer

TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#Effects
TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#CanDrain

The driver must allow each eligible reservation, prelude, descriptor,
attachment, result and ordinary step. Its publication, logging and timer
checks admit each operation independently when its own prerequisites
hold. Each offered operation must advance its own field. The prelude
and result checks also reject skipped stages on other successors.
A driver that forces a timer before publication can still drain,
so checking eventual completion alone would miss this restriction.

J initializes timing and stack metadata with replay off too. With replay
on, it logs directly for no value or a ready handle, or registers a
listener for a not-yet-initialized handle. A retained model can initialize
synchronously when subscribed. Allow one resulting log attempt for J
under normal successful result service, not a promise of a visible host
record. When the last pending slot releases, the initial-render timer
can be registered, and later pending acquisition can cancel it. The
replay-gated traversal may inspect the attached await where eligible and
log with an initialized value or without a ready value. That traversal
does not subscribe for the await's value. Its memoized child walk and
eligible track marks are distinct from J's subscription. Timer firing is
neither an end-of-stream test nor a publication prerequisite.

Require a retained live response for demanded work, sufficient host
stack and traversal capacity, ordinary demand and task service, successful
debug reaction and output drain, normal timer registration/cancellation,
and nonthrowing, non-reentrant and inert host diagnostic hooks. Use
LLP 0116's no-user-work premises for ordinary profiling reads and
LLP 0115's benign frame premises (no source-map callback or console
task). This includes applicable stack, console, timestamp, measure and
clear calls and no cross-capture with the producer. The proposed concrete service transfer uses finite output and successful
dependency resolution to explain drain of the selected work. To claim diagnostic callback drain, also service any
remaining eligible callback. No guarantee of timer promptness or
output retention follows.

<a id="b6"></a>
### B6: Supply a resolved fallback at the reaction lookup

TLA tree/l4/flight-wire/TraceDevelopmentSource.tla#ForwardedIO

At bd1b10d8245d intercept the async lookup in memory for the
[LLP 0109 B4](0109-flight-development-resources.explainer.md#b4)
Promise reaction. Supply null or a single resolved tag-zero
descriptor with start 11, end 17 and no owner, stack, promise or
predecessor. Require one J row with relative times 1 and 7 and
a D reference on the child immediately before its scalar in the
selected case. Require neither row with null. Inspect the decoded
child debug info after EOF for exactly the corresponding unnamed
descriptor and absolute times. This fixes the lookup input. It
does not show that Node supplies this descriptor. The separate
split case in [LLP 0121 B6](0121-flight-split-late-debug.explainer.md#b6)
covers a console Promise after main end, not a late J descriptor.

## Boundary contract

This profile is a conditional restriction of source paths, not a new
admission rule or a characterization of a development build. It uses
LLP 0095 to distinguish publication, graph readiness and transport end,
not as evidence about this descriptor or its endpoint placement. Split
routing, arbitrary descriptor graphs, unresolved by-value closures and
shared/mutable prerequisites require independent placement, allocation,
initialization and service proofs. Also open are owner chains, other
payload kinds, repeated forwards, pre-cutoff-only descriptor inventories,
general halt/rejection/abort and close, ledgers, arbitrary lifecycle
composition and release parity. This does not close INV-WIRE.

## Sources

- OBSERVED B6, `Source packages/react-server/src/ReactFlightServer.js:7462@bd1b10d8245d`.
- OBSERVED B6, `Source packages/react-server/src/ReactFlightServer.js:3360@bd1b10d8245d`.
- OBSERVED B6, `Source packages/react-client/src/ReactFlightClient.js:5425@bd1b10d8245d`.

- LLP 0114 indexes the pinned forwarding sites, debug serializer and
  J/D initialization. LLP 0116 indexes performance traversal and replay.
- `Source packages/react-server/src/ReactFlightServer.js:6389@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6500@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7227@f732f2ad70f3`
  locate descriptor enqueue and private reservation.
- `Source packages/react-server/src/ReactFlightServer.js:4444@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7161@f732f2ad70f3`,
  and `Source packages/react-server/src/ReactFlightServer.js:1628@f732f2ad70f3`
  cover the empty view, result model and debug timeout race.
- `Source packages/react-client/src/ReactFlightClient.js:6039@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`,
  and `Source packages/react-client/src/ReactFlightClient.js:5721@f732f2ad70f3`
  separate dispatch, strong handles and traversal's await inspection.

## Invariants

- INV-ASYNCRESERVE TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#Reservation
- INV-ASYNCSUFFIX TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#SameEndpointSuffix
- INV-ASYNCDESCRIPTOR TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#DescriptorReady
- INV-ASYNCVALUE TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#OrdinaryObservation
- INV-ASYNCEFFECTS TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#Effects
- INV-ASYNCDRAIN TLA tree/l4/flight-wire/FlightAsyncDiagnostic.tla#CanDrain

## Model

The checked abstraction batches reservations before dispatch, uses a
count for the by-value prefix, and merges each synchronous revival with
its consumer's dispatch. The optional result lane may become available either side of
descriptor and ordinary dispatch. Availability abstracts complete
delivery and successful revival on demand. With replay off the result
model may remain retained rather than eagerly initialized. The empty phase represents seeing
the empty header before its successor, not a dispatched array or a byte
parser. Attach abstracts the private D and trailing scalar timing. Value
observation is the selected scalar after ordinary readiness, not a
simulation of the renderer. Time, listener internals, transport close
and actual log calls are erased. The timer flag represents optional
serviced bookkeeping in the source and one abstract service milestone
after the ordinary input in the model, not the concrete timer's schedule.

After reservation each work step consumes one of the finite remaining
prefix, descriptor, attachment, result, ordinary, publication, log and
timer milestones. In a non-done state at least one can advance. This
gives a finite drain path, not a fairness theorem for stuttering or
a claim that TLC extracted the source. The source order and handler
argument above justify which edges this graph omits.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0486-ruling-catalogue.explainer.md#verification-on-the-pin) records
the counted failures. Explicit configuration bounds and profiles are in the configs. Primary checks
one prefix milestone and a scalar result with replay enabled. Alternate
uses two prefix milestones, an absent or empty result, and either replay
setting. The alternate profile’s empty branch reaches a pending suffix. The
zero profile has no forwarded sequence or prefix. The exclusion witness in the alternate
profile reaches publication while the empty result still needs dispatch
and the timer is unserviced.

## Verification and completion

At bd1b10d8245d, `pnpm flight development-source` checks lookup on and off. Dropping the descriptor or changing its time violates `ForwardedIO`. These are R-129 observations.

From a current commit archive with its locked dependencies, run the
abstract checks with Everystate 0.4.7.

The [property pairing](0485-reading-evidence.guide.md#pairing) applies at the cited revision.

```sh
pnpm flight async-diagnostic -- "$report_dir"
```

The recorded build uses `54f706fe`. The profile and control counts apply to that revision.

`Flight case: async-diagnostic`.

Controls reject an uncharged result reservation, loss of the same-endpoint
successor, premature descriptor readiness, value gated on result or
timer, and logging when muted. A separate witness check reaches ordinary
publication before result availability and timer service. These are
abstract checks, not React or transport runs. Prior strong-key evidence
manifest SHA-256 is
`3e7d6a0d489fc8c21904fbeb8c0697782544a1c30415a311b7de41147b824dd2`.

The model checker runs main and alt and the mutant in
`tree/l4/flight-wire/async-diagnostic.mutants.mjs`. It makes the lost successor
control unconditional in alt and violates `SameEndpointSuffix`.
