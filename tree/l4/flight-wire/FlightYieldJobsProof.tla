------------------------- MODULE FlightYieldJobsProof -------------------------
\* LLP 0176 B10: a checked proof, for every NItems and Recs, that PBefore of
\* FlightYieldJobs keeps its recursive equation, that each record item has a
\* positive natural count of long fields, and that the writer row ID U of
\* the record return compositions is natural. Checked by
\* the historical TLAPS runner.
EXTENDS FlightYieldJobs, Integers, TLAPS

\* The three assumptions of FlightYieldJobs.
JobsHyp ==
  /\ NItems \in Nat /\ NItems >= 1 /\ Recs \subseteq Nat
  /\ \A x \in Recs : x \div 100 \in 1 .. NItems /\ x % 100 >= 1
  /\ \A x, y \in Recs : x \div 100 = y \div 100 => x = y

THEOREM JobsHold == JobsHyp
BY JobCount, JobRecs, JobOnce DEF JobsHyp

THEOREM PNat == ASSUME JobsHyp PROVE \A i : P(i) \in Nat /\ (IsRec(i) => P(i) >= 1)
<1>. SUFFICES ASSUME NEW i PROVE P(i) \in Nat /\ (IsRec(i) => P(i) >= 1)
  OBVIOUS
<1>1. CASE IsRec(i)
  <2>. DEFINE x == CHOOSE x \in Recs : x \div 100 = i
  <2>1. x \in Recs /\ x \div 100 = i BY <1>1 DEF IsRec
  <2>2. x \in Nat BY <2>1 DEF JobsHyp
  <2>3. x % 100 \in Nat /\ x % 100 >= 1 BY <2>1, <2>2 DEF JobsHyp
  <2>. QED BY <1>1, <2>3 DEF P
<1>2. CASE ~IsRec(i) BY <1>2 DEF P
<1>. QED BY <1>1, <1>2

\* No record item lies past NItems.
THEOREM PPast == ASSUME JobsHyp PROVE \A i \in Int : i > NItems => P(i) = 0
<1>. SUFFICES ASSUME NEW i \in Int, i > NItems PROVE P(i) = 0
  OBVIOUS
<1>1. ~IsRec(i) BY DEF IsRec, JobsHyp
<1>. QED BY <1>1 DEF P

PBody(g, i) == IF i <= 1 THEN 0 ELSE g[i - 1] + P(i - 1)

\* g solves the recursion of PBeforeF on 1 .. n + 1.
Sol(g, n) == g \in [1 .. n + 1 -> Nat] /\ \A i \in 1 .. n + 1 : g[i] = PBody(g, i)

SolUpTo(n) == n <= NItems => \E g : Sol(g, n)

THEOREM SolStep == ASSUME JobsHyp, NEW n \in Nat, NEW g, Sol(g, n), n + 1 <= NItems
                   PROVE \E h : Sol(h, n + 1)
<1>. DEFINE h == [i \in 1 .. n + 2 |-> IF i <= n + 1 THEN g[i] ELSE g[n + 1] + P(n + 1)]
<1>1. P(n + 1) \in Nat BY PNat
<1>2. h \in [1 .. n + 2 -> Nat] BY <1>1 DEF Sol
<1>3. \A i \in 1 .. n + 2 : h[i] = PBody(h, i) BY DEF Sol, PBody
<1>. QED BY <1>2, <1>3 DEF Sol

THEOREM SolExists == ASSUME JobsHyp PROVE \A n \in Nat : SolUpTo(n)
<1>1. SolUpTo(0)
  <2>. DEFINE g0 == [i \in 1 .. 1 |-> 0]
  <2>1. Sol(g0, 0) BY DEF Sol, PBody
  <2>. QED BY <2>1 DEF SolUpTo
