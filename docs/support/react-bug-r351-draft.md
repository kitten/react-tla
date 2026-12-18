# The first compiler guard cannot read the React 19 dispatcher

Local draft for [R-351](../../llp/0441-compiler-helpers.explainer.md#r-351). Unfiled.

After building React and the pinned compiler workspace, run the
compatibility bundle with its React import bound to React 19.3.1.

```sh
NODE_ENV=development pnpm exec node --input-type=module - release development <<'JS'
import {compatibility, R} from './tree/l0/compiler-tools/runtime.mjs';
console.log(R.version);
compatibility().$dispatcherGuard(0);
JS
```

The first push should install a guard. It throws TypeError on reading
current from undefined. At `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
the package selects the new client internals and then expects their
dispatcher to have the former ReactCurrentDispatcher shape. Both
development and production fail with React 19.3.1 and the experimental
pin. The package declares React 19 as a peer.
