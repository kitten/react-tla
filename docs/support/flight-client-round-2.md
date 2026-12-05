# Plan 9 round 2 evidence

## Build and target

The base is `8cd9c77ff807743952d07cfcb38dc8a090a337aa`.
`pnpm build:flight` built the webpack Node client and server in
development and production from
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The two instrumented
React sources were restored. The release runner verifies React,
React DOM and the webpack binding at 19.3.1, react-reconciler at 0.34.0
and scheduler at 0.28.0. Each run records hashes of its loaded bundles.

## Conformance

`pnpm check:flight-client` ran the following seven fixtures on all four
target/mode combinations. In each process the real server produces the
rows before the Node client receives them. Both use stub manifests.
Binary fixtures split after the ID, inside the payload and before the final newline, including
inside a UTF-8 code point. String fixtures pass intact textual rows.
Development metadata is passed separately and omitted from the projection.
For client consumption the harness holds `setTimeout` callbacks while
leaving Node stream and promise turns live. This excludes the pinned
development profiler's 100ms idle callback, which can independently
initialize a retained model under load.

| Fixture | Checked observation |
| --- | --- |
| `binary-eager-escape` | No prefix settles the root. The complete row resolves the escaped Unicode string |
| `string-lazy-escape` | End retains the unread root model. The first read unescapes it |
| `binary-eager-child` | The root publishes a handle before the child settles. The child settles on its own final delimiter |
| `string-lazy-child` | Both models arrive before any read. Both remain available after end |
| `string-rejected-child` | Only the child rejects with the server digest |
| `binary-missing-pending-child` | End rejects an already subscribed child missing from the received prefix |
| `string-missing-late-child` | A late root read can still expose an absent child, which rejects when read |

All four public words match fixture by fixture. Both pinned runs
additionally check raw parser dispatch, resolution state and when revival
occurs. The same fixture checkpoints are replayed against the internal
model. Each of the four public replays visits 36 distinct states, and each
of the two internal replays visits 48. Both the repository checker and
TLC 1.7.4 passed the six replays and rejected the missing-end and
premature-result controls. The separate `pnpm check:flight` run passed
the six round 1 replays and rejected its truncated control.

## Model checks

The focused run of the repository model and mutant checker passed four
configurations and caught eight mutations. The alternate configuration
changes both capacity and the token alphabet. The zero-explorer-budget
caller can progress through either row order and read before or after
end. TLC 1.7.4 independently passed the four configurations and caught
all eight mutations.

| Configuration | Generated | Distinct | Left on queue |
| --- | ---: | ---: | ---: |
| Work model and public refinement | 3,325 | 1,087 | 0 |
| Public contract | 574 | 304 | 0 |
| Alternate public bounds | 16,083 | 6,776 | 0 |
| Caller at zero explorer budget | 21 | 13 | 0 |

The full `pnpm check` run passed 122 configurations and caught 405
mutants. Comparison with the exact round 1 baseline retained all 515
previous checks and added exactly the 12 focused results above.
`pnpm test` passed 88 tests. LLP references and pairing checked 425
references and 378 properties across 42 LLPs. The checker self-test
passed 20 controls and the existing leaf-mutant suite passed 176 checks.

## Repository gate

The read-only `pnpm check:gate --source both --mode both --host both`
completed with 10,504 rows matching the exact round 1 gate row for row
apart from wall time. It recorded 8,376 passes, eight expected failures
under R-002, 2,120 skips, zero unexpected failures, zero unused allowances
and zero snapshot drift.

Raw local evidence is under `.react/flight-r2/`. No React defect was
established by these fixtures. The server contract, gate allow-list and
snapshots are unchanged. Wire composition, full streaming, Suspense,
wire equivalence and server actions are outside this round.
