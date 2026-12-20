# Successful object stream development service at the B7 boundary

**Type:** Explainer
**Status:** Active
**Systems:** finite verification, pinned webpack Node main Flight

## Intent and status

At base `dbc0942`, the successful ordinary object ReadableStream row
has two production bounds. This evidence adds a finite model for
[LLP 0163 B7](0163-flight-stream-ready-successors.explainer.md#b7-development-osr-d-enqueues-in-ordinal-order-then-closes)
and successful observations from patched and unpatched development builds.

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
performance-track patch ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `patches/0001-enable-scheduling-profiler.patch`)
accounts for the observed absence of timing D. The
public probe ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/cases/object-streams/object-stream-delivery.mjs`)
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
identity or later retention of the response. In `Boundary`, the Blob
debug bit is equivalent to receipt of D. The handle debug condition
is an implication from attachment to started I/O and receipt of R.
The `StartIO` action can run before R to exercise attachment, or after
R to leave the bit unset. In the placement with the Blob block after
C, the tail clears and the stream unit is released while the Blob
unit is still pending.

A ready prefix enqueues immediately. The head sets the tail and
registers a wrapped callback. A direct successor or C registers on
that same head, even if the head has already initialized. Wake queues
the waiting callbacks in registration order. Later dispatches append
their jobs behind any already queued jobs. C clears the tail when its
row dispatches. The stream closes when its job runs. The invariant
compares effects, queued jobs and waiting wrappers with the registered
ordinal prefix. Reads must be a prefix of effects. EOF adds no effect.
Weak fairness of the finite progress relation gives full drain to done
and service of all modeled jobs. `Completes` requires EOF, all five
reads and an empty job queue. It assumes normal FIFO delivery,
successful native operations and reader demand through done.

The runtime trace observes complete rows and public reads, including
settlement before EOF with live demand and retention through EOF
without demand. Conformance permits hidden job transitions between
observations. The count and debug attachment are source-corresponded
model state. The probe does not instrument response internals.

## Rulings

The successful ordinary object ReadableStream producer row earns **partial
Finite verification bounded credit** for the compatible positive authors below. The
full row remains open and contributes no additional counted producer
closure. The disposition combines separate finite checks on the same
pinned webpack Node main endpoint, with normal producer and Blob
reads, a complete in-order wire, and reader demand through done.

| Author | Finite model | Pinned public evidence |
| --- | --- | --- |
| Production first-head record followed by one nonempty direct text or one positive-length direct view, plus the no-head nonempty text control | LLP 0163 B8. Three Blob placements per head author | 14 captures and 56 conforming replays |
| Production six-item author with a ready-model prefix, a later head, two nonempty direct items, and two ready-model successors | [LLP 0252 B1](0252-flight-object-stream-ready-model-bound.explainer.md#b1-admit-distinct-item-owners-through-local-done-and-normal-transport-end). Six Blob placements | 12 captures and 48 conforming replays |
| Development B7 author with a ready-model prefix, a later head, and two nonempty direct successors | B1. Four Blob placements, each with timing on and timing off | Eight captures and 48 conforming replays per build. All captures have N. All unpatched captures have D |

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
The owned-view header cut has a separate bounded result under
[R-101](#r-101). Direct empty handle items have a different owner.

These cases are separate from an ordinary empty result at EOF. Wider
authors remain under the LLP 0163 source premises, including larger
ready-item trees, other head positions and successor counts. The
production ready-model successor evidence and development direct
successor evidence do not extend B7 to a ready model after the head.
The bounded credit changes neither a cutoff nor an all-order coverage outcome.

## Verification and completion

The recorded development digests below use React `f732f2ad70f3`.
Use the checkout's matching artifacts and lock-matched offline tools
for the current commands:

```sh
pnpm --config.verify-deps-before-run=false --offline run check --only FlightObjectStream --only FlightObjectStreamModels --only FlightObjectStreamDevelopment --jobs 4 --workers 1
pnpm --config.verify-deps-before-run=false --offline run check pairing
pnpm --config.verify-deps-before-run=false --offline run check llp-refs
pnpm --config.verify-deps-before-run=false --offline flight object-stream-delivery --mode development -- <pinned-.react-directory> --development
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

### Unpatched timing-on build and replay

