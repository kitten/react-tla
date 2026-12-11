# Successful object stream development service at the B7 boundary

**Type:** Explainer
**Status:** Active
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

The successful ordinary object ReadableStream producer row earns **partial
Q69 bounded credit** for the compatible positive authors below. The
full row remains open and contributes no additional counted producer
closure. The disposition combines separate finite checks on the same
pinned webpack Node main endpoint, with normal producer and Blob
reads, a complete in-order wire, and reader demand through done.

| Author | Finite model | Pinned public evidence |
| --- | --- | --- |
| Production first-head record followed by one nonempty direct text or one positive-length direct view, plus the no-head nonempty text control | LLP 0163 B8. Three Blob placements per head author | 14 captures and 56 conforming replays |
| Production six-item author with a ready-model prefix, a later head, two nonempty direct items, and two ready-model successors | [LLP 0252 B1](0252-flight-object-stream-ready-model-bound.explainer.md#b1-admit-distinct-item-owners-through-local-done-and-normal-transport-end). Six Blob placements | 12 captures and 48 conforming replays |
| Development B7 author with a ready-model prefix, a later head, and two nonempty direct successors | B1. Four Blob placements, each with timing on and timing off | Eight patched captures and 48 conforming replays. Every capture has N and no D |

### Source correspondence across the profiles

The producer induction in LLP 0163 B1–B3 puts each owned definition
before its referring item and puts C after the last handle item.
The Blob task has its own input ID and can publish after C. R installs
the handle before the root exposes it. The two production models
project the resulting FIFO onto complete-row dispatch and separate
each item's grant from its controller effect. The development model
projects the same boundary onto registrations and Promise jobs. The
models admit an interrupted row before its last byte. Concrete
row and byte replays exercise this boundary, with an additional
row burst in patched development. The two Writable capacities
exercise capture pressure. Capacity and drain scheduling are outside
the finite state spaces.

At the head's dispatch the nested view is installed and the Blob input
is absent. The sole unresolved reference blocks the head enqueue.
A later production model can have all its writers installed while
its controller chunk is PENDING on the previous tail. Its list
begins with its own enqueue and the previous list ends with its
resolve callback. Flattening the model's lists at Blob input
corresponds to this synchronous recursive wake, with direct items
appended to the current list. Once the chain is empty, the production
model also represents an initialized head whose callbacks run inline.
The development proof covers direct successors only. The wrapper
wakes in registration order and schedules native reactions. Later
direct items and C register on the initialized head and queue behind
earlier reactions. Consequently the same ordinal effects have
different service steps in the two client profiles.

C owns the last effect. It can latch before the head wakes, and the
development pending-count release occurs at dispatch before its
close job runs. The model asserts the count from the three projected
root, handle and Blob obligations. R attachment is conditional on
I/O debug at R dispatch, with the attachment implication checked
and the exact synchronous update supplied by the source and the
transition. D attaches debug state while leaving the head blocked.
The optional debug reaction has no controller effect. These
internal steps are source-corresponded and modeled. The replays
observe complete rows, item values and allocations, and reader
settlement. Live demand reaches done before input EOF in the
sampled replays. The fair model properties require eventual
completion and permit EOF before demand or before development
job service. EOF adds no controller effect, so first demand after
EOF drains the retained ordinals and then observes done.

### Remaining evidence

- **Unpatched timing-on B7.** Match the four modeled Blob placements
  with the unpatched pinned NODE_DEV pair, main only, console replay
  off and no authored ledger use. Capture N, R and the root, and
  the inline scalar timing D at the outstanding Blob ID before its
  part and input, including the placement after C. Establish complete
  D receipt without a head enqueue or premature close, then ordered
  Promise-job enqueues and close upon Blob service. Exercise live
  demand and first demand after EOF. The R attachment and the C
  decrement need the pinned source correspondence alongside the
  public trace. Patched development and the model's timing-on branch
  supply different parts of this evidence.
- **Empty handle items.** For each of empty direct text (T) and empty
  direct Uint8Array (o), cover a nonfinal item followed by later
  nonempty input and a final item completed by the first bytes of C
  when C supplies that input. A zero-length header at an input cut
  does not dispatch until the parser processes subsequent nonempty
  input. Check the empty ordinal before the next occurrence acts,
  including immediate readiness before a waiting suffix, an enqueue
  owed behind the head or a production model tail, and the ordering
  after head wake. Carry the cases through close and late drain in
  their applicable production and B7 profiles.
- **Zero-length owned views in ready models.** Cover a fresh zero-length
  Uint8Array definition for a ready prefix in production and B7 and
  for a ready-model successor in production. With a cut after its
  header, the next nonempty input must install the definition by
  referring-model dispatch. Verify initialization, distinct
  ownership, enqueue order and drain. These definition IDs feed
  the model item and do not own additional stream effects.

These cases are separate from an ordinary empty result at EOF. Wider
authors remain under the LLP 0163 source premises, including larger
ready-item trees, other head positions and successor counts. The
production ready-model successor evidence and development direct
successor evidence do not extend B7 to a ready model after the head.
The bounded credit changes neither a Q60 cutoff nor a Q62 outcome.

## Verification and completion

From the exact base with the pinned artifacts and lock-matched offline
tools, run:

```sh
pnpm --config.verify-deps-before-run=false --offline run check --only FlightObjectStream --only FlightObjectStreamModels --only FlightObjectStreamDevelopment --jobs 4 --workers 1
pnpm --config.verify-deps-before-run=false --offline run check:pairing
pnpm --config.verify-deps-before-run=false --offline run check:llp-refs
NODE_ENV=development pnpm --config.verify-deps-before-run=false --offline exec node scripts/check-flight-object-stream-delivery.mjs <pinned-.react-directory> --development
```

The shared checker discovered the three configurations and their
mutants. All 14 controls passed. The development controls cover D
attachment and C count release (Boundary), reversed wake
registration (Ordered) and withheld terminal read service
(Completes). Each property in these three configurations has an LLP rule backlink
and a declared control. The selected run checks those three
configurations and their controls.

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

For the unpatched timing-on check, use the same command with
`--development-timing` and a separately verified unpatched pinned
bundle pair. The probe requires D in every capture before replaying
that word. The patched bundles above fail this check.
