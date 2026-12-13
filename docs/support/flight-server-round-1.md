# Plan 9 round 1 evidence

## Selection and builds

`pnpm view react-server-dom-unbundled versions` returned only
`0.0.1-security`. The query at `19.3.1` found no matching version.
The registry supplied `react-server-dom-webpack`, `react` and `react-dom`
at `19.3.1`, `react-reconciler` at `0.34.0` and `scheduler` at `0.28.0`.
`pnpm install --frozen-lockfile` succeeded. The unused webpack peer is
optional for this transport-only harness. Existing dependency resolutions
did not change.

`pnpm flight build` builds the Node server binding and the server-conditioned
React and React DOM bundles from
`f732f2ad70f3334c7631b4cf7da413b0471521ea` in development and production
using the existing experimental React checkout. The probe is restored out
of the checkout after the build. Runtime reports include the loaded bundle
hashes. Release reports verify the complete version tuple before running.

## Conformance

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

## Model checks

The existing `scripts/check.mjs` runner, scoped to a temporary copy of this
leaf, passed four configurations and caught seven model mutants. TLC 1.7.4
also checked the four configurations independently.

| Configuration | Generated | Distinct | Depth | Left on queue |
| --- | ---: | ---: | ---: | ---: |
| Work model and refinement | 358932 | 186370 | 33 | 0 |
| Public contract | 464 | 332 | 8 | 0 |
| Alternate public bounds | 1464 | 1011 | 10 | 0 |
| Explicit caller at zero exploration budget | 7 | 7 | 7 | 0 |

Vitest passed all 88 tests and the checker self-test passed all 20
controls. Pairing covers 372 properties and the LLP reference check covers
419 references. Raw local evidence and an audit checksum manifest are under
`.react/flight-r1/`. The existing gate and its snapshots are unchanged.
The round does not rerun the previous full gate, queue identity sweep, or
the Plan 8 TLC checks. No client, wire, action or exit review work is
included.

## Q68 post-completion sweep at f2e3c58a

| LLP rule | Checked property | Named control and remaining scope |
| --- | --- | --- |
| B1 | `RootedReservation` | The new reserved-slot replacement control exercises freshness and retention. The plain and out-of-order fixtures check root and reference identity. The TLA response carries opaque payload tokens, so it cannot establish reference publication or name correspondence for new value shapes. |
| B2 | `Accounting`, `AbortPreservesPrepared` | Lost suspension task and concurrent attempt controls exercise accounting. The new abort-payload overwrite control exercises the per-slot frame even before delivery. Rejected sleeping work and repeat abort with late fulfilments are fixture observations. There is no general notification or callback correspondence. |
| B3 | `Delivery`, `OutputAppendOnly` | Duplicate emission at both bounds and unresolved close exercise delivery. The new prefix replacement control exercises temporal retention independently of current-state row agreement. |
| B4 | `PublicRefinement`, `CallerProgress` | Boundary bypass and retained-outcome loss exercise the work projection and caller respectively. The zero-budget caller checks one enabled word. It makes no progress claim for arbitrary library schedules. |
| B5 | `Replay` | `reject-truncated` checks end, and `reject-unregistered-work-value` checks visible work event correspondence. The second control substitutes the empty token on both prepare and emit. That token is valid for a cancellation emit, but cannot prepare a value. |

The grey-box replay previously accepted a work result outside the configured
value domain when the emit repeated the same token. Reservations also carried
a payload ignored by the work model and forbidden by the contract. The
projector now emits the public reservation token. For each visible pinned
event, replay requires both the observed work action and the same labelled
`Offer` transition used by release replay. See
[projector](../../harness/flight-server.mjs),
[replay relation](../../tree/l4/flight-server/TraceFlightServer.tla) and
[controls](../../scripts/flight/server.mjs). The legacy work replay accepted
the new empty-token control through end.

The abort frame quantifies over all reserved slots in a transition, and the
output frame quantifies over all previous delivery positions. These checks
reuse the same properties at both public bounds instead of asserting each
cell of the slot, payload and scheduling product. A general reduction would
need a checked renaming argument fixing the distinguished root and empty
token, with payload renaming separate from slot count and retry depth.
Swapping the first and second child in a projected word would not by itself
check new React behavior. A second replay of the same labels or a larger
budget without an adequacy argument adds no general guarantee.

The public bounds are three slots, one value and nine events, and two
slots, two values and seven events. The work model uses three slots, two
values, nine visible events and three attempts per task. These finite runs
cover the work needed for the archived fixtures. The nine-event budget
can exclude an additional accepted abort after all three results have
already been prepared and emitted. The fixtures use children reserved by
the root. The work model can reserve from any running task, but its probe
projection has no parent identifier and the pinned replay only maps root
reservations. Fresh-reference correspondence for nested work, task to
callback correspondence beyond the archived fixtures, and fairness or
drain liveness remain open. No general slot, payload, or retry cutoff is
established.

The scoped everystate run checked four configurations and all ten named
model mutants. Configuration state counts matched the table above.
`pnpm flight server` checked four public and two pinned work replays, with 27 and
39 distinct states per replay respectively, plus both named replay
controls. These runs reused lock-identical dependencies and pinned build
artifacts. The sweep adds no runtime fixture cell.
