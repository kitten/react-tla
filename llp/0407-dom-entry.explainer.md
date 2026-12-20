# Portals, synchronous flushing and DOM roots

**Type:** Explainer
**Status:** Active
**Systems:** React DOM exports and client root wrappers

## Intent and status

A library can build a portal record without mounting it, synchronously
run a callback, and own the lifetime of a client root. This profile
checks those boundaries on the public client. B5 and B6 additionally
exercise the shared FB wrappers at the pin.

## Behaviour

<a id="b1"></a>
### B1: Preserve portal identity and convert the key

`createPortal` returns a portal-branded record with the original children,
the target as `containerInfo` and null implementation. A null key stays
null, the number 12 becomes the string `12`, and the string `d` survives.
Element, document fragment and document targets succeed. The public
client rejects null, an empty object, a text node, an ordinary comment
and the special mount comment.

TLA tree/l3/dom-entry/DOMEntry.tla#PortalRecord

<a id="b2"></a>
### B2: Observe callback completion and nested flush boundaries

`flushSync()` returns undefined. A callback returns its exact token.
The outer callback queues `one` without yet publishing it. Returning from
a nested flush publishes `one`. The outer return publishes `two`. Throwing
after scheduling `three` propagates the original exception with `three`
already visible. In a layout effect the callback runs and returns its
token, but the effect still reads `inside`. The enclosing flush returns
with `four` visible. Development diagnoses that layout call once.

TLA tree/l3/dom-entry/DOMEntry.tla#FlushCallback

<a id="b3"></a>
### B3: Construct, use and release a client root

`createRoot` rejects the invalid containers in B1. Construction leaves
the target's existing span alone. Rendering replaces that span, applies
`identifierPrefix` to `useId` and runs the component twice in development
when `unstable_strictMode` is true. The other matching cases run once.
The caught and uncaught error options each receive the original error
and a component stack. Only the caught error reports the boundary.
A later render succeeds. Unmount clears the target and is idempotent.
The old root rejects a later render. A fresh root can reuse the target.

TLA tree/l3/dom-entry/DOMEntry.tla#ClientCreateRoot

<a id="b4"></a>
### B4: Retain matching content and report hydration recovery

`hydrateRoot` uses B3's container checks, ID prefix, strict mode, error
callbacks and teardown. Matching text keeps the original node without a
recoverable error. On a non-strict text mismatch, hydration and the
client retry each reach the ID read. The client replaces the span,
publishes the requested text and reports one hydration failure through
`onRecoverableError`.

An ID-only mismatch can retain the original node without triggering
this recovery path. Compare [the hook and attribute observations](0319-use-id-hydration.explainer.md#b5).

TLA tree/l3/dom-entry/DOMEntry.tla#ClientHydrateRoot

<a id="b5"></a>
### B5: Supply FB root defaults before applying caller options

Both FB entry files export the same `createRoot` wrapper. With caller
callbacks the B3 error observations reach those callbacks. Without
them both paths reach the injected error dialog, which can suppress
default logging. The tested element root has B3's other option and
lifetime behavior. The WWW validator accepts the special comment in
[R-227](#r-227).

TLA tree/l3/dom-entry/DOMEntry.tla#FBCreateRoot

<a id="b6"></a>
### B6: Preserve the initial tree and overrides in FB hydration

Both FB entries use the shared `hydrateRoot` wrapper. Initial children
reach the hydration delegate. The matching and mismatching spans follow
B4. Recovery reaches the caller. The caught and uncaught handlers use
B5's override order. The WWW validator and element-root teardown match B5.

TLA tree/l3/dom-entry/DOMEntry.tla#FBHydrateRoot

## Sources

- OBSERVED B1, `Source packages/react-dom/src/shared/ReactDOM.js:57@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactPortal.js:19@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-dom/src/shared/ReactDOMFlushSync.js:18@bd1b10d8245d`.
- OBSERVED B3–B4, `Source packages/react-dom/src/client/ReactDOMRoot.js:109@bd1b10d8245d`, `Source packages/react-dom/src/client/ReactDOMRoot.js:175@bd1b10d8245d` and `Source packages/react-dom/src/client/ReactDOMRoot.js:283@bd1b10d8245d`.
- OBSERVED B5–B6, `Source packages/react-dom/src/ReactDOMFB.js:41@bd1b10d8245d`, `Source packages/react-dom/src/ReactDOMFB.modern.js:31@bd1b10d8245d` and `Source packages/react-dom/src/client/ReactDOMRootFB.js:57@bd1b10d8245d`.
- OBSERVED B1 and B3–B6, `Source packages/react-dom-bindings/src/client/ReactDOMContainer.js:19@bd1b10d8245d`, `Source packages/shared/ReactFeatureFlags.js:224@bd1b10d8245d` and `Source packages/shared/forks/ReactFeatureFlags.www.js:79@bd1b10d8245d`.

## Invariants

B1 checks the record fields and rejection. B2 checks the callback
outcome and visible text at each cut. Each of B3–B6 separately checks
the option effects, callback routing, old-root closure and target reuse.

## Model

`DOMEntry` selects the wrapper and mode. Roots choose normal or strict
matching content, with a non-strict mismatch variant for hydration.
FB roots add a non-strict matching case without caller error handlers.
The runtime counts render attempts after `useId` returns so diagnostic
stack collection cannot count as a successful hook read. The runtime
also checks reference identity and concrete exception classes or messages.

The FB probe verifies both re-exports and executes the pinned wrapper
and error-handler bodies with Flow annotations removed. The public pinned
client supplies the root implementation. A test dialog returns false.
The WWW container predicate is exercised independently with its pinned
flag. The profile excludes a full WWW build, a mounted comment target,
additional root options and arbitrary reentrant schedules.

## Rulings

[R-226](#r-226) bounds these observations. [R-227](#r-227) records the
build and fork differences.

## Verification and completion

Run `react-tla check --only DOMEntry` and
`pnpm exec vitest run tree/l3/dom-entry/conformance.test.mjs -t 'DOM entry'`.
The pin is `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. Both development
and production run on the pin and the published React 19.3.1 client.

## R-226

Checked bound. The checker exhausts 168 distinct states
and catches seven mutants. The portal and flush words and five public
root cases run on each target in each mode. Seven further FB traces
run per pinned mode. Each trace has a rejected variant changing a
portal key, the post-throw text or the error recipient. These cases
expose both callback overrides and the two sides of teardown. They
give no cutoff for longer schedules.

## R-227

Evidence review INTENDED. Both public clients show the extra strict render and
layout-flush warning only in development. Both reject a comment whose
value is ` react-mount-point-unstable `. The pinned WWW flag enables
that exact marker in the shared validator. An ordinary comment remains
invalid. The FB wrappers install dialog defaults for caught and uncaught
errors before merging options. This scope credits those source wrappers
only at the pin.
