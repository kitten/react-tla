# Flight partial EOF and retained Promise handles

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, R-094, pinned webpack Node main Flight

## Intent and status

Check a one-ID receiver projection for a decoded Promise handle at a
configured partial EOF. The designated program either requires a
fulfilled scalar or deliberately ends after observing a retained
unresolved handle. The projection distinguishes receiver disposition,
application completion, and satisfaction of the designated observation.

## Behaviour

### B1: First lookup and subsequent access preserve the handle

TLA tree/l4/flight-wire/FlightPartialSlot.tla#Retention

Assume receipt of a complete root recipe with a direct reference to one
target ID. First materialize the reference either before or after EOF.
With early materialization the program retains the handle across EOF.
After EOF the program accesses the target and probes it twice.
The early materialization action can run before or after target
receipt. The retained-pending EOF case requires it before receipt
and a supplied-prefix cut without the target row. Both
accesses refer to the same chunk, including when the first allocation
happens after EOF. The equality is local to a response. The direct
`$@id` and enabled `$wid` arms return the cached chunk. Receipt of the
scalar row creates a resolved recipe or fills the existing chunk in
place. The projection treats a received scalar recipe as available for
the later probe. It does not equate row receipt with running a callback.

### B2: EOF disposition depends on complete receipt and configuration

TLA tree/l4/flight-wire/FlightPartialSlot.tla#EOFPolicy

| Target at normal `end` | Partial option false | Partial option true |
| --- | --- | --- |
| Complete scalar target received | Value available | Value available |
| Ordinary marker with no target row | Connection error | Halted |
| Enabled weak marker with no target row | Halted | Halted |

With an early chunk, the close sweep updates the object in place. The
late lookup creates and caches the appropriate halted or errored chunk.
A halted chunk clears its listeners and its `.then` calls produce no
settlement. A probe records this disposition without awaiting a callback
that will never run.

The Node client defaults `unstable_allowPartialStream` to false and
passes the selected option to the response, independently of
`__EXPERIMENTAL__`. The main stream's `end` calls `close`. The stream
`error` route calls `reportGlobalError` directly and is outside this
projection. The weak producer and decoder use the matched
`enableFlightWeakThenables = __EXPERIMENTAL__` gate. With the flag off, a
`pending_weak` thenable takes the normal strong pending path and emits
`$@`. The model's weak role holds that status through serialization
and supplies no notification. The flag-off case is a decoder control
with a given prefix and EOF. An ordinary pending writer can keep the
producer open. A mismatched build decoding `$w` with the flag off
returns `undefined` and is outside the matched profiles.

### B3: A finished probe can leave a fulfilled obligation unpaid

TLA tree/l4/flight-wire/FlightPartialSlot.tla#Qualification

Fix the designated result before scheduling. A fulfilled slot is owed
the scalar 42. A queued but unreceived row leaves this obligation open.
An intentionally unresolved slot qualifies when the program ends with
the stable handle in the halted disposition it designated. A connection
error remains in the probe record. Two successful observations for the
same role can compare the outcome and the within-run identity relation
even if their receipt cuts differ. Apparent agreement on a halted handle
in the fulfilled role supplies no Q69 credit for its missing value.
R-094 requires retaining both probes and an explicit end of the
designated program. This program issues no outstanding await.

### B4: Receipt service and program service are separate

TLA tree/l4/flight-wire/FlightPartialSlot.tla#Service
TLA tree/l4/flight-wire/FlightPartialSlot.tla#ExcludeWitness

The drained fulfilled profile stipulates a ready writer, dispatch of its
complete row before EOF, and returning probes. Weak fairness checks that
the sequence reaches the designated value and both probes finish. The
given-prefix profile permits EOF before queueing, with a row queued but
unreceived, or after receipt. It checks program service even when that
cut leaves the fulfilled obligation open. These are receiver schedules
over supplied prefixes. There are no producer steps after EOF.

## Sources

- Client chunk lookup and EOF policy:
  `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`, and
  `Source packages/react-client/src/ReactFlightClient.js:604@f732f2ad70f3`.
