# Checked evidence for ordinary Flight task terminals

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, ordinary webpack Node Flight task results
**Date:** 2026-12-11

## Intent and status

This document reviews two ordinary task terminal rows and checks their
abstract envelopes. The explicit rejection check retains fixed
mode-specific reason fields and admits two subscriptions per task slot.
The accepted-abort check retains the scalar and shared mode-specific
abort outcome for one issued subscription per slot.

## Behaviour

### B1: An explicit error row grants the task that owns it

Prose-only composition. Fix a strong native Promise's original result
slot and its ordinary rejection outcome. The producer prepares one
error for that slot and publishes its E row. Project writes and complete
dispatch to publication and FIFO receipt. Fragment receipt cannot grant
the slot. A complete E row installs the rejected result with the
mode-specific reason. Receipt can grant immediately. A pending demand
can be served on dispatch, and a first late demand uses the retained
error. A root handle names the child and carries no grant to it.

The producer task unit becomes the same-site output obligation. The
error token requires neither a second result nor an outlined value or
handler patch in this path. An absent slot rejected by connection close
has no receipt or grant for that certificate. A rejection reason from
the ordinary E path also differs from an Error reconstructed as model
data. This projection erases the reason after matching the row to its
slot. It yields terminal-class agreement under complete FIFO delivery,
retention and weakly fair grant and service of issued demand.

### B2: Accepted abort fixes the partition at retry completion

At the accepted cut, keep each prepared result
at its original site, including a queued unwritten result. Assign one
cancellation to each outstanding site. The partition is determined by
completed task work, including retry, independently of native settlement,
ping, pipe and receipt. The checked family reserves three distinct
slots. Only slot 1 completes its retry, preparing the number `42`.
Slots 2 and 3 are still outstanding at acceptance. Within each mode,
comparisons hold this partition, the authored reason and the callback
digest fixed. In the audited ordinary family the error FIFO places the
shared E definition before the same-site models referring to it. Each
referring model can grant upon complete dispatch once that definition is
installed. Receipt of the definition alone grants no result. Retained
successes and cancellations can serve pending and first late demand.

TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#CutPreserves
and TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#OriginalOwners
check the cut and unique original-slot ownership.

### B3: The shared definition has a separate output charge and precedes each use

Every sibling starts with one output unit. Preparation or cancellation
converts that unit to a same-site output obligation. Acceptance adds one
unit for the shared definition when at least one sibling is cancelled.
Publication spends the corresponding unit. The published word places
the definition before every cancelled result and complete receipt
preserves the published prefix. Regular success rows can interleave
with error rows in the abstract word.

TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#OutputAccounting
and TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#DefinitionAndPrefix
check the ledger, dependency order and receipt prefix.

### B4: A retained grant requires a complete same-slot receipt

A kept result needs its own receipt. A cancelled result also needs the
shared definition installed. The definition occupies a separate logical
entry with no demand or grant of its own. A grant persists so demand
issued before or after it can be served once. An answer carries the
original slot, its terminal class, and its payload. The scalar carries
`42`. Each cancelled slot resolves through the same definition identity
and carries its digest and mode-specific message outcome. The model
represents the production message by a redaction label and the reason
identity by the definition's logical ID. Complete close preserves the
grants and answers.

TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#GrantRequiresReceipt,
TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#IssuedAnswers
and TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#CloseIsSilent
check readiness, answer attribution and close.

### B5: Fair local work settles issued demand after complete input

Weak fairness applies to definition installation, per-slot grant and
per-slot service. Owed demand eventually answers. Once a demanded
slot and its required definition have arrived, local work eventually
answers even with the connection held open. Complete close implies the
same receipt premises for each issued demand, including first demand
after close. Normal delivery adds weak fairness for publishing the
definition, publishing each result after acceptance, and complete FIFO
receipt. Acceptance therefore leads to full receipt, which gives the
local service premise for every issued demand. Preparation, acceptance,
close and demand have no fairness assumption.

TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#OwedService,
TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#ReceivedService
and TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#PostCloseService
check the three service conditions.
TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#AcceptedDelivery
checks normal delivery after acceptance.

### B6: Independent Promise tasks publish at their original slots

After root acquisition, two independent pending native Promises own two
different ordinary task slots. Fix each authored plain Error and its
returned digest. Preparation converts the original task unit into one
output obligation. Publication spends that obligation on the same-slot E
row. Both publication orders are admitted. The acquired root exposes the
handles, without granting either task result.

