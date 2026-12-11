# Q69 mixed-root owed initialization evidence

This checks joint completion for two fixed caller programs on the existing
successful production alternate authors, at React `f732f2ad70f3` with the
experimental webpack Node build and no authored ledgers. It does not reopen
terminal or surplus rulings or claim completion for all callers on either
alternate author.

| Author | Exact root fields in order | Ordered, outcome-independent next calls |
| --- | --- | --- |
| LLP 0156 alternate | Three fresh single-shot generators. f1 yields `{leaf: A}` and returns undefined. f2 returns L without yielding. f3 yields empty text and returns undefined. | f1 three, f2 two, f3 two |
| LLP 0157 alternate | f1 is a plain repeatable returning a fresh generator which yields 11 and 12, then returns 13. f2 is a fresh single-shot generator returning undefined without yielding. | f1 long reader four, f1 distinct short reader one, f2 two |

A is a dollar followed by 1365 ASCII a units and L is 1366 copies of é.
The root and the two repeatable factory results are acquired before calls.
Every numbered call owes exactly one direct production `then`
subscription, in issue order, but an independent program step. The client
may run ahead of the subscriber or attach to an outstanding pending chunk.
Neither actor waits for an outcome. Listeners return synchronously without
reentry, failure or side effects on Flight. No other observers initialize
the owed chunks.

## Model and source correspondence

`FlightMixedOwed` uses the handle-local ordinal controller of the previous
mixed-root checks. It keeps both repeatable cursors and their shared array.
It retains rows omitted by the earlier repeatable projection. In particular,
the scalar 13 writer precedes its C, and the single-shot word keeps both the
record's text definition and the long return's writer and text definition.
Producer jobs append their full blocks, in any merge preserving each
handle's order. Abstract addresses are injective labels for the actual
allocator's IDs by field and role. The earlier word/block correspondence
and FIFO premises in LLP 0156 B3–B5 and LLP 0157 B2–B3 are used here, not
re-verified as general wire properties.

The transport is a healthy, main-only, nonpressured writable and an
in-order relay. Bytes fit below the writable high-water mark. A write
advances the accepted FIFO prefix at whole-row granularity, coalescing
header and body as needed. Once terminal jobs have consumed their producer
debt and every queued row has been accepted, writable completion can occur.
Dispatch reads the accepted prefix and may lag behind it. The relay signals
client EOF only after writable completion and dispatch of the complete
word. EOF is its own step and neither grants demand nor initializes
resolved iterator-result chunks. This is a projected source transport
with no drain, disconnect, partial row at EOF, or parser partition claim.

Controller cells distinguish pending, resolved model and an initialized
result with a decoded payload. Direct empty text initializes on dispatch.
Otherwise pending listeners trigger initialization as the cell is
resolved, or a later attachment initializes the lazy model. The result
decoder uses the earlier text/writer rows for the outline references.
A C dispatch latches, resolves its terminal, and enters a bounded loop
that fills any reserved surplus with the undefined model. No client
program action, next dispatch or EOF interrupts that loop. Wake and return
from passive listeners are folded into each synchronous resolution step.
A post-loop fast chunk is already initialized when selected. EOF does not
discard retained cells, including the repeatable reader's shared first
item. See LLP 0155 B2–B7 and LLP 0157 B4–B6.

Safety is checked without fairness. It checks initialized payloads and
site ownership, that subscribed sites are not left in the resolved
model state, that EOF leaves no owed pending site, and writable/EOF
ordering. Completion checks a single state with writable completion,
complete dispatch, finished close loops, EOF, all seven calls and
attachments, and all seven results initialized. Weak fairness is assumed
for the finite producer service, write, dispatch, writable finish, EOF,
close-loop progress, and the two independently enabled caller actions.
No state constraints or search depth limits are used. The checker
permits quiescence and tests progress separately.

## Checks

The lock-matched everystate 0.4.7 binary had SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.

```sh
pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-mixed-owed.mjs <new-report-dir> <native-everystate>
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-mixed-owed-source.mjs <pinned-.react-dir>
```

| Exact program | Generated / distinct in each exhaustive pass |
| --- | ---: |
| LLP 0156 alternate, ordered single-shot | 540709 / 155832 |
| LLP 0157 alternate, ordered repeatable | 25676 / 8306 |

In both programs, independently removing attachment fairness or dispatch
fairness permits noncompletion. Reachability checks find all five
witnesses in each graph. In particular, all calls can be nonpending at
EOF with a result still uninitialized, and all calls can instead be
initialized before the writable finishes. The other three witnesses
show a listener attached to a pending site and both reserved and fast
surplus on f1.

Four pinned public-API samples capture the literal source bytes, check
writable finish/close, and relay whole rows to the pinned client through
EOF. The reserved run attaches its first listener while pending and the
rest after EOF. The late run issues all calls after EOF. Both verify the
lazy terminal before attachment and every initialized result afterward.
The samples also check reserved versus fast wrapper shape and repeatable
first-item aliasing. These are positive source samples of the projected
steps, not proofs of source fairness or exhaustive trace conformance.

The main authors, other caller programs on the alternates, rejecting
paths, callback delivery as a separately checked property, composition,
and any broader cell remain outside this evidence.
