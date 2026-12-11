# Q69 finite ruling for LLPs 0145, 0147 and 0148

This ruling closes three bounded cells of the shared iterator-family row at the
exact profiles below. The cells are terminal calls, surplus calls and
completion. It does not close a producer row or the whole iterator
family. Word/blocks/slicing and composition/Q61 stay open. The
[separate callback ruling](flight-text-yield-return-callback-evidence.md)
covers only terminal ordinal three.
There is no Q60 cutoff claim.

## Profiles and properties

Use React `f732f2ad70f3`, webpack Node production, one native async
generator and one reader of its single-shot iterator. The root component
issues `prefetchDNS('https://example.test')`. The generator issues
`prefetchDNS('https://second.test')` before its first suspension, then
yields `'é'.repeat(2048)` (4096 bytes) and the empty string. There are no
record items. Both yields use the stream's text rows at ID 1.

| LLP | Authored return | Writer 2 | Terminal parse reads |
| --- | --- | --- | --- |
| 0145 | `42` | `2:42` | 2 |
| 0147 | fresh `{leaf: 42}` | `2:{"leaf":42}` | 2 |
| 0148 | `'é'.repeat(1366)` | `2:"$3"` after text pair 3 | 2, 3 |

All three profiles use `1:C"$2"`. The first two ordinals yield the
items, ordinal three initializes the terminal result, and ordinals four
and five are surplus. The safety checks enumerate all modeled orders
up to five `next()` calls and state-changing resolve attachments with
no fairness. `TextYieldReturnSeam` pins stream and writer IDs and
concrete read sets. `BoundedOwnership` also checks ordered outcomes,
writer-object ownership, distinct result objects and the controller
cursor, close and wake laws. A reserved surplus is filled by the close
loop and reads no chunk. It initializes either in the loop with an
attached resolve listener or at a later attachment. An unreserved
post-close surplus initializes on the fast path, also without a read.

In each alternate configuration, `BoundedCompletion` adds weak
fairness of the producer, flush, drain and read steps, the client
close loop and wake end, calls through ordinal five, and each owed
state-changing resolve attachment. It requires joint actual writable
close, dispatch of the two hints and the complete regular word,
finished client close loop, initialized writer and all five
initialized results. This is not a claim of application callback
delivery or progress without those premises.

## Model and source seam

The three `FlightTextYield*Bound` modules reuse the existing surplus
producer/transport/controller composition. The checked cfgs set
`NItems=2`, `Recs={}`, `NCalls=2`, `Gap=1`, `Repeats={}`,
`NRoot=2`, `Accepting=FALSE`, `View=8`, `HDirect={}`,
`RDirect={3}`, `Prefix=Want=0`, `Calls=NeedCalls=5` and
`NeedThens={1,2,3,4,5}`. Entry 3 has a direct content chunk and entry
4 has zero-length content. Only LLP 0148 has a return definition
pair. A write-bearing entry can sample either host return because
`Accepting=FALSE`. Byte sizes are normalized and the FIFO decoder consumes a text
pair in one Read. The model separates writable close from decoding
`C` and does not check byte partitioning or real Node pressure-cut
reachability. In particular, the empty entry in pinned React needs
lookahead into the next row before it dispatches.

LLP 0145 B3–B5, LLP 0147 B3–B5 and LLP 0148 B4–B7 describe the pinned
allocation, wire and terminal parse. LLP 0155 B2–B7 describes the
controller steps shared with the other return families. The production
runner checks exact captured bytes, then replays them to the pinned
client. It checks the literal dispatched rows, root acquisition, EOF,
distinct chunks and wrappers, payloads and whether each surplus wrapper
has its own `value` key. It checks that the empty row does not dispatch
at the end of its header, then feeds the first byte of the following row
and checks that only the empty row dispatches.

For each return, three projected traces conform to `FlightSurplusNext`.

- Reserve and attach through ordinal four before the yields, then call
  ordinal five after EOF.
- Make all calls after EOF.
- Reserve through ordinal four before the yields, but defer its
  attachment until after EOF. Then call ordinal five.

`EndWake` marks return from the synchronous listener in the projection.
These observations check the controller seam, not the internal read-set
instrumentation or a transport-step bisimulation.
The model admits program steps during a wake, but these pinned traces
have no reentry. Other authored values, per-byte delivery, other hint
programs, other reader counts, exceptions, and arbitrary callback code
are not covered by the bounded ruling.

## Reproduce

Use existing lock-matched artifacts and the stamped React production
build. The model runner uses native everystate 0.4.7, separate safety
and liveness runs, and `-coverage 1`. Safety uses `-workers auto`.
The verified native binary SHA-256 was
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.

```sh
pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-owed-returns.mjs --text-yields <new-report-dir> <native-everystate>
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-owed-returns-source.mjs <pinned-.react-dir> \
  <new-report-dir> <native-everystate> --text-yields
```

All six positive queues exhausted.

| Profile | Safety and completion | Generated / distinct in each | Depth |
| --- | --- | ---: | ---: |
| Scalar | PASS | 343069 / 124196 | 56 |
| Inline record | PASS | 343069 / 124196 | 56 |
| Long text | PASS | 499893 / 163982 | 59 |

All nine pinned production traces conformed.

All 18 controls produced the expected named violation, six per profile.
The shared controls exclude a mixed complete program or the reserved
late-attachment route as negated reachability checks. Fault controls
remove the terminal's writer read, assign it to a surplus, remove Read
fairness or stop owing the terminal attachment. Safety and completion
are registered separately with the tree suite and the controls name the
configuration they mutate.
