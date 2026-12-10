# Runner evaluation: everystate and tla-ts 0.0.20

One isolated side evaluation. It changes no check script and no engine
pin. Observed 2026-12-09/10 at commit 8a1611d (the local `main` ref
was d8c0e6b, which does not contain 8a1611d), 28-core arm64, macOS
Darwin 27.0.0, Node 24.22.3.

## Engines in the repo at 8a1611d

| Script | Kind | Engine |
| --- | --- | --- |
| `check` (`check.mjs`), `check:flight`, `check:flight-wire`, `check:flight-client` | model checking | `scripts/checker.mjs`: pinned tla-ts 0.0.10 (`dist/cli.js`, prints `TLC2 Version 0.0.10 (rev: tla-ts)`); `TLA_CHECKER` can substitute TLC |
| `check-flight-{flush-cut,iterator-hints,iterator-return,late-pipe-witness,multi-handle,observation-service,ordinary-hints,publication-block,rejecting-x-flush,rejecting-x-induction,rejecting-x-receipt,repeatable-readers,return-split,scalar-independence,word-certificate,yield-induction,yield-return}.sh` | model checking | pinned tla-ts 0.0.10, `-workers 4` |
| `check-flight-record-return.sh` | model checking | pinned tla-ts 0.0.10, `-workers 4`; `--java W` runs the three `java_ok` cases on Nix `nixpkgs#tlaplus` (TLC 2.19, not pinned) |
| `check-flight-{async-diagnostic,byte-stream,capture-pressure,debug-sideband,development-resources,iterator-service,lifecycle,mixed-collections,ordered-completion,ordered-terminal,ordinary-identity,quiescent-render,rejecting-x,row-completion,split-greeting,warning-replay,wire-binary,wire-collections,wire-constructors,wire-value-eof}.sh` | model checking | Java TLC from a jar the caller passes (`$tlc_jar`, not pinned). The jar present locally is TLA+ Tools `2.0 2026-11-28` rev 40a7882; `/usr/bin/java` is Zulu 17.0.21.1 |
| `check-flight-ordinary-resources.mjs`, `check-flight-split-{debug-halt,halt-detachment,late-debug,writable}.mjs` | neither | Node assertions only; no checker |
| `check:proofs` (`check-proofs.mjs`) | proof checking | the prover bundled in pinned tla-ts 0.0.10 (`cli.js tlapm`, reports `9ed0376`); no model checker. No `tlapm`, `z3` or `zenon` is on PATH. Not a candidate for this evaluation |

Only model checking was compared. Proof checking stays on the pinned
tla-ts.

## Candidates

Each was fetched with `pnpm add --save-exact` into its own directory in
the session scratchpad, with a private store and cache. No other
install was made. Repo commands used `node_modules` linked to the main
checkout's offline install.

- everystate 0.4.7: integrity
  `sha512-BEjcBxHysOQwt80Yw7QktdirU58KsztyOTr6c2jKKe7Qgy9bkYAS2V1vSdI5yMlKLHmRFrUvl6+Csto42+JmWg==`,
  published 2026-12-09T18:35Z by GitHub Actions trusted publishing,
  SLSA provenance, no dependencies, no install scripts. It ships
  native binaries for five platforms and a wasm fallback. The
  darwin-arm64 binary is Mach-O arm64, ad hoc signed, sha256
  `4021b589…e00bfedf`, and prints `everystate 0.4.7`. pnpm listed a
  bundled agent skill for approval; it was not approved.
- tla-ts 0.0.20: integrity
  `sha512-5i+64tWVbBMw7i7mK7YK2zrfoQ8AUJtxG2rBAwOr7xmMaI5stMIXBj6V8wM627GNdusP3xiZoc8120iTmDK32Q==`,
  published 2026-12-09T23:51Z by trusted publishing, provenance, one
  dependency (`@typescript/typescript6` 6.0.2, as 0.0.10), no install
  scripts, JavaScript only. Prints `TLC2 Version 0.0.20 (rev: tla-ts)`.

## Method

Each case config was made by the unchanged script:
`sh scripts/check-flight-record-return.sh <dir> record --list` writes
every record `<label>.cfg` and module. `demand-fair` was staged with the
same `with` edit as `check-flight-yield-induction.sh` (base
`FlightYieldDemand.cfg`, `SPECIFICATION DFairSpec`, properties
`DCompletes DDemandFair DDrained DProducerFair DTerminates DDoneFair`).
Each run copied the staged files into a new directory and ran, one at a
time:

