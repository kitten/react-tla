# Q69 bound for mixed ordinary closed-outline collections

**Type:** Explainer
**Status:** Draft
**Systems:** Flight webpack Node production, TLA+
**Date:** 2026-12-11

## Intent and status

Bound nine authored products and both writer orders in the
[mixed collection evidence](../docs/support/flight-mixed-collection-row.md).
The Set is first visited under a registered Map pair or under a registered
result field. In the key-first variant, the Map places both Promise pairs
before the Set pair. A later record observes both writers through retained
paths.

## Boundary contract

The positive family uses registered homes, backward strong reads, ordinary
record results, positive native byte and text definitions, FIFO delivery and
normal EOF. The R-093 allowances still apply to their exact failure witnesses.

## Behaviour

### B1: Receive the published prefix before EOF

Receipt advances by one full row of the fixed producer word. Normal EOF follows
receipt of the entire word.

TLA tree/l4/flight-wire/FlightMixedCollectionRow.tla#Publication

### B2: Initialize only after receipt and strong dependencies

Binary receipt installs the window. Model rows and the outlined text can
initialize after receipt and readiness of all strong dependencies. Each
public grant requires initialization and demand.

TLA tree/l4/flight-wire/FlightMixedCollectionRow.tla#Readiness

### B3: Expose Promise keys independently of their results

Key handles can be demanded after the grant that exposes them. The first writer
can grant before the competing writer and both key outcomes. A key result
initializes independently of the other key result.

TLA tree/l4/flight-wire/FlightMixedCollectionRow.tla#Roles

### B4: Retain the registered Set destination and serve the alias record

The constructor destination is the registered Map pair value in the
Map-first word and the result field in the Set-first word. In the Map-first
word the pair is at index 0 for member-first and index 2 for key-first.
The alias record needs both writers' initialized rows. It can grant before
either writer is publicly demanded.

TLA tree/l4/flight-wire/FlightMixedCollectionRow.tla#Alias

### B5: Finish under fair demand and service

Before completion there is an enabled step. Fair transport, demand and service
grant every public role and reach normal EOF.

TLA tree/l4/flight-wire/FlightMixedCollectionRow.tla#CanFinish
TLA tree/l4/flight-wire/FlightMixedCollectionRow.tla#Finishes

## Sources

[LLP 0117](0117-flight-mixed-collections.explainer.md) supplies the
closed-outline writer relation and the two fixed positive words.
[LLP 0097](0097-flight-wire-binary.explainer.md) supplies the positive binary
window relation. [LLP 0100](0100-flight-row-completion.explainer.md) supplies
the row-completion projection.

## Invariants

- INV-MIXEDCOLLECTIONFIFO TLA tree/l4/flight-wire/FlightMixedCollectionRow.tla#Publication
- INV-MIXEDCOLLECTIONREADY TLA tree/l4/flight-wire/FlightMixedCollectionRow.tla#Readiness
- INV-MIXEDCOLLECTIONROLES TLA tree/l4/flight-wire/FlightMixedCollectionRow.tla#Roles
- INV-MIXEDCOLLECTIONALIAS TLA tree/l4/flight-wire/FlightMixedCollectionRow.tla#Alias
- INV-MIXEDCOLLECTIONPROGRESS TLA tree/l4/flight-wire/FlightMixedCollectionRow.tla#CanFinish

## Model

Eight dependency graphs retain append positions, strong reads, binary
installation, the Set writer, and the grant exposing the two key handles.
The key-first words share the append-position graphs of their member-first
counterparts. The replay checks complete producer bytes, ordered native
values and allocation identity on the pinned public APIs. `Alias`
checks the retained destination row and its readiness when the alias
grants. The alias-first replay checks that the revived Set itself is
shared even when the writer results have had no public demand.

## Rulings

The [exact family and its limits](../docs/support/flight-mixed-collection-row.md)
give a bounded positive slice of [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence). [R-093](0096-flight-wire-collections.explainer.md#r-093)
continues to record both enrolled failures.

## Verification and completion

The [verification record](../docs/support/flight-mixed-collection-row.md#verification)
records the exhaustive model run, faults and public replays. Run the
separate R-093 registration control with
`pnpm exec sh docs/support/flight-collection-row-boundary/check.sh`.
That model checks publication and completion with the unregistered
placement, demonstrates the identity counterexample, then checks
identity with registration enabled.

The public runner requires the
[historical artifact manifest](../docs/support/flight-date-roundtrip/pin.json)
for React `f732f2ad70f3`. Reproduce the recorded replay from the
repository archive before the pin refresh (`d5a96215^`) with a
manifest-matching build. The focused model check runs from the current
checkout independently of that build.
