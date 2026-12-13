# Runner evaluation: everystate and tla-ts 0.0.20

One isolated side evaluation. It changes no check script and no engine
pin. Observed 2026-12-09/10 at commit 8a1611d (the local `main` ref
was d8c0e6b, which does not contain 8a1611d), 28-core arm64, macOS
Darwin 27.0.0, Node 24.22.3.

## Engines in the repo at 8a1611d

Flight launchers are identified by their current case IDs.

| Script | Kind | Engine |
| --- | --- | --- |
| `check` (`check.mjs`), `pnpm flight server`, `pnpm flight wire`, `pnpm flight client` | model checking | `scripts/checker.mjs`: pinned tla-ts 0.0.10 (`dist/cli.js`, prints `TLC2 Version 0.0.10 (rev: tla-ts)`); `TLA_CHECKER` can substitute TLC |
| `flush-cut`, `iterator-hints`, `iterator-return`, `late-pipe-witness`, `multi-handle`, `observation-service`, `ordinary-hints`, `publication-block`, `rejecting-x-flush`, `rejecting-x-induction`, `rejecting-x-receipt`, `repeatable-readers`, `return-split`, `scalar-independence`, `word-certificate`, `yield-induction`, `yield-return` | model checking | pinned tla-ts 0.0.10, `-workers 4` |
| `pnpm flight record-return` | model checking | pinned tla-ts 0.0.10, `-workers 4`; `--java W` runs the three `java_ok` cases on Nix `nixpkgs#tlaplus` (TLC 2.19, not pinned) |
| `async-diagnostic`, `byte-stream`, `capture-pressure`, `debug-sideband`, `development-resources`, `iterator-service`, `lifecycle`, `mixed-collections`, `ordered-completion`, `ordered-terminal`, `ordinary-identity`, `quiescent-render`, `rejecting-x`, `row-completion`, `split-greeting`, `warning-replay`, `wire-binary`, `wire-collections`, `wire-constructors`, `wire-value-eof` | model checking | Java TLC from a jar the caller passes (`$tlc_jar`, not pinned). The jar present locally is TLA+ Tools `2.0 2026-11-28` rev 40a7882; `/usr/bin/java` is Zulu 17.0.21.1 |
| `ordinary-resources`, `split-debug-halt`, `split-halt-detachment`, `split-late-debug`, `split-writable` | neither | Node assertions only; no checker |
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
`pnpm flight record-return -- <dir> record --list` writes
every record `<label>.cfg` and module. `demand-fair` was staged with the
same `with` edit as `pnpm flight yield-induction` (base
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
at different points. A later probe showed equal reachable graphs for
all ten; see [Shell parity reconciliation](#shell-parity-reconciliation).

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

These are shared-host timings, not isolated benchmarks. The shell
lane's report gave a headline of 811 cases and a group breakdown of
770. The recount below replaces both. The ten unfinished comparisons
are ruled individually there.

The switch does not resolve these performance obstructions. No check,
witness or mutant was removed. Combined suite verification remains
open.

### Shell parity reconciliation

Recounted on 2026-12-10 from the shell lane's scratch artifacts:
per-case `.log` and `.exit` files of both engines, the staged
yield-induction runs and the lane's run lists. No case was rerun with
its checks. The new probes below drop only the temporal properties.
They used the existing exact packages (everystate 0.4.7, tla-ts 0.0.10
as `tla-ts-legacy`, tla-ts 0.0.20), one case at a time, under a 170 s
cap. Every probe finished in 99 s or less.

The tracked shell suites are the 40 `scripts/check*.sh` files: 22 that
took a Java TLC jar and 18 on tla-ts. The lane's "45 suites" does not
match this count.

| Group | Suites | Lane breakdown | Recount | Exact | Count only | Unfinished |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Java-family | 22 | 205 | 210 | 210 | 0 | 0 |
| Small tla-ts, return-split, yield-return | 16 | 287 | 328 | 325 | 3 | 0 |
| yield-induction | 1 | 114 | 114 | 101 | 4 | 9 |
| record-return (both sections, deep cases) | 1 | 164 | 164 | 160 | 3 | 1 |
| Total | 40 | 770 | 816 | 796 | 10 | 10 |

- The 41 cases between 770 and 811 are in the second group. The lane
  labelled it "15 small tla-ts suites" with 287 cases. The artifacts
  hold 14 small suites. With return-split (40) and yield-return (45)
  they have 328 cases, of which 325 are exact. The artifacts do not
  show which 41 cases the 287 left out. 811 equals
  205 + 328 + 114 + 164, so the headline used the correct count for
  this group.
- The Java group has 210 cases with logs on both engines. All 210 have
  the same verdict and the same counts. The lane's 205 is 5 short; the
  artifacts do not show which cases it left out. Twelve of these
  suites (104 cases) write no per-case exit file. For them the
  comparison is verdict and counts only.
- yield-induction: 37 cases are from full-suite runs that were cut at
  the cap. The other 77 were staged one at a time. Of the staged
  cases, 61 matched in the 170 s probe. `demand-four`,
  `demand-four-done` and `fair-adjacent` matched in the 400 s probe.
- record-return: `rr-srt` reran `split-refines-two` alone. That run
  is counted once.
- The lane's comparison scripts (`compare.py`, `compare2.py`) score
  two unfinished logs as identical. This report counts those cases as
  unfinished, not exact.

Corrected totals: 816 comparisons, 796 exact, 10 count-only and
10 unfinished. Exact means the same verdict and the same
generated/distinct counts. Where both engines wrote an exit file, it
also means the same exit code.

#### Count-only liveness differences

All ten have the same violated property and exit 13 on both engines.
Each probe ran the case config without its `PROPERTY`/`PROPERTIES`
line. In every probe, both engines finished with no error and printed
the same counts.

| Case | Property | Legacy at violation (queue) | everystate at violation (queue) | Graph without properties |
| --- | --- | --- | --- | --- |
| flush-cut `premise-syncdrain` | EventuallyClosed | 188,936 / 110,747 (17,263) | 134,140 / 79,897 (14,361) | 1,154,442 / 689,683 |
| yield-return `fair-no-demand` | RTerminates | 9,548 / 3,713 (188) | 10,824 / 4,241 (0) | 10,824 / 4,241 |
| yield-return `fair-no-service` | RTerminates | 10,150 / 3,947 (132) | 10,824 / 4,241 (0) | 10,824 / 4,241 |
| yield-induction `fair-unfair` | YieldFair | 1,110 / 672 (140) | 9,446 / 4,248 (0) | 9,446 / 4,248 |
| yield-induction `drained-unfair` | YDrained | 4,618 / 2,320 (297) | 9,446 / 4,248 (0) | 9,446 / 4,248 |
| yield-induction `demand-no-service` | DCompletes | 5,392 / 2,284 (512) | 51,078 / 18,376 (0) | 51,078 / 18,376 |
| yield-induction `demand-no-service-done` | DTerminates | 5,421 / 2,297 (515) | 51,078 / 18,376 (0) | 51,078 / 18,376 |
| record-return `fair-no-service` | QMTerminates | 8,811 / 3,448 (334) | 14,896 / 5,744 (0) | 14,896 / 5,744 |
| record-return `split-ctl-SHandlerSpec` | QSMTerminates | 51,393 / 15,016 (883) | 62,059 / 18,180 (0) | 62,059 / 18,180 |
| record-return `text-fair-no-service` | QMTerminates | 8,931 / 3,488 (332) | 14,896 / 5,744 (0) | 14,896 / 5,744 |

In nine cases legacy stops with states still queued. everystate
completes the graph and then reports the violation. In
`premise-syncdrain` both engines stop with states queued, at different
points. Both points are below the full graph.

Ruling: termination-count differences of the liveness check, not
parity failures. In all ten cases the verdict, the property and the
exit code agree, and the probes show equal reachable graphs. Each
engine's counterexample was not checked against the other engine. No
script change follows.

#### Initially unfinished comparisons

This table records the original capped runs. All ten comparisons
subsequently produced the recorded matching outcomes. See [Current disposition](#current-disposition-at-86eaf0c)
for the live checks and remaining runtime work.

| Case | Legacy | everystate | Graph without properties | Ruling |
| --- | --- | --- | --- | --- |
| yield-induction `fair-main` | pass, 9,446 / 4,248, 63 s | no verdict at 170 s and 400 s; search done at 9,446 / 4,248 | — | everystate verdict missing |
| yield-induction `fair-three` | pass, 13,476 / 5,980, 140 s | no verdict at 170 s and 400 s; search done at 13,476 / 5,980 | — | everystate verdict missing |
| yield-induction `unread-done` | YieldFair, exit 13, 9,426 / 4,235, 73 s | no verdict at 170 s and 400 s; in the temporal check at 4,235 distinct | — | everystate verdict missing |
| yield-induction `demand-fair-short` | pass, 26,456 / 9,860, 137 s | no verdict at 170 s and 400 s; search done at 26,456 / 9,860 | — | everystate verdict missing |
| yield-induction `demand-short-fair` | DDemandFair, exit 13, 26,456 / 9,860, 161 s | no verdict at 170 s and 400 s; in the temporal check at 9,860 distinct | — | everystate verdict missing |
| yield-induction `demand-fair` | no verdict at 170 s; 4,762 distinct, 799 queued | no verdict at 170 s; 7,583 distinct, 928 queued | 51,078 / 18,376 both | no verdict on either engine |
| yield-induction `demand-fair-items` | no verdict at 170 s; 5,954 distinct, 763 queued | no verdict at 170 s; search done at 38,583 / 14,042 | 38,583 / 14,042 both | no verdict on either engine |
| yield-induction `demand-items-donefair` | no verdict at 170 s; 9,670 distinct, 752 queued | no verdict at 170 s; in the temporal check at 14,042 distinct | 38,583 / 14,042 both | no verdict on either engine |
| yield-induction `demand-four-fair` | no verdict at 170 s; 2,371 distinct, 364 queued | no verdict at 170 s; 5,411 distinct, 554 queued | 26,258 / 10,319 both | no verdict on either engine |
| record-return `split-refines-two` | no verdict in two capped runs; at the solo 590 s cap 123,365 distinct, 7,442 queued | no verdict in two capped runs; at the solo 590 s cap 59,812 distinct, 7,340 queued | 660,324 / 170,040 both, invariants kept (legacy 99 s, everystate 2 s) | no verdict on either engine |

The first five are everystate liveness-check obstructions. Its search
ends with the same counts as legacy, or is in its final temporal check
over the same number of distinct states. That check does not end
within 400 s. Their only parity evidence
is the legacy verdict. Running them with `REACT_TLA_ENGINE=legacy`
gives that verdict until the model or engine is fixed. The next four
are liveness obstructions on both engines. The graphs are small and
equal, so the cost is in the temporal properties. For
`split-refines-two`, the graph and its five invariants finish on both
engines. The cost was the `QSRefines` action property alone. At this
stage, none of the ten could count as a parity result. No check was
removed.

## JavaScript runner and dependency migration

The runner pins everystate 0.4.7, tla-ts 0.0.20, and the exact
tla-ts 0.0.10 legacy alias. The native everystate CLI is the default
for configured model checks and the tla-ts 0.0.10 CLI is the
`REACT_TLA_ENGINE=legacy` path. `TLA_CHECKER` can override the CLI.
In this pre-Q69 evaluation, proof mode defaulted to tla-ts 0.0.20. The generated TypeScript models
still use the 0.0.10 compiler: 0.0.20 rejects three of nine and emits
different modules for the other six. This is a compiler compatibility
finding, separate from model checker and proof verdicts.

The pin is intended. It was confirmed at `7d38230` by compiling the
nine `tree/l0` sources directly, as `scripts/check.mjs` does.
tla-ts 0.0.10 reproduces all nine committed `.tla` and `.cfg` files
byte for byte. tla-ts 0.0.20 (`compile({ source, fileName })`):

- rejects `commitPhase.ts` ("Remove @actionConstraint"), and
  `effects.ts` and `lanes.ts` ("Remove @noDeadlock");
- compiles `context.ts`, `refs.ts`, `renderPhase.ts`,
  `rootSchedule.ts`, `scheduler.ts` and `updateQueue.ts`, but each to
  a short `MODULE Program` that extends `ESRuntime` and
  `ProgramCode`, in place of the committed declarative module
  (102–550 lines) and its cfg.

A move to 0.0.20 is a model port with new generated artifacts. It is
not a version bump.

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

One engine limitation retains a narrow legacy exception: everystate
0.4.7 cannot prime the instance-qualified tuple in HostSchedule's
`UNCHANGED <<C!vars, Window>>` and reports undefined `microtasks`.
`checkScheduleScript` therefore uses exact tla-ts 0.0.10 even in
default mode. Its 1,221 comparisons are checks of that legacy route,
not cross-engine parity. Root-schedule's separate contract probe uses
everystate. No model semantics changed.

A minimal repro is in
[runner-evaluation-everystate/](runner-evaluation-everystate/InstancePrime.tla).
The failure needs `UNCHANGED` in the instancing module
on an instance operator that names the instance's variables. It
occurs with or without `WITH` substitutions, and with `UNCHANGED C!vars`
alone. HostSchedule itself was not rerun for this note.

| Engine | `UNCHANGED <<C!vars, Window>>` | `C!Stay /\ UNCHANGED Window` |
| --- | --- | --- |
| everystate 0.4.7 | exit 75, `microtasks` undefined | 3 / 3 states, pass |
| Java TLC 2026.11.28 (rev 40a7882) | exit 75, same message | 3 / 3 states, pass |
| tla-ts 0.0.10 | 3 / 3 states, pass | 3 / 3 states, pass |
| tla-ts 0.0.20 | 3 / 3 states, pass | 3 / 3 states, pass |

`Stay == UNCHANGED vars` is defined inside the instanced module.

Ruling: a narrow legacy exception. everystate matches Java TLC here, so
this is a limitation shared with TLC and not a case where everystate
alone diverges. The exception covers only `checkScheduleScript`.
Rewriting the model to the `C!Stay` form passes on all four engines in
the repro, but it is a HostSchedule change for the model's owner.
This note does not make it.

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

### Bounded family reruns with streaming results

The checker now prints a verdict as each model or mutant finishes.
Failures include the case key, counts when available, output and a
rerun command. They still fail the command, but do not hide the
verdicts of other cases. The strict coverage check is unchanged on
successful runs. Timing JSON includes the recorded exit and counts.

All five previously unparseable models and their 57 mutants passed
on everystate after the parser fixes. RunWake, RunWake.alt,
DecodeCompose and IndependenceStep agreed with legacy on the
reported exit statuses and counts. The initial-state violations
of two scalar step mutants have no count line on everystate.
RunWake.alt took 16 s on everystate vs 98 s on legacy. RunJoin
passed on everystate in 36.9 s (1,151,088 generated, 534,408
distinct). Its legacy model comparison remains unfinished after
175 s alongside its mutants and 240 s alone.

Sixteen RunJoin mutants matched legacy. The remaining one,
`join-client-unfair`, reports the named liveness violation and
exit 13 on both engines, but stops at 570,590 generated / 276,649
distinct on everystate and 1,151,088 / 534,408 on legacy. These
are violation-termination counts, not evidence of an exhaustive
graph mismatch. No full model-suite parity claim follows.

### Mapped fairness optimization

The audited `71b1072` caches the constant row tables and splits
demand-fair into its six existing mapped fairness conjuncts.
The earlier demand case still checks DemandRefines under DSpec
with identical constants. DFairSpec implies DSpec, so this keeps
the original safety obligation without running it three times.
The original liveness outcomes and mutants remain. The script
checks the two specifications and the shared config settings.

On everystate, the audit reproduced FlightYieldDemand at 16.9 s
vs 99.5 s, and FlightPublicationBlocks at 5.8 s vs 51.3 s, with
unchanged generated and distinct counts. Demand-fair now finishes
on everystate (248.2 s in the audit, 263.4 s in implementation)
with 51,078 generated and 18,376 distinct states. Its legacy
comparison is still missing. The final mapped liveness evaluation,
not state generation, takes almost all of the remaining time.
Fair-main passes on everystate at 69.0 s with 9,446 / 4,248, the
same counts as legacy. The other fairness configurations still use
the original property group. No full shell suite was rerun.

`demand-fair-short` now passes on the integrated default engine in
about 101 s with 26,456 generated and 9,860 distinct states, matching
the recorded legacy counts. Search finished about eight seconds
after start. The remaining cost is mapped temporal evaluation.
A two-part probe ran the companion DSpec refinement in 8.8 s and
the split four fairness conjuncts plus DDrained in 94.4 s, with
the same counts on both. Together they are no faster, so the
original checks stay in the script. The missing verdict is resolved,
but mapped fairness in this case remains a named runtime obstruction.

The integrated `demand-short-fair` negative control now returns
exit 13 on both engines, with 26,456 generated and 9,860 distinct
states. Everystate names DDemandFair. It took 71.3 s vs 48.0 s
on legacy. The reachable graph finished within roughly eight
seconds, leaving the mapped final liveness work as the remaining
cost. The control and its aggregate property are unchanged.

A repeat `demand-short-fair` probe again reported DDemandFair,
exit 13 and the same counts on both engines. This time everystate
took about 133 s and legacy 37.4 s. The default-engine final
temporal check remains the runtime obstruction, so the original
negative control is retained unchanged.

### HostSchedule exception resolved

The audited workaround moves the unchanged frame into the
instanced contract as `Stay`. HostSchedule uses `C!Stay`
with its own unchanged variables, preserving both tuples and
the terminal stutter. The full root-schedule runs passed all
47 tests on both engines, and 1,631 replay calls matched on
verdict, invariant, counts, queue size and depth. The audit
independently matched the rewritten live stutter actions and
the minimal reproduction across everystate, both tla-ts
versions and Java TLC. The old failing forms remain historical
evidence. The targeted HostSchedule legacy exception is removed.
The general `REACT_TLA_ENGINE=legacy` comparison flag remains.

### Certificate quiescence optimization

The audited `YieldFair` optimization uses the same certificate
safety spec and replaces the four mapped weak-fairness conjuncts
with eventual permanent producer quiescence. Within that spec
each nonstuttering step strictly advances a bounded aggregate of
the item cursor, wire length, read cursor and demand cursor.
Every admitted behavior therefore has a constant suffix, where
weak fairness is exactly disabledness of the framed actions.
The audit checked the four state guards against the live actions.

`unread-done` now reports the same YieldFair violation, exit 13,
and 9,426 generated / 4,235 distinct states on both engines. Its
default time went from 75.1 s on the integrated pre-optimization
model to 11.4 s. `fair-three` passes on both, with 13,476 /
5,980 states and 10.6 s on everystate. The expected failure,
success properties and original controls remain. No full shell
suite was rerun.

### Mapped demand quiescence

The audit confirmed that the finite suffix also makes item and
terminal demand fairness equivalent to permanent disabledness
of their respective ordinal guards. Both actions advance `ri`
on every admitted branch. The aggregate properties retain their
certificate `Spec` conjuncts, and the individual WF checks and
controls remain. `demand-fair-items` passed at 26.0 s on everystate
and 22.4 s on legacy. `demand-items-donefair` found the expected
DDoneFair violation at 12.8 s and 10.2 s. All four runs matched
38,583 generated and 14,042 distinct states. The earlier missing
verdicts for these two cases are resolved. The larger
`demand-four-fair` was not yet rerun.

The exact `demand-four-fair` shell case now passes on both engines
after the demand quiescence rewrite. Both generated 26,258 states,
found 10,319 distinct, exhausted the queue and reached depth 46.
Everystate took about 33 s and legacy 24.3 s. All six properties
were configured. This resolves its missing verdict without a
profile or property change.

### Split refinement cache

The formerly unfinished `split-refines-two` now passes the full
refinement and all five mapped invariants on both engines.
The audit reproduced 660,324 generated, 170,040 distinct, depth
61 and equal outdegree, in 53.5 s on everystate and 33.5 s on
legacy. The cache is a deterministic history field: each half
is recomputed exactly when one of its inputs changes. The audit
checked that dependency argument and separately checked image
agreement on the entire selected graph. Both original and
cached forms detect the split-call-attaches control. Only this
case uses the cache in the shell suite. No full suite was rerun.

### Final demand-fair comparison

The exact `demand-fair` profile now checks its three completion
properties and the audited `DDoneFair` aggregate. It retains
the certificate safety spec and all six previously separate
weak-fairness obligations. The companion refinement and the
named raw-fairness control remain unchanged. The audit measured
17.1 s on everystate and 20.2 s on legacy, both exit 0, with
51,078 generated, 18,376 distinct, depth 52 and an empty queue.

All ten originally unfinished shell comparisons now have
matching verdicts and recorded graph counts on the focused
reruns above. Some cases still exceed the runtime target,
and these comparisons do not constitute a full shell or
JavaScript sweep after all changes.

### Current disposition at 86eaf0c

The early caps above are historical. The live model and script files
for these comparisons are unchanged from `fc2edea`. The table uses the
exact profiles from [yield-induction](../../scripts/check-flight-yield-induction.sh)
and [record-return](../../scripts/check-flight-record-return.sh), with
unlisted constants and deadlock settings inherited from their base
configs. Three current everystate profiles were rerun and agree in
verdict and generated/distinct counts with older legacy results, not
a same-revision legacy rerun. The other seven carry forward prior
focused parity evidence. A named violation has exit 13, and a pass has
exit 0.

| Case | Live spec and profile | Live checks | Matched outcome and counts | Everystate wall |
| --- | --- | --- | --- | ---: |
| `fair-main` | `BlocksFairSpec`, tree | `YieldFair YDrained` | pass, 9,446 / 4,248 | 5.9 s |
| `fair-three` | `BlocksFairSpec`, `three` | `YieldFair YDrained` | pass, 13,476 / 5,980 | 10.6 s |
| `unread-done` | `BlocksFairSpec`, tree with done-row read blocked | `YieldRefines YieldFair` | YieldFair, 9,426 / 4,235 | 11.4 s |
| `demand-fair-short` | `DFairSpec`, demand with `Want = 2` | `DDrained DProducerFair` | pass, 26,456 / 9,860 | 9.2 s |
| `demand-short-fair` | same short profile | `DDemandFair` | DDemandFair, 26,456 / 9,860 | 8.9 s |
| `demand-fair` | `DFairSpec`, demand with `Want = 4` | `DCompletes DDrained DTerminates DDoneFair` | pass, 51,078 / 18,376 | 17.1 s |
| `demand-fair-items` | `DFairSpec`, demand with `Want = 3` | `DCompletes DDemandFair DDrained DProducerFair` | pass, 38,583 / 14,042 | 26.0 s |
| `demand-items-donefair` | same item profile | `DDoneFair` | DDoneFair, 38,583 / 14,042 | 12.8 s |
| `demand-four-fair` | `DFairSpec`, `fourl` (four items, no hints, accepting), `Want = 5` | `DCompletes DDemandFair DDrained DProducerFair DTerminates DDoneFair` | pass, 26,258 / 10,319 | 33 s |
| `split-refines-two` | `CacheSpec`, split `two` | `CacheRefines` and the five `Cache*` invariants | pass, 660,324 / 170,040 | 53.5 s |

The audit reran `fair-main`, `demand-fair-short` and
`demand-short-fair` offline on everystate 0.4.7 with four workers and
a 170 s cap. Each finished in under ten seconds. They exhausted the
queue at depths 51, 50 and 50 respectively. The other seven timings
are prior focused evidence, not new benchmarks.

The common obstruction was certificate mapped weak fairness.
`43c2e12` and `32f217b` had already replaced it with equivalent
constant-suffix conditions under the same mapped certificate safety
spec. That change also applies to the current short-demand cases,
so their older 71–133 s and 101 s results are not current runtime
targets. `d1be75a` made the same six fairness obligations explicit
through the aggregate in the full-demand profile. The concrete
fairness assumptions, completion properties, companion refinement,
witnesses and mutants are unchanged by this reconciliation.

The cached split case is also closed for parity and under one minute
in its existing audit. It is the longest measured individual case in
this batch, but it is not an outstanding liveness obstruction and was
not rerun. These results settle the originally unfinished comparisons,
not whole-script throughput.

The unchanged yield-induction script schedules 115 cases including
34 mutants. It expects 35 passes, 56 invariant violations, 7 action
property violations and 17 temporal property violations. The
implementation reported a 463.8 s suite run, but no retained log was
available to the audit, which did not rerun that suite. Whole-script
throughput remains a separate measurement from the ten-case
reconciliation.

## Q69 runbook for Flight and Server Actions

- When a liveness case is slow, give safety and liveness separate
  configurations and run both. Keep all existing checks, witnesses and
  mutants across the two runs. Run safety with `-workers auto` and justified
  `SYMMETRY` where applicable. Run liveness without symmetry on the
  tightest justified or explicitly ruled bound, preserving fairness.
- Use `-coverage 1` or JSON coverage in bounded slow-case probes. Record
  per-action distinct and generated counts, unreachable actions and
  whether the bottleneck occurs in exploration or final liveness.
- Prefer `everystate conform -trace <jsonl>` or the JavaScript
  `conform(...)` API for new source-conformance adapters where partial
  state observations, `-hidden N`, invariants and action properties
  `[][A]_v` fit the seam.
- If a larger scope cannot be exhausted, add a separately labeled
  `-simulate num=N -seed S` check and record the seed and sample count.
  Simulation never replaces the exhaustive check at the closed bound.
