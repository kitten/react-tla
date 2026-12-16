# Flight split endpoint service with a Promise, iterator and bit ledger

**Type:** Explainer
**Status:** Active
**Systems:** Q69, pinned experimental webpack Node development Flight
**Date:** 2026-12-11

## Intent and status

Extend LLP 0239's split greeting evidence with two finite successful
authors exercising the same paired response with ordinary, sequence,
console and ledger work in flight. Both use a write-only server debug
destination, synchronous main pipe, and a client attached to both readers.

## Behaviour

### B1: Account for one joint author in two ledger profiles

Prose-only for byte recognition and ID relationships. A root record exposes the data and total of one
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

The adapter partitions the checked captures as follows.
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

TLA tree/l4/flight-wire/FlightSplitJoint.tla#GrantCut checks that each grant
is available only at its designated cut and is present by the end of that
turn. TLA tree/l4/flight-wire/FlightSplitJoint.tla#GrantValue checks the
values and the reserved versus post-C surplus shape.
TLA tree/l4/flight-wire/FlightSplitJoint.tla#ReplayCut checks the debug
suffix and single marker at W in both replay settings.
TLA tree/l4/flight-wire/FlightSplitJoint.tla#EndCut checks main EOF total
readiness and the second-end response close.

### B3: Drain the joint obligations

The response retains received milestones until demand. A turn services all
eligible app observations before advancing either endpoint. Host traversal
starts the Promise and total subscriptions and all three calls together.
Once a grant is made, later deliveries preserve it. With weak fairness of
the finite advancing steps, each open turn settles and both readers end
with every app grant observed.
TLA tree/l4/flight-wire/FlightSplitJoint.tla#JointService checks turn
service and completion for the joint response.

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

- INV-SPLITJOINT-GRANT TLA tree/l4/flight-wire/FlightSplitJoint.tla#GrantCut
- INV-SPLITJOINT-VALUE TLA tree/l4/flight-wire/FlightSplitJoint.tla#GrantValue
- INV-SPLITJOINT-REPLAY TLA tree/l4/flight-wire/FlightSplitJoint.tla#ReplayCut
- INV-SPLITJOINT-END TLA tree/l4/flight-wire/FlightSplitJoint.tla#EndCut
- INV-SPLITJOINT-SERVICE TLA tree/l4/flight-wire/FlightSplitJoint.tla#JointService

## Model

The model starts with the words recognized by `cuts` in
[scripts/flight/split-stream/split-joint-source.mjs](../scripts/flight/split-stream/split-joint-source.mjs).
Its two reader cursors advance through the seven main and five debug
milestones in B2. Early demand permits each of the 792 FIFO shuffles.
The two late policies choose an endpoint to finish first and start app
demand after both ends. Each policy runs with both ledger authors and
both replay settings. Histories with identical retained facts, grants,
host demand cut and reader cursors share a state.

| Model role | Native observation or correspondence |
| --- | --- |
| Retained root and host stack | Successful `React.Children.forEach` and the host type, key and text |
| Ordinary row | Fulfillment of the host's ordinary Promise subscription |
| Item head and complete item | Pending first call at the split T frame and its fulfillment on the final payload bytes |
| Return row and C | Pending second and third calls through the return model, then their fulfillment at C |
| Host demand cut | Whether the third call reserved a result before C, observed via presence of its own value member |
| Debug comma, alias and W | No marker until W, followed by the single marker with an empty Uint8Array when enabled. The intermediate suffix fact represents the recognized same-reader input |
| Optional bit and main EOF | False or true total read through the root's total subscription, with readiness at the main end |
| Second EOF | Internal response close by source correspondence |
| Settled turn | The adapter's observation after delivery, host probing and normal turn service |

The model splits a turn into grant steps to check joint owed service.
The adapter observes settled cuts. The model abstracts the order of
callbacks inside a turn. This row-level model assumes the recognizer's
wire references, positive authored API and producer capture order. It
leaves arbitrary byte partitions, writer scheduling, additional app
demand patterns, additional authored graphs and wider ledger topology
outside the checked domain.

## Rulings

The complete healthy main/debug producer row closes under [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) at the union of LLP 0239's exact greetings and LLP 0244 B1–B2's two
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

The recorded native deliveries use archive `706f1d80` and Flight
variants stamped at its React pin `f732f2ad70f3`. With its locked
dependencies, run from that archive:

```sh
NODE_ENV=development pnpm exec node scripts/check-flight-complete-endpoints-source.mjs "$artifact_dir"
NODE_ENV=development pnpm exec node scripts/check-flight-split-joint-source.mjs "$artifact_dir"
```

The current abstract cases below use the current lockfile. The current
source cases require Flight variants stamped at the current `react.sha`.
The archived Node v24.22.3 run produced 230 and 241 main bytes respectively.
Debug lengths and hashes incorporate diagnostic time and source
locations. The script prints the endpoint cuts, hashes, build hashes and
delivery counts. The native joint adapter checked 3,176 deliveries.
Everystate 0.4.7 checked 1,620 distinct states for the paired model.
The independent controls cover cross-reader suffix, main-gated or
unconditional replay, missing host stack, replay-gated host, ordinary
waiting for C, partial item, premature terminal, erased reserved shape,
first-EOF response close, debug-EOF total, total waiting for both ends,
dropped bit and stranded ordinary service. The legacy greeting's main,
alternate and zero checks and nine controls remain in its own runner.

```sh
pnpm --config.verify-deps-before-run=false --offline run check llp-refs
pnpm --config.verify-deps-before-run=false --offline run check pairing
pnpm --config.verify-deps-before-run=false --offline flight split-joint -- "$joint_report_dir"
pnpm --config.verify-deps-before-run=false --offline flight split-greeting -- "$greeting_report_dir"
pnpm --config.verify-deps-before-run=false --offline flight split-joint-source --mode development -- "$artifact_dir"
```

For the current development `complete-endpoints-source` replay, see [LLP 0239](0239-flight-complete-endpoints.explainer.md#verification-and-completion).
