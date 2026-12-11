-------------------------- MODULE FlightSurplusReturnOwed --------------------------
\* LLP 0155 B16: the plain-return composition of LLP 0155 B11 with the owed
\* program of B15. The transport obligation is the Service of
\* FlightReturnDemand, lifted; the controller obligation is that of B14. A
\* pass covers only the finite profiles.
EXTENDS FlightSurplusReturn, FlightSurplusWordRelation

CONSTANTS NeedCalls, NeedThens
ASSUME NeedCalls \in Nat /\ NeedCalls <= Calls /\ NeedThens \subseteq 1 .. NeedCalls

OW(Stp) == WF_zvars(Stp)
\* Transport: the Service steps of FlightReturnDemand, lifted.
OService ==
  /\ OW(CLift(StartRender)) /\ OW(CLift(Call)) /\ OW(CLift(RootRow)) /\ OW(CLift(Push))
  /\ OW(CLift(Pipe /\ ~InJob)) /\ OW(CLift(Begin /\ ~InJob)) /\ OW(CLift(HintEntry))
  /\ OW(CLift(HintDone)) /\ OW(CLift(RegEntry)) /\ OW(CLift(RegDone)) /\ OW(CLift(End))
  /\ OW(CLift(Drain /\ ~InJob)) /\ OW(CLift(Read))
\* The controller: every wake ends and every turn of the close loop runs.
OClient == OW(SC!QLoop /\ UNCHANGED dvars) /\ OW(SC!QEndWake /\ UNCHANGED dvars)
\* Calls: next() through the ordinal NeedCalls.
OCalls == OW(SC!QCall /\ Len(qsites) < NeedCalls /\ UNCHANGED dvars)
\* Attachments: a then on the site of each call in NeedThens.
OThens == \A k \in NeedThens : OW(k <= Len(qsites) /\ SC!QThen(k) /\ UNCHANGED dvars)
OFairSpec == CSpec /\ OService /\ OClient /\ OCalls /\ OThens

Settled(k) == qsites[k].cell < 0 \/ qbuf[qsites[k].cell + 1].st = "init"
Route(k) ==
  IF qsites[k].cell < 0 THEN "fast"
  ELSE IF qbuf[qsites[k].cell + 1].st # "init" THEN "open"
  ELSE IF qbuf[qsites[k].cell + 1].lis THEN "loop" ELSE "late"
\* The route that OwedWitness excludes; each witness mutant names one.
OWitness == "off"

\* The client clauses of the relation of LLP 0155 B16 with the plain writer.
ItemDefsRead == {DefId(dec[j]) : j \in {j \in 1 .. Len(dec) : IsDef(dec[j])}}
ReturnClientRel ==
  /\ qroot = (Len(dec) >= 2)
  /\ qdefs = ItemDefsRead
  /\ (qwst = "none") = (Len(dec) < Writer) /\ qwrefs = {}
  /\ qlatch = (Len(dec) = Done)
  /\ ~qbad
  /\ \A i \in 1 .. Len(qbuf) :
       \/ qbuf[i].row.k \in {"none", "undef"}
       \/ \E j \in 1 .. Len(dec) : qbuf[i].row = CRow(dec[j])

(* The relation of the induction of LLP 0155 B16 for the plain-return
   composition: R1 and R2 of LLP 0153 B13 without the job clauses, and the
   client clauses.
   @ref LLP 0155#b16 *)
SurplusRelation == WordRel /\ ReadRel /\ ReturnClientRel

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
ReturnDefs == {}

\* @ref LLP 0155#b18
ReturnOwnership ==
  /\ DispatchReady /\ MappedLaws
  /\ (qwst = "init") =
       (Len(qbuf) >= NItems + 1 /\ qbuf[NItems + 1].st = "init")
  /\ \A i \in 1 .. Len(qbuf) :
       qbuf[i].st = "init" =>
         CASE i <= NItems -> qbuf[i].row = CRow(ELast(i)) /\ qbuf[i].rd = qbuf[i].row.refs
           [] i = NItems + 1 -> qbuf[i].row = CRow(Done) /\ qbuf[i].rd = {U} \cup ReturnDefs
           [] OTHER -> qbuf[i].row.k = "undef" /\ qbuf[i].rd = {}

\* True simultaneously, not separate eventually-properties at each site.
\* @ref LLP 0155#b18
CompletedProgram ==
  <>(closed /\ rd = Len(wire) /\ disp = Cert /\ dec = [i \in 1 .. Done |-> i]
     /\ SC!Finished /\ qwst = "init" /\ Len(qsites) = NeedCalls
     /\ \A k \in NeedThens : Settled(k))

MixedWitness == FALSE

\* Negated reachability control: both surplus routes in one completed run,
\* with actual initialization on a pre-C listener, not just a reservation.
\* @ref LLP 0155#b18
ExcludeMixedCompletion ==
  ~MixedWitness \/ ~(closed /\ rd = Len(wire) /\ disp = Cert /\ dec = [i \in 1 .. Done |-> i]
    /\ SC!Finished /\ Len(qsites) = NItems + 3
    /\ \A k \in 1 .. Len(qsites) : Settled(k)
    /\ qsites[NItems + 2].early /\ Route(NItems + 2) = "loop"
    /\ qsites[NItems + 3].fin /\ Route(NItems + 3) = "fast")

=============================================================================
