# tla-ts 0.0.20 proof evaluation

Separate evaluation of the `tla-ts tlapm` prover in `tla-ts@0.0.20`,
authorized by Phil. The baseline is the pinned `tla-ts@0.0.10` at
`8a1611d`. The root-wake blocker is recorded at `cf7c71f` and `ea92764`
in the [round 3 burndown](flight-wire-round-3-burndown.md). The
candidates `9e35192` and `2404833` are context only. This record changes
no pin, lockfile, model, proof, burndown count or decided question. It
closes no coverage unit.

## Setup

- `tla-ts@0.0.20` was fetched once with `pnpm add tla-ts@0.0.20
  --save-exact` into an empty scratch project with its own store, outside
  the repository. This was the only online step. The resolved integrity is
  `sha512-5i+64tWVbBMw7i7mK7YK2zrfoQ8AUJtxG2rBAwOr7xmMaI5stMIXBj6V8wM627GNdusP3xiZoc8120iTmDK32Q==`.
  It adds the dependencies `@typescript/typescript6@6.0.2` and
  `typescript@6.0.3`. pnpm added it to `minimumReleaseAgeExclude` in the
  scratch workspace, so it was younger than the configured minimum
  release age.
- Two exports of `8a1611d` were made in scratch. Each had only
  `node_modules/tla-ts`, linked to 0.0.10 (from the main checkout) or to
  0.0.20. `scripts/check-proofs.mjs` was run with `node`, unchanged.
  Per-item times came from a scratch copy that only adds timers.
- Each command ran under a 600 s kill limit, with `TMPDIR` in scratch.
  The machine has 28 cores. The runner default is `--jobs 2`.

## check:proofs on 0.0.20

The live proof sources and the 39 mutants give the same result on both
versions.

| Item | 0.0.10 | 0.0.20 |
| --- | --- | --- |
| `FlightSurplusClientProof` | 1397 proved, summary equal | 1397 proved, summary equal |
| `FlightSurplusNextProof` | 1236 proved, summary equal | 1236 proved, summary equal |
| `FlightSurplusWordProof` | 259 proved, summary equal | 259 proved, summary equal |
| Mutants | 39 of 39 break the named theorem | 39 of 39 break the named theorem |
| Failed-theorem sets | — | identical to 0.0.10 for each mutant |
| Whole script | 414.8 s, 410.7 s | 433.1 s, 427.6 s |

No summary reported a missing or omitted proof. The `PASS` and `FAIL`
lines of the two logs are byte-identical, including the extra failed
theorems of `proof-record-writer-makes-no-object` (ThenJ, CloseJ) and
`proof-wake-unready` (LoopJ, CloseJ, RowJ).

### Runtime

Per item, with two jobs, the times differ by at most 3.2 s between the
versions. Live proofs take 1.4–21.7 s. Mutants take 6.4–49.9 s. The
eight slowest are mutants from 44 to 50 s, so the whole script takes about
7 minutes on both versions. This is above the few-minute target. It is
not a 0.0.20 regression.

Probe of the slowest case, `proof-wake-unready`, alone: 49.3 s wall time
and 188 s user time. The live proof of the same module takes about 7 s.
The mutant leaves 3 of 1236 obligations unprovable (lines 162, 268 and 355).
Each one runs the backend cascade to its timeouts, and Zenon stops at its
memory limit. So the cost is the timeout of unprovable obligations, not
proving.

`tlapm --stretch 0.1` is accepted. With it, the mutant fails at the same
three lines in 14.0 s. But the live `FlightSurplusClientProof` then
fails 2 of 1397 obligations. With `--stretch 0.25` it proves all 1397 in
14.8 s. A shorter stretch for mutants only could make an obligation fail
because of the timeout, not because of the edit. This evaluation does not
adopt it.

## Prover capabilities

Scratch probes, same commands on both versions:

