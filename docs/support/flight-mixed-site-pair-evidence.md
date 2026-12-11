# Proposed finite ruling for mixed iterator attachments and callbacks

At local base `b583540`, close both the attachments and callbacks cells
for LLP 0156 and LLP 0157 at the following Q69 bound. Use the four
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
observation to decide another registration. The observer list is finite.

Check at most two distinguished top-level registrations, each with its
own site and kind. Include the diagonal so two registrations may use a
single site. Both registration orders are explored after the relevant
sites are issued. The one-registration case is the prefix or erasure of
a two-registration case. Each distinguished direct registration has a
nested attachment and return marker. Erasing those two events gives the
passive direct-only variant. This bound keeps all calls and rows even
when their observations are erased.

## Pair reduction and source correspondence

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

These restrictions preserve the event projection for the selected
registrations. A wrong result, wrong route, missing delivery or duplicate
delivery has a single-registration witness. Wrong aliasing, a wrong
relative order and a lost registration through coalescing have a pair
witness. A nested event's order relative to its parent and return marker
is kept within the parent registration. Weak fairness for enabled issue,
registration, dispatch, EOF and service of the projected FIFO head suffices
for completion: every omitted job ahead of a retained one belongs to a
finite list and can delay it only until serviced. Each abstract
nonstuttering step increases a bounded rank, and every reachable sink
has both registrations served, all calls issued and EOF. This gives
per-registration completion for the finite observer list under the
stated service. It does not claim a reduction for effects that change
the call program, queue more work or make future registrations depend
on observations.

## Checks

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
observed in batches at checkpoints. The earlier 18 direct, 57
one-adoption and 24 designated two-adoption traces also replayed
against their existing everystate 0.4.7 specifications with zero hidden
actions. Those checks include the original three-direct case.

```sh
pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-mixed-site-pairs.mjs
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-mixed-site-pairs-source.mjs <pinned-.react> <everystate-0.4.7>
```

The closure proposal applies only at this four-program bound. Other
call programs, reentrant demand, other observer effects, arbitrary byte
partitions and development remain outside it. Composition and Q61 stay
frozen.
