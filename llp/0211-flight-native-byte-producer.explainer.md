# Successful Flight native byte-stream producer

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node production, TLA+
**Date:** 2026-12-11

## Intent and status

Check the successful fixed-window producer and demanded observation slice
of the [native byte ReadableStream matrix row](../docs/support/flight-wire-coverage-matrix.md).
Use [LLP 0257](0257-flight-native-byte-row-bound.explainer.md) for the
four-profile bound and the remaining row obligations.

## Behaviour

### B1: A native byte stream owns one ordered word

TLA tree/l4/flight-wire/FlightNativeByteProducer.tla#OrderedWord

A native byte stream at the root uses the byte start `r`, not the
object start `R`. The root references the stream handle. Flight reads
the authored nonempty windows through its default reader, writing one
`b` row for each resolved window with exactly the view's bytes. The same
handle owns a single empty `C` row after the producer's done. Pipe and
FIFO transport service may lag production but do not reorder the word.
Each author uses a fresh native byte stream with offset
views, one controller enqueue per pull and a separately released close.

### B2: Partitions change read chunks but not the ordered bytes

TLA tree/l4/flight-wire/FlightNativeByteProducer.tla#OrderedBytes

TLA tree/l4/flight-wire/FlightNativeByteProducer.tla#ReadShape

An owned input callback may end inside a payload. That fragment is
readable before its row completes. A default read takes one queued
fragment. A BYOB read with a fresh Uint8Array and minimum one can split
a queued fragment at capacity or combine queued fragments across
windows. A read pending on an empty queue can take the first fragment
without waiting to fill its view. Every observed data result extends
the same authored byte prefix. Only the concatenation and successful
terminal are compared across reads and partitions under R-089.

### B3: Finish the healthy transport and pay admitted read debt

TLA tree/l4/flight-wire/FlightNativeByteProducer.tla#Complete

Local `C` permits a done result once all bytes have been drained. EOF
does not pay that read debt. An attached reader is modeled as continuing
to call until done. A default reader may owe its final empty-queue read
before `C`. For BYOB the terminal read is only issued after `C`; a BYOB
read issued before `C` must have queued data or at least one byte still
to arrive. This does not certify empty-queue BYOB debt at close.

## Sources

[LLP 0094 B5–B6](0094-flight-ordered-terminal.explainer.md#b5-a-byte-stream-publishes-a-byte-prefix-not-a-row-prefix)
gives the prior decoder evidence and the native queue rule. The pinned
serializer probes BYOB capability, uses a default reader, issues successive
reads after each serialized window, and emits `C` on done.
`Source packages/react-server/src/ReactFlightServer.js:1872@f732f2ad70f3`
The client retains row progress across callbacks, and isolates a completing
slice when more input shares its backing buffer.
`Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`

## Invariants

- INV-NATIVE-BYTE-WORD — TLA tree/l4/flight-wire/FlightNativeByteProducer.tla#OrderedWord
- INV-NATIVE-BYTE-PREFIX — TLA tree/l4/flight-wire/FlightNativeByteProducer.tla#OrderedBytes

## Model

The logical rows are `r`, root, one `b` row per window and `C`. Both
ordinary profiles have two windows. Production abstracts each successful
pull settlement into its row append. Pipe can occur before or after any
append, and a host offer takes any nonempty ready row prefix. Receive
erases header-only cuts and lowers
a cross-row callback to ordered row-local steps. In each payload it
chooses any next nonempty prefix of the remaining bytes. Thus each
projected payload partition is covered, including the unsplit and
one-byte extremes. A pending native read is serviced before another
fragment is accepted. The model also permits a read between projected
steps that belonged to one concrete callback, so it does not assert
that every model schedule is a concrete callback schedule.

The one consumer may attach after root receipt and keeps its reader
mode. `Call` admits one outstanding call. For BYOB it admits a call if
bytes remain to arrive, bytes are queued, or `C` has arrived. Each BYOB
call independently chooses capacity 2 or 4 with minimum one. `Ready`
holds for an outstanding call with queued data or local `C`, and while
it holds `Receive` cannot advance. EOF can occur once `C` is received,
independently of queued bytes and read debt.

Weak fairness applies to `Produce`, `Pipe`, `Offer`, `Receive`, `End`,
`Call` and `Service`. `Attach` is optional and has no fairness premise.
`ReadShape` checks the length of each observation advance. `OrderedBytes`
checks the bytes and drainage. `Complete` requires EOF, repayment of
every admitted outstanding read, and eventual done after attachment.
The model represents reader mode and done as state and leaves the public
capability check and terminal result shape to the replay.

## Rulings

Q69 bounded success eligibility only, at the two exact pinned webpack
Node production authors below, over healthy FIFO transport with
owned buffers. There is no cutoff claim. Errors, cancellation, pending
empty BYOB at close, larger minimums, other element types, broader
authored windows and placements, backpressure stops, development and
other renderers remain outside this ruling.

| Authored windows (decimal bytes) | Wire bytes | Payload partitions | Distinct model states | Pinned replays |
| --- | ---: | ---: | ---: | ---: |
| `[145,0,10] [254,58]` | 30 | 8 | 1,199 | 119 |
| `[58] [0,44,255]` | 29 | 4 | 630 | 104 |

## Verification and completion

[FlightNativeByteProducer.cfg](../tree/l4/flight-wire/FlightNativeByteProducer.cfg)
selects `three-plus-two` and
[FlightNativeByteProducer.alt.cfg](../tree/l4/flight-wire/FlightNativeByteProducer.alt.cfg)
selects `one-plus-three`. The table above counts the original standalone
cut and live controls for those authors. The current launcher also runs
`single` and `three-windows` as described in LLP 0257.

Run the standalone model check with native everystate 0.4.7 and
the replay with stamped pinned bundles.

```sh
pnpm flight native-byte-producer -- <new-report-dir> <native-everystate>
pnpm flight native-byte-producer-source --mode production -- <stamped-.react-dir>
```

Both ordinary profiles exhausted their finite graphs and checked
liveness. The four shared mutants fail `OrderedWord` on premature close,
`OrderedBytes` on partial-byte loss, `ReadShape` on fragment-only BYOB
service, and `Complete` on unpaid terminal debt. The shape mutant uses
`one-plus-three`. The six standalone witnesses use `three-plus-two`.
They reach production before pipe, a read after receipt of only the
first payload byte, capacity 4 owed with both windows queued, a default
read owed after all payload bytes have been read and before `C`, done
before EOF, and EOF before attachment. In the BYOB witness, capacity 4
can consume all three bytes of the first window and one from the second.

Pinned replay checks the exact captured words for gated early pipe
and late pipe. It uses the joined word, every single wire cut,
one-byte callbacks and every row-local payload partition with separate
headers. Each is drained after EOF by default and by both BYOB
capacities. Live samples issue a read before the first payload,
inspect the result before feeding the remainder, and verify local
done before ending the Node input. These controls exercise public APIs
and the specified callback groupings. LLP 0257 records the joint programs,
React revisions and bundle digests.
