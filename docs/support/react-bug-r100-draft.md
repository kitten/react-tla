# Flight Node client can detach a sibling Uint8Array while decoding a byte stream

Local draft, unfiled. [R-100](../../llp/0259-flight-paired-stream-isolation.explainer.md#r-100).

## Reproduction

Tested with Node 24.22.3, React, React DOM and react-server-dom-webpack
19.3.1, and React commit `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`,
in production and development. The server renders a pair consisting of
`Uint8Array.of(65)` and a byte stream that enqueues `Uint8Array.of(66)`
and closes. The production Flight output is 34 bytes.

In an ESM client with the matching packages, replay that output with
one delivery boundary immediately before the stream close row.

```js
import { PassThrough } from 'node:stream'
import { createFromNodeStream } from 'react-server-dom-webpack/client.node'

const input = new PassThrough()
const root = createFromNodeStream(input, {
  moduleMap: {}, serverModuleMap: null, moduleLoading: null,
})
const first = Buffer.alloc(30)
first.write('1:o1,A2:r\n0:["$1","$2"]\n2:b1,B')
input.write(first)
input.end('2:C\n')

const [view, stream] = await root
const reader = stream.getReader()
console.log([...(await reader.read()).value], (await reader.read()).done)
console.log(view.length, view[0], view.buffer.detached)
```

Expected `[66] true` and `1 65 false`. Observed `[66] true` and
`0 undefined true`. Moving the boundary one byte in either direction
preserves the array. Development output adds a timing row before this
body. The same split relative to the body reproduces the loss there.

## Why the boundary matters

The client retains a view into the incoming allocation for the
contiguous `o` row. At the end of a callback it can pass another view
into the same allocation directly to the native byte controller.
Enqueue transfers the whole backing buffer, including the sibling's
storage. The transport never reuses either slice. Copying only the
offered byte before enqueue preserves both values.

Please consider retaining the zero-copy path only when the allocation
cannot still back a live value or buffered input. A regression test
should compare the sibling array after the stream drains for splits
before, at and after the end of the payload.
