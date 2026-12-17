# Fragment lifetime and browser layout

**Type:** Explainer
**Status:** Active
**Systems:** React DOM Fragment refs, Activity and Chromium

## Intent and status

Extend [LLP 0324](0324-dom-fragment-listeners.explainer.md) to an
actual browser with a portal, a visibility change and a live listener
at full unmount. A library can use the following outcomes for this
specific layout and operation order.

## Behaviour

<a id="b1"></a>
### B1: Deliver only to live visible Fragment children

Mount a Fragment with button a, an Activity containing b, and button p
in a portal. Focus selects a, last focus selects p and blur returns focus
to the body. A normal listener and a listener with an AbortSignal each
receive three direct events. Abort the signal, hide b and add c.
The normal listener now receives events on a, p and c. Revealing restores
delivery to b. The aborted listener never fires again. The Fragment ref
holds its original instance throughout these changes.

Unmount without removing the normal listener. The ref clears. Direct
events dispatched on all four retained buttons produce no callbacks.

TLA tree/l3/browser-host/FragmentBrowser.tla#FragmentLifetime

<a id="b2"></a>
### B2: Measure visible boxes and observe the binding changes

At an 800 by 600 viewport the Fragment's client rect widths in CSS pixels
are 80, 90 and 100 in tree order, including the portal. Hiding b removes
its box and adding c supplies another width of 100. Reveal restores the
90-pixel box. A ResizeObserver attached with `observeUsing` reports
a, b and p initially, c on insertion and b on reveal. After
`unobserveUsing`, widening a to 110 changes its measured width with
no further observer report. Each sample waits for a later animation frame
timestamp. After the first callback, up to four further callbacks can
supply it. A backwards timestamp or no advance fails the check. Every retained button measures zero
height after unmount.

TLA tree/l3/browser-host/FragmentBrowser.tla#BrowserLayout

## Sources

- OBSERVED B1, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:3046@bd1b10d8245d`, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:3287@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberFragmentInstance.js:62@bd1b10d8245d`.
- OBSERVED B1 and B2, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:3924@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberCommitWork.js:3066@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberCommitWork.js:3277@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:3372@bd1b10d8245d` and `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:3543@bd1b10d8245d`.

## Invariants

B1 checks delivery IDs, abort count, ref identity and focus order. B2
checks the observed target set, visibility vector, measured widths and
frame advancement.

## Model

`FragmentBrowser` projects one word through five samples. Dispatch uses
fresh non-bubbling events and saved node identities. Visibility comes
from the browser's bounding boxes. A distinct target set accumulates
between samples. The model has no bound on elapsed milliseconds, no
claim of delivery in a background tab and no claim for other engines
or other observer types.

## Rulings

[R-256](#r-256) gives the browser profile. The event plugin and
hydration checks are separate from this direct native listener.

## Verification and completion

The workspace replay is `pnpm exec vitest run tree/l3/browser-host/browser.test.mjs -t fragment`.

Run `pnpm check --only FragmentBrowser` and
`pnpm exec node tree/l3/browser-host/fragment.mjs` after building React.
The browser scripts use esbuild and Playwright from the React checkout.
Set `REACT_TLA_CHROMIUM` to a local headless Chromium executable or
provide Playwright's default Chromium. They bundle each target from its
resolved files and check the selected development or production inputs.

## R-256

Q69 checked bound under Q4. Six distinct states cover the initial state
and all five samples. Four mutants fail. Headless Chromium 147.0.7727.15
accepted one trace per development and production build of
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1.
Each rejected four changes covering a detached listener, a delivery
after abort, an observer report after removal and no frame advancement.
Chromium can supply the same timestamp to consecutive callbacks during
mount. A repeated timestamp alone gives no evidence of advancement. The hide and reveal
pair separates temporary loss from full deletion. There is no cutoff
for more children or later frames.
