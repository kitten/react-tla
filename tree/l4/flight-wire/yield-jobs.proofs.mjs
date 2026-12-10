const proof = 'FlightYieldJobsProof.tla';
const jobs = 'FlightYieldJobs.tla';
const live = 'FlightRecordReturnDemand.tla';
// LLP 0176 B10. FlightYieldJobs is staged as is: its three named assumptions
// are pinned in order, and JobsHold proves JobsHyp from them. The record
// items and U of the record return composition are pinned by text.
export default {
  module: proof,
  deps: [
    { file: jobs, extends: 'EXTENDS Naturals', after: 'IsRec(i)', assumption: [
      'ASSUME JobCount == NItems \\in Nat /\\ NItems >= 1 /\\ Recs \\subseteq Nat',
      'ASSUME JobRecs == \\A x \\in Recs : x \\div 100 \\in 1 .. NItems /\\ x % 100 >= 1',
      'ASSUME JobOnce == \\A x, y \\in Recs : x \\div 100 = y \\div 100 => x = y',
    ] },
  ],
  extends: 'EXTENDS FlightYieldJobs, Integers, TLAPS',
  goal: 'THEOREM YieldJobs == ASSUME JobsHyp PROVE JobLaws',
  laws: "JobLaws ==\n  /\\ \\A i \\in Int : PBefore(i) = IF i <= 1 THEN 0 ELSE PBefore(i - 1) + P(i - 1)\n  /\\ \\A i \\in Int : PBefore(i) \\in Nat\n  /\\ NItems \\in Nat /\\ RecItems \\subseteq 1 .. NItems\n  /\\ \\A a \\in RecItems : P(a) \\in Nat /\\ P(a) >= 1\n  /\\ U \\in Nat /\\ U >= 2\n",
  premises: [
    { file: proof, text: "\nRecItems == {a \\in 1 .. NItems : IsRec(a)}\nU == 2 + PTotal\n" },
    { file: proof, text: "THEOREM JobsHold == JobsHyp\nBY JobCount, JobRecs, JobOnce DEF JobsHyp\n" },
  ],
  live: [
    { file: live, text: "\nU == 2 + PTotal\n" },
    { file: live, text: "\nER == INSTANCE FlightSurplusEntryRows WITH\n        M <- NItems, Recs <- {a \\in 1 .. NItems : IsRec(a)},\n        Ret <- IF RetText THEN \"text\" ELSE \"ref\", PW <- P, RetP <- RetP, U <- U,\n" },
  ],
  mutants: [
    // live edits: PBefore with no clamp past NItems + 1; a clamp one short;
    // a function domain one short; the field count of item i in place of
    // item i - 1; one field for each item that is not a record; a live
    // assumption that allows a record with no long field
    { name: "yield-jobs-no-clamp", file: jobs,
      find: "PBeforeF[IF i <= NItems + 1 THEN i ELSE NItems + 1]",
      replace: "PBeforeF[i]", theorem: "PBeforeAt" },
    { name: "yield-jobs-clamp-short", file: jobs,
      find: "PBeforeF[IF i <= NItems + 1 THEN i ELSE NItems + 1]",
      replace: "PBeforeF[IF i <= NItems + 1 THEN i ELSE NItems]", theorem: "PBeforeAt" },
    { name: "yield-jobs-domain-short", file: jobs,
      find: "PBeforeF[i \\in 1 .. NItems + 1]",
      replace: "PBeforeF[i \\in 1 .. NItems]", theorem: "PBeforeFix" },
    { name: "yield-jobs-own-field", file: jobs,
      find: "PBeforeF[i - 1] + P(i - 1)",
      replace: "PBeforeF[i - 1] + P(i)", theorem: "PBeforeFix" },
    { name: "yield-jobs-plain-field", file: jobs,
      find: "% 100 ELSE 0",
      replace: "% 100 ELSE 1", theorem: "PPast" },
    { name: "yield-jobs-live-empty-record", file: jobs,
      find: "x % 100 >= 1",
      replace: "x % 100 >= 0", theorem: "JobsHold" },
    // hypothesis edits: no lower field bound; no item range
    { name: "yield-jobs-hyp-empty-record", file: proof,
      find: "  /\\ \\A x \\in Recs : x \\div 100 \\in 1 .. NItems /\\ x % 100 >= 1\n",
      replace: "  /\\ \\A x \\in Recs : x \\div 100 \\in 1 .. NItems /\\ x % 100 >= 0\n", theorem: "PNat" },
    { name: "yield-jobs-hyp-no-range", file: proof,
      find: "  /\\ \\A x \\in Recs : x \\div 100 \\in 1 .. NItems /\\ x % 100 >= 1\n",
      replace: "  /\\ \\A x \\in Recs : x % 100 >= 1\n", theorem: "PPast" },
    // statement edits: two fields for each record; U at least three
    { name: "yield-jobs-two-fields", file: proof,
      find: "  /\\ \\A a \\in RecItems : P(a) \\in Nat /\\ P(a) >= 1\n",
      replace: "  /\\ \\A a \\in RecItems : P(a) \\in Nat /\\ P(a) >= 2\n", theorem: "YieldJobs" },
    { name: "yield-jobs-u-three", file: proof,
      find: "  /\\ U \\in Nat /\\ U >= 2\n",
      replace: "  /\\ U \\in Nat /\\ U >= 3\n", theorem: "YieldJobs" },
    // dependence edit: the widths without PNat
    { name: "yield-jobs-without-pnat", file: proof,
      find: "P(a) >= 1 BY PNat DEF RecItems",
      replace: "P(a) >= 1 BY DEF RecItems", theorem: "YieldJobs" },
  ],
};
