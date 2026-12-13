# LLP 0126 B12 finite Q69 bound

This is the audited Q69 ruling for the exact profiles below. There is no
Q60 cutoff.

## Exact scope

Pinned React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, production webpack
Node, one fresh native async generator in `{sequence: generator}`, one
reader, no hints and no side output. Successful FIFO byte transport with
a healthy writable and full response. The author fixes these exact inputs
independently of producer or client scheduling.

| Profile | Yields | Return | Owed calls | Word size |
| --- | --- | --- | --- | --- |
| zero | none | undefined | 3 | 28 bytes |
| mixed | fresh `[1]`, `""`, `"é"` | undefined | 6 | 46 bytes |

Both words begin with `1:x\n` then `0:{"sequence":"$1"}\n` and end in
`1:C\n`. The mixed word has `1:[1]\n`, `1:T0,` and `1:T2,é` in between.
The text bodies are empty and the UTF-8 bytes C3 A9, respectively. For
each word the model takes any positive number of remaining bytes at each
slice, including all cuts within IDs, tags, lengths and bodies. In
particular C3 and A9 may be in different slices. Zero-byte callbacks do
not enter the byte loop and project to stuttering. Empty text has no
event at its comma unless the same callback feeds a successor byte.

The fixed program owes calls through the terminal plus **two** surplus
calls. It can make each zero-argument invocation independently once the
root is available, including after `C` or after EOF. There is no reentry
within a callback and no dependency on prior settlements. Results are
observed at quiescent boundaries after successful service, not at each
instruction or in settlement order. The array observation is one dense
array holding 1, not a wrapper or identity observation.

## Source correspondence at the pin

- `ReactFlightServer.js` 2026–2088 and 2735–2779 install the single-shot
  stream start during the root walk, queue items in progress reactions,
  and append the explicit empty-payload `C`. The dense array is one
  untagged model row. Direct strings take the 6576 path and the headers
  and payloads of 5602, including a zero-count payload. There are no
  definition IDs or outline tasks in these inputs. B2–B3 pin the
  producer ordering and the pending totals, 3 and 8 units respectively.
- The no-hint instantiation of `FlightIteratorHintsFlush` checks queue
  order, pair atomicity, staging and successful close separately from
  the literal byte parser. `ReactFlightServer.js` 8148–8210 pushes both
  parts of a regular pair before sampling capacity. At 8261 it closes
  after debiting all pending units and finishing the staged tail. Both
  complete words fit below 64 bytes and all chunks are staged strings
  (`ReactServerStreamConfigNode.js` 62–104, 195–218). Thus configured
  View 64 and the source's 4096-byte view take the same staging branches.
  The abstract transport `Read` consumes logical pairs, not parser
  callbacks. The checks meet at the exact ordered word, not a joint
  live interleaving of flush and demand.
- At `ReactFlightClient.js` 6188–6350, the existing `FlightLengthFrame!Iter`
  reads IDs, tags and lengths, stashes incomplete bodies and may finish
  an empty row without consuming the next byte. B12 runs the same
  operator to completion for each callback. Flattening stash parts at
  callback boundaries is exact for projected future states here:
  `Iter` only appends to the stash, concatenates its parts with the
  final fragment on dispatch, or resets. The independent word grammar
  supplies expected completion offsets, IDs, tags and body bytes.
- Row `x` installs its controller before the root lookup
  (`ReactFlightClient.js` 6079–6081, 4096, 3906, 4225–4231). The array recipe
  is readable without a foreign writer. Direct text supplies a native
  value at dispatch. The model projects the fill-or-append steps at
  4106–4151, the close and reserved-suffix fill at 4152–4175, and the
  read-index increment or no-growth fast path at 4207–4223. The
  empty close supplies the undefined recipe at 4234. Normal EOF
  (6569) has no pending writer and does not assign an iterator slot
  after local close. Delayed acquisition of a retained root is projected
  by delaying the first call; the adapter also acquires it after EOF.

