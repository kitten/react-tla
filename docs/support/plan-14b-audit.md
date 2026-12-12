# Plan 14b package and bound audit

React pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`, starting from
react-tla `931e6c85ac3670b851a3e6a213e3704104002890`.

- [ ] Map both pinned package workspaces and their declared and build entry points.
- [ ] Close or rule the remaining runtime and package surfaces.
- [ ] Revisit R-103–R-107 and Row 70 with the existing controls.
- [ ] Review proof prose, enumeration and speculative lifts under Q68.
- [ ] Verify coverage and bound evidence and land the independently reviewed commit.

## Scope and source reading

The inventory reads the pinned Git object. The root and compiler
manifests both declare `packages/*` within their respective
workspaces. That gives 40 packages under `packages/` and nine under
`compiler/packages/`. Package manifests hold public export conditions,
wildcards, binaries, module targets and published files. Rollup declares
83 distinct React workspace entry names. Private sources and npm
wrappers remain visible in the inventory. Fixture apps, test manifests
embedded inside packages, and standalone build scripts are outside these
two package workspaces.

The Plan 11 core map and Plan 14a renderer map establish the baseline
for public names. The Plan 12 bound table and Q68 sweep distinguish
positive profiles, expected counterexamples, trace templates and
prose-only evidence. On Flight, R-100 and R-103–R-107 name the remaining
public correspondence gaps. Plan 12's dispositions preserve them.
Plan 14b re-evaluates those gaps separately from the check counts.

The source review starts with `react/src/jsx/ReactJSXElement.js` and
`ReactJSX.js` for the public element construction seams that remained
open under R-122. Next, the selector-local reuse logic is in
`use-sync-external-store/src/useSyncExternalStoreWithSelector.js`.
The coverage map accounts for the remaining runtime, renderer,
compiler, tooling and transport families before the final bounds pass.
