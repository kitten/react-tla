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
in one step. One-byte receipt advances by one offset on receipt transitions.
The step property permits a zero increase for steps that leave the
prefix unchanged.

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

- The [runner](../scripts/flight/replies/action-result.mjs) and
  [Round 4 evidence](0294-flight-ordinary-reply.explainer.md#action-correspondence) establish
  the concrete source, receiver and completed observations.
- [R-107](0090-flight.explainer.md#r-107) records the credited bound
  and public Node form correspondence gap.

## Invariants

Receipt, CompletionAfterEOF and CompletedProjection cover the received
prefix, EOF prerequisites and final ordered projection.

## Model

An initial choice selects one of the two captured records and one of
the two schedules at the fixed historical profile length for that
record and build. Build choices with the same length for the same
record share a state.
For pear and ready respectively, the historical model lengths are
73 and 67 in pin development, 73 and 69 in release development, and
52 and 48 in both production builds. Offsets stand for positions in
the fixed capture. From each initial choice, receipt advances to full
length and enables close. Close enables the final observation. The tracked prefix,
EOF and ordered key/value sequence describe the replay observations.
B1 supplies concrete evidence for actual bytes, UTF-8 cuts and decoder
behavior. The runner checks the ordered writes and awaits the combined
root and EOF observation. It does not establish an internal decoder
step per write or root fulfillment after EOF. The model assigns the
projection at observation and abstracts away the parser and callable. Each abstract run models a single replay.

## Rulings

The model covers the existing finite result-leg bound in R-107. A [Q60](0003-sources-and-rulings.explainer.md#q60)
cutoff for additional records or schedules remains open.

## Verification and completion

Run from archived tree `9f29778a` with `artifacts` pointing to a
lock-matched checkout with that tree’s stamped React pin
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and installed release
19.3.1 artifacts. The current launcher’s `pin` target follows the
newer workspace pin.

```sh
for target in pin release; do
  for mode in development production; do
    NODE_ENV="$mode" pnpm --offline exec node --conditions=react-server \
      scripts/check-flight-action-result.mjs "$target" "$artifacts" || exit 1
  done
done
```

Use `pnpm check --only FlightActionResult --workers 1` in the current
workspace with lock-matched Everystate 0.4.7. The named controls change receipt order, batch the one-byte schedule,
close before full receipt, allow observation before EOF, reorder the
projected fields, change the total or omit the observation.

Everystate 0.4.7 exhausted 344 distinct states and all seven controls
triggered their designated properties. The lock-matched runtime rerun
completed eight captures and 16 replays across the four builds.

The runner records fresh lengths and digests and checks the projection
on each replay. Development payloads include serialized timing data.
Reruns of the historical pinned development build produced pear
captures of 72 or 73 bytes and ready captures of 68 or 69 bytes with
the recorded client and server bundle hashes. The fixed model lengths
remain the inputs to the 344-state check. Extending the model evidence
to fresh development captures requires length-indexed correspondence
or a cutoff argument.
