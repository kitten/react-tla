# Formatting an unmatched :has test selector exhausts the stack

Local draft, unfiled. [R-207](../../llp/0402-test-selectors.explainer.md#r-207).

A custom renderer with test selectors enabled can search for a missing role,
but asking why a single descendant selector failed throws a RangeError.
This affects the diagnostic API. The search itself can return an empty list.

With a mounted container that has no descendant with role `missing`, run
the following against the reconciler's selector API.

```js
const selector = api.createHasPseudoClassSelector([api.createRoleSelector('missing')])
api.getFindAllNodesFailureDescription(container, [selector])
```

Expected a finite description containing the missing role. Observed
“Maximum call stack size exceeded” in development and production at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and with React 19.3.1 and
react-reconciler 0.34.0. A successful component/test-name query returns
null and an ordinary missing-role query returns a description.

At the pin, `packages/react-reconciler/src/ReactTestSelectors.js:219–220`
passes the original selector to `selectorToString` recursively. Formatting
the nested selector sequence would instead make progress. A regression
test should include a nested descendant query and the plain role control.
