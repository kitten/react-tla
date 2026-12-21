# Flight server serialisation

**Type:** Explainer
**Status:** Active
**Systems:** Flight server and Node pipeable output

## Intent and status

The server leaf covers one normal render request, a root result, and strong
asynchronous values that can finish independently. It checks terminal
delivery, not the entire serialisable value grammar or the client.
The supported transport has one functioning destination. Prerender/halt,
weak thenables, destination failures, reentrant abort during a component
call, binary values, resource hints, ledgers and module loading are outside
this leaf. Debug rows are projected away.

## Behaviour

### B1: One request, one root result

A render starts an open response with a root slot. Serialising a result
can reserve a fresh result slot for an asynchronously available value.
The fresh-slot step preserves every existing slot. Its reference can be
sent before the value is available. The check covers slot reservation and preservation. Correspondence
between slots and the references in payloads remains open. B4 describes
the transition interface.

TLA tree/l4/flight-server/FlightServerContract.tla#RootedReservation

### B2: Waiting is not a terminal result

An attempt that suspends leaves the same task outstanding. A ping can make
that task runnable again. A rejected asynchronous value can become an
error without a new evaluation. Abort cancels every outstanding result,
preserves prepared results, and does not reopen a terminal slot on a later
notification. A repeated abort has no additional effect. For a normal
render, the source can represent multiple cancellations as separate
references to a shared error row. The contract records one cancelled
outcome per result slot, not one error record per slot.
The work driver must retain each eligible attempt, suspension, ping,
reservation, preparation, abort, write and close under its bounds.
In particular a sleeping task can reject before it is pinged. Each
witness must change the intended task, payload or delivery field.
An offered work operation cannot itself be inert, since replay counts it
as one operation. The temporal specification still allows stuttering
between operations and after exhaustion.

TLA tree/l4/flight-server/FlightServer.tla#Accounting
TLA tree/l4/flight-server/FlightServerContract.tla#AbortPreservesPrepared

### B3: Prepared results and writes are different

A value, error or cancellation must be ready before its terminal result can
be written. No terminal slot is written twice. Previously delivered outcomes
remain unchanged. Independent slots may finish out of reference order. A
working destination may delay writes. End means every reserved slot has
been delivered, not that a client has parsed or displayed anything.
The check derives the available events independently from outstanding
slots and written rows. Every legal offer must remain selectable through
the driver while it has budget. Each changed step must spend one event
and preserve all fields outside the corresponding delivery effect.
If two offers can produce the same successor, both must describe it
correctly. This also checks the labels of value and error preparations.

TLA tree/l4/flight-server/FlightServerContract.tla#Delivery
TLA tree/l4/flight-server/FlightServerContract.tla#OutputAppendOnly

### B4: Libraries compose at the delivery boundary

The implementation refines the public response relation after hiding
attempts, suspension and pings. Each hidden step changes just one task,
and each attempt charges that task once. Visible steps preserve attempt
counts, leave unrelated tasks alone and start fresh children asleep.
A caller can instantiate that relation at
its chosen bounds. It can advance its own state on delivery without
assuming the renderer's attempt schedule. The example library composes
`Offer` with its own cursor at zero explorer budget. Its fixed word
reserves a child, prepares the root, aborts while the child is outstanding,
emits the prepared root and child cancellation, and closes. The terminal
observation checks that both outcomes survive in that order. Each
nonterminal prefix must admit a step, advance by exactly one position
and retain the zero budget. Reservation, preparation, cancellation,
output length and phase are checked at their expected positions.

TLA tree/l4/flight-server/FlightServer.tla#PublicRefinement
TLA tree/l4/flight-server/FlightServerCaller.tla#CallerProgress

### B5: Traces must reach the actual end

