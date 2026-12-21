# Compiler healthcheck project reports

**Type:** Explainer
**Status:** Active
**Systems:** React Compiler healthcheck CLI

## Intent and status

Check the default project glob and two explicit file selections under
the static-tool boundary in [R-148](0000-boundaries.explainer.md#r-148).

## Behaviour

<a id="b1"></a>
### B1: Select files and count outcomes

The project contains a valid App, an Other component calling a Hook
conditionally, a duplicate App under tests, a Next strict-mode setting
and a direct mobx-react dependency. The default scan reports one of one
compiled, strict mode found and mobx-react incompatible. Selecting App.jsx
alone reports one of one without either project flag. Selecting Other.jsx
alone reports zero of zero even though the compiler reports an error.
The denominator therefore cannot certify project eligibility.

TLA tree/l3/compiler-health/CompilerHealth.tla#HealthScan

## Sources

- OBSERVED B1, `Source compiler/packages/react-compiler-healthcheck/src/index.ts:16@bd1b10d8245d`,
  `Source compiler/packages/react-compiler-healthcheck/src/checks/libraryCompat.ts:15@bd1b10d8245d`,
  `Source compiler/packages/react-compiler-healthcheck/src/checks/strictMode.ts:17@bd1b10d8245d`,
  `Source compiler/packages/react-compiler-healthcheck/src/checks/reactCompiler.ts:56@bd1b10d8245d`,
  `Source compiler/packages/react-compiler-healthcheck/src/checks/reactCompiler.ts:99@bd1b10d8245d`,
  `Source compiler/packages/react-compiler-healthcheck/src/checks/reactCompiler.ts:142@bd1b10d8245d`,
  `Source compiler/packages/babel-plugin-react-compiler/src/CompilerError.ts:45@bd1b10d8245d`.

## Invariants

From `start`, `Next` must offer `project`, `selected`, and
`conditional`. Each check pairs the availability of its cases with their
result assertions. The fixture starts with an empty result and chooses
one of these cases once. A completed result admits no further case
selection, even when rerunning would revisit an existing state.

Compare success and total counts, strict-mode presence, incompatible
dependency names and the App markup. Verify the Other component's
diagnostic directly with the built compiler.

## Model

CompilerHealth chooses a CLI invocation. Each runs in a fresh process
and reads the project from disk. The adapter server-renders both
components once with x equal to 7.

## Rulings

The driver records [R-333](#r-333) through [R-334](#r-334) under
Evidence review.

## Verification and completion

The checkout replays require the pinned compiler build.

Run `react-tla check --only CompilerHealth` and
`pnpm exec vitest run tree/l3/compiler-health/compiler-health.test.mjs`.
Five mutants violate `HealthScan`. One counts the duplicate under tests,
three omit a choice of scan (project, conditional or selected), and one
allows another scan after a result. Each source and mode accepts three
traces and rejects three altered traces.

## R-333

Checked bound. CompilerHealth visits four states. The CLI from
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` produces the same report
in both modes. React and React DOM on that build and 19.3.1 produce
the same single-render markup. The conditional Hook violates the
static rule regardless of its first render.

## R-334

REACT-BUG. Other alone raises a Hooks CompileError with
severity Error. The healthcheck's switch still uses older severity
members such as InvalidReact. Its default throws before recording
the failure, and the outer catch ignores it. The CLI loses the
denominator entry in both modes. Keep the discrepancy live alongside
the independent compiler assertion.
