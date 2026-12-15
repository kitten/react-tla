# Draft: Flight repeatable async iterable changes an item result with pipe() time

Local draft only, not filed. [Q65](../../llp/0003-sources-and-rulings.explainer.md#q65) classifies this as
a React bug at experimental pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
This is a pinned-source result with abstract model witnesses. No React
build ran, no runtime test exists, and no wire probe was taken. The
fragments below show the scenario. They were not executed.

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

Expected: A's second call has the same outcome for both `pipe` times.
The failure is fulfillment versus rejection of an authored item at the
same call site. It is not timing, identity or a call after the first
rejection.

The witnessed schedule has two calls on A. A third call on A, as in a
`for await` loop, is optional and lies outside that schedule. Its outcome
is source-derived only: the loop gets item 1, `null` and then the reason
in the prompt schedule, and item 1 and then the reason in the late
schedule. No model witness or run covers that third call.

## Pinned implementation

Line numbers refer to the exact React pin.

- `packages/react-server/src/ReactFlightServer.js:8273–8274` sets
  `flushScheduled` false when there is no destination, `8286` runs the
  first pass as a microtask, and `8323–8335` schedules no flush without
  a destination. `8044–8045` skips the main queues without one. So in
  the late schedule all rows and the error are queued before `pipe`.
- `packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:210–218`
  calls `startFlowing` and then installs the drain handler, and `79–81`
  resumes flowing on `drain`. `ReactFlightServer.js:8357–8376` sets the
  destination and runs one flush in the same call.
- `packages/react-server/src/ReactServerStreamConfigNode.js:51` sets a
  4096-byte view. `85–92` writes the full view when a string does not
  fit. After X and the root, the 4080-byte item overflows the view, so
  the first `write` hands over at least 4094 bytes and returns false at
  a high-water mark of at most 4094. `195–200` and `203–208` sample that
  result.
- `ReactFlightServer.js:8180–8186` stops the regular loop after that
  item and keeps item 2. `8188–8203` still writes the error with the
  captured destination. `8211` and `8261–8264` close only after the
  drain flush writes item 2.
- `ReactFlightServer.js:2026–2030` queues the X start row, `2071–2076`
  emits each item and flushes, and `2088–2095` queues the error row.
  In the prompt schedule the first pass flushes X and the root first, and
  the flush that writes the error has no write-bearing entry before
  item 2.
- `packages/react-client/src/ReactFlightClient.js:4182–4193` closes
  the controller at the error, adds a pending cell if needed and rejects
  every cell from the write index on. `4106–4112` enqueues an item with
  no closed test, so the late item 2 goes to a new cell after the
  rejected one. `4207–4219` gives each reader its own cursor, so A's
  second call reads the rejected cell in the late schedule and item 2
  in the prompt schedule.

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
