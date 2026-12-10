---------------------------- MODULE FlightYieldJobs ----------------------------
\* LLP 0151 B1: the authored job sequence of a generator that yields text
\* items and fresh flat records with long text fields, then returns
\* undefined. FlightYieldCertificate and FlightPublicationBlocks both derive
\* their jobs, IDs and blocks from these constants.
EXTENDS Naturals

CONSTANTS
  NItems, \* yielded items, in order
  Recs    \* 100 * item + p for each record item with p long fields

ASSUME JobCount == NItems \in Nat /\ NItems >= 1 /\ Recs \subseteq Nat
ASSUME JobRecs == \A x \in Recs : x \div 100 \in 1 .. NItems /\ x % 100 >= 1
ASSUME JobOnce == \A x, y \in Recs : x \div 100 = y \div 100 => x = y
IsRec(i) == \E x \in Recs : x \div 100 = i
P(i) == IF IsRec(i) THEN (CHOOSE x \in Recs : x \div 100 = i) % 100 ELSE 0
\* The long fields of the items before item i. A function, not a RECURSIVE
\* operator, so the pinned prover loads this module. P(i) is 0 past NItems,
\* so PBefore keeps the recursive equation for every integer i
\* (LLP 0176 B10).
PBeforeF[i \in 1 .. NItems + 1] == IF i <= 1 THEN 0 ELSE PBeforeF[i - 1] + P(i - 1)
PBefore(i) == IF i <= 1 THEN 0 ELSE PBeforeF[IF i <= NItems + 1 THEN i ELSE NItems + 1]
PTotal == PBefore(NItems + 1)
MaxId == 1 + PTotal

\* A row: its ID, kind, the IDs its JSON refers to, the job that pushed it
\* and its pending units. Kinds: X start, M0 root model, T text pair, V text
\* item, Y record yield row, C done row.
Row(id, k, refs, job, u) == [id |-> id, k |-> k, refs |-> refs, job |-> job, u |-> u]
=============================================================================
