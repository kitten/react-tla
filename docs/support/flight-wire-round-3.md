# Plan 9 round 3 evidence

See [LLP 0093](../../llp/0093-flight-wire.explainer.md) for the proof
scope and the boundary between the model and the React observations.

## Runtime and replay

In each of pin development/production and React 19.3.1
development/production, the server emitted the root before either authored
promise settled. The live consumer committed both fallbacks, then the left
span with right fallback, then both spans. Fresh consumers read the same
captured rows in root/right/left and right/root/left order. The latter
committed left fallback with an already available right span. All three
ended with the same ordered DOM and authored values. The root contains
a dollar-leading multibyte string and the right branch a dollar-leading
ASCII string. Artifacts, data rows, delivery observations, and the pin's
server and parser probes are saved per run.

The ordinary client exports and the React/React DOM server exports
coexist in one Node realm. Only the server bundle loader substitutes
the two server dependencies. The release bundle bytes are unchanged.
The pinned server probes cover allocation and prepared output for all
three data IDs. Client probes verify that incomplete fragments do not
dispatch a data row, missing dependencies are pending, an early child is
retained, and end runs once. Development profiling can initialize an
already retained child before explicit demand. Neither that internal
transition nor elapsed reveal time is part of public equivalence. The
optional development debug channel is captured out of band. A recognized
same-ID main-stream attachment travels with its row.

The public projections, including the DOM checkpoints, match across
the four target/mode combinations. Both checkers accept all four traces
(66 distinct states each) and reject the premature-prefix observation
and a trace truncated before end.

## Model checks

Both the repository checker and TLC 1.7.4 passed the three configs and
caught six mutants. The dollar-prefix mutant fails round-trip without
an order comparison. The arrival-index mutant fails order independence
without a round-trip oracle. The other controls spend an extra explorer
tick, eagerly read an unrequested branch, remove demand for the second
branch, and prevent close.

| Config | Generated | Distinct | Queued |
|---|---:|---:|---:|
| Two branches, 20 explorer events | 21,112 | 10,912 | 0 |
| Alternate alphabet, one branch, 14 explorer events | 604 | 376 | 0 |
| Two-branch caller, zero explorer events | 2,639 | 1,364 | 0 |

Raw evidence is under `.react/flight-r3/`. The [round 2 audit
evidence](flight-client-round-2-audit-fixes.md) and its raw manifest are
unchanged. Server actions and the rest of React's serialisable grammar
are outside this round's verification.

## Repository regressions

`pnpm check` passed 125 configurations and caught 412 mutants. All
528 prior configuration and mutant results remain present. All 88
tests passed, alongside LLP references and pairing, 20 checker controls,
176 leaf-mutant checks, and the existing server and client replays.

The read-only gate across both sources, modes and hosts returned
10,504 rows, with 8,376 passes, eight expected R-002 failures and
2,120 skips. It reported zero unexpected failures, unused allowances
or snapshot drift. The rows match the round 2 run excluding wall time.

## Q53 scope check

[Q53](../decisions.md) qualifies ordinary record identity in the
round-trip comparison only. The historical
[Q52 scope replay](flight-wire-scope.md) remains unchanged. Its
record and backing witnesses still run, including the changed-field
and changed-byte controls.