The positive probe ran at base `ae0df445130c408a6b62631b418e2d7ca5050b1b`.
The isolated React source was exported from commit
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, tree
`9ff4191010e20f6195017a743780ed0fedd81215`. The source status and diff
against HEAD were clean before and after Rollup. Corepack 0.36.0 ran
Yarn 1.22.22 inside the React checkout with the frozen lockfile and an
isolated copy of the offline cache. Node 24.22.3 ran the build on Darwin
arm64 with the workspace Java wrapper.

```sh
corepack yarn install --offline --production=false --frozen-lockfile --non-interactive --cache-folder "$yarn_cache"
RELEASE_CHANNEL=experimental node scripts/rollup/build.js react/index,react-dom/index,react.react-server,react-dom.react-server,react-server-dom-webpack-server.node,react-server-dom-webpack-client.node --type=NODE_DEV
```

This uses the repository's experimental release channel and the pinned
development flag policy in LLP 0163 B7 and LLP 0093. NODE_DEV sets
`__DEV__` and `__PROFILE__`, and the shared flag source enables the
profiler timer and component performance track. Flight weak thenables,
object references and ledgers follow `__EXPERIMENTAL__`. The probe
authors no ledger data and uses the main stream alone. It passes no client
options, so the built Node entry point defaults console replay off.

After the build, both provenance stamps (`built.sha` and `flight.sha`)
were written with the React pin in the isolated artifact directory.
The loader verified both stamps and the source HEAD and resolved the
bundles from `source/build/node_modules`. The development CJS SHA-256
digests were:

| Bundle | SHA-256 |
| --- | --- |
| `react.development.js` | `85db90f776d8d09efa7cb971edc04b1f82e4a5eceea22eef08c2d99f5c6e2e1b` |
| `react.react-server.development.js` | `3a08c5b1888ae4bc1fcb97fa6c9fdc1a461905b505550085201fbc2365693b2b` |
| `react-dom.development.js` | `e4ca31557a0d93a3750438e2f78905d0ce39eff1391a6ff6df12de3a2c332f11` |
| `react-dom.react-server.development.js` | `c6d4d2d243ca23f890f0bd5f23e679fd7d7ac88361a1eb975458942d3fa73480` |
| `react-server-dom-webpack-server.node.development.js` | `76a75b78af415f94900fd061c883ef5b5a144a98ba182e795a327e7007aff3d5` |
| `react-server-dom-webpack-client.node.development.js` | `4cabcbb0121304b83b6cb71528a134b7dd115dea6804cdd170001722c3818832` |

From the recorded checkout, with lock-matched Everystate 0.4.7
available on PATH, the probe exited zero:

`Flight case: object-stream-delivery`.

```text
Pinned development: 8 captures (8 with D), 48 conforming reader replays
```

Each capture had N, R and the root. The scalar D targeted the outstanding
Blob ID and preceded its part and input in all four placements,
including after C. The two Writable high-water marks were 1 and 65,536.
Row and byte cuts checked that full D receipt left the live head read
pending until Blob input, including when C had already arrived. Row,
byte and burst replays observed the prefix, head, text, view and done
in order with both live and first post-EOF demand. The conditional R
debug attachment, C pending decrement and Promise-job service follow
the pinned source correspondence in LLP 0163 B7. The public probe
observes row receipt and reader settlement.

<!-- Ruling records -->

## R-101

ROW 65. In the pinned Flight checkout run
`NODE_ENV=production pnpm exec node conformance/flight/cases/object-streams/empty-owned-view.mjs`
and repeat with `NODE_ENV=development`. A six-item production stream
has the fresh empty view in the ready prefix or in the first ready
record after the blocked head. The development B7 stream has it in
the prefix. In each stream the Blob input follows local close.

Every trace splits delivery after the root and after the owner. Each
placement runs with and without an additional cut just after the `o0,`
comma, with live and post-EOF default demand. All eight production and
four development traces passed. At the additional cut no definition
had been dispatched. With either delivery schedule the input containing
the owner installed a fulfilled Uint8Array under the distinct wire ID
before dispatching the referring owner.
The observer checks that exact object at drain, one owner dispatch,
ordered native controller enqueues and all reads through done. The
blocked successor waits behind the head. No extra handle item appears.

This resolves the three owned-definition placements. It adds no
claim for empty direct handle effects, additional wake schedules or
development ready successors.
