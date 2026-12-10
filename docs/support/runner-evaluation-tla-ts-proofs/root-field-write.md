# Exact P2695 guard and P2821 field write

Q60 does not justify a finite reduction for the exact status at the next
cursor or for the field-map update. This audit uses the live one-run
modules with symbolic `NF` and `Pool`, under their existing assumptions
(including the live ID domain `0 .. 3`). It does not load the two-run parse
draft at `b74452f` or change a default gate.

[RootFieldWrite](RootFieldWrite.tla) checks the following interface.

- `InitAfter2695` uses `ReleaseValue!RvBy` to dispatch the live action.
  A resolved reference initializes, an already initialized reference
  frames, and a pending reference goes to P2357. The row and cursor stay
  fixed, so P2821 has the exact `init` status at its **post-state** field.
- `AlignedEntry` takes the projected cursor and the status-class
  equality, not exact equality across runs. In
  [RootListProj](RootListProj.tla), for `bdpc = "P2695"` and
  `bpi \in kept`, `FPRel` aligns the PCs and rows, `PosAt` gives
  `spi = pos[bpi]`, and `RowP` identifies the follower's field ID as
  `sg[Key(bpi)]`. Hence `CsK` supplies the two status classes at that
  field. Instantiate `k` as `pos[bpi]` and `driverStatus` as
  `bcs[Key(bpi)]`. The live follower step, not `CsK`, establishes
  `init`. `ClassDoesNotGiveInit` checks why the relation at P2821 alone
  cannot supply that fact, even with the driver's exact guard in `FPRel`.
- `ParseGuardStep` checks the one-run dispatch from parse entry and the
  field loop. Other parse actions leave the guard vacuous. For intervening
  non-client moves, `InitFrame` needs the follower PC, row and cursor
  unchanged, and at P2821 the status at that field unchanged. Stutter
  supplies this directly, the two-run `SFrame` supplies it when only the
  driver moves, and `Sm!ProducerKeeps` supplies it when the follower
  producer moves. This is an action premise, not a claim that
  `CsK` or `RvVI` alone preserves the guard.
- `KeptFieldWrite` reuses `ReleaseValue!RvP2821` for the raw update and
  uses the exact guard with `RvSym` for the stored symbol. The missing
  discharges for a kept field are `pi = k` and `k \in 1 .. NF` (in the
  follower, from `PosAt` and the projected slot bound, e.g. from
  `RowP` and `Len(SR) = NFs`). `RvDom` then puts `k` in the map's
  domain, so the update is not an out-of-domain EXCEPT. The step writes
  that slot, frames every other slot, preserves the domain and advances
  to P6542 with cursor `k + 1`.

This checks the one-run interface and the projected status test. The
specialization above is a handoff to the product, not a checked
two-instance theorem. It does not prove parsed-value agreement, any key
renaming, the whole PVA invariant, or Q62.

Run the standalone audit with an already installed package. It checks
both the interface and the reused `ReleaseValue` proofs, and runs the
live and premise controls in separate scratch copies, one at a time.

```sh
node docs/support/runner-evaluation-tla-ts-proofs/root-field-write.mjs <tla-ts-0.0.20-package-dir>
```

The tla-ts 0.0.20 audit proved all 135 `ReleaseValue` and all 66
`RootFieldWrite` obligations, with no missing or omitted proofs. All six
controls left the intended obligation open. They skipped initialization
of a resolved field, routed pending to P2821, compared exact statuses
instead of classes, removed the status frame, removed the exact init
guard from the write, or wrote slot 1 instead of the active slot. Each
case took under 14 seconds in the focused run.

## Retained root objects after parse

`RootCommittedPair` separates the committed-state induction from value
agreement. Its two client lifts use live RA, RI, RP and IDP. Its
non-client lifts cover producers, arrival and return edges, and stutter.
Later arrivals remain admitted. Neither a consumed read nor a unique
regular row is required. The frame preserves both objects when there
is no actual driver done return. SOK permits a follower wake step before done, but excludes a
unilateral follower done return. PInv excludes the joint field-loop
case when the follower is at wake, so any follower done return is
paired with a driver done return.

```sh
node docs/support/runner-evaluation-tla-ts-proofs/root-field-write.mjs --committed-pair <tla-ts-0.0.20-package-dir>
```

These are symbolic product safety steps. They give no reachability,
totality, completion, source transfer, finite cutoff, or Q62 conclusion.
The audit proved all 60 obligations and rejected both controls: admitting
a unilateral follower done return and using the frame on a driver done
return. The phase-to-commit handoff and done-return composition are not
checked here.
