# Sampled capacity on a healthy Node writable

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main transport (Node webpack), Node v24.12.0 writable source

## Intent and status

At React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, state which
entries of one main Node flush can take the first sampled `false`.
[LLP 0135](0135-flight-flush-cut.explainer.md) B2 takes every write
result as a free input. This lemma restricts that input from source.
It has two parts:

- **React part (B1–B4).** From the pinned Node stream config only. It
  says which entries make a host write at all, and so which entries can
  sample `false`. The proposed transfer applies the branch accounting under the
LLP 0135 host premises.
- **Node part (B5).** From the sealed Node v24.12.0 `writable.js`. For
  one flush with a given byte state, it shows that a plain Node writable
  that meets the host premises can put the first `false` on any entry
  that the React part allows.

This is a source-only lemma. No build, run, wire probe, workload or
reproduction is part of it. It does not compose whole runs (B6). It
adds no gate result and no ruling.

## Behaviour

### B1: Fix the flush and its byte state

Prose-only. Use one call of `flushCompletedChunks` with the main
destination set, under the scope, configuration, binary storage and
no-throw premises of LLP 0135 Boundary contract. The flush calls
`beginWriting` on the captured destination
(`Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`).
That call allocates a fresh 4096-byte view, sets the staged count to
zero and sets the capacity flag to `true`
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:56@f732f2ad70f3`,
`Source packages/react-server/src/ReactServerStreamConfigNode.js:51@f732f2ad70f3`).

Number the entries of the flush 1, 2, 3, ... across all its loops, in
submission order (LLP 0135 B1). The view, the staged count and the flag
carry from one loop to the next. An entry submits one chunk, or a
header and content pair with one sample after the content (LLP 0135
B4).

For a chunk, call it **direct** if it is a string with
`3 · length > 4096`, where length counts UTF-16 units, or a binary
chunk with more than 4096 bytes. Call every other nonempty chunk **staged**. An empty chunk does
nothing
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:62@f732f2ad70f3`,
`Source packages/react-server/src/ReactServerStreamConfigNode.js:107@f732f2ad70f3`).

### B2: The four kinds of host write

Prose-only. The Node stream config calls the host `write` in exactly
four places. Three are **in-loop writes**, made while an entry is
submitted. They go through `writeToDestination`, which joins the host
result into the flag
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`):

1. **Direct write.** A direct chunk first writes the staged prefix if
   the staged count is not zero, then writes the chunk itself. The
   staged count becomes zero
   (`Source packages/react-server/src/ReactServerStreamConfigNode.js:67@f732f2ad70f3`,
   `Source packages/react-server/src/ReactServerStreamConfigNode.js:135@f732f2ad70f3`).
2. **View overflow.** A staged chunk whose bytes do not fit in the rest
   of the view writes the filled view and stages the rest of the chunk
   in a fresh view. A string is cut after the last whole character, so
   that write can be up to three bytes short of 4096
   (`Source packages/react-server/src/ReactServerStreamConfigNode.js:85@f732f2ad70f3`,
   `Source packages/react-server/src/ReactServerStreamConfigNode.js:151@f732f2ad70f3`).
3. **Exact fill.** A staged chunk that makes the staged count exactly
   4096 writes the full view and starts a fresh one
   (`Source packages/react-server/src/ReactServerStreamConfigNode.js:100@f732f2ad70f3`,
   `Source packages/react-server/src/ReactServerStreamConfigNode.js:151@f732f2ad70f3`).

The fourth is the **tail write**. `completeWriting` in the `finally`
block writes the staged bytes that remain, ignores the result and
sets the flag to `true`
(`Source packages/react-server/src/ReactFlightServer.js:8204@f732f2ad70f3`,
`Source packages/react-server/src/ReactServerStreamConfigNode.js:211@f732f2ad70f3`).
So the tail write never changes a sample of its flush. The next flush
starts with `beginWriting`, so it does not change a later sample
either.

**Returned sticky state.** `writeChunkAndReturn` writes its chunk and
returns the flag
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:203@f732f2ad70f3`).
So the sample of an entry is the conjunction of the results of every
in-loop write of the flush so far. An entry with no host write returns
the flag unchanged. After the first `false` every later sample of the
flush is `false`. This is LLP 0135 B2 item 2.