- Scalar receipt and option propagation:
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`, and
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`.
- Matched gates and thenable writer dispatch:
  `Source packages/shared/ReactFeatureFlags.js:85@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`, and
  `Source packages/react-server/src/ReactFlightServer.js:4997@f732f2ad70f3`.
- `Test ReactFlightDOMBrowser-test.js "renders Suspense fallback for unresolved promises with unstable_allowPartialStream"`
  observes a fallback without an uncaught error after consuming a prerender prelude.
  `Test ReactFlightDOMNode-test.js "does not propagate abort reasons errors when aborting a prerender"`
  exercises Node static prerender with the default client close policy.
  These tests use suspended components. They provide literature for the
  respective policies, with no direct Promise identity assertion.
- `Test ReactFlightDOMEdge-test.js "completes the response without waiting for a weak-pending thenable that never settles"`
  shows the enabled weak branch with a normally completed response.
  `Test ReactFlightDOMEdge-test.js "treats a weak-pending thenable like a normal pending thenable when the flag is off"`
  checks that the disabled branch needs the thenable to settle. Both use
  the Edge readable stream API.

## Invariants

B1–B3 check handle retention, receiver disposition, and qualification.
B4 checks temporal service of the probes and the drained obligation.

## Model

One response, one fixed already received root recipe, one target ID,
at most one dependency-free scalar row, optional early materialization,
and two post-EOF probes. The source comparison uses React
`f732f2ad70f3` in production. The stable weak flag
control is source-derived. This specializes the separation of producer
debt and EOF in historical `FlightOutcomeSlot` at `e1b0535`. Weak
notification admission, suspended-node retry, and lazy-wrapper identity
are outside this model.

## Rulings

This is a [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) finite receiver and observation candidate for review.
An admitted Node producer bound still needs an exact author and normal
end schedule with the configured client, and a correspondence from
authored occurrences through task creation or reservation to the
shared target ID. In particular, a Node prerender candidate needs to
show which task writes the usable root and any designated fulfilled
row before signal-driven halt, which pending task deliberately omits
its row, and how the remaining queued units, prelude pull, and normal
EOF preserve the exact admitted prefix. It then needs to relate those
rows and both demand timings to this projection. The source supplies
candidate mechanisms: `prerenderToNodeStream` returns a prelude on
`onAllReady`, the PRERENDER abort branch halts tasks, and
`finishHaltedTask` relinquishes their output units without emitting the
target rows.
`Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:438@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8472@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8408@f732f2ad70f3`, and
`Source packages/react-server/src/ReactFlightServer.js:7991@f732f2ad70f3`.

The Node static result here exposes a `prelude` stream. A resumable
claim would require an independently established producer entry point,
continuation state, and a receiver lifecycle that preserves the handles
through that continuation. The modeled normal EOF is irreversible.
No Q60 cutoff or Q61 lift is asserted.

## Verification and completion

Run `pnpm check --only FlightPartialSlot --workers 1`.
Everystate 0.4.7 checked 32 initial and 240 reachable states at depth
7. The targeted model has three safety checks and a temporal service
check. The named faults replace the early handle at EOF, recreate the
late handle on repeat, invent a value at EOF, reject a late weak lookup
under ordinary EOF, count an owed halt as qualifying, and omit the
second probe. The first five violated safety and the last violated temporal service.
The projected graph contains both early and late completed probes for
each of these cases: the fulfilled slot cut before queueing, cut after
queueing, and received before EOF, the strong unresolved slot under
both EOF policies, and the weak unresolved slot under ordinary EOF
with the weak flag enabled and disabled. LLP reference and pairing
checks passed.

Four registered witness controls require a retained owed halt, a late
weak halt, a late ordinary connection error and a received value
before EOF on the uncut schedule. These controls enable an exclusion
assertion on the existing graph without changing its actions. Each
exclusion failed independently. The unchanged baseline exhausted
240 states.

Run Everystate with the adjacent config and one worker. For the
mutants, apply each registered substitution to a temporary module
and check its named property in isolation. The successful config
should exit 0, the safety mutants 12, and the service mutant 13.