```sh
node <tla-ts>/dist/cli.js -workers 4 -config <label>.cfg <Module>.tla
<everystate>/native/darwin-arm64/everystate -workers 4 -config <label>.cfg <Module>.tla
```

with a hard kill at the limit (180 s probes; one 590 s attempt where
the probe showed a pass was possible). Wall time is end to end.

## Results

| Case | Engine | Exit | Verdict | Generated / distinct | Depth | Wall |
| --- | --- | --- | --- | --- | --- | --- |
| split-terminal-first (safety control) | tla-ts 0.0.10 | 12 | TerminalLast violated | 56,458 / 16,426 | 38 | 0.7 s |
| | tla-ts 0.0.20 | 12 | TerminalLast violated | 56,458 / 16,426 | 38 | 0.7 s |
| | everystate | 12 | TerminalLast violated | 56,458 / 16,426 | 38 | 0.1 s |
| split-fair-low (liveness control) | tla-ts 0.0.10 | 13 | QSMFair violated | 9,059 / 3,504 | 44 | 114 s |
| | tla-ts 0.0.20 | 13 | QSMFair violated | 9,059 / 3,504 | 44 | 123 s |
| | everystate | 13 | QSMFair violated | 9,059 / 3,504 | 44 (Progress line only) | 41 s |
| split-service | tla-ts 0.0.10 | 0 | pass | 62,059 / 18,180 | 48 | 544 s |
| | tla-ts 0.0.20 | killed | — | 4,435 distinct at 180 s | — | >180 s |
| | everystate | 0 | pass | 62,059 / 18,180 | 48 | 217 s |
| split-fair | tla-ts 0.0.10 | killed | — | 6,092 distinct at 180 s | — | >180 s (sealed 733 s) |
| | tla-ts 0.0.20 | killed | — | 3,332 distinct at 180 s | — | >180 s |
| | everystate | 0 | pass | 62,059 / 18,180 | 48 | 384 s |
| two-records | tla-ts 0.0.10 | killed | — | 10,468 distinct at 180 s | — | >180 s (sealed 621 s) |
| | tla-ts 0.0.20 | killed | — | 8,393 distinct at 180 s | — | >180 s |
| | everystate | killed | — | 8,213 distinct at 180 s | — | >180 s |
| demand-fair | tla-ts 0.0.10 | killed | — | 2,289 distinct at 180 s | — | >180 s |
| | tla-ts 0.0.20 | killed | — | 684 distinct at 180 s | — | >180 s |
| | everystate | killed | — | 4,136 distinct at 180 s | — | >180 s |

No case had a verdict, exit-status or count mismatch where both
engines finished. split-fair has no finished tla-ts run inside the
ceiling to compare with; its 62,059 / 18,180 equals split-service on
the same constants.

## Diagnosis

- split-fair and split-service (everystate): the state search ends in
  about 22 s; the rest is the final liveness check of 2 branches over
  36,360 tableau states, which ran on about one core (split-fair: 445 s
  user in 384 s). Cost is liveness, not state count. tla-ts is slow in
  the search itself (about one core).
- two-records (all engines): with no checks everystate explores
  96,825 / 35,286, depth 57, in 0.2 s; the 21 invariants alone take
  18 s; `Refines` alone 1.3 s. `QRefines` (`QD!QSpec`) dominates: the
  `QD` mapping recomputes derived values (`YIt`, `YWire`, `DCells`, …)
  in both states of every step. everystate used 4 cores and still
  trailed tla-ts 0.0.10 on one. Safety, model-side cost.
- demand-fair (all engines): with no properties everystate explores
  51,078 / 18,376, depth 52, in 0.1 s. With the six temporal properties
  (4 branches) every engine crawls during the search. Liveness cost.
- tla-ts 0.0.20 was not faster than 0.0.10 on any case here and was
  slower on split-fair, split-service and demand-fair.

Named obstructions, recorded under the ten-minute rule: two-records and
demand-fair on all three engines, split-fair on both tla-ts versions,
and split-service on tla-ts 0.0.20. Each exceeded its 180 s probe. Each
projects past the ceiling from its probe rate and its sealed time.
`everystate -lncheck final` was not tried.

## Limitations

- One run per engine and case, on a shared host (load about 5).
- On a liveness violation everystate omits the "depth of the complete
  state graph search" line; the depth is in its last `Progress(N)`
  line. Its counterexample was 41 states against 45 for tla-ts; both
  are lassos for the same property. The scripts' pass/fail greps match
  both outputs.
