# Flight scalar caller steps run in the order that LLP 0169 assumes

**Type:** Explainer
**Status:** Draft
**Systems:** pinned webpack Node main production transport (Node webpack)

## Intent and status

[LLP 0169](0169-flight-scalar-caller-composition.explainer.md) checks
one caller step from the states of a universe. Its premise C3 fixes the
scheduler and queue fields of those states: the root phase, the existing
retry task and the empty regular queue. This LLP checks those fields
against the request schedule at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.

The family is the LLP 0169 family: `renderToPipeableStream` of a plain
root object with scalar fields and Promise fields, production, no abort.
Each Promise field holds a distinct native Promise. It is fulfilled
early (status `fulfilled` when the walk reaches it) or it has no status
and resolves now or later (the default branch). Field contents are
abstract. A field visit reserves one symbol ID or none.

Keep four results apart:

- **Checked step conditions (B2–B7).** At each caller step and each
  flush write, the model meets the LLP 0169 C3 conditions and the
  LLP 0165 guard of the step. The guards are the imported LLP 0165
  operators.
- **Checked one-step induction and proposed reduction (B8–B9).** The invariant is
  inductive from every state of a universe. B9 records a candidate hand reduction with an open embedding
  obligation. The checks remain finite evidence. No TLAPS proof is
  given.
- **Bounded service (B10).** Completion is checked at one size, under
  an explicit service premise. It has no justified bound.
- **Modelled projection (B1, B11).** Each action names a source
  segment. The binding and the overapproximations are hand readings.

This LLP does not close a producer row, an iterator cell or all-order coverage. Status
is Draft.

## Behaviour

### B1: The projected schedule

Prose-only. One action binds one source segment.

| Action | Source | Projection |
| --- | --- | --- |
| `Start` | `:951` root task, `:963` push on `pingedTasks`, `:8286-8291` startWork | initial state |
| `RunFirst` | `:8286` performFirstPass, `:7903-7904` snapshot | `job = "first"`, `batch` |
| `RunWorkMic`, `RunWorkMac` | `:3447` microtask, `:3449` setImmediate, `:7903-7904` | `job = "work"`, `batch` |
| `RunOpen` | `:8287-8291` | `st` |
| `RunRes(j)` | `:1822-1850` the two reactions of a native Promise | `model[j]`, ping |
| `Resolve(j)` | the environment resolves a native Promise | `resd[j]`, `resQ` |
| `Pipe`, `Drain` | DOMServerNode `:210-217`, `:79`; `:8357` startFlowing | `dest`, flush |
| `RetryRoot` | `:7733`, `:7763`, `:7812`, `:7685`, `:3668` | `rs`, `ph = "walk"` |
| `WalkField` | one key of `:3668`: LLP 0169 `R3668`–`R3686` | `cur`, reservations, ping or subscription |
| `WalkEnd` | `:7687-7688`, `:7821` | root row, `rs = "done"` |
| `RetryPromise(j)` | `:7733`, `:7763`, `:7817-7818`, `:7821` | LLP 0169 settle step |
| `EndRetry` | `:7909` completeWork, `:7910`, `:8044` | `fd` |
| `FlushImp`, `ImpDone` | `:8050-8060` | `imp`, `pend`, backpressure |
| `FlushReg`, `RegDone` | `:8148-8186` | `reg`, `pend`, backpressure |
| `FlushEnd` | `:8204`, `:8211-8262` | close |

