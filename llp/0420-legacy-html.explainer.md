# Synchronous React DOM server HTML

**Type:** Explainer
**Status:** Active
**Systems:** React DOM legacy Node and browser serializers

## Intent and status

Compare the two synchronous renderers on the same trees, including
a boundary whose primary content never becomes ready.
The fixtures compare `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
and React 19.3.1 in development and production.

## Behaviour

<a id="b1"></a>
### B1: Emit static text and the available content

With `identifierPrefix` set to `q-`, `renderToStaticMarkup` gives the
root label ID `_q-R_0_`, escapes the ampersand and joins the adjacent
text nodes. A ready boundary contributes its child. A suspended boundary
contributes its fallback. Both omit boundary markers and templates.
An uncaught root error escapes by identity.

TLA tree/l4/fizz-platforms/LegacyHTML.tla#StaticOnly

<a id="b2"></a>
### B2: Keep text separators and mark the fallback

With the same prefix, `renderToString` keeps the ID and escaping and
inserts a comment between adjacent text nodes. A ready boundary carries
completion comments. A suspended one immediately carries the fallback,
a client handoff marker and a template. Development adds the diagnostic
about Suspense support. Production leaves the template empty. A root
throw escapes by identity.

TLA tree/l4/fizz-platforms/LegacyHTML.tla#StringFallback

## Sources

- OBSERVED B1, `Source packages/react-dom/src/server/ReactDOMLegacyServerNode.js:30@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMLegacyServerBrowser.js:30@bd1b10d8245d`, `Source packages/react-dom-bindings/src/server/ReactFizzConfigDOMLegacy.js:219@bd1b10d8245d`, `Source packages/react-dom-bindings/src/server/ReactFizzConfigDOMLegacy.js:271@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-dom/src/server/ReactDOMLegacyServerNode.js:18@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMLegacyServerBrowser.js:18@bd1b10d8245d`, `Source packages/react-dom/src/server/ReactDOMLegacyServerImpl.js:82@bd1b10d8245d`, `Source packages/react-dom-bindings/src/server/ReactFizzConfigDOMLegacy.js:287@bd1b10d8245d`.
- OBSERVED B1 and B2, `Source packages/react-dom/npm/server.bun.js:17@bd1b10d8245d`, `Source packages/react-dom/npm/server.edge.js:14@bd1b10d8245d`.

## Invariants

StaticOnly and StringFallback fix the text projection, boundary output,
diagnostic presence and throw for each call. The host checks the entire
HTML string with the diagnostic attributes projected to presence and
the Suspense message.

## Model

LegacyHTML crosses Node, browser, edge and Bun server entries, two
renderers and two modes. Each trace has four independent calls. The
browser and edge entries run under Node, and the Bun entry runs under
Bun. No client hydration or arbitrary tag grammar is assumed.

## Rulings

R-274 bounds this extension of the common server profile.

## Verification and completion

Run `pnpm check --only LegacyHTML`. After
`pnpm build react`, `pnpm build flight`, `pnpm build fizz` and
`pnpm build fizz-platforms`, run `pnpm exec vitest run tree/l4/fizz-platforms/platforms.test.mjs -t 'platform (node|browser|edge|bun)'`.
The suite requires the current pin builds and Bun on PATH.

<!-- Ruling records -->

## R-274

Q69 checked bound under Q4. LegacyHTML reached 80 distinct states.
The static marker and missing development diagnostic mutants fail their
respective invariants. Each source and mode accepts eight traces and
rejects eight altered marker controls.
