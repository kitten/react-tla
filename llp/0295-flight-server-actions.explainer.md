# Successful Flight server action calls and replies

**Type:** Explainer
**Status:** Active
**Systems:** React Flight, abstract server action calls and replies

## Intent and status

This leaf checks bounded successful Flight invocations with ordinary
valid caller arguments. LLP 0090 gives the overall Flight scope.

## Behaviour

### B1: Correlate each reply with its invocation

The three invocation slots are a1, a2 and b1. Issuing a call permanently
fixes the handler and argument in its request slot, even before invocation. Delivery carries the
origin invocation ID and settles that invocation's reply slot. Two
calls from the same caller have distinct slots even when they select
the same handler with equal arguments. Each step updates at most one
invocation slot, so concurrent calls interleave even when their values agree.
TLA tree/l4/flight-server-actions/FlightServerActions.tla#ReplyCorrelated

### B2: Record one authorized handler effect per invocation

A caller selects a handler from its allowed set. Handling a request
records the selected handler and argument once in that invocation's
effect log. A delivered invocation has exactly one such effect.
Every empty slot must accept each permitted request without changing any
other slot. Check the permissions independently of the issuance guard,
and check invocation and same-slot delivery through the actual driver
before relying on B4 fairness. Invocation must append the requested effect
and delivery must fill the reply slot. Neither may consist solely of a
stutter, and a recorded effect cannot be removed or replaced.
TLA tree/l4/flight-server-actions/FlightServerActions.tla#AuthorizedEffect

### B3: Keep concurrent results coherent

Each reply value agrees with the deterministic result of its own
request's handler and argument. Invocation and delivery can interleave
across slots. Delivery updates only the destination slot and each
settlement is permanent. The temporal property freezes each previously nonempty
reply tuple. The result invariant compares a nonempty reply with its
slot’s request when that request exists.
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

- LLP 0090 identifies server actions and replies as separate Flight
  protocols. LLP 0092 scopes server actions outside the Flight client leaf.
- The [React source map](../conformance/source-index.md#anchors-for-the-wider-goal-added-2026-12-01-same-sha)
  records the pinned source locations for `processReply` and the reply
  server. It also locates the separate `decodeAction` and `decodeFormState`
  paths for progressive enhancement.

## Invariants

- INV-ACTIONCORRELATION — TLA tree/l4/flight-server-actions/FlightServerActions.tla#ReplyCorrelated
- INV-ACTIONEFFECT — TLA tree/l4/flight-server-actions/FlightServerActions.tla#AuthorizedEffect
- INV-ACTIONRESULT — TLA tree/l4/flight-server-actions/FlightServerActions.tla#CoherentResult

## Model

Three single-use IDs give caller A two slots and caller B one. Echo is
available to both callers and flip is available to A. Arguments are
0 and 1, with flip computed as 1 minus the argument. Two argument
values exercise both equal and different requests. Any slot can reach
all three stages by issuing echo, invoking and delivering. A’s two
slots can issue echo with 0 and deliver in either order. The model records
requests, handler effects and delivered replies separately. It explores
every allowed interleaving of issuance, handling and delivery, including
delivery in a different order from issuance. Replies carry origin IDs so
a crossed reply remains detectable even when its value happens to agree.

## Rulings

The handler set, values, permissions and delivery assumptions are
fixtures for the abstract contract. The issuance guard supplies
authorization and baseline invocation and delivery write the modeled
log and reply directly. These checks establish consistency of that
state machine. A mapping from concrete requests and settlements to the
slot IDs, including overlapping equal calls, remains open. Concrete runtime correspondence,
transport representation, progressive enhancement and form state,
failure, cancellation and retry are outside this slice.

## Verification and completion

The original five controls used Everystate 0.4.7. Crossed reply, duplicate effect, wrong result, unfair
delivery and forgotten settlement each target their corresponding check.

    react-tla check --only FlightServerActions

Everystate 0.4.13 exhausted 1,183 distinct states. Additional controls remove
the second argument, admit flip for B, suppress invocation or delivery,
reverse the handler results, drop one call slot, overwrite a pending
request, invoke both A slots in one step or replace the invocation or
delivery write with a stutter. All fifteen controls triggered
their designated checks. LLP references and property pairing passed.
