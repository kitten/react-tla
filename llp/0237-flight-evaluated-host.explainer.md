# Flight evaluated synchronous components and fixed host tree

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node production, React DOM production
**Date:** 2026-12-11

## Intent and status

This is a finite positive slice of the [evaluated server elements, client
host elements and fixed inputs row](../docs/support/flight-wire-coverage-matrix.md).
Unlike the [R-088 producer/observed-role evidence](0112-flight-ordinary-end-to-end.explainer.md#b14-exhaust-the-r-088-producer-and-observed-roles),
this fixture evaluates server component closures, composes their keys with
a terminal host key, and emits no pending branch. The pinned client commits
the decoded host value itself to a fresh DOM root. No renderer lift is used.

## Behaviour

### B1: Evaluate the keyed server chain and publish one complete model row

The fixed root is `Outer` keyed `outer` with label `🍐`. It returns `Inner`
keyed `inner` with text `$🍐`. The second call returns `section` keyed
`host` with `data-view="fixed"` and ordered children `b/a/$🍐`,
`i/b/end` (type, key, text). Both functions are ordinary synchronous
server components. Neither is a client reference, and neither uses hooks
or returns a thenable.

The producer invokes the functions on the same root task and descends
under the accumulated ordinary server keys. The terminal client element
tuple consumes that key path as `outer,inner,host`. Serialization of host
props starts without that path, so the two child keys stay `a` and `b`.
These three host tags do not change the Flight DOM format context or
produce resource hints. The props are fresh own records with one dense
child array and no shared or cyclic subvalues. Their strings are short,
with no outlined text. The literal leading dollar in `$🍐` escapes to
`$$🍐`. There is no lazy, Promise, import, debug or ledger row in this
successful path.

The exact UTF-8 word is one untagged model row at ID 0, 141 bytes including
ID, colon and LF. The public producer probe compares the whole word, not
only the final JSON. In the abstraction, the two evaluations precede
publication. Pipe can be before or after either call or publication.
Neither call can be externally interrupted at the artificial between-call
cut. The single write exposes the word to a FIFO reader, and each receive
advances to any strictly larger prefix. This models retained bytes and
order, not Node's actual write boundaries or its high-water mark.

TLA tree/l4/flight-wire/FlightEvaluatedHost.tla#Owners

### B2: Decode host roles only after the complete row

Before the LF the row parser can only retain a prefix. After the LF
dispatch resolves the root model slot, whether demand was already
registered or is still to come. Revival traverses the JSON array in
ordinal order. The element marker makes each host tuple an element with
its transmitted type, key and props, while the children array stays
an array. Escaping revives the first child's text as `$🍐`. No client
module lookup or invocation of either server closure is needed.

The model uses a positional projection of the fixed JSON and models
dispatch by crossing the LF. It is not a JSON or UTF-8 parser. The
[wire framing rule](0100-flight-row-completion.explainer.md#b1-a-frame-produces-one-complete-occurrence)
and the source paths below justify this projection for FIFO byte cuts.
The live check requires exactly one successful callback per demand,
no success before the LF, valid elements at all three paths, exact
props and keys, and the dense ordered child array. The server-call
sentinels reject invocation outside production.

TLA tree/l4/flight-wire/FlightEvaluatedHost.tla#Decoded

### B3: Observe the actual final DOM of this fixed host value

The only render input is the completed decoded element in a fresh root.
One public `flushSync` runs `root.render(value)`. There is no
Suspense, hydration, state, effects, post-commit update or history
consumer. In this fixture the host projection is exactly
`<section data-view="fixed"><b>$🍐</b><i>end</i></section>`.
Keys are inspected in the decoded role and are not DOM attributes.

The model records commit separately from decode and from normal EOF.
The commit projection uses the decoded types, attribute value, and
ordered leaf types and texts, omitting keys. The real DOM assertion
after the pinned commit checks this projection. It does not infer a
commit from EOF or from decoder success. This is a check of one fixed
input and mount, not a new Q61 renderer theorem.

TLA tree/l4/flight-wire/FlightEvaluatedHost.tla#Observed

### B4: Service the finite producer, decode and commit cuts

Under successful evaluation, pipe and FIFO transport, normal EOF,
one serviced demand and a serviced synchronous mount, the model
requires EOF and the observed commit. Aggregate weak fairness of
`Progress` summarizes those premises. Before completion some progress
is enabled, and each non-stuttering step monotonically advances a
bounded phase or cursor. Completion can park. This is not a claim
about arbitrary host or scheduler fairness.

TLA tree/l4/flight-wire/FlightEvaluatedHost.tla#Service

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:2928@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2398@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2782@f732f2ad70f3`
  cover function dispatch, synchronous evaluation under the key path,
  and terminal element serialization.
- `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7812@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8001@f732f2ad70f3`
  cover task completion, model emission and flushing.
- `Source packages/react-client/src/ReactFlightClient.js:6215@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6322@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`
  cover framing, retention, root resolution and initialization.
- `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6535@f732f2ad70f3`
  cover escaping and positional element revival.
- [Public production replay](../scripts/flight/evaluated-host.mjs)
  uses pinned `renderToPipeableStream`, `createFromNodeStream`,
  `createRoot` and `flushSync` without instrumenting those bundles.

## Invariants

- INV-EVALHOSTOWNERS — TLA tree/l4/flight-wire/FlightEvaluatedHost.tla#Owners
- INV-EVALHOSTMODEL — TLA tree/l4/flight-wire/FlightEvaluatedHost.tla#Decoded
- INV-EVALHOSTDOM — TLA tree/l4/flight-wire/FlightEvaluatedHost.tla#Observed

## Model

The abstraction uses one row at a fixed ID, a byte cursor, one demand bit
and one value per observation role. Delay and host batching project to
stutter or consecutive abstract steps. In particular, decoding can occur
in the same concrete turn as a receive or a late demand. There is no
claim that every abstract interleaving is realizable. The checker explores
all abstract prefix progressions, not all concrete host schedules.

## Rulings

This [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) ruling records a slice only. R-088 is unchanged and the broader
matrix row stays open. The bound is exactly two synchronous component
calls, three fixed HTML host
elements, the one 141-byte word and one fresh successful mount on this
pin. It is not a cutoff. Lazy statuses, suspend/retry, errors, abort,
format-context transitions, general props or component inputs, active
ledgers, client references, arbitrary destinations and backpressure
behavior, other builds, and renderers with additional state or delivery
history are outside the slice.

## Verification and completion

This section owns the synchronous evaluated-host witness and source
replay recipes.
[LLP 0248](0248-flight-evaluated-host-row.explainer.md#verification-and-completion)
records an independent rerun of both at `ebbb815c`. Keep that revision
with its evidence and `3986886a` with the evidence below.

At evidence commit `3986886a`, use Everystate 0.4.7 and a
`.react` directory stamped `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
Set `artifacts` to the path to that directory.

```sh
model=l4/flight-wire/FlightEvaluatedHost
pnpm --config.verify-deps-before-run=false --offline check \
  --only "$model.cfg" --only "$model.alt.cfg" --jobs 4 --workers 1
pnpm exec node scripts/check-flight-evaluated-host-witnesses.mjs
NODE_ENV=production pnpm exec node scripts/check-flight-evaluated-host.mjs "$artifacts"
```

Everystate 0.4.7 exhausted safety and separate liveness, each with
20,205 generated states, 306 distinct states, depth 11 and no states
left on queue. The shared checker ran five isolated mutants: dropped
server keys, premature decode, reversed decoded children, reversed DOM
children and removed service fairness. Each failed its designated
property. The shared command is a partial check and does not give a
repository-wide pass.

Six reachability witnesses cover publication before pipe, demand at the
first interior byte of the pear (prefix length 98), first demand after
EOF, decode before EOF, commit before EOF, and EOF before commit.
The live adapter ran 852 replays across two producer pipe timings,
three observation timings, and 142 partitions per timing pair
(one whole row, every single split, and bytewise). It checks the
actual pinned final DOM in each replay, including a commit before EOF
and one after demand on the already-ended stream.

<!-- Ruling records -->

## R-099

Plan 9 round 3 coordinator, Q69. EVALUATED HOST AND LAZY CORRESPONDENCE.
Close the row at the [LLP 0237 synchronous profile](0237-flight-evaluated-host.explainer.md)
and the [LLP 0248 suspended profiles](0248-flight-evaluated-host-row.explainer.md#rulings).
The suspended bound fixes one target under section or picture, using
use, async return, or lazy, with a direct child or one implicit
Fragment. It checks saved producer context and retry, the same decoded
chunk across bind, receipt, initialization and read, and a fresh
history-free primary commit using the existing reads. The two demand
regimes are early Suspense and bytewise first demand after EOF. The
bridge audit reproduced 1,321 distinct states in each configuration,
13 faults, 24 ordinary mounts, and 24 matched probe traces. R-088 and
the Q66 freeze stay in force. Other context and renderer programs,
deeper trees, and multiple or repeated suspensions remain open.
