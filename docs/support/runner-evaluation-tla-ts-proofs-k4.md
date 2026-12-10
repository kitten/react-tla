# K4 cut admission in the root deletion product

Follow-up to [tla-ts 0.0.20 proof evaluation](runner-evaluation-tla-ts-proofs.md),
"Follow-up: kept-wire matching and follower reads". Base `6e83947`.
That record leaves open the removed-import backpressure path with kept
imports remaining. This follow-up proves that the product must cut on
that path when the driver writes its next regular row, and that the
stronger per-step K4W premise excludes that cut. It closes no coverage unit and
changes no decided question.

## Q60 review

The lemmas are stated for every `NFb`, `NFs`, kept key set `KK`, kept
ID set `KI`, renaming `sg` and `Pool` that meet the WireMatch `ASSUME`
(`Cardinality(Pool) <= 3`). They use no state-space reduction and no
finite bound, so they need no Q60 cutoff and give none. The live ID
domain is still `0 .. 3`. The TLC probes are positive reachability
controls on one run at `NF = 2`. They are not evidence for other sizes.

## Choice

The task allowed two routes: a reusable proof of K4 cut admission, or a
derivation of `IKp` from caller allocation under a stated
first-occurrence key/rank relation. This follow-up takes the first
route. `IKp` stays a premise at caller appends, as before.

## Result

The modules are in
[runner-evaluation-tla-ts-proofs](runner-evaluation-tla-ts-proofs/). They
use the live `FlushImp`, `FlushReg`, `BeginRow`, `Sched` and schedule
actions through the WireMatch instances `B` (`Bg`) and `Sm`. They do not
change the live modules or WireProj, WireAlign and WireMatch.

- `WireCount` (generic, over `WireProjDef`): the length of a kept
  projection is the number of kept source entries (`WRCard`). A kept
  source append lengthens every projection by one (`WRAppCount`). A kept
  source entry and a projection entry appended together are matched by
  `Mt` (`WRAppLast`). A source with a kept entry has a nonempty
  projection whose head matches a kept entry (`WRHeadOf`). These use the
  bundled `FiniteSetTheorems` lemmas `FS_Interval`, `FS_Bijection` and
  `FS_AddElement`, which are trusted.
- `WireCut`:
  - `K4Cut`: a `Bg` `FlushImp` with the result false (backpressure), a
    removed head key and a kept key in the tail of `bimp`.
  - `K4CutEnter`: if `Sm` does not move, the relations `WRel`, `WRelP`,
    `IKq` and `IKp` hold after the step. `Bg` is in phase `"reg"` with
    the latch false. `Sm` still owes an import (`SOwes`). The head of
    `simp` has a kept key, and its ID is `sg[x]` for an `x` in
    `bskip' \cap KI`. So the import that `Sm` must write next is the
    renamed kept import that the `Bg` latch skipped.
  - `LatchOneReg`: with the latch false, a `Bg` `FlushReg` keeps it false
    and moves to `"end"`. So the flush writes at most one regular row, R,
    after the backpressure import.
  - `K4Witness`: under `K4W` (a removed import does not report
    backpressure while a kept import is still queued), no `K4Cut` step
    occurs. The backpressure write is a kept write, and with `Sm`
    writing its head with the same false result, `FlushImpKept` gives the
    relations and `sskip' = {sg[x] : x \in bskip' \cap KI}`. Both runs
    are then in phase `"reg"`.
  - `SmWire`: a `Sm` step moves the `Sm` wire only by `FlushImp`,
    `FlushReg` or `BeginRow`.
- `WireCutOwe`:
  - `SOwesKeep`: while `Sm` owes an import, every `Sm` step other than
    `FlushImp`, and the stutter, keep `SOwes`. The proof goes through
    each live schedule action: the idle and retry actions are disabled
    by the job and phase, and `ImpDone` by `fd` and a nonempty queue.
  - `SmAloneBreaks`: a `Sm` `FlushImp` breaks `WRel` when the `Bg` wire
    is unchanged, gains a removed entry, or loses its head by `BeginRow`.
  - `K4MustCut`: at a `Bg` `FlushReg` while `Sm` owes an import, no `Sm`
    step and no stutter keeps `WRel`. `Sm` `FlushReg` is disabled in
    phase `"imp"`. `Sm` `FlushImp` appends an import entry where the kept
    projection needs the regular entry. Any other step leaves the `Sm`
    wire one entry short or two entries short.

Together the lemmas describe a mismatch at R if the follower
still owes an import. Showing that it still owes the import at that
point needs a driver frame lemma: no proved chain here covers every
intervening Bg step. K4W prevents the cut under its per-step premise.
B12 of the `2404833` candidate supplies that condition only before R,
not after it. It also does not enable the follower's matched write.

The audit reached a post-R counterexample to treating B12 as an
all-step K4W premise: at NF = 3 a drain can write removed c2 with
backpressure while kept c3 is queued, after the earlier backpressure
key c1 and R have been written. B12 can keep c1 and c3 without keeping
c2. This is a single-run finite witness, not a product trace. The
after-R independent scheduler path remains open.

## Premises and limits