TLA tree/l4/flight-wire/FlightPromiseRejection.tla#OwnersAndAccounting
checks ownership and unique publication. Outstanding, prepared and
published units are represented by membership in the prepared set and
published word.

### B7: Complete receipt enables the retained mode-specific rejection

Only dispatch at row completion advances the FIFO receipt prefix.
Before it, the slot has no authored terminal available to its
subscribers. A grant requires that complete receipt. The answer carries
the original slot and owner, with Error name, authored message and digest
in development, and Error name, redacted message class and digest in
production. Normal EOF follows both complete receipts and preserves the
grants and registration state.

TLA tree/l4/flight-wire/FlightPromiseRejection.tla#ReceiptAndGrant,
TLA tree/l4/flight-wire/FlightPromiseRejection.tla#ProjectedAnswers
and TLA tree/l4/flight-wire/FlightPromiseRejection.tla#CloseIsSilent
check the receipt premise, answers and close.

### B8: Fair local work answers each issued subscription

Weak fairness applies separately to each grant and each registration's
service. A subscription pending when its row completes can settle while
input stays open. A first or second subscription issued after normal
EOF uses the same retained terminal. In the completed comparison, the
answer of each issued subscription is fixed by its owner and mode.
Both publication orders give the same per-registration projection in
a fixed mode. Callback ordering and timing are outside that projection.

TLA tree/l4/flight-wire/FlightPromiseRejection.tla#ReceivedService
and TLA tree/l4/flight-wire/FlightPromiseRejection.tla#PostCloseService
check conditional service.

## Boundary contract

For B6–B8, the model starts with the plain root already acquired.
The [public replay](../conformance/flight/flight-promise-rejection/replay.mjs)
adapts the deferred native Promise and plain Error from
`string-rejected-child` and uses the two independent root fields of the
server audit. The producer's public root write gates settlement, and
the first E write gates the second settlement. The client receives the
unmodified producer bytes, with the terminal newlines delivered
separately. These checkpoints link the modeled publication, prefix and
complete dispatch to this fixture. Separate grant and service steps
abstract local installation and callbacks.

The replay uses the retained handles for a pending subscription and
post-EOF subscriptions on both slots. Swapping the pending slot and
optionally subscribing to the other slot while input is still open
covers first demand after receipt with input open, first demand after
EOF, and repeated demand across EOF. The existing client audit
distinguishes missing-slot close from direct E. The checked model
represents absence by the lack of a complete receipt and therefore of
an authored grant. EOF is restricted to complete input here.

For B2–B5, the model starts after root preparation, with original sibling sites
reserved and the root implicit. `Prepare` denotes a completed retry
that has produced a success recipe. An outstanding site covers the
ordinary pending task, including a task that has settled or pinged
but has yet to complete its retry. Publication projects a complete
logical entry accepted by the destination. A prepared unpublished
result represents the queued suffix at the cut. Receipt projects
complete dispatch. The model allows a separate installation step so
the grant dependency can be checked independently.

LLP 0108 B7–B9 justify the projection for the audited ordinary Node
family with a plain root, independent scalar results and a shared
authored abort reason. Their accepted write prefixes and common error
FIFO supply the publication order used in B3. In that family the
definition is already installed when a cancellation model completes
dispatch. The grant and service steps abstract retained initialization
and waiter work. The model admits logical interleavings without
claiming their concrete realizability under every pipe or flush
schedule.

The public fixture uses the B7 observed-root premise and B8/B9 scalar
retry premise together on a normally flowing attached pipe. All cases
observe the root while all three native promises are unresolved. They
resolve only `child`, wait through its retry, then call the ordinary
`request.abort(reason)`. The two cancelled promises receive no
notification. Pending subscriptions attach before the scalar resolves
and confirm that only the scalar has answered before abort. Separate
requests first subscribe after producer completion with client EOF
withheld, or after complete EOF. Producer output is forwarded unchanged.
The kept scalar is already received in the pending runtime case. The
queued-unwritten scalar with a root already visible to a pending
subscriber remains a source/model case under B9's capacity premise.
B8's archived pre-pipe fixture supplies late-demand evidence for its
two-sibling cut.

At the pin, B7–B9 account for the original numeric slots, the definition
and its order from the producer and client source. The public fixture
uses three distinct handles, checks the producer callback receives the
original authored Error object once, and checks both cancelled handles
reject with the same client Error object within a request. Development
exposes the authored message and production exposes the standard redacted
message. Both expose the callback digest. The two Error identity
observations are local to their respective endpoints. The release matrix
checks the same public outcomes. Complete rows and installation are the
source/model bridge, while open-input settlement and post-EOF retention
are public observations. LLP 0108 B10 covers the extra premises for
values with separate definitions.

