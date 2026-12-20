# Flight splits a shared Map or Set when the bare promise settles first

Local draft for [R-093](../../llp/0096-flight-wire-collections.explainer.md#r-093). Unfiled.

Use the production webpack Node server and client with empty manifests.
Create two independent deferred promises and stream their array. Read
the root before resolving either promise. Use one shared Map containing
`[['a', 7], ['b', 7]]` or Set containing `['b', 'a']`.

Resolve the first promise to the collection and the second to
`{collection: shared}`. Wait for the first batch to arrive before
settling the other promise. After both promises and EOF, compare the
bare value and the field by reference, then repeat with the field first.

| Settlement order | Map | Set |
|---|---|---|
| Bare first | Two objects | Two objects |
| Field first | One shared object | One shared object |

The insertion order and contents agree throughout. The identity split
means a mutation through one reference can be invisible through the other.
Should publishing a bare collection register it for later references?

The [public replay](../../conformance/flight/cases/values/collection-row-boundary.mjs)
uses original producer bytes. On bd1b10d8245d all three delivery cuts per
case reproduce the table. The same split was recorded for 19.3.1.

```sh
NODE_ENV=production pnpm exec node conformance/flight/cases/values/collection-row-boundary.mjs .react
```
