---------------------------- MODULE FlightYieldJobs ----------------------------
\* LLP 0151 B1: the authored job sequence of a generator that yields text
\* items and fresh flat records with long text fields, then returns
\* undefined. FlightYieldCertificate and FlightPublicationBlocks both derive
\* their jobs, IDs and blocks from these constants.
EXTENDS Naturals

CONSTANTS
  NItems, \* yielded items, in order
  Recs    \* 100 * item + p for each record item with p long fields

ASSUME NItems \in Nat /\ NItems >= 1 /\ Recs \subseteq Nat
ASSUME \A x \in Recs : x \div 100 \in 1 .. NItems /\ x % 100 >= 1
ASSUME \A x, y \in Recs : x \div 100 = y \div 100 => x = y
IsRec(i) == \E x \in Recs : x \div 100 = i
P(i) == IF IsRec(i) THEN (CHOOSE x \in Recs : x \div 100 = i) % 100 ELSE 0
RECURSIVE PBefore(_)
PBefore(i) == IF i <= 1 THEN 0 ELSE PBefore(i - 1) + P(i - 1)
PTotal == PBefore(NItems + 1)
MaxId == 1 + PTotal

\* A row: its ID, kind, the IDs its JSON refers to, the job that pushed it
\* and its pending units. Kinds: X start, M0 root model, T text pair, V text
\* item, Y record yield row, C done row.
Row(id, k, refs, job, u) == [id |-> id, k |-> k, refs |-> refs, job |-> job, u |-> u]
=============================================================================