### B3: Only write-bearing entries can take the first false

Prose-only. Call an entry **write-bearing** if it makes at least one
in-loop write. Every in-loop write hands over at least one byte: a
staged prefix is written only when the staged count is not zero, a
direct chunk is nonempty, and an overflow or exact fill writes a view
that holds bytes.

Let `s` be the staged count before a staged chunk of `b` UTF-8 bytes.
The chunk makes no in-loop write when `s + b ≤ 4095`. It makes an exact
fill when `s + b = 4096`. It makes an overflow when `s + b > 4096`. A
direct chunk always makes a direct write. After the entry the staged
count is zero after a direct write or exact fill, the rest of the chunk
after an overflow, and `s + b` otherwise. A string of at most 1365
units has at most 4095 bytes, so its rest fits in a fresh view.

The write functions never read the flag. Only the loop test after an
entry reads it. So whether entry `i` is write-bearing depends only on
the chunks of entries `1..i`: the UTF-16 length of each string chunk,
the UTF-8 length of each chunk and their order. It does not depend on
any host result.

**Candidate characterization.** For one main flush, the proposed
relation equates a `false` sample at entry `j` with the case where
an in-loop write of some entry `i ≤ j` returned `false`. So the first
`false` sample, if there is one, is on a write-bearing entry, and every
entry before the first write-bearing entry samples `true` for every
sequence of host results.

**Corollary (byte bound).** If entries `1..j` of a flush hold no direct
chunk and their chunks hold at most 4095 UTF-8 bytes together, then
entries `1..j` sample `true` for every sequence of host results.

### B4: Short head entries never stop

Prose-only. Take a flush whose earlier loops submit nothing. Then its
first regular entry starts with a staged count of zero. By B3 it
samples `false` only if it holds a direct chunk or 4096 bytes or more.

A row whose string length is at most 1365 units and whose bytes are at
most 4095 is therefore never the first `false` of such a flush when it
is the first entry. Two such rows that are the first two entries, with
at most 4095 bytes together, both sample `true`. Families use this for
short start rows, short model rows and short headers.

### B5: A Node writable can return false on any write-bearing entry

