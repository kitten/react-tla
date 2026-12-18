# HTML-only rendering through React Markup

**Type:** Explainer
**Status:** Active
**Systems:** React Markup client and react-server entries

## Intent and status

Check `experimental_renderToHTML` through the ordinary and server
conditions, including errors that cross the Flight and Fizz boundary.
The fixtures compare `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
and React 19.3.1 in development and production.

## Behaviour

<a id="b1"></a>
### B1: Reject interactive host props

A non-null object ref or a function-valued click handler rejects
the HTML Promise. The ordinary entry diagnoses the unsupported markup
prop. Under `react-server`, Flight diagnoses the server component ref
or event handler. In each case `onError` receives the rejection object
once.

TLA tree/l4/fizz-platforms/Markup.tla#HTMLOnly

<a id="b2"></a>
### B2: Wait for complete static output and forward the original failure

With prefix `y-` the root label has tree ID `_y-R_0_` in the ordinary
entry and server ID `_y-S_1_` through Flight. Both join text and escape
the ampersand. A suspended child holds the Promise open. Resolution
delivers only `<div>ok</div>`, without the fallback or markers. An
uncaught component throw calls `onError` once and rejects with that
same original object.

TLA tree/l4/fizz-platforms/Markup.tla#MarkupDelivery

## Sources

- OBSERVED B1, `Source packages/react-markup/src/ReactFizzConfigMarkup.js:124@bd1b10d8245d`, `Source packages/react-server/src/ReactFlightServer.js:2944@bd1b10d8245d`, `Source packages/react-server/src/ReactFlightServer.js:5361@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-markup/src/ReactMarkupClient.js:34@bd1b10d8245d`, `Source packages/react-markup/src/ReactMarkupClient.js:60@bd1b10d8245d`, `Source packages/react-markup/src/ReactMarkupServer.js:81@bd1b10d8245d`, `Source packages/react-markup/src/ReactMarkupServer.js:164@bd1b10d8245d`, `Source packages/react-markup/src/ReactMarkupServer.js:229@bd1b10d8245d`.

## Invariants

HTMLOnly fixes the rejecting layer and reporting bit. MarkupDelivery
fixes the identifier kind, pending and complete outputs and failure
identity. The host checks the full strings and object identity.

## Model

Markup crosses two conditions with availability. At the pin the runner
samples after one immediate turn while a child waits, then settles its
only Promise. A label, that boundary and three independent failures
exercise the two entries. No general liveness or tag grammar follows.

## Rulings

R-279 bounds the fixture. R-280 records release availability.

## Verification and completion

Run `pnpm check --only Markup`. After
`pnpm build react`, `pnpm build flight`, `pnpm build fizz` and
`pnpm build fizz-platforms`, run `pnpm exec vitest run tree/l4/fizz-platforms/platforms.test.mjs -t 'markup'`.
Both markup profiles use Node and the current platform build.

<!-- Ruling records -->

## R-279

Q69 checked bound under Q4. Markup reached 18 distinct states.
Accepting a server ref and swallowing a throw each fail the corresponding
property. Each mode accepts two traces per source and rejects four
altered pin traces and two altered release traces.

## R-280

INTENDED under Q4, driver ruling on B1 and B2. React 19.3.1
has no matching React Markup package in the harness and exposes no
`experimental_renderToHTML` on React or React DOM under either condition.
The release branch checks absence and element construction. In the
ordinary condition it also checks the escaped static text via
renderToStaticMarkup. Only the pin exercises React Markup.
