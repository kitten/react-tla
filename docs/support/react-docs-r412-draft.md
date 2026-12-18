# Clarify which effects still run when setup or cleanup throws

Local draft for [R-412](../../llp/0477-commit-errors.explainer.md#r-412). Unfiled.

If the second of three effects throws during setup, React skips the
third setup in that component's current list. If the second cleanup
throws, React still calls the third cleanup and runs the replacement
setups. Can the `useEffect` and `useLayoutEffect` references clarify
whether applications can rely on this distinction?

## Reproduction

Run this client example without Strict Mode. Start with `failure` set to
`'setup'`, then reload with `'cleanup'`. Repeat with `useLayoutEffect`
in place of `useEffect`.

```js
import { Component, createElement as h, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

const failure = 'setup';

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? 'fallback' : this.props.children; }
}

function Probe({ version }) {
  function effect(name) {
    return () => {
      console.log('setup', name, version);
      if (name === 'B' && version === 2 && failure === 'setup') {
        throw Error('setup B');
      }
      return () => {
        console.log('cleanup', name, version);
        if (name === 'B' && version === 1 && failure === 'cleanup') {
          throw Error('cleanup B');
        }
      };
    };
  }
  useEffect(effect('A'), [version]);
  useEffect(effect('B'), [version]);
  useEffect(effect('C'), [version]);
  return 'primary';
}

const root = createRoot(document.body.appendChild(document.createElement('div')));
for (const version of [1, 2]) {
  flushSync(() => root.render(h(Boundary, null, h(Probe, { version }))));
}
```

## Observed behavior

Both runs install A1, B1 and C1. The number identifies the render that
created the cleanup. Both runs end at the boundary's fallback.

| Throw site | Old cleanups | Replacement setups | Cleanups on recovery |
| --- | --- | --- | --- |
| Setup B2 | A1, B1, C1 | A2, B2 throws | A2 |
| Cleanup B1 | A1, B1 throws, C1 | A2, B2, C2 | A2, B2, C2 |

Cleanup B2 belongs to a new installation. React never retries cleanup B1.
A setup failure leaves earlier successful installations eligible for cleanup.
The interruption is local to the current list. A sibling's setup still runs,
and a layout setup failure still permits passive setup.

## Evidence

The [mutation-host replay](../../tree/l2/reconciler/commit-errors.test.mjs)
observed these sequences for both hooks in development and production at
React `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and with the unmodified
React 19.3.1 release bundles. The example above uses React DOM for ease of
reproduction. The recorded evidence comes from the custom reconciler host.

To inspect those four update cases from the repository root, use the
[trace fixture](../../tree/l2/reconciler/observe-commit-errors.mjs) with
the pinned build available.

```sh
cases='[["layout-setup","inner",2,false],["layout-clean","inner",2,false],["passive-setup","inner",2,false],["passive-clean","inner",2,false]]'
for source in main release; do
  for mode in development production; do
    NODE_ENV="$mode" pnpm exec node tree/l2/reconciler/observe-commit-errors.mjs "$source" "$mode" "$cases"
  done
done
```

The fixture numbers A, B and C as slots 1, 2 and 3. Read the selected
phase through the first `settled` marker. Generation 3 is a later healthy
remount. In the pinned `ReactFiberCommitEffects.js`, the setup loop has
one outer catch (lines 140–245). Cleanup clears the stored destroy before
calling it (lines 264–280), and `safelyCallDestroy` catches each failure
separately (lines 907–930).
