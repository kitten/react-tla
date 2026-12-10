# Active-slot coverage at matched delivery samples

The unread FIFO projection deliberately excludes the row already selected
by `BeginRow`. The separate `ActiveCover` premise of `EmptyKeptDelivery`
says that any active follower row has an active kept driver row with the
same tag and renamed ID. It includes returned rows at `"ret"`.

- `CoverAtInit` starts with no follower row. `CoverAtPairedEntry` gives two
  active matched slots at an actual paired kept import or regular
  `BeginRow`, using `BeginRowKept` and its existing wire/queue and kept-ID
  premises. It does not derive historical import-key provenance.
- `WireAlign!NonEntrySlot` uses the actual producer, consumer read,
  client statements, retirement, and stutter. A surviving slot keeps its
  tag and ID. A live client statement (including E3745, wake and parser
  steps) keeps the slot through return, and `EndClient` drops it. The
  client-statement proof uses the existing `CaseP` and `AfterS` premises.
- At a non-entry step from a covered sample, `CoverNonEntry` gives an
  **iff**. The next sample is covered exactly when driver `EndClient`
  with a previously active follower also executes follower `EndClient`.
  Follower-first and simultaneous retirement satisfy the condition.
  Driver-first retirement with no active follower also satisfies it.
  Unpaired driver entry preserves existing cover by `CoverDriverEntry`.
  This is conditional transfer over these step classes, not a change
  to the live product. It does not license unpaired follower row entry.

In particular, the `B!EndClient /\ UNCHANGED Sm!vars` arm of
`RootListProj!BEdge` is in `PNext`, with no follower guard on that arm.
From a covered active pair with `bdpc = "ret"`, that move resets
`bdpc` to `"idle"`, `bdlab` to `"none"` and `bdrid` to zero, leaves
both wires unchanged, and freezes the active follower, even if the
follower is itself at `"ret"`. `DriverRetiresFirst` checks the resulting
failure of coverage for exactly those actions. This is a local
induction obstruction, not an initial-state reachability claim about
a combined wire/list product. In particular, the paired wire-entry
lemma is separate from `RootListProj!PNext`.

The existing close projection therefore still needs coverage at its
sample. The fact that closing does not move the active slots does not
recover cover lost earlier. No finite Q60 reduction is used. These are
symbolic step checks, not follower totality, readiness, or completion.

## Reproduction

Use the installed tla-ts 0.0.20 package directory:

```sh
node docs/support/runner-evaluation-tla-ts-proofs/wire-cut.mjs \
  --tla "$TLA_TS" --jobs 1 --limit 125 \
  --only WireAlign --only DeliveryDebt --only RootDeliveryProj \
  --only cover-entry-no-kept-id --only cover-no-retirement-order \
  --only cover-parse-changes-slot-id
```

The controls drop the kept-ID bridge used at entry, demand unconditional
preservation despite asynchronous retirement, and let live P1344 overwrite
the row ID, respectively.

On 0.0.20, all obligations checked in `WireAlign` (473), `DeliveryDebt`
(34) and `RootDeliveryProj` (77). The controls left open respectively the
paired-entry projection, the non-entry QED, and the P1344 ID frame.
