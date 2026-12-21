# Reading and comparing renderer output

**Type:** Explainer
**Status:** Active
**Systems:** React Noop, React Test Renderer and Jest React

## Intent and status

Distinguish raw host identity, test-instance identity and JSX comparison
for one synchronous host update.

## Behaviour

<a id="b1"></a>
### B1: Flush and inspect a noop host

Change the prop on one box from one to two with `flushSync`. The callback
result and `getChildrenAsJSX` both report two. Mutation retains the child
and counts one update. Persistence replaces it and counts one clone.
Stopping the counters a second time reports zero. The global `getChildren`
guard directs callers to the JSX helper. For one scheduled tick,
`flushNextYield` returns that tick and drains the log.

TLA tree/l3/test-output/TestOutput.tla#NoopFlush

<a id="b2"></a>
### B2: Find and serialize the updated instance

A function returns one box with adjacent text children a and b.
After renaming the box, finding it by new props returns the same wrapper
as the earlier type query. Its parent is the function wrapper. The old
name no longer matches and the type count remains one. The instance,
JSON and tree keep separate text children. JSON exposes the new host
props and the tree retains the component above the host. Reading the root
wrapper after unmount throws.

TLA tree/l3/test-output/TestOutput.tla#InstanceQueries

<a id="b3"></a>
### B3: Compare the projected JSX

With the console helper available, the matcher rejects an outstanding
yield by throwing and clearing it. On the next calls the wrong text returns
a failed comparison with a diagnostic and the combined string ab passes.
An unmounted renderer matches null.

TLA tree/l3/test-output/TestOutput.tla#OutputMatcher

## Sources

- OBSERVED B1, `Source packages/react-noop-renderer/src/createReactNoop.js:1143@bd1b10d8245d`
  and `Source packages/react-noop-renderer/src/createReactNoop.js:1444@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-test-renderer/src/ReactTestRenderer.js:191@bd1b10d8245d`,
  `Source packages/react-test-renderer/src/ReactTestRenderer.js:382@bd1b10d8245d`
  and `Source packages/react-test-renderer/src/ReactTestRenderer.js:571@bd1b10d8245d`.
- OBSERVED B3, `Source packages/jest-react/src/JestReact.js:9@bd1b10d8245d`
  and `Source packages/jest-react/src/JestReact.js:69@bd1b10d8245d`.

## Invariants

From `start`, `Next` must offer `mutation`, `persistent`, `query`, and
`compare`. Each check pairs the availability of its cases with their
result assertions.

Compare host reference equality and counter records, traversal and output
shape, and matcher pass and message results. The adapter checks the
exception cases directly.

## Model

TestOutput chooses a mutation or persistence flush, an instance query or
a matcher comparison. Each transition summarizes a complete probe. The
test renderer supplies the scheduler and JSON for the matcher.

## Rulings

The driver records [R-290](#r-290) through [R-292](#r-292) under
Evidence review.

## Verification and completion

Run `react-tla check --only TestOutput` and
`pnpm exec vitest run tree/l3/test-output/test-output.test.mjs`.
Mutants reuse a persistent host, serialize the old name and accept a
wrong text child. Each violates its named property. Four traces pass
and four alterations are rejected per source and mode.

## R-290

Checked bound. TestOutput visits five states. On
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1 in
development and production, B1 binds the same pinned noop adapter
to each reconciler with mock scheduling. B2 uses each actual test renderer.
B3 uses the source matcher or the published matcher with the support
described in R-291. The supported calls agree. No claim extends to
arbitrary trees, hidden children or multiple scheduled yields.

## R-291

REACT-BUG. Loading jest-react 0.18.0 alone with isolated
dependencies throws MODULE_NOT_FOUND in both modes. The entry imports
the private console mock unconditionally and the manifest does not
provide it. The source checkout contains that module and a raw Node
import there requires source transformation. Keep the release failure
as an assertion before supplying the transformed pinned mock for this
single import. The comparison uses real Jest expect and React Test
Renderer.

## R-292

INTENDED. Creating the test renderer in development prints one
deprecation warning on both Reacts. Production prints none. The driver
checks it separately from the matcher. The explicit noop getter guard,
missing instance, unmounted root and uncleared yield errors protect
their corresponding read operations. An unequal JSX comparison instead
returns a failed matcher result as implemented by captureAssertion.
