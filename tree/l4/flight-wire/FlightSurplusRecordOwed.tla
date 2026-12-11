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
ReturnDefs == RetIdSet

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
