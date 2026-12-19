# Flight’s third iterator read can reject or complete depending on delivery

Local draft for [LLP 0130 B8](../../llp/0130-flight-repeatable-iterator.explainer.md#b8). Unfiled.
The third read rejects with digest `fixed-digest` under early demand
and fulfills with `done: true` after delivery.

The original source analysis used `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
The production replay reproduces this split on
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and 19.3.1.
After building the pinned Flight bundles, run both fixtures.

```sh
pnpm flight pin-refresh --mode production -- main .react
pnpm flight pin-refresh --mode production -- release .react
```

## Minimal public-API scenario

Use the production webpack Node server and client, empty manifests
(no module resolution), ordinary main response, no profiling or active
ledger, and no partial-response option. Pass a fresh root like this to
`renderToPipeableStream(root, {}, {onError: () => 'fixed-digest'})`.

```js
const reason = new Error('fixed failure');
const root = {
  sequence: {
    async *[Symbol.asyncIterator]() {
      yield 1;
      throw reason;
    },
  },
};
```

The iterable and the native generator selected by its method are
distinct. Pipe server output into an accepting Node writable and deliver
its bytes FIFO to a readable given to
`createFromNodeStream(readable, {moduleMap: {}, serverModuleMap: null, moduleLoading: null})`.
Keep owned bytes and do not rewrite them. Use an accepting sink so that
regular output is not stopped by backpressure in the flush that writes
the error. The audited word has the iterable start, root, one item and
same-handle error, in that order. Feed either schedule below through
normal end. Nothing relies on end settling the results.

Read the root and create readers A and B by calling
`sequence[Symbol.asyncIterator]()` twice. Issue three no-argument
`next()` calls on A and two on B. Subscribe to each result, recording
fulfillment or rejection by reader and ordinal. At the early cut issue
A's calls without waiting on earlier results. Use returning listeners
and service all five calls in both schedules.

| FIFO schedule | A's three outcomes | B's two outcomes |
| --- | --- | --- |
| Deliver start and root, issue A1–A3, deliver item and error, then issue B1–B2 | Item 1, rejection, **rejection** | Item 1, rejection |
| Deliver the same complete bytes before issuing any calls, then issue A1–A3 and B1–B2 | Item 1, rejection, **fulfillment with `{done: true, value: undefined}`** | Item 1, rejection |

The item is `{done: false, value: 1}`. Each rejection uses the
same decoded Error within that response, with digest `fixed-digest`.
I expect that for the same producer outcomes, bytes and reader call sites,
A3 has the same outcome regardless of when those bytes are delivered.
The failure is rejection versus fulfillment, not settlement order,
cross-response object identity, or comparison of different call counts.
A consistent choice of surplus semantics is separate from this report.

The open reader reserves three cells. The rejection rejects all pending
cells from the write index. After closure the same surplus read returns
done/undefined. Compare the successful-close control in the source derivation.

## Evidence

[LLP 0130 B6–B8](../../llp/0130-flight-repeatable-iterator.explainer.md#b6-ordinary-rejecting-x-has-one-same-handle-terminal)
derives the two completed observations from pinned source, at corpus
commit `611ff304f94876e3c34baeb3b531fc3b7190278b`. Source seal SHA256
`1df6ea54d1ab5b06657cb6bc516488307b2f5ba35622b6ef7dcc7b38e1cd9d9b`.

[LLP 0130 B9–B10](../../llp/0130-flight-repeatable-iterator.explainer.md#b9-the-pinned-state-machine-preserves-the-receipt-frontier)
checks the reservation law and retains the two witnesses at the
configured abstract profiles at corpus commit
`f28675e96114023d748021dcf30030021528bdb9`. The early and late
reachability controls distinguish A3's rejection and fulfillment.
Model seal SHA256
`901b682c2ab0c73bb9368171738abc191088c421bd364f3b75516a2b1ad98213`.
These are not wire captures. The gate records the convergence failure,
not the success of the model fidelity checks.

The [R-156 replays](../../llp/0090-flight.explainer.md#r-156) are later observations on separate builds.
