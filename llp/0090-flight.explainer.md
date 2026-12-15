# Flight

**Type:** Explainer
**Status:** Draft
**Systems:** React Flight and React Server Components
**Date:** 2026-12-05

## Intent and status

Flight coverage includes:

1. [Server serialisation](0091-flight-server.explainer.md).
2. [Client consumption and response resolution](0092-flight-client.explainer.md).
3. [Wire, streaming and Suspense](0093-flight-wire.explainer.md) across the boundary.
4. [Server actions, replies and progressive enhancement](../docs/support/flight-actions-round-4.md).

[Q18](0003-sources-and-rulings.explainer.md#q18) selects the webpack Node transport with an empty stub manifest for
fixtures that do not resolve modules. No bundler integration is modelled.
The intended conformance runs server and client in the same Node process
and controls fragment boundaries and permitted row arrival schedules.
The server-only replay uses a controlled sink.
Source citations identify the revision used for the corresponding source
argument. The server, client and wire replay commands use the current
[React pin](../react.sha) and the lockfile release.

## Behaviour

### B1: Wire composition covers the successful strong-reference slice

The wire round must check INV-WIRE. Decoding an encoded serialisable value
must yield an equivalent value. All legal arrival orders must yield equal
completed decoded models for fixed authored inputs and outcomes. R-094
compares completed runs of the same designated consumer program. A
consumed cut counts only when that program ends there. [Q63](0003-sources-and-rulings.explainer.md#q63) includes
every serviced consumer `next()` outcome, including beyond each reader’s first
rejection and on late calls into retained slots. The audited rejecting
repeatable iterable in LLP 0130 B6–B8 disagrees. [Q64](0003-sources-and-rulings.explainer.md#q64) allow-lists only this
pinned failure. Under [Q65](0003-sources-and-rulings.explainer.md#q65), late and prompt `pipe()` are both admitted
schedules. The audited LLP 0138 pair disagrees on an authored item, and
Q65 allow-lists only that pinned failure. R-093 records two exact pinned
Map/Set arrival-order failures. Their alias partitions remain observable.
[Q70](0003-sources-and-rulings.explainer.md#q70-plan-9-landing) accepts the checked bounds for Round 3 landing. General arrival-order
coverage under [Q62](0003-sources-and-rulings.explainer.md#q62) remains open. With fixed render inputs, final rendered
trees must also agree if the renderer does not
retain delivery history ([Q61](0003-sources-and-rulings.explainer.md#q61), R-088). R-095 admits a serviced later
submission of the completed immutable call list for exact programs with
pinned React correspondence and unchanged renderer read syntax. Under Q52, the value comparison alone
may ignore backing-buffer identity. Shared ArrayBuffer storage between
typed arrays or DataViews, or between a buffer and a view, need not
survive. Q53 also omits ordinary record identity and permits repeated
successful top-level plain-array items of an object stream to lose their
shared identity if the authored walk has no independent ordinary-model
address for the array (R-090). Item boundaries, order, content and
completion, and all other identity comparisons still apply. Q54 expects a generic
Error for Error data in production and retains development content subject
to separately documented diagnostic transformations. Q54 also permits
plain records to lose own enumerable string-keyed fields set to
`undefined`, not array positions. The [production Date qualification](../docs/support/flight-date-roundtrip.md)
applies only to round-trip identity. Arrival-order equality is unchanged.
Server output alone establishes neither claim. LLP 0093 defines the checked
slice and the remaining general obligation. This overview rule is prose-only.
