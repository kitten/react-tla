# Exact follower init in the deletion product

Q60 gives no cutoff for exact init at the paired symbol write. This
uses the symbolic proof checker on the existing product and its existing
chunk ID domain `0 .. 3`. It does not check `b74452f` or add a gate entry.

[RootFieldHandoff](RootFieldHandoff.tla) checks the product spelling of
[RootFieldWrite](RootFieldWrite.tla)'s guard. It uses the audited
[RootListProj](RootListProj.tla) instances directly, so the proof does
not equate full client actions from different instances.

- `KeptAlignment` uses `FPRel`, `PosAt` and `RowP` to identify the
  follower PC, projected cursor, and active chunk. `CsK` synchronizes
  the pending test, not exact status. `JointFieldInit` uses the live
  follower effect from `RootRow!FieldStep`. At P2695 a resolved chunk
  initializes, an initialized chunk stays initialized, and pending
  goes to P2357. Only the first two enter P2821, with the same row and
  cursor and with exact post-state init. Other joint field steps,
  including the joint P6542 end test, leave the guard vacuous.
- `InterveningFrame` derives the follower PC, row, cursor and active
  status frame for every non-joint product or stutter move during the
  parse. `SFrame` covers driver producer steps, driver-alone client
  steps (removed fields) and stutter. `Sm!ProducerKeeps` covers follower
  producer steps. Neither row edge is enabled at a parse PC, and
  `SOK` forbids a follower-alone client step there.
- `ParseInitStep` combines those cases. While the product remains in the
  field loop and has the structural premises on every step, it carries
  the exact guard across any number of intervening moves. This is a
  step theorem, not a proof of global guard reachability from `PInit`.
- `PairedWriteGuard` gives the exact statuses and the in-range aligned
  cursors for the paired P2821, using `Len(BR) = NFb` and
  `Len(SR) = NFs`. The structural witness checks the displaced slot
  `3 -> 2` with chunk ID `2 -> 1`, and that the class relation still
  allows init versus resolved. It is not a reachable trace witness.

The write effect itself remains the one-run `KeptFieldWrite` theorem
under its run's `RvVI`. To compare the two written symbols requires a
separate equality `Sm!D!KeyOf(SKey) = vr[B!D!KeyOf(bprow[bpi][2][2])]`
for the two reads at that pair. The chunk ID map `sg` gives no
registry-text equality. This audit neither discharges that equality nor
checks PVA, follower enabledness, completion or Q62.

Run the standalone proof and negative controls using an installed
tla-ts 0.0.20 package.

```sh
node docs/support/runner-evaluation-tla-ts-proofs/root-field-write.mjs --handoff <tla-ts-0.0.20-package-dir>
```

The proof and summary agreed on 119 obligations with no missing or
omitted proofs (23.3 s). The controls failed at the intended obligations:
dropping the exact guard at the paired write (13.8 s), permitting a
follower producer step to overwrite the active status (44.9 s), and
skipping initialization in the live P2695 action cited by `FieldStep`
(18.2 s). The controls run sequentially in separate scratch copies.
