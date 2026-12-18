# Flight mixed iterator site-pair callback bounds

**Type:** Explainer
**Status:** Draft
**Systems:** finite verification, LLPs 0156 and 0157, pinned webpack Node main production Flight

## Intent and status

Propose bounded credit for the attachment and callback cells of LLPs 0156
and 0157. Use the four successful root words and fixed call programs of
the [owed-initialization evidence](0156-flight-multiple-iterator-fields.explainer.md#finite-verification-finite-ruling-for-mixed-root-owed-initialization).
The [site-pair evidence](0253-flight-mixed-site-pair-callback-bound.explainer.md#proposed-finite-ruling-for-mixed-iterator-attachments-and-callbacks)
gives the source correspondence and replay procedure.

## Behaviour

### B1: Select cells for two registrations

Keep every issued call in the fixed program, all logical dispatch rows,
and healthy EOF. Start at root grant with all readers acquired. Each
of exactly two independently timed registrations selects an issued site.
Allow both registrations on one site and both temporal orders. Each can
be a direct successful listener or a native Promise adoption with one
reaction.

Before local C, a call reserves its handle and ordinal. After C, an
ordinal within the frozen buffer retains that key, including a surplus
reserved by an earlier reader. A call beyond that buffer gets its own
site key. An attachment leaves the selected keys, calls, and row positions
independent of listener timing.

TLA tree/l4/flight-wire/FlightMixedSitePairs.tla#Selection

### B2: Dispatch direct callbacks and queue native reactions

A direct attachment on a ready result runs inline. A pending direct
listener runs when its result is released. Each modeled direct listener
performs one nested direct attachment on the same ready result before
returning. The variant with an ordinary direct listener erases the
nested and return markers, preserving the two top-level registrations.
Pending listeners on one cell run in attachment order. At C,
the terminal is released first, followed by reserved surplus cells in
ordinal order. Definition and writer rows do not release cells.

Each native adoption adds a FIFO assimilation job J1, which attaches its
own resolver or resolves immediately if its result is ready. Resolution
appends its reaction J2. J2 runs only through FIFO service. Direct
listeners and native resolvers share the pending list, and registration
identity is preserved even when both select one cell. Each observer
records its result and the direct return order. Registrations are
independently prescribed and callbacks issue no demand or further adoptions.

TLA tree/l4/flight-wire/FlightMixedSitePairs.tla#Order
TLA tree/l4/flight-wire/FlightMixedSitePairs.tla#JobState
TLA tree/l4/flight-wire/FlightMixedSitePairs.tla#Delivery

### B3: Complete both registrations

Weak fairness of caller issue, each enabled registration, each lane's
dispatch, EOF, and service of the FIFO head suffices for all calls to
issue, EOF to occur, and both registrations to be served.

TLA tree/l4/flight-wire/FlightMixedSitePairs.tla#Complete

## Model

`FlightMixedSitePairs` ranges over both site/kind assignments and
schedules. The row lock keeps each writer/definition block contiguous.
Issue and registration may interleave with dispatch and projected native
jobs. On each row step the order oracle checks the direct delivery
sequence and the appended native jobs as separate projections of the
released listeners. The ordering between a synchronous direct call and
an internal native resolve within that write uses the source argument.
The replay compares direct delivery and native reaction at their
observable boundaries, along with payload, own-property shape, and
JavaScript chunk and result identity.

## Rulings

**LLP 0156 checked-bound ruling.** Close the successful attachment and
callback cells for the main and alternate single-shot programs with
seven call sites each, under B1–B3.

**LLP 0157 checked-bound ruling.** Close the successful attachment and
callback cells for the repeatable main and alternate programs with ten
and seven call sites respectively, under B1–B3. This includes a retained
surplus shared by two readers in main and distinct post-close fast calls.

The bound covers exactly two passive top-level registrations per
execution. The existing designated one-adoption programs and the direct
program with reentrant same-cell attachment retain their separately checked
scope in LLP 0156 B42 and B44 and LLP 0157 B24 and B26. The earlier designated
two-adoption programs retain their scope in LLP 0156 B45 and LLP 0157 B27.
The reentrant `next()` check in
[LLP 0155 B10](0155-flight-iterator-surplus-next.explainer.md#b10-a-bounded-model-of-the-controller-and-its-reader) retains its own
close-wake program. These are fixture bounds. Observer-list cutoffs,
composition, and decoded convergence lifts remain outside the proposals.

## Verification and completion

This section owns the shared mixed-site-pair model and source replay
recipes. Keep each run tied to its recorded archive and worker arguments.

The [site-pair evidence](0253-flight-mixed-site-pair-callback-bound.explainer.md#checks)
records the exhaustive model result, the independent controls, and the
pinned replay. At evidence commit `4990f804`, use the direct launchers:

```sh
pnpm exec node scripts/check-flight-mixed-site-pairs-tla.mjs "$everystate" 6
pnpm exec node scripts/check-flight-mixed-site-pairs.mjs
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-site-pairs-source.mjs "$artifacts" "$everystate"
```

Use Everystate 0.4.7 and a `.react` directory stamped
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Run LLP reference and pairing checks with the model.

### Replay at `9637fccc`

For the LLP 0156 and LLP 0157 site-pair source runs, use the lock-matched
checkout at `9637fcccd3b7f5898644af5338f4bc4d245b8778` and its Flight
artifacts stamped at `f732f2ad70f3334c7631b4cf7da413b0471521ea`. Set
`artifacts` to that `.react` directory and `checker` to the native
Everystate 0.4.7 executable. Run from that archive:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-site-pairs-source.mjs \
  "$artifacts" "$checker"
```

<!-- Ruling records -->

## Proposed finite ruling for mixed iterator attachments and callbacks

The [two finite verification proposals](0253-flight-mixed-site-pair-callback-bound.explainer.md)
start from unpublished base `3c6f50c` and cover the successful attachment
and callback cells for LLPs 0156 and 0157. Use the four
successful production webpack Node main roots and fixed call programs
of the [owed-initialization ruling](0156-flight-multiple-iterator-fields.explainer.md#finite-verification-finite-ruling-for-mixed-root-owed-initialization).
The four programs have 7, 7, 10 and 7 sites respectively. A site is one
issued no-argument `next()` on its designated cursor, including a
terminal or surplus call. All readers are acquired at root grant. Keep
the captured logical rows, per-handle job blocks, main dispatch and
healthy EOF of the prior evidence. Use the pinned ledger-on profile
with no authored ledger use.

At any issued site the caller may attach a direct successful listener
or use the returned chunk as the argument to native `Promise.resolve`
and observe that promise with one native reaction. Each direct listener
may make one nested direct attachment to the same ready chunk. The
nested listener returns synchronously. The caller and observers are
passive with respect to Flight and scheduling: attachment timing is
independently designated, and observers only record the received
result and synchronous return order. In particular they do not issue
calls, mutate the value or chunk, schedule further adoptions or use one
observation to decide another registration.

Check exactly two top-level registrations, each with its
own site and kind. Include the diagonal so two registrations may use a
single site. Both registration orders are explored after the relevant
sites are issued. The one-registration case is the prefix or erasure of
a two-registration case. Each distinguished direct registration has a
nested attachment and return marker. Erasing those two events gives the
passive direct-only variant. This bound keeps all calls and rows even
when their observations are erased.

### Source correspondence

- **Cell selection survives erasure.** Calls and dispatch alone
  determine reservations and the frozen length. A retained chunk is
  keyed by handle and ordinal. A fast result has a private call-site
  key. Every participating reader has at most one surplus call, so
  counting the last call at that site does not assume that a fast call
  advances a cursor. Observer erasure keeps the exact ownership and
  equivalence of any selected pair. It also keeps the first reader's
  reservation when a later repeatable reader selects that surplus
  ordinal after close or EOF. See
  `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`.
- **Direct delivery survives erasure at the event boundary.** On
  these words earlier rows satisfy every decode dependency of the
  released cell. Removing the first observer may defer initialization
  of a resolved recipe until the next one attaches. The retained
  observer still gets the same kind, value and own-property shape in
  that attachment or dispatch, and remaining observers of that cell
  get the same allocation. This identifies the retained allocations up
  to renaming across executions. Raw status and initialization timing
  are outside the reduction. Pending listener deletion restricts the
  original list order. Once initialized, nested direct attachment
  runs within its enclosing callback. The close loop serves the
  terminal before the reserved suffix, in ordinal order, even when a
  suffix listener was registered first. An outline writer alone does
  not release a result. See
  `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`.
- **Native delivery survives queue restriction.** Each adoption
  schedules its own assimilation job J1. It attaches a resolve
  listener when pending and otherwise queues the reaction J2. Dispatch
  or inline resolution appends J2 in the order those resolves occur.
  Removing an adoption deletes its J1, pending listener and J2.
  FIFO head removal and append commute with this restriction. At C the
  append order uses ordinal first and listener order within that
  ordinal. Two aliased adoptions have separate queue entries and
  reaction obligations. The runner uses the same J1/J2 correspondence
  as the [earlier native evidence](0156-flight-multiple-iterator-fields.explainer.md#native-adoption).
  The abstract scheduler permits caller and row steps between projected
  jobs, giving a safety overapproximation of native turns.

The list and queue correspondence explains the two-registration model.
It supplies no observer-list cutoff.

### Checks

[FlightMixedSitePairs](../tree/l4/flight-wire/FlightMixedSitePairs.tla)
checks selection against a frozen high-water mark, wake order against
an independent ordinal-interval walk, delivery against the pre-step queue
and listener obligations, and completion under weak fairness. Each of
the 556 initial configurations fixes two sites and two kinds. Everystate
0.4.7 exhausted 879,683 distinct states and generated 2,366,838 states
including duplicate visits. The model stores the last step's delivery
events, accounting for the extra distinct states relative to the JS graph.

The TLA+ controls substitute registration order for close order in each
profile, drop the retained-surplus lookup in repeatable main, omit a J2
delivery marker, and remove fairness of FIFO service. The first four
violate Order, the lookup fault violates Selection, the missing delivery
violates Delivery, and the unfair service run violates Complete.

The [pair checker](../scripts/flight/iterators/mixed-site-pairs.mjs)
executes a finite graph search in JavaScript, using the shared producer
fixture. It exhausts logical block merges, caller and observer actions,
both jobs and EOF. State counts sum the individually explored
site/kind configurations. The order oracle independently walks the
released ordinal interval and the pre-dispatch listener list. The graph
checks logical keys and delivery events. The pinned replay checks payload
and actual JavaScript object identity. Each
profile detects the control that uses registration order across cells
at C. Each reaches pending direct listeners on siblings and both
sibling-first reaction orders with competing native adoptions.
Repeatable main reaches shared retained surplus and distinct fast
results.

| Profile | Site/kind configurations | Reachable states | Edges | Pinned replays |
| --- | ---: | ---: | ---: | ---: |
| LLP 0156 main | 112 | 125128 | 345708 | 560 |
| LLP 0156 alternate | 112 | 248424 | 733736 | 560 |
| LLP 0157 main | 220 | 230674 | 646136 | 1320 |
| LLP 0157 alternate | 112 | 61074 | 163074 | 560 |
| Total | 556 | 665300 | 1888654 | 3000 |

The [pinned replay](../scripts/flight/iterators/mixed-site-pairs-source.mjs)
captures each existing producer fixture and compares the literal bytes.
For every site/kind configuration it samples pending attachments,
reversed handle blocks and registration order, dispatch before J1,
attachment when ready during the word, and attachment after EOF.
Repeatable main adds the split where A issues before C and the peers
issue after EOF. Reversed blocks are client-side replay of captured
rows. Public calls check chunk and result identities across the whole
program, exact result shape and payload, one callback argument and its
receiver, inline nested delivery, distinct native promises and reaction
order across service checkpoints. A fresh surplus has an own `value`
of undefined. A retained surplus has no own `value`. Native jobs are
observed in batches at checkpoints. The replay advances the projected
J1/J2 steps in FIFO order and checks their combined delivery events
against the observed batch. It checks each complete projected trace
against the TLA+ spec with zero hidden steps.
The earlier 18 direct, 57
one-adoption and 24 designated two-adoption traces also replayed
against their existing everystate 0.4.7 specifications with zero hidden
actions. Those checks include the original three-direct case.

```sh
pnpm --config.verify-deps-before-run=false --offline flight mixed-site-pairs-tla -- <everystate-0.4.7> 6
pnpm --config.verify-deps-before-run=false --offline flight mixed-site-pairs
pnpm --config.verify-deps-before-run=false --offline flight mixed-site-pairs-source --mode production -- <pinned-.react> <everystate-0.4.7>
```

The closure proposal applies only at this four-program bound. Other
call programs, reentrant demand, other observer effects, arbitrary byte
partitions and development remain outside it. Composition and decoded convergence stay
frozen.
