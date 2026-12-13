# Successful Flight server action calls and replies

**Type:** Explainer
**Status:** Active
**Systems:** React Flight round 4, abstract server action calls and replies

## Intent and status

LLP 0090 places server actions and replies in Flight round 4. This leaf
checks a bounded successful invocation contract for ordinary valid
caller arguments.

## Behaviour

### B1: Correlate each reply with its invocation

An issued call occupies its own request slot. Delivery carries the
origin invocation ID and settles that invocation's reply slot. Two
calls from the same caller have distinct slots even when they select
the same handler with equal arguments.
TLA tree/l4/flight-server-actions/FlightServerActions.tla#ReplyCorrelated

### B2: Record one authorized handler effect per invocation

A caller selects a handler from its allowed set. Handling a request
records the selected handler and argument once in that invocation's
effect log. A delivered invocation has exactly one such effect.
TLA tree/l4/flight-server-actions/FlightServerActions.tla#AuthorizedEffect

### B3: Keep concurrent results coherent

Each reply value agrees with the deterministic result of its own
request's handler and argument. Invocation and delivery can interleave
across slots. Delivery updates only the destination slot and each
settlement is permanent.
TLA tree/l4/flight-server-actions/FlightServerActions.tla#CoherentResult
and TLA tree/l4/flight-server-actions/FlightServerActions.tla#StableSettlement

### B4: Deliver issued calls under weak fairness

Once issued, a request keeps its handler step enabled until handled.
Once handled, it keeps delivery to its own slot enabled until delivered.
Weak fairness applies to both steps per slot. Issuance is optional.
TLA tree/l4/flight-server-actions/FlightServerActions.tla#IssuedCallDelivered

## Boundary contract

The caller supplies an invocation ID, a trusted pre-resolved handler
selection allowed for that caller and an abstract value. The server
performs one handler effect and supplies a value to the caller's
invocation slot. The contract assumes successful handling and delivery.

## Sources

- LLP 0090 identifies server actions and replies as a separate Flight
  round. LLP 0092 scopes server actions outside the Flight client leaf.
- The [React source map](../docs/support/react-sources.md#anchors-for-the-wider-goal-added-2026-12-01-same-sha)
  records the pinned source locations for `processReply` and the reply
  server. It also locates the separate `decodeAction` and `decodeFormState`
  paths for progressive enhancement.

## Invariants

- INV-ACTIONCORRELATION — TLA tree/l4/flight-server-actions/FlightServerActions.tla#ReplyCorrelated
- INV-ACTIONEFFECT — TLA tree/l4/flight-server-actions/FlightServerActions.tla#AuthorizedEffect
- INV-ACTIONRESULT — TLA tree/l4/flight-server-actions/FlightServerActions.tla#CoherentResult

## Model

Three single-use IDs give caller A two slots and caller B one. Echo is
available to both callers and flip is available to A. Two argument
values exercise both equal and different requests. The model records
requests, handler effects and delivered replies separately. It explores
every allowed interleaving of issuance, handling and delivery, including
delivery in a different order from issuance. Replies carry origin IDs so
a crossed reply remains detectable even when its value happens to agree.

## Rulings

The handler set, values, permissions and delivery assumptions are
fixtures for the abstract contract. Concrete runtime correspondence,
transport representation, progressive enhancement and form state,
failure, cancellation and retry are outside this slice.

## Verification and completion

Run the model and its named controls with the workspace's lock-matched
Everystate 0.4.7. Crossed reply, duplicate effect, wrong result, unfair
delivery and forgotten settlement each target their corresponding check.

    pnpm --offline --config.verify-deps-before-run=false check --only FlightServerActions
    pnpm --offline --config.verify-deps-before-run=false check:llp-refs
    pnpm --offline --config.verify-deps-before-run=false check:pairing

Everystate exhausted 1,183 distinct states. All five controls triggered
their designated checks. LLP references and property pairing passed.
