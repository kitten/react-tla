# Abstract Flight transport interruption envelope

**Type:** Explainer
**Status:** Active
**Systems:** Flight lifecycle abstraction

## Intent and status

Check per-run observations, conditional service, and completed-program
comparison in the finite incomplete-transport envelope.

## Behaviour

### B1: Receipt and local effects

The FIFO certificate is an ordinary site, two distinct opaque units, and
a stream terminal of either done or producer error. The receipt cursor
ranges from zero through the full certificate. Ending at full receipt
records complete transport. Ending at a shorter cut records interruption.
Either end freezes receipt. A received ordinary site can be granted after
end. Unit effects follow receipt and certificate order. A certified
terminal takes effect after both units have taken effect. An interruption
takes effect separately and freezes the consumed cut, after which unread
units are unavailable.

TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#ReceiptAndEffects
TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#EndFreezesReceipt

### B2: Per-run observation certificates

One outstanding stream read at a time observes the next applied unit,
or a terminal when eligible. Each run's item sequence is the certificate
prefix at its own consumed cut. Done requires the certified done effect and
a full drain. Producer error and interruption settle with distinct answers
and preserve the prefix consumed before the failure effect. The ordinary
request observes its certified result after grant, or interruption if its
site was absent when transport ended. Once observed, items and terminal
answers persist.

TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#StreamCertificate
TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#OrdinaryCertificate
TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#ObservationsPersist

### B3: Conditional service

The caller issues an ordinary request and stream reads through the first
terminal. The checked service spec assumes weak fairness for those demand
actions, ordinary grant, unit and terminal effects, and both service
actions. Under those premises, after transport ends the ordinary and
stream terminal answers eventually arrive. Receipt and transport end are
unconstrained by fairness.

TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#PostEndStreamService
TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#PostEndOrdinaryService

### B4: Compare runs that complete the same consumer program

Fix the FIFO, including the certified producer terminal, and the
designated consumer program. The pair model issues one ordinary request
and either a fixed list of one, two, or three serial stream reads or a
loop through the first terminal. The envelope issues no reads after a
terminal. The fixed list owes any unserved positions even if a terminal
has already settled. The loop completes its stream work at that terminal.
Both programs also require the ordinary result. At an interrupted cut,
completion therefore depends on the program and its serviced outcomes.

Each side keeps all serviced stream results in call order, including the
terminal if serviced, and its ordinary result. Receipt, effect timing,
and consumed counts are evidence for the cut. For two completed runs,
compare the ordinary result and the entire stream result sequence.
A difference is a completed-pair disagreement. If either side owes service,
retain both observations and classify the pair as unpaid.

TLA tree/l4/flight-transport-envelope/FlightTransportPair.tla#ProgramCertificate
TLA tree/l4/flight-transport-envelope/FlightTransportPair.tla#ComparisonCertificate

<a id="b5"></a>
### B5: Compare two deliveries of the same failed or incomplete word

Capture a webpack Node root with ordinary value `ok` and a ReadableStream
of `u1`, `u2`. After the producer flushes both units, close the controller
or error it with digest `stream-failed`. Each pair replays one capture,
including its certified terminal, under the same read program. The two
certificates never form a pair with each other.

Count receipts from the delivered bytes. The stream start binds the ID
referenced by root row 0. The ordinary root counts once, each two-byte
text frame on that stream counts once, and its complete C or E row
counts once when present. Only the optional leading development time
origin is stripped. An extra model row after `u2` leaves the observed
reads unchanged but invalidates the certificate, as does a terminal
on a different stream.

All schedules obtain the root and ordinary result. The full schedule
reads the requested units before delivering the captured terminal.
The early and late schedules deliver exactly the same bytes through
the second unit and omit the terminal. Early reads up to the requested
number of units before EOF. Late delays the first read until after EOF.
The interruption discards queued, unread units.

| Program | Early cut | Late cut | Full delivery |
| --- | --- | --- | --- |
| One read | u1 | interruption | u1 |
| Two reads | u1, u2 | interruption, one owed | u1, u2 |
| Three reads | u1, u2, interruption | interruption, two owed | u1, u2, certified terminal |
| Through terminal | u1, u2, interruption | interruption | u1, u2, certified terminal |

