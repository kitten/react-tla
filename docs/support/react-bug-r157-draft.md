# React 19.3.1 Flight changes a lone surrogate at the end of a long string

Local release note for [R-157](../../llp/0327-flight-lone-surrogate.explainer.md#r-157).
Unfiled. The pinned experimental build already preserves this input.

Round-trip `['a'.repeat(1024) + '\uD800']` through the webpack Node Flight
server and client. Read the last UTF-16 code unit of the nested string.
The input has 55296. React 19.3.1 uses a raw text row and returns 65533.
At bd1b10d8245d the server uses an escaped JSON payload and returns
55296. A short lone surrogate, long ASCII and a long valid surrogate
pair all round-trip on both builds.

Both development and production reproduce the difference. This is a
candidate regression test for release maintenance. The reproducer
prints the route and last code unit under `strings`.

```sh
pnpm flight pin-refresh --mode production -- release .react
pnpm flight pin-refresh --mode production -- main .react
```
