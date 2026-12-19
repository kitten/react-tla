# Changing Flight pipe timing can replace a null item with a rejection

Local draft for [LLP 0138 B6](../../llp/0138-flight-late-pipe-owed-item.explainer.md#b6). Unfiled.
The second read returns the authored null item with prompt piping
and rejects with digest `fixed-digest` with late piping.

The original source analysis used `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
The production replay reproduces this split on
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and 19.3.1.
After building the pinned Flight bundles, run both fixtures.

```sh
pnpm flight pin-refresh --mode production -- main .react
pnpm flight pin-refresh --mode production -- release .react
```

## Minimal authored scenario

Use the production webpack Node server and client, empty manifests (no
module resolution), the ordinary main response, no profiling or active
ledger and no partial-response option. Render a fresh root like this
with `renderToPipeableStream(root, {}, {onError: () => 'fixed-digest'})`.

```js
const reason = new Error('fixed failure');
const root = {
  sequence: {
    async *[Symbol.asyncIterator]() {
      yield '€'.repeat(1360); // 4080 UTF-8 bytes
      yield null;
      throw reason;
    },
  },
};
```

The iterable and its native generator are distinct, so the server
emits a repeatable stream (X). Use one fresh, plain, uncorked byte-mode
Node `Writable` with a fixed `highWaterMark` of at most 4094, for
example 1024. Its sink accepts each chunk in order and calls back once
with success, never inside the `write` call. Deliver its bytes in order,
unchanged, to the readable given to
`createFromNodeStream(readable, {moduleMap: {}, serverModuleMap: null, moduleLoading: null})`.

After the client reaches normal end, read the root and call
`sequence[Symbol.asyncIterator]()` twice for readers A and B. Call
`next()` twice on A and once on B. Record fulfillment or rejection by
reader and ordinal.

The two schedules differ only in when the caller calls `pipe`:

| Schedule | `pipe(writable)` call | Accepted rows | A call 1 | A call 2 | B call 1 |
| --- | --- | --- | --- | --- | --- |
| Prompt | Same synchronous code as `renderToPipeableStream` | X, root, item 1, item 2, error | item 1 | **`{done: false, value: null}`** | item 1 |
| Late | A later macrotask, for example `setImmediate`, after the error is queued | X, root, item 1, error, item 2 | item 1 | **rejection with the decoded reason** | item 1 |

Item 1 is `{done: false, value: '€'.repeat(1360)}`. The rejection
has digest `fixed-digest`. The input, producer outcomes, writable,
high-water mark, sink and calls are the same in both schedules. Both
reach complete receipt and normal end, and every call is serviced.

I expect A's second call to have the same outcome for both `pipe` times.
The failure is fulfillment versus rejection of an authored item at the
same call site. It is not timing, identity or a call after the first
rejection.

The witnessed schedule has two calls on A. A third call on A, as in a
`for await` loop, is optional and lies outside that schedule. Its outcome
is source-derived only: the loop gets item 1, `null` and then the reason
in the prompt schedule, and item 1 and then the reason in the late
schedule. No model witness or run covers that third call.

The first item overflows the 4096-byte view. In the late flush, backpressure
defers item 2 but the error still passes it. The controller rejects the
reserved cell before the owed item arrives. Prompt piping keeps item 2 first.

## Evidence

[LLP 0138 B1–B7](../../llp/0138-flight-late-pipe-owed-item.explainer.md#b1-fix-the-inputs-and-the-one-varying-parameter)
derives both complete schedules from pinned source and the sealed Node
v24.12.0 `writable.js`, at corpus commit
`07fdc1b80927fbeb47927f8fb41e1f422d3ded5f`. Its seal SHA256SUMS
digest is
`db03d4735ea45239bee23fd638ea56b85aab46821449457975b59763f79dcf31`.

[LLP 0138 B8](../../llp/0138-flight-late-pipe-owed-item.explainer.md#b8-checked-abstract-witnesses-for-both-schedules)
scripts both schedules as runs of the LLP 0136 abstract model with the
same constants, and checks their outcomes. The model has no bytes,
writable or client runtime, and the script takes its flush cuts from
the source derivation. These are model witnesses, not wire captures or
runtime results. The gate records the convergence failure, not the
success of the model checks.

The [R-156 replays](../../llp/0090-flight.explainer.md#r-156) are later observations on separate builds.
