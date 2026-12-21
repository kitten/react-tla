# Editor code lenses and MCP compiler calls

**Type:** Explainer
**Status:** Active
**Systems:** React Forgive language server and React MCP server

## Intent and status

Check the editor and tool server workflows over standard I/O under
the static-tool boundary in [R-148](0000-boundaries.explainer.md#r-148).

## Behaviour

<a id="b1"></a>
### B1: Open a JSX document and resolve its lens

The language server advertises full synchronization and lens resolution.
For an exported App function starting at column 15 of the first line,
the lens covers a point at zero-based line 0 and character 15. Its title
is Optimized by React Compiler and the command is todo. Resolving the
lens echoes it and logs compiled code. Require one such output during the
resolution request. An earlier log from opening the document or asking
for lenses cannot satisfy the request. The code renders a span containing
7 at x equal to 7. A watched file change clears the lens.

TLA tree/l3/compiler-tools/CompilerTools.tla#EditorLens

<a id="b2"></a>
### B2: List tools and call compile

The locked MCP server lists compile. Passing the same valid App text
fails with JSON-RPC error -32603. With the server's tool declarations
using the SDK's validator, the call succeeds without an error flag and
returns compiler-runtime code that renders the same span. Each compatibility
call returns one text item because these inputs request no intermediate
passes and the diagnostic case has one finding. A conditional Hook yields a textual bailout
without an error flag. An incomplete function returns an error flag
and SyntaxError text.

TLA tree/l3/compiler-tools/CompilerTools.tla#CompileTransport

## Sources

- OBSERVED B1, `Source compiler/packages/react-forgive/server/src/index.ts:40@bd1b10d8245d`,
  `Source compiler/packages/react-forgive/server/src/index.ts:68@bd1b10d8245d`,
  `Source compiler/packages/react-forgive/server/src/index.ts:90@bd1b10d8245d`,
  `Source compiler/packages/react-forgive/server/src/index.ts:98@bd1b10d8245d`,
  `Source compiler/packages/react-forgive/server/src/compiler/compat.ts:25@bd1b10d8245d`.
- OBSERVED B2, `Source compiler/packages/react-mcp-server/src/index.ts:10@bd1b10d8245d`,
  `Source compiler/packages/react-mcp-server/src/index.ts:80@bd1b10d8245d`,
  `Source compiler/packages/react-mcp-server/src/index.ts:264@bd1b10d8245d`,
  `Source compiler/packages/react-mcp-server/src/index.ts:488@bd1b10d8245d`.

## Invariants

From `start`, `Next` must offer `lenses`, `locked`, and `aligned`. Each
check pairs the availability of its cases with their result assertions. The fixture starts with an empty result and chooses
one of these cases once. A completed result admits no further case
selection, even when rerunning would revisit an existing state.

Compare the lens range, command, reset and rendered markup. Distinguish
a transport error, compiled code, a diagnostic and a syntax failure.

## Model

CompilerTools chooses an editor session, a locked MCP call or a
compatibility control. The client waits for the completed lens before
resolution. The servers run in isolated processes. Only the compile
tool is called.

## Rulings

The driver records [R-335](#r-335) through [R-338](#r-338) under
Evidence review.

## Verification and completion

The checkout replays require the pinned compiler build.

Run `react-tla check --only CompilerTools` and
`pnpm exec vitest run tree/l3/compiler-tools/compiler-tools.test.mjs`.
Mutants retain a stale lens and lose the compiler bailout.
Each violates its named property. Each source and mode accepts three traces
and rejects three altered traces.

## R-335

Checked bound. CompilerTools visits four states. Both modes use
the servers built at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`.
The generated modules render identically on that React build and
19.3.1. The bound excludes concurrent documents, VS Code UI actions,
external queries and runtime performance measurement.

## R-336

REACT-BUG. A valid compile request fails before the handler.
The server declares Zod 4 arguments while the locked SDK 1.9.0 uses
its nested Zod 3.24.3 object validator. Its call to keyValidator._parse
fails. Retain the original failure in both modes. The separate control
changes only the server entry's schema import in memory. Compiler
schemas and both transports remain intact.

## R-337

Observation boundary. Externalizing Prettier as a CommonJS dependency
in a separate TypeScript bundle left its parser plugin undefined.
The package's own server build bundles that plugin. B1 uses the
working package build and the actual editor protocol. A point range
and the placeholder command follow the explicit server implementation.
There is no claim about executing that command.

## R-338

INTENDED. In the compatibility control the MCP handler converts logged
compiler failures to text and caught parser exceptions to error results.
The negative cases follow those separate paths in both modes.
