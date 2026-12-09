# Plan 9 round 3 formal-evidence burndown

Baseline: `c63ffa9`, React `f732f2ad70f3`. Q66 keeps round 3 in Plan 9.
Q67 changes what closes an obligation. An audited source argument is a
refinement input, not a checked guarantee. Optional Q61 renderer
read-syntax lifts are frozen. Q62 remains unmet, with no qualified pass.

| Inventory | Units | Open | Formally closed | Counted FAIL |
| --- | ---: | ---: | ---: | ---: |
| Producer and observed-role rows | 35 | 35 | 0 | See iterator ledger |
| Iterator families | 13 | 13 | 0 | See cells below |
| Iterator evidence cells | 78 | 76 | 0 | 2 |

These are separate views, not additive totals. The first view tracks the
producer/role rows in the [coverage matrix](flight-wire-coverage-matrix.md).
The second view groups the six evidence dimensions in its iterator family
ledger. Iterator overlaps are counted in the ledger, not again as new
producer guarantees. A whole row stays open if any required part is open.
The two exact allowances are Q65 at the terminal-call cell and Q64 at the
surplus-call cell of the rejecting-repeatable family.

| Iterator family (matrix order) | Open cells | Closed cells | Counted FAIL |
| --- | ---: | ---: | ---: |
| LLP 0126 single-shot | 6 | 0 | 0 |
| LLPs 0143–0144 hint/text yields | 6 | 0 | 0 |
| LLPs 0145/0147/0148 returns | 6 | 0 | 0 |
| LLP 0149 long fields | 6 | 0 | 0 |
| LLPs 0150–0151 record yields | 6 | 0 | 0 |
| LLP 0152 scalar return | 6 | 0 | 0 |
| LLP 0153 record return | 6 | 0 | 0 |
| LLP 0154 long text return | 6 | 0 | 0 |
| LLP 0156 single-shot mixed roots | 6 | 0 | 0 |
| LLP 0157 repeatable mixed roots | 6 | 0 | 0 |
| LLP 0158 outcome Blob leaves | 6 | 0 | 0 |
| LLP 0159 root Blob fields | 6 | 0 | 0 |
| LLP 0130 and LLPs 0136–0141 rejecting repeatable | 4 | 0 | 2 |

Baseline triage of the open cells: 29 prose-only, 11 hand proofs over
models, 12 fixed-size checks, and 24 with uncovered residue. These buckets
are assigned in the order uncovered, hand proof, fixed check, prose only.
They are bookkeeping, not grades of formal proof. For the 35 producer
rows, the baseline inventory found 26 with prose evidence, 5 with
fixed-size evidence and 4 with uncovered residue. None of those rows is
recorded as formally closed.

## Closure criteria

Record the property or proof identifier, exact scope and source
correspondence, command and checked result, and detected mutants.
For model checking, record the [Q60 justification](flight-wire-all-orders.md#q60-reduction-test)
that preserves a violation at the checked bound. Fixed-size checks
without that argument remain regressions. Where no justified bound is
available, use a TLAPS proof checked under Q59. Prose explains and cites
the checked artifact. Neither a source audit nor seal integrity changes
the formal count.

Start with scalar data independence, per-leaf composition, and
DEV/production noninterference. Source correspondence for composition
(B33–B34 at `84657b6`) is independently reviewed as source correspondence at `c098e39`. It
remains open under Q67 because no checked formal evidence or mutants
carry the guarantee. This batch closed zero formal units. For each subsequent batch
record the commit, scope, checked evidence, mutants, newly closed units
and outstanding obligations. Keep Q64 and Q65 as the two exact counted
FAILs. Round 3 landing still requires the Q62 all-order criterion, not
just closure of a scoped lemma.

The scalar data-independence candidate (LLP 0165) has independently
reproduced finite lockstep and mutant checks. It remains F evidence:
the arbitrary-size parametric lift and pinned-source transfer are open.
No producer row or iterator cell closes in this batch.

LLP 0166 records an independently audited Q60 reduction for three
abstract Date–Blob composition safety properties. All 17 mutants were
caught in the focused rerun. The MB1YT source refinement and base
agreement remain open. Producer and iterator closure counts are unchanged.

LLP 0167 records audited finite DEV/production checks (three profiles,
21 detected mutants). Source transfer is open: DEV defers callbacks
that production can run synchronously, and reentrant registration can
change callback order. The arbitrary-size reduction is incomplete.
Closure counts are unchanged.

## ETA

No formal units have closed in this baseline, so there is no observed
formal closure rate. Estimate from completed audited batches rather
than the old prose throughput. The first ETA checkpoint is the first
checked, mutant-backed reusable lemma and its verified family
instantiations. Re-estimate each batch from scope and count reductions;
keep unbounded proof and refinement gaps separate from work with a
measured rate.

## Q68 exit review

Before requesting exit review, sweep Plan 9 rounds 1–3, including their
LLPs and modules. Report findings by round. Earlier plans are outside
this sweep and remain for the full-repository reviews in Plans 12 and 14.

- Count guarantees backed only by LLP prose or audited prose as open.
- Replace per-cell cross-product enumeration with reusable checked
  properties and mutants where data independence, composition,
  noninterference or symmetry applies.
- Identify optional or speculative lifts that add no checked guarantee.

LLPs remain guidance and justification. A guarantee needs a TLA property
checked at a Q60-justified bound or a checked Q59 TLAPS proof. Record
open findings from all three rounds separately from the round 3 baseline
counts above. Do not reopen decided questions.