`Ping` is pingTask at
`Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`.
It schedules performWork only when the array was empty. It uses a
microtask while the request is OPENING
(`Source packages/react-server/src/ReactFlightServer.js:3446@f732f2ad70f3`)
and setImmediate otherwise
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`).

The early branch is
`Source packages/react-server/src/ReactFlightServer.js:1707@f732f2ad70f3`.
It sets `task.model` and pings the task inside the walk. The default
branch instruments and subscribes the Promise at
`Source packages/react-server/src/ReactFlightServer.js:1822@f732f2ad70f3`
and `Source packages/react-server/src/ReactFlightServer.js:1846@f732f2ad70f3`.
The callback sets `task.model` and then pings
(`Source packages/react-server/src/ReactFlightServer.js:1849@f732f2ad70f3`).

A flush keeps its local destination after backpressure. So after an
import write returns false, the loop breaks, but one regular row can
still be written. `FlushImp` and `FlushReg` model this.

### B2: The first pass starts at the counter boundary

TLA tree/l4/flight-wire/FlightScalarSchedule.tla#InitialBoundary

Until the root task starts, `nextChunkId` is 1, `pendingChunks` is 1,
the import and regular queues are empty, no Promise task exists, and the
root task is the only pinged task. The constructor takes ID 0 for the
root task. `request.ledgers` is null (`:887`), so the time-origin row is
a debug row
(`Source packages/react-server/src/ReactFlightServer.js:7300@f732f2ad70f3`).
A pipe before the first pass flushes empty queues.

### B3: The walk runs alone in the first pass

TLA tree/l4/flight-wire/FlightScalarSchedule.tla#RootStep

At each walk step: the job is the first pass, the snapshot holds no
other task, the root task is rendering, the regular queue is empty, no
Promise task is complete, and a Promise task exists exactly when its
field is before the cursor. At the first key, `nextChunkId` and
`pendingChunks` are 1 and the import queue is empty. The first-pass
snapshot holds only the root task.

These are the scheduler fields of the LLP 0169 `walk` start states:
`rdone` false, `done` false, `reg` empty, no Promise task at the first
key.

### B4: A flush before the root row writes nothing

TLA tree/l4/flight-wire/FlightScalarSchedule.tla#FlushStep

A flush that runs before the root task completes finds both queues
empty. When the root row is queued, it is the head of the regular
queue. So no regular row precedes it.

### B5: Each Promise retry follows the root task

TLA tree/l4/flight-wire/FlightScalarSchedule.tla#RetryStep

A root retry runs only in the first pass, with the root pending. A retry
of Promise task `j` runs in a later performWork job, after the root task
completed, with task `j` pending and `task.model` set to the resolved
value. Each task is pinged once, so it is retried once. The `:7733`
return is not reached in this family.

These are the scheduler fields of the LLP 0169 `settle` start states:
`rdone` true and an allocated Promise task.

### B6: Pending chunks count the rows still owed

TLA tree/l4/flight-wire/FlightScalarSchedule.tla#CountStep

`pendingChunks` is one for the root until its row is queued, plus one
for each pending Promise task, plus the queued import and regular rows.
`nextChunkId` is one plus the Promise tasks created plus the symbol IDs
reserved. A closed request has no pending chunks and no destination.

### B7: Each step meets its abstract guard

TLA tree/l4/flight-wire/FlightScalarSchedule.tla#GuardsHold

`AbsG` maps the walk flag, the settled fields and the two queues to an
LLP 0165 state. Each walk step meets `Guard(_, _, walk)`. Each Promise
retry meets `Guard(_, _, settle j)`. Each import or regular write meets
`Guard(_, _, imp)` or `Guard(_, _, reg)`. `Guard`, `Init0`, `Row`,
`Order` and `Rank` are the LLP 0165 operators, not copies.

The guards only. Row contents and the decode are not compared.

### B8: The invariant is inductive

TLA tree/l4/flight-wire/FlightScalarSchedule.tla#Inductive

`Inv` is `TypeOK`, `Glob`, `Loc(j)` for each Promise task and B2–B7.
The alternate configuration starts from every universe state that meets
`Inv` and takes one step. Each successor meets `Inv`. B2–B7 are
conjuncts of `Inv`, and `Start` meets `Inv`, so B2–B7 hold in every
reachable state of the size checked.

### B9: Candidate step reduction and open embedding

Prose-only. This is a candidate bound for B8. Take a state `s` of any size
that meets `Inv` and a step to `s'` that breaks a conjunct `c`. The
proposed reduction would map that failure into the checked universe.

1. **Acting task.** A step acts on at most one Promise task `i`:
   `WalkField` on field `i`, `RunRes(i)`, `Resolve(i)`,
   `RetryPromise(i)`, or `FlushReg` with row `i` at the head. A
   snapshot moves every pinged task in the same way. Other steps act on
   no task.
2. **Read task.** Each conjunct reads global fields and at most one
   Promise task `j`, or it is a `\A` form or an emptiness test whose
   failure has one witness task. A duplicate in `reg` that is new in
   `s'` involves the appended row, which is `i` or the root.
3. **Restriction.** Keep tasks `i` and `j` and drop the others from
   `ts`, `model`, `mode`, `resd`, `pinged`, `batch`, `resQ` and `reg`.
   Keep the slot at `cur` and the kept Promise slots in order. This
   gives `NP ≤ 2` and `NF ≤ 1`. `Created(j) <=> PRank(j) < cur` and the
   root-first order of `reg` are kept. An embedding into the exact
   checked shape still needs padding. Uncreated tasks would go after
   the cursor, or completed and written tasks after root completion.
   A Promise cursor also needs a visited scalar slot before it. The
   embedding has not been checked against every invariant conjunct.
4. **Counters.** `pend` and `nci` are fixed by the B6 identities, so
   they are computed again. `imp` is capped at 2, `syms` at 1, and
   `wMic` and `wMac` at 1. The steps test `imp = 0`, `imp > 0`,
   `wMic = 0` and `wMic > 0`. Capping work counts at 1 preserves their
   pre-step zero tests, not the post-decrement count. The invariant
   reads these work counts only in the pending-root phase, where they
   are zero.
5. **Enabledness.** The step reads the acting task, globals and the
   tests `pinged = {}`, `MicroEmpty`, `batch = {}` and `pend = 0`.
   The proposed restriction needs these tests to preserve enabledness
   of the selected step and choices.
6. **Effects.** The proposed successor correspondence has two exceptional
   cases to account for. `Ping` can schedule an extra performWork; only
   `rs = "pending" => wMic = 0 /\ wMac = 0` reads these counts, and a
   ping needs a created task, so `rs # "pending"`. `FlushEnd` can close
   the request; without a close in `s`, the conjuncts that read `st`
   or `dest` read unchanged fields and held in `s`. These cases motivate
   the proposed preservation of `c`'s failure.

