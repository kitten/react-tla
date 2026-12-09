# Q66/Q67 lane: inline Date composition evidence

Task record for [LLP 0166](../../llp/0166-flight-inline-date-composition.explainer.md).
The coordinator integrates it. This file does not change the coverage
matrix, the burndown, LLP 0158, the plan or the decisions.

## Baseline

- Source premises: audited LLP 0158 B2-B6 and B15 at `c63ffa9`. The
  branch head `990dc8a` has the same `tree/` and `scripts/` as `c63ffa9`
  (`git diff --stat c63ffa9 HEAD` touches only docs and LLPs). B33 at
  `84657b6` is not used as evidence.
- React pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`, unchanged. The
  cited lines were read with `git show` at the pin. No build ran.
- Q64 and Q65 are unchanged. No Q62 pass is claimed.

## Commands and results

Dependencies were installed offline from a copy of a local pnpm store:
`pnpm install --frozen-lockfile --offline --trust-lockfile`.

| Command | Result |
|---|---|
| `pnpm check --only FlightInlineDateCompose --only FlightInlineDateCompose.alt --only FlightInlineDateStep --timings` | Exit 0. 3 models and 17 mutants PASS. Partial check by design, not a `pnpm check` pass |
| `pnpm check:llp-refs` | `Checked 919 LLP references across 115 LLPs` |
| `pnpm check:pairing` | `Checked pairing for 761 properties across 115 LLPs` |

State counts, from `pnpm exec tla-ts` on the same modules:

| Config | Sizes | Distinct states | Generated |
|---|---|---:|---:|
| `FlightInlineDateCompose.cfg` | `N = 1`, `S = 3`, `W = 2`, all 27 inputs | 112,199 | 346,928 |
| `FlightInlineDateCompose.alt.cfg` | `N = 2`, `S = 1`, `W = 1`, all 9 inputs | 13,602 | 37,135 |
| `FlightInlineDateStep.cfg` | Local universe, 544,648 initial states | 579,895 | 714,971 |

`N = 2`, `S = 2` did not finish in about 8 minutes and was stopped. It
is not part of the evidence.

## Mutants

All are benign abstract mutants of `FlightInlineDateRun.tla`. None is a
runtime, failure, security or malformed-input case.

| Mutant | Change | Caught by |
|---|---|---|
| `inline-date-reserves-id` (+ step) | A Date takes an ID | Couple, StepCouple |
| `inline-date-adds-unit` (+ step) | A Date adds a pending unit | Couple (alt), StepCouple |
| `inline-date-frame-keeps-scratch` (+ step) | The frame does not restore `serializedSize` | Couple, StepCouple |
| `inline-date-blob-reads-scratch` (+ step) | A Blob step branches on `serializedSize` | Couple, StepCouple |
| `inline-date-parse-waits` (+ step) | Case `D` adds a dependency | Couple, StepCouple |
| `inline-date-size-limit-suspends` (+ step) | The item frame cannot end above a size limit | EnabledAgree, StepEnabledAgree |
| `inline-date-open-after-items` (+ step) | A frame opens for the done job | FrameJob, StepFrameJob |
| `inline-date-wake-replaces-value` | A wake replaces the whole cell value | Completed |
| `inline-date-fill-parses-twice` | A fill parse makes Dates of a second parse | Completed |
| `inline-date-early-close` | Close at one pending unit | NoEarlyClose (alt) |

## Closure status

- **Checked rule.** LLP 0166 B2, Couple and EnabledAgree, for `MB1YT`
  in the abstract model, at every `N`, `S` and `W ≥ 1` by the inductive
  step and the Q60 argument of LLP 0166 B3. Two parts of that argument
  are hand readings of the model text: the field frame of each action,
  and that no guard reads `serializedSize`.
- **Regressions only.** Completed and NoEarlyClose at the two fixed
  sizes.
- **Not closed.** Base agreement across schedules, Date identity at
  every size, the source refinement (an audited prose input under Q67),
  all other families, development and byte claims. No matrix row or
  iterator cell is closed by this record alone. The coordinator decides
  any count change.
