# Public element record construction

**Type:** Explainer
**Status:** Active
**Systems:** React and the client JSX runtimes

## Intent and status

Observe the type, normalized key, selected props and brand of a
single ordinary host element. Reconciliation starts after this
element record has been constructed.

## Behaviour

### B1: Select the key and children at construction

`createElement` normalizes the provided numeric key to a string.
An explicit child argument replaces the children prop. In the
checked JSX profile, a spread key overrides the separate key
argument. The reserved key is absent from the enumerable own props
observed by `Object.keys`. A development warning accessor is outside
that projection. The static JSX entry preserves singleton array shape
and contents in this fixture.

TLA tree/l0/element-record/ElementRecord.tla#Construction

### B2: Override only supplied clone fields

The clone keeps the original type. The `clone` fixture replaces the
key, label and child and preserves the ref when the override is
undefined. The `cloneNullRef` fixture preserves the other fields
and sets the ref prop to null. The model's absent sentinel covers
unsupplied overrides in these records.

TLA tree/l0/element-record/ElementRecord.tla#Cloning

### B3: Distinguish an element from a lookalike record

The brand check accepts the fixture elements produced by the
constructors and rejects a lookalike without the brand. The source
predicate checks for a non-null object with the element symbol in
`$$typeof`. A positive verdict alone gives no authenticity or
validation of the payload.

TLA tree/l0/element-record/ElementRecord.tla#Brand

### B4: Use caller-supplied operations

The fixed caller uses `Probe` for a JSX spread-key case and then a
clone with a null ref at zero budget with an empty case alphabet.
`CallerProgress` checks enabledness at positions 0 and 1.
`CallerFields` checks the spread key at position 1 and the null ref
and original child at position 2.

TLA tree/l0/element-record/ElementRecordCaller.tla#CallerProgress
TLA tree/l0/element-record/ElementRecordCaller.tla#CallerFields

## Sources

- COMMENTED B1, `Source packages/react/src/jsx/ReactJSXElement.js:291@f732f2ad70f3` and `Source packages/react/src/jsx/ReactJSXElement.js:610@f732f2ad70f3`.
- COMMENTED B2 and B3, `Source packages/react/src/jsx/ReactJSXElement.js:770@f732f2ad70f3` and `Source packages/react/src/jsx/ReactJSXElement.js:897@f732f2ad70f3`.
- DERIVED B4 from the pure record constructors.

## Invariants

`Construction` checks the five fields, the enumerable-key flag and
the static array flag only for the four construction cases.
`Cloning` checks the five fields for the two clone cases.
`Brand` compares the symbolic tag verdict for all seven cases.
One probe reaches any named case in the explorer alphabet. Both
explorer profiles reach the construction and clone guards and
exercise both brand verdicts. The caller reaches its two guarded
positions without consuming budget. Neither specification requires
an enabled step to occur, and both allow stuttering without fairness.

## Model

`Create` and `JSX` implement the key and child choices of B1.
`Clone` chooses each supplied override or its stored field. `Make`
uses a symbolic element tag and a false enumerable-key flag. `Examples`
sets the static JSX array flag, representing the singleton array by
its entry in the child field plus that flag. `Valid` compares only
the tag of an admitted record.

## Rulings

R-147 records the finite checks, including the static array correction
described by R-155. A library can use these field projections to
compare the fixture constructors and clones. A general rewrite between
`createElement`, JSX and cloning needs premises about argument and
spread order, coercion, descriptors, children arity and dev warnings,
plus an observation relation for identity and reconciliation.
[LLP 0410](0410-element-inputs.explainer.md#b1) checks default props,
special keys, descriptor flags and server JSX, including the separate
production spread failure in [R-236](0410-element-inputs.explainer.md#r-236).

## Verification and completion

Run `pnpm check --only ElementRecord --only ElementRecord.alt --only ElementRecordCaller`.
The primary permits two probes over the seven shapes. The alternate
allows one probe over `jsxKey`, `cloneNullRef` and `ordinary`.

Run `pnpm exec vitest run tree/l0/element-record/alternate.test.mjs`
to replay those three records separately under `ElementRecord.alt.cfg`.
The four states include the initial state. Java TLC 2.19 and everystate
0.4.7 agree on that count. Both modes at `bd1b10d8245d` and on React
19.3.1 reject five altered observations. They expose an enumerable key,
wrap the single child in an array, prefer the explicit JSX key over the
spread key, retain the original ref despite an explicit null, or treat
the ordinary object as an element. The alternate has a matching mutant
for each change.

Run `NODE_ENV=development pnpm exec node kit/replay/core-api.mjs element-record main development mutation`.
Repeat for `release` and both modes. This fixture uses the public
React and JSX entry points without a renderer. It compares seven
shapes in production and adds a dynamic `jsxDEV` case in development.
It checks the singleton array directly and the spread-key warning
in development, and requires that warning to be absent in production.
Flipping any brand, enumerable-key or array-shape observation
disables the replay transition.

R-147's historical main run uses the archive named in
[LLP 0325](0325-children-map-replacement.explainer.md#verification-and-completion).
After `pnpm build:react` in that archive, run this command from the
archive root to add the two Node JSX bundles to the existing build.

```sh
(
  if [ "$(uname -s)" = Darwin ]; then
    export RTLA_JAVA="$(command -v java)"
    export PATH="$PWD/scripts/react-build-bin:$PATH"
  fi
  cd .react/source
  RELEASE_CHANNEL=experimental node scripts/rollup/build.js \
    react/jsx-runtime,react/jsx-dev-runtime --type=NODE_DEV,NODE_PROD --unsafe-partial
)
```

The current `pnpm build react` already includes these entries.

<!-- Ruling records -->

## R-147

correspondence, finite verification. ELEMENT AND JSX RECORDS. Everystate exhausted 15
primary, 4 alternate and 3 zero-budget caller states. The primary
checks two draws over seven fixed shapes, and the alternate one draw
over three. The explicit caller covers the JSX spread key and the
explicit null clone ref. The original nine mutant checks and four
additional alternate checks reject their named faults. The pin and
React 19.3.1 pass eight development observations and seven production
observations per build, including the public `jsx`, `jsxs` and, in
development, `jsxDEV` entries. The replay projects only ordinary
key and ref inputs and a single host element. Arbitrary prop descriptors,
special keys, multiple children, invalid element diagnostics and the
server JSX dispatcher have no checked bound here.
