# Draft: Flight repeatable async iterable changes a surplus next() result with delivery timing

Local draft only, not filed. [Q64](../../llp/0003-sources-and-rulings.explainer.md#q64) classifies this as
a React bug at experimental pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
This is a pinned-source result backed by an abstract slot model, not
a newly executed React reproduction.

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
Expected: for the same producer outcomes, bytes and reader call sites,
A3 has the same outcome regardless of when those bytes are delivered.
The failure is rejection versus fulfillment, not settlement order,
cross-response object identity, or comparison of different call counts.
A consistent choice of surplus semantics is separate from this report.

## Pinned implementation

Line ranges below refer to that exact React pin.

- `packages/react-server/src/ReactFlightServer.js:1993–2006,2026–2030`
  chooses repeatable X by comparing the iterable with its iterator.
  Lines 2070–2081 publish the item and pull again. Lines 2088–2100 and
  7691–7708 send the ordinary rejection at the original handle task.
  Under the accepting sink premise, lines 8148–8187 and 8188–8206
  write the regular suffix before the error.
- `packages/react-client/src/ReactFlightClient.js:6074–6076` installs
  the repeatable controller. Lines 4197–4229 give each reader its own
  cursor over shared storage. An open read at the boundary reserves a
  pending cell. The closed boundary at 4207–4214 returns done/undefined.
- In the same client file, lines 6018–6020, 4371–4402 and 865–881 route E
  to the installed controller. At 4182–4193 the controller closes,
  appends a terminal cell if needed, then rejects every pending cell
  from the current write position through the reservation frontier.
  Lines 917–925 retain the reason before notifying listeners. The frontier
  is three in the early schedule and two in the late schedule.
  The successful-close path at 4152–4179 already treats reserved surplus
  cells as done/undefined, but is not the path taken here.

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
