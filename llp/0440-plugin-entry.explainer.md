# Compiler entry policy and generated cache calls

**Type:** Explainer
**Status:** Active
**Systems:** React Compiler Babel plugin, Rust plugin, native binding and React package

## Intent and status

Check two transforms against the same small input programs and run the
generated components on React. [LLP 0322](0322-compiler-cache.explainer.md)
supplies the cache protocol. The compiler workspace is the one at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` for both React targets.

## Behaviour

<a id="b1"></a>
### B1: Choose a compilation policy and surface invalid Hooks

For a function Card returning the array containing x+1, the default
inference and annotation-only modes leave the unannotated function
alone. The opt-out directive also gives no transformation. The
`use memo` directive or compilation mode `all` yields CompileSuccess.
With `outputMode` set to `lint`, the annotated program reports success
without inserting the cache.

Add a conditional useState before the return. Both plugins log
CompileError. The ordinary threshold leaves the function callable,
while `all_errors` raises the Hooks error and produces no program.
For the ordinary bailout, both `x = 0` and `x = false` return `[1]`
without calling `useState`. A fresh root runs the truthy inputs so the
number of Hooks stays constant across updates on each root.

TLA tree/l0/compiler-tools/PluginEntry.tla#EntryPolicy

<a id="b2"></a>
### B2: Distinguish native parsing from compiler decisions

The Rust Babel plugin sends the program, scope and options through
the native compile binding. Passing an incomplete object as the AST
JSON fails before scope or option handling. Under the deprecated
`noEmit` option the Rust plugin suppresses the generated import for
the annotated input. The JavaScript plugin still emits it. Prefer
the explicit lint mode from B1 when analysis alone is required.

TLA tree/l0/compiler-tools/PluginEntry.tla#NativeBridge

<a id="b3"></a>
### B3: Select the package entry and observe real reuse

The default target emits an import from `react/compiler-runtime`.
Target 18 imports the separate compatibility runtime. Both generated
functions run with the same installed React as the renderer. Inputs
1, 1 and 2 publish arrays containing 2, 2 and 3. Only compiled array
construction reuses the result for the second render. A changed value
produces a fresh array. The JavaScript development transform reserves
three slots including its source check. JavaScript production and both
Rust transforms reserve two.

Under the ordinary and server conditions, the React compiler subpath
loads the mode-specific bundle and exports c. Only the ordinary root
also exposes the compiler runtime object. Calling c outside rendering
fails in both conditions. Importability alone gives no valid Hook
dispatcher. The server JSX controls are in
[LLP 0410 B2](0410-element-inputs.explainer.md#b2).

TLA tree/l0/compiler-tools/PluginEntry.tla#EmittedCache
TLA tree/l0/compiler-tools/RuntimeEntry.tla#PackageCondition

## Sources

- OBSERVED B1, `Source compiler/packages/babel-plugin-react-compiler/src/Entrypoint/Options.ts:103@bd1b10d8245d`, `Source compiler/packages/babel-plugin-react-compiler/src/Entrypoint/Program.ts:471@bd1b10d8245d` and `Source compiler/packages/babel-plugin-react-compiler/src/Entrypoint/Program.ts:705@bd1b10d8245d`.
- OBSERVED B2, `Source compiler/packages/babel-plugin-react-compiler-rust/src/BabelPlugin.ts:47@bd1b10d8245d`, `Source compiler/packages/babel-plugin-react-compiler-rust/src/bridge.ts:124@bd1b10d8245d` and `Source compiler/packages/babel-plugin-react-compiler-rust/native/src/lib.rs:58@bd1b10d8245d`.
- OBSERVED B3, `Source compiler/packages/babel-plugin-react-compiler/src/HIR/Environment.ts:175@bd1b10d8245d`, `Source packages/react/package.json:38@bd1b10d8245d`, `Source packages/react/npm/compiler-runtime.js:10@bd1b10d8245d`, `Source packages/react/src/ReactCompilerRuntime.js:10@bd1b10d8245d` and `Source packages/react/src/ReactHooks.js:212@bd1b10d8245d`.

## Invariants

B1 checks admission, diagnostic kind and thrown errors. B2 checks the
native parse failure and the output split. B3 checks the import,
allocation size, returned values, reference identity and entry routing.

## Model

PluginEntry selects backend and mode and walks eleven inputs. Babel
converts module syntax in a separate pass. The fixture loads each
requested runtime, calls the resulting function inside a rendering
component and reads the committed host props. RuntimeEntry probes each
package condition in a separate process. This is a finite input and
output comparison. It gives no general transform equivalence or
end-to-end result on React 18.

## Rulings

[R-346](#r-346) bounds B1–B3. [R-347](#r-347) covers error controls,
[R-348](#r-348) the emission discrepancy and [R-349](#r-349) option validation.

## Verification and completion

After `pnpm build react` and `pnpm build compiler`, run
`pnpm check --only PluginEntry --only RuntimeEntry`. Choose the matching replay.

- B1, B2 — `pnpm exec vitest run tree/l0/compiler-tools/compiler.test.mjs -t 'compiler plugin'`
- B3 — `pnpm exec vitest run tree/l0/compiler-tools/compiler.test.mjs -t 'compiler (entry|plugin)'`

React 19.3.1 runs in both modes alongside the pin. The plugin
cases require the current compiler stamp. The package entry cases
can run independently.

## R-346

Q69 checked bound under Q4. PluginEntry visits 48 distinct states
and RuntimeEntry visits 12. Five mutants fail. Each source and mode
replays two transforms and two package traces, rejecting one alteration
per trace and an extra conditional Hook call on the falsy control. The two equal inputs followed by a change distinguish
reuse from unconditional retention.

## R-347

INTENDED under Q4. Malformed AST JSON fails native deserialization.
Conditional Hooks fail validation and the configured threshold controls
propagation. Outside render, the client reaches a null dispatcher and
the server lacks the internals containing H. Both throw TypeError.

## R-348

REACT-BUG under Q4. With no outputMode override the deprecated
noEmit option specifies analysis without code generation. The
JavaScript plugin resolves lint mode locally, then tests the original
option when deciding whether to insert the result. The annotated
function gets an import, slots and reuse. The Rust plugin suppresses
them. Explicit lint mode suppresses them in both plugins.

## R-349

UNDOCUMENTED under Q4. Target 30 is rejected by the JavaScript
plugin before rendering. The Rust plugin passes the unannotated
array function through unchanged. This result gives no evidence that
the Rust backend can generate code for that target.
