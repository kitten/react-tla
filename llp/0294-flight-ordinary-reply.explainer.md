# Ordinary string replies through webpack Node

**Type:** Explainer
**Status:** Draft
**Systems:** Q18, Q69, pinned webpack Node production reply APIs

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

- The [reply runner](../scripts/flight/ordinary-reply.mjs) calls
  both public entry points and records body lengths and fingerprints.
- The [artifact manifest](../docs/support/flight-date-roundtrip/pin.json)
  identifies the matching Node wrappers and loaded production bundles.
- [Q18](0003-sources-and-rulings.explainer.md#q18) and [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) supply the binding and checked-bound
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

Proposed Q69 credit for these four complete string bodies and two
completed reads of each under Q18. The model enumerates both abstract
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
