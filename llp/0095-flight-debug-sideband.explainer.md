# Flight debug sideband lifecycle

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node client and server (Q18)
**Date:** 2026-12-06

## Intent and status

An independent supplement to [LLP 0093](0093-flight-wire.explainer.md) and
[LLP 0094](0094-flight-ordered-terminal.explainer.md) for the pinned webpack
Node transport. It covers normal, complete endpoints, a fixed successful
finite data dependency graph, and the eligible development debug references
described below. The observed value is the authored application projection,
excluding debug fields and diagnostic effects. The release checks are public
observations of React 19.3.1, not a claim that its internal feature set matches
the pin.

## Behaviour

### B1: Count the configured clean ends, not publications

TLA tree/l4/flight-wire/FlightDebugSideband.tla#EndpointClose

In development the producer can place debug output inline or on a separate
writable. The consumer may attach the separate readable or omit it. With the
readable attached, the decoder's normal response close is the second clean
end of the main and debug endpoints, in either order. Without it only main
end is counted. Production neither writes nor listens to the debug endpoint
in the checked profile, even if the option is supplied. End of an endpoint
is not itself a value or diagnostic publication.

### B2: Wait for eligible dependencies, not for the second end

TLA tree/l4/flight-wire/FlightDebugSideband.tla#Publication
TLA tree/l4/flight-wire/FlightDebugSideband.tla#Independent

A value publishes after its required model inputs and required development
initialization dependencies are ready. A present debug sideband can delay
that publication. With no debug readable, the eligible missing owner or
stack reference can be replaced by null, not an arbitrary unresolved data
reference. The separate console replay chain can publish with a value still
pending, or be disabled without preventing the value from publishing.
Neither publication requires transport end. Dropping an eligible diagnostic
dependency preserves the application projection in this scope, not the
metadata, timing, or console history.

### B3: Complete delivery and service drain the finite work

TLA tree/l4/flight-wire/FlightDebugSideband.tla#CanDrain

With complete delivery as specified and enabled work serviced, all retained
required dependencies, the selected publications and normal close can
complete. This is not a fairness or promptness claim about Node, and does
not cover missing required input at close.

## Sources

- `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:170@f732f2ad70f3`
  selects development endpoints. The debug queue drains on the separate
  destination or ahead of model output inline
  (`Source packages/react-server/src/ReactFlightServer.js:8006@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8105@f732f2ad70f3`).
  The producer can end main while debug work remains
  (`Source packages/react-server/src/ReactFlightServer.js:8231@f732f2ad70f3`).
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  creates per-readable parser state over one response. Main end in the paired
  pin path also resolves ledger totals. Errors use another callback. The
  counter proof uses Node's one clean end per endpoint and excludes errors.
- `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`
  drops a still-pending ordinary chunk reference only in the specified tuple
  slots (owner or stack) when no debug reader is available. Otherwise the
  wait records a destination, mapper and path against the handler.
  `Source packages/react-client/src/ReactFlightClient.js:5200@f732f2ad70f3`
  has a separate omission case for a blocked debug model that directly
  outlines a still-pending target. These narrow cases are not a general
  operation to erase debug rows or waiters.
- `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  fills the waiting destination.
  `Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3`
  gates console replay separately and invokes the replay effect after console
  model initialization. It does not use application publication as a gate.

## Invariants

- INV-ENDS TLA tree/l4/flight-wire/FlightDebugSideband.tla#EndpointClose
- INV-SIDEBAND TLA tree/l4/flight-wire/FlightDebugSideband.tla#Publication
- INV-DRAIN TLA tree/l4/flight-wire/FlightDebugSideband.tla#CanDrain

## Model

### Correspondence and induction

Fix complete valid rows with successful local revival and acyclic demanded
dependencies. Assume that if a debug dependency is omitted, it meets one
of the cited source guards, and no authored value selection reads the
dropped metadata. Keep a per-endpoint byte/parser prefix and one shared
table of retained rows. A partial input step is private here. Complete
dispatch retains input or wakes its waiting destination. Do not equate
dispatch, private model initialization, and publishing the value.

Induct on the observed steps. Initially there are no ends and nothing has
published. Each clean end changes one endpoint bit, and the configured
counter calls close at exactly the threshold. Model an end and the
synchronous close as two adjacent abstract steps when the threshold is met.
The first paired end does not take the normal-close path
(`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`).
For the successful case require all demanded wire IDs to have arrived
before response close, with no pending required ID for close to reject
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
This argument does not lift missing-row or partial-stream semantics into
the success model.

Induct on dependency rank for initialized observations. Each local
initialization consumes the same fixed predecessor values once ready.
Under the omission guard a private debug destination uses the absent
case instead, without changing an authored slot. Completing a model makes
the fixed application projection available independent of a console
callback. Conversely a ready console entry invokes its own effect, if
enabled, without needing application commitment. The projection and the
diagnostic can share prerequisites without sharing a publication event.
Nothing here requires value publication to wait for a console effect, or
vice versa.

The bounded model collapses main receipt to two milestones and common
diagnostic prerequisites to a chain. It permits more interleavings than
the concrete inline writer. It models enabled console replay for the two
profiles with a diagnostic chain. The disabled console fixture separately
checks that the dependency is still required with no console effect.
Each abstract step consumes one outstanding milestone. At a nonterminal
state there is a remaining receipt, a resolution of a received link, an
enabled publication, a configured end, or the eligible close. The sum of
unconsumed milestones decreases at every nonstuttering step. In the source
argument, topological readiness substitutes for the model's linear chain,
under the complete-input and service premises, not under arbitrary
stuttering. The two profiles with no debug input have zero such links but
still require the main milestones.

## Rulings

No changes to Q1–Q54 or R-089, no decision on Q55, and no final-tree or
transport acceptance change. Q48 bounds and profiles are in the configs.
The primary uses depth one, the alternate depth three and a different
profile set, and the zero config has no diagnostic work budget. All three
exhaust the state space without an explorer cutoff.

## Verification and completion

```sh
pnpm exec sh scripts/check-flight-debug-sideband.sh "$tlc_jar" "$report_dir"
NODE_ENV=development pnpm exec node harness/flight-debug-sideband.mjs pin
NODE_ENV=production pnpm exec node harness/flight-debug-sideband.mjs pin
NODE_ENV=development pnpm exec node harness/flight-debug-sideband.mjs release
NODE_ENV=production pnpm exec node harness/flight-debug-sideband.mjs release
```

The standalone model rejects closing on either first end, skipping the
debug prerequisite, tying console publication to value publication, waiting
for a sideband that is not wired, and listening to it in production. The
harness captures ordinary authored greeting output through the public
webpack Node APIs. It replays each endpoint unchanged, varying endpoint
order only, and uses the public Children API for the resulting element
projection. Both development builds publish the diagnostic while main is
still withheld in the debug-first case. With main first, the greeting is
blocked through main end and publishes on debug data before debug end.
Without a reader the same split capture gives the greeting without console
replay. Inline output and replay disabled are independent controls.
Production has no debug bytes or debug data listener and delivers the
greeting on main data. The last-end close action itself is established by
source correspondence and TLC, not by a public close notification.

Not covered are bidirectional debug requests, stream errors, abort,
partial responses, weak or optional application references, arbitrary
diagnostic graphs, ledger parity, other transports, and general
source-to-wire placement. A next step is to separate the model's shared
chain into independent value and diagnostic subgraphs with genuinely
different prerequisites. The prior byte-terminal evidence is unchanged
and is not exercised by this supplement.