## Sources

- [Server audit](0091-flight-server.explainer.md#server-replay-evidence) records
  out-of-order sibling settlement and a retained root with two
  same-request cancellations. Its projection ends at the destination.
- [Client audit](0092-flight-client.explainer.md#conformance) records direct
  child rejection and distinguishes it from missing-slot close.
- [LLP 0108 B5 and B7–B10](0108-flight-lifecycle.explainer.md) supplies
  the conditional abort adapter and the source argument for the ordinary
  shared-error and prepared-success families.

## Invariants

- INV-ABORTOWNERS TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#OriginalOwners
- INV-ABORTCHARGE TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#OutputAccounting
- INV-ABORTPREFIX TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#DefinitionAndPrefix
- INV-ABORTGRANT TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#GrantRequiresReceipt
- INV-ABORTANSWER TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#IssuedAnswers

- INV-PROMISEREJECTIONOWNERS TLA tree/l4/flight-wire/FlightPromiseRejection.tla#OwnersAndAccounting
- INV-PROMISEREJECTIONRECEIPT TLA tree/l4/flight-wire/FlightPromiseRejection.tla#ReceiptAndGrant
- INV-PROMISEREJECTIONANSWERS TLA tree/l4/flight-wire/FlightPromiseRejection.tla#ProjectedAnswers

The existing models supply ownership and unique logical publication,
FIFO delivery, retained explicit-error answers, silent complete close,
and conditional service at their respective boundaries. The properties
remain paired with LLPs 0091, 0092 and 0108.

## Model

- [FlightServer and its contract](../tree/l4/flight-server/FlightServer.tla)
  check task accounting and refinement. The contract checks ownership
  and uniqueness of terminal publication. Abort changes exactly the
  pending outcomes to cancelled and preserves prepared outcomes. The
  logical publication word has no shared definition entry.
- [FlightClient and its contract](../tree/l4/flight-client/FlightClient.tla)
  check ordinary framed receipt, retained direct errors and the distinct
  missing-slot result. Their reference row is a root exposing a child
  handle. There is no cancelled child recipe that resolves through a
  shared E definition.
- [FlightLifecycle](../tree/l4/flight-lifecycle/FlightLifecycle.tla)
  starts with a fixed certificate and checks owner, FIFO prefix and
  observed terminal class. Grant requires receipt. An issued demand
  becomes owed at grant or uses a retained grant. Complete close
  preserves these states. Weak fairness is per channel for Grant, Serve
  and stream Apply. Owed demand and pending demand at or after complete
  close eventually settle. The specification assumes no fairness for
  production, publication, receipt, close or demand.

- [FlightAcceptedAbort](../tree/l4/flight-wire/FlightAcceptedAbort.tla)
  composes the accepted partition with logical publication, definition
  installation, same-site grants and service. The configuration checks
  one prepared sibling and two users of the shared definition in both
  modes. Demand can precede receipt, follow receipt, or follow complete
  close.

- [FlightPromiseRejection](../tree/l4/flight-wire/FlightPromiseRejection.tla)
  checks B6–B8 over two slots, two registrations per slot, two modes, and
  both FIFO terminal orders. It assumes fair local grant and service.
  Preparation, publication, receipt, subscription and close are
  unconstrained by fairness.

## Rulings

**Bounded [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) closure for explicit per-slot rejection at B6–B8.**
Accept per-registration agreement for the pinned webpack Node fixture
with two independent native Promise tasks and the two fixed benign
Error/digest pairs. The mode-specific projection and distinct owners
survive both terminal orders and normal EOF under complete FIFO receipt
and fair local service. This extends the one-task terminal-class bound.
Source correspondence is limited to the observed author and its replay
checkpoints. Stack, environment, cause, Error identity, arbitrary
partition correspondence and a cutoff for larger families remain open.

**Bounded Q69 closure for the accepted-abort producer row.** The
public bound is one attached three-sibling scalar request with the kept
`child` already written and fulfilled as `42` before abort. The two
outstanding siblings keep their slots and reject with a shared revived
Error. The producer callback receives the authored Error once. The
bound covers the fixed digest and mode-specific messages, complete
receipt, and pending or first-late service under normal delivery and
fair local work. The model checks one issued subscription per slot.
The fixture also checks repeat observation after EOF. The capacity-paused
cut with a queued, unwritten scalar has pinned source and model evidence
under LLP 0108 B9. Separate definitions for scalar values, additional
diagnostics, coupled results, and larger sibling sets remain open.

## Verification and completion

Existing positive configs were rerun from base `cda79ba` with offline
Everystate 0.4.7 and lock-matched dependencies. All exhausted their
state queues.

| Config | Bound | Generated | Distinct |
| --- | --- | ---: | ---: |
| FlightServer | 3 slots, 9 events, 3 attempts, 2 values | 358,932 | 186,370 |
| FlightServerContract | 2 slots, 7 events, 2 values | 464 | 332 |
| FlightClient | 2 slots, 5 events, 4 pieces, 3 values | 3,325 | 1,087 |
| FlightClientContract | 2 slots, 5 events, 3 values | 574 | 304 |
| FlightLifecycle | 1 task, 1 stream, 1 item, fault off | 23,946 | 7,824 |
| FlightLifecycle.alt | 1 task, 1 stream, 2 items, fault off | 89,424 | 26,220 |

The lifecycle counts include all configured task modes and stream
behaviours. There is no Q60 cutoff for a larger joint envelope here.
Concrete evidence comes from the existing audits.

From base `b7585c4`, Everystate 0.4.7 exhausted the fixed two-mode
configuration with 33,754 generated states and 9,352 distinct states.
The targeted runner caught all 15 mutants, including changes to the
scalar, digest and delivery fairness. LLP reference and pairing checks
passed. The public fixture passed all twelve cases on Node 24.22.3 using the
existing pinned Flight build and lock-matched React 19.3.1.

| Build | Pending | First late, input open | First late, input closed |
| --- | --- | --- | --- |
| Pin development | Pass | Pass | Pass |
| Pin production | Pass | Pass | Pass |
| React 19.3.1 development | Pass | Pass | Pass |
| React 19.3.1 production | Pass | Pass | Pass |

Each case reports the loaded bundle hashes and an opaque hash of the
complete output. The comparison fixes authored values, preparation and
the outcome within each mode. Development diagnostics can vary across
requests, so the comparison uses the per-site public outcomes.

Check the model and registered mutants from the repository root:

```sh
pnpm --config.verify-deps-before-run=false --offline exec everystate -workers 1 \
  -config tree/l4/flight-wire/FlightAcceptedAbort.cfg tree/l4/flight-wire/FlightAcceptedAbort.tla
pnpm --config.verify-deps-before-run=false --offline check --only FlightAcceptedAbort --workers 1
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

For the public abort fixture, use the pre-refresh repository archive
(`d5a96215^`) with lock-matched dependencies and the stamped
`f732f2ad70f3` build under the archive root's `.react`. From that root run:

```sh
for target in pin release; do
  for mode in development production; do
    NODE_ENV="$mode" pnpm exec node --conditions=react-server harness/flight/flight-public-mixed-abort.mjs "$target"
  done
done
```

The B6–B8 evidence uses exact local base
`7f3295c905ac786ad244e6c55d876ff4bbca0fcf`, the existing React pin
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, and lock-matched offline
Everystate 0.4.7. The public replay passed 16 cases across the two modes,
two rejection orders, two choices of pending slot and two choices of
whether to issue a late-open subscription. Each case receives both
complete E rows and ends normally. The replay reports loaded bundle
hashes alongside its observations.

The new configuration exhausted 9,702 generated and 2,696 distinct
states at depth 20. The six named controls cover foreign ownership,
grant on a fragment, wrong digest, grant at close, missing grant
fairness, and missing service fairness. Preparation, publication,
receipt, demand and close can stop in this model. The liveness checks
start when a subscription is pending and its row has arrived, or when
a subscription is pending after close. The replay checks service for a
subscription issued before its complete E row and for subscriptions
first issued after EOF. It drains the pre-EOF callbacks before closing.
The model also admits an earlier subscription still pending at close.

```sh
pnpm --config.verify-deps-before-run=false --offline exec everystate -workers 1 \
  -config tree/l4/flight-wire/FlightPromiseRejection.cfg tree/l4/flight-wire/FlightPromiseRejection.tla
```

The recorded public rejection replay used archived commit `9637fccc`
(`d5a96215^`) with lock-matched dependencies, running
`9637fccc:docs/support/flight-promise-rejection/replay.mjs` for both
`NODE_ENV=development` and `NODE_ENV=production` under
`node --conditions=react-server` against the local checkout containing the
stamped pinned build under `.react/source/build/node_modules` (archived before
`docs/` was emptied under Q81; on `HEAD` the script lives at
`conformance/flight/flight-promise-rejection/replay.mjs`).
