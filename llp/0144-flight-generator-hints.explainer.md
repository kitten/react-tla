# Resource hints from a successful Flight generator

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

Extend [LLP 0143](0143-flight-iterator-hints.explainer.md) at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea` to public hint calls made
by the async generator itself. B2 derives the request context and the
pending-task test for each place in the generator body from the
pinned source. Only one place is source-justified: the body before
the generator first suspends. B3–B5 explain the proposed extension for that place. B6 states the missing premise for calls after a later
suspension, that is between string yields, and lists the facts that
do not depend on it. Those calls stay open.

The proposed comparison retains the base decoded observation, including
the iterator, and adds the joined program’s certified hint list in its
dispatch order. The priority argument uses the premises of LLP 0143 B5.
[R-109](0090-flight.explainer.md#r-109) records the finite configuration
with `Gap = 2`. The broader correspondence and all-order coverage remain open.

## Behaviour

### B1: Fix the family

Prose-only. Use the family of LLP 0143 B1 with one change. The body of
`g` may make a finite program `d1..dk` of public hint calls, with
`k ≥ 0`, before it first suspends, that is before its first `await`,
`yield`, `yield*` or `for await`. Each call has fixed arguments and
does not throw, and the body does not use its result. Admission D of
LLP 0142 B1 holds for the models of `c1..cm` and `d1..dk` together.
After its first suspension the body makes no `react-dom` call and
calls no Flight API, as in LLP 0143 B1.

The base input `R0 = {h: null, sequence: g0}` uses the generator `g0`
whose body is that of `g` without the calls `d1..dk`. It has the same
yields and return. `g0` is in the family of LLP 0143 B1, so LLP 0143
certifies `{h: E, sequence: g0}`.

The language premise is the ECMAScript async generator protocol:
a call of `next` on a generator that has not started runs its body
synchronously, inside that call, up to its first suspension.

### B2: Request context and admission at each place

Prose-only. A hint call queues a row only if the dispatcher resolves
the request and the request has a pending task. With a request the
method adds its key and calls `emitHint`. Without one it calls the
previous dispatcher, adds no key and queues no row
(`Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:41@f732f2ad70f3`,
lines 43–55). `resolveRequest` returns `currentRequest` if it is set.
Otherwise it reads async storage
(`Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`,
lines 1133–1143). The Flight ledger flag is on in the pinned build
([LLP 0148](0148-flight-iterator-long-text-return.explainer.md) B2). So it returns the request of the
unit in `unitStorage` if a unit is set, and `null` if not.
`unitStorage` is the same storage object as `requestStorage`
(`Source packages/react-server/src/ReactFlightServer.js:1168@f732f2ad70f3`).
The branch with the flag off returns the store of `requestStorage`.

`currentRequest` is set to a request only by `runWithRequest`, which
restores the previous value in a `finally` block
(`Source packages/react-server/src/ReactFlightServer.js:1152@f732f2ad70f3`,
lines 1155 and 1160). The only other write sets it to `null` around
`onError` and also restores it (lines 5399 and 5426). So outside the
dynamic extent of `runWithRequest` the value is `null`, and in
particular at the start of every Promise job.

**Before the first suspension.** `performWork` runs the root task
inside `runWithRequest`
(`Source packages/react-server/src/ReactFlightServer.js:7898@f732f2ad70f3`).
The walk of field `sequence` reaches `serializeAsyncIterable`, which
creates the stream task in the abortable set
(`Source packages/react-server/src/ReactFlightServer.js:2006@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:3554@f732f2ad70f3`),
queues the start row (line 2030) and makes the first `next` call
(`Source packages/react-server/src/ReactFlightServer.js:2134@f732f2ad70f3`).
By B1 the calls `d1..dk` run inside that call. So they run inside the
root render with `currentRequest` set, and `resolveRequest` returns
the request. The root task is still in the abortable set (LLP 0142
B2), so `hasPendingTask` holds
(`Source packages/react-server/src/ReactFlightServer.js:2145@f732f2ad70f3`).
So each call with a new key queues exactly one hint row. This is
derived from the pinned source and the language premise alone.

**After a later suspension.** Every later step of the generator runs
in a Promise job. A yield is taken by `progress`, a reaction that the
first `next` call and each later one register
(`Source packages/react-server/src/ReactFlightServer.js:2080@f732f2ad70f3`,
line 2134). In `progress` the yield is emitted inside `tryStreamTask`,
which runs in `runWithRequest`, but that call has returned before the
next `next` call at line 2080. So the body between yield `j` and the
next suspension runs with `currentRequest` equal to `null`. A step
after an `await` inside the body is a Promise job too. In both cases
`resolveRequest` reads `requestStorage`. Its store in those jobs is
determined by the host. With the ledger flag on, the first pass runs in
the context that `startWork` captured with the root unit, not the
request, as the store
(`Source packages/react-server/src/ReactFlightServer.js:8276@f732f2ad70f3`,
`Source packages/react-server/src/forks/ReactFlightServerConfig.dom-node.js:26@f732f2ad70f3`,
LLP 0148 B2 items 3 and 8). Whether Node carries that store into the
reactions and the resumed generator is not in the pinned source. B6
states it as a missing premise.

The pending-task test does not depend on that premise. The stream
task stays in the abortable set until the done reaction removes it
(line 2062). So a call after yield `j < n + 1` passes the test, and a
call after the done reaction does not.

### B3: Deduplication across the two sites

Prose-only. The calls of field `h` and of the generator use the same
request hint set (LLP 0142 B2). By B2 every call of `c1..cm, d1..dk`
resolves the request, and they run in this order in one synchronous
call: field `h` comes before field `sequence`. So the certificate is
`Hcert` of LLP 0142 B2 computed for the joined program `c1..cm,
d1..dk`. A generator call whose key an earlier call of either site
used queues nothing. A key is a string computed from the arguments
alone, so `Hcert` is fixed before any schedule.

### B4: Queue timing and reduction to LLP 0143

TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#RenderAtomic
TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#Refines
TLA tree/l4/flight-wire/FlightIteratorHintsFlush.tla#HintsFirst

Compare the run of `R = {h: E, sequence: g}` with the run of
`R' = {h: E', sequence: g0}`, where `E'` makes the joined program at
field `h`. The generator calls run after the start row is queued and
before the root model row is queued. They push only to the hint queue.
They do not read or write `nextChunkId` or `pendingChunks`, and they
schedule at most one flush (LLP 0142 B3 item 4, LLP 0143 B3). No
flush, `pipe` or `drain` runs inside the root render (LLP 0143 B8),
and a hint creates no task. So at the end of the root render both runs
have the same hint queue `Hcert`, the same regular queue (the start
row and the root model row), the same counters and the same scheduled
work. The order of the pushes inside the render is not observable,
because nothing reads the queues before the render ends. The
generator then continues as `g0` does, because the calls return
`undefined`, do not throw and their result is not used.

