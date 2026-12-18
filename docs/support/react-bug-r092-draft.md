# Flight can leave a cyclic Map entry pointing to null after the stream ends

Local draft for [R-092](../../llp/0093-flight-wire.explainer.md#r-092). Unfiled.

On the webpack Node server, serialize the following root with empty
manifests and pipe to an accepting writable.

```js
const map = new Map([['entry', {label: 'value'}]])
map.get('entry').alias = map
const model = {anchor: Promise.resolve({map}), reader: Promise.resolve(map)}
```

Decode the original bytes through the Node client. Wait for both promises,
EOF and pending handlers. The reader is the very same Map as the anchor.
Its entry still has the expected label. I expected the entry's alias to
point back to that Map. Instead the alias is null.

The original producer output suffices to reproduce this. As a diagnostic,
holding the four logical rows fixed and permuting delivery preserves the
alias in eight orders and loses it in sixteen. Could a selection that reads
the destination before its writer runs be revisited after construction?

The same split occurred on React 19.3.1 and bd1b10d8245d in development
and production. In a prepared react-tla checkout inspect `deferredCut`
from these commands.

```sh
NODE_ENV=production pnpm exec node harness/flight/flight-wire.mjs pin forward
NODE_ENV=production pnpm exec node harness/flight/flight-wire.mjs release forward
```