| Probe | 0.0.10 | 0.0.20 |
| --- | --- | --- |
| `EXTENDS FiniteSets` | `Unknown module "FiniteSets"` | loads |
| `EXTENDS FiniteSetTheorems` | unknown module | loads, `FS_*` lemmas usable |
| `Cardinality({}) = 0` by `OBVIOUS` | does not load | fails |
| `Cardinality({}) = 1` by `FS_EmptySet` | does not load | fails |
| `RECURSIVE` operator, used or not | `Expr.Anon: Recursive` | `Expr.Anon: Recursive` |
| `RECURSIVE` through `INSTANCE` | — | `Expr.Anon: Recursive` |
| `LET RECURSIVE` | — | parse error |
| `ENABLED`, `\cdot`, `[]` goal by `OBVIOUS` | — | reported as failed |
| `PICK` step | proved 4, summary 5 | proved 4, summary 5 |

0.0.20 bundles the tlapm standard library verbatim:
TLAPS, Bags, BagsTheorems, FiniteSets, FiniteSetTheorems, Folds,
Functions, FunctionTheorems, NaturalsInduction, RealTime,
SequenceTheorems and WellFoundedInduction. The 30 `FiniteSetTheorems`
theorems have no proofs in the bundle. They are trusted, as in upstream
TLAPS. `tlapm --summary` counts only the obligations of the main module,
so it does not report them. The check:proofs runner fixes the `EXTENDS`
line of each staged module, so a proof that uses them must name
`FiniteSetTheorems` there. That accepts the library as a trusted premise.

The unsupported obligations in the probes were reported as failures
(exit 3). No unsupported obligation was counted as proved. The `PICK`
mismatch still makes the runner reject a proof that contains `PICK`.

## Cardinality over the live chain

Closure of `FlightScalarRunWake` at `8a1611d`: FlightScalarIndependence,
FlightScalarCallerCompose, FlightSymbolReserveRefine,
FlightScalarDecodeCompose, FlightRefRelease and FlightScalarSchedule.
Cardinality is used in five of these modules. The only `RECURSIVE`
operator is `Perms` in `FlightScalarSchedule` (line 160). On 0.0.20,
`FlightRefRelease` and `FlightScalarDecodeCompose` (with its instances)
now load. `FlightScalarSchedule` and `FlightScalarRunWake` do not.

Two proofs were checked over unchanged copies of the live modules. Each
summary count equals the proved count, with no missing or omitted proof.
The modules are in
[runner-evaluation-tla-ts-proofs](runner-evaluation-tla-ts-proofs/).

- [RefCount.tla](runner-evaluation-tla-ts-proofs/RefCount.tla)
  `EXTENDS FlightRefRelease, FiniteSetTheorems`. For every list length,
  the count of the positions of an owner at or after `k` falls by one at
  a position of that owner and is otherwise unchanged. At `k = 1` it is
  `Cnt`, and after the list it is 0. `Cnt(q, h) \in Nat` for every
  `q \in Lists`. 42 obligations, 0.5 s.
- [WakeCount.tla](runner-evaluation-tla-ts-proofs/WakeCount.tla)
  `EXTENDS FlightScalarDecodeCompose, FiniteSetTheorems`. `WakeStartCount`:
  from `Init`, the import-row wake handoff `E3745` gives
  `oext'[h] >= 0` and `hdeps'[h] = oext'[h] + R!Cnt(wl', h)` for each
  `h \in Ids`. This is the counting part of the first conjunct of
  `WakeAdmitted` (LLP 0172 B3). It holds for every `Pool`, but `Ids` is
  still `0 .. 3`. 49 obligations, 6.3 s. `CardInst` is needed because
  `R!Cardinality` from the instance is a separate operator. It is proved
  by expanding both definitions.

Live-source mutants (all exit 3, failure at the named step):

