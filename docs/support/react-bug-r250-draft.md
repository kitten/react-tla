# Fragment position reports containment through an unrelated portal target

Local draft, unfiled. [R-250](../../llp/0414-hydration-entry.explainer.md#r-250).

React DOM at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and 19.3.1,
development and production. Mount a root into an empty container.

```jsx
const ref = React.createRef()
const tree = target => (
  <div id="top">
    <div id="origin">
      {target && createPortal(<React.Fragment ref={ref}><span /><b /></React.Fragment>, target)}
    </div>
    <div id="outer"><div id="target" /></div>
  </div>
)
flushSync(() => root.render(tree(null)))
flushSync(() => root.render(tree(container.querySelector('#target'))))
for (const id of ['top', 'outer', 'origin']) {
  console.log(id, ref.current.compareDocumentPosition(container.querySelector('#' + id)))
}
```

Observed 10, 10, 32 respectively. The common ancestor is consistent
with both trees. The outer sibling physically contains the Fragment's
children but is outside its React ancestry. Expected the
implementation-specific bit (32) for that disagreement, as for the
origin in the reverse direction.

At the pin, `ReactFiberConfigDOM.js:3693–3733` validates physical
containment against the React tree. `ReactFiberTreeReflection.js:624–643`
ignores the supplied second fiber and compares against the Fragment's
own host parent. A comparison with an ordinary sibling misses this case
because it bypasses the containment branch.
