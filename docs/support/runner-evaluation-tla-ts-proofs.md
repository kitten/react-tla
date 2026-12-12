# tla-ts 0.0.20 proof evaluation

This records historical prover evidence. Its theorem statements and
commands do not supply current Plan 9 coverage under Q69.

Separate evaluation of the `tla-ts tlapm` prover in `tla-ts@0.0.20`,
authorized by Phil. The baseline is the pinned `tla-ts@0.0.10` at
`8a1611d`. The root-wake blocker is recorded at `cf7c71f` and `ea92764`
in the [round 3 burndown](flight-wire-round-3-burndown.md). The
candidates `9e35192` and `2404833` are context only. The follow-up
changes the live scheduler representation and records checked step
proofs. It closes no coverage unit and changes no decided question.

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

## Original obstruction: TLA-TS-RECURSIVE

`tla-ts@0.0.20` cannot load any module graph that contains a `RECURSIVE`
operator. The original root-wake chain could not load for this reason.
The follow-up below removes that operator from the live dependency chain.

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

## Follow-up: Perms without RECURSIVE

`Perms` in `FlightScalarSchedule` is now the set of onto maps from
`1 .. Cardinality(S)` to `S`. For a finite `S` these are the bijections,
which are the orderings that the recursive form listed. It is used only
in `Universe`, so only `FlightScalarSchedule.alt.cfg` (`Univ = TRUE`)
reads it. The other configurations and every `INSTANCE` pass
`Univ <- FALSE`.

- [PermsEq.tla](runner-evaluation-tla-ts-proofs/PermsEq.tla): TLC checks
  that the recursive and the new forms are equal on every subset of
  `0 .. 5`, and equal under the `UNION` over `SUBSET` of `0 .. 4`. The
  largest set that `Universe` reads has `NP + 1 = 3` elements. A
  control without the onto condition fails the first `ASSUME`.
- TLC on `FlightScalarSchedule.alt.cfg`: before and after, 2,172,700
  states generated, 1,564,776 distinct, depth 2, no error (35.9 s and
  36.7 s). `FlightScalarSchedule.cfg`: 67,465 distinct both times (3.1 s).
- The onto condition does not change these counts: a probe without it
  also gives 1,564,776 distinct states, because `Universe` also requires
  `Inv`. So `PermsEq` is the check of this edit, not the state count.
- `check.mjs --only` with the existing configurations and mutants:
  both schedule configurations and their 10 mutants pass, and
  `FlightScalarRunWake`, its `.alt` and `FlightScalarRunJoin` pass with
  all 25 of their mutants caught. `FlightScalarRunJoin` takes 353 s and
  `FlightScalarRunWake.alt` 116 s. Both pass `Univ <- FALSE`, so they do
  not evaluate `Perms`. Their baseline times were not measured here.

With 0.0.20, a trivial theorem over `EXTENDS FlightScalarSchedule`,
`FlightScalarRunWake` or `FlightScalarRunJoin` now loads and proves
(0.2–0.6 s). TLA-TS-RECURSIVE no longer blocks the live 0170–0173 chain.

## Follow-up: deletion count split over the live wake

Two proofs, checked with `tla-ts tlapm` 0.0.20 over the live modules.
Each summary count equals the proved count. Neither uses `PICK`.

- [ReleaseSplit.tla](runner-evaluation-tla-ts-proofs/ReleaseSplit.tla)
  `EXTENDS FlightRefRelease, FiniteSetTheorems`. `Inv` states that each
  owner count `deps[h]` is `ext0[h]` plus the references of `h` that the
  wake has not yet counted down. `InitInv` and `StepInv` prove it from
  `Init` and over every live action of `Next`, for every list and every
  `Owners` (the `[]` lift is not checked here). For any set `Kp` of kept
  positions, `DepsSplit` gives `deps[h] = Retained + Removed`. The zero
  direction: `RetainedZeroKeepsBg` shows that a retained count of zero
  with removed references left keeps `deps[h] > 0`, so `L2045` does not
  release `h`. `ReleaseZeroBoth` shows that a release leaves both counts
  at zero. 208 obligations.
