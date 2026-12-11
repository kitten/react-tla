# Successful object stream with a later waiting head and ready models

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, pinned webpack Node main production Flight
**Date:** 2026-12-11

## Intent and status

This evidence extends [LLP 0163 B8](0163-flight-stream-ready-successors.explainer.md#b8-a-bounded-production-reader-preserves-the-delivery-readiness-and-completion-roles)
at local base `00b1deb`. It checks a head at ordinal two and
successors that add two model chunks to the head's listener chain.

## Behaviour

### B1: Admit distinct item owners through local done and normal transport end

TLA tree/l4/flight-wire/FlightObjectStreamModels.tla#Delivery,
TLA tree/l4/flight-wire/FlightObjectStreamModels.tla#Ready,
TLA tree/l4/flight-wire/FlightObjectStreamModels.tla#Ordered, and
TLA tree/l4/flight-wire/FlightObjectStreamModels.tla#Completes.

The authored root holds one ordinary native ReadableStream. Its six
successful reads yield these values, then the author closes the controller.

| Owner | Authored value | Readiness |
| --- | --- | --- |
| 1 | Plain record with a fresh Uint8Array | Own view definition and model |
| 2 | Plain record with a native one-part Blob and fresh Uint8Array | Own view and model, Blob part and input |
| 3 | Short nonempty scalar Unicode text with a newline | Direct T |
| 4 | Plain record with a dense array of null, Boolean, finite number, 1,024 UTF-16 units of scalar text and a fresh Uint8Array | Own T and view definitions and model |
| 5 | Fresh Uint8Array equal in contents to the head view | Direct o |
| 6 | Plain record with a fresh Uint8Array and short inline text | Own view definition and model |
| 7 | Author closes normally | Local C |

All arrays and native values are freshly allocated with owned backing
storage. The captured item definitions precede their models. The Blob
part and input arrive together as a publication block after the head.
The author gates successive pulls to reach each of the five placements
before a later item or C. Immediate pulls give the sixth placement,
after C. Each placement is captured at Writable high-water marks 1 and
65,536. The harness checks the drain observation at each capacity.

Public client reads preserve item boundaries, order, constructors,
payloads, and distinct result allocations. With live demand the first
ready model can be read while the head still waits. Neither a ready
successor nor C can bypass the head. With all bytes accepted and live
demand through the seventh read, local done is observed before the
input ends. With demand deferred through EOF, the reader still drains
the same six values and done.

## Sources

[LLP 0163 B1–B6](0163-flight-stream-ready-successors.explainer.md#b1-the-producer-queues-each-item-before-the-next-read)
gives the production producer, dispatch and listener-chain correspondence
at `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
The [public probe](../scripts/check-flight-object-stream-delivery.mjs)
uses the existing B8 pinned loader, writable capture, framing scan and
conformance runner. Both producer and replay use public Flight and
native stream APIs.

## Invariants

- INV-OBJECT-STREAM-MODELS-DELIVERY TLA tree/l4/flight-wire/FlightObjectStreamModels.tla#Delivery
- INV-OBJECT-STREAM-MODELS-READY TLA tree/l4/flight-wire/FlightObjectStreamModels.tla#Ready
- INV-OBJECT-STREAM-MODELS-ORDER TLA tree/l4/flight-wire/FlightObjectStreamModels.tla#Ordered

## Model

As in B8, publication is independent of FIFO receipt. Receipt advances
through a proper row prefix and the final byte. A reader can issue one
pending read at any cut after the root. The delivery invariant checks
regular row order, unique roles, the Blob block after the head and full
receipt before EOF. The separate readiness oracle uses each ordinal's
set of complete input roles.

A waiting head starts a listener list. A ready model behind it appends
a new list, and direct successors append to the current list. Local C
appends the final effect if the head is still waiting. No subsequent
handle row follows C. Blob input dispatch commits the outstanding lists
in order as one synchronous wake, by LLP 0163 B3–B5. The invariant
compares the resulting effects with the longest consecutively granted
owner prefix, and compares reads with that effect prefix. EOF adds
no grant, enqueue or close. All nonstuttering transitions advance a
bounded publication, receipt or reader frontier, or set EOF. Weak
fairness of their union rules out stopping with service enabled. It
assumes successful host reads, writes and delivery and reader demand
through done.

The abstraction collapses byte prefixes that complete no row and
permits scheduling between rows within a concrete delivery. The source
correspondence uses B8 framing and the B3–B5 synchronous production
cascade. Concrete conform checks observe bytes, public demand, settled
reads and transport end. Internal listeners and grants are checked by
the model and the source argument. Backing-buffer identity and offsets
are outside the value comparison. Writable pressure is sampled during
capture, with no capacity state in the model.

## Rulings

Proposed Q69 bounded credit for the production owner-order and normal
completion slice of the successful ordinary object ReadableStream row.
The exact six-item shape in B1 extends the three B8 profiles with a
ready-model prefix, both supported nonempty direct roles and two ready
model successors. Credit covers its six Blob placements under full
normal FIFO service with fair demand through done.

The full matrix row stays open for bounded checking. The production
bound still lacks empty direct text and view roles, including final
empty items that use C's bytes, and zero-length view definitions in
ready models. The matrix also admits the separate B7 development
`OSR-D` profile. Its timing D, handle attachment, pending-count
decrement and Promise-job service have a source argument and need
their own bounded check. Wider ready-item trees, head positions and
successor counts remain under the existing source premises. This
ruling assigns no Q60 cutoff or Q62 pass.

## Verification and completion

With stamped artifacts and lock-matched offline tools:

```sh
pnpm --config.verify-deps-before-run=false --offline run check --only FlightObjectStreamModels --jobs 4 --workers 1
pnpm --config.verify-deps-before-run=false --offline exec node scripts/check-flight-object-stream-witnesses.mjs <new-report-directory> --ready-models
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node scripts/check-flight-object-stream-delivery.mjs <pinned-.react-directory> --ready-models
```

Everystate 0.4.7 generated 8,030 states and exhausted 3,304 distinct
states with fair completion. The five model controls detected Blob
publication before the head, dispatch of a partial row, bypass of the
waiting head, reversed wake order, and withheld terminal reader
service. The five witnesses reach the ready prefix
before the head, two pending model lists with close owed, wake before
the second successor model, done before EOF, and first demand after
EOF. Twelve native captures and 48 conforming replays cross six Blob
placements, two capacities, row and byte partitions, and live or
post-EOF demand.

The pinned production server and client bundle SHA-256 digests are
`4efafce0e79b820c42df284119c95118f525ee57735ddfdcdd34d0b8fd2cf5dc`
and `a0293199f0e02edb1d37e621518cfdad1a90bf83a6521d3c9a4b54ebb5c5b076`,
respectively.