The loop distinguishes both interrupted runs despite their equal input
and equal final answer. The three-read comparison is unpaid. The
one-read comparison completes and disagrees. Early and full agree for
one and two reads. On full delivery the loop and three-read program
observe done or the certified producer error. The digest identifies the
error even when production redacts its message.

`FlightTransportConcrete` starts in `PairInit`. Each scheduled step must
satisfy `Run` or use `SaveAndRestart`, preserving the terminal and program.
The original `Verdict` compares the two snapshots. B5 also checks each
snapshot against the receipt cut, read limit and delivery schedule.
The abstraction maps `ok` to ordinary and the two units to first and
second. The trace fixes both schedules and checks all observed results
on both sides. The final `ObservePair` action requires the second run to
finish its read program or reach a terminal. Without this guard the
observation can match a pending read after the terminal takes effect.
Up to 40 unlogged model steps cover the pair, including
the internal grant and effect steps. This establishes correspondence
at the observed cuts without asserting internal callback timing.

TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#Refinement
TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#UnpaidThree
TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#LoopSplit
TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#AnswerSplit
TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#PrefixSplit
TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#TerminalSplit
TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#ShortAgrees

## Sources

- COMMENTED B5, `Source packages/react-client/src/ReactFlightClient.js:6610@bd1b10d8245d`.
[LLP 0108](0108-flight-lifecycle.explainer.md) gives the complete-transport
receipt, effect, and service argument and the interruption boundary.
[LLP 0090](0090-flight.explainer.md#b1-wire-composition-covers-the-successful-strong-reference-slice) defines INV-WIRE.

## Invariants

- INV-TRANSPORT-CUT tracks receipt and effect provenance. TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#ReceiptAndEffects
- INV-TRANSPORT-STREAM validates the ordered item prefix and stream terminal. TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#StreamCertificate
- INV-TRANSPORT-ORDINARY validates the ordinary answer against receipt and grant. TLA tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla#OrdinaryCertificate
- INV-CONCRETE checks the two cuts and full delivery with the inherited pair verdict. TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#Refinement TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#UnpaidThree TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#LoopSplit TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#AnswerSplit TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#PrefixSplit TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#TerminalSplit TLA tree/l4/flight-transport-envelope/FlightTransportConcrete.tla#ShortAgrees

## Model

The fixed FIFO places the ordinary site first, so the zero-receipt cut
covers an absent site and all positive cuts cover a received site. Grant,
effect, demand, and service interleave with receipt. The stream cursors
record applied and consumed units separately. At a failure effect, the
model snapshots the consumed cut and gives the failure answer priority over
the unread suffix. End is a separate transition from terminal effect and
service. The finite number of units and requests bounds the local work
that can precede both final observations.

The pair checks each run at an ended transport cut, including cuts with
pending demand. It saves the first run's observation, resets the local
envelope, and explores a second run with the same FIFO and program.
The two schedules vary independently. This is a safety check of
classification and comparison. B3's conditional liveness check remains
on the original through-terminal envelope.

## Rulings

The abstract witnesses establish which observations owe service and
which complete the chosen program. They supply classification evidence
for the existing coverage matrix. Counting a concrete completed pair
requires archived correspondence for both runs, including the same
authored input and outcomes, the designated program, and every serviced
result in its concrete observation.

- The archived ordinary missing-slot rejection and retained-model
  controls support the ordinary result distinction at EOF. A program
  that designates only that ordinary result can complete when it is
  serviced. A combined program still owes its designated stream
  outcomes. See [LLP 0092](0092-flight-client.explainer.md).
- The failing object-stream evidence supports retention of fulfilled
  reads and rejection from the certified producer error. For a
  corresponding read-through-rejection pair, differing fulfilled
  prefixes count as a disagreement once both runs complete. The local
  post-close cancel control has its own call program and local done
  outcome. See [LLP 0094 B1 and B4](0094-flight-ordered-terminal.explainer.md).
- The interrupted byte-stream controls support early byte-prefix
  delivery and late rejection at their archived cuts. A prefix counts
  toward a completed comparison only when it covers the designated
  program, including any required rejection. Any concrete comparison
  retains the byte offsets and read observations required by the
  archived byte-stream contract. The two opaque units in this model
  provide no byte-offset or BYOB correspondence. See
  [LLP 0094 B5–B6](0094-flight-ordered-terminal.explainer.md) and
  [LLP 0098 B3](0098-flight-wire-constructors.explainer.md#b3-a-byte-stream-row-is-not-a-successful-stream-terminal).

B5 supplies the paired correspondence for the two captured certificates.
BYOB offsets, other authors and arbitrary turns stay outside it.

## Verification and completion

For B5 run `pnpm check --only FlightTransportConcrete --only FlightTransportConcrete.alt`.
After `pnpm build react` and `pnpm build flight`, run
`pnpm exec vitest run conformance/flight/cases/residuals/check.test.mjs -t 'flight residual transport'`.
It checks all four source and mode combinations. The six pin cases
require the current Flight stamp. The six release cases use the
published packages.

The pin production observations ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/residuals-pin-production.ndjson`)
record the capture hashes, the terminal effect of the delivered bytes
and each schedule's serviced results. A short program can stop before
reading the terminal, so its answer can be `none` even when the effect
is `done`. The pinned production test compares the full transport entry
with a fresh replay. Reproduce the entry with
`NODE_ENV=production node --conditions=react-server conformance/flight/cases/residuals/check.mjs transport main`.

Run `pnpm flight transport-envelope -- <new-report-directory>`
with Everystate 0.4.7. The envelope is one ordinary slot, two stream units and one
terminal. `Serviced` checks reachable states and post-end service
under B3's weak fairness for demand, grant, application and service.
The paired
`Pair` profile checks safety over two independently scheduled runs of
the same word and program, which is one to three reads or a loop
through the first terminal.
The reachability checks expect the named invariant to fail. At receipt cut
three, the same FIFO certificate and the same interruption answer admit
zero, one, or two consumed units. Each witness also returns the received
ordinary result. Additional traces reach pending demand with grant still
owed after end, absent-site interruption, complete done, and complete
producer error.

Fault controls return the second unit first, report done after consuming
both units with the certified terminal absent, or serve the ordinary result
before grant. Each violates its observation invariant. Removing only
stream-service fairness admits an ended run with a pending stream read and
no terminal answer. The registered ordinary-service fairness control
similarly fails `PostEndOrdinaryService`.

The paired check explores 144,896 distinct states. At the same receipt
cut with both payload units present and the terminal absent, the
three-read list can have an unpaid side that observed only interruption
and a completed side that observed both units and interruption. The
through-terminal loop makes both of those observations complete and
reports them as different. The one-read list can complete with an item
on both sides, or disagree when one side instead reads interruption.
Additional witnesses cover a pending cut and two complete certified
drains.

The shared mutant runner registers controls for every configured property
of both modules. The paired controls exercise premature completion,
dropping the item prefix, and ignoring items, stream terminals, or the
ordinary result in comparison.

## R-181

Checked bound for the concrete pair. The earlier comparison
mixed different producers and terminals. Its verdict table could not
establish B4. The corrected bound uses two certificates, four programs
and nine ordered schedule pairs per certificate and program. Everystate
generated 2,310 states and found 2,160 distinct. The alternate fixes
late against early for 248 generated and 228 distinct states.

Seven mutants were caught. They moved delayed reads before EOF, counted
an incomplete list as complete, delayed both first reads, omitted the
prefix, omitted the terminal, left short programs unpaid or collapsed
the loop difference. The checker rejects both a forged done answer on the left
and an omitted terminal answer on the right.
The pin and React 19.3.1 agree on all 72 pairs in both modes. A late
interruption leaves two- and three-read programs unpaid. The late and
early cuts give a completed disagreement for one read and for the loop.
Full and early differ on the terminal for three reads and for the loop.
These classifications retain all serviced results under B4.