The proposed transfer matches later steps of `R` with steps of `R'` and uses the cases of LLP 0143 B4–B8 with `Hcert` from B3. Its queue and dispatch targets are all of `Hcert` queued before the first flush and, under the accepting writable or byte bound, dispatched before the start row.

The loop model checks this with `Gap` generator calls. It maps a run
with the calls after the start row to an abstract run with the calls
before it. Between the start row and the last generator call, the
abstract run has already made the next call and has not yet queued the
start row. The calls are fixed, so this look-ahead is a function of
the state.

### B5: Erasure, fixed demand and the dispatch list

Prose-only. The proposed B4 correspondence pairs steps of `R` and `R'` after root render. With the re-split obligation of LLP 0143 B6, the comparison targets the decoded observation of `R0`, including the iterator. The generator calls do
not change the base word, because they queue no regular row and
reserve no ID.

Demand is fixed. The first `next` call is made by the server, not by
the consumer. The consumer program is fixed before any schedule and
does not depend on host hint effects (LLP 0143 B1 and B9). So its
demand is the demand of the run of `R0`.

The dispatch list and its timing are separate. The proposed correspondence requires the client to dispatch exactly `Hcert` of B3, once each, in order
(LLP 0143 B7). Its order relative to the start row is fixed only
under the accepting writable or the byte bound, now computed for the
joined certificate (LLP 0143 B5). Without both, a hint row can follow
a regular row, and where it falls depends on host write results.
This LLP does not decide whether INV-WIRE includes that timing.

