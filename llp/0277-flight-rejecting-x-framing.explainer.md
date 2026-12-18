# Finite framing for the archived Ordinary Rejecting X words

**Type:** Explainer
**Status:** Draft
**Systems:** Pinned webpack Node main production Flight

## Intent and status

Check the framing projection of the three archived complete words under
arbitrary positive contiguous FIFO offers of the published prefix.

## Behaviour

### B1: Bound publication and receipt by offsets

TLA tree/l4/flight-wire/FlightRejectingXFraming.tla#PrefixBounds

Entry ends are exclusive byte offsets from the start of the word:

| Profile | Entries in publication order | Exclusive ends |
| --- | --- | --- |
| `surplus`, both schedules | X, root, item, E | 4, 24, 28, 57 |
| `promptPipe`, prompt pipe | X, root, string, null, E | 4, 24, 4111, 4118, 4147 |
| `latePipe`, late pipe | X, root, string, E, null | 4, 24, 4111, 4140, 4147 |

Publication advances by one complete entry. A flush of several entries
can be represented by successive publication steps with no intervening
offer. The model permits offers between publication steps without
requiring a corresponding flush or host schedule. With received offset
`r` and published offset `p`, an offer takes exactly `[r, s)`, where
`r < s <= p`. Its start is implicit in the receipt frontier. The next
offer starts at `s`.

### B2: Dispatch complete rows in word order

TLA tree/l4/flight-wire/FlightRejectingXFraming.tla#DispatchBoundary
TLA tree/l4/flight-wire/FlightRejectingXFraming.tla#EndBoundary

An offer appends the dispatch ordinals whose ends lie in `(r, s]`, in
ascending order. After each offer the dispatch log must be the unique
ordered prefix whose ends have been received. This includes offers that
end exactly at an entry boundary, offers that stop inside an entry, and
offers that complete several entries. In late late-pipe failure this places null
after E. Normal input end requires receipt and dispatch of the complete
word.

### B3: Finish under normal service

TLA tree/l4/flight-wire/FlightRejectingXFraming.tla#CompleteWord

Under weak fairness of publication, FIFO offers and normal end, each
profile eventually reaches normal end. Publication and receipt
increase bounded frontiers. Once publication is complete, an offer is
enabled whenever receipt is incomplete. Full receipt enables normal
end. This is a service premise on the finite framing projection.

### B4: Retain the observation contract

Prose-only. Repeat readers, call sites and delivered outcomes are
retained by reference. LLP 0272 B1–B3 covers the late-pipe failure post-EOF program,
including A2's null fulfillment in prompt pipe and rejection in late
pipe. LLP 0130 B6–B8 covers the surplus-read failure surplus disagreement at A3 despite
the shared word. Post-rejection service still requires every serviced call, including
surplus calls and late reads into retained slots.

## Sources

- post-rejection service, the surplus-read and late-pipe failures retain the full observations
  and the two counted FAILs. The archived evidence is indexed in the
  [wire coverage matrix](0093-flight-wire.explainer.md#post-rejection-service-rejecting-repeatable-iterable).
- LLP 0100 B1 gives the complete-row dispatch rule. LLP 0138 B1–B6
  gives the late-pipe failure word orders. LLP 0130 B6–B8 supplies the shared surplus-read failure
  word. LLP 0272 B3 explains why all rows of the late-pipe failure words dispatch
  and records the separate final-empty residual control. The offsets
  describe the original source-derived evidence.
  surplus-read failure evidence,
  late-pipe failure evidence.

## Invariants

The configured safety properties are paired with B1 and B2.
They check publication and receipt bounds, ordered dispatch, and the
prerequisites for normal end.

## Model

The publication frontier stays exact. The receipt frontier preserves
zero and each entry end as singleton classes. Each nonempty strict
interior between consecutive boundaries is one class represented by its
first offset. Every offer between classes projects to a model offer:
both endpoints retain their order relative to each boundary, including
the publication limit, so the list of crossed ends is identical. A
positive offer within one interior crosses no end and projects to a
stutter. Conversely, from any exact offset in the source class of a
model offer, offering through the representative of the later class is
legal and crosses exactly the modeled ends. Publication and end lift
unchanged. The quotient therefore preserves the framing traces up to
stuttering. Collapsed positive offers cannot postpone progress
indefinitely because each consumes at least one byte of a finite word.
A receipt offer is enabled in both graphs exactly when the received
frontier is below the published frontier.

Six named faults check the properties independently. Partial
publication and receipt past publication violate `PrefixBounds`.
Dispatch before the complete end and omission of a row at an exact
end violate `DispatchBoundary`. Ending on full publication before full
receipt violates `EndBoundary`. Omitting FIFO offer fairness permits
a stalled execution that violates `CompleteWord`.

## Rulings

the surplus-read and late-pipe failures remain counted FAILs. The framing result covers the three
complete words in B1. The abstract final-empty residual in LLP 0272 B3
stays outside concrete credit. This check uses only the archived
offsets. Stopped words and runtime observations are outside its domain.

## Verification and completion

With dependencies from the checkout's lockfile, the Everystate 0.4.7
targeted check generated 392 states and exhausted 100 distinct states
across the three profiles. All six registered faults failed at their named property.
The LLP reference and property pairing checks passed.

```sh
pnpm check --only FlightRejectingXFraming --workers 1
```

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

At archive commit `754fd9f0` the model command is the same and the
reference and pairing scripts are `pnpm check:llp-refs` and
`pnpm check:pairing`.
