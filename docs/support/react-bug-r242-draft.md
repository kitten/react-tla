# Flight emits the taint error but leaves the Node output open

Local draft for [R-242](../../llp/0411-flight-observations.explainer.md#r-242). Unfiled.

React's experimental server at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` rejects an equal typed array
after a unique-value registration. The server calls the error handler and
writes the root error row. The receiving Writable remains open.

Run in this repository after building React and Flight.

```sh
NODE_ENV=development pnpm exec node --conditions=react-server --input-type=module <<'JS'
import {createRequire} from 'node:module';
import {PassThrough} from 'node:stream';
import {setImmediate as turn} from 'node:timers/promises';
const load = createRequire(process.cwd() + '/.react/source/build/node_modules/react/package.json');
const React = load('react');
const {renderToPipeableStream} = load('react-server-dom-webpack/server.node');
const owner = {};
React.experimental_taintUniqueValue('marked', owner, Uint8Array.of(2));
const sink = new PassThrough();
sink.on('data', chunk => console.log(chunk.toString()));
const stream = renderToPipeableStream(Uint8Array.of(2), {}, {
  onError(error) { console.log(error.message); return 'blocked'; },
});
stream.pipe(sink);
for (let i = 0; i < 8; i++) await turn();
stream.abort();
await turn();
console.log({ended: sink.writableEnded, owner});
sink.destroy();
JS
```

Both modes report the registered message and write an error with the
chosen digest. The final observation is `ended: false`. The different-byte
control ends normally. The server appears to reserve the binary definition
before the check throws, leaving an outstanding chunk after the error row.
The expected behavior is that the error response finishes. The release
server in React 19.3.1 lacks the registration API.