### B6: Calls after a later suspension

Prose-only. A call between string yields is outside the family. Its
admission needs this premise, which the pinned React source does not
decide:

> **P-ALS.** In every Promise job that runs `progress` for this
> request, and in every step of `g` that such a job or a later job
> resumes, `requestStorage.getStore()` returns the request.

P-ALS is stated for the branch with the ledger flag off. In the
pinned build `resolveRequest` reads the unit in the same storage (B2),
and Flight never stores the request itself (LLP 0148 B2 item 8). So
this form cannot hold there, and the matching premise is that the
stored unit belongs to the request. Either form stays a premise. If it fails for a call, there
are two cases:

- **No store.** The store is not set. `resolveRequest` returns `null`,
  and the call goes to the previous dispatcher (B2).
- **Another request.** The store is a different request. The call
  tests and adds its key in the hint set of that request, and can queue
  a row there if that request has a pending task.

In both cases the call queues no row in this request and adds no key
to its hint set. Then that call and any later call with the same key
change the certificate. So without P-ALS even the dispatch list is not
fixed. The second case also changes another request, which this LLP
does not model. This LLP neither proves nor assumes P-ALS.

These facts do not depend on P-ALS. They are what a proof for such a
call can reuse:

- **Pending task.** A call after yield `j`, before the done reaction,
  passes the pending-task test (B2).
- **Deduplication.** An admitted call shares the hint set with every
  earlier call of either site (B3).
- **Queue timing.** An admitted call in the step that the `next` call
  after yield `j` resumes pushes its row in the same job as the text
  pair of yield `j`, after that pair
  (`Source packages/react-server/src/ReactFlightServer.js:2074@f732f2ad70f3`,
  line 2080). A call after an `await` in the body runs in another job.
  Either row can be pushed after a flush has submitted the start row. Then no premise of LLP 0143 B5 puts it before the start
  row. The control `afteryield` shows this with the byte bound.
- **Erasure.** LLP 0143 B6 uses only that each hint row is a whole row
  with no ID, outside every text pair. It does not use where the hint
  rows fall. So an admitted call would keep the decoded observation,
  provided its counters, scheduler and close facts are those of
  LLP 0143 B3 and B7. The close fact needs a new argument, because a
  late hint row is not queued before the start row.

A question on whether INV-WIRE includes hint dispatch timing becomes
ripe only when a graded claim depends on it. B5 makes no new timing
claim, and the case of B6 is blocked first on P-ALS. So this LLP
raises no new question.

### B7: Open branches

Prose-only. Each of these is outside the family and stays open:

- Calls after a later suspension of `g` (B6).
- Every open branch of LLP 0143 B10 other than the calls of B1.
- A generator call that throws, or whose result the body uses.