The full round-trip now has a separate non-identity blocker. With
`{ fruit: new Error("pear") }` and `{ fruit: new Error("plum") }`, no
server error callback fires and the client fulfills the root. On the
pin and React 19.3.1, production emits the same complete bytes for both
values (`0:{"fruit":"$Z"}` followed by LF, hex
`303a7b226672756974223a22245a227d0a`). In both delivery partitions
the decoded `fruit` is an Error with the same generic message. In both
development builds the decoded messages match the different inputs.
The reports store the authored messages, bytes and public decoded
observations in `scope.errorValues`. See [LLP 0093 B8](../../llp/0093-flight-wire.explainer.md#b8-production-error-data-loses-its-authored-message)
for the left-inverse argument. This is Error as data, not a thrown
exception, reordered operation or malformed frame.

The Q53 replay still checks actual fallback, reveal, final observations,
fragment sensitivity and complete end in all four runs. The focused
checker retains the default and alternate configs, the zero-budget
caller and six mutants. The configs again reached 10,912, 376 and 1,364
distinct states with nothing left queued. These checks do not establish
general legal-order convergence. The full repository checker and gate results above are
the earlier round 3 baseline, not new Q53 results.

Run the replay and focused checker from the repository root using the
verified Q52 evidence as the source of the focused runner.

```sh
q53=.react/flight-wire-scope/q53
mkdir -p "$q53/focused"
pnpm check:flight-wire "$q53/replay" > "$q53/flight-wire.log" 2>&1
sed 's@/q52/@/q53/@g' .react/flight-wire-scope/q52/focused-check.mjs > "$q53/focused-check.mjs"
node "$q53/focused-check.mjs" > "$q53/focused.log" 2>&1
pnpm check:llp-refs > "$q53/llp-refs.log" 2>&1
pnpm check:pairing > "$q53/pairing.log" 2>&1
pnpm test > "$q53/test.log" 2>&1
```

The raw reports and check logs are covered by
`.react/flight-wire-scope/q53/SHA256SUMS`.

## Q54 replay

Q54's Error-as-data control runs against the grey-box pin
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and the unmodified production
and development release bundles. The release packages resolve to React,
React DOM and webpack Flight 19.3.1, reconciler 0.34.0 and scheduler
0.28.0. Each report records the actual loaded bundle hashes.

- Production collapses `pear`, `plum` and a detailed AggregateError
  to the same complete row and decoded generic Error, without firing
  `onError` or adding a digest (R-084). Development distinguishes the
  messages and keeps the detailed name, cause, aggregate entry and
  environment, with separately controlled stack filtering and the explicit
  empty-message fallback (R-085, R-086).
- The expanded constructor controls include every typed-array tag,
  ArrayBuffer and DataView, large multibyte text, FormData with a repeated
  name, Blob, both synchronous iteration forms, server lazy evaluation
  and a rendered host element. The element control delivers both real
  development channels, preserving each channel's byte order. The
  ReadableStream controls distinguish object item order from the byte
  sequence and read boundaries of a BYOB stream (R-089). The async
  iterator controls check single-shot and repeatable consumption and the
  return result. The earlier scalar and cyclic graph checks still run.
- The own-undefined-field counterexample uses ordinary successful
  Flight model frames. Both modes of both builds drop the field, beyond
  the Q54 qualifications (R-087). The expected observation is a
  discrepancy control, not a waived failure of the full property.
- Two **independent live** server runs settle left then right and right
  then left. They emit the root before either settlement, preserve each
  actual publication order, commit both fallbacks and then independently
  reveal the first branch. The history-free final DOM is the same in
  both. The history-sensitive fixed-input control commits final outputs
  `1,2` and `2,1` (R-088). It records layout-effect commits in React
  state, not bytes. The synthetic early-child replay is retained as a
  separate parser test. Neither byte-at-a-time delivery nor synthetic
  replay is used to establish the existence of two different server
  schedules.

The historical Q53 raw manifest was verified at SHA256
`991924a9b7d524515f1558784b3c4faaa900029a2a47a18596a688b3c4ec82f5`.
The Q54 evidence is under `.react/flight-wire-scope/q54/`. The
`replay-final/` and `tlc-final/` directories contain real run JSON,
bundle hashes, per-target traces, checker logs and both negative replay
controls. Each checker accepted eight fixture traces at 66 distinct states
each and rejected both controls. The focused model checks retain the
20-event config, alternate alphabet and zero-budget caller (10,912,
376 and 1,364 distinct states, respectively), alongside all six mutants.

```sh
q54=.react/flight-wire-scope/q54
pnpm check:flight-wire "$q54/replay-final"
node "$q54/focused-check.mjs"
pnpm check:llp-refs
pnpm check:pairing
pnpm test
pnpm check
pnpm check:gate --mode both --host both
pnpm check:flight "$q54/server-replay"
pnpm check:flight-client "$q54/client-replay"
pnpm check:self-test
pnpm check:leaf-mutants
```

Use the existing Q53 focused runner with the Q54 paths. For the TLC
cross-check, set `TLA_CHECKER` to `java -cp <TLC jar> tlc2.TLC`,
run the focused runner with a separate output directory and repeat
the replay. The Q54 `SHA256SUMS` covers these reports and check logs.
