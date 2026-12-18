# Early demand can replace repeated Blob and FormData values with null in Flight

Local draft for [R-096](../../llp/0245-flight-native-constructor-row.explainer.md#r-096). Unfiled.

On the production webpack Node binding, encode `[a, a, b, form, form]`.
Here `a` and `b` are distinct Blobs with the same four bytes, and `form`
contains repeated field names, text and a File. Capture the 243-byte
output once. For each fresh client write that complete buffer and end
the stream. Change only when the consumer first awaits the root.

| Demand | Array after EOF |
|---|---|
| Before the first byte | Blob A, null, Blob B, FormData F, null |
| After EOF | Blob A, Blob A, Blob B, FormData F, FormData F |

The repeated positions should still contain their values. The nulls
persist after completion even though the surviving Blob bytes and form
entry order are intact. Could the references to slots 0 and 3 be resolved
after their constructor writes complete?

The [fixture](../../scripts/flight/pin-refresh.mjs) records the result as
`r96` and the wire fingerprint as `nativeWire`. Both production builds
reproduced it on bd1b10d8245d and 19.3.1.

```sh
pnpm flight pin-refresh --mode production -- main .react
pnpm flight pin-refresh --mode production -- release .react
```