Prose-only. Use the sealed Node v24.12.0 source in the
[Node notes](0137-flight-sampled-capacity.explainer.md#node-writable-sampling). Take a plain,
uncorked byte-mode `Writable` with default UTF-8 string decoding, no
`_writev`, no `flush` method and high-water mark `h`. Its sink
`_write` accepts each chunk, calls its callback once with success, never
inside the call that started it, and runs no Flight code. Every write
is eventually completed.

The Node source gives these facts:

1. `write` converts a string to UTF-8 bytes and a typed array to a
   buffer, adds the byte length to the outstanding length, and either
   starts the sink or queues the chunk in FIFO order. It then returns
   `true` if and only if the outstanding length is below `h` or is
   zero, and the writable is not destroyed or errored. It does not
   throw for these chunks.
2. `drain` is emitted only from `afterWrite`, after a completed write,
   when a `false` was returned, the outstanding length is zero and the
   writable is not ending or destroyed. A completion inside the sink
   call defers `afterWrite` to a next tick. So `drain` is never emitted
   inside a `write`, `flush` or `end` call.

So this writable meets LLP 0135 host premises 1–4 when the sink
delivers the bytes in order. In one flush the sink completes no write,
because the flush is synchronous and the sink completes later. So the
outstanding length grows by the byte length of each in-loop write and
the tail write. Let `O` be the outstanding length when the flush
starts. Let `W(i)` be the bytes of all in-loop writes made through
entry `i`.

**Converse.** For each write-bearing entry `k` there is an `h` with
`O + W(k') < h ≤ O + W(k)`, where `k'` is the last write-bearing entry
before `k` (with `W(k') = 0` if there is none). With that `h`, every
in-loop write before entry `k` returns `true` and an in-loop write of
entry `k` returns `false`. So entry `k` takes the first `false` of
the flush. The interval is not empty, because entry `k` writes at least
one byte (B3).

Together with B3: for a given flush with a given chunk sequence and a
given `O`, the entries that can take the first `false` under some
writable of this kind are exactly the write-bearing entries.

### B6: What the lemma does not give

Prose-only. B5 is a statement about one flush. It fixes the chunk
sequence of the flush and `O`, and chooses `h`. It does not show that
one writable, with one `h` and one sink schedule, and one admitted
producer schedule reach a given flush with that chunk sequence and that
`O`. That needs the order of the producer jobs, the flush immediates and
the drain events in the Node event loop, and the results of the earlier
flushes under the same `h`. A family that needs a concrete run must
prove this whole-run composition separately.

The lemma gives no order facts beyond LLP 0135, no decoder facts and no
claim about which rows a render pushes.

## Boundary contract

The input is one flush of LLP 0135 scope: its queue snapshot, its chunk
lengths and, for B5, the outstanding length of the writable when the
flush starts. The output is the set of entries that can take the first
`false`. A family composes it with the LLP 0135 B2 cut, which turns the
first `false` entry into the submitted prefix of each queue.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8204@f732f2ad70f3`
  begin and complete writing for one flush.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:51@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:56@f732f2ad70f3`
  set the view size and reset the staging state.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:62@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:67@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:85@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:100@f732f2ad70f3`
  stage, write directly, overflow and fill for strings.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:107@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:135@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:151@f732f2ad70f3`
  do the same for binary chunks.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:203@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:211@f732f2ad70f3`
  join, return and reset the flag.
- The [Node notes](0137-flight-sampled-capacity.explainer.md#node-writable-sampling) give the
  sealed Node v24.12.0 `write` return and `drain` rules.

## Invariants

In one main flush, only an in-loop write changes the flag. The first
`false` sample is on a write-bearing entry. The write-bearing entries
depend only on chunk lengths and order. The tail write changes no
sample.

## Model

No TLA model. LLP 0135 `FlightFlushCut` lets the host take the view
after any entry and return any result. This includes abstract cuts
that the source byte bound excludes, such as a stop on the short X or
root entries in the LLP 0136 witnesses. B5's converse fixes one flush
and its initial outstanding length. Whole-run realizability remains open.

## Rulings

Surplus-read failure remains one counted FAIL with its exact allowance. All-order coverage remains open with no
qualified pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the counted
failures.

## Verification and completion

1. **Source correspondence.** B1–B4 with the cited React lines, and B5
   with the sealed Node lines in the Node notes. No model run checks
   them. Run `pnpm check llp-refs` and `pnpm check pairing` in this checkout.
   The source argument first appears at `fcc41e5b`, where those scripts
   are `pnpm check llp-refs` and `pnpm check pairing`.
2. **Gate grading.** Unchanged. The lemma adds no pass or fail.

<!-- Ruling records -->

## Node writable sampling

LLP 0137 B5 uses Node v24.12.0 source, not an observation of the local
Node. The file is the `writable.js` sealed for LLP 0124 (SHA256
`5b03c9a8f565263441829ddb36915c79c5a5454dcce15b047a7ea781753facb7`).
LLP 0125 records that seal's SHA256SUMS digest.

- Public `write` calls the internal `_write`. In byte mode it converts
  a string with the default UTF-8 encoding and a typed array to a
  buffer, then calls `writeOrBuffer`. It does not throw for a string
  or typed array with no encoding argument. Writing after `end` or destruction returns an error
  without throwing. See [writable.js, lines 451–509](../conformance/source-index.md#node-v24120).
- `writeOrBuffer` adds the chunk length to the outstanding length,
  starts the sink or appends the chunk to the FIFO buffer, and then
  returns whether the length is below the high-water mark or zero, and
  the stream is not destroyed or errored. A `false` sets need-drain.
  See [lines 546–583](../conformance/source-index.md#node-v24120).
- `onwrite` subtracts the finished length and services the buffer in
  order. A completion inside the sink call defers `afterWrite` to a
  next tick. `afterWrite` emits `drain` only with need-drain, zero
  outstanding length, and neither ending nor destroyed. See
  [lines 613–718](../conformance/source-index.md#node-v24120)
  and [lines 742–794](../conformance/source-index.md#node-v24120).
- The [Node Writable API](../conformance/docs-index.md#node-v24120)
  documents the high-water mark return and `drain`.
