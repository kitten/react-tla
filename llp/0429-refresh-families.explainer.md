# Refresh registration, signatures and mounted state

**Type:** Explainer
**Status:** Active
**Systems:** React Refresh runtime and Babel transform

## Intent and status

Relate Refresh's family decision to a stateful mounted component after
two transformed edits.
The fixtures compare `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
and React 19.3.1 in development and production.

## Behaviour

<a id="b1"></a>
### B1: Classify edits within a registered family

Registering an existing type under another ID creates no second family.
Registering a new type under the original ID associates both types with
the same family. Its current type changes on `performReactRefresh`.
In development a function with the same signature enters the updated
set. A changed hook key, forced reset, changed nested hook signature,
class edit, function to memo change, forwardRef to memo change or
addition of a custom memo comparator puts the family in the stale set.
A second refresh without registrations returns null.

TLA tree/l0/package-helpers/RefreshFamilies.tla#FamilyPolicy

<a id="b2"></a>
### B2: Preserve a mounted value through a compatible transformed edit

The Babel transform registers Counter once per compilation under the
same ID. Change its state from 0 to 7. A label-only edit updates the
mounted text from A7 to B7. Adding a ref hook changes the signature,
marks the family stale and remounts the counter with text C0.

TLA tree/l0/package-helpers/RefreshFamilies.tla#TransformState

<a id="b3"></a>
### B3: Reject production loading and transformation

In production the runtime rejects import, and the Babel plugin with
default options rejects transformation in the production environment.

TLA tree/l0/package-helpers/RefreshFamilies.tla#DevelopmentOnly

## Sources

- OBSERVED B1, `Source packages/react-refresh/src/ReactFreshRuntime.js:78@bd1b10d8245d`, `Source packages/react-refresh/src/ReactFreshRuntime.js:121@bd1b10d8245d`, `Source packages/react-refresh/src/ReactFreshRuntime.js:145@bd1b10d8245d`, `Source packages/react-refresh/src/ReactFreshRuntime.js:209@bd1b10d8245d`, `Source packages/react-refresh/src/ReactFreshRuntime.js:324@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-refresh/src/ReactFreshBabelPlugin.js:29@bd1b10d8245d`, `Source packages/react-refresh/src/ReactFreshRuntime.js:437@bd1b10d8245d`, `Source packages/react-refresh/src/ReactFreshRuntime.js:630@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react-refresh/src/ReactFreshRuntime.js:37@bd1b10d8245d`, `Source packages/react-refresh/src/ReactFreshBabelPlugin.js:14@bd1b10d8245d`.

## Invariants

FamilyPolicy fixes the current type and exclusive update decision.
TransformState additionally checks the rendered text of the existing
root. DevelopmentOnly requires both guards in the host probe.

## Model

RefreshFamilies uses eight direct edit pairs, three transformed versions
and one production control.
Runtime grading requires all nine distinct development programs and the
separate production rejection. Each trace retains the chosen edit. The transformed component has no
refresh decision on first mount. Both later edits must be available in
order, with the decision checked at the step that produced it. The transform runs with the checkout's
Babel core on a plain function component. The fixture injects the real
runtime hook before loading React DOM and renders through a single
jsdom root. It covers the runtime and generated callbacks independently
of a bundler or module replacement server. The release uses
`react-refresh@0.19.0`.

## Rulings

R-304 bounds the cases. R-305 records the production guards.

## Verification and completion

Run `react-tla check --only RefreshFamilies`. In the source checkout run
`pnpm exec vitest run tree/l0/package-helpers/helpers.test.mjs -t 'refresh all'`. The pin tests require
the current helpers build. Refresh also needs Babel from the checkout.

<!-- Ruling records -->

## R-304

Checked bound. RefreshFamilies reached 22 distinct states.
Keeping a changed custom hook, preserving state for an added hook and
allowing production registration fail their properties. Per source,
nine development traces and one production trace pass. Each rejects
one changed decision.

## R-305

INTENDED, evidence for B3. The runtime explicitly rejects
production use and the transform checks Babel's environment. The
production traces assert both diagnostics. They make no claim about
development edit behavior in a production runtime.
