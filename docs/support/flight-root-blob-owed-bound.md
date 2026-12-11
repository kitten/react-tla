# LLP 0159 root Blob iterator bound

[LLP 0159 B37](../../llp/0159-flight-blob-root-fields.explainer.md#b37-check-the-root-blob-grant-with-a-finite-successful-iterator-program)
checks a successful `MX1` iterator with one direct Blob and one exact
native Promise-of-Blob root field, on the pinned webpack Node main
production path, ledgers on without authored ledger use. The base is
`5baac2a` and the React pin is `f732f2ad70f3`.

## Exact scope eligible for Q69

| Iterator cell | Checked slice |
| --- | --- |
| Calls through terminal | One reader, one or two ordinary inline-record items, absent return payload, eager root subscription, arbitrary non-reentrant call and attachment cuts at logical-row and controller boundaries. No iterator demand until the direct Blob grants root. C may arrive before that grant. |
| Surplus calls | Two more ordinals per reader in the same profiles. Includes reserve before C, late attachment to a loop-filled cell, and post-loop fast allocation. The mixed witness requires listener initialization of a reserved extra and a distinct fast result in the same completed run. |
| Completion | Joint writable close, full FIFO receipt and clean EOF, root and Promise result readiness, finished close loop, and initialized results for every owed call. Weak fairness for positive and done reads, task fulfillment and retries, iterator production, flush and receipt, and the listed controller/program obligations. |

These are three bounded candidates in LLP 0159 only. The other three
cells are not eligible. The model starts at a logical-row alphabet, and
does not check byte partitions, pressure, callback delivery or order,
composition equality or Q61. It is not a Q60 cutoff. No producer row,
other iterator family, rejecting or abnormal path, multi-reader
controller, other return writer, nested placement, lazy-root demand,
or development profile is covered.

## Model and source correspondence

The model queues the X and root rows in the first job and the Promise
holder row in its retry. One job queues each Blob block in order after
its holder. A queued row must flush before it can be received, and
EOF cannot overtake receipt or initialize a result. The direct model row
grants the root to the otherwise unchanged LLP 0155 controller.
The result Blob model instead contributes to the separate Promise-result
readiness test. This abstracts the relevant B2–B9 jobs, guards, debt
and grants. Independent sender/receiver steps can interleave. Byte
encoding, exact ID allocation and concrete accepting-writable batches
are not model dimensions.

Using the public Node APIs, the replay supplies actual production flush
bytes with gated native Promise fulfillment, generator outcomes and
Blob host reads. It checks the fixed source IDs and references, positive
window contents, and equal type and bytes at the two distinct Blob
destinations. It samples three producer orders per profile, both whole
rows and one-byte fragments, and a mixed/earliest-available demand
program and a post-EOF program. The early-grant trace control must be
rejected. The conform traces project the replay into legal abstract
steps. Specifically, they reconstruct reads, retries, row flushes and
close-loop microsteps at the model boundary. They do not instrument
those microsteps in React or carry the model's exhaustive quantifier to
the pin. The runtime oracle checks observed root/result readiness and
the actual payload and done bit at each sampled ordinal.

## Reproduction

Use the existing lock-matched dependencies and stamp-matched React
artifacts. No install, rebuild, or fetch is needed.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightRootBlobOwed --only FlightRootBlobOwed.alt --timings
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node scripts/check-flight-root-blob-source.mjs <local-.react>
```

For action coverage run the lock-matched native everystate 0.4.7 in
`tree/l4/flight-wire` with `-workers 4 -coverage 1 -config <config> FlightRootBlobOwed.tla`.
Both configurations exhausted the queue, with the same invariants and
fairness property and no symmetry or state constraints.

| Config | Items / windows per Blob | Generated / distinct |
| --- | --- | --- |
| `FlightRootBlobOwed.cfg` | 1 / 2 | 496,639 / 197,351 |
| `FlightRootBlobOwed.alt.cfg` | 2 / 1 | 4,905,201 / 2,096,412 |

Selected action coverage (distinct / generated) verifies that the
gates and both parts of the close path were exercised.

| Action | 1 / 2 profile | 2 / 1 profile |
| --- | ---: | ---: |
| ReadBlob | 168 / 41,544 | 176 / 307,264 |
| RetryBlob | 66 / 13,848 | 108 / 153,632 |
| Receive | 20,679 / 86,647 | 100,825 / 680,873 |
| ReceiveEOF | 960 / 12,520 | 9,180 / 234,540 |
| Demand | 36,306 / 51,628 | 348,054 / 483,336 |
| Attach | 122,694 / 147,390 | 1,523,144 / 1,784,884 |
| Loop | 7,370 / 7,700 | 55,754 / 59,780 |
| EndWake | 7,073 / 8,525 | 56,029 / 73,411 |

Nine controls were caught. These are early root grant and early writable
close by `HolderSafety`, a dropped C by `TerminalSafety`, a repeated
terminal row in the surplus loop by `SurplusSafety`, removed EOF and
last-attachment service by `OwedCompletion`, and three forbidden
witnesses by `ExcludeWitness`. The latter reach mixed surplus routes,
C before root grant, and terminal settlement before Promise-result
readiness. The pin had 24 public replays, 12 conforming traces and
one rejected trace control.

The earlier Date–Blob B8 evidence is unchanged. Its two delivery
configs and six controls passed a focused rerun. Its replay still
passes 858 schedules and 45 conforming traces with two rejected
controls after extracting the shared bundle loader and row scanner.
