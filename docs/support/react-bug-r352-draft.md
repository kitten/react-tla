# A mounted component disappears from the compiler render counter registry

Local draft for [R-352](../../llp/0441-compiler-helpers.explainer.md#r-352). Unfiled.

After building React and the compiler at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`, run in this repository.

```sh
NODE_ENV=development pnpm exec node --input-type=module - release development <<'JS'
import {compatibility, R, session} from './tree/l0/compiler-tools/runtime.mjs';
const lib = compatibility(), publish = session();
function Widget() {
  lib.useRenderCounter('Widget');
  return R.createElement('row');
}
publish(R.createElement(Widget));
const counters = lib.renderCounterRegistry.get('Widget');
const [cell] = counters;
publish(R.createElement(Widget));
console.log(counters.size, cell.count);
lib.clearRenderCounterRegistry();
console.log(cell.count);
publish(null);
JS
```

The updated component remains mounted. The registry has size zero and
the cell has count one, even after clearing. The effect removes the
counter on every cleanup but only registers it on first allocation.
An active counter should remain registered until unmount or a name
change. The same result occurs in production and on the pin.
