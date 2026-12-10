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