The joined two-call profiles of B4 use the same callback check as
[LLP 0126 B13](0126-flight-iterator-producer.explainer.md#b13-register-and-deliver-callbacks-independently-of-demand).
Moving either admitted call to the generator does not change the
regular dispatch interface. The check excludes B6.

<a id="b8"></a>
### B8: Track a generator through suspension and completion

TLA tree/l4/flight-wire/TraceHintOwners.tla#HintLifetime

In [LLP 0143 B12](0143-flight-iterator-hints.explainer.md#b12),
repeat the head key and introduce a second key in the generator
before suspension. After an independent gate resolves, repeat the
second key and introduce a third. Introduce keys four and five on
the two subsequent resumptions. Register a final Promise reaction
inside the generator and trigger it after output finishes.

At entry to the server DNS dispatcher after request lookup, record
request identity, prior membership and abortable task count. The
two head calls see one task. The initial generator calls see two.
The resumed calls see one. The last reaction still resolves the
same request with zero tasks and emits no row. The two requests
have distinct objects and URL namespaces. Client dispatch through
the same public API sees no server request. Compare every physical
write with a separate unmodified producer process. This tests two
settlement orders on the pin. It leaves B6's general async context
premise and other hint APIs open.

## Boundary contract

**Producer.** LLP 0143 B1 for `E`, `S` and the yields and return of
`g`, B1 here for `d1..dk`, admission D for the joined program, and the
ECMAScript async generator protocol of B1.

**Transport.** As in LLP 0143. The B5 priority claim needs the
accepting writable or the byte bound for the joined certificate.

**Client.** As in LLP 0143.

**Not covered.** B6 and B7. P-ALS is not a premise of this LLP.

## Sources

- OBSERVED B8, `Source packages/react-server/src/ReactFlightServer.js:1129@bd1b10d8245d`.
- OBSERVED B8, `Source packages/react-server/src/ReactFlightServer.js:2140@bd1b10d8245d`.

- `Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:41@f732f2ad70f3`
  resolves the request in a hint method and falls back to the previous
  dispatcher.
- `Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1152@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7898@f732f2ad70f3`
  set and resolve the current request.
- `Source packages/react-server/src/ReactFlightServer.js:2006@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3554@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2134@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2074@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2080@f732f2ad70f3`
  create the stream task and call `next`.
- `Source packages/react-server/src/ReactFlightServer.js:2145@f732f2ad70f3`
  tests for a pending task.
- `Source packages/react-server/src/ReactFlightServer.js:8276@f732f2ad70f3`
  and `Source packages/react-server/src/forks/ReactFlightServerConfig.dom-node.js:26@f732f2ad70f3`
  capture the request context of the first pass.

## Invariants

Every call of the generator before its first suspension resolves the
request and passes the pending-task test. The proposed correspondence requires completed runs to queue and dispatch exactly the certificate of the joined program, once each and in order. The proposed queue projection compares the root render with the joined
program run at field `h`. With the hint rows erased, the proposed decoded observation is that of the base input. Under the accepting-writable or byte-bound premise, the proposed
priority condition puts hint dispatch before the start row.

## Model

`FlightIteratorHintsFlush` (LLP 0143) has a constant `Gap`: the last
`Gap` calls run after the start row and before the root model row.
The gap profile is the main profile with `Gap = 2`. Call 3 is a
generator call that repeats the key of call 1 at field `h`. It checks
the flush properties of LLP 0143, `Refines` included. With `Gap = 2`,
the certificate guard in `RenderAtomic` is reached at the root model
row, after the gap calls. The certified byte total is still 7 in a
view of 8, so the byte guard of `HintsFirst` is active. Two witnesses
show a generator call after the start row and a generator call deduplicated
against field `h`. The control `afteryield` moves the generator calls
after the root render, into a later job after a flush, and shows that
`HintsFirst` then fails with the byte bound. It assumes that those
calls are admitted, so it says nothing about P-ALS.

The model omits the generator body, request resolution and the async
context. B2–B5 explain the source behavior. Checked credit is limited to
[R-109](0090-flight.explainer.md#r-109), for the `Gap = 2` configuration. The every-size extension remains open.

## Rulings

the surplus-read and late-pipe failures each remain one exact counted FAIL. All-order coverage remains open with no
qualified pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the
applicable decisions.

## Verification and completion

At bd1b10d8245d, `pnpm flight hint-owners` checks two concurrent requests per order. A wrong request, false pending count, late hint or missed prior key violates `HintLifetime`. These are R-129 observations.

1. **Source explanation.** B2–B5 with the cited lines and LLPs 0126, 0142 and 0143.
2. **Regressions.**

   Use the [iterator-hints recipe in LLP 0143](0143-flight-iterator-hints.explainer.md#verification-and-completion) for the current checkout or archive `9637fccc`.
   The script runs the gap
   profile, two witnesses and the control `afteryield`. `pnpm check` runs the main and alt profiles of
   LLP 0143, where `Gap` is 0. Run the LLP reference and pairing checks
   listed in LLP 0142.
3. **Gate grading.** Unchanged.

<!-- Ruling records -->

See [Checked-bound ruling for LLPs 0143–0144](0143-flight-iterator-hints.explainer.md#checked-bound-ruling-for-llps-01430144) and [finite verification finite ruling for iterator attachment and callback order](0126-flight-iterator-producer.explainer.md#finite-verification-finite-ruling-for-iterator-attachment-and-callback-order).
