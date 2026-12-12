# Released values at the joint commit of the deletion product

Historical proof-checking evaluation. The theorem statements, commands and
results below describe archived experiments. They carry no current Plan 9
coverage under Q69.

Follow-up to [tla-ts 0.0.20 proof evaluation](runner-evaluation-tla-ts-proofs.md),
"Follow-up: retained-list projection in a conditional deletion product",
and [the live IDP derivation](runner-evaluation-tla-ts-proofs-idp.md).
Base `27d9fda`. RootListProj relates counts and statuses of the two runs,
not values. This follow-up relates the retained field values. It closes no
coverage unit and changes no decided question.

## Archived results

Three proof modules in
[runner-evaluation-tla-ts-proofs](runner-evaluation-tla-ts-proofs/). They
use the live `FlightScalarRunWake`, `FlightScalarDecodeCompose` and
`FlightRefRelease` statements and do not change them, RootListProj, RootRow
or the Idp modules.

- `ReleaseValue` (extends `FlightScalarRunWake`) defines `RvVI`, a state
  fact of one run, and restates the parse, fill and return statements by
  their effect on field values. `RvRet`: at `WakeRet`, each root slot on
  the woken list gets `SymV(c)` for the row key `c`, other slots keep their
  value, a released root is `"init"` with value `ObjV`, and the woken chunk
  then reads `c` (`D!KeyOf`). `RvP2357`, `RvP2821`, `RvP1344`,
  `RvParseKeep` and `RvP1237` give the parsed value of each field and the
  root object at the parse end. `RvKeyP2695`: `P2695` keeps the key of a
  resolved or initialized chunk.
- `ReleaseValueRun` (extends `IdpRootAccount` and `ReleaseValue`) proves
  `RvSpec`: under `CP`, `Spec => []RvVI`. The step uses `HI` (`HSpec`) and
  `RA` (`RASpecCP`).
- `RootReleaseValue` states conditional deletion-step lemmas over two `ReleaseValue`
  instances, using RootListProj variable names. Some step shapes are
  not steps of RootListProj.
  `kept`, `pos` and the key renaming `vr` are constants. `Ren` renames a
  symbol value and keeps any other value. `VA`: every kept field `k` has
  `sobj[F(pos[k])] = Ren(bobj[F(k)])`.

`RvVI` states: the wake has filled every list position before `ri`, and
all of them at `"done"`; the root handler value is `"obj"` outside the
parse; a root released in the wake has owner value `"obj"`; an
initialized symbol chunk holds a symbol; and the parse cursor and row
facts that the effect lemmas need.

### Joint commit

`JRetValue`: at a joint step where both runs return from a wake (the JOK
wake-return branch of RootListProj), assume

- `AL`, pair alignment: for every kept `k`, the Bg woken list has a root
  reference at slot `F(k)` iff the Sm woken list has one at `F(pos[k])`;
- `VR`, key renaming: the Sm import row key is `vr` of the Bg key;
- `VA` before the step.

Then `VA` holds after the step. If both runs release the root, both root
chunks are `"init"` with the same `ObjV` marker. The field-content
relation is `VA` over `obj`, not equality of this marker. Both woken chunks are
`"init"` or `"resolved"`, and the Sm chunk's key is `vr` of the Bg key.

`BRetRemoved`: a Bg wake return whose list has no root reference at a kept
slot (`NoKept`, the slot form of RootListProj `RemZ`) keeps `VA`.

### Parse

`PVA`: every kept field before the Bg cursor has
`spv[pos[k]] = Ren(bpv[k])`. `JEnterValue` (joint `P1344`) establishes it.
`JNullValue` (joint `P2357`, with `spi = pos[bpi]`) and `JRefValue`
(joint `P2821`, both symbol chunks `"init"` with renamed keys) keep it.
`BRemovedValue` (Bg alone at a removed field), `BKeepValue` and
`SKeepValue` keep it. `JEndValue`: a joint `P1237` with every kept field
parsed gives `VA`. RootListProj has no joint `P1237` step, so this
lemma is not a checked case of that product.

