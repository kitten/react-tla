# Flight length-row framing is independent of the byte partition

**Type:** Explainer
**Status:** Draft
**Systems:** pinned webpack Node client byte parser (Node webpack)

## Intent and status

The [coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix)
row for native ArrayBuffer, typed views and DataView gives **W for
framing**. The outlined plain text row uses the same framer. Until this
LLP, the framing part of these rows had only the threshold model of
[LLP 0100](0100-flight-row-completion.explainer.md) B1. That model
checks fixed dispatch points, not the parser loop.

This LLP transcribes the length-row path of the client parser loop at
React `f732f2ad70f3334c7631b4cf7da413b0471521ea` into TLA. It checks one
loop pass from every state of a local universe against a reference
framer that comes from the row grammar and the pinned dispatch timing (B2). B3 explains a candidate cutoff argument projection into the local universe. B4
explains the proposed composition along a run and records the four
checked two-row words. Transfer to arbitrary words, lengths, payloads
and partitions remains open.

Keep these results apart:

- **Checked step (B2).** `StepSquare` holds on all the enumerated states of the
  universe. Ten direct benign mutants of the live operators fail it.
- **cutoff argument lift (B3).** A hand argument about the operator text. It uses
  locality, an affine argument for digit folds and payload endpoints,
  and data independence for payload bytes.
- **Run composition (B4).** A hand induction over passes and slices.
  `RunFramed` and `RunComplete` check it at four fixed two-row words.
  That check is finite regression, with two mutants.
- **Replay (B6).** The current production parser agrees with the transcription on the selected words and cuts.
- **Deletion (B7).** Compare the suffix before and after removing one completed row on 30 pairs of constructed decoder inputs.
- **Open (B5).** General source correspondence of the transcription,
  definition-before-use, transport and revival. No producer row and no
  iterator cell closes.

## Behaviour

### B1: The transcription follows the pinned parser loop

`Iter` in `FlightLengthFrame.tla` is one pass of the `while` loop of
`processBinaryChunk`. It keeps the five row states, the hexadecimal ID
and length folds, the tag classification, the length end index
`i + rowLength`, the stash of the rest of a slice, the dispatch of the
buffered slices with the last view, and the reset. A stash leaves `i`
and breaks the loop. A length-row dispatch does not skip the next byte.
A newline-row dispatch does. The newline and byte-stream (`b`) branches
are transcribed but are not in the claim.

A byte is a record of its code and a witness. Payload codes include
`:`, `,` and newline, so a parser that reads payload as header fails.
`Fold(x, b)` writes `(x << 4) | digit` as `16x + digit`. That is exact
for a representable ID or length by the prefix argument in LLP 0100
(Framing and routing refinement). The transcription omits the GC
check, debug accounting and view offsets. The decode and revival of
a dispatched row are outside this step (B5).

B1 is a prose-only transcription. B6 and B7 compare actual passes with `Iter` on the named inputs.

### B2: One pass agrees with the row grammar

A benign length row is one or more ID digits, `:`, a tag, one or more
length digits, `,` and that many payload bytes. The tag is `T` or a
typed array or DataView tag (LLP 0097), not `b`. `Ideal(r, base, q, fl)`
is the parser state after `q` bytes of row `r`, defined from the
grammar with an independent digit table. At the comma of a zero-length
row, `Ideal` stays pending until a later byte (`fl`).

Take a state that matches `Ideal` at `q`. The buffered slices may split
the pending payload in any way. Take a slice with at least one unparsed
byte starting at row byte `q + 1` or, for a zero-length row pending
dispatch, at the first byte of the next row. Then one pass of `Iter`:

- consumes `K` bytes, with `K = 0` only for a pending zero-length row;
- does not consume past the end of the row;
- reaches a state that matches `Ideal` at `q + K`;
- emits the row exactly when `q + K` completes it, with its ID, its
  tag and its payload as the concatenation of the passed slices;
- emits nothing otherwise.

`Matches` compares the buffer by concatenation only. Binary merge
(LLP 0097) and streaming UTF-8 decode (LLP 0100) supply that quotient.

TLA tree/l4/flight-wire/FlightLengthFrameStep.tla#StepSquare

### B3: Proposed projection of a step violation

The universe has three row families. Family I has every hexadecimal ID
digit and the ID `f1`. Family T has every grammar tag. Family N has the
lengths 0 to 4, `00` and `03`, with tags `T` and `A`. Additional
`T` rows put each hex digit in a one-digit length and after a leading
`1`. For payload lengths up to four, the universe includes all
uncompleted parser positions, including a zero-length row pending
dispatch, and all splits of the pending payload. For larger lengths it
includes only header positions. The slice has 0 to 2 already parsed
bytes and up to 5 available bytes, with bytes after the row taken from
the start of a next row.