<1>2. \A n \in Nat : SolUpTo(n) => SolUpTo(n + 1)
  <2>. SUFFICES ASSUME NEW n \in Nat, SolUpTo(n), n + 1 <= NItems PROVE \E h : Sol(h, n + 1)
    BY DEF SolUpTo
  <2>1. \E g : Sol(g, n) BY DEF SolUpTo, JobsHyp
  <2>2. \A g : Sol(g, n) => \E h : Sol(h, n + 1) BY SolStep
  <2>. HIDE DEF Sol
  <2>. QED BY <2>1, <2>2
<1>. HIDE DEF SolUpTo
<1>. QED BY <1>1, <1>2, IsaM("(intro natInduct, auto)")

THEOREM PBeforeFix == ASSUME JobsHyp PROVE PBeforeF = [i \in 1 .. NItems + 1 |-> PBody(PBeforeF, i)]
<1>1. \E g : Sol(g, NItems) BY SolExists DEF SolUpTo, JobsHyp
<1>2. \A g : Sol(g, NItems) => g = [i \in 1 .. NItems + 1 |-> PBody(g, i)] BY DEF Sol
<1>3. \E f : f = [i \in 1 .. NItems + 1 |-> PBody(f, i)] BY <1>1, <1>2
<1>. QED BY <1>3 DEF PBeforeF, PBody

THEOREM PBeforeStep == ASSUME JobsHyp PROVE
  /\ PBeforeF[1] = 0
  /\ \A i \in 2 .. NItems + 1 : PBeforeF[i] = PBeforeF[i - 1] + P(i - 1)
<1>1. PBeforeF[1] = 0 BY PBeforeFix DEF PBody, JobsHyp
<1>2. \A i \in 2 .. NItems + 1 : PBeforeF[i] = PBeforeF[i - 1] + P(i - 1)
  BY PBeforeFix DEF PBody, JobsHyp
<1>. QED BY <1>1, <1>2

NatUpTo(n) == n <= NItems => PBeforeF[n + 1] \in Nat

THEOREM PBeforeFNat == ASSUME JobsHyp PROVE \A i \in 1 .. NItems + 1 : PBeforeF[i] \in Nat
<1>1. NatUpTo(0) BY PBeforeStep DEF NatUpTo
<1>2. \A n \in Nat : NatUpTo(n) => NatUpTo(n + 1)
  <2>. SUFFICES ASSUME NEW n \in Nat, NatUpTo(n), n + 1 <= NItems PROVE PBeforeF[n + 2] \in Nat
    BY DEF NatUpTo
  <2>1. PBeforeF[n + 1] \in Nat BY DEF NatUpTo, JobsHyp
  <2>2. PBeforeF[n + 2] = PBeforeF[n + 1] + P(n + 1) BY PBeforeStep DEF JobsHyp
  <2>3. P(n + 1) \in Nat BY PNat
  <2>. QED BY <2>1, <2>2, <2>3
<1>3. \A n \in Nat : NatUpTo(n)
  <2>. HIDE DEF NatUpTo
  <2>. QED BY <1>1, <1>2, IsaM("(intro natInduct, auto)")
<1>. SUFFICES ASSUME NEW i \in 1 .. NItems + 1 PROVE PBeforeF[i] \in Nat
  OBVIOUS
<1>4. i - 1 \in Nat /\ i - 1 <= NItems /\ (i - 1) + 1 = i BY DEF JobsHyp
<1>. QED BY <1>3, <1>4 DEF NatUpTo

\* On its domain, PBeforeF is PBefore; past it, PBefore is PTotal.
THEOREM PBeforeAt == ASSUME JobsHyp PROVE
  /\ \A i \in 1 .. NItems + 1 : PBefore(i) = PBeforeF[i]
  /\ \A i \in Int : i > NItems + 1 => PBefore(i) = PBeforeF[NItems + 1]
