# Debug values and hook inspection

**Type:** Explainer
**Status:** Active
**Systems:** React hook dispatch and optional DevTools inspection

## Intent and status

Separate the ordinary call in [R-124](0000-boundaries.explainer.md#r-124)
from inspection within the optional DevTools scope.
B1 runs without an inspector. B2 and B3 use the optional add-on.

## Behaviour

<a id="b1"></a>
### B1: Forward only in development and skip ordinary formatting

The development export forwards the value and optional formatter to the
current dispatcher. The production export skips dispatch. The ordinary
client mount and update implementations do no formatting. An adjacent
state hook and ref retain their original values on update.

TLA tree/l0/hook-dispatch/DebugValue.tla#Forwarding
and TLA tree/l0/hook-dispatch/DebugValue.tla#NoEagerFormat

<a id="b2"></a>
### B2: Attach inspection labels to their immediate custom hook

A direct inspection or an inspection of a mounted Fiber runs the component
again. In development, the outer hook gets its two raw labels in order.
Two calls to the same child hook each get their own formatted value.
The component-level label disappears and the unlabeled hook keeps an
undefined value. In production the export contributes no labels. The
probe counts one component invocation per inspection and checks the
formatter input log on each invocation separately.

TLA tree/addons/devtools/DebugLabels.tla#Labels

<a id="b3"></a>
### B3: Distinguish a fresh call from a mounted read

After updating the base from 1 to 5 the two child labels follow the new
props. Direct inspection initializes child state to 6 and 7. The mounted
Fiber instead supplies 2 and 3 on both inspections. The runner also
checks the original dispatcher is restored after each inspection.

Both builds must admit the complete first render with no inspection
history. A start at the updated value is forbidden even if both builds
also offer the correct first render. The bounded driver offers both inspection routes at each of the three
inspection positions per render. From the first render it can update to
5 and reset the inspection count and observed child states. Both routes
and the update preserve the selected development or production build.
Every successor must be one of those moves. A fourth inspection,
an inspection that leaves the count unchanged or a change of build
alongside a valid update violates this bound. Both builds must be offered.

TLA tree/addons/devtools/DebugLabels.tla#InspectedState

## Sources

- OBSERVED B1, `Source packages/react/src/ReactHooks.js:160@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberHooks.js:2976@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-debug-tools/src/ReactDebugHooks.js:434@bd1b10d8245d`
  and `Source packages/react-debug-tools/src/ReactDebugHooks.js:1171@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react-debug-tools/src/ReactDebugHooks.js:1232@bd1b10d8245d`
  and `Source packages/react-debug-tools/src/ReactDebugHooks.js:1355@bd1b10d8245d`.

## Invariants

The core probe checks the delivered argument pair and empty formatter log.
The add-on checks labels by position and distinguishes fresh and stored state.

## Model

DebugValue explores a probe or a mount followed by an update. Each step
chooses a value in {1, 5} and formatter presence independently. A separate
JavaScript probe checks object and function identity and an ordinary
component uses both call shapes. The server check ends at the export.
It does not establish server renderer behaviour.

DebugLabels starts at 1 and allows an update to 5. Each render permits
up to three inspections in any mix of direct and Fiber calls. It projects
the label log to an ordered sequence per owner. The runtime checks the
actual scalar, array and undefined representations, hook names, tree shape
and child state. The pinned inspector is loaded from Git with Flow types
stripped and CommonJS imports resolved against the matching React build.
The fixture uses a non-strict mutation root and two distinct child call sites.

## Rulings

The source and model observations are separate checks at the profiles below.
Broader hook shapes, formatter exceptions and other DevTools integrations
remain open.

## Verification and completion

Run the four core processes with `pnpm exec vitest run tree/l0/hook-dispatch/debug-value.test.mjs`
and check the model with `react-tla check --only DebugValue`.
Run `pnpm check devtools` for the add-on model, controls and both pinned
inspection processes. Each inspects the function once and the mounted
Fiber twice after mount and again after update, then unmounts.

<!-- Ruling records -->

## R-200

Finite verification. DebugValue exhausted 26 distinct states. The three controls expose
production dispatch, loss of the formatter and eager formatting on update.
Client and server exports and ordinary client calls agree on the pin and
React 19.3.1 in development and production. DebugLabels exhausted 28
distinct states. Its controls move a label to a sibling, reuse old labels,
double a format call and reinitialize mounted state. The inspected tree
and formatter observations apply only to the pinned add-on fixture.