`DiagPremises`: with every field kept, `pos` the identity, `vr` an
identity and equal fields, `KP`, `AL`, `VR`, `VA` and `PVA` all hold.
This does not witness all hypotheses of any live step theorem.

## Historical check

```sh
TLA_TS=<tla-ts 0.0.20 package dir> \
  node docs/support/runner-evaluation-tla-ts-proofs/release-value.mjs --jobs 4
```

Without `TLA_TS` or `--tla`, the script resolves `tla-ts` from the
repository and requires version 0.0.20. This checkout has no
`node_modules`. The runs used an existing pinned 0.0.20 package of another
local worktree, read only. Nothing was installed or downloaded. Each
tlapm run has `node --stack-size=30000`, its own process group and a 300 s
kill limit. ReleaseValueRun cites `HSpec` and `RASpecCP`: run
`check-idp.mjs` as well. On this base it passed all 21 checks in 143.2 s.

| Module | Obligations | Fresh time |
| --- | --- | --- |
| ReleaseValue | 135 | 12 s |
| ReleaseValueRun | 868 | 39–40 s |
| RootReleaseValue | 219 | 41 s |

Times include the summary run. The whole script took 2 min 34 s with
four jobs.

## Controls

Each control makes one edit and must leave an obligation of the named
theorem unproved. All 17 pass. Times are with four jobs, from the
fingerprint cache of the passing run.

| Control | Edit | Fails | Time |
| --- | --- | --- | --- |
| `l2215-no-fill` | `L2215` does not fill | `RvWake` | 9 s |
| `l2016-releases-null` | `L2016` sets `oval` to null | `RvWake` | 9 s |
| `p1237-keeps-hval` | `P1237` keeps `hval` | `RvParse` | 10 s |
| `wakeret-first-slot` | `WakeRet` fills by the slot of position 1 | `RvRet` | 17 s |
| `wakeret-releases-null` | `WakeRet` releases with `NullV` | `RvRet` | 7 s |
| `p2695-key-shift` | `P2695` reads the wrong token part | `RvKeyP2695` | 12 s |
| `fill-no-done-clause` | `RvFill` without its `"done"` clause | `RvRet` | 22 s |
| `rvspec-without-ra` | `RvSpec` cites `PTL` for `[]RA` | `RvSpec` | 2 s |
| `no-pair-alignment` | `JRetValue` without `AL` | `JRetValue` | 14 s |
| `no-value-renaming` | `JRetValue` without `VR` | `JRetValue` | 28 s |
| `alignment-one-way` | `AL` with `=>` | `JRetValue` | 10 s |
| `ren-identity` | `Ren(x) == x` | `RenSym` | 10 s |
| `removed-wake-kept-ref` | `BRetRemoved` without `NoKept` | `BRetRemoved` | 12 s |
| `cursor-misaligned` | `JNullValue` without `spi = pos[bpi]` | `JNullValue` | 30 s |
| `pos-not-injective` | `KP` without injective `pos` | `JNullValue` | 10 s |
| `p2821-no-key-renaming` | `JRefValue` without the key premise | `JRefValue` | 20 s |
| `end-before-last-kept` | `JEndValue` without all kept parsed | `JEndValue` | 14 s |

The live controls show that the proofs read the fill, the release value,
the handler update, the slot test and the key of the live statements. The
proof controls show that the product theorems use each premise. No model
check of the edited specifications was run.

## Residual

Exact premises that are not derived here:

- `VR` at a JOK wake return and the key premise of `JRefValue`. These are
  the transport premise that RootListProj leaves in its joint guards: the
  two wires give renamed kept import rows. `JRetValue` and `RvKeyP2695`
  carry the key renaming from the row to later parses.
- A parse end where one run moves alone. RootListProj moves `P1237` alone,
  and `EndClient` resets `pv`. `JEndValue` covers only a joint `P1237`.
  The alone case needs a relation that reads `pv` before `P1237` and `obj`
  after it.
- The joint field lemmas assume cursor alignment `spi = pos[bpi]` and
  the joint symbol case assumes both chunks are initialized. The
  product does not derive those premises here. The joint end lemma
  assumes all kept fields have been parsed.