- everystate prints `TLC2 Version 2.19 … (everystate 0.4.7)`, so a
  `^TLC2 Version 2\.19` check cannot tell it from Java TLC.

## Recommendation

Do not swap engines. everystate is usable on the cases checked: it
matched tla-ts on every case both finished, and it was 2.5–7 times
faster on the controls and on split-service. It still misses the
one-minute target on all four named cases. Three of them are liveness
cost, and two-records is the cost of the `QD` refinement mapping.
These remain model or configuration work under the runtime rule.
tla-ts 0.0.20 gives no gain over the 0.0.10 pin. A possible later trial
is everystate as an opt-in runner for the record and yield model
checks, after the model fixes. Proof checking stays on the pinned
tla-ts.

## Phil's migration decision

Phil superseded the benchmark recommendation and directed the change
to everystate 0.4.7 for model checking and tla-ts 0.0.20 for proof
checking and remaining tla-ts uses. An unfinished old-engine baseline
does not block migration. The benchmark above is the pre-migration
record, not a claim of full suite parity.

Use `REACT_TLA_ENGINE=legacy` to select the prior model checker for
cross-checks once the migration is integrated. Compare verdicts and
generated/distinct counts where both engines finish. Record any
difference for ruling, including evidence, rather than treating it as
a passing result or reverting the default. Post-migration checks and
timings are pending.

## Shell suite migration

The tracked shell checkers now select everystate 0.4.7 through
`scripts/model-engine.sh`. With `REACT_TLA_ENGINE=legacy`, they use
their former engine: tla-ts 0.0.10 or caller-supplied Java TLC. The
record-return script also retains its explicit `--java` comparison.
The shell tests used the same everystate binary as the evaluation and
the existing tla-ts 0.0.10 install. The local Java comparison jar was
TLA+ Tools 2026.11.28.

The shell lane reported matching verdicts, exit statuses and state
counts across the completed comparable searches, with ten exceptions
to count parity. All ten are expected liveness violations (exit 13).
They occur in flush-cut (one), yield-return (two), yield-induction
(four), and record-return (three). The reported counts stop at
different search points because the engines detect liveness failures
at different points. These are termination-count differences, not
evidence of a reachable graph discrepancy on an exhaustive run.

Two compatibility changes were needed. The scalar independence step
parenthesizes an ambiguous UNION expression rejected by both SANY and
everystate, and its cfg supplies the same model values directly where
everystate rejects the constant substitution. All 20 scalar
independence cases preserve their legacy counts. Five shell suites
now recognize both the old plural and new named temporal violation
messages, without changing the expected exit or property checks.

| Shell suite or case | Legacy | Everystate |
| --- | ---: | ---: |
| resplit | 302 s | 74 s |
| flush-cut | 136 s | 14 s |
| return-split | 335 s | 453 s |
| yield-return | 223 s | 254 s |
| fair-adjacent | 33 s | 327 s |
| demand-four | 110 s | 316 s |
| demand-four-done | 139 s | 393 s |
| split-fair | 198 s | 423 s |

These are shared-host timings, not isolated benchmarks. The shell lane
ran all 45 suites, using staged cases where the full script did not
finish under the cap. Its group breakdown accounts for 770 cases:
750 exact matches, ten count-only differences and ten unfinished
comparisons. Its headline total says 811 cases. The extra 41 are not
reconciled in that breakdown and are not counted here as verified
parity.

- Everystate did not finish `fair-main`, `fair-three`, `unread-done`,
  `demand-fair-short` or `demand-short-fair` in 170 s and 400 s probes.
  Legacy took 63–161 s each. Everystate's final liveness pass is the
  bottleneck. The legacy flag remains available for these checks.
- Neither engine finished `demand-fair`, `demand-fair-items`,
  `demand-items-donefair` or `demand-four-fair` in the shell lane's
  170 s probes. These are unfinished comparisons, not parity results.
- Neither finished record-return `split-refines-two` in capped runs.
  At the solo 590 s cap, legacy reached 123,365 distinct states and
  everystate reached 59,812. The cost is the mapped action evaluation
  in QSRefines.

The switch does not resolve these performance obstructions. No check,
witness or mutant was removed. Combined suite verification remains
open.

## JavaScript runner and dependency migration

