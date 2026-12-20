# checked bound for mixed ordinary closed-outline collections

**Type:** Explainer
**Status:** Draft
**Systems:** Flight webpack Node production, TLA+

## Intent and status

Bound nine authored products and both writer orders in the
[mixed collection evidence](0247-flight-mixed-collection-row-bound.explainer.md#mixed-collection-measurements).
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

The [exact family and its limits](0247-flight-mixed-collection-row-bound.explainer.md#mixed-collection-measurements)
give a bounded positive slice of finite verification. [R-093](0096-flight-wire-collections.explainer.md#r-093)
continues to record both enrolled failures.

## Verification and completion

The [verification record](0247-flight-mixed-collection-row-bound.explainer.md#verification)
records the exhaustive model run, faults and public replays. Run the
separate R-093 registration control with
`pnpm exec sh conformance/flight/flight-collection-row-boundary/check.sh`.
That model checks publication and completion with the unregistered
placement, demonstrates the identity counterexample, then checks
identity with registration enabled.

The public runner requires the
historical artifact manifest ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-date-roundtrip/pin.json`)
for React `f732f2ad70f3`. Reproduce the recorded replay from the
repository archive before the pin refresh (`d5a96215^`) with a
manifest-matching build. The focused model check runs from the current
checkout independently of that build.

<!-- Ruling records -->

## Mixed collection measurements

The graph generator ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-mixed-collection-row/graphs.mjs`),
model checks ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-mixed-collection-row/check.mjs`) and
replay ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-mixed-collection-row/replay.mjs`) share
[the historical pin requirement](0133-flight-date-symbol.explainer.md#sealed-replays).

Eight member-first products cross three independent choices.

| Axis | Choices |
| --- | --- |
| Array home | Root fields or Set outline positions |
| Promise reservation | Root fields or first discovery in the Set outline |
| Binary Map value | Uint8Array or DataView, each 16 bytes at offset 3 in a 22-byte backing |

Root holds pending native Promises A, B and Alias, with optional array and
key handle fields. X and Y are distinct arrays containing `7`. H and I
are distinct pending native Promise keys whose outcomes are separately
allocated records with equal contents. The Set iterates Y, X, H, I and
1024 lambdas. The Map iterates five pairs in order, with keys `"set"`,
X, Y, H and I. Their values are the Set, the binary window, undefined,
`"first"` and `"second"`. This uses the dense Map pair placement admitted
by [LLP 0117](0117-flight-mixed-collections.explainer.md).
The Unicode string has its own positive 2048-byte text row.

After root publication release A and B in each order, waiting for each
predicted batch. Then settle Alias, H and I in that order, each with its
own batch. The two physical append orders are:

| Competing order | Complete rows in append order | Set destination |
| --- | --- | --- |
| Map first | Root, text, Set input, binary, Map input, A, B, Alias, H, I | Map input pair 0 value (member-first) or pair 2 value (key-first) |
| Set first | Root, text, Set input, B, binary, Map input, A, Alias, H, I | B field `set` |

The positive-only runner ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/flight-mixed-collection-row/replay.mjs`)
uses the pinned production public server and client APIs. It checks
the producer batches byte for byte and replays the captured bytes
in three ways. Bytewise FIFO subscribes early and checks each row's
grant boundary, including partial binary and Unicode rows. The
retained replay starts demand after normal EOF. The alias-first
replay receives full FIFO rows and observes Alias before subscribing
to either writer. All three compare the revived graph to the
authored graph, including Map and Set iteration and membership,
undefined placement, brand, window bytes, and a bijection of
observable identities. When the key-first Map grants first, demands for
H and I use its first two key handles. When the Set grants first, demands
use its corresponding members. In bytewise delivery the first writer
grants before either result row arrives, and H grants while I's result
is still pending. Hidden initialization and byte parsing are
abstracted into full-row receipt and dependency-ready initialization
in TLA.

This evidence is for the exact family, schedules and ordinary roles
above. The rest of the mixed row remains open. The two exact
[R-093 FAIL enrollments](0096-flight-wire-collections.explainer.md#r-093) retain their scope.

### Verification

Everystate 0.4.7 exhausted eight initial graphs with 363,348 generated
states, 78,768 distinct states and an empty queue. Six independent
faults witnessed out-of-order receipt, early initialization, premature
key demand, spurious key settlement debt, substitution of the Set
input for the constructor destination, and loss of demand fairness.

Pinned Node v24.22.3 on Darwin arm64 matched 18 producer words and
completed 54 public replays. The observation checks rejected 54
in-memory controls covering reordered Map entries, split array aliases,
and merged key handles. The SHA-256 of the newline-terminated sequence
of the 18 word digests is
`b233c0296b69c73fc95ae05468a30cfb5fd809e0263e00b18b98b32e8270cc04`.
