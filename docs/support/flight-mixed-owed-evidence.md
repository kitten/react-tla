# Q69 finite ruling for mixed-root owed initialization

This ruling closes two bounded initialized-completion cells, for four fixed caller programs on the
successful production authors at React `f732f2ad70f3`, with the
experimental webpack Node build and no authored ledgers. The exact roots
are the [terminal/surplus fixtures](flight-mixed-iterators-bound.md).
The alternate programs are unchanged.

| Author | Exact root fields in order | Ordered, outcome-independent next calls |
| --- | --- | --- |
| LLP 0156 main | f1 yields `{leaf: A}` and empty text, then returns `{leaf: L}`. f2 yields L and returns 42. Both are fresh single-shot generators. | f1 four, f2 three |
| LLP 0156 alternate | Three fresh single-shot generators. f1 yields `{leaf: A}` and returns undefined. f2 returns L without yielding. f3 yields empty text and returns undefined. | f1 three, f2 two, f3 two |
| LLP 0157 main | f1 is a plain repeatable returning a fresh generator which yields 11 and returns 12. f2 is a fresh single-shot generator yielding 21 and returning 22. | f1 readers A three, B three, C one, then f2 three |
| LLP 0157 alternate | f1 is a plain repeatable returning a fresh generator which yields 11 and 12, then returns 13. f2 is a fresh single-shot generator returning undefined without yielding. | f1 long reader four, f1 distinct short reader one, f2 two |

A is a dollar followed by 1365 ASCII a units and L is 1366 copies of é.
The root and all repeatable reader objects are acquired before any call.
Every numbered call owes exactly one direct production `then`
subscription, in issue order, but as an independent program step. The client
may run ahead of the subscriber or attach to an outstanding pending chunk.
Neither actor waits for an outcome. Listeners return synchronously without
reentry, failure or side effects on Flight. No other observers initialize
the owed chunks.

## Model and source correspondence

`FlightMixedOwed` uses the handle-local ordinal controller of the previous
mixed-root checks. Repeatable readers have independent cursors and a
shared array. Producer jobs append full blocks, in any merge preserving
each handle's order. The model keeps definitions and outline writers,
including the separate text definitions for the first yielded record and
the returned record in single-shot main. Logical addresses are injective
labels for the actual allocator's IDs by field and role. The earlier
word/block correspondence and FIFO premises in LLP 0156 B3–B5 and
LLP 0157 B2–B3 are used here, not re-verified as general wire properties.

The transport is a healthy, main-only, nonpressured writable and an
in-order relay. Bytes fit below the writable high-water mark. Write
advances the accepted FIFO prefix at whole-row granularity, coalescing
header and body as needed. Writable completion can occur after terminal
jobs and acceptance of every row. Dispatch reads the accepted prefix
and may lag behind it. In the main configurations the queue drops each
dispatched head and retains the absolute written and read counts, plus
any definition state needed for decoding and any controller state needed
for readers. The alternate configurations retain the full word. Both
relay EOF only after writable completion and dispatch of the complete
word. EOF is independent of caller actions and neither grants demand
nor initializes resolved models. There is no drain, disconnect, partial
row at EOF, or parser partition claim.

Controller cells distinguish pending, resolved model and initialized
result with a decoded payload. Direct text initializes on dispatch.
Otherwise pending listeners trigger initialization as the cell is
resolved, or a later attachment initializes the lazy model. A C
dispatch latches, resolves its terminal, and enters a bounded loop
that fills reserved surplus cells. No client program action, next
dispatch or EOF interrupts that loop. A post-loop fast result is
already initialized when selected. EOF does not discard retained cells.
See LLP 0155 B2–B7 and LLP 0157 B4–B6.

The alternate programs fold servicing passive listeners into synchronous
resolution and attachment. The main programs additionally track each
served registration, including separate registrations at a shared cell.
Dispatch and close service listeners at the resolved ordinal. Attachment
to a ready or fast cell services just that registration. The check
is about whether every registration is served, with no ordering among
callbacks at a shared cell or on different handles.

Safety checks initialized payloads and site ownership, that subscribed
sites are not left as recipes, that EOF leaves no owed pending site, and
writable/EOF ordering. In main it also checks the per-registration
service accounting. Completion checks a single state with writable
completion, complete dispatch, finished close loops, EOF, all calls
and attachments, and all owed results initialized and registrations
served. Safety is checked without fairness. Completion assumes weak
fairness for producer service, write, dispatch, writable finish, EOF,
close-loop progress, issue and attachment. No state constraints or search
depth limits are used.

## Checks

The lock-matched everystate 0.4.7 binary had SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.

```sh
pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-mixed-owed.mjs <new-report-dir> <native-everystate>
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-mixed-owed-source.mjs <pinned-.react-dir>
pnpm --config.verify-deps-before-run=false --offline check \
  --only FlightMixedOwed --only FlightMixedOwed.alt \
  --only FlightMixedOwedMain --only FlightMixedOwedMain.alt
```

| Exact program | Generated / distinct in each standalone exhaustive pass |
| --- | ---: |
| LLP 0156 main | 143920 / 34143 |
| LLP 0156 alternate | 626263 / 155832 |
| LLP 0157 main | 79555 / 20387 |
| LLP 0157 alternate | 28921 / 8306 |

Each graph independently fails completion when attachment or dispatch
fairness is removed. In both main graphs, removing close-loop, writable
finish or EOF fairness also fails completion. Independently dropping
service at dispatch, close fill, or inline attachment fails safety in
both main graphs. The shared checker registers all twenty controls.

Every graph witnesses nonpending but uninitialized at EOF, all
results initialized before writable finish, pending attachment, and
both reserved and fast surplus on f1. Repeatable main also witnesses
two separately served calls sharing the same reserved surplus ordinal.

Eleven pinned public-API samples capture the literal source bytes,
check writable finish and close, and replay the bytes through client
EOF. Each reserved sample issues all calls before dispatch and attaches
the first listener while pending, with the rest after EOF. Each late
sample issues and attaches after EOF. The two early main samples attach
every listener before dispatch. The repeatable main retained sample
calls the first reader before dispatch and the two peers after EOF.
The late and split samples inspect a lazy terminal before attachment.
All samples check exactly one service per designation, initialized
payloads and retained versus fast wrapper identity and shape. These
positive samples do not prove source fairness or exhaustive trace
conformance.

The checked scope is initialized owed completion for these two exact
main/alternate pairs under the stated premises. Other caller programs,
rejecting paths, native failures, cross-buffer behavior, callback order,
composition and Q61 remain outside this evidence.