| Mutant | Edit | Fails | Time |
| --- | --- | --- | --- |
| `cnt-plus-one` | `Cnt` adds 1 (FlightRefRelease) | RefCount `RestEnds` | 44 s |
| `pos-any-owner` | `Pos` ignores the owner | RefCount `RestStep` | 6 s |
| `lists-zero-based` | `Lists` from index 0 | RefCount `CntNat` | 16 s |
| `step-two` | proof step counts 2 | RefCount `RestStep` | 41 s |
| `oext-minus-one` | `E3745` `oext'` minus 1 | WakeCount `WakeStartCount` | 14 s |
| `reflist-duplicate` | `RefLists` lists Root twice | WakeCount `CntListed` | 41 s |
| `cnt-plus-one` | `Cnt` adds 1 (FlightRefRelease) | WakeCount `CntListed` | 49 s |
| `root-deps-zero` | `Init` root count from 0 | WakeCount `WakeStartCount` | 51 s |

`reflist-duplicate` and `root-deps-zero` show only that the proof depends
on that text. `ClientWF` in `Init` still filters those states, and the
proof does not use `ClientWF`. The other live edits make the statement
false.

## Named obstruction: TLA-TS-RECURSIVE

`tla-ts@0.0.20` cannot load any module graph that contains a `RECURSIVE`
operator. So it cannot load the live root-wake chain.

- Attempt 1: a trivial theorem over `EXTENDS FlightScalarSchedule` aborts
  in 0.12 s, and over `EXTENDS FlightScalarRunWake` in 0.19 s.
  Over `EXTENDS FlightScalarRunWakeLink` at `2404833` it aborts in 0.22 s.
  The cause is `Failure("Expr.Anon: Recursive")`. It is the same failure as
  in 0.0.10.
- Attempt 2: a minimal module that only instances a module with an unused
  `RECURSIVE` operator gives the same failure. `LET RECURSIVE` does not
  parse.

A workaround needs a change to the live model: for example, `Perms` as a
finite-domain recursive function, which 0.0.20 loads, and a
TLC re-check of every affected configuration. That is outside this
evaluation.

## Q60 and Q59 residual

0.0.20 removes the Cardinality part of the `cf7c71f` blocker for the
modules that load. It does not remove the `RECURSIVE` part. No checked
link to `FlightScalarRunWake` or to the `2404833` link products exists,
so nothing closes.

The next all-size theorem is the LLP 0173 B13 counting lemma at
`2404833`. For every `NB` and every kept set under K2–K4, at each commit
point of the driver-first deletion product:

- `hdeps` of the root in `Bg` equals that of `Sm` plus the outstanding
  references of removed fields. At matched release points the kept
  count must not reach zero while the removed count is positive (K3);
- a separate pending-row relation must allow the follower to close
  earlier after the root row. It does not use the root zero test;
- the latch results of the kept imports are those of B12.

Its statement needs `NF` and `Pool` as symbolic constants, the open ID
domain of `9e35192` (`Ids == 0 .. Cardinality(Pool)`), and the H module
loaded through `INSTANCE`. The counting steps are of the form checked
above. The obstruction is the loading of the chain, not the counting.

Q60 residual: no state-space reduction is justified, as recorded at
`ea92764`. Q59 residual: a checked TLAPS proof of the lemma over the live
H chain. It needs TLA-TS-RECURSIVE removed, either by a prover with
`RECURSIVE` support or by the model change above, and the open ID
domain on the live path. B10 key renaming, the witness choice and
`WakeExact` stay open as recorded. The 35 producer rows and 76 iterator
cells are unchanged.

## Reproduction

With 0.0.20 at `<pkg>/node_modules/tla-ts`, stage each module with its
live dependencies in an empty directory and run there:

```sh
node <pkg>/node_modules/tla-ts/dist/cli.js tlapm WakeCount.tla
node <pkg>/node_modules/tla-ts/dist/cli.js tlapm --summary WakeCount.tla
```

`RefCount.tla` needs `FlightRefRelease.tla`. `WakeCount.tla` also needs
`FlightScalarDecodeCompose.tla` and `FlightScalarIndependence.tla`.
