# Checked evidence for ordinary Flight task terminals

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, ordinary webpack Node Flight task results
**Date:** 2026-12-11

## Intent and status

Review the two ordinary task terminal rows at base `cda79ba`. The
proposed bound concerns one subscription per site and the terminal class.
The source bridge uses the existing pinned source audits and observations.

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

Prose-only composition. At the accepted cut, keep each prepared result
at its original site, including a queued unwritten result. Assign one
cancellation to each outstanding site. The partition is determined by
completed task work, including retry, independently of native settlement,
ping, pipe and receipt. Keep the opaque abort outcome fixed in a
comparison. In the audited ordinary family the error FIFO places the
shared E definition before the same-site models referring to it. Each
referring model can grant upon complete dispatch once that definition is
installed. Receipt of the definition alone grants no result. Retained
successes and cancellations can serve pending and first late demand.

The definition has its own output charge. Each cancellation converts
the task's existing unit to its same-site model. Output units, readiness
of the retained recipe, and an owed subscription denote distinct work.
The FIFO proof needs the definition-before-use edge and preservation of
each accepted prefix. There is no global regular-before-error order
across flushes. For the ordinary outlined success extension, LLP 0108 B10
accounts for regular definitions separately and supplies their
installation argument. Client EOF after complete delivery grants nothing.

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

**Accepted abort remains open as a checked partition envelope.** The
server check exercises the partition, and the one-task lifecycle check
covers abstract service of one already certified abort. The checked
lifecycle configurations cannot represent a kept sibling and a cancelled
sibling together. Increasing the task count alone would still leave
independent initial modes, with no accepted cut, shared definition,
or same-site dependency grant. A joint bounded check needs a mixed
partition fixed at acceptance, retained original-site publications,
the shared definition with its distinct output charge, and a guard
requiring both installation and receipt of each cancellation model
before its grant. It also needs issued-demand service through retained
grants under the stated fairness. B2's source evidence supplies these
links for the admitted ordinary family in prose. The general
additional-diagnostic and coupled-result bridge remains open.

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
