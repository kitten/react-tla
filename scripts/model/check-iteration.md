# Iteration checks

The exhaustive commands are unchanged and stay the gate for an exact commit:
`pnpm check` and each focused script with no options. The commands below
are for iteration. Each non-`--list` command prints a `PARTIAL` line and
is not a pass of the exhaustive command. `--quick` (in both `check.mjs`
and the focused scripts) lists each skipped deep item as `NOT RUN (deep)`;
selecting cases without `--quick` (`check.mjs --only` or focused-script
labels) prints only the `PARTIAL` counts. `--list` runs nothing and prints
no `PARTIAL` line.

```sh
pnpm check quick                       # node scripts/check.mjs --quick --jobs 16 --workers 1
node scripts/check.mjs --only FlightRecordReturnSplitInduction   # a model and its mutants
node scripts/check.mjs --quick --list  # run/skip and deep marks, runs nothing
pnpm flight record-return -- <new dir> record --quick --jobs 8
pnpm flight record-return -- <new dir> text --quick --jobs 8 --java 8
pnpm flight record-return -- <new dir> record split-refines-two   # one deep case
pnpm flight record-return -- <new dir> record --list
```

`check.mjs --only` takes a model cfg name (`FlightX`, `FlightX.alt`), a
tree-relative cfg path, a mutant name, or a `<mutants file>:<name>` key. A
model name also selects the mutants checked against it. A selector that
matches nothing is an error. An explicit selector runs a deep item. A
partial check still compiles and compares every generated model, validates
mutant declarations and checks that each property has a declared mutant.
It does not compile skipped mutant variants. Only the
exhaustive check proves that each mutant was caught.

Model and mutant verdicts print as each case finishes. Use `--timings`
to see elapsed time, exit status and available state counts alongside
each verdict. A failure prints the case key, checker output and a focused
rerun command. Other cases continue, then the overall run exits nonzero.
`--timings-json <path>` writes the per-case measurements when the pool
finishes, including when cases fail. For a capped probe, keep the console
log because the JSON is not written if the runner is stopped mid-pool.

Focused-script labels are the report labels. A label that names no case of
the section is an error before any case runs. `--jobs N` runs N cases at
once, each in `run/<label>` with links to the modules. `--java W` runs only
the cases in `java_ok` on Nix `nixpkgs#tlaplus` (TLC 2.19, checked in each
log) with W workers, a private `-metadir` and `java.io.tmpdir`; every other
case stays on the default model checker (everystate 0.4.7;
`REACT_TLA_ENGINE=legacy` selects the former checker). Java TLC is not
used for any other case or for
`pnpm check`. The Nix package is resolved locally, not pinned by this script.
Parity was benchmarked, not checked on each invocation. Runs using Java
or multiple jobs are marked non-default even when they run the whole section.

## Deep items

`scripts/model/check-deep.mjs` lists the 11 models and 6 mutants that took over
60 s in the full check on tla-ts 0.0.10; `deep` in the focused script
lists the cases that took over 150 s in the sealed sections. A stale entry in
`check-deep.mjs` is an error. Run deep items
by name, or run the exhaustive command.

## Measurements at 00dfa89 (historical, tla-ts 0.0.10)

This is a benchmark record, not the current engine. All on
`git archive 00dfa89` with the edited runners, a 28-core arm64 host,
tla-ts 0.0.10. Sealed figures are from the 00dfa89 seal.

| Command | Wall | Result |
| --- | --- | --- |
| `pnpm check` (jobs 4, workers 4), sealed | 24 min 40 s | 224 modules, 668 mutants |
| `pnpm check` with the new runner | 24 min 7 s | same 892 PASS lines as sealed |
| `check.mjs --quick --jobs 16 --workers 1` | 2 min 56 s | 213 modules, 662 mutants |
| same, `--jobs 24 --workers 1` | 3 min 1 s | same |
| same, `--jobs 8 --workers 2` | 3 min 15 s | same |
| record section, sealed | 1 h 47 min | 96 cases |
| record `--quick --jobs 8` | 2 min 52 s | 89 cases |
| record `--quick --jobs 8 --java 8` | 1 min 33 s | 89 cases, 2 on Java |
| text section, sealed | 22 min | 57 cases |
| text `--quick --jobs 8` | 2 min 29 s | 55 cases |
| text `--quick --jobs 8 --java 8` | 56 s | 55 cases, 1 on Java |

Every quick case had the exit status, verdict and distinct-state count of
the sealed run. Java parity, `--java 16`, one case at a time: split-refines
18,180 states, pass, 13 s (tla-ts 118 s); text-split-refines 18,108 states,
pass, 13 s (tla-ts 129 s); split-terminal-first fails TerminalLast, 2 s.

Deep record cases, sealed tla-ts seconds: split-refines-two 3252, split-fair
733, two-records 621, split-service 441, fair 285, resplit-short 244,
resplit 239; text: text-two-records 622, text-fair 288. Java TLC is not a
general speedup: on split-refines-two (170,040 states) Java at 16 workers
had about 14k distinct states after 64 s against 13k on tla-ts, and those
Java runs were stopped, not passed. No content-keyed reuse of results is
implemented.