<1>1. \A i \in 1 .. NItems + 1 : PBefore(i) = PBeforeF[i] BY PBeforeStep DEF PBefore, JobsHyp
<1>2. \A i \in Int : i > NItems + 1 => PBefore(i) = PBeforeF[NItems + 1] BY DEF PBefore, JobsHyp
<1>. QED BY <1>1, <1>2

\* The record items and the writer row ID that FlightRecordReturnDemand
\* passes to FlightSurplusEntryRows as Recs and U, with PW <- P.
RecItems == {a \in 1 .. NItems : IsRec(a)}
U == 2 + PTotal

\* PBefore meets the equation of the former RECURSIVE PBefore at each
\* integer. Each record item has a positive natural count of long fields,
\* and U is natural.
JobLaws ==
  /\ \A i \in Int : PBefore(i) = IF i <= 1 THEN 0 ELSE PBefore(i - 1) + P(i - 1)
  /\ \A i \in Int : PBefore(i) \in Nat
  /\ NItems \in Nat /\ RecItems \subseteq 1 .. NItems
  /\ \A a \in RecItems : P(a) \in Nat /\ P(a) >= 1
  /\ U \in Nat /\ U >= 2

THEOREM YieldJobs == ASSUME JobsHyp PROVE JobLaws
<1>1. \A i \in Int : PBefore(i) \in Nat
  <2>. SUFFICES ASSUME NEW i \in Int PROVE PBefore(i) \in Nat
    OBVIOUS
  <2>1. CASE i <= 1 BY <2>1 DEF PBefore
  <2>2. CASE i \in 2 .. NItems + 1 BY <2>2, PBeforeAt, PBeforeFNat
  <2>3. CASE i > NItems + 1
    <3>1. NItems + 1 \in 1 .. NItems + 1 BY DEF JobsHyp
    <3>. QED BY <2>3, <3>1, PBeforeAt, PBeforeFNat
  <2>. QED BY <2>1, <2>2, <2>3 DEF JobsHyp
<1>2. \A i \in Int : PBefore(i) = IF i <= 1 THEN 0 ELSE PBefore(i - 1) + P(i - 1)
  <2>. SUFFICES ASSUME NEW i \in Int PROVE PBefore(i) = IF i <= 1 THEN 0 ELSE PBefore(i - 1) + P(i - 1)
    OBVIOUS
  <2>1. CASE i <= 1 BY <2>1 DEF PBefore
  <2>2. CASE i \in 2 .. NItems + 1
    <3>0. i - 1 \in 1 .. NItems + 1 /\ ~(i <= 1) BY <2>2 DEF JobsHyp
    <3>1. PBefore(i) = PBeforeF[i] BY <2>2, PBeforeAt
    <3>2. PBefore(i - 1) = PBeforeF[i - 1] BY <3>0, PBeforeAt
    <3>3. PBeforeF[i] = PBeforeF[i - 1] + P(i - 1) BY <2>2, PBeforeStep
    <3>. QED BY <3>0, <3>1, <3>2, <3>3
  <2>3. CASE i > NItems + 1
    <3>1. PBefore(i) = PBeforeF[NItems + 1] BY <2>3, PBeforeAt
    <3>2. PBefore(i - 1) = PBeforeF[NItems + 1] BY <2>3, PBeforeAt DEF JobsHyp
    <3>3. P(i - 1) = 0 BY <2>3, PPast DEF JobsHyp
    <3>4. PBeforeF[NItems + 1] \in Nat /\ ~(i <= 1) BY <2>3, PBeforeFNat DEF JobsHyp
    <3>. QED BY <3>1, <3>2, <3>3, <3>4
  <2>. QED BY <2>1, <2>2, <2>3 DEF JobsHyp
<1>3. \A a \in RecItems : P(a) \in Nat /\ P(a) >= 1 BY PNat DEF RecItems
<1>4. PTotal \in Nat BY <1>1 DEF PTotal, JobsHyp
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF JobLaws, RecItems, U, JobsHyp
=============================================================================
