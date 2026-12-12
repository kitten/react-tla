# Standalone data-only Flight result replay

**Type:** Explainer
**Status:** Draft
**Systems:** Round 4, Q18, Q68, webpack Node Flight result delivery

## Intent and status

Model the receipt and completion observations for the standalone
result-leg bound recorded in R-107.

## Behaviour

### B1: Capture and replay the selected callable's result

Prose-only. A trusted, already selected local callable returns a record
for each of two inputs. The public webpack Node renderer captures each
record into a complete byte sequence using an empty manifest. Replay
that capture into two independent public webpack Node consumers, once
as a complete write and once as one-byte writes in FIFO order. The runner
checks the actual slice sequence and awaits both the root and normal EOF.

### B2: Receive the capture in order

TLA tree/l4/flight-action-result/FlightActionResult.tla#Receipt
and TLA tree/l4/flight-action-result/FlightActionResult.tla#OneByteSteps

At every observation the received offsets form a prefix of the capture.
Whole-write receipt advances from an empty prefix to the entire capture
in one step. One-byte receipt advances by one offset per step.

### B3: Observe the ordered result after complete receipt and EOF

TLA tree/l4/flight-action-result/FlightActionResult.tla#CompletionAfterEOF
and TLA tree/l4/flight-action-result/FlightActionResult.tla#CompletedProjection

Normal EOF follows full receipt. The completed observation represents
the joint wait for the root and normal EOF. It preserves the ordered
field names and values for the selected capture, including its receipt
label, total and acceptance flag.

### B4: Reach the completed observation

TLA tree/l4/flight-action-result/FlightActionResult.tla#EventuallyObserved

With weak fairness of receipt, close and observation, each selected
capture and delivery schedule reaches completion.

## Boundary contract

The model starts with an existing capture from the trusted callable.
Manifest resolution and the public pre-hydration form correspondence
remain outside the result leg.

## Sources

- The [runner](../scripts/check-flight-action-result.mjs) and
  [Round 4 evidence](../docs/support/flight-actions-round-4.md) establish
  the concrete source, receiver and completed observations.
- [R-107](../docs/support/rulings.md#r-107) records the credited bound
  and public Node form correspondence gap.

## Invariants

Receipt, CompletionAfterEOF and CompletedProjection cover the received
prefix, EOF prerequisites and final ordered projection.

## Model

An initial choice selects one of the two captured records and one of
the two schedules at the observed byte length for each build. Build
choices with the same length for the same record share a state.
Offsets stand for positions in the fixed capture. The tracked prefix,
EOF and ordered key/value sequence describe the replay observations.
B1 supplies concrete evidence for actual bytes, UTF-8 cuts and decoder
behavior. Each abstract run models a single replay.

## Rulings

The model covers the existing finite result-leg bound in R-107. A Q60
cutoff for additional records or schedules remains open.

## Verification and completion

Run the four replay cells described in the Round 4 evidence and use
`check --only FlightActionResult --workers 1` with the lock-matched
Everystate 0.4.7. The named controls change receipt order, batch the one-byte schedule,
close before full receipt, allow observation before EOF, reorder the
projected fields, change the total or omit the observation.

Everystate 0.4.7 exhausted 344 distinct states and all seven controls
triggered their designated properties. The lock-matched runtime rerun
completed eight captures and 16 replays across the four builds.