- [ReleaseSplitChain.tla](runner-evaluation-tla-ts-proofs/ReleaseSplitChain.tla)
  `EXTENDS FlightScalarRunWake, FiniteSetTheorems`. It instances
  `ReleaseSplit` on the wake variables that `D!R` binds. `ChainStart`:
  the live import-row handoff `E3745` establishes `Inv`, under stated
  premises (the list is a sequence of references to IDs, the counts are
  integers, and no count is below its listed references, as in
  `WakeAdmitted`). `ChainStep`: `D!WakeStep` keeps it on that action.
  It does not prove invariance under the full RunWake spec. `ChainSplit`,
  `ChainKeptZero` and `ChainReleaseZero` state the split and the zero
  direction for the root, with kept positions given by a set of kept
  field slots. 110 obligations. It uses the `ReleaseSplit` theorems
  through `INSTANCE`, so both modules must be checked.

This is the counting step of the LLP 0173 B13 lemma for one run.
The zero result applies to any chosen subset of positions. It does
not establish K3 or that the retained count is the follower count. It
does not prove that `Sm`'s list is the kept part of `Bg`'s list, which
needs the link product of `2404833`. It says nothing of the
`pendingChunks` count or of an earlier close of the follower; that
relation is separate. `Ids` is still `0 .. 3` on the live path.

Mutants (all exit 3, failure at the named theorem):

| Mutant | Edit | Fails | Time |
| --- | --- | --- | --- |
| `l2273-minus-two` | `L2273` takes 2 | ReleaseSplit `StepInv` | 8 s |
| `l2045-no-advance` | `L2045` keeps `i` | ReleaseSplit `StepInv` | 23 s |
| `init-deps-plus-one` | `Init` count plus 1 | ReleaseSplit `InitInv` | 6 s |
| `release-at-one` | `L2045` releases at `deps <= 1` | ReleaseSplit `RetainedZeroKeepsBg`, `ReleaseZeroBoth` | 7 s |
| `e3745-oext-minus-one` | `E3745` `oext'` minus 1 | ReleaseSplitChain `ChainStart` | 20 s |
| `chain-release-at-one` | as `release-at-one` | ReleaseSplitChain `ChainKeptZero` | 17 s |
| `zero-direction-reversed` | adds: retained zero gives a root count of zero | that theorem | 17 s |

Fresh run times: ReleaseSplit about 2 s, ReleaseSplitChain about 11 s.

## Follow-up: retained and removed waits of one wake

Four proof modules, checked with `tla-ts tlapm` 0.0.20 over the live
`FlightRefRelease`, `ReleaseSplit` and `FlightScalarDecodeCompose`. Each
summary count equals the proved count. None uses `PICK`. The candidate
`2404833` is context only; none of its modules is imported.

- [ReleaseLink.tla](runner-evaluation-tla-ts-proofs/ReleaseLink.tla),
  1325 obligations. A driver-first product of two wakes of one key. `Bg`
  is a `ReleaseSplit` run on the list `bL`. `Sm` is a `FlightRefRelease`
  run on `sL`, the references at the kept positions `kp` of `bL`, in
  order: position `k` is `Sm` position `Rk(k) + 1`, with `Rk(k)` the kept
  positions before `k`. Each `Bg` step leaves the same statement for `Sm`
  at a kept position and no step at a removed one. `Owners`, the list
  lengths and `kp` are arbitrary.
- [ReleaseLinkChain.tla](runner-evaluation-tla-ts-proofs/ReleaseLinkChain.tla),
  197 obligations. The link over two runs of the live decoder: each
  `WakeStep` is a step of the link (`ChainLinkStep`), and the import-row
  handoff `E3745` in both runs establishes the start relation from
  `Proj`, nonnegative `Out`, and equal chunk status
  (`ChainLinkStart`, `ChainLinkStartRel`). Here `Ids` is `0 .. 3`.
- [ReleaseStatus.tla](runner-evaluation-tla-ts-proofs/ReleaseStatus.tla),
  297 obligations. One run: an owner is released only after a counted
  reference and then has count zero; a blocked owner with a counted
  reference has a positive count. `DoneStatus`: at the return, an owner is
  released iff the list has a reference of it and its outside count is 0.
- [ReleaseCommit.tla](runner-evaluation-tla-ts-proofs/ReleaseCommit.tla),
  43 obligations. The release status of both returned wakes.

