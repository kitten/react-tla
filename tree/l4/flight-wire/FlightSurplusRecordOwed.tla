-------------------------- MODULE FlightSurplusRecordOwed --------------------------
\* LLP 0155 B15: the record composition of LLP 0155 B11, as in
\* FlightSurplusRecordSplit, with an explicit finite program of owed steps:
\* the calls 1 .. NeedCalls and a then on the site of each call in
\* NeedThens, surplus sites included. The transport and controller
\* obligations are those of B14. No other call or then is owed. A pass
\* covers only the finite profiles.
EXTENDS FlightSurplusRecordSplit

CONSTANTS NeedCalls, NeedThens
ASSUME NeedCalls \in Nat /\ NeedCalls <= Calls /\ NeedThens \subseteq 1 .. NeedCalls

\* Calls: next() through the ordinal NeedCalls.
OCalls == PW(SC!QCall /\ Len(qsites) < NeedCalls /\ UNCHANGED dvars)
\* Attachments: a then on the site of each call in NeedThens.
OThens == \A k \in NeedThens : PW(k <= Len(qsites) /\ SC!QThen(k) /\ UNCHANGED dvars)
OFairSpec == PSpec /\ PService /\ PClient /\ OCalls /\ OThens

\* A site is settled when its chunk is initialized: a cell that is
\* initialized, or a fast-path chunk, which is initialized at its call.
Settled(k) == qsites[k].cell < 0 \/ qbuf[qsites[k].cell + 1].st = "init"
\* How a surplus site settled: "fast" at its call after the latch; for a
\* reserved extra, "loop" at the write of the close loop with a listener
\* attached before it, "late" at a then after that write, "open" not yet.
Route(k) ==
  IF qsites[k].cell < 0 THEN "fast"
  ELSE IF qbuf[qsites[k].cell + 1].st # "init" THEN "open"
  ELSE IF qbuf[qsites[k].cell + 1].lis THEN "loop" ELSE "late"
\* The route that OwedWitness excludes; each witness mutant names one.
OWitness == "off"

(* Under the obligations of OFairSpec, the owed calls are made.
   @ref LLP 0155#b15 *)
OwedCalls == <>(Len(qsites) >= NeedCalls)

(* Under the obligations of OFairSpec, the site of each owed then settles.
   @ref LLP 0155#b15 *)
OwedThens == \A k \in NeedThens : <>(k <= Len(qsites) /\ Settled(k))

(* Excludes no state unless a mutant names a route of a surplus site.
   @ref LLP 0155#b15 *)
OwedWitness ==
  \/ OWitness = "off"
  \/ ~\E k \in NeedThens : k >= NItems + 2 /\ k <= Len(qsites) /\ Route(k) = OWitness
=============================================================================
