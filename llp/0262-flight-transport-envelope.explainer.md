# Abstract Flight transport interruption envelope

**Type:** Explainer
**Status:** Active
**Systems:** Flight lifecycle abstraction
**Date:** 2026-12-11

## Intent and status

Check per-run observations and conditional service in the finite
incomplete-transport envelope. The INV-WIRE comparison class and the
incomplete-transport row remain open.

## Behaviour

### B1: Receipt and local effects

The FIFO certificate is an ordinary site, two distinct opaque units, and
a stream terminal of either done or producer error. The receipt cursor
ranges from zero through the full certificate. Ending at full receipt
records complete transport. Ending at a shorter cut records interruption.
Either end freezes receipt. A received ordinary site can be granted after
end. Unit effects follow receipt and certificate order. A certified
terminal takes effect after both units have taken effect. An interruption
takes effect separately and freezes the consumed cut, after which unread
units are unavailable.

TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#ReceiptAndEffects
TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#EndFreezesReceipt

### B2: Per-run observation certificates

One outstanding stream read at a time observes the next applied unit,
or a terminal when eligible. Each run's item sequence is the certificate
prefix at its own consumed cut. Done requires the certified done effect and
a full drain. Producer error and interruption settle with distinct answers
and preserve the prefix consumed before the failure effect. The ordinary
request observes its certified result after grant, or interruption if its
site was absent when transport ended. Once observed, items and terminal
answers persist.

TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#StreamCertificate
TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#OrdinaryCertificate
TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#ObservationsPersist

### B3: Conditional service

The caller issues an ordinary request and stream reads through the first
terminal. The checked service spec assumes weak fairness for those demand
actions, ordinary grant, unit and terminal effects, and both service
actions. Under those premises, after transport ends the ordinary and
stream terminal answers eventually arrive. Receipt and transport end are
unconstrained by fairness.

TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#PostEndStreamService
TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#PostEndOrdinaryService

## Sources

[LLP 0108](0108-flight-lifecycle.explainer.md) gives the complete-transport
receipt, effect, and service argument and the interruption boundary.
[LLP 0090](0090-flight-wire-contract.explainer.md) defines INV-WIRE.

## Invariants

- INV-TRANSPORT-CUT tracks receipt and effect provenance. TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#ReceiptAndEffects
- INV-TRANSPORT-STREAM validates the ordered item prefix and stream terminal. TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#StreamCertificate
- INV-TRANSPORT-ORDINARY validates the ordinary answer against receipt and grant. TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#OrdinaryCertificate

## Model

The fixed FIFO places the ordinary site first, so the zero-receipt cut
covers an absent site and all positive cuts cover a received site. Grant,
effect, demand, and service interleave with receipt. The stream cursors
record applied and consumed units separately. At a failure effect, the
model snapshots the consumed cut and gives the failure answer priority over
the unread suffix. End is a separate transition from terminal effect and
service. The finite number of units and requests bounds the local work
that can precede both final observations.

## Rulings

The model checks interrupted and certified observations against their own
certificates. The project comparison rule for interrupted runs and the
concrete refinement required to close the row remain open.

## Verification and completion

Run `scripts/check-flight-transport-envelope.sh <new-report-directory>`
with Everystate 0.4.7. The main spec checks the full reachable state space.
The reachability checks expect the named invariant to fail. At receipt cut
three, the same FIFO certificate and the same interruption answer admit
zero, one, or two consumed units. Each witness also returns the received
ordinary result. Additional traces reach pending demand with grant still
owed after end, absent-site interruption, complete done, and complete
producer error.

Fault controls return the second unit first, report done after consuming
both units with the certified terminal absent, or serve the ordinary result
before grant. Each violates its observation invariant. Removing only
stream-service fairness admits an ended run with a pending stream read and
no terminal answer.
