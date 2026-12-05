# Flight

**Type:** Explainer
**Status:** Draft
**Systems:** React Flight and React Server Components
**Date:** 2026-12-05

## Intent and status

Plan 9 builds bottom-up in this order:

1. [Server serialisation](0091-flight-server.explainer.md) (round 1).
2. [Client consumption and response resolution](0092-flight-client.explainer.md) (round 2).
3. Wire, streaming and Suspense across the client/server boundary.
4. Server actions, replies and progressive enhancement.

Q18 selects the webpack Node transport with an empty stub manifest for
fixtures that do not resolve modules. No bundler integration is modelled.
The intended conformance runs server and client in the same Node process
and controls fragment boundaries and permitted row arrival schedules.
Round 1 uses a controlled sink in place of the client.

## Behaviour

### B1: Wire composition is deferred

The wire round must check INV-WIRE. Decoding an encoded serialisable value
must yield an equivalent value, and the final client tree must be independent
of permitted chunk arrival order. Server output alone establishes neither
claim. This obligation is prose-only until the wire model exists.
