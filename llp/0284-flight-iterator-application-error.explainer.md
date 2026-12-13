# Archived single-shot iterator application errors

**Type:** Explainer
**Status:** Draft
**Systems:** Flight webpack Node, wire coverage row 67, LLP 0094

## Intent and status

Check the designated call outcomes of the two ordinary application-error
programs archived by LLP 0094 at coordinator base `9e739783`. Each
program has one single-shot iterator, two successful designated yields,
one producer error, and an independent fulfilled root tail.

## Behaviour

### B1: E fixes the call frontier

TLA tree/l4/flight-wire/FlightIteratorApplicationError.tla#FrontierAtError

The first terminal ordinal is 3. E assigns rejection to every slot
from 3 through the larger of 3 and the number of calls already issued.
In `iterator-error`, calls 3 and 4 are both issued before the producer
can throw, giving frontier 4. In `iterator-unreserved-error`, only
calls 1 and 2 have been issued at E, giving frontier 3.

### B2: Items and the application reason remain available

TLA tree/l4/flight-wire/FlightIteratorApplicationError.tla#RetainedSlots

The first two slots fulfill with `{part: 'first'}` and
`{part: 'second'}`, each with `done: false`. E preserves both slots.
The rejection reason represents the decoded application Error bearing
digest `ordered-terminal-application-error`. The archived assertion
expects the authored message in development and its suppression in
production. The model token represents only the authored error
provenance and digest.
The unreserved terminal slot retains the reason through EOF until
call 3 observes it. Reason object identity and diagnostic equivalence
across modes are outside the projection.

### B3: Each program has its own complete call vector

TLA tree/l4/flight-wire/FlightIteratorApplicationError.tla#ReservedCalls
TLA tree/l4/flight-wire/FlightIteratorApplicationError.tla#UnreservedCalls

| Program | Calls 1 and 2 | Call 3 | Call 4 | Call 5 |
| --- | --- | --- | --- | --- |
| `iterator-error` | First and second item | Application rejection before EOF | Reserved surplus rejects before EOF | Post-EOF surplus fulfills with done and undefined |
| `iterator-unreserved-error` | First and second item | Post-EOF call observes retained application rejection | Post-EOF surplus fulfills with done and undefined | Outside the call list |

Each config checks every observed prefix against its own literal
vector, independent of the implementation of slot assignment and the
computed frontier. Observation is by invocation index, with the
archived assertions inspected in order. E can assign the terminal
rejections before the second item assertion is inspected.

### B4: Normal EOF leaves the iterator state intact

TLA tree/l4/flight-wire/FlightIteratorApplicationError.tla#SilentEnd

Both programs observe the tail value `independent tail` and normal
Node EOF. The end step requires the tail value and the local E, then
sets only the EOF flag. In the reserved program the tail release
follows inspection of both rejections. In the unreserved program the
error and tail releases follow inspection of item 2. The model leaves
the relative dispatch of E and the independent tail open in that
program. It requires both before the end cut used by the final calls.

### B5: The designated observations complete under service

TLA tree/l4/flight-wire/FlightIteratorApplicationError.tla#Complete

Every step advances a finite phase or count. Until the expected
vector, tail and EOF are complete, an advancing step is enabled.
Weak fairness of the disjunction of advancing steps rules out
permanent stuttering there. This checks completion of each finite
program under service.

## Sources

- [LLP 0094 B2 and B3](0094-flight-ordered-terminal.explainer.md#b2-iterator-promises-belong-to-indexed-calls)
  give the indexed buffer, E and normal end correspondence.
- [LLP 0094 verification](0094-flight-ordered-terminal.explainer.md#verification-and-completion)
  documents the archived public Node producer and decoder cases for React
  `f732f2ad70f3` and the 19.3.1 release, in development and production. Its linked
  harness entry point, [flight-ordered-terminal.mjs](../harness/flight-ordered-terminal.mjs),
  specifies the two call lists, releases, and assertions.

## Invariants

- INV-ITERATORERRORFRONTIER TLA tree/l4/flight-wire/FlightIteratorApplicationError.tla#FrontierAtError
- INV-ITERATORERRORRETENTION TLA tree/l4/flight-wire/FlightIteratorApplicationError.tla#RetainedSlots
- INV-ITERATORERRORRESERVEDVECTOR TLA tree/l4/flight-wire/FlightIteratorApplicationError.tla#ReservedCalls
- INV-ITERATORERRORUNRESERVEDVECTOR TLA tree/l4/flight-wire/FlightIteratorApplicationError.tla#UnreservedCalls

## Model

Start at root acquisition with one indexed single-shot cursor. Each
invocation increments its call index. Each successful item dispatch
and initialization contributes a fixed value at its own ordinal.
Their internal readiness work is abstracted into one step per item.
The first item's assertion gates call 2. In the reserved program
calls 3 and 4 precede inspection of item 2. In the unreserved program
inspection of item 2 gates the producer error. E records the frontier
and writes the rejected suffix, allocating slot 3 when needed.
Inspection copies the retained outcome into the observed prefix.
Tail fulfillment and normal EOF are separate steps. After EOF a
call within the frontier reads its retained slot. A new call
beyond the frontier supplies the fulfilled done outcome.

The correspondence is to the documented program and assertion cuts.
It erases generator release plumbing, payload representation,
transport framing, callback timing, and child-process bookkeeping.
The archived record supplies no committed byte capture for either
program. This check has no byte replay, partition coverage, wire
placement proof, or new runtime evidence.

## Rulings

This grants bounded abstract slot credit for the two archived ordinary
error call lists. The two error frontiers yield different vectors and
are separate profiles. [LLP 0250](0250-flight-async-sequence-row-bound.explainer.md#rulings)
retains its own successful scope.
General item and return writers, other legal frontier and demand
schedules, and an all-arrival-order framing and delivery argument
for the ordinary error words remain open. In particular, any required
byte-level evidence for these error programs still needs committed
complete words or a source-level argument with an explicit schedule
bound. This is a proposed evidence limit for row 67 and leaves the
shared coverage and rulings untouched.

## Verification and completion

Run the standalone check from the current tree with the native
Everystate 0.4.7 binary from the lock-matched package and a new
report directory. The driver archived at `9e739783` is the runtime
fixture. The standalone launcher below checks the two later abstract
profiles.

```sh
pnpm flight iterator-application-error -- "$report_dir" "$everystate"
```

With one worker, the reserved configuration exhausted 19 distinct
states at depth 16 and the unreserved configuration exhausted 15 at
depth 14. The eight isolated named faults exercise both frontier
errors, item overwrite, reason substitution, incorrect surplus and
terminal observations, premature EOF, and omission of the final call.
Each fails its designated property.
