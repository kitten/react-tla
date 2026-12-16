# File metadata in successful fresh Flight constructors

**Type:** Explainer
**Status:** Active
**Systems:** R-097, [Q54](0003-sources-and-rulings.explainer.md#q54), pinned webpack Node main production Flight
**Date:** 2026-12-11

## Intent and status

Account for the authored and generated File fields in the two successful
fresh `[a, b, form]` profiles recorded in
[LLP 0245 B2](0245-flight-native-constructor-row.explainer.md#b2-host-generated-metadata-is-observable-on-fresh-constructors).
The profiles differ only in the File's authored name and lastModified.

## Behaviour

### B1: Producer omission

TLA tree/l4/flight-wire/FlightFreshFileMetadata.tla#ProducerOmission

The authored File fields are `("authored.txt", 123)` and
`("other.txt", 456)`. The producer outlines ordered FormData entries
and serializes the File through the Blob path. The File position in
each recipe carries the Blob kind, MIME type, and ordered byte parts.
Both authored variants yield the same recipe. LLP 0245 records identical
229-byte production words for those variants at the pin.

### B2: Receiver generation

TLA tree/l4/flight-wire/FlightFreshFileMetadata.tla#ReceiverGeneration

The receiver constructs a Blob from the recipe and passes it with the
authored entry key to two-argument FormData append. The File stored at
that entry has the receiving host's default name `blob` and a
`lastModified` from the receiving construction window. The completed
model outcome retains the exact name and timestamp for each clock sample.
The entry key remains `dup`.

### B3: Ordered content

TLA tree/l4/flight-wire/FlightFreshFileMetadata.tla#OrderedContent

The content projection removes just the File name and timestamp.
It agrees with the authored root's content at each position.
Both direct Blobs carry bytes `[1,58,2,44]` and MIME type
`application/octet-stream`. The FormData sequence retains
`dup=α`, `other=""`, `dup=File([4,10,5], text/plain)`, and
`dup=ω`, in that order. Blob and File sizes follow from the byte lengths.

### B4: Literal comparisons

TLA tree/l4/flight-wire/FlightFreshFileMetadata.tla#LiteralComparisons

| Comparison for one fresh author | Projected content | File name | File lastModified | Literal modeled value |
| --- | --- | --- | --- | --- |
| Authored and completed, at either demand time | Equal | Different | Different | Different |
| Same consumer program before bytes and after EOF, on the same complete word | Equal | Equal | Different | Different |

The second comparison uses the separated construction windows of the
audited replay. The example timestamps are 1797019945043 and 1797019945088.
These are samples of the receiving clock in that replay. Another schedule's
timestamp equality depends on its clock readings.

## Sources

[LLP 0245 B2](0245-flight-native-constructor-row.explainer.md#b2-host-generated-metadata-is-observable-on-fresh-constructors)
records the fresh profiles, the wire control and the sampled outcomes.
Its [source mapping](0245-flight-native-constructor-row.explainer.md#sources)
connects the ordered entry outline, the Blob serialization and the
receiver's two-argument append.

## Invariants

B1 checks the recipe collision and omission. B2 checks the stored
generated pair. B3 checks the content projection against the author.
B4 checks the component and whole-value comparisons.

## Model

The four completed cases cross the two authored pairs with the two
clock samples from the audited fresh comparison. Reusing the samples
for the changed profile is a finite abstraction of metadata-independent
generation. The samples represent one observed replay pair, with the
clock provided as input to the construction operation. The encoding
stores timestamps as lossless decimal strings and the two non-ASCII
entry values as Unicode code-point sequences.

The abstract word is a completed recipe. The model flattens the two
file parts on receive and takes the two direct Blob payloads as fixed.
The model starts at completed observations. Its scope is ordered
payload and File metadata in the fresh roots. LLP 0098 covers scheduling
and direct Blob distinctness within its own finite slice.

## Rulings

[R-097](0245-flight-native-constructor-row.explainer.md#r-097) retains the authored and
receiver-generated fields in the comparison. The content projection
is a separate checked claim, and the full literal comparisons retain
their disagreements. This correspondence covers the audited successful
fresh-constructor profiles with the observed separated-clock replay.
The ordinary constructor row remains open.

## Verification and completion

```sh
pnpm check --only l4/flight-wire/FlightFreshFileMetadata.cfg
```

Everystate 0.4.7 and TLC each exhausted four distinct completed states
with the adjacent configuration. All four invariants, LLP references,
and property pairing passed. The source correspondence uses the
existing LLP 0245 audit.