`ReleaseLink` and `ReleaseLinkChain` extend `TLAPS` and use `PTL`. Three
controls with a false primed or temporal claim fail at the `PTL` step.

### How the small count comes from the retained list

`Out(h) = bext0[h] - sext0[h]` is the outside count of `Bg` that `Sm` does
not have: references of `h` on removed fields in other lists.
`SRet(h) = sext0[h]` plus the kept references of `h` that `Bg` has not
yet counted down.

- `ProjCnt`: `k |-> Rk(k) + 1` is a bijection from the kept references of
  `h` to the references of `h` in `sL`, so `Cnt(sL, h)` is the number of
  kept references of `h`.
- `LinkStart`, `LinkInit`: at the start of both wakes, `sdeps[h] = SRet(h)`.
- `LinkStep`: unless the step is a cut, each `Bg` step with its follower
  step keeps the coupling `Rel`: `sdeps[h] = SRet(h)`, the same release
  status and release count, `Sm` at the aligned statement, and
  `PassedInv`.
- `LinkInvariant`: every behaviour of the product satisfies `Rel`. A cut
  state only stutters.
- `SmallCount`: `bdeps[h] = sdeps[h] + Out(h) + Removed(h)`, with
  `Removed(h)` the removed references of `h` still listed.
- `HandoffOut`: when each wake starts as `E3745` starts it, `Out(h)` is
  the count difference less the removed references of `h` in this list.
- `RemovedWake`: with no kept positions and `sext0` unchanged, the
  retained count is unchanged. This does not constrain what `Bg` releases.

### When a retained-zero step is matched or must cut

At the release test `L2045` of a kept reference of owner `h`
(`RetainedZeroStep`):

- a `Bg` release is always an `Sm` release;
- `Sm` releases alone exactly when `SRet(h) = 0`, `Out(h) + Removed(h) > 0`
  and `h` is blocked. This is `K3Cut`. Otherwise the two branches agree.

`Bg` releases `h` at a removed reference (`RemovedCut`) only if no
reference of `h` in the list is kept (`RemovedCutNoKept`). `Sm` has no
step for it.

At the return of both wakes (`CommitMatch`):

- `Sm` released `h` and `Bg` did not iff `sext0[h] = 0`, `h` has a kept
  reference and `Out(h) > 0`;
- `Bg` released `h` and `Sm` did not iff `bext0[h] = 0`, `h` has no kept
  reference and the list has a reference of `h`.

If both wakes reach `done`, a `K3Cut` with `Out(h) = 0` is matched
in release status at return. A cut with `Out(h) > 0` still differs at
return, which is the commit-point K3 condition of the `2404833` link.
`DoneAgree` gives the same status and `bdeps = sdeps + Out` at the
return of an uncut product. These theorems prove neither where in the
list `Bg` releases nor equality of the released values.

### What this does not cover

- Pending-row closure: the `pendingChunks` count and an earlier close of
  `Sm` after the root row are not in these modules.
- Totality and progress: `FollowerAt` proves that the follower is at the
  matched statement with the same `sst`, reads the same reference and
  takes the same loop branch. That each follower action is enabled then
  is a reading of the action text (`ENABLED` is not supported). No
  liveness is proved.
- Larger ID domain: `ReleaseLink`, `ReleaseStatus` and `ReleaseCommit`
  hold for any `Owners`. The live chain still has `Ids == 0 .. 3`; the
  open ID domain of `9e35192` is not on the live path.
- Run-level accounting: that `Out(Root)` at each kept-key handoff counts
  exactly the removed references of the root on lists not yet woken, over
  a whole H run, is not proved. K2, K4, the B10 renaming, the witness
  choice and `WakeExact` stay open.
- Full Q62: no coverage unit closes, and no decided question changes.

### Controls

Mutants, each exit 3 with a failure at the named theorem. Times are with
three jobs in parallel.