Release replay checks the response relation. The pinned build also checks
creation, attempts, suspension, pings and prepared outcomes against the
implementation model. Visible pinned replay steps also satisfy the public
relation for the same event and response transition. Abort fixtures check the projected cancellation
outcome, not a one-to-one simulation of every cancellation callback. A
replay that gets stuck before the observed end is rejected, even though
a general model may stutter. The launcher independently checks all four
fixture names, build modes, public words and pinned work sequences before
replay. The two retries must appear even though their public delivery
equals that of the plain fixture. The abort word must emit both distinct
child aliases, and the work word must preserve their delivery order.

TLA tree/l4/flight-server/TraceFlightServer.tla#Replay

## Boundary contract

`Initial` creates a request. `Offer(before, event, after)` is a pure relation.
Only the server prepares results or appends to `output`. The environment
may request abort and decide when its sink takes more output. A library
observes `output` and `phase`. The last output entry is the logical result
record, not the last byte write. `reserve`, `value` and `error` events are
abstract server choices, not API calls a caller can make. Value tokens
stand for payloads supplied by an embedding model. The contract does not
promise that an arbitrary component returns, that a promise settles, or
that an unwritable destination drains.

## Sources

- COMMENTED request and retry bookkeeping.
  `Source packages/react-server/src/ReactFlightServer.js:1051@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`.
- COMMENTED shared error and destination flush.
  `Source packages/react-server/src/ReactFlightServer.js:8001@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8472@f732f2ad70f3`.
- OBSERVED ordinary textual rows, same-slot retries and terminal delivery
  on all four builds. The harness asserts the payloads and reference targets
  before mapping them to abstract slots, results and cancellation.

## Invariants

Delivery and outstanding-task accounting are bounded safety checks.
The successful wire slice is checked in [LLP 0093](0093-flight-wire.explainer.md).

## Model

`MaxSlots`, `Values` and the exhaustive-driver budget `MaxEvents` come from
the caller or config. `Offer` has no event counter. The public exhaustive
driver counts public events, and the work driver counts visible steps
and bounds attempts per task. Stuttering is allowed, with no fairness
assumed. A general cutoff for slots, events and attempts remains open.

| Profile | Slots including root | Visible event budget | Payloads | Attempts per task |
|---|---:|---:|---|---:|
| `FlightServerContract.cfg` | 2 | 7 | `"ok"`, `"other"` | — |
| `FlightServerContract.alt.cfg` | 3 | 9 | `"ok"` | — |
| `FlightServer.cfg` | 3 | 9 | `"ok"`, `"other"` | 3 |
| `FlightServerCaller.cfg` | 2 | 0 | `"ok"` | — |

The caller word also fits both contract profile budgets and witnesses
fresh reservation, abort after root preparation and close after emission.
In the work profile, attempt the root, reserve a child, suspend and ping
the root, then attempt it again. Preparing the root and rejecting the
still-sleeping child exercises both work paths before emission and close.

## Rulings

R-079 corrects the grey-box abort observation from call entry to an accepted
abort. No allow-list entry.

## Verification and completion

