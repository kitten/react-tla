# Reconciler factory, roots and host lookup

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler and custom mutation host

## Intent and status

Check what a renderer can observe when it supplies a host configuration,
creates a root, reports an error or resolves an instance. These rules
narrow [R-139](0070-host-config-contracts.explainer.md#r-139) at the
[R-220](#r-220) bounds. All calls use the CommonJS reconciler interface.

## Behaviour

<a id="b1"></a>
### B1: Bind the host when calling the factory

Two calls with the same configuration give distinct interfaces and
root creation functions. Replacing `getPublicInstance` in the config
after factory invocation leaves the original mapping in effect. An
empty object produces an interface. Passing null throws TypeError.

TLA tree/l3/reconciler-entry/ReconcilerEntry.tla#FactoryBinding

<a id="b2"></a>
### B2: Mount and clear a client container

With `createContainer`, a queued update has no render or callback before
the host drains work. The function using `useId` and `useActionState`
returns one item with client prefix `_client-r_` and initial value 1.
The strict root invokes it twice in development. Other client roots
invoke it once. The update callback runs once. Publishing null removes
the item and clears the public root.

TLA tree/l3/reconciler-entry/ReconcilerEntry.tla#RootOptions

<a id="b3"></a>
### B3: Hydrate with a prefix, form state and callback

`createHydrationContainer` schedules its initial children directly.
With a matching form marker the hook takes 7 from the supplied form
state. With a different marker it keeps 1. Both reuse the server item
and give its ID the prefix `_server-R_`. The strict option doubles
the successful development invocation count. With the marker absent,
the client retry publishes 1 with prefix `_server-r_`. The callback
runs once before recovery reports. See [R-223](#r-223) for the counts.

TLA tree/l3/reconciler-entry/ReconcilerEntry.tla#HydrationOptions

<a id="b4"></a>
### B4: Construct a portal record

`createPortal` returns a `react.portal` record retaining the children,
container and implementation by identity. Omission gives a null key,
13 becomes the string `13` and the optimistic key symbol survives by
identity. An unrelated symbol throws TypeError with a development
console error. A null container survives construction.

TLA tree/l3/reconciler-entry/ReconcilerEntry.tla#PortalRecord

<a id="b5"></a>
### B5: Log a caught render error

The root's caught handler receives the thrown object, component stack
and class boundary. The boundary publishes its fallback.
`defaultOnCaughtError` logs the object to the error console. In
development the message names the throwing component and boundary,
and an error tagged with environment Server uses the host's
`bindToConsole` path. Production logs just the object in either case.

TLA tree/l3/reconciler-entry/ReconcilerEntry.tla#CaughtLogging

<a id="b6"></a>
### B6: Forward each recoverable error

With global `reportError` installed before loading the renderer,
`defaultOnRecoverableError` sends each recovered object there once,
in callback order. The missing marker produces a component stack in
development. Production first reports a separate error with an empty
stack. A client mount or successful hydration produces no reports.

TLA tree/l3/reconciler-entry/ReconcilerEntry.tla#RecoverableReport

<a id="b7"></a>
### B7: Report an uncaught render error

Without a boundary the root's uncaught handler receives the thrown
object and component stack. `defaultOnUncaughtError` calls the global
reporter with that object. Development then warns about the throwing
component and recommends an error boundary. No fallback appears.

TLA tree/l3/reconciler-entry/ReconcilerEntry.tla#UncaughtReport

<a id="b8"></a>
### B8: Find the first host from a class instance

`findHostInstance` returns the public object for the first host in
the committed class subtree. A portal before a local sibling wins.
A mounted class rendering nothing yields null. A plain object and
an unmounted class instance throw distinct errors.

TLA tree/l3/reconciler-entry/ReconcilerEntry.tla#HostLookup

<a id="b9"></a>
### B9: Skip portal children when resolving a Fiber

`findHostInstanceWithNoPortals` takes a Fiber. Given the parent handle
of the local child, it resolves the local host even with a preceding
portal and returns null when only the portal remains. The handle also
resolves the newly mounted local child on the following update.

TLA tree/l3/reconciler-entry/ReconcilerEntry.tla#SkipPortals

<a id="b10"></a>
### B10: Warn once for the strict class

Two calls to `findHostInstanceWithWarning` per mounted view return
the ordinary lookup result. In strict development the first pair
logs one deprecation error naming the lookup method and class. Later
pairs log nothing. The other profiles stay silent. Removal makes the
warning variant throw the unmounted error too. The `warningIssued` bit
tracks whether the diagnostic ran. The `warned` result field separately
records what the lookup returned.

TLA tree/l3/reconciler-entry/ReconcilerEntry.tla#StrictWarning

<a id="b11"></a>
### B11: Read the direct root child

`getPublicRootInstance` returns null for an empty root and for the
function child, including when that function publishes an item. It
returns the class instance through all four views and the host's
public wrapper when the direct child is a host.

TLA tree/l3/reconciler-entry/ReconcilerEntry.tla#PublicRoot

## Sources

- OBSERVED B1, `Source packages/react-reconciler/src/forks/ReactFiberConfig.custom.js:56@bd1b10d8245d`.
- OBSERVED B2 and B3, `Source packages/react-reconciler/src/ReactFiberReconciler.js:231@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberReconciler.js:277@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:2449@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberHooks.js:3584@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-reconciler/src/ReactPortal.js:19@bd1b10d8245d`.
- OBSERVED B5–B7, `Source packages/react-reconciler/src/ReactFiberErrorLogger.js:60@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberErrorLogger.js:123@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberErrorLogger.js:27@bd1b10d8245d`.
- OBSERVED B3 and B6, `Source packages/react-reconciler/src/ReactFiberHydrationContext.js:550@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberHydrationContext.js:411@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactCapturedValue.js:37@bd1b10d8245d`,
  `Source packages/shared/ReactComponentStackFrame.js:103@bd1b10d8245d`
  and `Source packages/shared/ReactComponentStackFrame.js:192@bd1b10d8245d`.
- OBSERVED B8–B11, `Source packages/react-reconciler/src/ReactFiberReconciler.js:156@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberReconciler.js:560@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberReconciler.js:175@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberReconciler.js:461@bd1b10d8245d`.

## Invariants

The model compares public values, ordered callback and report channels,
invocation counts and the lifetime of a warning. The adapter verifies
actual object identity, error classes, stack names and console arguments.
IDs retain the supplied prefix and client or hydration marker. The
numeric suffix is outside the comparison.

## Model

ReconcilerEntry chooses one of fifteen runs per mode. Eight use the
strict option on or off with a client root or three hydration inputs.
A ninth runs the missing marker with a single hook. Two lookup runs
follow one class through both children, portal alone, local alone,
neither, removal and a new direct host child. The other runs cover
three error routes and the factory with portal construction.

## Rulings

The driver records R-220–R-223.
The uninstrumented pin `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
and React 19.3.1 with reconciler 0.34.0 agree in each mode.

## Verification and completion

Run `react-tla check --only ReconcilerEntry` and
`pnpm exec vitest run tree/l3/reconciler-entry/entry.test.mjs`.
Twelve mutants fail their named properties. Each source and mode
accepts fifteen traces and rejects twelve alterations, including
a missing report, portal traversal and a repeated strict warning.

## R-220

Checked bound. ReconcilerEntry exhausts 122 distinct states at
depth eight, starting in 30 states. Credit covers one concurrent root
per experiment on the supporting mutation host with the mock scheduler,
one marker and item at most, one class with two possible host children,
and the stated options. Other flags, transitions, boundary hydration
callbacks, other global reporters and arbitrary host configurations
are outside this profile.

## R-221

Observation boundary. B1, B4 and B9, `FactoryBinding`, `PortalRecord`
and `SkipPortals`. All four runs accept an empty config at factory
invocation and null as a portal container at construction. Neither
input is used to mount. For the Fiber-only lookup, the renderer
supplies the parent of the local host handle received at creation as
the search input. The fixture checks the public return against the
actual host objects and uses no Fiber fields to determine the result.

## R-222

INTENDED. B4, B5, B7 and B10, `PortalRecord`, `CaughtLogging`,
`UncaughtReport` and `StrictWarning`. An unsupported key, server-tagged
error, uncaught throw and repeated strict lookup reach the development
diagnostics in both sources. The explicit mode branches omit the
key warning, environment binding, boundary advice and strict diagnostic
in production. The throw, error logging, global report and lookup
result remain observable.

## R-223

UNDOCUMENTED. B3 and B6, `HydrationOptions` and `RecoverableReport`.
Pass form state beginning with 7 to an empty host and hydrate a function
calling only `useActionState` with initial value 1. The retry publishes
1. Both development builds enter the function three times and report
one hydration error with a component stack. Both production builds
enter four times and report two distinct errors numbered 418, first
with an empty stack and then with the component name. These counts
include stack sampling. The missing marker path captures the stack
before queueing its error. Sampling invokes the component with the hook
dispatcher cleared only in development. A second missing marker during
production sampling can therefore queue a report first. The observation
counts each callback and its matching global report separately.
