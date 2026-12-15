# Q69 bounded callbacks on successful Blob outcomes

[LLP 0158 B36](../../llp/0158-flight-blob-leaves-mixed-root.explainer.md#b36-check-attachments-and-callbacks-for-the-two-blob-outcomes)
closes the **Attachments and callbacks** cell only for the following
slice of the [B35 profiles](../../llp/0158-flight-blob-leaves-mixed-root.explainer.md#llp-0158-outcome-blob-iterator-bound). The
root is `{sequence: g}` in the pinned production webpack Node main
path, with no authored ledger use. The single-shot generator yields
one whole native Blob and returns a distinct whole native Blob. Both
have one positive read window, or both have two, followed by done.
Four ordered zero-argument calls are owed. In each run one selected
cell (ordinal 1 or 2) receives the callback program of B36.

The dispatch projection starts after root acquisition. Write `Y`
for the yield holder, `R C` for the return outline and close, and
`BY` and `BU` for the definition rows followed by the Blob model
for the yield and return respectively. The projection checks
`Y BY R C BU`, `Y R C BY BU` and `Y R C BU BY`, with EOF after
the last row. C is not EOF. The model explores call, registration
and job cuts between logical dispatches, not producer read or flush
steps. It labels all grants with the ordinal's symbolic result
`<<done, owner>>`, not a serialized recipe or a native object.

## Reproduce

```sh
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks -- --blob-outcomes <new-model-report-dir>
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks-source --mode production -- --blob-outcomes <pinned-.react-dir> <new-source-report-dir>
pnpm --config.verify-deps-before-run=false --offline check --only FlightBlobOutcomeCallbacks \
  --only FlightBlobOutcomeCallbacks.alt --only blob-outcome-callbacks-unserved-reaction
```

The native everystate 0.4.7 batch exhausts safety and weakly fair
completion on each of the twelve word/ordinal pairs, without state
constraints. Both checks yield these generated/distinct counts with
zero states left on the queue.

| Windows | Word | Yield | Return |
| ---: | --- | ---: | ---: |
| 1 | `Y BY R C BU` | 3141/1218 | 1662/685 |
| 1 | `Y R C BY BU` | 2701/1058 | 1662/685 |
| 1 | `Y R C BU BY` | 2261/898 | 1982/805 |
| 2 | `Y BY R C BU` | 3777/1444 | 1970/797 |
| 2 | `Y R C BY BU` | 3337/1284 | 1970/797 |
| 2 | `Y R C BU BY` | 2677/1044 | 2450/977 |

On each window count the controls select the yield when
the return Blob model arrives first, and the return when the yield
Blob model arrives first. Nine faults detect dropping a repeated
registration, reversing the wake, using the other Blob label,
displacing nested delivery, premature or unserved native reaction,
and initializing at the recipe write, a definition, or the other
Blob's model. Four exclusion controls witness the blocked waiting
list, the unparsed recipe past its model dispatch, a reaction after
EOF and a native reaction between the first and later direct
registrations. The shared alternate configuration registers the
unserved-reaction fault with the two-window return.

Pinned production replay uses B35's host-read gates to capture real
server bytes. The authored Blobs have MIME types `text/x-y` and
`text/x-u` and bytes `[58, 10, 0, 250]` and `[58, 10, 0, 251]`.
The two-window variant splits each after its second byte. The fixture
checks exact markers, outline, binary definitions and model references.
A public `createFromNodeStream` client replays the bytes one at a time.
String dispatch cuts come from the existing row probe and binary cuts
from the verified input row boundaries. Client phase is read for trace
alignment. Callback arguments, ordering and identity are observed
through public `next`, direct `then` and native Promise reactions.

The five samples per pair attach early, at the selected recipe write,
after the selected model's last definition, in a split registration
program, or after EOF. The source checks the native job boundary with
a microtask fence and compares every selected delivery's result by
reference, including nested and native delivery. It checks both
outcomes' done bits, MIME types and bytes, and checks that the decoded
Blobs are distinct from each other and from the authored Blobs. The
other retained outcome is read only after the traced callback program
for that comparison. Everystate accepts 60 traces with zero hidden
steps and rejects 16 altered traces for early delivery, a missing
repeat, a wrong Blob owner and a reaction inside the wake.

This does not extend the other Q69 cells, prove arbitrary byte
partitions or host scheduling, cover simultaneous observed ordinals
or other callback programs, or transfer to other producer families,
read counts, aliases, failures, development, composition or Q61.
