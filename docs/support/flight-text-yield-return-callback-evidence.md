# Q69 finite ruling for terminal callbacks after two direct text yields

This Q69 ruling closes one cell of the shared LLP 0145/0147/0148
family: **attachments and callbacks**, at ordinal three only, for the
three exact [direct-text yield and return profiles](flight-text-yield-return-bound.md).
This is separate from the [ordinal-two record-yield ruling](flight-return-callback-evidence.md)
for LLPs 0152–0154. The earlier terminal, surplus and completion
evidence does not itself prove callback delivery.

## Fixed words and observed cell

React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, webpack Node production.
One native async generator issues the second DNS hint
(`https://second.test`) before suspension, then yields
`'é'.repeat(2048)` and `''` as direct text rows on stream 1. The root
component issues the first DNS hint (`https://example.test`).
A retained single-shot reader issues exactly five zero-argument
`next()` calls in order. Only the third cell receives listeners.

| LLP | Terminal own `value` | Writer at 2 | Definition before writer |
| --- | --- | --- | --- |
| 0145 | `42` | `42` | None |
| 0147 | fresh `{leaf: 42}` | `{"leaf":42}` | None |
| 0148 | `'é'.repeat(1366)` | `"$3"` | Text at 3 |

All three close with `1:C"$2"`. After root acquisition the model
advances through both text dispatches, the optional return definition,
the writer and C, then observes EOF separately. The writer alone
does not fill the selected cell. C installs a recipe for the decoded
iterator result. With a pending list that recipe initializes before
the list wakes. Without a list it remains deferred until attachment.

## Verification

[LLP 0126 B15](../../llp/0126-flight-iterator-producer.explainer.md#b15-deliver-callbacks-on-the-outlined-return-after-two-direct-text-yields)
reuses the B13–B14 callback model and checks the repeated direct
function with a distinct intervening marker, nested synchronous
registration on the same cell, and native assimilation and reaction
as separate steps. The exhaustive safety run assumes no fairness.
The service run adds weak fairness for root, dispatch, EOF, calls,
direct registrations, subscription and both native jobs. It requires
EOF, all five calls and all callbacks on the selected cell. Dispatch
and wake are atomic model steps, and not every modeled placement of
an external step is a realizable Node schedule.

The source runner reuses the pinned owed-return capture, asserts the
entire wire word and feeds the client bytewise. The empty yield is
counted at actual dispatch, which needs lookahead, not at the end of
its header. Public direct `then` calls and native Promise jobs provide
the observed callbacks. The runner verifies exactly one argument, an
undefined receiver, `done: true`, an own `value` with the decoded
payload, and identity with the selected cell's result across every
invocation. A microtask fence separates assimilation from reaction.
Per word, the runner covers attachments before the yields, after the
writer, after C before EOF, split around the native reaction, and
after EOF.

```sh
pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-iterator-callbacks.mjs --text-yield-returns <new-model-report-dir>
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-iterator-callbacks-source.mjs --text-yield-returns \
  <pinned-instrumented-.react-dir> <new-source-report-dir>
```

Everystate 0.4.7, native SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.
Four workers with action coverage, no symmetry, and zero queued states
in each exhaustive run.

| Profiles | Generated / distinct per safety or service run | Depth |
| --- | ---: | ---: |
| Scalar and inline record | 1211 / 523 | 18 |
| Long text | 1367 / 580 | 19 |

Each profile detects seven mutants (dropped repeated registration,
reversed wake, wrong argument, delayed nested delivery, premature
reaction, omitted reaction fairness and wake on writer), and two
reachability exclusions (the pending list after the writer and the
deferred recipe after C before EOF). The normal checker registers
the long-text profile and all nine controls, including the alternate
service config. The native replay has 15 conforming traces and
rejects 12 altered traces (reordered nested delivery, missing repeat,
delivery at the writer and reaction inside the wake for each word).
Both prior callback batches also passed their existing model runs,
source traces and controls.

This evidence is only for the selected successful terminal callback
program. It adds no claim for other payloads or hint programs,
arbitrary byte partitions or wire generation, other sites' delivery
or settlement, transport liveness, cross-cell or cross-reader
reentry, throwing listeners, rejecting or blocked results,
development, renderer composition or Q61, or a Q60 cutoff.
