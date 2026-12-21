# DOM event dispatch paths and synthetic event lifetime

**Type:** Explainer
**Status:** Active
**Systems:** React DOM

## Intent and status

Describe managed simple-event handlers with separate native wrapper
deliveries and logical listener paths. Applies the installations of
@ref LLP 0306 and the simple extraction of @ref LLP 0307.

## Behaviour

<a id="b1"></a>
### B1: Run listeners in logical phase order

Every configured topology must start independently with no stop,
native stop and synthetic stop. Test the complete empty initial record
against `Init` for each pair. Removing native stop used to leave 95
distinct states that still satisfied the remaining obligations.

A wrapper takes the logical path associated with its matched container.
Capture runs from the outermost handler to the target, and bubble
runs from the target outward. A non-delegated scroll bubble delivery
uses only the target. A same-tree portal wrapper can deliver handlers
from both sides of the portal, while the corresponding ancestor
container wrapper skips that path. An outer root containing a nested
root can deliver its own handlers via the related host ancestor.
A physically separate root does not participate in the `sibling` case.

`PhaseOrder` compares the observed prefix for each wrapper to the order of
its modeled path. `RootIsolation` independently restricts portal log entries
to wrappers 2 and 3 and `sibling` entries to the target. In the nested
case the outer host bridge is a route input. `CallerProgress` checks that
the fixed portal fixture can step whenever another wrapper or live
extraction remains.

TLA tree/l3/dom/events/DOMDispatch.tla#PhaseOrder
TLA tree/l3/dom/events/DOMDispatch.tla#RootIsolation
The independent route check fixes each fixture's wrapper count,
phase, logical path and direct-delivery flag. Giving the outer wrapper
of a nested pair the inner target, or reversing the inner path itself,
previously preserved the phase-prefix check and all 127 states.

Each enabled dispatch advances to the next wrapper, invokes the queue
head, returns from the current handler or retires the extraction. The
guard permits a step while the wrapper is active or another wrapper
remains before a stop. This also rules out an empty log caused by
disabling an entire route. The log must append the current wrapper
index even when another handler could have the same target.

The no-stop caller must traverse all four wrappers. While a listener
is live it must invoke, return or leave in order. The final log has the
two capture and two bubble calls on wrappers two and three and retains
two events. A stuttering alternative in the driver cannot stand in for a
wrapper or handler step.

TLA tree/l3/dom/events/DOMDispatchCaller.tla#CallerProgress
TLA tree/l3/dom/events/DOMDispatchLibrary.tla#PortalOrder

<a id="b2"></a>
### B2: Distinguish native and synthetic propagation stops

Stopping the native event during a wrapper prevents subsequent native
wrappers on the observed path. Calling native stopPropagation directly
does not set the synthetic stopped flag, so the current handler list
can continue. Calling synthetic stopPropagation also stops traversal
to a different logical instance in that list.

`Stops` keeps all log entries at or before the stopping wrapper. It checks
that a synthetic stop leaves one invocation, and that a native-only stop
permits the full handler count once the live extraction has finished. The
last check applies to this fixture's stop in its first invoked handler.
The flags must change on return from that invocation, according to the
selected stop kind, and remain unchanged elsewhere.

TLA tree/l3/dom/events/DOMDispatch.tla#Stops
TLA tree/l3/dom/events/DOMDispatchLibrary.tla#PortalOrder

<a id="b3"></a>
### B3: Keep separate synthetic objects per extraction

Within one extraction, handlers share the synthetic object and each
invocation sets its currentTarget. On return, currentTarget is cleared.
A retained object keeps its native target and is not recycled for the
other phase.

`EventLifetime` checks that retained wrapper identities increase, each
retained record has the fixture target and cleared `currentTarget`, and a
live `currentTarget` agrees with the last logged invocation. Each extraction
uses its wrapper index as identity in the model. After each extraction
the retained sequence contains exactly the completed nonempty wrapper
indices. Increasing all identities by one preserves their order but
cannot stand in for the logged wrappers. On invocation and return the
transition must also install and clear the target.

TLA tree/l3/dom/events/DOMDispatch.tla#EventLifetime

## Sources

See the [DOM event source index](../conformance/dom-event-source-index.md)
for DOMPluginEventSystem.js, SyntheticEvent.js and SimpleEventPlugin.js.

## Invariants

Listener order, stopping scope and retained object identity.

## Model

