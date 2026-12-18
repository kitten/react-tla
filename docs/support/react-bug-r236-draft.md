# Production JSX tests the separate key while processing a spread key

Local draft for [R-236](../../llp/0410-element-inputs.explainer.md#r-236). Unfiled.

At React `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`, run from this
repository after `pnpm build react`.

```sh
NODE_ENV=production pnpm exec node --input-type=module <<'JS'
import {createRequire} from 'node:module';
const load = createRequire(process.cwd() + '/.react/source/build/node_modules/react/package.json');
const {optimisticKey} = load('react');
const {jsx} = load('react/jsx-runtime');
console.log(jsx('span', {key: 'own'}, optimisticKey).key);
console.log(jsx('span', {key: optimisticKey}, 'arg').key);
JS
```

Development warns about key spread and selects the config key in both
cases. Production prints the sentinel for the first call, then throws
on symbol coercion for the second. The production config branch tests
`maybeKey` while the development branch tests `config.key`. The two
branches should agree on the selected key. React 19.3.1 omits this
experimental export.
