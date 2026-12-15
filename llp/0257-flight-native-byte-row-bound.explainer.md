# Finite Q69 bound for successful native byte-stream roles

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, pinned webpack Node production Flight
**Date:** 2026-12-11

## Intent and status

Extend [LLP 0211](0211-flight-native-byte-producer.explainer.md) at base
`0dbebeb` with one- and three-window producers, intermediate pipe positions,
and a joint partition and reader schedule bound for all four authors.
The scope is a root native byte ReadableStream, one consumer, healthy FIFO
service, owned input buffers and four exact successful words.

## Behaviour

### B1: Produce an ordered word through the same byte-stream handle

This rule is prose-only.

In each fixture the stream starts at handle 1 with `1:r\n` and the root
row is `0:"$1"\n`.
Each authored window is a fresh offset Uint8Array, released once by a pull
gate. Each produces `1:b<hex length>,<bytes>` in pull order. A separate
gate releases successful producer close, which gives one empty `1:C\n`.
The capture pipes at each held pull, including the held close, or after
producer close. At every held gate after pipe, the sink has the exact
expected prefix and is still open. Every pipe position yields the same
complete word for that author.

### B2: Observe ordered bytes under changing FIFO cuts and demand

This rule is prose-only.

Each model receive takes a nonempty prefix of the next payload or advances
a complete non-payload row. The model covers every projected payload
partition and its interleavings with pipe, FIFO offers and reads. A
default read takes the next queued fragment. A BYOB read uses a fresh
Uint8Array, minimum one, and independently chooses capacity 2 or 4 on
each call. Queue service may split at capacity or fill across fragments.
A read pending ahead of a payload callback takes data from its first
fragment. The semantic observation under R-089 is the ordered byte
prefix, BYOB capability and successful terminal.

The joint source replay fixes one initial callback through the root and
one final callback for `C`. It enumerates every cut inside each payload
with mandatory cuts at payload ends. A window's header rides with its
first fragment. For each partition it enumerates all schedules of the
next callback and the next read, with one outstanding call and immediate
service at the first eligible callback. The first read also acquires the
reader and demands the root, so earlier callbacks can run before root
demand. Standalone post-EOF controls use the joined word, every single
wire cut, one-byte callbacks and row-local partitions with separate
headers. Those controls include cuts through framing and callbacks
spanning row boundaries.

### B3: Discharge admitted reads at local close and retain data after EOF

This rule is prose-only.

The model permits EOF only after receipt of local `C`. Once the bytes
are drained, local `C` pays a pending default terminal read and permits
new terminal reads by either reader. Every BYOB read issued before
`C` has queued data or at least one byte in a future callback. The replay
varies EOF independently of read demand after `C`. This includes done
while the input is still open, EOF while data is queued, and first
demand and a complete drain after EOF. The default terminal value is
undefined. BYOB done returns an empty Uint8Array.

## Sources

The pinned producer chooses `r`, reads serially with a default reader,
and queues its data rows and close in the same regular row queue.
`Source packages/react-server/src/ReactFlightServer.js:1872@f732f2ad70f3`
The pinned parser enqueues byte fragments while a row is incomplete and
copies a completing fragment when more parsing shares its input buffer.
`Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`
The byte controller receives these direct values and closes on local
`C`. Its Flight wrapper guards the closed stream when transport end
reports unresolved work.
`Source packages/react-client/src/ReactFlightClient.js:3980@f732f2ad70f3`
`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`

## Invariants

Pairing remains in LLP 0211. OrderedWord checks the ordered writer and
FIFO prefixes. OrderedBytes accounts for the observed and queued bytes
through receipt, including complete drainage at done. ReadShape checks
data service and Complete checks eventual EOF, repayment of admitted
read debt and completion for an attached continuing reader. Attachment
is optional in the model.

## Model

The [LLP 0211 model](../tree/l4/flight-wire/FlightNativeByteProducer.tla)
selects four fixed window sequences. `three-plus-two` and `one-plus-three`
are the ordinary configurations. The standalone launcher also runs
`single` and `three-windows` by substituting `Profile` in the primary
configuration, with the same properties and fairness. Prefix accounting
sums complete windows and the offset in the current window. Pipe may run
before, between or after appends, and host offers advance by any
nonempty prefix of the unoffered rows. Receive removes header-only cuts
and lowers a multi-row callback to ordered row-local steps. An
abstract service or call between those steps may occur within what was
one physical callback. The joint replay uses its specified callback
family for concrete interleavings. Exact word equality across pipe
positions permits one decoder run per word and schedule.

## Rulings

**Proposed [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) ruling.** Accept bounded credit across the successful
producer and observed roles of the native byte ReadableStream matrix
row for the four authors below. The bound covers ordered publication
and close, FIFO payload partitions, default and admitted minimum-one
BYOB drain, and availability after normal EOF. Q60 supplies no cutoff
for extending these four instances.

The matrix row combines success and ordinary error. Whole-row credit
remains open for ordinary error and its observed-prefix and terminal
behavior across cuts, cancellation and wider cross-handle effects.
[R-102](0093-flight-wire.explainer.md#r-102) requires a concrete comparison
at the same fulfilled-byte offset at `E`, under the same designated read
program, retaining every result and capability. The successful programs
here have no `E` transition.
Further success scope includes an empty BYOB read pending at close,
other BYOB minima, view types or capacities, broader author shapes and
placements, and concrete schedules pairing arbitrary header/cross-row
callback cuts with live demand. Other builds, stopped writes and
buffer ownership violations remain outside the checked family.

## Verification and completion

This section owns the shared `native-byte-producer` model and
`native-byte-producer-source` replay recipes.

| Authored windows (decimal) | Wire bytes | Pipe positions | Payload partitions | Distinct model states | Default programs | BYOB programs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `[145,0,10] [254,58]` | 30 | 4 | 8 | 1,199 | 2,190 | 27,284 |
| `[58] [0,44,255]` | 29 | 4 | 4 | 630 | 505 | 4,776 |
| `[44,0,255,10]` | 24 | 3 | 8 | 735 | 660 | 5,936 |
| `[58] [0,44,255] [10,145]` | 36 | 5 | 8 | 1,823 | 7,416 | 128,392 |

All four everystate 0.4.7 searches exhausted their graphs and checked
the temporal properties. The four LLP 0211 mutation controls failed
their intended properties, and its six reachability witnesses were
found. The [original audit](../docs/support/flight-wire-round-3-evidence.md#q69-successful-native-byte-streams)
used `f732f2ad70f3334c7631b4cf7da413b0471521ea`. A replay with stamped
webpack Node production artifacts at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
on Node v24.22.3 matched all 177,159 programs in the table, 453 post-EOF
cut controls and four live controls. The refreshed server and client
bundle SHA-256 digests respectively were
`b07f962a99c111321df1ffa1401b58e15996d7057741b52ce548c6e10378cb9d` and
`87e0c3d0c70d270a1ac85b1c65933948440d1c0ac0d748841c28a4fa9294962b`.

```sh
pnpm flight native-byte-producer -- <new-report-dir> <native-everystate>
pnpm flight native-byte-producer-source --mode production -- <stamped-.react-dir>
```

The model command requires a native everystate 0.4.7 executable and a
report directory that does not yet exist. The source command checks
`built.sha`, `flight.sha` and the React source checkout against the
repository's `react.sha`. For historical reproduction use the repository
revision and stamped artifacts with the historical pin together.
