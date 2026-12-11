# Q69 finite word, blocks and slicing evidence for root Blob fields

[LLP 0159 B39](../../llp/0159-flight-blob-root-fields.explainer.md#b39-check-the-word-publication-blocks-and-byte-slices-for-b37)
closes one bounded word/blocks/slicing cell to the two previously ruled B37
profiles. The task base is `a2369cc`, and the production webpack Node
pin is `f732f2ad70f3`. One `X` iterator yields one or two inline
`{"n":i}` records and a payload-free C. An eagerly subscribed root
holds one direct Blob and a separate exact native Promise of another
Blob. Each Blob has four bytes and a short inline type. The one-item
profile uses two fresh two-byte windows per Blob, and the two-item
profile uses one fresh four-byte window per Blob. All reads succeed,
then end, and neither the producer windows nor the consumer slices are
mutated. The B37 terminal, surplus and completion results are unchanged.

## Normalized model

[FlightRootBlobSlices](../../tree/l4/flight-wire/FlightRootBlobSlices.tla)
enumerates the logical job orders constrained by the root job,
the Promise holder before its Blob block, and the items before C in
ordinal order. This gives 30 and 60 full normalized job words,
respectively. The Blob blocks are indivisible at publication. Each
has the ordered positive binary definitions before its owner model.
The model forgets host read and ping timing, and does not claim all
its job orders are realized at the pin. Flush exposes complete rows
in FIFO order. Advancing availability several times without a cut
permits a subsequent slice to coalesce those rows. This is distinct
from the writable's actual batching, acceptance and backpressure.

For each available prefix, the model permits every nonempty contiguous
slice at the following landmarks. Keep each ID, colon, tag, length
digit, comma and newline byte separate. Keep every byte of each
positive binary payload and cuts after the first, before the last,
and after the last byte of a newline model body. A model body run
with no permissible interior cut carries its length and no delimiter.
The framing machine scans independently of the expected frame end.
One or more atom steps followed by a cut represent a slice, with no
publication or availability step inside that slice. Two runs with the
same prefix can have different cuts but must agree on dispatch and
on parser registers other than the slice's dispatch count. EOF is
a separate event after full FIFO receipt, not a dispatch trigger.

Only the direct Blob owner row grants root. The Promise owner row
makes its result ready even if the program does not yet have the root
from which to subscribe. The model does not drive the iterator
controller or check service, callbacks, or Promise attachment order.

| Config | Items / windows per Blob | Generated / distinct |
| --- | --- | --- |
| Primary | 1 / 2 | 168,415 / 80,285 |
| Alternate | 2 / 1 | 324,286 / 153,325 |

Native everystate 0.4.7 exhausted both queues. The shared check
discovers both configs and all ten controls. The three error controls
are owner before definitions, root grant at row 0, and loss of partial
binary length state at a cut. The seven witness controls cover a cut
after a binary length digit, an interior payload cut, two dispatches
in a slice, C before root grant, either Blob readiness order, and EOF.

## Exact production words and receipt

The shared B37 fixture captures three actual production job orders
per profile. The fixture checks exact bytes, including dynamic IDs,
canonical binary headers, window byte contents, ordered references,
root and Promise markers, and no close before the last owed writer.
The three orders exercise direct grant first, C before grant, and
the Promise-result owner before grant. They do not sample every
normalized job word.

The pinned client consumes fresh copies of contiguous slices via the
public Node API. For each word the replay checks every landmark edge
in a complete prefix–edge–suffix replay and one all-landmarks path.
The existing probes check exact newline-row dispatch and binary
definition installation at each cut, including no dispatch inside a
binary length or payload. Public observations check root readiness,
Promise result readiness once the root is available, distinct native
Blobs with the authored type and ordered bytes, and EOF separately.
The source parser retains framing registers and buffers across
calls. Within a positive length row, a cut changes only the grouping
of the buffered bytes and the remaining count. For a newline row the
row dispatches only on the newline. This is why a model with saved
framing state can check partitions while source replay samples paths,
including coalesced rows and every edge, without claiming to execute
every sequence of cuts against React. Native conformance traces for
the all-landmarks and whole-word paths project queue publication,
FIFO availability and parser cuts. They do not measure live flush
batches or expose internal client transitions.

| Items / windows | Words | Bytes per word | Landmarks per word | Edge replays per word |
| --- | ---: | ---: | ---: | ---: |
| 1 / 2 | 3 | 164 | 67 | 2,211 |
| 2 / 1 | 3 | 154 | 63 | 1,953 |

That is 12,492 edge replays, six all-landmarks replays and twelve
conforming trace projections. This does not certify other authors,
empty, failed or canceled reads, alias-sensitive or mutated storage,
other endpoints, live host pressure, development, LLP 0158 outcome
Blobs, attachments/callbacks, composition, or Q61. No Q60 cutoff or
gate ruling follows.

## Reproduction

With the lock-matched dependencies and stamp-matched artifacts:

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightRootBlobSlices --only FlightRootBlobSlices.alt --timings
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node scripts/check-flight-root-blob-slices-source.mjs <local-.react>
pnpm --config.verify-deps-before-run=false --offline check:llp-refs
pnpm --config.verify-deps-before-run=false --offline check:pairing
```
