# An optimistic list row loses its state when its canonical key moves

Local draft, unfiled. [R-237](../../llp/0410-element-inputs.explainer.md#r-237).

React DOM experimental `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`,
development and production, without StrictMode. React 19.3.1 does not
export `optimisticKey`.

```jsx
let next = 0
function Row({name}) {
  const [id] = React.useState(() => ++next)
  return <span>{name}{id}</span>
}
for (const keys of [[React.optimisticKey, 'z'], ['a', 'z'], ['z', 'a']]) {
  flushSync(() => root.render(keys.map(key =>
    <Row key={key} name={key === React.optimisticKey ? 't' : key} />
  )))
  console.log(container.textContent)
}
```

With a fresh root, the first two commits produce `t1z2` and `a1z2` as
expected. Moving the canonical row gives `z2a3`. Expected `z2a1`, which
is what the control starting with key `a` produces. Changing the real
key again in place instead retains the original row's state.

The single-child path saves the replacement key in
`ReactChildFiber.js:1735–1740`. The array path matches the temporary
slot by index at lines 997–1002. The existing async-action test observes
the initial transfer. Could the canonical row also keep that identity
on the next reorder and reset it on a subsequent real key change?
