# Q69 finite ruling for callbacks on successful record-yield returns

This ruling closes the **attachments and callbacks** cell in each of
LLPs 0152–0154 only
at the terminal ordinal of the four exact programs below. It uses the
author, host and writer ownership of the
[owed-return profiles](flight-owed-returns-bound.md) and the selected-cell
callback program of [LLP 0126 B13–B14](../../llp/0126-flight-iterator-producer.explainer.md#b14-deliver-callbacks-on-a-successful-outlined-return).
It neither changes the earlier bounded completion claim nor equates
settlement with callback invocation.

React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, webpack Node production.
One native async generator yields a fresh `{leaf: '$' + 'a'.repeat(1365)}`
after suspension. There is one component DNS hint for
`https://example.test` and no generator hint. The item text is at ID 2,
the item row at stream 1, the writer at ID 3, and the terminal row is
`1:C"$3"`. One retained reader issues four zero-argument `next()`
calls, in order. Only the ordinal-two cell receives attachments.

| Bounded family cell | Terminal own `value` | Writer at 3 | Optional text at 4 |
| --- | --- | --- | --- |
| LLP 0152 | `42` | `42` | No |
| LLP 0153 | fresh `{leaf: 42}` | `{"leaf":42}` | No |
| LLP 0153 | fresh `{leaf: 'é'.repeat(1366)}` | `{"leaf":"$4"}` | Yes |
| LLP 0154 | `'é'.repeat(1366)` | `"$4"` | Yes |

## Correspondence and scope

The owed-return model supplies the fixed prefix and dependencies, not
callback events. The callback model starts at root acquisition and
steps at each later dispatch (item definition, item, optional return
definition, writer, C), with EOF separate. No dispatch before C can
complete the terminal. At C the iterator controller wraps the ready
reference in an iterator-result recipe. Its dependencies already have
rows, and the admitted reads initialize synchronously without blocking.
With a pending resolve list, the cell initializes before the detached
list wakes. Without a list, it remains a recipe until a later attachment.
See LLPs 0152–0154 B4 and LLP 0160 B2–B7 for the pinned source seams.

The repeated function, distinct marker, and repeated function again
are separate direct registrations. The first execution of the repeated
function registers directly on the same cell and receives the nested
grant before that parent invocation finishes. A separate native
subscription adds an assimilation action and a later reaction. The
model allows action interleavings between atomic dispatches and
attachments, not inside a synchronous wake. Some modeled placements
of external actions and jobs are not Node schedules. The liveness
result assumes weak fairness for root, dispatch, EOF, calls, direct
attachments, subscription and both native jobs. It is not a source
fairness or transport claim.

The source runner reuses the owed-return pinned server capture, asserts
the exact word, and feeds the pinned production client bytewise.
The client probe locates dispatch and EOF, while callbacks are actual
public `then` registrations and native Promise reactions. The callbacks
check the exact result shape, own `value`, one argument, undefined
receiver and shared wrapper identity within the selected cell. Driver
snapshots record phase and observed invocations, not internal
registrations. A microtask fence locates assimilation separately from
reaction. Per word it checks all three direct registrations before C,
registration after writer receipt but before C, deferred registration
after C before EOF, a split list with the later two attachments after
the native reaction, and post-EOF issue and attachment.

No credit is claimed for other authors or payloads, hints, word
generation, arbitrary byte partitions, other sites' delivery, cross-cell
reentry, throwing listeners, rejecting or blocked outcomes, development,
renderer composition or Q61, or a Q60 cutoff. In particular this does
not cover the shared text-yield return row of LLPs 0145/0147/0148.

## Reproduction and results

```sh
pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-iterator-callbacks.mjs --returns <new-model-report-dir>
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-iterator-callbacks-source.mjs --returns \
  <pinned-instrumented-.react-dir> <new-source-report-dir>
```

Everystate 0.4.7, native SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.
Four workers with action coverage, no symmetry. Both configurations
exhaust per word with zero queued states.

| Profiles | Generated / distinct per safety or fairness run | Depth |
| --- | ---: | ---: |
| Scalar and inline record | 1200 / 517 | 17 |
| Long record and long text | 1354 / 573 | 18 |

Each word detects dropped repeated registration, reverse wake, incorrect
argument, displaced nested delivery, premature reaction, omitted reaction
fairness and a wake on writer receipt. Two additional controls witness the
three pending registrations after writer receipt and an unread reserved
recipe after C before EOF. The shared checker registers the long-record
model and all nine controls. The pinned client gives 20 conforming traces
and rejects 12 altered traces (early delivery at the writer, reordered
nested delivery and a dropped registration for each word). The original
24 callback model runs, ten controls and 54 source traces with two
negative controls also pass with no change in the legacy state counts.
