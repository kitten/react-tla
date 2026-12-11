# Q69 ruling for LLPs 0152–0154

Support **terminal calls**, **surplus calls** and **completion** for the
exact four-call owed profiles below. The completion cell means writable
close, dispatch and initialized owed results under the stated service
and caller premises. It does not mean application callback delivery.
Do not promote the word/blocks/slicing, attachments/callbacks or
composition/Q61 cells from this batch. No general source liveness,
arbitrary byte partitions, cross-reader behavior or Q60 cutoff follows.

## Checked profiles

At React `f732f2ad70f3`, use the successful webpack Node production
single-shot family, one root hint and one record item after suspension.
The concrete item is a fresh `{leaf: longString}` with a leading dollar
and 1365 ASCII `a` units. The return is `42`, a fresh `{leaf: 42}`, a
fresh `{leaf: longString}` with 1366 copies of `é`, or that last
string itself. All runs use one root `prefetchDNS` and no generator hint
or consumer reentry. The machine also admits program steps during a
wake, but the paired source traces do not exercise them.

The exact transport parameters come from the existing three owed cfgs
and the explicit overrides in the runner. Common parameters include
`NItems=1`, `Recs={101}`, `NCalls=1`, `Repeats={}`, `NRoot=2`,
`View=8`, `Accepting=FALSE`, `Prefix=Gap=Want=0`, `HBytes={102}`
and no direct entries. Byte sizes are normalized. A Read of a text pair
dispatches a whole row, not a parser step at every byte. Each run has
`Calls=NeedCalls=4` and `NeedThens={1,2,3,4}`.

| Return | Resolved writer | Terminal read IDs | Extra return object |
| --- | --- | --- | --- |
| Scalar | 3, no definitions | 3 | No |
| Inline record | 3, no definitions | 3 | Yes |
| Record with one long field | 3, field at 4 | 3, 4 | Yes |
| Long text | 3, text at 4 | 3, 4 | No |

The four configurations use the existing producer, transport, decoder
and surplus controller, not a replay-only liveness model. B18
`ReturnOwnership` checks concrete read sets in addition to the mapped
controller laws. Both the item and the terminal read their own
definitions when initialized. A surplus reads nothing. Early
reservations are filled by the close loop with undefined, whereas a
call beyond the buffer after close returns an already initialized
undefined result. The model does not equate the wrappers' own keys.

The safety run has no fairness. The completion run adds weak fairness
of the lifted producer, flush, drain, close and read actions, close
loop and wake-end, calls through ordinal four, and each owed
state-changing resolve attachment. A fast result already satisfies
the initialization obligation even though its `then` does not change
modeled state. `CompletedProgram` requires simultaneous completion.
It does not infer progress from the safety invariant or treat arbitrary
user code as fair. Actual writable close, complete dispatch and a
finished client close loop are separate conjuncts.

## Source correspondence

LLPs 0152–0154 B3–B5 give the producer ownership, allocation and client
interpretation of the writer. The first definition is at 2, the writer
at 3, and the close row at stream 1 refers to 3. The optional writer
definition at 4 precedes 3 on the wire. Only the terminal parses that
reference. LLP 0155 B2–B7 gives the source steps for the close loop,
post-close fast path and resolve attachment.

The source runner checks exact captured production bytes and replays
whole rows into the pinned client. For each family there is a mixed
trace with calls 1–3 reserved with readers before the item and call 4
after EOF, and a late trace with all four calls after EOF. Check root
acquisition, literal row dispatch, EOF, payloads, distinct result
objects, and the presence or absence of the surplus wrapper's own
`value` key. Conform the projected controller events against
`FlightSurplusNext`, with the bounded `Then` alternatives named for
the trace checker. `EndWake` denotes return from the synchronous
listener in that projection. It does not observe internal chunk reads
or fit producer timing to the transport model. The eight finite
traces corroborate the source interpretation, not the fairness claim
or equality of callback order, delivery, or side effects.

## Reproduce

Use existing local artifacts. The verified native everystate 0.4.7
binary had SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.

```sh
pnpm --offline --config.verify-deps-before-run=false exec node \
  scripts/check-flight-owed-returns.mjs <new-report-dir> [native-everystate]
NODE_ENV=production pnpm --offline --config.verify-deps-before-run=false exec node \
  scripts/check-flight-owed-returns-source.mjs <pinned-.react-dir> \
  <new-report-dir> <native-everystate>
```

| Profile | Safety and completion | Generated / distinct in each | Depth |
| --- | --- | ---: | ---: |
| Scalar | PASS | 102252 / 40589 | 50 |
| Inline record | PASS | 102252 / 40589 | 50 |
| Record with one long field | PASS | 140162 / 50337 | 53 |
| Long text | PASS | 140162 / 50337 | 53 |

The positive queues exhausted. In each profile, excluding mixed
completion yields a reachable counterexample, omitting Read fairness
violates joint completion, and charging the writer read to a surplus
cell violates ownership. The runner also keeps the original three
owed configurations and their controls. The three alternate cfgs
register the four-call checks and their controls with the normal suite.
The runner derives the inline record profile from the record alternate
by removing the return definition entry and keeping the record writer.
