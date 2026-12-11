# Checked evidence for ordinary Flight task terminals

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, ordinary webpack Node Flight task results
**Date:** 2026-12-11

## Intent and status

This document reviews two ordinary task terminal rows and checks their
abstract envelopes. The bound concerns one subscription per site and
the terminal class. The source bridge uses the existing pinned source
audits and observations.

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

## Boundary contract

The model starts after root preparation, with original sibling sites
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

## Rulings

**Proposed Q69 credit for explicit per-slot rejection.** Accept the
one-task lifecycle envelope for a fixed failed certificate and one
issued subscription, using the ordinary direct-E bridge in B1. Pending
and first-late demand, receipt before grant and silence of complete
close are covered at the checked bound. The endpoint checks support the
bridge separately. The bound covers the projected terminal class and
requires complete FIFO dispatch for post-close service. Full reason
payload, error identity, and joint byte-level producer/client model
checking remain outside this ruling.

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