The proposed reduction requires a violation outside the universe to
map to a violation inside it. The cases are:

1. **Locality.** `Iter` reads `c[i + 1]` only in a header state, and
   that byte is in the row. In a payload state it reads only `Len(c)`,
   `i` and `rowLength`, and copies the bytes from `i + 1` up to the
   end index. These are in the row, or are the rest of the slice in a
   stash. Bytes before `i` enter only through the index, and bytes
   after the row only through `Len(c)`. Remove parsed bytes so that
   at most two stay, and remove bytes after the row so that at most
   one stays past the row end. Every index and comparison moves by
   the same amount, so the case and the violation do not change.
2. **Header states.** The pass reads the state, the accumulator `x` and
   one byte. The colon, tag and comma steps copy `x`. A digit step
   gives `16x + Hex(b)`. `Ideal` gives `16x + DigitVal(b)` by the
   definition of `HexVal`. Both sides are affine in `x` with the same
   slope for every `b`. The universe has `x = 0` with all 16 digits
   and a nonzero ID prefix. The length branch separately tests all
   digits with prefixes 0 and 1. Both branches use the same Fold. The 14 tags are all in
   family T.
3. **Payload states.** The pass branches only on the order of the
   remaining length `m`, the available count `a` and zero:
   flush (`m = 0`), dispatch (`1 ≤ m ≤ a`) or stash (`m > a`). No
   branch reads a payload code. By data independence, any payload
   maps to the universe payload, and the witnesses keep positions
   distinct. The ID and tag fields are only copied. In each branch, the consumed count, the new length and
   the passed bytes are row positions whose interval ends are affine
   in the parsed count, the buffered count, `m` and `a`. The buffer
   split enters only through concatenation, and the universe has all
   splits of up to three bytes. Each branch region of the universe
   contains a spanning set after translating the absolute offsets
   to the slice index. In coordinates (pre, m, a), dispatch uses
   (0,1,1), (0,1,2), (0,2,2), (1,1,1). Stash uses (0,2,1),
   (0,3,1), (0,3,2), (1,2,1). Buffered count can vary independently
   by one while keeping (pre, m, a) fixed, checking the fourth
   direction. At zero length the pending row has no payload or stash,
   and the immediate emission consumes zero bytes for any available
   count. Agreement of affine forms on a spanning set gives agreement
   on its affine hull.

The argument depends on the text of `Iter`. A changed operator needs a
new argument. This rule is prose-only.

### B4: Every partition of a word frames the same rows

Let a word be the concatenation of benign length rows. Feed it to the
parser as nonempty slices in order. Induct on passes and slices with
this invariant. After `a` parsed bytes, the emitted rows are the rows
before row `j + 1`, and the state matches `Ideal` of row `j + 1` at
`a` minus the start of that row. `Reset` is `Ideal` at 0. B2 and B3
give the step, with the rest of the slice as the following bytes. A
completed row with a nonzero length ends at the start of the next row,
where `Ideal` is `Reset`. A slice boundary keeps the state, and the new
slice starts at `i = 0`. The loop ends because each pass consumes a
byte, breaks, or is a flush that a consuming pass follows.

At the end of the word, every row is emitted except a final zero-length
row. That row stays pending at its comma until later input, as LLP 0100
B1 states. The run model checks independence of the emitted ID, tag and payload,
the final state up to buffer splitting and the end count for four
two-row words over every partition with slices of 1 to 3 bytes. The
general partition claim remains open.

TLA tree/l4/flight-wire/FlightLengthFrame.tla#RunFramed
TLA tree/l4/flight-wire/FlightLengthFrame.tla#RunComplete

### B5: What stays open for the producer rows

The original framing checks cover the local step universe and the four
two-row runs in B4. B6 adds a finite production comparison. These parts of the native binary and outlined text rows still
depend on source or transport:

- **Source correspondence.** B1 is a hand transcription. B6 checks the bit fold and
  retained views at the observed offsets. Other inputs and the aligned
  or copied `b` slice still need JavaScript correspondence.
- **Definition before use.** The row's first missing premise is an
  inventory of the routes that can name or reserve a definition before
  its install. Framing does not reach it. It depends on the server
  emission order and on install before lookup (LLP 0100, Installation).
- **Transport.** W needs FIFO delivery of the produced word in
  nonempty slices, stable receipt of each slice, and a normal end. The
  lemma assumes these premises.
