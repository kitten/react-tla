# ID allocation across dispatchers

**Type:** Explainer
**Status:** Active
**Systems:** React useId, custom renderers, Flight and hook inspection

## Intent and status

Extend [LLP 0319](0319-use-id-hydration.explainer.md) to a render-phase
retry on a non-hydrating root, a Flight request and pinned hook
inspection. The literal strings below describe the checked builds.
Treat application IDs as opaque.

## Behaviour

<a id="b1"></a>
### B1: Keep the pair through render-phase and ordinary updates

On a fresh mutation or persistence renderer with an empty prefix,
two consecutive calls produce `_r_0_` and `_r_1_`. A state update
during the first render repeats both IDs. A subsequent update with
the same key also keeps them. A new key allocates `_r_2_` and
`_r_3_`. Calling useId after the render returns raises an invalid
hook call error.

TLA tree/l3/id-dispatch/IdDispatch.tla#FiberAllocation

<a id="b2"></a>
### B2: Allocate across siblings within a Flight request

Two siblings each call useId twice. With prefix one the four
results in the Node Flight output run from `_oneS_1_` through
`_oneS_4_` in call order. A new request with the same prefix
repeats the sequence. A third with prefix two starts at
`_twoS_1_` and ends at `_twoS_4_`. Independent requests may thus
produce equal strings.

TLA tree/l3/id-dispatch/IdDispatch.tla#FlightAllocation

<a id="b3"></a>
### B3: Inspect the current pair

On the pinned debug dispatcher, inspecting the function without a
fiber gives two Id entries with empty strings. Inspecting the
mounted fiber after the key change gives the second pair from B1.

TLA tree/l3/id-dispatch/IdDispatch.tla#InspectAllocation

## Sources

- OBSERVED B1, `Source packages/react-reconciler/src/ReactFiberHooks.js:3584@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberHooks.js:4029@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-server/src/ReactFlightHooks.js:118@bd1b10d8245d` and `Source packages/react-server/src/ReactFlightServer.js:885@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react-debug-tools/src/ReactDebugHooks.js:553@bd1b10d8245d`.

## Invariants

B1 checks the client pair, allocation count and refusal outside render.
B2 checks the four IDs and fresh count per request. B3 checks both
inspection results with zero new allocations in the model.

## Model

`IdDispatch` selects the host, a three-request sequence, or inspection
of the B1 fixture. The observation projects returned IDs and the
outside-render exception. The allocation count is model state.
Each host starts with a new reconciler instance. Flight uses a fresh
Node process under the react-server condition, an empty manifest and
two synchronous siblings. Only the pin runs the source inspector.
No arbitrary renderer, counter encoding, request interleaving or
cross-request uniqueness is assumed.

## Rulings

[R-318](#r-318) records the checked bound.

## Verification and completion

Run `pnpm check --only IdDispatch` and, after `pnpm build flight`,
`pnpm exec vitest run tree/l3/id-dispatch/conformance.test.mjs`.
The renderer and Flight runs use development and production at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1.

## R-318

Q69 checked bound under Q4. The model exhausts 19 states. All five
mutants fail. Fourteen traces pass and fourteen controls fail after
changing rerender identity, request restart or mounted inspection.
Two calls distinguish occurrence from reuse. Two siblings distinguish
local from request-wide counting. Three requests exercise restart with
equal and distinct prefixes. No larger cutoff follows.
