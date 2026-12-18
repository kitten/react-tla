# React DOM streaming and continuation transports

**Type:** Explainer
**Status:** Active
**Systems:** Fizz Web and pipeable streams

## Intent and status

Observe public transport completion, bootstrap options and continuation
of a postponed boundary across four server entry points.
The fixtures compare `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
and React 19.3.1 in development and production.

## Behaviour

<a id="b1"></a>
### B1: Pipe a prefixed shell with bootstrap options

On Node and Bun, `renderToPipeableStream` announces shell readiness
before all readiness and ends the destination. With prefix `q-` the
preload and modulepreload precede the prefixed label. The inline
bootstrap, external script and module follow, in that order. The hints
and scripts carry nonce `abc`.

TLA tree/l4/fizz-platforms/FizzPlatforms.tla#PipeableOptions

<a id="b2"></a>
### B2: Read the same bootstrap through Web Streams

On Node, Bun, browser and edge, `renderToReadableStream` returns a
ReadableStream with a fulfilling `allReady`. Reading through end yields
the B1 order, identifiers and nonces.

TLA tree/l4/fizz-platforms/FizzPlatforms.tla#ReadableOptions

<a id="b3"></a>
### B3: Resume a postponed boundary into a readable stream

Abort a prerender while a child waits inside Suspense. Its error
callback sees the reason once. The prelude carries the fallback, boundary
`z-B:0` and the timing script. Pass a JSON round trip of `postponed` to
`resume` after making the child ready. In all four entries, `allReady`
fulfills. The complete stream contains the new hidden segment `z-S:0`
with the child and a publication script targeting that boundary with
nonce `xyz`. It omits a second shell.

TLA tree/l4/fizz-platforms/FizzPlatforms.tla#WebResume

<a id="b4"></a>
### B4: Pipe the continuation on Node and Bun

Pair `prerenderToNodeStream` with `resumeToPipeableStream`. Both
entries keep the B3 boundary and segment addresses, child and new
script nonce. Shell readiness precedes all readiness and the piped
destination ends.

TLA tree/l4/fizz-platforms/FizzPlatforms.tla#PipeResume

## Sources

- OBSERVED B1, `Source packages/react-dom/src/server/ReactDOMFizzServerNode.js:144@bd1b10d8245d`, `Source packages/react-dom/src/server/react-dom-server.bun.js:12@bd1b10d8245d`, `Source packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js:398@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-dom/src/server/ReactDOMFizzServerNode.js:220@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMFizzServerBrowser.js:81@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMFizzServerEdge.js:81@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMFizzServerBun.js:69@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react-dom/src/server/ReactDOMFizzStaticBrowser.js:72@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMFizzStaticEdge.js:72@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMFizzStaticNode.js:182@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMFizzServerBrowser.js:170@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMFizzServerEdge.js:170@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMFizzServerNode.js:377@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-dom/src/server/ReactDOMFizzStaticNode.js:121@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMFizzServerNode.js:335@bd1b10d8245d`, `Source packages/react-dom/src/server/react-dom-server.bun.js:13@bd1b10d8245d`.

## Invariants

Each transport property links the prelude and token presence to
the complete output, callback order or fulfillment, nonce and end.
The runner checks tags, attributes and text before projecting them.
It parses the continuation instruction after checking both prefixed
addresses and normalizing them for the shared Fizz parser.

## Model

FizzPlatforms has two Web cases per entry and two additional pipeable
cases for Node and Bun. Bun runs under Bun and uses the Node static
entry for its prelude. The other entries run under Node. One host tree,
one module, one external script, one inline bootstrap and one postponed
boundary suffice to distinguish initial output from continuation. The
profile reads through end and abstracts chunk sizes, host backpressure,
browser execution and other option combinations.

## Rulings

R-275 bounds the transport and options projection.

## Verification and completion

Run `pnpm check --only FizzPlatforms`. After
`pnpm build react`, `pnpm build flight`, `pnpm build fizz` and
`pnpm build fizz-platforms`, choose the matching replay.

- B1, B4 — `pnpm exec vitest run tree/l4/fizz-platforms/platforms.test.mjs -t 'platform (node|bun)'`
- B2, B3 — `pnpm exec vitest run tree/l4/fizz-platforms/platforms.test.mjs -t 'platform (node|browser|edge|bun)'`

The suite requires the current pin builds and Bun on PATH.

<!-- Ruling records -->

## R-275

Q69 checked bound under Q4. FizzPlatforms reached 36 distinct states.
Four mutants remove shell readiness, omit a module hint, lose the
postponed token or reuse a nonce. Each fails its assigned invariant.
Each source and mode accepts twelve traces and rejects twelve nonce
substitutions.
