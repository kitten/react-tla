# Late debug Promise after main end

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development transport (Node webpack, explicit configuration)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

Extend LLP 0120 to real debug producer debt at main exhaustion. One
reserved but not yet queued scalar definition keeps the debug writer open
while the small main writer ends. B1–B5 use source correspondence and
a finite occurrence model. B6 checks a current transport run.

## Behaviour

### B1: Make fulfillment win without producing a synchronous definition

Prose-only. Use LLP 0119's synchronous owned greeting, replacing the
optional view with a fresh console-only native Promise. Keep its benign
host conditions, write-only server debug, both client readers and no
other async diagnostics, deferred objects, tee, ledgers or partial stream.
Use a short non-thenable scalar such as `'settled'`, no custom Promise
methods or status properties, and no other consumer of the server Promise.
The wrapper fits the debug object budget and sees neither a main nor a
debug alias for this argument.

Call the first main pipe synchronously after obtaining the pipeable stream,
in the same stack before the first pass microtask. The initial flush
cannot close either output because the root is still pending. When the
component runs during that first pass, it can create its console argument
as `Promise.resolve('settled')` and immediately log it. The native Promise
is internally fulfilled but has no React `status` field. Its fresh path
goes straight to the debug thenable serializer, not to an alias model
or the ordinary task serializer. The server uses null deferred storage
because the debug destination has no readable side. The serializer
reserves one debug unit and one ID, P, and returns a strong handle for W.
The unknown status does not enter the synchronous fulfilled branch.
Subscribing to the already-fulfilled native Promise queues its reaction
before the serializer queues the halt job on another resolved Promise.

The synchronous retry, completion and flush in that same first-pass
microtask run before either job. No additional main task suspends. Use
the small-word staging bound of LLP 0120, so the final accepting write's
return is unsampled and main stays installed through close. Thus main
ends before P is even queued. On return to the microtask queue the
fulfillment job wins and marks cancellation before the halt job runs.
An uninstrumented Promise that is still pending at subscription does not
get this guarantee. In particular resolving it from a subsequently
executed microtask cannot put its reaction ahead of the already queued
halt job. A React-status-fulfilled Promise instead emits synchronously.
Neither is the constructed witness.

### B2: Split end on a reservation, not a buffered entry

Prose-only. Up to P use LLP 0119's words without B/A. W itself is counted
by console capture. Its strong reference reserves P, but adds no
completed occurrence for P. P adds one post-root ID to the owner and
two stacks plus the optional two timing recipes, at most six advances.
The result uses that ID with a newline model and no additional outline,
length-bearing row or main occurrence.

At first-pass flush, attached debug drains the completed prefix through
S (through Te with timing). Any origin already submitted at debug attach
is a prefix. Then main drains through M. At that cut both completed
queues are empty but `pendingDebugChunks` is exactly one. This is
unmaterialized producer debt, independently of what either bridge has
delivered. Zero main debt permits the normal successful cache cleanup
while the request is still below ABORTING. With the debug destination
still installed, the positive-debt branch sets CLOSED, ends main and
clears its pointer without ending debug.

The winning reaction treats ABORTING specially, not CLOSED. The short
scalar takes the successful outlined model path. Enqueue P on debug
using the reserved ID and counter unit. The queue now represents the
same one unit of debt. The main flush's finally block cleared
`flushScheduled`, and the work loop has emptied the ping list. With
debug still installed, `enqueueFlush` sets the flag and schedules an
immediate in request context even though main is CLOSED. The opening
immediate cannot reopen a CLOSED request. The subsequent scheduled
flush clears the flag and runs directly, not via either attachment API's
CLOSED guard. It submits P only to debug, consumes the last unit and
calls debug end. There is no second main end and no drain needed on
either destination. Any default main close callback reaches an abort
guard that ignores CLOSED. This is distinct from the zero-reservation
control, which makes both end calls in the first pass, debug before main.

### B3: Separate reader closure from readiness

Prose-only. With independently accepting FIFO bridges, each reader's
EOF follows delivery of its whole word and its own producer end. Main
reader EOF may precede P delivery and debug EOF. For example, a bridge
can service the already accepted main word and EOF before the scheduled
debug immediate, without reentering the main end call. Conversely
withhold main delivery and service debug through P and its EOF first.
In either order main EOF resolves zero ledger debt and only the second
EOF closes the shared response. P is dispatched before debug EOF. Main
EOF neither pays the P reservation nor errors a pending P handle.

Use LLP 0119's ordinary recipe and demand proof through M and S
(and Te when timed). P is not referenced by any ordinary recipe or
debug attachment to the host. P therefore cannot block the authored
host projection, even when the observer reads it before P dispatch.
No EOF is a readiness prerequisite. With retained complete recipes,
readiness service and demand may also occur after both EOFs.

### B4: Separate the selected attempt from observing its argument

