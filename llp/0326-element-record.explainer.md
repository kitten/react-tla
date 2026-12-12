# Public element record construction

**Type:** Explainer
**Status:** Active
**Systems:** React and the client JSX runtimes at the pin

## Intent and status

Observe the type, normalized key, selected props and brand of a
single ordinary host element. Reconciliation starts after this
element record has been constructed.

## Behaviour

### B1: Select the key and children at construction

`createElement` normalizes the provided numeric key to a string.
An explicit child argument replaces the children prop. In the
checked JSX profile, a spread key overrides the separate key
argument. The runtime removes the reserved key from the props
projection. The static JSX entry preserves the configured singleton
array instead of exposing its child as a scalar.

TLA tree/l0/element-record/ElementRecord.tla#Construction

### B2: Override only supplied clone fields

The clone keeps the original type. It accepts the replacement key
and children, keeps an omitted or undefined ref, and clears that
ref when it is explicitly null.

TLA tree/l0/element-record/ElementRecord.tla#Cloning

### B3: Distinguish an element from a lookalike record

The brand check accepts values produced by the element constructors.
A record with the same selected fields but without the brand fails.

TLA tree/l0/element-record/ElementRecord.tla#Brand

### B4: Use caller-supplied operations

The fixed caller executes a JSX spread-key case and a clone with a
null ref at zero exploration budget.

TLA tree/l0/element-record/ElementRecordCaller.tla#CallerProgress
TLA tree/l0/element-record/ElementRecordCaller.tla#CallerFields

## Sources

- COMMENTED B1, `Source packages/react/src/jsx/ReactJSXElement.js:291@f732f2ad70f3` and `Source packages/react/src/jsx/ReactJSXElement.js:610@f732f2ad70f3`.
- COMMENTED B2 and B3, `Source packages/react/src/jsx/ReactJSXElement.js:770@f732f2ad70f3` and `Source packages/react/src/jsx/ReactJSXElement.js:897@f732f2ad70f3`.
- DERIVED B4 from the pure record constructors.

## Invariants

The model compares constructed and cloned fields against the recorded
projection for each admitted case.

## Model

`ElementRecord` exposes pure element operations. The replay projects
one ordinary host type and a small alphabet of safe key, child and ref
values through the public React and JSX entries.

## Rulings

R-147 records the finite checks. Other special keys, default props,
arbitrary property descriptors, and server JSX are outside the checks.

## Verification and completion

Check both configurations, the zero-budget caller and the mutants.
Replay the seven shapes and the development entry where it is
implemented. The replay rejects flipped brand, enumerable-key and
array-shape observations.
