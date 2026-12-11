# Flight ordinary callbacks at an incomplete transport end

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, R-094, pinned webpack Node main Flight

## Intent and status

Check the ordinary-only slice of [coverage matrix row 74](../docs/support/flight-wire-coverage-matrix.md)
and the [burndown observation](../docs/support/flight-wire-round-3-burndown.md#q69-ordinary-only-incomplete-transport).
The input starts with a complete root recipe exposing one ordinary
Promise child. The designated program observes the fulfilled root and
then observes the result of one subscription to that child, ending
after either child callback branch. Normal receiver EOF uses the
default non-partial policy.

## Behaviour

### B1: Retain both designated callback outcomes

TLA tree/l4/flight-ordinary-transport/FlightOrdinaryTransport.tla#CallbackHistory

Fix the root shape, child slot and authored child outcome for each
comparison. The fulfillment profile uses the archived child value
with label `child`. The rejection profile uses the archived E
with digest `fixture-error`. The observation records the root fulfillment
exposing the child handle and the child callback result in program order.

| Fixed authored child | Child received before EOF | Root-only receipt at EOF |
| --- | --- | --- |
| Fulfilled value | Root fulfillment, child fulfillment | Root fulfillment, missing-slot rejection |
| Explicit E | Root fulfillment, authored rejection with digest | Root fulfillment, missing-slot rejection |

The missing-slot callback is a transport rejection of the ordinary
child. A received E retains its authored rejection even for service
after EOF. The projection records the value or rejection provenance
and the fixture digest for E. It omits callback timing and cross-run
object identity.

### B2: Callback completion and producer credit are independent

TLA tree/l4/flight-ordinary-transport/FlightOrdinaryTransport.tla#ProducerCredit

The program is complete after both designated callbacks have answered.
The modeled child obligation is paid only when the complete child row
was received and its outcome serviced. A root-only cut can complete the
program while leaving the authored child outcome unpaid. The receipt
cut alone supplies no evidence about producer publication or drain.

### B3: The supplied receipt and normal end allow the program to finish

TLA tree/l4/flight-ordinary-transport/FlightOrdinaryTransport.tla#ProgramService

Assume service of the receipt selected for this run, normal end and
each continuously enabled callback. The supplied child becomes
available for service on receipt. The absent child becomes available
for rejection at EOF. The designated program finishes for each of the
four profiles. The assumptions apply to this receiver schedule.

## Sources

- [Archived client audit](../docs/support/flight-client-round-2.md#conformance)
  records eager and late supplied fulfillment, explicit E, and both
  pending and late missing-child rejection. The archived
  [fixture assertions](../harness/flight-client.mjs) check the root
  field and thenable, child label, E digest, connection-closed error
  class and message, and single settlement at each callback.
- [LLP 0092 B1](0092-flight-client.explainer.md#b1-a-row-is-not-a-read)
  separates row availability from observation. Its ordinary close
  policy preserves complete results and rejects a missing child. The
  omitted-E comparison applies that policy to the root-only receipt
  and is source-derived in the burndown. The archive directly checks
  the delivered E and the root-only cut of a fulfillment.

## Invariants

- INV-ORDINARYCALLBACKS TLA tree/l4/flight-ordinary-transport/FlightOrdinaryTransport.tla#CallbackHistory
- INV-ORDINARYDEBT TLA tree/l4/flight-ordinary-transport/FlightOrdinaryTransport.tla#ProducerCredit

## Model

The root is supplied at initialization. The model selects the authored
outcome and whether the child is supplied independently. A separate
receipt step installs the complete child outcome for service. The
normal EOF step follows the selected receipt cut. The root callback
can run before or after EOF. Child registration and callback dispatch
are abstracted by the ordered service step, so that service can follow
the receipt or the close that enables it.

Existing checks establish the local receiver rules. LLP 0092 checks
retention and the missing-slot disposition. LLPs 0273 and 0282 check
probe completion and qualification. LLP 0262 checks R-094 for a
different program that also reads a stream. Those results justify the
ingredients of this projection. The dedicated config checks their
joint consequence for this fixed root-then-child program, including
both authored outcomes and the distinction between program completion
and producer credit.

## Rulings

Under [R-094](../docs/support/rulings.md#r-094), the completed
observations differ between supplied-child and root-only receipt for
each fixed authored outcome. This follows from the per-run checked
table and service property. Two root-only cuts have the same projected
callbacks even when their unpaid authored outcomes differ. Agreement
on those callbacks supplies no producer credit.

The bound covers supplied complete logical rows and normal non-partial
receiver EOF. Row 74 remains open for concrete mixed ordinary/stream
correspondence and other transports. Configured partial mode and
producer correspondence for unreceived child outcomes remain open.

## Verification and completion

Run the adjacent config with one worker using the native Everystate
0.4.7 from an offline worktree with an identical `pnpm-lock.yaml`.

```sh
"$everystate" -workers 1 \
  -config tree/l4/flight-ordinary-transport/FlightOrdinaryTransport.cfg \
  tree/l4/flight-ordinary-transport/FlightOrdinaryTransport.tla
```

The check generated 42 states and exhausted 26 distinct states from
four initial profiles at depth five. Apply each substitution in
`ordinary-transport.mutants.mjs` to a temporary module with only its
designated property configured. The checker caught all five faults:
overwriting E at EOF, inventing an authored result for an absent row,
erasing the root callback, crediting a missing slot, and omitting the
missing-slot callback. The four invariant faults exited 12 and the
temporal fault exited 13. LLP references and property pairing passed.
