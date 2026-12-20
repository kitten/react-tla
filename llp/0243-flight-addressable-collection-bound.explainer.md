# checked bound for addressable Map and Set with positive binary windows

**Type:** Explainer
**Status:** Draft
**Systems:** Flight webpack Node, TLA+

## Intent and status

The checked bounds cover the 312 phased producer schedules in the
[collection evidence](0243-flight-addressable-collection-bound.explainer.md#addressable-collection-measurements).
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

The [proposed ruling and residuals](0243-flight-addressable-collection-bound.explainer.md#proposed-exact-checked-bound-ruling)
apply to the exact positive family under pinned production, FIFO delivery,
normal EOF and fair service.

## Verification and completion

The [evidence report](0243-flight-addressable-collection-bound.explainer.md#completion-check)
records the configured model run, independent fault controls and positive
replays with observation controls.

The public runner requires the
historical artifact manifest ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-date-roundtrip/pin.json`)
for React `f732f2ad70f3`. Reproduce the recorded replay from the
repository archive before the pin refresh (`d5a96215^`) with a
manifest-matching build. The focused model check runs from the current
checkout independently of that build.

<!-- Ruling records -->

## Addressable collection measurements

For the revised `7261c7d` family use graphs and controls ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-addressable-collection-row/check.mjs`),
words ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-addressable-collection-row/words.mjs`) and
replay ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-addressable-collection-row/replay.mjs`).
The replay requires a source checkout matching the sealed historical
manifest. See [the pin procedure](0133-flight-date-symbol.explainer.md#sealed-replays).
The proposal below records the tested scope. The ruling above governs.

The root exposes three independent pending native Promises P, Q and R, with
a second path to P. P's record is `{holder:[map],path:{a,c}}`. Q's is
`{holder:{set},path:[b,c]}`. R's record is
`{copies:[set,{map}],path:[a,b,c]}`. Pipe on an accepting Node writable,
publish root while all three are pending, then settle one Promise per
completed batch, in P,Q,R or Q,P,R order. Each collection has two iteration
profiles. The base Map sequence is `[[a,value],[b,"second"]]` and the base Set
sequence is `[b,a,member]`. The reverse profile reverses its sequence before construction. The two
choices vary independently. The selector names in the table below are
relative to the named home row.

| Shape | Map value / third Set member | First binary homes |
| --- | --- | --- |
| Root anchor | c / c | Root slots `anchor:0:a`, `anchor:1:0`, `anchor:2:tail:0` |
| Direct outline | c / c | First pair list's key and value slots, or first member list's member indices |
| Nested outline | `new Set([{branch:[c]}])` / `{branch:[c]}` | a and b in first list. c in the nested Set's member list at `0:branch:0` if P retries first, or under the third authored Set member's `branch:0` if Q retries first |

### Completion check

[LLP 0243](0243-flight-addressable-collection-bound.explainer.md)
pairs the configured properties. The checker verifies that the checked-in
graphs equal the recipe projection, then runs the default config and three
single-fault controls. Receipt past the published prefix violates
`Publication`. Initialization with unavailable dependencies violates
`Readiness`. Removing service fairness while retaining transport and
demand fairness admits stuttering and violates `Finishes`.

On the successful bytewise run of each word, the observation controls reverse
Map iteration, reverse Set iteration, and replace R's path to a with a
same-kind, byte-identical fresh allocation. Each perturbation is applied
independently and rejected by the corresponding order or identity assertion.
The controls operate on decoded values from unchanged successful words.

Native everystate 0.4.7 exhausted 27,461 generated and 7,972 distinct
states with zero queued. Node v24.22.3 completed 1,248 positive replays and 936 oracle controls.
The aggregate SHA-256 of the 312 lowercase per-word SHA-256s in runner
order, each followed by LF, is
`d66b2bba349d3b2dab0c60a1dce52076de62612a4df4801000884576daf7adde`.
The replay verifies the build stamps and resolved production bundle hashes
against the existing pin manifest ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-date-roundtrip/pin.json`).

### Proposed exact checked-bound ruling

> Admit a finite finite verification producer witness and W bound in pinned webpack Node
> production for precisely the 312 phased schedules above. Preserve the
> ordered Map/Set constructors, their registered destinations and path
> identities, and the thirteen binary kinds at the single 16-byte window size
> in the specified key, member and value roles. Every shared identity has
> an actual retained registration in each compared walk. Each of the
> corresponding words has checked FIFO receipt at whole-row boundaries
> with normal EOF and fair completion of the four grants. The replay
> covers the concrete byte cuts and demand schedules listed above.
> The transfer to arbitrary byte cuts remains proposed. This extends the
> finite evidence for the LLP 0096/0097 addressable acyclic row. Retain the
> LLP 0096 B3 and LLP 0117 B4 rulings, the bare-result admission boundary,
> and existing all-order coverage outcomes.

Ordinary zero-width binary definitions remain open for this finite verification collection
family, including a transport cut immediately after the length comma and the
resulting installation timing relative to later model rows and normal EOF.
This applies to ArrayBuffer, typed arrays and DataView in the ordinary
root/result and private-outline placements. Empty native Map/Set inputs have
their existing rulings, including LLP 0096 B3.