| Mutant | Edit | Fails | Time |
| --- | --- | --- | --- |
| `l2045-release-at-one` | `L2045` releases at `deps <= 1` | `LinkStep` | 59 s |
| `l2273-minus-two` | `L2273` takes 2 | `LinkStep` | 47 s |
| `proj-off-by-one` | `sL[Rk(k)]` in `Proj` | `ProjCnt`, `LinkStep`, `FollowerAt` | 71 s |
| `sret-big-outside` | `SRet` uses `bext0` | `RetNx`, `BSplit`, `LinkStep`, `SmallCount`, `RemovedCutNoKept` | 67 s |
| `match-removed` | removed positions are matched | `FollowerAt` | 54 s |
| `no-removed-cut` | `Cut` omits `RemovedCut` | `LinkStep` | 43 s |
| `k3-any-retained-zero` | `K3Cut` omits `bdeps # 0` | `RetainedZeroStep` | 30 s |
| `no-passed-inv` | `Rel` omits `PassedInv` | `LinkStep`, `RemovedCutNoKept` | 38 s |
| `e3745-oext-minus-one` | `E3745` `oext'` minus 1 | `ChainLinkStart` | 67 s |
| `chain-follow-always` | `Sm` steps at every `Bg` step | `ChainLinkStep` | 17 s |
| `l2045-release-unblocked` | `L2045` omits the blocked test | `SStepInv` | 38 s |
| `l2016-no-init` | `L2016` keeps `ost` | `SStepInv` | 11 s |
| `status-no-done-at` | `SInv` omits `DoneAt` | `DoneStatus`, `SStepInv` | 36 s |
| `kc-all-positions` | `KC` counts all positions | `CommitMatch` | 18 s |

`match-removed` makes `Follow` false at removed positions, so `LinkStep`
still holds; `FollowerAt` catches it.

An independent scratch control that removes `K3Cut` from `Cut` fails
`LinkStep`. It is separate from the 14 controls above.

A finite TLC control of the product (tla-ts 0.0.20, scratch, not
committed) used definition-only copies with `IsList(q)` as
`DOMAIN q = 1 .. Len(q)`. With two owners, `NB = NS = 3`, every list, every
kept set and outside counts in `0 .. 2`: 1,248,384 distinct states,
depth 23, `Rel` holds and no deadlock. Probes reach a `K3Cut`, a `K3Cut`
with no removed reference left in the list, a `RemovedCut`, an uncut
release, an uncut return with `Out > 0` and an uncut return with a
release. A start with one extra `Sm` count violates `Rel` in the initial
state. With outside counts in `0 .. 1`, no uncut return has `Out > 0` and
a kept reference, as `CommitMatch` gives.

### Runtime

Fresh runs: ReleaseLink 16–25 s, ReleaseLinkChain 16–20 s, ReleaseStatus
2 s, ReleaseCommit 6 s. The 14 mutants take 3 min 20 s with three jobs.
`proj-off-by-one` alone takes 50 s: its 7 unprovable obligations run the
backend cascade to its timeouts, as for `proof-wake-unready` above.

### Loading the 2404833 product

Scratch probes with the `2404833` `FlightScalarRunWake` and
`FlightScalarRunWakeLink` and the other live modules:

- Attempt 1: a trivial theorem over `EXTENDS FlightScalarRunWakeLink`
  aborts in 0.7 s: `Operator "EnabledWrapper" not found`,
  `Expr.Anon: 4`.
- Attempt 2: with its four `ENABLED` definitions replaced, the same
  failure. One substituted `INSTANCE FlightScalarRunWake` reproduces it.
  Minimal probes isolate the cause to `WF_` reached through a nested
  substituted instance. A single substituted instance of a module that
  defines `WF_` loads. With both `Fair` definitions replaced, the
  RunWake instance loads.
- With these edits, the product crashes tla-ts with `RangeError: Maximum
  call stack size exceeded`. With `node --stack-size=30000` it loads and
  proves the trivial theorem in 3.7 s.

So a proof over that product needs fairness and `ENABLED` checks outside
the modules that proofs load, and a larger stack for the prover process.

### Next theorem

Run-level root accounting over the live H chain: at every commit point of
the deletion product, `Bg`'s root count is `Sm`'s plus the references of
the root on removed fields still listed, and each kept key's list in `Sm`
is the kept part of its list in `Bg`. Then each kept-key handoff meets
the premises of `ChainLinkStart` with `Out(Root)` the removed references
on lists not yet woken. The run theorem still needs to show how each
removed-key wake changes the driver's accounting. It needs the product
loaded as above.

## Follow-up: root accounting over a live H run

