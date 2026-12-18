# Ordinary string replies through webpack Node

**Type:** Explainer
**Status:** Draft
**Systems:** Node webpack, finite verification, pinned webpack Node production reply APIs

## Intent and status

Record a concrete positive reply profile and its finite completion
model. Evidence starts at react-tla base `98af47d1` and uses React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.

## Behaviour

### B1: Encode authored arguments and replay the complete body

Prose-only. For each pair of label and count, author
`[label, { count, items: [true, { name: 'sample', note: null }] }]`.
Take the Cartesian product of labels `'ready'` and `'$reply'` and counts
`0` and `7`. The first label exercises ordinary text and the second
exercises text beginning with a dollar sign. Both arrays are dense.

Await `encodeReply` from the public webpack Node client. Each result
is a string. Pass that same string to two independent calls to the
public webpack Node server's `decodeReply` with an empty manifest.
Start both decodes in fixed call order and await their aggregate result.
For each completed result, check the array and record prototypes,
values, dense positions, own
enumerable keys, and key order against the authored arguments. The
runner also checks the UTF-8 length and SHA-256 of each encoder
result before decoding it.

### B2: Preserve the authored value projection at each completion

TLA tree/l4/flight-wire/FlightOrdinaryReply.tla#CompletedProjection

Each recorded completion follows the encode step and yields the
authored structural value projection for that case. The two
readers' projections therefore agree.

### B3: Complete both reads under the model's fairness premises

TLA tree/l4/flight-wire/FlightOrdinaryReply.tla#BothComplete

Encoding and each enabled completion are weakly fair. After
encoding, either reader can complete first. A completed reader
leaves the other reader enabled. Each of the four initial author choices
has that same two-reader path.

## Boundary contract

One complete string body per author, two reads per body, stock public
APIs under the React server condition, and an empty manifest. Both
decodes consume the encoder's returned immutable string directly.
The observation ends with decoded arguments.

## Sources

- The [reply runner](../scripts/flight/replies/ordinary-reply.mjs) calls
  both public entry points and records body lengths and fingerprints.
- The [artifact manifest](../conformance/flight/flight-date-roundtrip/pin.json)
  identifies the matching Node wrappers and loaded production bundles.
- Node webpack and finite verification supply the binding and checked-bound
  decisions.

## Invariants

Each completed slot has the authored projection as checked by
`CompletedProjection`. The temporal property `BothComplete` checks
eventual completion of both slots.

## Model

The [model](../tree/l4/flight-wire/FlightOrdinaryReply.tla) has the same
four authors. Sequences represent dense array positions and TLA
records represent named fields. The model uses the token `"null"` for
the fixed JavaScript null field. The concrete runner checks field
order, runtime types and body fingerprints. The model abstracts the
full body as one encode step and each fulfilled decode as one
completion. These transitions represent the public observation
boundary. B1 measures concrete value preservation. The model installs the
authored projection on each completion and checks it and the encoded
flag for completed slots. The runner checks both results, without
controlling or measuring their relative settlement order.

## Rulings

Proposed finite verification credit for these four complete string bodies and two
completed reads of each with Node webpack. The model enumerates both abstract
completion orders for each author. The public runner checks the two
decoder results for each author on the pinned artifacts. This
finite bound covers the exact author set and completion projection.
A cutoff for other arguments, alternate reply body types, or
additional completion schedules remains open.

## Verification and completion

Run the historical replay from archived tree `9f29778a`, whose
`react.sha` matches the recorded artifact manifest. Set `artifacts`
to the lock-matched checkout with the stamped bundles for that pin.
The current launcher reads the newer workspace pin, so it cannot
replay these historical artifacts.

```sh
NODE_ENV=production pnpm --offline exec node --conditions=react-server \
  scripts/check-flight-ordinary-reply.mjs "$artifacts"
```

With workspace dependencies installed, run the current model and controls
with `pnpm check --only FlightOrdinaryReply --workers 1`.

Node v24.22.3 on Darwin arm64 matched four body fingerprints and
eight completed projections. Everystate 0.4.7 exhausted 20 distinct
states from four initial states at depth four. The registered
abstract faults flip the second reader's count or omit its
completion, exercising `CompletedProjection` and `BothComplete`
respectively.

Both faults triggered their designated properties. LLP references and
property pairing passed.

<!-- Ruling records -->

## Action correspondence

Action covers client replies, server action invocation, and progressive
form state. Wire remains local with all-order coverage unmet. Its checked bounds,
retained failures, and named obstructions are in the
[Wire evidence](0093-flight-wire.explainer.md#flight-verification-runs).

| Role | Designated observation | Evidence required for a concrete claim |
| --- | --- | --- |
| Client reply | The server decodes the supplied value or argument list, including argument positions, ordered entries and settled values where present. | A stock encoder and matching webpack Node receiver on valid replies. State the admitted delivery schedules and the completed value projection for each profile. |
| Invocation | The selected action receives the authored bound arguments in order, followed by the submitted form data. Its result belongs to that invocation. | A valid React-produced form with a callable supplied through a Node webpack-compatible fixture. An abstract check may take the resolved callable as an input. |
| Progressive form state | A matching destination reuses the submitted action state. An ordinary action contributes no reusable state. Distinct forms retain their independent state. | A valid pre-hydration submission and an observation of the destination after render. The local action-state queue contract supplies a separate ordering result. |
| Action result | The consumer receives the value of the designated invocation according to the admitted Flight value projection. | Evidence for the invocation-to-result association and the Flight result leg. A standalone data-only replay can establish the latter. |

### Data-only result delivery

The [action-result replay](../scripts/flight/replies/action-result.mjs)
calls a local, already selected handler for each of two inputs. It sends
each returned record through `renderToPipeableStream` and
`createFromNodeStream` with empty manifests. Each replay verifies the
actual delivered slices, normal EOF, and the decoded field order and
values. Both complete-write and one-byte FIFO delivery agree, including
the cuts within the pear character's UTF-8 encoding. In all, eight
captures and 16 replays passed on Node v24.22.3 across the four builds.
The runner records the resolved versions and bundle hashes. The pinned
development run uses the existing patched artifacts. These checks start
after action selection and cover the fixed result records and the two
delivery schedules. [LLP 0300](0300-flight-action-result.explainer.md)
pairs this runtime evidence with finite checks for prefix receipt,
one-byte step size, EOF, projection and completion. The targeted source correspondence
check exhausted 344 states for this model and caught its seven controls.
It also checked settlement permanence for LLP 0295 and the concrete
label, media type and byte projection in the abstract LLP 0296 model.
All six Action configurations and 32 controls passed.

Run `pnpm flight action-result --mode <mode> -- <target> <artifact-checkout>`
with `pin` and `release` in each of `development` and `production`.

The integrated offline run at `ef25ef70` passed the five selected
Everystate configurations and all 24 named controls, checked 1,418
LLP references and 1,212 paired properties across 189 LLPs, and passed
all ten report allowance tests. The model run was targeted. The Action
runtime replays are standalone evidence outside the existing report gate.

The standard strict repository gate ran both sources, modes and hosts
on the committed snapshot at `0388000c`. It reported 10,509 checks,
with 8,376 passes, 13 allowed failures, 2,120 skips, zero unexpected
failures, zero unused allowances and zero snapshot drift. The later
Action evidence commits add standalone checks and leave the gate and
its enrolled findings unchanged.

The 13 witnesses include one R-002 render-adjustment retention case per
source, mode and host combination (eight total). Main production mutation
also had one each for surplus-read failure surplus next, late-pipe failure late pipe, R-093 Map alias,
R-093 Set alias and R-096 Blob/FormData alias.
