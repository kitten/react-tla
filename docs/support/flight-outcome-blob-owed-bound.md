# LLP 0158 outcome Blob iterator bound

[LLP 0158 B35](../../llp/0158-flight-blob-leaves-mixed-root.explainer.md#b35-check-single-shot-blob-outcomes-with-terminal-and-surplus-demand)
checks a finite slice of B12 at base `43c00e1` and React
`f732f2ad70f3`. The root has one single-shot field, with one whole
native Blob yield, a distinct whole native Blob return, one reader,
and no other fields. Both blobs have one positive read window in the
primary profile and two in the alternate. Each read list ends in done.

## Q69 finite ruling

| Iterator evidence cell | Bounded result |
| --- | --- |
| Calls through terminal | `OutcomeSafety` checks both ordinal results with their own Blob dependencies. A terminal write is not terminal initialization, and the terminal result can initialize before the item. |
| Surplus calls | `SurplusSafety` checks two more calls, including an extra reserved before the latch and initialized by the close fill or a later subscription, and a fresh post-close result with undefined value. The close loop is not held up by a blocked terminal result. |
| Completion | `OwedCompletion` checks clean EOF plus all four actual result initializations, under the stated fairness and owed program. `WireSafety` checks the holder/definition/model seam, outline before C, and close and drain guards. |

This ruling closes these three cells in LLP 0158 only, at the two checked
profiles. The [separate callback ruling](flight-blob-outcome-callback-evidence.md)
covers one selected ordinal at a time. The [separate slicing ruling](flight-outcome-blob-slices.md)
covers six exact words and their landmarks. Composition remains open.
No proof of arbitrary byte partitions, pressure, exact batch order,
or equality of separate and composed runs is attempted. The profile
adds no Q60 cutoff, no wider producer-role support and no Q61 lift.
It does not cover X, multiple handles/readers/items, mixed roots,
Dates or other leaves, abnormal paths or other read cardinalities.

## Evidence

Run with lock-matched dependencies and locally stamped artifacts, without
installing or rebuilding.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightOutcomeBlobOwed --only FlightOutcomeBlobOwed.alt --timings
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node scripts/check-flight-outcome-blob-source.mjs <local-.react>
```

Native everystate 0.4.7 exhausted both configurations with all invariants
and the temporal property together, no symmetry or state constraints.

| Configuration | Generated | Distinct | Queue remaining |
| --- | ---: | ---: | ---: |
| `FlightOutcomeBlobOwed.cfg` | 117,251 | 28,569 | 0 |
| `FlightOutcomeBlobOwed.alt.cfg` | 206,865 | 49,166 | 0 |

`outcome-blob-owed.mutants.mjs` registers seven negative controls and five
reachability controls across the two configurations. They detect early
writable close, premature publication, wrong-owner release, discarded
terminal value, return leakage to fast surplus, an omitted close loop
and an unserved last attachment. The witness runs reach both orders of
settlement, a settled extra while the return is blocked, reserved and
fast extras in one completed run, and a reserved extra still unparsed
after EOF.

The replay uses a generator and two fresh native Blobs, no authored
React calls, and the public webpack Node production server and client.
A replay-only host-read shim gates actual byte windows. The server
produces real retry and flush bytes, with one order where the yield
model precedes C and both orders of model arrival after C. The scanner
checks real IDs, markers, outline/close and block order. A separate
client receives those bytes in FIFO order and checks blocked versus
settled calls at the selected cuts, done bits, freshness, Blob MIME
and byte content. It samples all-early reservations, mixed reservation
and fast paths, delayed attachment to a reserved extra, and demand
after EOF.

There were 48 replays with whole rows or one-byte fragments. The 24
fragmented replays conformed to finite abstract traces with zero hidden
steps and one premature-result trace was rejected. Row actions and read
steps in these traces are reconstructed from the producer cuts, not
native instrumentation. Replay fragmentation is source evidence for
these inputs only, not closure of the slicing cell or a live
backpressure check.