- `PhL` (the producer phase, flush flag, caller label and job agree
  before the write) and `bjob # "none"` are premises of `K4CutEnter`.
  They are not derived. `2404833` states the phase agreement before R
  as a checked property of its TLC link, not as a proof.
- These are step lemmas. No theorem follows a whole product run, shows
  that a cut is reachable in the product, or shows follower totality.
- `K4W` is stated for each `Bg` step. It is stronger than the B11 K4
  ("a key in K has its import after R"): it also covers a flush in which
  no regular row follows. In that flush no cut is shown necessary. The
  phase lockstep is then lost (`Sm` stays in `"imp"`), and that path
  stays open.
- `IKp` at caller appends, the first-occurrence key/rank relation and
  the open ID domain are not addressed.
- No released-value agreement, completion preservation or Q62 closure
  is claimed.

## Check

```sh
node docs/support/runner-evaluation-tla-ts-proofs/wire-cut.mjs --tla <tla-ts 0.0.20 dir> --jobs 6
```

The runner stages the live modules and the proof modules in a scratch
directory, runs the probes, proves the three modules and runs the
controls. Each command runs in its own process group and is killed at
170 s. A module passes when every obligation is proved or trivial in
toolbox mode, the count equals the toolbox total, and the summary has no
missing or omitted proof, as in `wire-proj.mjs`. WireProj, WireAlign and
WireMatch are checked by `wire-proj.mjs`. The runner is separate from
`check:proofs`. No package was installed: the run used an existing
local tla-ts 0.0.20 package through `--tla`.

| Module | Obligations | Time |
| --- | --- | --- |
| WireCount | 102 | 1 s (15 s on the first cold run) |
| WireCut | 75 | 35 s |
| WireCutOwe | 167 | 45 s |

The whole script took 197 s for 2 probes, 3 proofs and 15 controls,
with six jobs. All passed.

## Controls

Each proof control makes one edit and must leave an obligation of the
named theorem unproved.

| Control | Edit | Fails | Time |
| --- | --- | --- | --- |
| `projection-range-subset` | WireProjDef range is a subset | `WRCard` | 7 s |
| `projection-unordered` | WireProjDef without `Inc` | `WRAppLast` | 42 s |
| `k4cut-kept-head` | `K4Cut` without the removed head | `K4CutEnter` | 95 s |
| `k4cut-no-kept-left` | `K4Cut` without a kept tail import | `K4CutEnter` | 43 s |
| `k4cut-any-result` | `K4Cut` without the false result | `K4CutEnter` | 96 s |
| `cut-skip-not-renamed` | the skipped ID is not renamed | `K4CutEnter` | 60 s |
| `witness-without-k4` | `K4Witness` without `K4W` | `K4Witness` | 18 s |
| `live-latch-free` | RunWake `Results == BOOLEAN` | `LatchOneReg` | 45 s |
| `owes-any-phase` | `SOwes` without phase `"imp"` | `K4MustCut` | 54 s |
| `owes-no-job` | `SOwes` without a job | `SOwesKeep` | 34 s |
| `owes-not-flushing` | `SOwes` without `fd` | `SOwesKeep` | 55 s |
| `live-impdone-ignores-fd` | Schedule `ImpDone` guard only on phase | `SOwesKeep` | 55 s |
| `live-endclient-moves-wire` | RunWake `EndClient` frees `joinV` | `SmWire` | 36 s |
| `alone-with-kept-entry` | `SmAloneBreaks` admits a kept append | `SmAloneBreaks` | 32 s |
| `must-cut-without-owes` | `K4MustCut` without `SOwes` | `K4MustCut` | 53 s |

The live controls show that the proofs read the live latch, the live
`ImpDone` guard and the live `EndClient` frame. No model check of the
edited specifications was run.

The two TLC probes on one live H run (`NF = 2`, `Pool = {c1, c2}`) are
violated as required:

- `NoK4Cut`: phase `"reg"`, latch false, the last wire entry is an import,
  and an import of another key is still queued. With that key kept and
  the written key removed, the step that reached this state is `K4Cut`.
- `NoCutWrite`: R follows such an import in the same flush, with the
  latch false and the other import still queued. This is the
  `K4MustCut` point.

These show reachability in one run, not in the product.

### Timing

The proofs are within the one-minute case limit, but WireCut and
WireCutOwe are not well under it. Their cost is many small serial
obligations; `--threads` did not change it (52 s and 54 s for the
unsplit module). Splitting the module in two lets them run in parallel.

Eleven controls take 32–96 s. The cause is the backend cascade on each
false obligation: SMT stops at 5 s, Zenon fails or stops at 10 s, and
Isabelle stops at 30 s, as in FALSE-UNPACK-ISABELLE. `k4cut-kept-head`
and `k4cut-any-result` leave two false obligations, so they take about
90 s. Attempt 1: the current proof, 194 s and 197 s for the whole
script. Attempt 2: the `K4Cut` premises unpacked in one step, 164 s and
at most 58 s for each control. But then the three `k4cut-*` controls
fail at the restated unpacking, not where the proof uses the premise.
That weakens them, so attempt 2 was reverted. A shorter `--stretch` is
not adopted.
