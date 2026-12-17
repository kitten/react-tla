# FB DOM lookup, event handles and priority scopes

**Type:** Explainer
**Status:** Active
**Systems:** React DOM classic and modern FB client entries

## Intent and status

Check the private client methods on the builds that expose them and
compare the ordinary clients at [R-252](#r-252). This narrows the
lookup gap in [R-138](0073-dom-mutation-host.explainer.md#r-138)
and the event and priority gaps in [R-139](0070-host-config-contracts.explainer.md#r-139).

## Behaviour

<a id="b1"></a>
### B1: Resolve the current node through the classic entry

`findDOMNode` returns null for null, preserves an element and maps
a mounted class to its span. It returns null after the class renders
nothing. Removal and an invalid object throw distinct errors.
Development logs one render warning for repeated render calls and one
strict warning for the mounted lookup. Production logs neither.

TLA tree/l3/fb-client/FBClient.tla#FindDOMNode

<a id="b2"></a>
### B2: Register and dispose independent event handles

Both FB entries expose `unstable_createEventHandle`. A keydown on the
mounted button calls capture, the two bubble handles in registration
order, the React prop and the window handle. Calling the first bubble
disposer twice removes that listener only. Removing the other handles
leaves just the prop. An unknown event, invalid callback and invalid
target each throw.

TLA tree/l3/fb-client/FBClient.tla#EventHandles

<a id="b3"></a>
### B3: Restore nested priority scopes through a throw

On each FB entry, use `unstable_runWithPriority` at idle priority
for A and C. Inside that scope queue B at discrete priority and throw.
The outer callback catches that same error, appends C and returns its
token. Queue D outside both scopes. A synchronous flush displays BD.
The scheduled work restores submission order ABCD. The two delayed
letters distinguish restoration at the inner throw from a leaked
discrete priority. D distinguishes restoration at the outer return
from a leaked idle priority.

TLA tree/l3/fb-client/FBClient.tla#PriorityScope

## Sources

- OBSERVED B1, `Source packages/react-dom/src/client/ReactDOMRootFB.js:140@bd1b10d8245d`
  and `Source packages/react-dom/src/ReactDOMFB.js:46@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-dom-bindings/src/client/ReactDOMEventHandle.js:83@bd1b10d8245d`,
  `Source packages/react-dom-bindings/src/events/DOMPluginEventSystem.js:745@bd1b10d8245d`
  and `Source packages/shared/forks/ReactFeatureFlags.www.js:81@bd1b10d8245d`.
- OBSERVED B2 and B3, `Source packages/react-dom/src/ReactDOMFB.js:27@bd1b10d8245d`,
  `Source packages/react-dom/src/ReactDOMFB.modern.js:17@bd1b10d8245d`
  and `Source packages/react-dom-bindings/src/client/ReactDOMUpdatePriority.js:47@bd1b10d8245d`.

## Invariants

FBClient compares exported functions, lookup identity and diagnostics,
event delivery order and the published text across a flush and drain.

## Model

The adapter bundles each FB entry and its DOM and reconciler dependencies
from the checked pin with Flow types stripped. It selects the DOM host,
FB shared internals and www flags, using the dynamic test variant false
and the experimental switch for modern only. The injected error dialog
declines logging. The renderer runs in jsdom with the pinned React and
Scheduler. The package controls use the normal DOM client and React.

## Rulings

The driver records R-251 and R-252 under [Q4](0003-sources-and-rulings.explainer.md#q4).

## Verification and completion

Run `pnpm check --only FBClient` and
`pnpm exec vitest run tree/l3/fb-client/client.test.mjs`.
Three mutants repeat a warning, retain a disposed listener and leak the
inner priority. Each fails its named property. In each mode the pin
accepts three traces and rejects nine changes. React 19.3.1 accepts
one trace and rejects three changes.

## R-251

Q69 checked bound. FBClient exhausts 48 states for three interfaces
in two modes, one strict class, three keydown dispatches and one nested
priority sequence. Credit covers the stated source flags and jsdom
fixture. Native browser integration, production FB deployments and other
dynamic flag combinations remain outside this profile.

## R-252

Observation boundary. B1–B3, `FindDOMNode`, `EventHandles` and
`PriorityScope`. At `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`,
only classic exports the lookup and both FB entries export the other
two functions. Neither the ordinary pinned client nor React DOM 19.3.1
exports these names in either mode. Both package controls use refs, a
keydown prop and a synchronous flush around B between ordinary A and C.
They display AB then ABC. The modern lookup control uses refs as well.
