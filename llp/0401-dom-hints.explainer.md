# React DOM resource hints

**Type:** Explainer
**Status:** Active
**Systems:** React DOM public exports and client dispatcher

## Intent and status

A library can issue these six calls outside a render. In the tested DOM
environment the initial dispatcher leaves the head empty. After loading
`react-dom/client`, a call can add a link or script immediately, even
without a root. Observe the return, diagnostic and head after each call.
[LLP 0074](0074-dom-resources.explainer.md) separately describes committed
resource ownership.

## Behaviour

The rules apply to the inputs in [R-201](#r-201). Each ordinary return is
`undefined`. A numeric URL stops at the export. An empty string reaches
the indicated dispatcher method with otherwise valid arguments but adds
nothing. Development diagnoses both. Optional string fields discard numeric
values. For cross-origin requests, `use-credentials` survives, other
tested strings become the empty attribute and an omitted or numeric
value normally gives no attribute. Fonts override that choice. Matching
an existing resource leaves its node and attributes intact. Different
URLs yield separate nodes for each export's basic call. B5 gives the
exception for images with a source set.

<a id="b1"></a>
### B1: Match preconnect by URL and requested credentials

`preconnect` forwards the URL and normalized cross-origin argument to C.
A numeric option warns in development but still dispatches. For one URL,
anonymous and credentialed links can coexist. A call without a cross-origin
string matches either existing link. In the reverse order the explicit
credentialed request adds another link.

TLA tree/l3/dom-hints/DOMHints.tla#Preconnect

<a id="b2"></a>
### B2: Send only the URL for DNS lookup

`prefetchDNS` sends the URL to D. A second argument containing
`crossOrigin` warns in development but contributes no attribute. Repeating
the URL produces one `dns-prefetch` link. A preconnect to the same URL
adds its own link. A second argument of `null` has the mode-dependent
outcome in [R-202](#r-202).

TLA tree/l3/dom-hints/DOMHints.tla#PrefetchDNS

<a id="b3"></a>
### B3: Initialize a stylesheet or classic script once

`preinit` selects S for `as: 'style'` and X for `as: 'script'`. Missing
options and `as: 'font'` stop at the export. Both supported kinds accept
cross-origin, integrity and fetch priority. Only the script accepts a nonce
and gets `async`. The stylesheet gets `data-precedence` from the supplied
string or `default`. One URL can name both a stylesheet and a script.

A matching preload can supply missing cross-origin and referrer policy.
A script also inherits missing integrity. Neither inherits nonce or fetch
priority. The preload link remains present.

TLA tree/l3/dom-hints/DOMHints.tla#Preinit

<a id="b4"></a>
### B4: Share the script key with module initialization

`preinitModule` selects M with omitted options or `as: 'script'` and
rejects `as: 'worker'`. The result is an async script of type `module`,
with the same optional script fields and preload inheritance as B3.
Initializing a classic script and a module at the same URL keeps only
the first script in either order.

TLA tree/l3/dom-hints/DOMHints.tla#PreinitModule

<a id="b5"></a>
### B5: Key a preload by its destination

`preload` needs an options object with string `as` to reach L. An empty
`as` reaches L but adds no link. The link carries the destination and
accepts cross-origin, integrity, nonce, fetch priority, type, referrer
policy, media, image source set and image sizes. Font preloads force
anonymous credentials. An image with a source set omits `href`. Equal
sets and sizes collapse across URLs, while different sizes survive.

Style and script preloads share keys with other preloads for the same
kind and URL. An installed stylesheet or script also suppresses its
matching preload. B3 and B4 describe the opposite order.

TLA tree/l3/dom-hints/DOMHints.tla#Preload

<a id="b6"></a>
### B6: Default a module preload to script

`preloadModule` selects m. Omitted, explicit script and numeric destinations
all produce a `modulepreload` link without an `as` attribute. A numeric
destination warns in development. Worker and font retain their destination.
The option set is cross-origin, integrity, nonce and fetch priority. Fonts
force anonymous credentials. Script and worker share the script preload
key with B5. An installed script suppresses either. A module font preload
has a separate key.

TLA tree/l3/dom-hints/DOMHints.tla#PreloadModule

## Sources

- OBSERVED B1–B6, `Source packages/react-dom/src/shared/ReactDOMFloat.js:24@bd1b10d8245d` and `Source packages/react-dom/src/ReactDOMSharedInternals.js:34@bd1b10d8245d`.
- OBSERVED B1 and B3–B6, `Source packages/react-dom-bindings/src/shared/crossOriginStrings.js:12@bd1b10d8245d`.
- OBSERVED B1–B6, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5243@bd1b10d8245d`.
- OBSERVED B3 and B4, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6130@bd1b10d8245d`.

## Invariants

Each property checks dispatch, diagnostic outcome and newly installed
node for its own export. Each export is available at both steps. The
second call sees the first insertion, including its resource kind and
attributes.

## Model

`DOMHints` starts with no matching resources. `Calls` fixes the URL,
destination, cross-origin and options combinations. Each step computes
the method and diagnostic, matches the prior node and applies preload
inheritance on insertion. The model records each insertion separately.
The shared driver check in `Preconnect` requires each shape at both
positions. A separate inventory grouped by option layout checks all five fields of each of the 52 shapes. Every successor advances once, keeps its build mode and
records the actual preceding node, including when no link was inserted.
The host check also compares the identity and markup of all earlier nodes.
Head ordering, browser fetching, server dispatch, FB forks, multiple
documents and longer histories are outside this projection.

## Rulings

[R-201](#r-201) bounds the contract. [R-202](#r-202) covers the unsupported
DNS call and [R-203](#r-203) covers diagnostics.

## Verification and completion

Run `react-tla check --only DOMHints` and
`pnpm exec vitest run tree/l3/dom-hints/conformance.test.mjs`.
The public checks use jsdom and the unmodified exports in development
and production at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and
React 19.3.1. After those checks, a separate pin-only probe records
method selection and verifies the argument list, including omitted
fields and calls that cannot insert. Release observations end at the
public boundary.

## R-201

Checked bound. Two calls expose first use, duplicate,
cross-method suppression and preload inheritance in both orders.
The checker exhausts every ordered pair of 52 shapes in both modes,
5,514 states generated and 2,914 distinct. This gives finite credit
without a cutoff for further calls. All fourteen mutants fail their named
properties. Each of the four runtime processes checks six default
dispatcher calls and replays 48 independent pairs covering all 52
shapes. Separate URLs and image sets isolate the pairs. Seven changed
traces per process fail conformance, one duplicate insertion per export
and one changed DNS outcome. Both builds agree within each mode.

## R-202

Evidence review UNDOCUMENTED. The minimal call `prefetchDNS('x', null)` in development
throws a TypeError before dispatch because the diagnostic reads
`hasOwnProperty` on null. Production ignores the extra argument and
inserts a DNS link. Both targets reproduce the split with an initially
unused URL. The second argument is unsupported. Callers should pass
only the URL. The model preserves the throw and its empty head delta.

## R-203

Evidence review INTENDED. On both builds development reports one console error for
the tested empty or numeric URLs, numeric preconnect cross-origin,
extra DNS options object, missing or unsupported preinit options,
worker module initialization, missing preload options and invalid
preload destinations. Production omits those diagnostics. The explicit
development guards in the export leave the same DOM observations for
these calls. R-202 treats the throwing diagnostic separately.