The runner pins everystate 0.4.7, tla-ts 0.0.20, and the exact
tla-ts 0.0.10 legacy alias. The native everystate CLI is the default
for configured model checks and the tla-ts 0.0.10 CLI is the
`REACT_TLA_ENGINE=legacy` path. `TLA_CHECKER` can override the CLI.
Proof mode defaults to tla-ts 0.0.20. The generated TypeScript models
still use the 0.0.10 compiler: 0.0.20 rejects three of nine and emits
different modules for the other six. This is a compiler compatibility
finding, separate from model checker and proof verdicts.

The JS lane compared all 1,244 tree checks individually at `978d4bc`.

| Result | Models | Mutants |
| --- | ---: | ---: |
| Exact verdict, exit status, error line and counts | 269 | 858 |
| Matching result, missing depth line on liveness failure | 0 | 39 |
| Matching verdict, different counts at early violation | 0 | 14 |
| Everystate parse failure | 5 | 57 |
| Neither engine finished under the probe caps | 0 | 2 |

All completed passing runs matched counts. Missing depth is an output
format difference, not a verdict difference. Counts at a violating
trace are termination counts, not exhaustive search counts.

SANY also rejects the unparenthesized UNION expressions in
ScalarDecodeCompose, ScalarIndependenceStep and ScalarRunWake.
The integration corrects the grouping without changing the intended
operator. The scalar step cfg also avoids an unsupported constant
substitution by supplying its original values directly. The table
above is the lane's pre-fix result, not a post-fix pass claim.

The JS lane reproduced the existing 49 proof cases on the new pin.
Flight, flight-wire, flight-client, leaf mutants and self-test
(7, 74, 9, 176 and 20 cases respectively) matched. The test suite
outside root-schedule matched (50 tests). Root-schedule still imported
the tla-ts API directly at this point. A representative gesture case
went from 6.2 s to 28 s. The full root-schedule file went from 172 s to
over the cap (600 s and 590 s attempts). The conformance gate also hit
the 590 s cap on the baseline, so its parity is unverified.
Direct API migration and combined verification are open.

FlightYieldDemand spends 96 s on everystate vs 45 s legacy, driven by
DemandRefines rather than graph size. Its done-missing-settlement
mutant takes 90 s vs 54 s. The two unfinished split induction mutants
are split-ind-no-wrefs-frame and split-ind-text-no-wrefs-frame
(everystate over 180 s twice, legacy over 560 s). Initial-state
construction is serial for those cases. No property or mutant was
removed to meet the runtime target.

### Direct API callers

The ten remaining tree callers now use the shared model-check adapter.
It reuses one everystate 0.4.7 worker and decodes the counterexample
values read by the scheduler. The legacy flag uses tla-ts 0.0.10.
Exhaustive everystate checks do not take the legacy seed option.

The adapter lane compared 1,209 checks for seven leaves, 24,157
update-queue exploration checks and 311 leaf-mutant checks. It reports
matching verdicts, violated invariants, and generated and distinct
counts. The scheduler counterexample map also matched. Shared-host
times on everystate vs legacy were 37 s vs 108 s for update-queue
exploration, 13 s vs 33 s for self-test, and 35 s vs 39 s for leaf
mutants. The focused Vitest run passed 77 tests across nine files.

One engine bug retains a narrow legacy exception: everystate 0.4.7
cannot prime the instance-qualified tuple in HostSchedule's
`UNCHANGED <<C!vars, Window>>` and reports undefined `microtasks`.
`checkScheduleScript` therefore uses exact tla-ts 0.0.10 even in
default mode. Its 1,221 comparisons are checks of that legacy route,
not cross-engine parity. Root-schedule's separate contract probe uses
everystate. No model semantics changed.

The integrated adapter and checker unit tests passed in both modes.
The three affected scalar models and 29 selected mutants passed
after the parser fixes. The full combined checks are separate.

### Combined verification

On the integrated checker code, `check:proofs` passed all 49 items
on tla-ts 0.0.20. The four base proofs discharged 155, 1,397, 1,236
and 259 obligations, matching the preceding checks. The full Vitest
invocation passed 100 of 101 tests, including all 47 root-schedule
tests. The sole failure was a missing ignored generated
`harness/generated/TraceTypes.tla` in the scratch export, before the
checker ran. With the pinned checkout's generated schema linked in,
all ten explore tests passed, including the failed test. This is
combined evidence from two invocations, not a clean single full run.

The full model sweep (eight suite jobs, one worker each) hit the
585 s cap. It emitted no per-case results: the runner prints model
results only after the model pool returns, before starting the mutant
pool. This run establishes neither a combined pass nor additional
mismatches. The individual comparisons and named runtime obstructions
above are the current parity evidence. No checks were cut.
