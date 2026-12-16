# Successful object-stream close followed by local reader cancel

**Type:** Explainer
**Status:** Draft
**Systems:** Flight webpack Node object stream and native default reader
**Date:** 2026-12-11

## Intent and status

Coverage matrix row 66 includes the archived LLP 0094 `stream-cancel`
program. Fix the binding, target, and mode within the comparison.
The archived targets are React `f732f2ad70f3` and release 19.3.1. One default
reader starts its first read before the producer publishes two ready records.
The program awaits that first read, leaves the second record unread, awaits
the independent root tail and normal Node EOF, and then awaits cancel and
reads once more. LLP 0281 covers the separate producer-error program. Server
request abort is outside this model.

## Behaviour

### B1: Local cancellation discards the queued value and preserves the first read

TLA tree/l4/flight-object-cancel/FlightObjectCancel.tla#LocalDiscard

The first read fulfills with `{done: false, value: {part: 'first'}}`.
Successful close leaves `{part: 'second'}` queued. With the close effect
applied and the second record still unread, the reader's cancel clears the
queue and fulfills with undefined. The next read fulfills with
`{done: true, value: undefined}`. The already settled read keeps its value.

### B2: The independent tail fulfills and normal EOF precedes cancel

TLA tree/l4/flight-object-cancel/FlightObjectCancel.tla#TailAndEOF

The tail's separate producer release supplies the value `'independent tail'`.
Under complete delivery, normal Node EOF follows the tail value and the
successful local close. EOF leaves the unread queue available until the
program calls cancel. The Flight stream supplies no underlying cancel hook.

### B3: Both admitted schedules have the same completed observation

TLA tree/l4/flight-object-cancel/FlightObjectCancel.tla#CompletedProgram
TLA tree/l4/flight-object-cancel/FlightObjectCancel.tla#ExcludeWitness

Compare completing schedules of this program under R-094. Retain both
read results, tail fulfillment, normal EOF and cancel fulfillment. The
second item is absent from the read history because the queue is discarded.
The model permits the tail release command before or after the client
applies the close effect. Its completed observation is the same at both
cuts. The archived driver sends the tail release without waiting for
a client close acknowledgement. It does not log the client effect
cut at that send.

## Sources

- [LLP 0094 B1, B3 and B4](0094-flight-ordered-terminal.explainer.md#behaviour)
  gives the ready-record enqueue, successful close, complete EOF, and
  native reader discard correspondence.
- The [archived driver](../harness/flight/flight-ordered-terminal.mjs) at base
  `3f7c2576` sends steps 1, 2 and 3 in order after validating the first
  read. Step 3 releases the producer's independent tail. The client
  validates the tail, awaits EOF, awaits reader cancel and validates
  the final done read. The cancel await checks fulfillment. Its
  undefined value comes from the native cancel contract.
- [R-094](0098-flight-wire-constructors.explainer.md#r-094) and
  [LLP 0262 B4](0262-flight-transport-envelope.explainer.md#b4-compare-runs-that-complete-the-same-consumer-program)
  define the comparison over complete executions of a fixed consumer program.

## Invariants

`LocalDiscard` preserves the read history and specifies the queue before and
after cancel. `TailAndEOF` checks the tail and EOF prerequisites.
`CompletedProgram` checks the full observation at the final read.

## Model

Begin with the first read pending. Collapse ready item dispatch into
publication and identify each fixed record by its distinct `part` field.
The archived driver submits steps 1, 2 and 3 in one turn. The model
tracks three abstract command timings: before the second effect, after
it but before local close, and after local close. Tail fulfillment is
modeled after the local close effect. It admits the complete-input slice in which the second item and
close effect precede client tail fulfillment and tail fulfillment precedes
EOF. A command sent before close can therefore overlap publication or
close without reordering the client effects. Cancel runs after EOF and
the final read runs after cancel fulfills. The bounded check concerns
completed observations and reachability of the two cuts. The
completion guard is the second observed read. `Spec` allows stuttering
without a fairness premise, so the check compares completing executions.

## Rulings

The comparison covers one successful consumer program. Its observations
agree at the two modeled cuts. LLP 0281's consumed-prefix disagreement
concerns a separate serial reader program with an ordinary producer error.

## Verification and completion

Run `pnpm check --only FlightObjectCancel --workers 1` with the lock-matched
Everystate 0.4.7. The check explored all 16 reachable states. The named
faults retain the unread item, erase the first result, allow early EOF,
allow cancel before EOF, or return the wrong done value. The two reachability controls each assert exclusion of one
completed cut and must fail at that cut. Run `pnpm check llp-refs` and
`pnpm check pairing` for the property references.