The exact `NF = 1, NP = 2` embedding remains open. The check does
not establish B8 at arbitrary size.

### B10: The request closes under service

TLA tree/l4/flight-wire/FlightScalarSchedule.tla#EventualClose

With weak fairness for jobs and event-loop callbacks, the request
closes. The spec puts weak fairness on each of the `Job`, `Loop`
and `Service` disjunctions. `Service` includes `Resolve`, `Pipe`
and `Drain`; it is not separate fairness for each action. This is checked at `NF = 1`, `NP = 3` only. A stuck
state that is not closed fails this property, so the main configuration
does not check deadlock separately.

### B11: Overapproximations and excluded cases

Prose-only.

- **Callback order.** Microtasks run in any order, and `Resolve`,
  `Pipe` and `Drain` run between any two jobs. The source has one of
  these orders. Macrotasks wait for an empty microtask queue.
- **Two reactions as one.** The two reactions of a native Promise are
  queued next to each other, at the resolve or at the two `then` calls.
  The first only writes `thenable.status`, which nothing in the family
  reads again.
- **Atomic jobs.** A job runs without interruption. This is JavaScript
  run-to-completion, with the LLP 0169 C1 and C4 and LLP 0168 P2
  reading that the visited values call no user code.
- **Not in the family.** Active abort, pre-close error handling, rejected,
  `pending_weak`, custom and user-instrumented thenables, PRERENDER,
  DEV and the debug channel, a tee, non-null ledgers (`:1203`),
  repeated Promises and other kinds. The close handler can run after
  successful close; abort then returns without effect. The family
  writes `flushScheduled`; the read in `enqueueFlush` is off-family.
- **Backpressure.** After import backpressure the model can allow
  more regular writes than the Node writer, which stops after one.

## Boundary contract

In the checked projection, B3 and B5 establish the scheduler and queue fields that LLP 0169 C3
fixes in its start states: the root phase and empty regular queue for
`walk`, and the completed root and existing Promise task for `settle`.
B2 gives the `create` boundary and B6 the pending count. The
atomicity part of C3 stays a premise (B11).

The snapshot is not what makes the root task complete first. A Promise
task is created inside the root walk, and the walk runs in one job. The
snapshot keeps the first-pass batch to the root task, so the first flush
runs before any retry. A probe without the snapshot retained B2,
B4, B6, B7 and EventualClose at the main size, but broke both
first-pass conjuncts of B3 and the later-job conjunct of B5.

A run-level refinement must still join B3 and B5 with the LLP 0169
content fields along one run. B2–B7 do not relate row bytes or the
client decoder.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:951@f732f2ad70f3`
  creates the root task.
- `Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`
  and
  `Source packages/react-server/src/ReactFlightServer.js:8286@f732f2ad70f3`
  start work in a microtask.
- `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`
  retries a snapshot of the pinged tasks, then flushes.
- `Source packages/react-server/src/ReactFlightServer.js:7713@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7733@f732f2ad70f3`
  and
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  retry a task.
- `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`
  serializes a thenable.
- `Source packages/react-server/src/ReactFlightServer.js:8001@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`
  and
  `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  flush rows and close.
- `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`
  starts flowing.
- `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:210@f732f2ad70f3`
  and
  `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:79@f732f2ad70f3`
  pipe and drain.

## Invariants

None. B2–B8 are step conditions for all-order coverage work, not a pass of the
round-trip invariant.

## Model

`FlightScalarSchedule` instantiates `FlightScalarIndependence` for its
guards. Task 0 is the root task. `pinged` and `batch` are sets: a task
is pushed once, so the length test of pingTask is an emptiness test.

The main configuration starts from `Start` with `NF = 1`, `NP = 3`,
both Promise modes and both resolve states. Local tla-ts reports 67,465
distinct states. The alternate configuration starts from the B9
universe at `NF = 1`, `NP = 2`: 929,024 start states and 1,564,776
distinct states.

Mutants, each caught by the property named:

- `RootStep`: performWork iterates the live array; an early Promise is
  rendered inside the walk (alternate).
- `RetryStep`: the native callback pings before it sets `task.model`.
- `CountStep`: a Promise task is not counted.
- `InitialBoundary`: the constructor reserves one more ID.
- `FlushStep`: a regular row is queued before the root row.
- `GuardsHold`: pipe interrupts the walk; the imported LLP 0165 regular
  guard waits for an empty import queue, which a backpressured flush
  does not.
- `Inductive`: a retry keeps its task in the snapshot (alternate).
- `EventualClose`: a ping on an OPEN request schedules no performWork.

Two benign variants pass both configurations and are not mutants:
pingTask always uses setImmediate, and the retry ignores the `:7733`
status test.

## Rulings

The existing rules for cutoff argument, all-order coverage and executable verification apply. This LLP adds no ruling.

## Verification and completion

Run:

```sh
pnpm check --only FlightScalarSchedule --only FlightScalarSchedule.alt
```

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

B2–B8 and B10 are checked at the configured sizes. B9 is an open
size reduction. B1 and B11 are hand readings. No coverage unit closes.