- `PVA` and `VA` are not assembled as product invariants. The per-run
  `RvVI` proof uses `CP`, including finite `Pool`, which is not in
  `KP`. A later driver-only release is not related in status or marker
  by the removed-return lemma.

Not claimed: that every Bg run has a matching Sm run (follower totality),
completion, a larger ID domain (`Ids` is still `0 .. 3`), or Q62. Q60: no
state-space reduction is justified, as recorded at `ea92764`, so the checks
use the exact tla-ts 0.0.20 prover.

## Follow-up: asynchronous parse-end steps

The two parse ends need not be simultaneous. Once all kept fields
have been parsed, `BEndFirst` and `SEndFirst` transfer `PVA` into a
relation between the committed root object of the run that moved
and the parsed values of the run that has not moved. The other
run's parsed values are framed. If that relation still holds at
the second parse end, `BEndSecond` or `SEndSecond` gives `VA`,
framing the already committed object. All four lemmas use the
live P1237 effect through `RvP1237`.

The focused tla-ts 0.0.20 run proved 135, 868 and 247 obligations
in the three modules, with no missing or omitted proof. The
controls `async-bg-end-no-follower-frame` and
`async-bg-end-no-premise` failed at `BEndFirst` and `BEndSecond`
respectively. The original controls remain configured.

This is a step interface, not a checked lift to RootListProj.
The all-kept-fields condition and frame clauses must still be
derived for the product, and the intermediate relation must be
preserved by intervening actions. It does not establish the
slot-set relation, full run-level value agreement or completion.

## Follow-up: the live product between parse ends

Q60 does not supply a cutoff for this gap. The proof is fieldwise and
symbolic over the existing RootListProj product, including stuttering.
It keeps the product's existing ID scope and makes no fairness or
completion claim.

`RootAsyncValue` ties the same parsed, mixed and object relations to
`[PNext]_pv`. `EnterReady` derives the all-kept-fields comparison at
joint loop exhaustion from `RowP`, `FPRel` and `PVA`. The two live
`P6542` steps keep the parsed maps and move both clients to `P1237`.
`FirstEnd` permits either first end and frames the other client. Each
mixed case then preserves its relation until the other `P1237` step,
which establishes `VA` in that step's post-state.

The lagging client cannot take an edge or a joint step. The already
ended client may reset its parse locals because the mixed relation on
that side reads its object. The only admitted intervening write to
that object is Bg's removed-key wake return. `RemovedWakeSlots` derives
its kept-slot frame from `RemZ`, the wake's list snapshot and finiteness,
without pair alignment or a fill invariant.

The bridge takes `RowP` and `PVA` at loop exhaustion, `PInv`
throughout, and field indices in their live object ranges. The step
lemmas do not need `LP` directly. On a full `PSpec` history, the existing
`PSpecInv` supplies `PInv` under its `[]LP` premise.
`WidthsGiveSlots` obtains the index ranges from `RowP` when the row
lengths match the configured widths. The gap lemmas need neither
injectivity of the field map nor a separate all-kept-fields or frame
premise. They do not derive the earlier paired parse values, transport
key renaming, or alignment at a joint wake, and do not close Q62.

With exact tla-ts 0.0.20, `release-value.mjs --jobs 4` passed all four
modules and all 22 controls in 236 s. `RootAsyncValue` proved 296
obligations with the same summary count in 57 s. Its three controls
broke `EnterReady` by clearing the parsed values on loop exit,
`bGapClient` by dropping the live wake's slot test, and `SmFirstStep`
by admitting a solo Sm wake return.

## Product wake bridge

Q60 does not provide a cutoff for this bridge. It preserves the exact
kept-field mapping and the two live wake lists in the existing
conditional product. A count projection cannot distinguish lists that
have the same number of references at different slots. The proof checks
the slot predicates symbolically on that product's domain, without
claiming a reduction from larger ID domains or arbitrary matched runs.

