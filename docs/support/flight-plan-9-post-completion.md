# Plan 9 post-completion pass

The Q68 sweep starts at `f2e3c58a` and covers the four Flight rounds.

| Round | Gap found and checked correction | Remaining scope |
| --- | --- | --- |
| 1 · Server | Added slot-quantified reservation and abort frames, an append-only delivery check, and three named faults. Requiring the public `Offer` relation on visible work replay steps rejects an unregistered prepared value. [Round 1 evidence](flight-server-round-1.md) | General cutoffs, nested references, callback correspondence and drain liveness still need evidence. |
| 2 · Client | Quantified offer availability and received-row retention over slots and rows. Replay now checks checkpoint labels against their events and confirms readable EOF. Named faults and replay controls exercise those boundaries. [Round 2 evidence](flight-client-round-2-audit-fixes.md) | The checks use finite slot, fragment and event bounds. Development idle initialization remains outside the fixture schedules. |
| 3 · Wire | Reviewed all 35 producer and observed-role rows and 78 iterator cells. Added a per-registration check that native notification consumes its own J2 job and a mutant that substitutes allocation identity for rendered labels. Corrected evidence grades and the failure tally. [Round 3 sweep](flight-wire-round-3-burndown.md#q68-exit-review) | The new properties cover bounded abstract schedules. Broader source and host correspondence still need evidence. Optional Q61 read-syntax lifts remain frozen. |
| 4 · Actions and replies | Paired the result replay with finite receipt, EOF, ordered projection and service properties. Made reply permanence and multipart content explicit in the models. Corrected the distinction between form destination preservation and state matching. [Round 4 evidence](flight-actions-round-4.md) | The result model abstracts bytes as offsets. Public Node form correspondence and a Q60 cutoff remain open. |

The refinement shares the artifact provenance checks between the Round 4
reply-value and result runners. It retains both fixture sets, all checks,
and the original CLI and report fields. The refinement itself removes 30
net lines from `scripts/`. Across the sweep and refinement, `harness/`
and `scripts/` have 76 insertions and 94 deletions, a net reduction of 18.
The refined runners passed all 20 reply round trips and 16 result replays.

Integrated verification passed 18 selected Everystate configurations and
63 named controls, both four-build server and client replay suites and
their seven negative controls. LLP reference and pairing checks passed
across 190 LLPs. Verification was scoped to the pass.

R-103 through R-107 and the five enrolled Flight failures retain their
scope. Q62 remains unmet and the Row 70 runtime check stays blocked.

## Layers review follow-up

The review corrections mark every-size arguments as open wherever the
evidence is prose induction or finite fixtures. The optional read-syntax
lifts in LLP 0162 B30–B46 remain frozen. Q66–Q68 are restored from the
decision record, and Plan 12 follows the later Q69 model-checking rule.

The registration inventory found 84 module/property pairs without a
named mutant. Everystate caught all 84 additions on the intended checks.
The integrated inventory covers 842 distinct configured model/property
pairs with no registration gaps. The three generated replay configs
retain their nine named negative replay variants.

- [Wire A–M](flight-a-m-model-mutant-evidence.md), 42 additions
- [Wire N–Q](flight-n-to-q-mutant-evidence.md), 12 additions
- [Wire R–Z](flight-plan-9-r-z-mutant-evidence.md), 27 additions
- [Lifecycle and replay](flight-lifecycle-mutant-and-replay-coverage.md), three lifecycle additions
