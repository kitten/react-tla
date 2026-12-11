# Successful object stream development service at the B7 boundary

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, pinned webpack Node main Flight
**Date:** 2026-12-11

## Intent and status

At base `dbc0942`, the successful ordinary object ReadableStream row
has two production bounds. This evidence adds a finite model for
[LLP 0163 B7](0163-flight-stream-ready-successors.explainer.md#b7-development-osr-d-enqueues-in-ordinal-order-then-closes)
and successful observations from the available patched development build.

## Behaviour

### B1: Development serves the waiting head, direct successors and local close in order

TLA tree/l4/flight-wire/FlightObjectStreamDevelopment.tla#Boundary,
TLA tree/l4/flight-wire/FlightObjectStreamDevelopment.tla#Ordered, and
TLA tree/l4/flight-wire/FlightObjectStreamDevelopment.tla#Completes.

One ordinary object ReadableStream yields a ready record with a fresh
nonempty Uint8Array, then a record with a fresh native one-part Blob
and a fresh nonempty Uint8Array, then nonempty scalar text and a fresh
nonempty Uint8Array, then closes. The root has one stream field. The
inline main stream uses default console replay settings and has no
authored ledger use. The two direct successors exercise both B7 roles.
The ready record precedes the head and initializes in its dispatch.

The Blob block arrives after the head, in one of four placements
relative to the two direct successors and local C. With the performance
track enabled it consists of timing D at the Blob ID, the part and the
Blob input. In the patched build it consists of the part and input.
The R occurrence installs the initialized handle. When I/O debug has
started, the R dispatch attaches stream debug information synchronously.
C releases the stream's pending unit and registers close. The release
can precede both head readiness and the close job.

## Sources

[LLP 0163 B7 and its development proof](0163-flight-stream-ready-successors.explainer.md#development-proof-for-osr-d)
give the source correspondence at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The
[performance-track patch](../patches/0001-enable-scheduling-profiler.patch)
accounts for the observed absence of timing D. The
[public probe](../scripts/check-flight-object-stream-delivery.mjs)
uses only authored native values and public Flight APIs for capture
and replays captured bytes in order.

## Invariants

- INV-OBJECT-STREAM-DEV-BOUNDARY TLA tree/l4/flight-wire/FlightObjectStreamDevelopment.tla#Boundary
- INV-OBJECT-STREAM-DEV-SERVICE TLA tree/l4/flight-wire/FlightObjectStreamDevelopment.tla#Ordered

## Model

Publication chooses a complete FIFO word. Receipt steps model a proper
prefix and the last byte of each row. The model explores row receipt,
debug I/O startup, controller-job service, public demand and read
service as separate actions. A synchronous delivery of multiple
rows maps to consecutive receipt steps. Capacities and the server's
write scheduling belong to capture.

The count tracks the initial root unit, the stream unit from R to C
and the Blob unit from the head reference to Blob input. The scalar
D attaches initialized debug state while the Blob is pending, so the
head stays blocked. The R attachment creates no job. With I/O debug
active at Blob input, the optional Blob debug reaction follows the
head's already registered wrappers in the FIFO. It has no controller
effect. Debug work on other initialized chunks and jobs having no
controller or pending-count effect are erased. Debug state records
attachment at the modeled boundary, independent of debug payload
identity or later retention of the response.

A ready prefix enqueues immediately. The head sets the tail and
registers a wrapped callback. A direct successor or C registers on
that same head, even if the head has already initialized. Wake queues
the waiting callbacks in registration order. Later dispatches append
their jobs behind any already queued jobs. C clears the tail when its
row dispatches. The stream closes when its job runs. The invariant
compares effects, queued jobs and waiting wrappers with the registered
ordinal prefix. Reads must be a prefix of effects. EOF adds no effect.
Weak fairness of the finite progress relation gives full drain to done
and service of all modeled jobs. It assumes normal FIFO delivery,
successful native operations and reader demand through done.

The runtime trace observes complete rows and public reads, including
settlement before EOF with live demand and retention through EOF
without demand. Conformance permits hidden job transitions between
observations. The count and debug attachment are source-corresponded
model state. The probe does not instrument response internals.

## Rulings

Propose one partial Q69 disposition for the successful ordinary object
ReadableStream row. Carry forward
[LLP 0163 B8](0163-flight-stream-ready-successors.explainer.md#b8-a-bounded-production-reader-preserves-the-delivery-readiness-and-completion-roles)
for the production first-head text and view cases and the no-head text
control, and [LLP 0252 B1](0252-flight-object-stream-ready-model-bound.explainer.md#b1-admit-distinct-item-owners-through-local-done-and-normal-transport-end)
for the production six-item mixed case with its later head and two
ready-model successors. Add B1 for the exact nonempty development
shape above. The timing-on slice has finite model and pinned source
evidence. Successful runtime conformance covers the timing-off slice
of the same model.

Keep the full row open. The empty-item obligations in the combined
bound are:

- Empty direct text at the handle ID, including an item before another
  item and a final item completed by the first bytes of C.
- Empty direct Uint8Array at the handle ID, including the same
  nonfinal and final placements. For either direct role the first
  later nonempty input completes the item before dispatch of that
  later row. Check the item ordinal and whether its enqueue is
  immediate or owed behind the head, then check local close and drain.
- Zero-length own Uint8Array definitions in ready models. Check
  completion on later nonempty input by the time the referring
  model dispatches, with initialization and ownership preserved.
  This applies to a ready prefix in production and B7, and to
  a ready-model successor in production.

The bounded work leaves wider shapes under the existing source
premises. For exact unpatched B7 execution, the timing-on model
still lacks a matching runtime observation. No Q60 cutoff or Q62
outcome change follows.

## Verification and completion

From the exact base with the pinned artifacts and lock-matched offline
tools, run:

```sh
pnpm --config.verify-deps-before-run=false --offline exec everystate -workers 1 tree/l4/flight-wire/FlightObjectStreamDevelopment.tla
NODE_ENV=development pnpm --config.verify-deps-before-run=false --offline exec node scripts/check-flight-object-stream-delivery.mjs <pinned-.react-directory> --development
```

Everystate 0.4.7 generated 14,600 states and exhausted 5,964 distinct
states with fair completion. Eight native captures crossed the four
Blob placements with Writable high-water marks 1 and 65,536. The
capture checks observed write pressure, which can occur without a
subsequent drain event at finish. All 48 replays conformed across row
cuts, single-byte input with a pause before the final row byte, and
row input with no observation pause after the root until all rows
arrived, each with live and post-EOF demand. All eight captured words
had N and no D.

The development server and client bundle SHA-256 digests are
`9a9dd7eb4564c4c9269f6480ca6512775c752e5891e6568fc946ff05484f0b36`
and `c5b2bfd8584fcaf5dba0a356ae49ae45ef0c2f747743c58a78b4fb6ec4425d3b`,
respectively.