## Reproduction

```sh
pnpm flight single-shot -- <new model report dir>
```

For the recorded source replay, use the repository archive
`d5a96215^` (`9637fccc`) with lock-matched dependencies. Set
`react_artifacts` to the stamped `.react` directory for React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.
Set `trace_report` to a new report directory.
Run from the archive root:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-single-shot-source.mjs "$react_artifacts" "$trace_report"
```

Use existing dependencies with everystate 0.4.7. The adapter checks
both build stamps and the source HEAD, asserts the literal emitted
server words and observes actual Node client byte callbacks, string-row
dispatch, normal close and public `next()` results. Native conformance
checks 18 traces with no hidden transitions, crossing row-boundary,
bytewise or whole-word slices with early, split or post-EOF demand.
It rejects a premature terminal and a replayed surplus result. All
unobserved internal buffer and parser fields remain model state.
This records sampled source conformance, not source execution of
every partition or proof of fairness. The offline pnpm invocation
disables automatic dependency verification.

## Checked results

Everystate 0.4.7, native binary SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.
Each safety and liveness config exhausted its graph separately,
respectively with auto workers and four workers, without symmetry.
Generated/distinct counts and maximum search depths are the same
for safety and liveness for each row.

| Model seam | zero | mixed |
| --- | --- | --- |
| Parser / demand | 464 / 54, depth 7 | 2756 / 198, depth 10 |
| FIFO flush | 65 / 47, depth 20 | 772 / 421, depth 29 |

Coverage below is action distinct/generated as printed, in both configs.
Exploration and final liveness each took less than one reported second.

| Action | zero | mixed |
| --- | --- | --- |
| Slice | 30/436 | 48/2599 |
| Request | 16/20 | 139/146 |
| EOF | 7/7 | 10/10 |
| StartRender | 2/2 | 2/2 |
| RootRow | 3/4 | 3/4 |
| Push | 2/5 | 24/98 |
| Pipe | 3/3 | 6/6 |
| Begin | 3/9 | 15/146 |
| HintDone (empty queue) | 3/5 | 15/45 |
| RegEntry | 6/8 | 40/95 |
| RegDone | 3/5 | 15/45 |
| End | 3/5 | 15/45 |
| Read (logical pair or row) | 18/18 | 285/285 |

Flush `Call` and `HintEntry` are unreachable by the no-hint input,
and `Drain` is unreachable with accepting writes. The five demand
witnesses reach a pending terminal, two pending extras, terminal
still callable after `C`, first demand still possible after EOF,
and a closed no-growth invocation. Controls catch split pairs at
`PairAtomic`, completion at the comma at `FramePrefix`, premature
terminal and repeated items on either surplus path at `OrdinalResults`,
and omission of request fairness at `OwedProgram`.

## Candidate cell disposition and gaps

- **Word, blocks and slicing.** Bounded evidence for the exact words:
  FIFO and pair publication in the flush check, independent byte
  positions and row payloads in the parser check, and pinned native
  producer output and client dispatch in the adapter.
- **Calls through terminal.** Bounded evidence for the 1- and
  4-ordinal designated prefixes, including local `C` before EOF.
- **Surplus.** Bounded evidence for two extra calls, covering both
  pre-`C` reservations and post-`C` no-growth results.
- **Completion.** Bounded evidence for the owed three- and six-call
  programs under the stated fairness premises. This is not just
  eventual service of calls that happen to be made.
- **Attachments and callbacks** and **Composition and Q61** remain
  open. The result seam omits registration and delivery order,
  topological dependencies beyond the root and handle, and renderer
  observation.

The original family is wider. Other item contents or counts, non-undefined
returns and their writers, binary, record yields, Dates, Blob, hint or
diagnostic rows, development, failure, abort, reentry, capacity detachment
and representability limits are outside this bound. No TLAPS, simulation,
arbitrary-size transfer, or overall Q62 pass is claimed.
