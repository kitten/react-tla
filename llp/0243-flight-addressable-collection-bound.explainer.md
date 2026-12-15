# Q69 bound for addressable Map and Set with positive binary windows

**Type:** Explainer
**Status:** Draft
**Systems:** Flight webpack Node, TLA+
**Date:** 2026-12-11

## Intent and status

Under [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence), bound the 312 phased producer schedules in the
[collection evidence](../docs/support/flight-addressable-collection-row.md).
They cover three registered-home shapes, independent Map and Set
iteration reversals, both settlement orders, and thirteen binary kinds
with 16-byte windows.

## Behaviour

### B1: Receive the published prefix before normal EOF

Each receipt advances the published prefix in FIFO order. EOF follows receipt
of the full word.

TLA tree/l4/flight-wire/FlightAddressableCollectionRow.tla#Publication

### B2: Install binary occurrences and initialize model rows in dependency order

Receipt installs binary occurrences. A received model row initializes once
its earlier dependencies are ready. A public grant requires both readiness
and demand, and occurs once.

TLA tree/l4/flight-wire/FlightAddressableCollectionRow.tla#Readiness

### B3: Preserve the demand roles

Root grants the Promise handles independently of their results. Neither
sibling result depends on the other sibling result. The alias result depends
on both sibling writers, whose retained rows can initialize without public
sibling demand.

TLA tree/l4/flight-wire/FlightAddressableCollectionRow.tla#DemandRoles

### B4: Finish under fair service and eventual demand

Before all four public grants and normal EOF, the model has an enabled step.
Eventual demand and fair service take every run to those grants and EOF.
The projection has finite monotone progress.

TLA tree/l4/flight-wire/FlightAddressableCollectionRow.tla#CanFinish
TLA tree/l4/flight-wire/FlightAddressableCollectionRow.tla#Finishes

## Sources

[LLP 0096](0096-flight-wire-collections.explainer.md) supplies the registered
descent and ordered constructor relation.
[LLP 0097](0097-flight-wire-binary.explainer.md) supplies the binary
partition, window and allocation relation.
[LLP 0100](0100-flight-row-completion.explainer.md) supplies the complete
occurrence projection across FIFO cuts.

## Invariants

- INV-COLLECTIONPUBLICATION TLA tree/l4/flight-wire/FlightAddressableCollectionRow.tla#Publication
- INV-COLLECTIONREADINESS TLA tree/l4/flight-wire/FlightAddressableCollectionRow.tla#Readiness
- INV-COLLECTIONROLES TLA tree/l4/flight-wire/FlightAddressableCollectionRow.tla#DemandRoles
- INV-COLLECTIONPROGRESS TLA tree/l4/flight-wire/FlightAddressableCollectionRow.tla#CanFinish

## Model

Five dependency graphs preserve row position, strong dependency edges,
binary receipt roles, and public result roles. The projection allows eager
initialization of received, dependency-ready rows to represent the possible
initialization orders. The replay supplies byte equality, iteration, window
and allocation observations for the full producer family. `DemandRoles`
checks dependency closures in each initial graph. Its early-grant and
alias-first cases are exercised by the concrete grant observations.

## Rulings

The [proposed ruling and residuals](../docs/support/flight-addressable-collection-row.md#proposed-exact-q69-ruling)
apply to the exact positive family under pinned production, FIFO delivery,
normal EOF and fair service.

## Verification and completion

The [evidence report](../docs/support/flight-addressable-collection-row.md#completion-check)
records the configured model run, independent fault controls and positive
replays with observation controls.

The public runner requires the
[historical artifact manifest](../docs/support/flight-date-roundtrip/pin.json)
for React `f732f2ad70f3`. Reproduce the recorded replay from the
repository archive before the pin refresh (`d5a96215^`) with a
manifest-matching build. The focused model check runs from the current
checkout independently of that build.