- **Revival.** Type, window, alias and text decode after dispatch use
  LLPs 0097, 0099 and 0100. Their own evidence status does not change.
- **Out of scope.** Newline rows, byte-stream rows, string chunks,
  unrepresentable IDs or lengths, malformed words, and errors.

This rule is prose-only. No producer row closes. All-order coverage is unchanged.

<a id="b6"></a>
### B6: Compare the saved parser state and each dispatch to Iter

TLA tree/l4/flight-wire/TraceLengthFrame.tla#PassAgreement

On the production Node pin, compare each pass from its input state,
slice and zero-based index to the actual next state, index, break flag
and row events. A payload byte carries its code and one-based position
in the original word. Check each retained window separately, including
earlier slices. At slice exit the saved ID, tag, remaining length, state
and buffer must equal those at the next entry. Each write must reach the
loop and save its state once. Adjacent passes must agree on the offset.
The harness checks this continuity before sharing identical pass checks.

Use all 2,048 nonempty-slice partitions per 12-byte decoder word. These
are the four B4 words and `a:T2,é1:A0,` encoded as UTF-8. Count dispatches
independently, excluding a final empty row with no successor. Separately
replay the two [producer words](0180-flight-empty-placement.explainer.md#b9)
at their selected cuts. These observations do not assert that the server
emits the five decoder words.

The first two B4 words contain the same two rows in opposite order.
When `a:A0,` is last, no byte follows the comma. The parser remains
in `blen` with ID 10, tag 65 and length zero. With the same empty
payload first, the next row supplies a byte and both rows dispatch.
Retaining only the payload therefore loses an observable distinction.
Deleting one successor byte need not remove all later input. A general
reduction still has to preserve the header accumulators, retained
positions, successor availability and pending owner, then compose
the single-step result over a run.

<a id="b7"></a>
### B7: Remove one complete row at a reset boundary

TLA tree/l4/flight-wire/TraceLengthProjection.tla#AdjacentSteps
TLA tree/l4/flight-wire/TraceLengthProjection.tla#RebasedPass

At bd1b10d8245d on the production Node decoder compare the same
suffix after deleting the complete six-byte prefix `9:T1,y`.
Use `1:A0,` alone and followed by `2:T1,z`, with or without
a preceding `1:x` line that is never deleted. Also use
`1:T4,éab` and `1f:T4,éab2:A0,` without the controller.
These are constructed decoder words. In each pair use one write,
a separate prefix write, single suffix bytes with the first joined
to the prefix, cuts at 1, 4 and 5 when internal, or a cut before
the last byte. A separate controller line always has its own write.

Find the prefix dispatch by ID and pair all following passes by
index. Check Iter independently on both sides. Remove the prefix
from the first slice only if it shares that slice with the suffix.
Subtract its width from the two slice indices in that case and
from all suffix byte positions in every slice, retained window and
dispatch. Check the parser fields, break and output at every pass.
This detects a first mismatching pass even if later states agree.
A retained controller occupies positions 1 through 4. In that case
the deleted row starts at position 5. Assuming position 1 fails.

In separate one-write inputs, deleting the initial digit of
`1f:T4,éab` changes the dispatched ID from 31 to 15. Removing
the final 2 from `1:A0,2` leaves no successor and no dispatch.
The check is local to these reset boundaries. It does not preserve arbitrary producer histories,
admit deletion inside a header, prove the B3 lift or change B4.

## Boundary contract

| Boundary | Input | Output or premise |
| --- | --- | --- |
| Transport | A produced word of benign length rows | Nonempty slices in order, each stable until parsed. Premise, not checked |
| Framer | Saved row state and one slice | One pass at a time agrees with `Ideal` (B2, B3) |
| Revival | Row ID, tag and concatenated payload | LLP 0097 and LLP 0100 consume the row. Not checked here |

## Sources

- OBSERVED B7, `Source packages/react-client/src/ReactFlightClient.js:6189@bd1b10d8245d`.

- OBSERVED B6, `Source packages/react-client/src/ReactFlightClient.js:6189@bd1b10d8245d`
  and `Source packages/react-client/src/ReactFlightClient.js:5860@bd1b10d8245d`.

- `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`
  starts the parser. `Source packages/react-client/src/ReactFlightClient.js:6206@f732f2ad70f3`
  runs the loop only while the slice has bytes.
- `Source packages/react-client/src/ReactFlightClient.js:6209@f732f2ad70f3`
  reads a hexadecimal row ID, and
  `Source packages/react-client/src/ReactFlightClient.js:6211@f732f2ad70f3`
  ends it at the colon.
  `Source packages/react-client/src/ReactFlightClient.js:6222@f732f2ad70f3`
  selects a length row, and
  `Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`
  selects newline rows.
- `Source packages/react-client/src/ReactFlightClient.js:6272@f732f2ad70f3`
  ends a length row after its byte count.
  `Source packages/react-client/src/ReactFlightClient.js:6274@f732f2ad70f3`
  ends a length row with no bytes left at the current byte.
  `Source packages/react-client/src/ReactFlightClient.js:6285@f732f2ad70f3`
  takes the last part as a view of the input slice.
- `Source packages/react-client/src/ReactFlightClient.js:6311@f732f2ad70f3`
  resets the row state, and
  `Source packages/react-client/src/ReactFlightClient.js:6312@f732f2ad70f3`
  does not consume the next byte after a length row.
- `Source packages/react-client/src/ReactFlightClient.js:6322@f732f2ad70f3`
  buffers the rest of a row for a later slice, and
  `Source packages/react-client/src/ReactFlightClient.js:6339@f732f2ad70f3`
  stashes the view until the row completes.
- `Source packages/react-client/src/ReactFlightClient.js:5461@f732f2ad70f3`
  concatenates binary slices in order, and
  `Source packages/react-client/src/ReactFlightClient.js:5992@f732f2ad70f3`
  decodes the kept views of a text row.

## Invariants

None. B2 and B4 check framing for all-order coverage work. They are not a pass of the
round-trip invariant.

## Model

`FlightLengthFrame.tla` holds the live operators (`Iter`, `Finish`,
`Fold`, `Hex`, `LengthTagged`), the grammar (`MkRow`, `Bytes`,
`HexVal`, `Ideal`, `GrammarTags`) and the run model. The grammar does
not use the source operators. `FlightLengthFrameStep.tla` extends it
and adds only the universe and `StepSquare`. Its initial states are
not reachable states. They are every state of the universe that
matches `Ideal`. The run variables of the base module stay fixed.

The mutants in `tree/l4/flight-wire/length-frame.mutants.mjs` change
only the live operators:

| Mutant | Fault | Property |
| --- | --- | --- |
| `fold-no-shift` | The digit fold drops the shift | `StepSquare` |
| `length-prefix-not-shifted` | The length accumulator drops the shift | `StepSquare` |
| `hex-a-decimal` | `a` decodes on the decimal branch | `StepSquare` |
| `v-tag-by-newline` | `V` selects a newline row | `StepSquare` |
| `stash-at-slice-end` | A row that ends the slice is stashed | `StepSquare` |
| `end-ignores-index` | The end index omits `i` | `StepSquare` |
| `skip-after-length-row` | A length row skips the next byte | `StepSquare` |
| `stash-keeps-length` | A stash keeps the remaining length | `StepSquare` |
| `stash-prepends` | A stash puts the new slice first | `StepSquare` |
| `reset-keeps-buffer` | The reset keeps the buffered bytes | `StepSquare` |
| `empty-at-comma` | A zero-length row dispatches at its comma | `StepSquare` |
| `run-empty-at-comma` | The same, on the run | `RunComplete` |
| `run-stash-no-break` | A stash does not break the loop | `RunFramed` |

## Rulings

Pinned React build–source correspondence are unchanged. Cutoff argument governs B3. Historical proof policy is not used. No decoded convergence lift is
made. The surplus-read and late-pipe failures stay the two counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight length-projection` compares 30 pairs and 267 pass pairs. Changed index, dispatch and length violate `AdjacentSteps`. Incorrect deleted width and base violate `RebasedPass`. These are R-129 observations.

Run `pnpm flight length-frame-source` on the current production pin
`bd1b10d8245d`. The in-memory probe and runner ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/values/length-frame-source.mjs`)
check 123,950 passes (1,747 distinct) across 10,240 decoder partitions
and the two producer words at the specified cuts. Changing the saved
length, dropping a retained window, suppressing dispatch and consuming
the successor each fail PassAgreement. Swapping either owner fails
OwnerAgreement. This trace check is separate from the archived runs below.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only l4/flight-wire/FlightLengthFrame.cfg --only l4/flight-wire/FlightLengthFrameStep.cfg
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

The first command runs both models and the 13 mutants. It is a partial
check, not a `pnpm check` pass. Completion of the framing part of the
rows needs a checked link from the JavaScript to `Iter`. Completion of
the rows also needs definition-before-use, transport and revival
evidence.
