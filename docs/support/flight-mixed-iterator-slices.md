# Captured main words and landmark slicing for mixed iterator roots

This Q69 ruling closes the bounded word/blocks/slicing cells in
[LLP 0156 B43](../../llp/0156-flight-multiple-iterator-fields.explainer.md#b43-landmark-slicing-of-the-captured-main-word)
and [LLP 0157 B25](../../llp/0157-flight-repeatable-x-readers-mixed-root.explainer.md#b25-landmark-slicing-of-the-captured-main-word).
This is limited to the two exact main profiles from the
[mixed iterator runbook](flight-mixed-iterators-bound.md), on the same
experimental webpack Node production build and flag settings. The
captures gate jobs in field order after the root. There is no new
client demand during replay.

## Normalized producer and fixed word

The root block is the two starts at IDs 1 and 2 followed by the root
model at 0. In the single-shot word, the next blocks are the following.

| Job | Normalized entries in order |
| --- | --- |
| f1 first item | Text definition 3, record item 1 referring to 3 |
| f1 second item | Empty text item 1 |
| f1 return | Text definition 5, record writer 4 referring to 5, C at 1 referring to 4 |
| f2 item | Long text item 2 |
| f2 return | Scalar writer 6, C at 2 referring to 6 |

The repeatable word starts with X at 1 and x at 2. It then has item 11
at 1, writer 3 with 12 and C at 1 referring to 3, item 21 at 2, then
writer 4 with 22 and C at 2 referring to 4. Each item is its own job
and each writer and C belongs to one return job. The two writer rows
are in the native word even though the earlier repeatable controller
model projects them out.

The slice model commits jobs in the captured order and publishes only
a FIFO prefix of committed entries. A length header and its body are
one entry for availability, including the empty text item. Advancing
availability by multiple entries before a receive represents grouped
publication without assigning physical Node write or pressure
boundaries. The earlier single-shot producer model checks the shared
allocator, pending units and FIFO under job interleaving. This fixed-word
model neither checks byte slicing across those other orders nor recovers
a physical producer model from the repeatable controller projection.
Native capture asserts complete byte equality against the fixtures.
The capture callback boundaries are not used as landmark cuts.

## Replay bound

The model admits every nonempty contiguous FIFO offer whose endpoint
is a landmark at or before the available prefix. It keeps every
framing byte separately, including ID, colon, tag, length digits,
comma and newline. Inside a line body it keeps the first byte and end.
Inside nonempty text it keeps the first two bytes, the last interior
byte and the end. The first and last interior cuts of the long
non-ASCII text split a UTF-8 character. No offered slice ends inside
the other grouped body runs. In the single-shot word the empty text
does not dispatch at its comma. The next byte triggers its dispatch
without being consumed by that empty row.

The parser model scans framing independently of the expected
dispatch prefix. It checks row ID, tag, body size and dispatch
offset, and checks the length accumulator before each text comma and
remaining bytes in text bodies. It models an explicit EOF after the
word is consumed. The native runner exercises every landmark edge in
a replay with a contiguous prefix and suffix, plus a replay of all
cuts. It uses freshly allocated owned buffers and public
`createFromNodeStream`, checking literal dispatched bodies with the
pinned row probe, the decoded root and handle kinds, and separate EOF.
The all-cuts trace also conforms to the model with normalized producer
steps inferred from the blocks. Those producer steps are not native
trace observations.

Neither alternate profile, alternate producer orders, arbitrary byte
endpoints, pressure and drain, malformed or partial responses,
attachment or callback schedules, owed completion, nor composition
is covered by this evidence.

## Reproduce

Use the existing lockfile-matched everystate 0.4.7 and prebuilt pinned
React production artifacts.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightMixedIteratorSlices
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-mixed-iterator-slices-source.mjs <pinned-.react-dir> \
  <new-report-dir> <native-everystate>
```

| Main capture | Bytes | Landmarks | Native edge replays |
| --- | ---: | ---: | ---: |
| Single-shot | 6941 | 79 | 3081 |
| Repeatable mixed | 68 | 46 | 1035 |

The combined graph exhausted at 362,281 generated and 201,025 distinct
states. Commit, Publish, Receive, Scan and EOF all produced successors.
Three mutants detect a swapped writer and C, forgotten length, and
premature empty dispatch. Eighteen exclusion controls witness the
per-handle pre-dispatch start, item and C cuts, multi-row offers and EOF
in each profile, plus the empty comma and an interior UTF-8 cut in
the single-shot profile.
