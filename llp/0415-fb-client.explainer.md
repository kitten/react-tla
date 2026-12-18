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

<a id="b4"></a>
### B4: Select synchronous work per root

Mount two independent roots with empty text. Each can queue a default
append D or no work. The two FB entries also allow continuous C, idle I
and the pairs ID, DI, IC and CI. In one `flushSync` callback append S
to neither root, the first, the second or both. Before that call both
roots are still empty.

At return, each root with S displays its earlier default or continuous
letter, if present, followed by S. Idle letters remain pending. A root
without S stays empty even when its neighbor displays S. After the
scheduler drains, each root displays all its own letters in submission
order. For example, ID followed by S displays DS then IDS, while a
neighbor with D alone displays nothing then D.

TLA tree/l3/fb-client/RootFlush.tla#LocalFlush

## Sources

- OBSERVED B1, `Source packages/react-dom/src/client/ReactDOMRootFB.js:140@bd1b10d8245d`
  and `Source packages/react-dom/src/ReactDOMFB.js:46@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-dom-bindings/src/client/ReactDOMEventHandle.js:83@bd1b10d8245d`,
  `Source packages/react-dom-bindings/src/events/DOMPluginEventSystem.js:745@bd1b10d8245d`
  and `Source packages/shared/forks/ReactFeatureFlags.www.js:81@bd1b10d8245d`.
- OBSERVED B2 and B3, `Source packages/react-dom/src/ReactDOMFB.js:27@bd1b10d8245d`,
  `Source packages/react-dom/src/ReactDOMFB.modern.js:17@bd1b10d8245d`
  and `Source packages/react-dom-bindings/src/client/ReactDOMUpdatePriority.js:47@bd1b10d8245d`.

- OBSERVED B4, `Source packages/react-dom/src/shared/ReactDOMFlushSync.js:18@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberLane.js:53@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberLane.js:177@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:197@bd1b10d8245d`.

## Invariants

FBClient compares exported functions, lookup identity and diagnostics,
event delivery order and the published text across a flush and drain.
RootFlush filters the queued letters on each selected root. LocalFlush
compares that result with a separate table of expected publications
and checks both final words against the submitted queues.

## Model

The adapter bundles each FB entry and its DOM and reconciler dependencies
from the checked pin with Flow types stripped. It selects the DOM host,
FB shared internals and www flags, using the dynamic test variant false
and the experimental switch for modern only. The injected error dialog
declines logging. The renderer runs in jsdom with the pinned React and
Scheduler. The package controls use the normal DOM client and React.

RootFlush uses a freshly keyed component per schedule on each root.
The driver reads both DOM strings before the call, at return and after
allowing up to 100 immediate turns for the queued letters to appear.
It does not infer a total order between commits on different roots.

## Rulings

The driver records R-251 and R-252 under [Q4](0003-sources-and-rulings.explainer.md#q4).

## Verification and completion

Run `pnpm check --only FBClient --only RootFlush` and
`pnpm exec vitest run tree/l3/fb-client/client.test.mjs`.
Three mutants repeat a warning, retain a disposed listener and leak the
inner priority. Each fails its named property. In each mode the pin
accepts three traces and rejects nine changes. React 19.3.1 accepts
one trace and rejects three changes.

## R-251

Q69 checked bound. FBClient exhausts 48 states for three interfaces
in two modes, one strict class, three keydown dispatches and one nested
priority sequence. RootFlush adds 1,584 states. Each mode on the pin
accepts all 528 additional traces and rejects 15 alterations. React
19.3.1 accepts the 16 ordinary schedules and rejects three changes
per mode. Four more mutants flush the neighbor, drop earlier non-idle
work, include idle work or append it after S on rebase. Each violates
LocalFlush. Credit covers the stated source flags and jsdom
fixture. Native browser integration, production FB deployments and other
dynamic flag combinations remain outside this profile.

## R-252

Observation boundary. B1–B4, `FindDOMNode`, `EventHandles`,
`PriorityScope` and `LocalFlush`. At `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`,
only classic exports the lookup and both FB entries export the other
two functions. Neither the ordinary pinned client nor React DOM 19.3.1
exports these names in either mode. Both package controls use refs, a
keydown prop and a synchronous flush around B between ordinary A and C.
They display AB then ABC. The modern lookup control uses refs as well.
Both ordinary clients run the two-root controls using D and S. The
idle and continuous schedules require the pinned FB priority export.
