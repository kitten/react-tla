# Experimental server startTransition throws before calling its scope

Local draft for [R-217](../../llp/0405-request-cache.explainer.md#r-217). Unfiled.

On the experimental Node server build of React at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`, the public server entry
exposes `startTransition`. Even an empty callback fails before it runs.
This reproduces outside rendering and in a webpack Node Flight component.

Run from this repository after building the pinned React and Flight targets.

```sh
NODE_ENV=development pnpm exec node --conditions=react-server --input-type=module <<'JS'
import {createRequire} from 'node:module';
const load = createRequire(process.cwd() + '/.react/source/build/node_modules/react/package.json');
const React = load('react');
let called = false;
try {
  React.startTransition(() => { called = true; });
} finally {
  console.log({called});
}
JS
```

Both development and production print `called: false` and throw a
TypeError reading `types` on undefined. The server shared internals omit
the current transition field. The transition implementation tests only
for null before reading the previous transition's types.

If this entry is intended for server use, the empty scope should run
without an exception. React 19.3.1 does not expose this server entry.
