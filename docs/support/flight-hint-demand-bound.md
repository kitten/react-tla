# Q69 ruling for LLPs 0143–0144

The evidence below closes four iterator ledger cells at the audited bound only.
There is no Q60 cutoff. More rows, hints, byte categories or call sites
can introduce new cuts, completions or outstanding obligations.

## Exact scope

One pinned production webpack Node response, one successful single-shot
handle, with one empty text yield and a payload-free `C`. Exactly two
admitted calls with the second repeating the first key, one actual hint
row, and no other hint execution. Check `Gap = 0, 1, 2` separately
(hint component only, split sites, generator only before first suspension).
Use the healthy writable, FIFO/no-reentry and service premises of
LLP 0143, including a dispatcher that changes no Flight state.
Consumer demand is one fixed, straight-line program of three zero-argument
`next()` calls in order after root acquisition, independent of hint
effects. Any number of calls can be made before or after the yield, `C`
or EOF, subject to that root gate. Fairness owes all three calls, not
just the calls that already happened.

- Flush profile: `NCalls=2, Repeats={2}, NReg=4, NRoot=2, RPair={3},
  Accepting=FALSE, View=8, HBytes={101,201}, HDirect={1}, PBytes={302},
  RBytes={102,202,300,402}, RDirect={}, Prefix=0`. These are normalized
  lengths, not the byte lengths of literal React rows or the Node view.
- Frame profile: `NReg=4, EmptyRows={3}, NHint=1, RLen=2, HLen=1`.
  Check every placement of the hint between regular rows, including
  before the first and after the last, and all 256 cut masks on the
  nine abstract units for each placement. Keeping even the placements
  not produced by the flush profile avoids assuming priority when
  testing the client re-split. The aggregate of identical paired
  frame logs is exact for the demand model because its successors
  read only those logs, not the cut mask. Empty projected frames
  stay in the log.
- Demand profile: same frame constants plus `Want=3, Fault="none"`.
  Ordinals 1, 2 and 3 are the empty item, explicit terminal, and one
  surplus call respectively.

A concrete source interpretation of the bound has a single direct
hint, short staged regular strings with total bytes below the real
4096-byte view, and FIFO partitions cutting only between the following
units. Each regular row has a first ID byte and an indivisible
remainder ending at its last byte. The hint is one indivisible unit.
For a text header with no body, its last byte is the comma.
No claim about other byte partitions or exact byte counts follows
from this check. The finite check does not cover nonempty yields, extra
calls, writers, imports, multiple handles, failures, other hint sites,
relationship of JS object identities, listener scheduling and delivery,
reentrant callbacks or any renderer or Q61 claim.

## Pinned-source correspondence

All source below is at `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

- In `ReactFlightServer.js`, registration and the initial producer
  visit run in the root walk. The stream start is pushed at 2030, the
  done branch builds the payloadless `C` at 2044–2063, and the yield
  queues an atomic pair via 6576 and 5602. The admitted hint path
  (2140 and 5848, with LLP 0142 dedupe) does not allocate a regular
  row or count a close unit. The hint loop precedes the regular loop
  in 8001–8210, and the regular loop samples only after submitting
  both chunks of the pair. The model preserves the sticky false
  sample and drain path. Under the stated concrete interpretation,
  the direct hint takes either host result and regular strings make
  no in-loop host write. Use a true result for any extra modeled
  regular write on a normalized view fill. With a false hint sample,
  the regular loop still tries its first available entry and stops
  with sticky false. The final staged tail's result is ignored
  (`ReactServerStreamConfigNode.js` 62–104 and 203–218).
- In `ReactFlightClient.js` 6206–6312 the final byte completes a regular
  row except for an empty text header. The following byte completes that
  row without being consumed. Compressing the permitted units preserves
  those endpoints. If deletion removes a hint-only successor frame,
  the re-split moves a real single ID byte, not the remainder of a
  row. This can complete the empty text without completing the next
  row or changing the byte word. The re-split can be used for the
  hint-free input independently of its own flush boundaries.
- The logical root gate is row 2 (`ReactFlightClient.js` `getRoot` at
  546 and the B2 root parse). A later host turn taking a ready root can
  be represented by delaying the first call. The item at 4106 is
  installed or fills a previously reserved read slot. The close at
  4152 installs or fills the terminal slot and resolves every reserved
  surplus with the undefined recipe. Reads at 4207 either use or
  reserve the indexed slot, or take the closed fast path. The
  payloadless `stopStream` at 4234 supplies the undefined recipe.
  The model treats that recipe as readable on demand once supplied,
  not as eagerly initialized by receipt. Its slice is atomic only
  relative to external demand, under no reentry. Normal EOF has no
  remaining iterator work to reject after `C` (1563 and LLP 0126 B4).

## Verdict and ledger disposition

Run `scripts/check-flight-hint-demand.sh <new report dir>`. Reproduced
with native everystate 0.4.7 (SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`).
All positive queues exhausted. Counts are generated / distinct, then
maximum search depth.

| Check | Result |
| --- | --- |
| All existing invariants, `Refines`, `Completes` on each transport gap | PASS, each 611 / 349, depth 30 |
| `ResplitPartition`, `ResplitSameLog`, `ResplitMinimal`, `RowsOnce` | PASS, 2560 / 1280, depth 1 |
| `FrameAgreement`, `OrdinalResults` | PASS, 6704 / 3706, depth 14 |
| `OwedProgram` under weak fairness of Slice, Request and EOF | PASS, 6704 / 3706, depth 14 |

Coverage for demand safety and liveness is Slice 956/2330, Request
1890/2406, EOF 688/688 (action distinct/generated as printed).
All transport actions had nonzero distinct coverage in each profile.
The static frame `Next` intentionally only stutters. Search and final
liveness each finished in less than one reported second. Witnesses
reached an early terminal reservation, a terminal still callable after
`C`, an early surplus reservation and first demand still possible
after EOF. Controls detected a split pair at `PairAtomic`, naive hint
deletion at `FrameAgreement`, premature terminal readiness and
surplus replay of the item at `OrdinalResults`, and missing request service at
`OwedProgram`. These are exhaustive checks and counterexamples, not
simulation. The unchanged broader iterator-hint regression script
also passed, but its other profiles are not part of this ruling.

- **Word, blocks and slicing** is satisfied for this bounded word by
  atomic pair publication, FIFO erasure and the checked frame partition
  and log equality.
- **Calls through the terminal ordinal** is satisfied for ordinals 1–2
  by frame agreement and readiness/results at every demand point.
- **Surplus calls past it** is satisfied for ordinal 3, both reserved
  before `C` and read after it, by the same ordinal check.
- **Completion** is satisfied for the fixed three-call owed program
  by transport completion and demand liveness, including normal EOF.
- **Attachments and callbacks** and **Composition and Q61** stay open.
  The model is paired at the slice seam, but does not check a delivery
  or renderer composition.


The audit does not count the profile's vacuous `NoHintStop` or
`HintsFirst` checks as priority evidence. The imported
`A!HintsFirst` is checked separately. The three gap profiles have
equal graph counts but need not have identical reachable states.
The transport and demand checks share the four-row word at the
slice seam, not a joint live flush-to-demand trace. The normalized
view size can admit an extra regular write not present at the
concrete 4096-byte view. None of these checks extends the ruling to
other hint lengths, cuts inside a longer remainder, or a second
surplus call.
