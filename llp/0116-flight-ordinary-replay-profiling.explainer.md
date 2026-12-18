# Ordinary Flight with warning replay and inline task timing

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development client and server (Node webpack, explicit configuration)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

Compose [LLP 0114](0114-flight-ordinary-profiling.explainer.md)'s inline
task timing with [LLP 0115](0115-flight-ordinary-warning-replay.explainer.md)'s
scalar-warning replay. This is a proposed source correspondence at
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Neither branch by itself
establishes the effects of enabling replay and profiling together.

## Behaviour

### B1: Keep both producer certificates

Prose-only. Fix main-only routing, no deferred store, ledgers off, and
the ordinary authored and host premises. Enable the timer, component
performance track and Node client replay. Require null async-sequence
lookups at both the already-fulfilled and native reaction forwarding
sites, uniformly before comparing executions. Plain native Promises do
not establish this premise. Keep LLP 0115's external retained-frame
bound and successful nested serialization premises.

Replay does not change the producer walk. The diagnostic reservation
bound remains `D = 2R × (4S + 7)`, with `T = G = 0` in LLP 0109.
One origin and at most P scalar timing entries add newline
occurrences, not IDs or length fields. Timing does not change the
warning dependency closure or its order on main. The ordinary
length-field bound and each empty native definition's later ordinary
reference witness are unchanged. There is no second endpoint word.

### B2: Separate synchronous readiness from performance bookkeeping

Prose-only. Each W initializes its diagnostic-only closure and calls
the console inline under LLP 0115. Timing entries target ordinary
task slots, but their scalar debug models initialize synchronously
before the ordinary task model. An early timing entry can create
the pending slot without resolving it or notifying its listeners.
There is no ordinary dependency on W, a pending debug prerequisite
on a timed slot, or a new wait for the performance traversal.

With the track enabled, outlined references and strong handles can
record children of the *currently initializing chunk*. W and its
private prerequisites can therefore record diagnostic children, but
initialization saves and restores the previous chunk and handler.
Those private roots are not reached from the ordinary profiling root.
The ordinary performance graph tracks ordinary references and handles
without using its child lists to decide whether to publish. The proposed erasure compares ordinary installation and readiness at
matching ordinary prefixes after dropping warning work and
timing/performance state. This does
not equate callback times, pending-count history or debug metadata.

### B3: Account for the replay-gated effects and service

Prose-only. Response creation can mark the tracks when replay is
enabled. Releasing the last pending chunk can schedule the existing
initial-render timeout, and acquiring pending work again can cancel
it. Even without replay that bookkeeping exists, but with replay the
callback can mark the tracks again and traverse the root's recorded
performance children. The traversal replaces child arrays with
diagnostic results before recursion, so sharing or cycles do not
unfold indefinitely. It inspects chunk state and, for an already
fulfilled chunk with no debug info, can inspect its value for lazy
or component metadata. Ordinary admitted values and ordinary
intrinsics provide no such user code or lazy work. This is a
diagnostic inspection, not a new certified renderer read. It does
not initialize an unresolved ordinary model or subscribe to it.

Origins and scalar times provide no named component or awaited I/O
entry to log. The synthetic warning owner is private to replay,
not such a component on an ordinary chunk. Thus component and await
logging branches (including deduped component logging), and J's
replay-gated I/O logging and possible Promise subscription, have no
inputs in this slice. Track marking is still a host effect: when
user timing is supported it invokes `console.timeStamp`. If enabled,
require the track-marking calls to return normally and be inert toward
the application, just as for the replay console. With unsupported
user timing the mark is a no-op.

Under successful ordinary allocation, delivery and demand, all
inline dispatch work is finite. For a fixed finite authored graph
and finite successful dispatch sequence, the recorded child lists,
pending transitions and timer registrations are finite. Require
normal timer registration/cancellation and enough host traversal
capacity, including stack, to finish the callbacks that run. Service
any remaining eligible performance callback if claiming diagnostic
drain. Ordinary publication and LLP 0112's renderer observation do
not wait for that callback or for an external logger. No latency,
fairness, external output retention or service under host blocking
is implied.

<a id="b4"></a>
### B4: Record task timing with the performance track disabled

TLA tree/l4/flight-wire/TraceDevelopmentSource.tla#TaskClock

Use the development bundle of [LLP 0109 B4](0109-flight-development-resources.explainer.md#b4).
Replace server performance.now reads in memory by 10 through the
root write and 20 for settlement. Check the origin against the Node
time origin. Observe the task ID, previous time and requested end
at markOperationEndTime. The normal retry advances from 10 to 20.
The supplied I/O visit adds an earlier end at 17. Require no scalar
time entry among the D rows. The timer path survives compilation
while enableComponentPerformanceTrack is false at the pin. This
does not verify the B1 track-enabled profile.

## Boundary contract

Keep the warning and performance host effects nonthrowing,
non-reentrant and disjoint from producer, decoder and application
work. This profile is not inferred from development defaults or from
successful framing. Forwarded async sequences stay in LLP 0114 B4.
They can introduce I/O descriptors and pending debug dependencies,
as well as replay-gated I/O effects. This source explanation does not apply when
either lookup returns a sequence.
[LLP 0118](0118-flight-ordinary-async-diagnostic.explainer.md) supplies
a separate one-descriptor case with no warnings.

## Sources

- OBSERVED B4, `Source packages/shared/ReactFeatureFlags.js:244@bd1b10d8245d`.

- OBSERVED B4, `Source packages/shared/ReactFeatureFlags.js:238@bd1b10d8245d`.

- OBSERVED B4, `Source packages/react-server/src/ReactFlightServer.js:7543@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-server/src/ReactFlightServer.js:7589@bd1b10d8245d`.

- LLPs 0114 and 0115 give the pinned producer sites, warning FIFO,
  and scalar debug attachment.
- `Source packages/react-client/src/ReactFlightClient.js:589@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3528@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5556@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:5845@f732f2ad70f3`
  identify scheduling, creation-time marks, traversal and callback gating.
- `Source packages/react-client/src/ReactFlightClient.js:2690@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3086@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:5397@f732f2ad70f3`
  identify child recording and the separate I/O logging branch.
- `Source packages/react-client/src/ReactFlightPerformanceTrack.js:55@f732f2ad70f3`
  gives the host calls for track marking.

## Invariants

No new checked property. LLP 0115's replay controls do not establish
performance effects, readiness or service in React.

## Model

Use LLP 0109 for abstract accounting and LLP 0115 for abstract replay
dispatch. The combined source argument does not extend TLC to the
runtime timer or diagnostic effects.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight development-source` checks both replay settings. Lost or reversed end events violate `TaskClock`. These are R-129 observations.

This source argument uses archived React revision `f732f2ad70f3`.
For current abstract regressions, use the development-resource case
in LLP 0109 and the warning profiles in LLP 0115. Their checks cover
the respective premises above. The joint source argument relies on
the stated host service premises. Prior LLP 0115 evidence manifest SHA-256 is
`f4fe32a750c60244e6c555fef999fc2f91c594f3b4af0e0a0fca37cf5c4db2a4`.