Prose-only. With replay off W creates no console model and no P handle
for the log. P can still be retained as a model definition. With replay
on and no previous blocked entry, C and O precede W in the same FIFO.
The strong reference obtains a pending handle without a by-value wait.
W can initialize and attempt replay synchronously at dispatch, before P
in every debug delivery order. There is no retry of W at P and no
implied subscription by the console host. Replay observes a handle, not
its fulfilled scalar. Under explicit later benign demand of that handle,
P supplies the scalar, with eager initialization if subscribed or
initialization from the retained model on demand. Normal shared close
does not discard this complete model. A visible console record, its
rendered text and incidental profiling callbacks are not observations
claimed here.

### B5: Check finite normal service

Prose-only. The external explicit configuration profiles cap the console count at one and
the fresh Promise count at zero or one. Primary selects timing, replay
and the Promise. Alternate varies all three and zero keeps only the
mandatory endpoints and greeting. Fold early origin acceptance into
first-pass transfer. Model the ordered microtask jobs, the initially
unqueued reservation, its conversion to a completed entry, and the
later independent scheduled flush. No reader steps are needed inside
the first-pass microtask checkpoint for the selected witnesses. Reader
steps after it summarize full row dispatch and permit either bridge to
withhold delivery independently. The W attempt is a dispatch effect,
not an independent modeled replay. Readiness, authored demand and
demand of the retained scalar are separate. A subscribed handle waking
at P needs no extra transport step and is covered by the source
argument, not by a separate callback scheduler in the model.

Require eventual service of the scheduled flush, accepted output and
both EOFs, successful readiness, and eventual selected demand with the
response retained. Count remaining producer phases, dispatches, EOFs
and requested observations. Each effective action consumes a finite
milestone, and no unfinished state lacks a successor. Controls erase
the reservation, invert the two queued jobs, suppress scheduling on
CLOSED main, close on first EOF, and postpone the W attempt until P.
The inverted job control rejects an invalid success schedule, not a
claim that the source lacks a halt path.

<a id="b6"></a>
### B6: Keep the console handle live through main end

TLA tree/l4/flight-wire/TraceSplitSource.tla#LateValue

Resolve the [LLP 0095 B4](0095-flight-debug-sideband.explainer.md#b4)
native Promise with answer before logging it. Its reaction wins.
Require the strong reference to ID 3 on the debug prefix and the
answer definition at the end of debug. Register on the replayed
handle at the prefix and again after both ends. Require one answer
at the suffix and one at late registration, with fulfilled status.
The small main ends with one pending debug unit. The detached main
cases in LLP 0123 B6 instead end after debug.

## Boundary contract

B1–B5 explain the unsampled, healthy split case for one successful
console-only native Promise with a short scalar. It does not cover
sampled main detachment, late initial pipe, unconditional success of
native Promises, actual halt output, rejection, abnormal transport,
bidirectional debug, or diagnostics that feed back into the render.

## Sources

- OBSERVED B6, `Source packages/react-server/src/ReactFlightServer.js:1533@bd1b10d8245d`.

- LLPs 0119 and 0120 give the paired greeting words, staging and
  ordinary readiness. `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`
  fixes the Node immediate and microtask hosts.
- `Source packages/react-server/src/ReactFlightServer.js:1533@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1628@f732f2ad70f3`,
  and `Source packages/react-server/src/ReactFlightServer.js:7161@f732f2ad70f3`
  cover reservation, job ordering and definition.
- `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`,
  and `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  cover work, split end, opening and scheduled debug service.
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  coordinates EOF. `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
  distinguishes retained models from missing input at close.
- `Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  and `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  cover W initialization, strong handles and model dispatch.

## Invariants

Check reservation conservation, FIFO ownership, producer end order,
second-EOF closure, independent authored readiness, dispatch-coupled
attempts and finite service. The B6 trace checks only its named observations.

## Model

See the checker ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/cases/split-stream/split-late-debug.mjs`) and
external bounds ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/cases/split-stream/bounds/split-late-debug.bounds.json`).

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures. This is neither protocol-wide convergence nor a cutoff. A
next independent obligation is the split output and client handle lifecycle when
the halt job wins, including how a halted handle relates to normal second EOF.
Sampled detachment remains a separate obligation.

## Verification and completion

At bd1b10d8245d, `pnpm flight split-source` checks 60 reader histories. Missing or premature answers violate `LateValue`. These are R-129 observations.

This section owns the shared `split-late-debug` model recipe. Keep each
split-debug evidence run tied to the archive recorded for that run.

In the current tree, with its locked dependencies:

```sh
pnpm flight split-late-debug
```

Then run the current [`split-writable`](0120-flight-split-writable.explainer.md#verification-and-completion) checks.
Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

The recorded build uses `a24e07d7`, `f732f2ad70f3`.

`Flight case: split-late-debug`, `Flight case: split-writable`.


Prior LLP 0120 SHA256SUMS digest
`0a1138c5e038d1dddebd47a452c99ba918d18e8fd4089f2d9fc43cebdadbc2dd`.
