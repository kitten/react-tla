------------------------ MODULE FlightSurplusRecordRelation ------------------------
\* LLP 0155 B12: the shared part of the surplus compositions over
\* FlightRecordReturnDemand (LLPs 0153 and 0154). It declares the client
\* variables of FlightSurplusClient and states the relation that the
\* induction of LLP 0155 B12 uses: the transport and read point clauses of
\* LLP 0153 B13 (SRelTransport, SRelRead), which name no client variable,
\* and the client clauses below. The configured compositions check the relation
\* at their fixed profiles. Its general transfer remains open.
EXTENDS FlightRecordReturnSplitRelation

CONSTANT Calls \* bound on the next() calls of the program
ASSUME Calls \in Nat /\ Want = 0

VARIABLES qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
          qroot, qbad, qwobj
qvars == <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
           qroot, qbad, qwobj>>
zvars == <<dvars, qvars>>

RecItems == {i \in 1 .. NItems : IsRec(i)}

\* The definition chunk IDs of the entries that the client has read.
ReadSet == {dec[j] : j \in 1 .. Len(dec)}
DefsRead == {DefId(k) : k \in {k \in ReadSet : IsItemDef(k)}}
              \cup {RetId(k) : k \in {k \in ReadSet : IsRetDef(k)}}
\* The client clauses C1-C6 of LLP 0155 B12, as functions of m = Len(dec).
ClientRel ==
  /\ qroot = (Len(dec) >= 2)
  /\ qdefs = DefsRead
  /\ (qwst = "none") = (Len(dec) < Writer)
  /\ qwrefs = (IF Len(dec) < Writer THEN {} ELSE RetIdSet)
  /\ qlatch = (Len(dec) = Done)
  /\ ~qbad
  /\ \A i \in 1 .. Len(qbuf) :
       \/ qbuf[i].row.k \in {"none", "undef"}
       \/ \E j \in 1 .. Len(dec) : qbuf[i].row = CRow(dec[j])
\* The relation Z of LLP 0155 B12.
ZRel == SRelTransport /\ SRelRead /\ ClientRel
=============================================================================
