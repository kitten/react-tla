# Proposed finite ruling for mixed iterator attachments and callbacks

The [two Q69 proposals](../../llp/0253-flight-mixed-site-pair-callback-bound.explainer.md)
start from unpublished base `3c6f50c` and cover the successful attachment
and callback cells for LLPs 0156 and 0157. Use the four
successful production webpack Node main roots and fixed call programs
of the [owed-initialization ruling](flight-mixed-owed-evidence.md).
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

## Source correspondence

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
  as the [earlier native evidence](flight-mixed-callback-evidence.md#native-adoption).
  The abstract scheduler permits caller and row steps between projected
  jobs, giving a safety overapproximation of native turns.

The list and queue correspondence explains the two-registration model.
It supplies no observer-list cutoff.

## Checks

[FlightMixedSitePairs](../../tree/l4/flight-wire/FlightMixedSitePairs.tla)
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

The [pair checker](../../scripts/check-flight-mixed-site-pairs.mjs)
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

The [pinned replay](../../scripts/check-flight-mixed-site-pairs-source.mjs)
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
pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-mixed-site-pairs-tla.mjs <everystate-0.4.7> 6
pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-mixed-site-pairs.mjs
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-mixed-site-pairs-source.mjs <pinned-.react> <everystate-0.4.7>
```

The closure proposal applies only at this four-program bound. Other
call programs, reentrant demand, other observer effects, arbitrary byte
partitions and development remain outside it. Composition and Q61 stay
frozen.