For `dom-dispatch`, declare `suppliedDispatchPath`. Supply native
delivery order, target-to-outer paths, matched containers, portal
ancestry, bridges and any stop at the first handler. Use `Route` and
`Handlers` to compute phase order and `AllowedAfterStop` to restrict
subsequent invocations. The input has at most four wrappers and two
distinct handler instances each, with the five primary or two alternate
topologies below. `ReversePath` only implements capture. The caller
owns the stop flags and wrapper lifetime. `DOMDispatchLibrary.cfg`
checks all three stops at a portal. Losing the portal ancestor delivers
a duplicate path and fails `PortalOrder`. See the
[recovery limits](0477-commit-errors.explainer.md#recovery-eligibility)
for handler faults.

`DOMDispatchContract` selects a supplied path from container match, portal
ancestry and outer-root host bridges. `Enter` advances in the supplied
native wrapper order and derives the listener queue. `Invoke` logs and
removes its head. `Return` clears `currentTarget` and records any first-handler
stop. `Leave` retains the extraction and clears the queue once it is exhausted
or synthetically stopped. The source checks the logical instance before
honoring a synthetic stop, so multiple handlers on the same instance need
another profile. Native `stopImmediatePropagation`, throwing handlers and
reentrant dispatch also remain outside this profile.

## Rulings

[R-117](0308-dom-event-dispatch.explainer.md#r-117) records the checked profiles.

## Verification and completion

Require the full product of five wrapper topologies and three stop
requests. Each pair must complete its own replay once before reporting
15 dispatch traces. A duplicate cannot cover a missing pair.

Match the topology and stop request throughout the path. A wrapper with
one handler can produce the same log for a native and a synthetic stop.
Check both final stop flags and the wrapper identities in the invocation
and retention records, including the portal's skipped outer capture.

The accepted path enters each native wrapper in order. Invocation and
return retain its index, as does leave after the last delivered handler.
Portal delivery includes the skipped outer wrappers. A propagation stop
ends the path at the first wrapper that invoked a handler.

Run `react-tla check --only DOMDispatch --only DOMDispatch.alt --only DOMDispatchCaller`.
The primary varies `plain`, `portal`, `nested`, `sibling` and `scroll`.
The alternate keeps plain and portal. Both select no stop, native stop or
synthetic stop, with at most four wrappers and two handlers per wrapper.
In both, plain capture reaches a two-handler queue. Stop in its first
handler and return to reach the native-only and synthetic cases. A full
plain capture and bubble reaches two retained identities. In the portal
case the root capture wrapper has an empty queue, and portal capture and
bubble can both enter and log. The `scroll` case in the primary is direct.
The caller sets the portal topology and no stop directly with `Cases = {}`. Its `Next` can finish all four wrappers,
including the empty ancestor deliveries. There is no fairness, so a checked
prefix or an enabled next action does not imply eventual completion.

The source replay `pnpm exec node tree/l3/dom/events/dispatch-conformance.mjs`
uses the pinned React DOM build. The fifteen fixture
traces compare a completed model run against observed native delivery's
logical handler phases, `currentTarget` IDs and synthetic object identities.
The fixture checks each retained object's target by DOM identity and
`currentTarget` for null. The replay normalizes model wrapper identities to
the order in which distinct observed objects appeared and rejects a reversed
portal log. This supplies complete deliveries for these fixtures beyond the
model's order-prefix invariant. A routing proof for arbitrary trees still
needs a relation between actual Fibers, native wrappers and the supplied
paths.

<!-- Ruling records -->

## R-117

FINITE DOM WRAPPER DISPATCH. Everystate 0.4.13
exhausted 127 primary, 54 alternate and 15 caller states for LLP
0308. The primary checks five fixture routes for one event, at
most four native wrappers and at most two handlers per wrapper.
The alternate uses the ordinary and portal routes. The caller
runs the portal route with an empty explorer alphabet. It checks progress,
the enabled wrapper or handler action, phase order, root isolation, event
lifetime and the final listener sequence. The explorer rejects a second portal start after the empty capture
wrapper, even alongside the correct start. The checks rejected thirteen
primary, one alternate and four caller mutants. The caller must start
before the outer capture wrapper, even though skipping that empty
wrapper leaves the final handler sequence unchanged.

Fifteen per-build dispatch traces in pinned and release development
and production identify handler order, synthetic identity,
currentTarget during and after each extraction and the original
target. Native and synthetic stops at the first handler are
replayed for each route. Reversing the portal trace is rejected.
The bound covers fixture routes with one handler per logical
instance per phase, and does not give a cutoff for arbitrary
trees, nested dispatch or multiple handlers on an instance.
