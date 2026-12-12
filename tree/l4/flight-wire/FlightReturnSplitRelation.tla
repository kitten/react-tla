----------------------- MODULE FlightReturnSplitRelation -----------------------
\* LLP 0152 B13: the concrete state relation SRel of SplitSpec of
\* FlightReturnSplitDemand. The transport and read point clauses are WordRel
\* and ReadRel of FlightSurplusWordRelation (LLP 0155 B16, Lemma W), with the
\* two job clauses of the scalar word.
\* SRel is checked on reachable SplitSpec states for the fixed .cfg profile.
\* R-108 records the checked bound. The general extension remains open.
EXTENDS FlightReturnSplitDemand, FlightSurplusWordRelation

SMax(a, b) == IF a > b THEN a ELSE b

\* The job clauses: inside a record job no entry of that job is submitted,
\* and inside the done job the writer row is not.
SRelJobs ==
  /\ InBlock => WNSub < JobStart[1]
  /\ reg = Writer => WNSub < Writer
\* The client clauses, as functions of m = Len(dec).
SRelClient ==
  /\ cw = Cardinality({a \in 1 .. NItems : ELast(a) <= Len(dec)})
            + (IF Done <= Len(dec) THEN 1 ELSE 0)
  /\ cr \in 0 .. Want
  /\ Len(cl) = SMax(cw, cr)
  /\ \A c \in 1 .. Len(cl) :
       /\ c <= cw => cl[c].row = (IF c <= NItems THEN ELast(c) ELSE Done)
       /\ c > cw => cl[c].row = 0 /\ cl[c].st = "pending" /\ cl[c].val = 0
  /\ wst \in {"none", "resolved", "init"}
  /\ (wst = "none") = (Len(dec) < Writer)

(* The concrete state relation: R1 (WordRel and the job clauses), R2
   (ReadRel) and R3 (the client clauses) that the source explanation for RSRefines uses.
   @ref LLP 0152#b13 *)
SRel == WordRel /\ SRelJobs /\ ReadRel /\ SRelClient
=============================================================================
