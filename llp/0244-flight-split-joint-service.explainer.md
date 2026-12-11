# Flight split endpoint service with a Promise, iterator and bit ledger

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, pinned experimental webpack Node development Flight
**Date:** 2026-12-11

## Intent and status

Extend LLP 0239's split greeting evidence with two finite successful
authors exercising the same paired response with ordinary, sequence,
console and ledger work in flight. Both use a write-only server debug
destination, synchronous main pipe, and a client attached to both readers.

## Behaviour

### B1: Account for one joint author in two ledger profiles

Prose-only. A root record exposes the data and total of one
`captureLedgers` wrapper around `Greeting`. The component returns an
unkeyed `span` with text `hello`, one successful native Promise prop
fulfilling to `{value: 'ordinary'}`, and one single-shot async iterator
prop yielding `'item'` and returning `'return'`. It logs one marker with
a fresh empty Uint8Array. The stack filter admits only the fixture file.
The empty profile declares the bit ledger without writing. The write
profile adds one bit within the captured component. The Promise settles
after the initial render turn. The fixture releases the generator's first
yield after the main writable receives the ordinary result.

The recognizer checks the two words and their wire ID relationships. Ledger
and ordinary identifiers occupy the same server reservation space here.
Ledger unit IDs can also identify model rows, so a unit declaration is distinct
from a model publication at the same ID.

| Endpoint | FIFO rows by role |
| --- | --- |
| Main | Bit type K, total Y, parent Q, capture Q, optional bit Z, capture F, host D, iterator x, host model, root model, Promise result, item T, return model, iterator C |
| Debug | Origin N, owner model, console stack, empty frame, alias, console W, host stack |

The capture Q names the Y total and is a child of the root unit. Z writes
the declared bit at the capture unit. F names the owner and host stack
IDs, also used by the host model. The root names the captured host and the
total. The host names the ordinary Promise and iterator, and C names the
return model. W names the same owner as the host, its own console stack
and the alias of the empty view. Both producer destinations finish, debug
before main in these captures. Each replay preserves the entire byte word
of each endpoint in FIFO order.

### B2: Observe each role at its service cut

Prose-only. The adapter partitions the checked captures as follows.
EOF is a separate action after a reader's last input.

| Reader | Ordered delivery actions |
| --- | --- |
| Main | Initial prefix through root, Promise result, T header and first two payload bytes, remaining two payload bytes, return model, C, main EOF |
| Debug | Prefix through the empty frame comma, alias, W, host stack, debug EOF |

Each early-demand replay probes the host through `React.Children.forEach`
at every cut. Once that traversal succeeds, it subscribes to the Promise
and total and issues three real `next()` calls on the iterator. A call
whose prerequisite already arrived is serviced from retained input.

- Host traversal needs the main prefix and debug host stack. The Promise
  result needs its own main row and becomes readable independently of the
  iterator payload and terminal when the host is accessible.
- The first item needs its complete T frame. The second call waits for C,
  including at the cut with the return model already delivered. The third
  call returns done with an undefined value. The reserved surplus result
  has no own value member, while the call issued after C has one, as in
  LLP 0155. The check covers both shapes.
- The console marker is emitted once at W with replay enabled, including
  with main still undelivered or the host stack still missing. The alias
  cut supplies the frame's same-reader suffix and alias. Delivering main
  while debug is parked at the comma supplies neither. Replay off
  suppresses the marker and leaves the tested app and ledger cuts intact.
- The total waits through all complete input before main EOF, even when
  debug has ended. Main EOF publishes the expected false or true total
  once it can be read, including with the debug reader still open.
  If main EOF precedes the host stack, the harness first reads the total
  after host traversal becomes available. The host, ordinary result and
  complete sequence can all be observed before either EOF, and all
  designated observations can be obtained with first app demand after
  both EOFs. The internal call to close the response is a source
  correspondence under LLP 0095 B1.

## Boundary contract

Only the two original complete words per author are delivered. The
exhaustive domain is the shuffle of the stated reader milestones with
early demand and normal turn service, plus two endpoint-first late-demand
runs per replay setting. Within a reader's FIFO, W precedes the host stack,
so the host-before-W publication order cannot occur for these captures.
The trace also fixes the ledger delta before the app model. The active
ledger evidence is one bit capture with one optional write, and covers
neither a later delta nor nested captures, reuse totals or forwarded
totals. Each wider case needs its own admissible author and ownership and
service argument. Neither arbitrary byte partitions nor all eligible
authored graphs follow from the finite shuffle.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:8078@f732f2ad70f3`
  supplies the ledger queue priority before model rows.
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  supplies one parser state per reader over a shared response.
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:130@f732f2ad70f3`
  distinguishes the main-end total service from the second-end close.
- `Source packages/react-client/src/ReactFlightClient.js:4466@f732f2ad70f3`
  settles the recorded totals at main end.
  `Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3`
  gates W replay and initializes its console prerequisites.

## Invariants

No new paired TLA property. LLP 0095 covers the abstract endpoint close
and independent publication rules under its fixed-graph premises.
LLP 0119 covers the split greeting model used by LLP 0239.

## Model

A trace is a shuffle of seven main actions and five debug actions with
their local orders preserved. Choosing the seven main positions
determines each trace uniquely, giving 792 schedules per author and replay
setting. The adapter runs each schedule against a fresh public decoder
and checks the readiness predicates and values at every cut. It runs two
additional schedules per author and replay setting with app demand
deferred until both ends. This gives 3,176 deliveries, all successful.
The existing split greeting model was rerun with everystate 0.4.7.
Its main, alternate and zero configurations reached 72, 256 and 28
distinct states, and all nine registered controls gave their expected
violations. That model covers the LLP 0239 greeting, while the new
enumeration exercises the joint roles directly in the pinned decoder.

## Rulings

Proposed Q69 ruling for the complete healthy main/debug producer row.
Close at the union of LLP 0239's exact greetings and LLP 0244 B1–B2's two
joint profiles, for their checked FIFO deliveries, both replay settings
and stated demand. Credit reaches authored endpoint ownership, host
traversal, successful ordinary fulfillment, single-shot sequence yields
and completion, marker replay and the declared bit total with or without
the captured write. Main EOF serves the total and either reader may
deliver the second EOF. The broader eligible-graph row still needs
across-word ownership and service evidence for other debug dependencies,
writers and ledger topologies. App equality makes no claim about
diagnostic equality.

## Verification and completion

Use lock-matched dependencies and the existing stamped Flight variants.
The Node v24.22.3 run produced 230 and 241 main bytes respectively.
Debug lengths and hashes incorporate diagnostic time and source
locations. The script prints the endpoint cuts, hashes, build hashes and
delivery counts.

```sh
pnpm --config.verify-deps-before-run=false --offline run check:llp-refs
pnpm --config.verify-deps-before-run=false --offline run check:pairing
pnpm --config.verify-deps-before-run=false --offline exec sh scripts/check-flight-split-greeting.sh "$report_dir"
NODE_ENV=development pnpm --config.verify-deps-before-run=false --offline exec node scripts/check-flight-complete-endpoints-source.mjs "$artifact_dir"
NODE_ENV=development pnpm --config.verify-deps-before-run=false --offline exec node scripts/check-flight-split-joint-source.mjs "$artifact_dir"
```
