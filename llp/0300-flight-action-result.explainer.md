# Standalone data-only Flight result replay

**Type:** Explainer
**Status:** Draft
**Systems:** Action, Node webpack, source correspondence, webpack Node Flight result delivery

## Intent and status

Model the receipt and completion observations for the standalone
result-leg bound recorded in R-107. B5 and B6 independently grade fresh
captures at their measured lengths, including a third record shape.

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

<a id="b5"></a>
### B5: Receive the actual offsets of a fresh capture

TLA tree/l4/flight-action-result/TraceActionResult.tla#IndexedReceipt

For each capture and schedule, use its byte length as the size of the
existing Receipt predicate. An incoming Node data event supplies the
offsets of its view in the original buffer. Compare the bytes against
an independent copy. Check the entire prefix after every event. Check
a whole write, one byte per write and a separate two-write replay at
every interior UTF-8 boundary. For the last schedule the first write
must end at the requested cut. The four-byte pear supplies three cuts.
The added record has six cuts across `é`, `☕` and `🌿`.

<a id="b6"></a>
### B6: Observe the fields after both prerequisites

TLA tree/l4/flight-action-result/TraceActionResult.tla#JointResult

The runner records the relative order of received writes, completion
of the Node stream, resolution of the public root promise and the
application observation after their joint wait. It imposes no order
between root resolution and EOF. The model reuses CompletedProjection
for pear and ready and independently specifies the third record's
ordered keys and values. It checks measured event order at the final
step. It does not infer when the internal parser made a value ready.

## Boundary contract

The model starts with an existing capture from the trusted callable.
Manifest resolution and the public pre-hydration form correspondence
remain outside the result leg.

## Sources

- The [runner](../scripts/flight/replies/action-result.mjs) and
  [Action evidence](0294-flight-ordinary-reply.explainer.md#action-correspondence) establish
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

The model covers the existing finite result-leg bound in R-107. A cutoff argument
cutoff for additional records or schedules remains open.

## Verification and completion

For the current pin and release, after building both bundles run

```sh
for target in pin release; do
  for mode in development production; do
    pnpm flight action-result --mode "$mode" -- "$target" . || exit 1
  done
done
```

Across the four processes the runner checks 12 captures and 60 replays.
Each process rejects a skipped offset, an observation at the EOF event,
an observation at the root event and reversed fields. The two early
observations violate the strict order required of a joint wait.
[R-129](0004-conformance-and-verification.explainer.md#r-129) covers the
actual traces only. Omitting an adjacent byte from a multibyte character
can invalidate UTF-8. Shortening the record can remove an observed field
or shift the byte cut. Keeping just the differing offset and its neighbours
does not establish a cutoff argument reduction.

### Historical profiles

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
remain the inputs to the 344-state check. B5 and B6 use the current observed lengths directly. The
historical profiles still describe only their original inputs.
