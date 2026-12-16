# Dense root with one repeated Promise

**Type:** Explainer
**Status:** Active
**Systems:** Flight producer, Node transport and ordinary client
**Date:** 2026-12-11

## Intent and status

Close the producer and demanded observation for the bounded Q69 profile
of [LLP 0112 B8](0112-flight-ordinary-end-to-end.explainer.md#b8-reusing-one-ordinary-promise-records-an-undeclared-ledger-edge).
This is the matrix row immediately after R-088, not an extension of
R-088's renderer result or a proof of active ledger capture.

## Behaviour

### B1: Drain two ordinary owners and observe both aliases

Use the experimental, non-profiling webpack Node production bundle at
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, with ledgers enabled. The
author is a fresh ordinary dense `[p, p]`, where `p` is one fresh native
Promise that settles once to `'$🍐'`. Use the unmodified inputs,
ordinary pipe/reader and normal Node, async-context, accepting sink,
FIFO and nonreentrant consumer premises of LLP 0112 B8. There are no
other producers, captures, totals, writes, or debug or partial routes.
Demand is one direct root subscription and one direct successful
subscription through **each** returned position, in either order.
They can precede or follow result receipt and clean EOF. Service of
settlement, transport and these subscriptions is owed.

The first encounter reserves one strong task at 1. The second returns
that task's reference and buffers edge 0 → 1, with no declaration, row,
reservation or debt. The only emitted rows are `0:["$@1","$@1"]\n`
and `1:"$$🍐"\n` in that order. Before normal end, both obligations
are paid exactly once. The reader exposes a dense array with one
retained result handle in both positions. Both designated callbacks
receive the fixed string, even when first demanded after clean EOF.

TLA tree/l4/flight-wire/FlightDensePromise.tla#Ledger

TLA tree/l4/flight-wire/FlightDensePromise.tla#BufferedEdge

TLA tree/l4/flight-wire/FlightDensePromise.tla#Undeclared

TLA tree/l4/flight-wire/FlightDensePromise.tla#Fifo

TLA tree/l4/flight-wire/FlightDensePromise.tla#Alias

TLA tree/l4/flight-wire/FlightDensePromise.tla#Observation

TLA tree/l4/flight-wire/FlightDensePromise.tla#Complete

## Sources

[LLP 0112 B8](0112-flight-ordinary-end-to-end.explainer.md#b8-reusing-one-ordinary-promise-records-an-undeclared-ledger-edge)
derives the pinned call paths and regular output word.
[LLP 0100](0100-flight-row-completion.explainer.md) supplies byte framing.

- `PublishRoot` projects the synchronous array walk, including discovery,
  dedupe replacement and edge recording, into one step. Neither native
  reaction can interrupt it. Settlement can precede discovery, but
  notification and result publication cannot. Null declarations make
  both ledger completion sites inert, so the retained edge is not
  a third writer and never participates in close. `refs` projects the
  dirty-unit list and its buffered targets to ordered source–target
  pairs. It is independent of the two published Promise tokens.
  `declarations` lists declared units, while `nextId` and `debt`
  track `nextChunkId` and `pendingChunks`.
- `Offer` pays the regular FIFO prefix available to a flush. The complete
  word fits the real Node view. `End` abstracts normal server close,
  after the second row is paid. The queue between server offer and
  client receipt is implicit in the two prefix counters. Pending
  scheduled jobs that do not change these counters or publish a row
  are erased.
- Each nonempty FIFO delivery increases the consumed prefix by any
  positive number of offered bytes. In the exact word the only row
  ends are cumulative offsets 16 and 27. LLP 0100 and the pinned
  untagged JSON dispatch yield those same recipes under every
  partition, including splits inside UTF-8. The state records byte
  progress and its effects on complete rows, with row content fixed
  by the word. EOF is ordered after both rows and server end.
- A root revival and result receipt both refer to map entry 1.
  The first lookup can create that entry pending. Receipt creates a
  recipe at 1 if absent or installs it in the pending entry without
  replacing the handle. A direct subscription initializes the recipe
  once and then gets the stored result. The client close with both
  rows retained neither poisons the handle nor stands in for callback
  delivery. The paired producer/client IDs compare authored roles,
  not server Promise objects against client objects.
- The abstraction can interleave delivery, recipe initialization
  and callbacks more finely than a Node call stack. It splits
  synchronous receipt/read operations into receipt, exposure,
  initialization and notification, preserving their order where
  they affect an individual callback. Unobservable scheduling edges,
  including the status reaction and weak fairness of specific Node
  queues, are not checked as host implementation claims.

## Invariants

- INV-DENSEPROMISELEDGER TLA tree/l4/flight-wire/FlightDensePromise.tla#Ledger
- INV-DENSEPROMISEEDGE TLA tree/l4/flight-wire/FlightDensePromise.tla#BufferedEdge
- INV-DENSEPROMISEUNDECLARED TLA tree/l4/flight-wire/FlightDensePromise.tla#Undeclared
- INV-DENSEPROMISEFIFO TLA tree/l4/flight-wire/FlightDensePromise.tla#Fifo
- INV-DENSEPROMISEALIAS TLA tree/l4/flight-wire/FlightDensePromise.tla#Alias
- INV-DENSEPROMISEOBSERVATION TLA tree/l4/flight-wire/FlightDensePromise.tla#Observation

## Model

The finite state graph independently schedules settlement, attach,
publication and notification, flush, delivery, EOF, the root demand
and two indexed result demands. The real byte sizes are included.
Every positive prefix extension is checked. Adjacent deliveries can
coalesce across the row boundary, and no partition count or particular
cut is assumed. The pure recipe action binds each position, while the
role invariant distinguishes a correct alias from two equal aliases
to the wrong owner. Safety has no fairness.

The separate liveness config applies weak fairness to the disjunction
of owed actions. No infinite sequence of changing steps can starve
an action. Each increases a one-shot flag, monotone set, row or byte
prefix, cell stage, or callback progress. A maximal incomplete prefix
has an owed successor, and waiting forever there violates fairness.
`Complete` checks root, both callbacks and EOF together, so drain alone
does not pass. In the unowed control, the second indexed demand
remains legal but is excluded from service and a stuttering suffix
can leave that callback unfulfilled.

In `FlightDensePromise.cfg`, `Ledger` and `BufferedEdge` compare the
pre-publication and post-publication states, `Undeclared` holds at every
step, and `Fifo` bounds the offered rows, received bytes and both ends.
`Alias` compares equality of the two exposed handle roles.
`Observation` also checks which role they share, the cell stage at each
receipt frontier, and the value granted at each issued slot. A root
demand at byte 16 reaches a pending cell, followed by receipt through
byte 27 and initialization. With demand deferred through EOF, the same
receipt instead reaches an undemanded recipe that can still initialize.
The separate `FlightDensePromise.alt.cfg` checks `Complete` under
`Fair`, including both slots and EOF.

## Rulings

The checked producer and demanded observations above are accepted at
this [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) bound. The producer evidence now includes the internal
buffered foreign-unit edge. No broader Q60 cutoff is asserted. Repeated
unbounded client subscriptions, arbitrary consumer code, other strings, larger arrays,
distinct tasks, changed configs and hosts, pressure cuts, abnormal or
partial end, declared/active ledgers and subsequent rendering are not
part of the ruling. In particular this does not close any capture
profile.

## Verification and completion

Use local stamped artifacts and the existing native everystate 0.4.7.
The model runner saves each generated config and log. The source
runner saves the loaded bundle hashes, producer snapshots and JSONL
observations and checks the traces with `everystate conform`, with no
hidden steps.

```sh
pnpm --offline --config.verify-deps-before-run=false flight dense-promise -- <new-model-report-dir> <native-everystate>
pnpm --offline --config.verify-deps-before-run=false flight dense-promise-source --mode production -- <stamped-.react-dir> \
  <new-source-report-dir> <native-everystate>
pnpm --offline --config.verify-deps-before-run=false check llp-refs
pnpm --offline --config.verify-deps-before-run=false check pairing
```

Both safety and liveness exhausted 3,772 generated and 414 distinct
states, depth 17. Each finished in under one second. Reported
distinct/generated action coverage, aggregating indexed actions as
reported by the engine:

| Action | Distinct / generated | Action | Distinct / generated |
| --- | ---: | --- | ---: |
| Settle | 1 / 46 | Attach | 2 / 12 |
| PublishRoot | 4 / 8 | Ping | 2 / 42 |
| PublishResult | 3 / 42 | Offer | 4 / 46 |
| End | 1 / 112 | Receive | 118 / 3128 |
| EOF | 1 / 14 | DemandRoot | 137 / 137 |
| ExposeRoot | 29 / 29 | Demand | 93 / 128 |
| Initialize | 6 / 9 | NotifyOne | 12 / 18 |

There are no unexercised positive actions. The independent producer
controls omit the buffered edge, declare unit 0 without adding debt,
and add debt without declaring a unit. They fail at BufferedEdge,
Undeclared and Ledger respectively. The prior combined declaration
and extra debt control still fails at Ledger. The prior wrong-role
publication, early end, cloned handle, equal aliases to the wrong
role, wrong result, loss of an undemanded recipe at EOF, and unowed
second-slot demand controls still fail at Fifo, Fifo, Alias,
Observation, Observation, Observation and Complete respectively.

The stamped Node run conformed 87 traces. Three producer schedules
cover pre-settlement, attach before result publication, and attach
after both publications. They record two allocations, two model
attempts, the one result ping, exact published models, complete write
prefixes and normal end. Each captured word is replayed to the pinned
reader using all 26 two-piece cuts, single-byte delivery, coalesced
delivery and a whole-row split with both waiters subscribed before
the result. The cases include a waiter before receipt and another
after EOF, both before receipt, both after receipt but before EOF,
and first root demand after EOF. The client checks the actual row
dispatch, status and one-time initialization, exact JS array identity
partition, both callback values and clean close. Corrupting a
conformance observation to split the alias is rejected at root
exposure. Independently corrupting the edge, declaration or debt
observation is rejected at root publication.

The producer probe evaluates an in-memory copy of the stamped Node
production bundle with read-only hooks and unchanged dependency
resolution. The ordinary trace and bytes match the
original stamped bundle run without the added hooks. The hooks verify that task 1's
creator is the actual root unit and that the foreign-reference arm
changes the dirty-unit buffer from empty to exactly `[[0, 1]]`.
The edge operation leaves the next ID and pending debt at 2, without
a declaration table, declared unit, forwarded total or queued ledger
chunk. Those checks continue at model publication, ledger completion,
flush and normal close. The edge remains buffered at close, when the
ordinary debt is zero. The root publication, flush and close trace
observations use the sampled fields, not values reconstructed from
the wire tokens. These finite traces validate the pinned seam, not
the schedule quantification.

### Historical source replay

This section owns the historical capture-family source recipe, including
the separate invocation with the trailing `pressure` argument.

The commands above use the [checkout pin](../react.sha). For the
historical `f732f2ad70f3` bundle hashes and observations, use artifacts
whose build stamp, Flight stamp and React HEAD all match that pin.
Set `s32_artifacts` to the absolute path to those stamped artifacts.
Extract the historical launchers and models from the current checkout,
then run the relevant launcher from the extracted directory. Keep
each report path unused before its run.

```sh
s32_checker="$PWD/node_modules/.bin/everystate"
s32_archive=$(mktemp -d)
s32_report=$(mktemp -d)
git archive 'd5a96215^' react.sha scripts tree/l4/flight-wire |
  tar -x -C "$s32_archive"
(
  cd "$s32_archive"
  NODE_ENV=production pnpm exec node scripts/check-flight-dense-promise-source.mjs \
    "$s32_artifacts" "$s32_report/dense-promise" "$s32_checker"
  NODE_ENV=production pnpm exec node scripts/check-flight-capture-family-source.mjs \
    "$s32_artifacts" "$s32_report/capture-family" "$s32_checker"
  NODE_ENV=production pnpm exec node scripts/check-flight-capture-family-source.mjs \
    "$s32_artifacts" "$s32_report/root-pressure" "$s32_checker" pressure
  NODE_ENV=production pnpm exec node scripts/check-flight-capture-pressure-source.mjs \
    "$s32_artifacts" "$s32_report/capture-pressure"
  NODE_ENV=production pnpm exec node scripts/check-flight-addressable-dag-source.mjs \
    "$s32_artifacts"
  NODE_ENV=production pnpm exec node scripts/check-flight-joint-root-source.mjs \
    "$s32_artifacts"
  NODE_ENV=production pnpm exec node scripts/check-flight-joint-production-source.mjs \
    "$s32_artifacts" "$s32_report/JointProductionWords.tla"
  NODE_ENV=development pnpm exec node scripts/check-flight-metadata-ledger-source.mjs \
    "$s32_artifacts"
)
```

The joint-production output argument names a file. The metadata launcher
with only the artifacts argument runs the full development capture and
replay matrix. Commands for the current pin use the `pnpm flight`
dispatcher in the current checkout.

Historical checker SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.