The independent audit of `4363ded` reproduced 985 obligations in
RootAccount (106 s) and 46 in RootAccountLink (15 s), with no missing
or omitted proof, and all 13 controls failed at the expected theorem.
RootAccount must be checked separately before RootAccountLink.
The controls and staging runner were scratch work, not part of
`check:proofs`. Toolbox-mode exit status alone is not a proof verdict.

Moving the local release predicate to the top-level `WakeRel`
preserves both checked model graphs (14,768 and 871,620 distinct
states) and all 18 mutant detections. Fairness is unchanged.
The reproduced load failure on the live H branch is more specific
than the earlier product diagnosis: `ENABLED Client` under
substitution reaches the local parameterized release predicate.
It reproduces without the scheduler's fairness. One substituted
instance now loads at the default stack. Two still need
`node --stack-size=30000`, even without the accounting proof.

`RASpec` derives root dependency accounting throughout one run
under `[]IDP`. The wake's outside count is the root references on
other lists, and wake return restores the accounting with that
list removed. `IDP` still assumes valid symbol and reference IDs
and a defined status for the parser's CASE. The proof uses IDs 0–3.
Scratch checks on the two RunWake configurations support IDP, not
its general derivation.

`LinkOut` and `LinkZero` are state lemmas for two runs waking the
same ID. Under the per-list projection premise, the outside count
difference is the number of removed references on lists not yet
woken. When the driver still owes one of those references, it
cannot release the root at that wake's return. The lemmas neither
establish the projection along a deletion run nor prove the product
step that cuts an unmatched follower release. No released-value
agreement, completion preservation or Q62 closure is claimed.

## Follow-up: retained-list projection in a conditional deletion product

The audit of `4512c9c` reproduced RootRow (247 obligations, 18 s),
RootListProj (1,314 obligations, 162 s), and all 15 committed controls
on tla-ts 0.0.20. RootAccount must be checked separately. The
standalone runner now uses a cache directory inside each staged
run, regardless of the caller's environment. The two-instance
proof's front-end cost still exceeds the per-case target.

The product derives per-list count projection under renaming and
relates kept chunk statuses up to resolved/initialized equivalence.
At a shared kept-key wake it derives the removed outside count.
If that count is positive, the driver stays blocked at return.
A follower release at that point would disagree. This gives a
criterion for K3, not an enabled or reachable cut transition.

RowP covers only root rows with all fields non-root references of
kind `"$"`, with IDs 0–3. It does not cover text, null or Promise
fields. It fixes the kept fields, renamings and K2. The product
also assumes the two runs' ID and row premises and the actual
parsed rows. RowPSat witnesses consistent constants, not a run
satisfying those premises. The joint steps require both runs to
advance, so these theorems do not show that every allowed driver
step has a matching follower. Wire correspondence and matching
step existence remain open, as do released values, completion
and Q62.

## Follow-up: kept-wire matching and follower reads

The independent audit of `e4e04a3` reproduced 333 generic FIFO,
373 single-run wire-alignment and 457 two-run wire-step obligations
on tla-ts 0.0.20. Its runner took 299 s, and WireMatch alone took
96 s. The engine's frontend work on substituted instances and
timeouts on failed control obligations are still above the target.

The bounded probes confirm wire alignment without the after-tag
conjunct and witness single-run import behavior, not a reachable
two-run state. Thirteen proof controls broke their named theorems.
The unordered TLC control violates its assumption. The unconditional
import-pop TLC control instead attempts Tail on an empty sequence, so
it is an evaluation-error control, not an Al counterexample. Its
proof counterpart fails ClientQ as intended. The standalone runner
is separate from `check:proofs`.

The live step lemmas derive a matching BeginRow head when the kept
projection holds and the follower is idle. The idle premise is not
derived, nor is flush enabledness. The guard match uses the import
key/ID correspondence, still assumed at caller appends. The proofs
do not connect the renaming and kept set to RowP by a checked
instance, and regular wire tags are compared without JSON equality.
One-run alignment needs the P2695 condition. The IDP proof provides
it separately under CP, but the join is not checked here.

The removed-import K4 lemma covers no kept import following the
removed backpressure write. When kept imports remain, the driver
can enter regular phase before them while the follower has not
latched. That path needs a schedule construction or a justified
cut, not a claim that the lockstep lemmas already match it.
No run-level totality, value equality, completion or Q62 follows.
