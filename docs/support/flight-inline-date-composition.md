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

| Current equivalent command | Recorded result |
|---|---|
| `pnpm check --only FlightInlineDateCompose --only FlightInlineDateCompose.alt --only FlightInlineDateStep --timings` | Exit 0. 3 models and 17 mutants PASS. Partial check by design, not a `pnpm check` pass |
| `pnpm check llp-refs` | `Checked 919 LLP references across 115 LLPs` |
| `pnpm check pairing` | `Checked pairing for 761 properties across 115 LLPs` |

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

- **Checked step.** LLP 0166 B2 checks Couple and EnabledAgree for
  `MB1YT` in the finite abstract step universe. LLP 0166 B3 explains
  the candidate Q60 reduction to this universe, including each
  action's field frame and the absence of guards reading
  `serializedSize`. The general lift remains open.
- **Regressions only.** Completed and NoEarlyClose at the two fixed
  sizes.
- **Not closed.** Base agreement across schedules, Date identity at
  every size, the source refinement (an audited prose input under Q67),
  all other families, development and byte claims. No matrix row or
  iterator cell is closed by this record alone. The coordinator decides
  any count change.

## Q60-first follow-up at local base `86eaf0c`

**Disposition.** Zero of the 35 producer/observed-role rows close. The
candidate slices are the single-shot async generator row (outcome
publication and observation) and the native Blob/FormData row (fresh
Blob constructor destination, MIME and ordered bytes only). The
ordinary native Date/symbol row is not the iterator placement, and the
joint main-production root row also requires its other producer
families. The overlap in the iterator ledger is the LLP 0158 outcome
Blob family, B15 only. Nothing here closes its full producer,
projection, terminal, readiness, drain or completed-agreement cell.
Q64 and Q65 are unchanged.

**New evidence.** LLP 0166 B6 executes pinned item walk and client
cell operators with live native Date and Blob construction. It
checks the relative IDs and unit creators, row roles and markers,
Date erasure, same destination without Date aliasing, and ready or
woken Blob content at the selected sites. It supplies the root unit
at the item boundary and compares pointwise outputs against the
fixed input, not Date and Blob allocation identity across runs.
It does not derive the chunk inputs from real Blob retry encoding,
regular-queue receipt and byte dispatch. The model also has uniform
positive `W`, and represents neither the explicit return observation
nor fairness. These are the first transfer/residue gaps, not a
new definition of the row. The shell check is a local source adapter
with controls, not a Q60 model check or a Q62 result.

B7 checks `CellObservation` with the live abstract run operators.
The candidate reduction keeps the offending completed cell, its call and row,
the disagreeing site, and if needed a second site for a wake. Erasing
other rows leaves a FIFO projection. Counting just the retained
dependencies may finish the reduced cell earlier, but keeps its
leaf value and parse count at the observation. Each retained Blob
writer keeps its ready-versus-pending relation to parse even with
one representative definition. The proposed map must retain the violating abstract observation.
Its wider correspondence remains open.
A counted-twice fill retains its two count increments in the
subscribed path, the bad ready value retains its writer-before-parse
case, and the wake-overwrite control retains both its writer and
the clobbered slot. No original check, witness or mutant is removed.

| Reproduce | Result |
|---|---|
| `node scripts/check.mjs --only FlightInlineDateCompose --only FlightInlineDateCompose.alt --only FlightInlineDateStep --only FlightInlineDateObserve --timings` | Four models and 20 mutants in this partial check. B7 has 5,250 distinct and 13,489 generated states, and its three controls violate CellObservation |
| `pnpm flight inline-date-source -- <local-react-checkout>` | 384 local cases at the pin. Six source controls caught: Date takes an ID, scratch leaks, Blob uses the wrong ID, Date does a lookup, Date allocates twice, and Blob wake clobbers an adjacent Date |
| `node scripts/check-llp-refs.mjs` and `node scripts/check-pairing.mjs` | 1,013 references and 828 properties across 129 LLPs |

The source command needs the React checkout's installed
`flow-remove-types` and the pin object locally. It never fetches that
object. The worktree's offline install could not find
`tldts@6.1.86`, so the focused check used an existing local dependency
tree with the lockfile's everystate 0.4.7 and tla-ts 0.0.20/0.0.10.
No build or online install ran.

## Q69 delivery follow-up at local base `8660597`

B8 checks native FIFO delivery at a finite profile. Unlike B6, the
adapter takes the bytes from a real pinned production retry and flush,
then dispatches them through the real client. Call and terminal result
cuts include a demanded terminal that settles before a still-blocked
item and demand after actual client EOF. The checked slice
is LLP 0166 B8's bounded service extension of LLP 0158 B15. The broader
LLP 0158 provides a prose premise. The broader correspondence remains open.

| Config | Generated / distinct | Depth | Verdict |
|---|---:|---:|---|
| `FlightInlineDateDelivery.cfg` | 22,493 / 8,364 | 37 | Safety and fair drain pass |
| `FlightInlineDateDelivery.alt.cfg` | 58,581 / 20,660 | 43 | Safety and fair drain pass |

Both configurations exhausted the queue on everystate 0.4.7 with
`-workers auto -coverage 1` and took under a second each. Both retain
all five service checks, with no symmetry. The profile alternates item
count and slot count, not window count. Coverage counts below are
distinct / generated, as printed by the checker.

| Enabled action group | One item, two slots | Two items, one slot |
|---|---:|---:|
| Sender and parse | 3,856 / 16,578 | 8,322 / 42,188 |
| Demand | 1,625 / 2,942 | 4,569 / 8,472 |
| Receive row | 2,844 / 2,934 | 7,716 / 7,868 |
| Receive EOF | 30 / 30 | 44 / 44 |

The focused `pnpm check` selection included both delivery configs and the
four earlier Date–Blob configs. All six passed and all 26 abstract
mutants were caught. The new controls cover reordered definitions,
early terminal settlement, paying the terminal unit at queue time,
disabled terminal demand, disabled EOF, and a missing ready Blob on
the alternate profile. Both disabled-action controls fail the intact
fair drain property. The earlier B6 adapter still passed 384 cases and
its six controls. The delivery adapter passed 858 FIFO replays and 45
native conform traces, and rejected two trace controls for premature
terminal settlement and reversed definition receipts. The packages
were resolved from existing local dependencies, and the runtime needed
existing `built.sha` and `flight.sha` at the pin. No install or build ran.

**Whole units supported: zero producer rows and zero iterator cells.**
The one-shot outcome row and Blob/FormData row require more than this
one healthy production profile. In particular, the combined proof does
not cover every item/slot/window cardinality, short or surplus demand,
other terminal payloads, host pressure or the wider profiles. The model
checks a two-item case separately, but the native traces have one item
only. Neither a Q60 cutoff nor a gate pass is claimed.