[RootWakeValue](runner-evaluation-tla-ts-proofs/RootWakeValue.tla)
extends RootListProj and instances RootReleaseValue with the same
product variables and the same kept slots and position map.
At a joint wake return, `KeptWakeAL` reads the paired IDs from `JOK`,
uses `WakeSlotAlignment`, and identifies its slot tests with the exact
`RvListed` predicates that `JRetValue` requires. At a Bg-only wake return,
`RemovedWakeNoKept` obtains the removed ID from `BOK`, then uses `RemZ`
and the live wake snapshot to prove `BRetRemoved`'s `NoKept` premise.

Both slot theorems use the conditional product invariant as given.

With tla-ts 0.0.20, `root-list-proj.mjs` proved 247 `RootRow`, 1,432
`RootListProj`, and 21 `RootWakeValue` obligations, matching their
summaries with no missing or omitted proof. All 19 controls passed.
In the new controls, using the unmapped follower slot broke
`KeptWakeAL` in 24 s, and dropping `RemZ` from `PInv` broke
`RemovedWakeNoKept` in 26 s. The bridge check took 43 s with its
summary. The unchanged `release-value.mjs` suite also passed all
three modules and all 19 controls.

`KeptWakeVR` adds the key premise for a matched kept import. In
`WireAlign`, `BeginImportSnapshot` records the selected import row and
`ImportSnapshotKeep` carries it through E3745 and the wake while the
import remains active. `WireMatch` derives `MatchedWakeKeys` for that
pair. The wire relation preserves key text, and `KeptWakeVR` checks that
this gives `V!VR` when `vr` fixes the kept key texts. This does not
identify those texts with chunk IDs.

The independent tla-ts 0.0.20 audit proved 22 `RootWakeValue`
obligations, 64 snapshot obligations and 124 matching obligations in
45 s, 4 s and 30 s respectively. The wrong E3745 wake row, missing key
match and non-identity `vr` probes broke the expected obligations.
Matching-pair reachability and preservation across a whole product run
are not proved. Paired `P2821` writes still need their own key relation.
The per-run `RvVI` facts, full value invariant, follower totality,
completion and Q62 remain open in the product.

## Archived product wake value steps

Q60 gives no reduction here. Equal list counts can hide a write to a
different kept slot, and paired chunk IDs alone do not determine the key
text written at that slot. The proof uses exact slots, active import
snapshots and the live action frames, with the ID domain still `0 .. 3`.

[RootWakeStep](runner-evaluation-tla-ts-proofs/RootWakeStep.tla) proves
`VA'` for two live product actions. `JointWakeValue` extracts the two done
wake guards and client steps from `Joint`. It obtains `AL` from
`KeptWakeAL` and `VR` from `KeptWakeVR`, then applies `JRetValue`.
The matched snapshot enters through `MatchedWakeKeys`, the interface
that `WireMatch!PairedWakeKeys` proves for the two active snapshots.
`RemovedWakeValue` extracts the Bg client step and the Sm object frame
from `BAlone`. It obtains `NoKept` from
`RemovedWakeNoKept` and applies `BRetRemoved`. Both derive `KP` from the
row premise and the two row-width equalities.

Both steps use `PInv`, pre-step `VA`, and `RvVI` for each stepping
client. `ReleaseValueRun!RvSpec` proves the latter on a live run under its
own `CP`. The step theorems do not establish those run premises. The
joint step also needs the paired active snapshot and identity of `vr` on
kept key texts. Neither matching-row reachability nor the key relation
at `P2821` is proved. These are step preservation results, not a full VA
invariant or a follower-enabledness, completion or Q62 result.

The focused runner is `root-list-proj.mjs --wake-step --jobs 1` with
tla-ts 0.0.20. It checks the new module and runs controls that remove
the matched snapshot, key identity, or follower frame. The direct
comparison of the two instances' opaque `ClientStep` operators left
open obligations. The proof instead dispatches the done wake via
`ClientBy`, identifies the exact `WakeRet` across the instances, and
transfers the unchanged caller, scheduler, join and ghost tuple.
A targeted toolbox run over the whole module proved all 60 obligations
in 48.56 s with six prover threads. The independent audit ran the
committed runner, including summary, in 180 s. The positive check took
83 s, and the three controls took 29–34 s each and failed at the
expected key or frame step. The two timings use different invocations.
