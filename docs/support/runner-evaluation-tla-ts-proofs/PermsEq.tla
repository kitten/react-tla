---- MODULE PermsEq ----
\* TLC check: the earlier RECURSIVE Perms of FlightScalarSchedule (PermsR)
\* equals its live form (PermsN) on every subset of 0 .. 5.
EXTENDS Integers, Sequences, FiniteSets
Range(q) == {q[i] : i \in DOMAIN q}
RECURSIVE PermsR(_)
PermsR(S) == IF S = {} THEN {<<>>}
             ELSE UNION {{<<x>> \o q : q \in PermsR(S \ {x})} : x \in S}
PermsN(S) == {q \in [1 .. Cardinality(S) -> S] : Range(q) = S}
X == 0 .. 5
ASSUME \A S \in SUBSET X : PermsR(S) = PermsN(S)
ASSUME \A Y \in SUBSET (0 .. 4) :
         UNION {PermsR(S) : S \in SUBSET Y} = UNION {PermsN(S) : S \in SUBSET Y}
ASSUME PermsN({}) = {<<>>} /\ Cardinality(PermsN(0 .. 5)) = 720
ASSUME \A S \in SUBSET X : \A q \in PermsN(S) : q \in Seq(S) /\ <<>> \o q = q
====
