# useId across server output and hydration

**Type:** Explainer
**Status:** Active
**Systems:** React DOM client and Fizz Node at the pin

## Intent and status

The model observes ID equality and distinctness. It represents a
matching tree and root prefix with opaque path and occurrence tokens.

## Behaviour

### B1: Match IDs used by server output and hydration

With matching tree positions, hook occurrences and root prefixes,
the hydrated render uses the ID emitted for that occurrence on the
server. The runtime fixture checks that the host nodes are retained.

TLA tree/l4/use-id/UseId.tla#HydrationMatch

### B2: Retain an ID during an ordinary update

An update of a retained component uses its existing ID. The
observation checks an update that changes the text surrounding
the retained ID.

TLA tree/l4/use-id/UseId.tla#StableOnUpdate

### B3: Keep the scoped IDs distinct

The checked sibling paths and separate hook occurrences produce
distinct IDs. A fresh client mount uses a separate family even with
the same prefix. The model projects equality, not string encoding.

TLA tree/l4/use-id/UseId.tla#ScopedTokens

### B4: Allow a caller to provide paths and prefix

A caller supplies a prefix and two occurrences at the same tree
position with zero exploration budget.

TLA tree/l4/use-id/UseIdCaller.tla#CallerProgress
TLA tree/l4/use-id/UseIdCaller.tla#CallerUsesOwnPaths

## Sources

- COMMENTED B1–B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:3511@f732f2ad70f3` and `Source packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js:1159@f732f2ad70f3`.
- DERIVED B4 from the imported observation.

## Invariants

Observe ID consistency alongside the matching-tree hydration
and visibility contract from LLP 0080.

## Model

`UseId` projects server, hydrated and client-only ID tokens from
the same caller-provided path and prefix. The trace uses Fizz Node
output and the public DOM client entry.

## Rulings

R-140 records the finite profiles. Different trees, large path encoding
and other dispatchers have no checked bound here.

## Verification and completion

Check both configurations, the zero-budget caller and the mutants.
Replay two occurrences at the same position and at different sibling
positions at the pin and on the release in both modes.
