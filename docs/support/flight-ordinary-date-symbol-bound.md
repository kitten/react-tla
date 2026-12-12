# Ordinary Date and registry-symbol producer evidence

**Q69 ruling.** Accept the bounded Date and registry-symbol seam in [LLP 0133 B5](../../llp/0133-flight-date-symbol.explainer.md#b5-check-the-joint-producer-and-service-seam-at-a-finite-bound).
The bound is six authored profiles, three successful strong Promise
results (two records and one whole Date or symbol), one shared record,
two registry keys, four regular rows and two definition rows. Root
output precedes result retry. This is not a Q60 cutoff. In a larger
DAG, removing unrelated-looking visits can change the first home, ID
allocation, import cut or listeners reached during a release. No
violation-preserving reduction is supplied. B1–B4 explain the proposed source correspondence outside this
bound, which remains open. The producer row stays open. The ruling preserves
the authored alias loss in R-092.

## Seam and pin correspondence

- The pinned production task create/reaction/retry paths keep result
  IDs 1–3. The Date arms in the destructive renderer at 5197
  (whole result) and 5257 (original parent slot), with the replacer
  at 3567, yield a marker, not a Date home or a new row. The model
  represents epoch by a two-value offset and allocation by materialized
  owner and slot. The real replay checks the exact ISO spelling and
  epochs at extended year +010000.
- The writtenSymbols branch at 5350 and definition emitter at 6203
  allocate IDs 4 and 5 in first-visit order. A whole symbol result uses
  the same reservation map. H's first materialization emits its ordered
  fields, and the other record uses that owner's path. Fresh symbol
  rows go to the import FIFO. The independent safety oracle does not
  use the reservation IDs as logical keys.
- The import stop at 8050 is not a return. The regular loop at 8148
  can write one row after that stop. The Node writer at 195 retains a
  false capacity sample until the flush ends. The model admits all
  prefix cuts allowed by those loop shapes, including cuts not shown
  reachable with the replay's exact byte sizes or callback timings.
  Drain, close and read-side service act at step boundaries.
- Ordered whole-row receipt is the entry seam at client dispatch 6129.
  Date revival at 3248, registry symbol revival at 3113, and the pending
  reference write at 2083 give inline allocation, retained symbol
  recipes and writes to the original slots. Pending writes are modeled
  as wait tokens carrying the row ID with unchanged field positions,
  not observable values. Parse and ready writes are split into separate
  steps when blocked, even if they occur within one native dispatch.
  A foreign H reader waits for its owner. EOF uses close at 6569, which keeps resolved model recipes.
- The model starts at task ID reservation and root enqueue. It does
  not model Node byte partitions, batching of native pings, private
  handler dependency counts or nested callbacks. It assumes demanded
  successful service and normal EOF. No claim is made about Date–Blob,
  binary, long-text values, invalid Dates, sentinel or nonregistry
  symbols, ledgers, diagnostic rows or renderers.

These line locations refer to the committed React blobs at the pin in
LLP 0133. The replay used the pinned instrumented Flight production
bundles. The four resolved production hashes matched the existing
[R-092 pin manifest](flight-date-roundtrip/pin.json). The checkout's
only tracked source diff was the scheduling-profiler flag patch. The
pinned build has ledger support but the fixture invokes none and the
wire parser requires exactly six ordinary data rows.

## Reproduction and verdicts

```sh
docs/support/flight-ordinary-date-symbol/check.sh <workspace-with-pinned-Flight-build>
```

Omit the argument to run only the model and controls. Existing deps
were used with offline pnpm and dependency verification disabled.
Both safety and unsymmetrized fair completion exhausted the same
graph on everystate 0.4.7, with 91,944 generated and 30,666 distinct,
depth 22 and an empty queue. Exploration and final liveness each took
under a second on this machine. Safety used 28 automatic workers.
No symmetry reduces the two result roles or the long and short keys.
The liveness config preserves all safety checks and uses weak fairness
on progress. Nonstuttering actions consume finite obligations
(including at most one drain per nonempty stopped flush), so fairness
rules out settling on a state with progress still enabled.

| Coverage action | Distinct | Generated |
| --- | ---: | ---: |
| Init | 6 | 6 |
| Retry | 450 | 10,248 |
| Flush | 654 | 15,315 |
| Drain | 108 | 11,127 |
| Close | 168 | 6,144 |
| Receive | 6,390 | 18,726 |
| End | 228 | 2,256 |
| Demand | 7,272 | 7,272 |
| Parse | 15,390 | 18,138 |
| Wake | 0 | 2,712 |

Wake reached no globally fresh states first in this coverage run, but
its transitions are reachable. The three reachability probes failed
at their named invariants, as intended. The unpaid reservation,
Date-allocation collapse and wrong-symbol-key mutants failed
ProducerAccounting, AliasObservation and OrderedObservation,
respectively. Removing fairness failed Completes. Blocking regular fallthrough kept the
safety laws but lost the adversarial witness (the false reachability
invariant then passed at 20,226 distinct states).

On Node v24.22.3 the 24 native source traces all conformed with eight
hidden steps allowed between observations. For each of six authors the
replay exercises early subscription on each physical H home (one
accepting, one backpressured) and late subscription after clean EOF on
both homes. In the adversarial case the accepted order is root, long
definition, P model, short definition, Q and R. The first long write
returns false, P is still written, and the already attached observer
of P remains pending until the short definition is delivered. The
accepting reverse order publishes Q immediately on receipt. Own keys,
shared H, repeated root handle, separate results, original registry
keys, Date kinds and epochs, alias loss and reread identity are
asserted on the concrete results. Native conformance compares
normalized wire/recipe observations and publication milestones, not
the client's private pending object. The existing R-092 pinned
Date-only replay including a bare Date root also matched its committed
manifest exactly.

The focused workspace checker reported PASS for the existing
FlightSymbolReserveRefine baseline and its seven mutants. Its global
coverage audit still rejects the pre-existing FlightHintDemand.alt
configuration for a missing alternate mutant. The local reproduction
above and the LLP reference and pairing checks passed independently.


The audit reproduced the exhaustive 30,666-state model and 24 native
traces. Six traces show a pending result before its delayed symbol
definition. The twelve post-EOF subscriptions are separate schedules:
EOF follows receipt of every row, so those subscriptions do not wait
on an undelivered definition. The model permits cuts not separately
shown reachable in the native fixture. Neither the native fixture
nor the model covers the full ordinary DAG row.
