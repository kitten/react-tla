# jest-react 0.18.0 imports a missing internal test utility

Local draft for owner review. Unfiled under Q23.

With the published jest-react 0.18.0, react-test-renderer 19.3.1 and React
19.3.1 under pnpm's isolated linker, run `require('jest-react')` in Node
in both development and production. No renderer or Jest global is needed
to reach the import. The package should export its matcher. Both bundles
throw MODULE_NOT_FOUND for `internal-test-utils/consoleMock` before any test
runs. The private module appears in neither dependencies nor peers.

At bd1b10d8245dafb4aa78bd459ea546464fd0faa0 the import is in
`packages/jest-react/src/JestReact.js`. Supplying only that dependency
from the source checkout lets the same published matcher compare real
test renderer output with the expected JSX using Jest expect. A packaged
matcher could avoid the repository-only console assertion or include
its required support. See [R-291](../../llp/0426-test-output.explainer.md#r-291).
