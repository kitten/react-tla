# Checked evidence for ordinary Flight task terminals

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, ordinary webpack Node Flight task results
**Date:** 2026-12-11

## Intent and status

This document reviews two ordinary task terminal rows and checks their
abstract envelopes. The accepted-abort check projects terminal classes.
The explicit rejection check also retains fixed mode-specific reason
fields and admits two subscriptions per task slot.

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
ping, pipe and receipt. Keep the opaque abort outcome fixed in a
comparison. In the audited ordinary family the error FIFO places the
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
issued before or after it can be served once. The answer has the site's
terminal class. Complete close leaves all of these states intact.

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
after close. Production, acceptance, publication, receipt, close and
demand have no fairness assumption.

TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#OwedService,
TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#ReceivedService
and TLA tree/l4/flight-wire/FlightAcceptedAbort.tla#PostCloseService
check the three service conditions.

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
The [public replay](../docs/support/flight-promise-rejection/replay.mjs)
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
schedule. LLP 0108 B10 has separate premises for regular definitions
and their charges. Applying this envelope there requires discharging
those additional dependencies before projecting a kept result as ready.

## Sources

- [Server audit](../docs/support/flight-server-round-1.md) records
  out-of-order sibling settlement and a retained root with two
  same-request cancellations. Its projection ends at the destination.
- [Client audit](../docs/support/flight-client-round-2.md) records direct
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
  installation, same-site grants and service. Three sibling slots admit
  both a retained sibling with two users of the definition and two
  retained siblings with one cancelled sibling. The configuration also
  admits all-outstanding and all-prepared cuts.

- [FlightPromiseRejection](../tree/l4/flight-wire/FlightPromiseRejection.tla)
  checks B6–B8 over two slots, two registrations per slot, two modes, and
  both FIFO terminal orders. It assumes fair local grant and service.
  Preparation, publication, receipt, subscription and close are
  unconstrained by fairness.

## Rulings

**Proposed Q69 closure for explicit per-slot rejection at B6–B8.**
Accept per-registration agreement for the pinned webpack Node fixture
with two independent native Promise tasks and the two fixed benign
Error/digest pairs. The mode-specific projection and distinct owners
survive both terminal orders and normal EOF under complete FIFO receipt
and fair local service. This extends the one-task terminal-class bound.
Source correspondence is limited to the observed author and its replay
checkpoints. Stack, environment, cause, Error identity, arbitrary
partition correspondence and a cutoff for larger families remain open.

**Bounded Q69 credit for accepted abort.** The three-sibling envelope
checks the terminal classes for the fixed accepted partition and one
issued subscription per site. Source transfer uses the boundary contract
and admits only scalar kinds with neither a separate definition nor a
readiness dependency. Registry symbols require a separate import row
and remain outside this bound. The class comparison erases
success payloads, abort reason details including digest, and Error
identity. The general bridge for additional diagnostics, coupled results,
other result families, and incomplete transport remains open. The
check gives no cutoff for more siblings.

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

The accepted-abort configuration was checked from base `8548109`
with Everystate 0.4.7. It exhausted 175,781 generated states and
47,210 distinct states. Named faults exercise prepared-result
overwrite, foreign ownership, missing output charge, definition order,
FIFO receipt, either missing grant prerequisite, a wrong answer class,
grant at close, and missing grant or service fairness. All twelve
mutants were caught by their named properties. The targeted repository
runner then exited on the existing missing mutant declaration for
`FlightAddressableCollectionRow.Finishes` during its global coverage
check. The direct configuration, reference check and pairing check passed.

```sh
pnpm --config.verify-deps-before-run=false --offline exec everystate -workers 1 \
  -config tree/l4/flight-wire/FlightAcceptedAbort.cfg tree/l4/flight-wire/FlightAcceptedAbort.tla
pnpm --config.verify-deps-before-run=false --offline check --only FlightAcceptedAbort --workers 1
pnpm --config.verify-deps-before-run=false --offline check:llp-refs
pnpm --config.verify-deps-before-run=false --offline check:pairing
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
states at depth 20. The named controls cover foreign ownership, grant
on a fragment, wrong digest, grant at close, missing grant fairness,
and missing service fairness.

```sh
pnpm --config.verify-deps-before-run=false --offline exec everystate -workers 1 \
  -config tree/l4/flight-wire/FlightPromiseRejection.cfg tree/l4/flight-wire/FlightPromiseRejection.tla
NODE_ENV=development node --conditions=react-server \
  docs/support/flight-promise-rejection/replay.mjs "$artifact_checkout"
NODE_ENV=production node --conditions=react-server \
  docs/support/flight-promise-rejection/replay.mjs "$artifact_checkout"
```

Set `artifact_checkout` to the local checkout containing the stamped
pinned build under `.react/source/build/node_modules`.
