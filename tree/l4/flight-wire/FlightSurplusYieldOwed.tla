-------------------------- MODULE FlightSurplusYieldOwed --------------------------
\* LLP 0155 B16: the yield composition of LLP 0155 B11 with the owed program
\* of B15: the calls 1 .. NeedCalls and a then on the site of each call in
\* NeedThens. The transport obligation is the fairness of BlocksFairSpec,
\* lifted; the controller obligation is that of B14. A pass covers only the
\* finite profiles.
EXTENDS FlightSurplusYield, FlightSurplusWordRelation

CONSTANTS NeedCalls, NeedThens
ASSUME NeedCalls \in Nat /\ NeedCalls <= Want /\ NeedThens \subseteq 1 .. NeedCalls

OW(Stp) == WF_cvars(Stp)
\* Transport: the steps of BlocksFairSpec, lifted.
OService ==
  /\ OW(Lift(StartRender)) /\ OW(Lift(Call)) /\ OW(Lift(RootRow)) /\ OW(Lift(Push))
  /\ OW(Lift(Pipe /\ ~InJob)) /\ OW(Lift(Begin /\ ~InJob)) /\ OW(Lift(HintEntry))
  /\ OW(Lift(HintDone)) /\ OW(Lift(RegEntry)) /\ OW(Lift(RegDone)) /\ OW(Lift(End))
  /\ OW(Lift(Drain /\ ~InJob)) /\ OW(Lift(Read))
\* The controller: every wake ends and every turn of the close loop runs.
OClient == OW(SC!QLoop /\ UNCHANGED vars) /\ OW(SC!QEndWake /\ UNCHANGED vars)
\* Calls: next() through the ordinal NeedCalls.
OCalls == OW(SC!QCall /\ Len(qsites) < NeedCalls /\ UNCHANGED vars)
\* Attachments: a then on the site of each call in NeedThens.
OThens == \A k \in NeedThens : OW(k <= Len(qsites) /\ SC!QThen(k) /\ UNCHANGED vars)
OFairSpec == CSpec /\ OService /\ OClient /\ OCalls /\ OThens

Settled(k) == qsites[k].cell < 0 \/ qbuf[qsites[k].cell + 1].st = "init"
Route(k) ==
  IF qsites[k].cell < 0 THEN "fast"
  ELSE IF qbuf[qsites[k].cell + 1].st # "init" THEN "open"
  ELSE IF qbuf[qsites[k].cell + 1].lis THEN "loop" ELSE "late"
\* The route that OwedWitness excludes; each witness mutant names one.
OWitness == "off"

\* The client clauses of the relation of LLP 0155 B16 with no writer.
ItemDefsRead ==
  {DefId(dec[j]) : j \in {j \in 1 .. Len(dec) :
                            dec[j] \in JobRPair /\ IsRec(ItemOf(dec[j]))}}
YieldClientRel ==
  /\ qroot = (Len(dec) >= 2)
  /\ qdefs = ItemDefsRead
  /\ qwst = "none" /\ qwrefs = {}
  /\ qlatch = (Len(dec) = JobNReg)
  /\ ~qbad
  /\ \A i \in 1 .. Len(qbuf) :
       \/ qbuf[i].row.k \in {"none", "undef"}
       \/ \E j \in 1 .. Len(dec) : qbuf[i].row = CRow(dec[j])

(* The relation of the induction of LLP 0155 B16 for the yield composition:
   R1 and R2 of LLP 0153 B13 without the job clauses, and the client clauses.
   @ref LLP 0155#b16 *)
SurplusRelation == WordRel /\ ReadRel /\ YieldClientRel

(* Under the obligations of OFairSpec, the owed calls are made.
   @ref LLP 0155#b16 *)
OwedCalls == <>(Len(qsites) >= NeedCalls)

(* Under the obligations of OFairSpec, the site of each owed then settles.
   @ref LLP 0155#b16 *)
OwedThens == \A k \in NeedThens : <>(k <= Len(qsites) /\ Settled(k))

(* Excludes no state unless a mutant names a route of a surplus site.
   @ref LLP 0155#b16 *)
OwedWitness ==
  \/ OWitness = "off"
  \/ ~\E k \in NeedThens : k >= NItems + 2 /\ k <= Len(qsites) /\ Route(k) = OWitness
=============================================================================