The pinned server case is `pnpm flight server` in a source checkout. See also `react-tla explain build`. The checker starts a process for each target/mode and
runs the server and sink together. Writable backpressure and 3-byte feed
fragments are controlled separately from deferred promise settlement. The
fixtures exercise delayed attachment, two suspensions in one task,
independent fulfilment and rejection, and abort with two pending results,
a redundant abort and late notifications. The replay template uses three
slots, nine visible events, three attempts per task and the tokens
`"root"`, `"done"` and `"err"`. The negative controls truncate the word
before end and replace the prepared and emitted value with the empty
string. The event alphabet admits that string, but the grey replay
rejects the preparation step because the public `Offer` guard requires
the prepared value to be a member of `Values`. Run the four model profiles above individually with
`react-tla check --only <profile-name-without-.cfg>`.
See [conformance evidence](0091-flight-server.explainer.md#server-replay-evidence).

<!-- Ruling records -->

## R-079

MODEL-CORRECTION in the grey-box observation.
A probe at abort entry counted a redundant call as a second cancellation.
In `abort-pending`, the root is written, two promises are pending, and
abort produces one shared error and two aliases. Calling abort again
before drain and settling both promises after close produce no further
terminal rows. The projected result agrees on the pin and release in dev
and prod. The guard at
`Source packages/react-server/src/ReactFlightServer.js:8472@f732f2ad70f3`
returns before the abort transition for an already aborting or closed
request. The pin probe now records the transition after the guard. LLP
0091 B2 and B5 distinguish cancellation from a call that changes nothing.

## Server replay evidence

The original run used the Node webpack binding at the recorded source pin and release.

`pnpm flight server` uses a fresh Node process per target and mode.
Each runs the Node pipeable transport with a stub manifest and an in-process
writable with a one-byte high-water mark and delayed write callbacks.
Each write is fed to the fixture projector in three-byte pieces.
Producer timing is controlled by promise or observed-row checkpoints,
not by a chosen delay between settlements.

| Fixture | Observation in all four builds |
| --- | --- |
| Plain, late pipe | Exactly one root model row and normal end |
| Same-slot retry | Two suspensions, three attempts, one root outcome |
| Out-of-order settle | Root references both promises, the second rejects first, the first later delivers its value |
| Abort pending | The root is retained. A shared error and two aliases cancel the pending results. A repeated abort and late fulfilments add nothing |

The four public replays checked 27 distinct states each. Both pinned work
replays checked 39 distinct states each. All reached the observed end with
empty queues. A deliberately truncated plain trace was rejected by
`Replay`. Both the default checker and TLC 1.7.4 agreed. The release never
uses internal probes. The projector is for these benign textual fixtures,
not a decoder of the Flight grammar.

### Model checks

The existing `src/cli/model-check.mjs` runner, scoped to a temporary copy of this
leaf, passed four configurations and caught seven model mutants. TLC 1.7.4
also checked the four configurations independently.

| Configuration | Generated | Distinct | Depth | Left on queue |
| --- | ---: | ---: | ---: | ---: |
| Work model and refinement | 358932 | 186370 | 33 | 0 |
| Public contract | 464 | 332 | 8 | 0 |
| Alternate public bounds | 1464 | 1011 | 10 | 0 |
| Explicit caller at zero exploration budget | 7 | 7 | 7 | 0 |

### Source correspondence at f2e3c58a

| LLP rule | Checked property | Named control and remaining scope |
| --- | --- | --- |
| B1 | `RootedReservation` | The new reserved-slot replacement control exercises freshness and retention. The plain and out-of-order fixtures check root and reference identity. The TLA response carries opaque payload tokens, so it cannot establish reference publication or name correspondence for new value shapes. |
| B2 | `Accounting`, `AbortPreservesPrepared` | Lost suspension task and concurrent attempt controls exercise accounting. The new abort-payload overwrite control exercises the per-slot frame even before delivery. Rejected sleeping work and repeat abort with late fulfilments are fixture observations. There is no general notification or callback correspondence. |
| B3 | `Delivery`, `OutputAppendOnly` | Duplicate emission at both bounds and unresolved close exercise delivery. The new prefix replacement control exercises temporal retention independently of current-state row agreement. |
| B4 | `PublicRefinement`, `CallerProgress` | Boundary bypass and retained-outcome loss exercise the work projection and caller respectively. The zero-budget caller checks one enabled word. It makes no progress claim for arbitrary library schedules. |
| B5 | `Replay` | `reject-truncated` checks end, and `reject-unregistered-work-value` checks visible work event correspondence. The second control substitutes the empty token on both prepare and emit. That token is valid for a cancellation emit, but cannot prepare a value. |

The scoped everystate run checked four configurations and all ten named
model mutants. Configuration state counts matched the table above.
`pnpm flight server` checked four public and two pinned work replays, with 27 and
39 distinct states per replay respectively, plus both named replay
controls. These runs reused lock-identical dependencies and pinned build
artifacts. The sweep adds no runtime fixture cell.
