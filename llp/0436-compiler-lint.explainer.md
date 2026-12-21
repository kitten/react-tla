# ESLint diagnostics on render and Hook code

**Type:** Explainer
**Status:** Active
**Systems:** ESLint React Compiler and ESLint React Hooks

## Intent and status

Compare two recommended rule maps from the same compiler checkout
on four single-line function components. This narrows the static-tool
boundary in [R-148](0000-boundaries.explainer.md#r-148).

## Behaviour

<a id="b1"></a>
### B1: Compiler diagnostic mapping

With eslint-plugin-react-compiler, calling Date.now during render yields
one react-compiler/purity error at column 48. This recommended map emits
nothing for the conditional state call, omitted effect dependency or
corrected sample. Each component renders a span containing 7.

TLA tree/l3/compiler-lint/CompilerLint.tla#CompilerDiagnostic

<a id="b2"></a>
### B2: Hooks and integrated compiler rules

Under eslint-plugin-react-hooks the conditional state call gets a
rules-of-hooks error at column 43. The empty effect dependency list
gets an exhaustive-deps warning at column 74 for reading x. The same
clock call gets a react-hooks/purity error at column 48. Unconditional
state and a dependency list containing x receive no diagnostic.

TLA tree/l3/compiler-lint/CompilerLint.tla#HookDiagnostics

## Sources

- OBSERVED B1, `Source compiler/packages/eslint-plugin-react-compiler/src/index.ts:19@bd1b10d8245d`,
  `Source compiler/packages/eslint-plugin-react-compiler/src/rules/ReactCompilerRule.ts:200@bd1b10d8245d`,
  `Source compiler/packages/eslint-plugin-react-compiler/src/rules/ReactCompilerRule.ts:236@bd1b10d8245d`.
- OBSERVED B2, `Source packages/eslint-plugin-react-hooks/src/index.ts:43@bd1b10d8245d`,
  `Source packages/eslint-plugin-react-hooks/src/rules/RulesOfHooks.ts:658@bd1b10d8245d`,
  `Source packages/eslint-plugin-react-hooks/src/rules/ExhaustiveDeps.ts:122@bd1b10d8245d`,
  `Source packages/eslint-plugin-react-hooks/src/shared/ReactCompiler.ts:199@bd1b10d8245d`.

## Invariants

From `start`, `Next` must offer `react-compiler` and `react-hooks`. Each
check pairs the availability of its cases with their result assertions. The fixture starts with an empty result and chooses
one of these cases once. A completed result admits no further case
selection, even when rerunning would revisit an existing state.

Compare ordered rule ID, numeric severity and column triples for App.jsx.
The adapter checks every server-rendered result at x equal to 7.

## Model

CompilerLint chooses one configuration. ESLint registers the plugin's
exported rules and applies its recommended rule settings. Both packages
run from TypeScript in the checkout, using the pinned shared flags.

## Rulings

The driver records [R-331](#r-331) through [R-332](#r-332) under
Evidence review.

## Verification and completion

The checkout replays require the pinned compiler build.

Run `react-tla check --only CompilerLint` and
`pnpm exec vitest run tree/l3/compiler-lint/compiler-lint.test.mjs`.
Mutants downgrade the compiler diagnostic and omit the dependency warning.
Each violates its named property. Each source and mode accepts two traces
and rejects two altered traces.

## R-331

Checked bound. CompilerLint visits three states for four inputs
per plugin. The pinned tools at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` drive both replays.
React and React DOM from that build and 19.3.1 agree on the server
output in development and production. This checks one render per
sample and makes no claim of safety across updates.

## R-332

INTENDED. The hooks package adds two hand-written rules to its compiler
rules. Only those extra rules report the conditional call and missing
dependency here. Their configured severities differ. The shared purity
diagnostic remains an error with each package's own rule prefix.
