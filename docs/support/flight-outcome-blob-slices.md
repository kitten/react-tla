# Positive FIFO slices of the fixed Blob outcome words

[LLP 0158 B37](../../llp/0158-flight-blob-leaves-mixed-root.explainer.md#b37-check-the-fixed-blob-outcome-words-at-positive-fifo-cuts)
records the Q69 word/blocks/slicing ruling for the exact scope below, checked on base `dad1d84`.
Use React `f732f2ad70f3`, production webpack Node, the single-shot
root `{sequence: g}` without authored ledger use, and one whole Blob
yield and a distinct whole Blob return. Each Blob has one positive
four-byte window or two positive two-byte windows followed by done.
The MIME types are `text/x-y` and `text/x-u`. Their byte lists are
`[58, 10, 0, 250]` and `[58, 10, 0, 251]` respectively.

## Exact producer witnesses

The six words reuse the B35 gated host-read fixture. Every capture
starts with `1:x\n`, `0:{"sequence":"$1"}\n`, and `1:"$B2"\n`.
The replay assembles each expected row independently of the captured
byte stream, then compares the actual row bytes. For `w` windows per
Blob, the following table gives the order after the initial rows and the
allocated IDs. Each block emits the consecutive part IDs starting at
the listed ID, then its own Blob model.

| Schedule | Later rows | Yield first part | Return writer | Return model | Return first part |
| --- | --- | ---: | ---: | ---: | ---: |
| Yield model before return | Y block, writer, C, U block | 3 | 3+w | 4+w | 5+w |
| Both models after C, yield first | writer, C, Y block, U block | 5 | 3 | 4 | 5+w |
| Both models after C, return first | writer, C, U block, Y block | 5+w | 3 | 4 | 5 |

The yield model ID is 2. If the writer ID is `a`, its body is
a JSON string with `$B` followed by the hex ID `a+1`, and the row
`1:C"$a"\n` refers to the writer. Each part has header
`<id>:o4,` or `<id>:o2,` and exactly its own payload. The model line
contains the MIME type followed by the part references in order.
The fixture waits for the real production rows between release gates
and for writable finish after the last group. These gates select the
captured orders, not all possible native producer timetables.

Pinned source sites for the successful paths:

- `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`
  collects windows and pings the Blob task on done.
- `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  allocates binary IDs and
  `Source packages/react-server/src/ReactFlightServer.js:6566@f732f2ad70f3`
  queues the atomic header/content pair.
- `Source packages/react-server/src/ReactFlightServer.js:2074@f732f2ad70f3`
  emits the yield, and
  `Source packages/react-server/src/ReactFlightServer.js:2049@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2061@f732f2ad70f3`
  put the return outline ahead of `C`.
- `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`
  drains the ordered queues, and
  `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  closes after pending output drains.
- `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`
  preserves parser state and buffered bytes across input slices.
  `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`
  dispatches a completed binary row, and
  `Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`
  constructs the Blob from the resolved parts and type.

## Landmarks and verification

A landmark is offset zero or the end of any individual ID, colon, tag,
length digit, comma, binary payload byte or newline. For each nonempty
newline body, also keep the end of its first byte and the end of the
body. The rest of that body is a single counted run with no internal
cuts. All binary bytes are literal in the model. Line bodies are
represented by widths there and tested literally in production.

`FlightOutcomeBlobSlices` advances the availability watermark by one
whole row at a time, independently of positive receives up to that
watermark. This abstracts release of complete rows from the already
ordered word. It is not a model of Node write sizes, pressure, or
pending-unit accounting (see B35 for the separate logical wire model).
EOF is distinct from the last receive and requires a fully received
word. The model exhausts paths, not just edges.

The production replay checks each increasing landmark pair with its
contiguous prefix and suffix, plus one path taking every cut. Each
receive uses an independent backing allocation and stable bytes. The
instrumented client reports exact decoded line dispatch at each cut.
There is no direct binary dispatch probe in this replay. The model
checks binary dispatch and bytes at the row boundary, while the native
replay checks the exact binary inputs and the reconstructed Blob bytes
and MIME types, with availability of each result checked at every cut.
Demand and observation do not reenter the parser or controller.
No EOF is delivered until all input has been received.

| Windows per Blob | Captured orders | Bytes per word | Landmarks per word | Edges per word |
| --- | ---: | ---: | ---: | ---: |
| 1 | 3 | 106 | 54 | 1,431 |
| 2 | 3 | 126 | 64 | 2,016 |

Native everystate 0.4.7 exhausted the shared configuration with
64,930 generated states, 3,262 distinct and none left on the queue.
There are no symmetry or state constraints. The three fault controls
lose the accumulated length, lose the buffered payload, or move
`C` before the writer. The six exclusion controls reach their
respective cuts. All nine trigger their designated invariant.

Eligible only for these six captured words, their row blocks and
landmark cuts. The exhaustive model is not an all-partitions native
replay or a scope transfer to arbitrary bytes, read profiles, callback
schedules, pressure, composition or renderer environments.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightOutcomeBlobSlices --timings
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-outcome-blob-slices-source.mjs <stamped-.react-dir>
```
