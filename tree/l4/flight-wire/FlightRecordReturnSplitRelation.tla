------------------- MODULE FlightRecordReturnSplitRelation -------------------
\* LLP 0153 B13: the concrete state relation SRel of SplitSpec. The proof
\* that DInit satisfies SRel, that every SplitNext step keeps it, and that
\* each step maps under QS to an SNext step or a stutter is the case analysis
\* of LLP 0153 B13, for every admitted profile. This module only states SRel
\* so that a finite run can check it on the reachable states of SplitSpec
\* beside QSRefines. A pass is a bounded check, not the proof.
EXTENDS FlightRecordReturnSplitDemand

\* A block is one hint chunk or the chunks of one regular entry. A word of
\* blocks parses from the left in one way only.
RECURSIVE Blocks(_)
Blocks(s) ==
  IF s = <<>> THEN TRUE
  ELSE IF Head(s)[1] = "H" THEN Blocks(Tail(s))
  ELSE IF Head(s)[1] \in {"R", "P"}
    THEN LET w == Len(Chunks(Head(s)[2])) IN
         /\ Len(s) >= w
         /\ SubSeq(s, 1, w) = Chunks(Head(s)[2])
         /\ Blocks(SubSeq(s, w + 1, Len(s)))
  ELSE FALSE
\* The chunks of the regular entries a .. b, in push order.
RECURSIVE EntryWord(_, _)
EntryWord(a, b) == IF a > b THEN <<>> ELSE Chunks(a) \o EntryWord(a + 1, b)
\* The regular entries that some flush has submitted.
NSub == Len(RIds(Out))
Max(a, b) == IF a > b THEN a ELSE b

\* R1-R3: the transport. R4-R5: the client read point. R6-R9: the client.
SRelTransport ==
  /\ Blocks(wire) /\ Blocks(sub)
  /\ RIds(Out) = [k \in 1 .. NSub |-> k]
  /\ NSub <= reg /\ rq = EntryWord(NSub + 1, reg)
  /\ Idle => sub = <<>>
  /\ closed => NSub = Done
  /\ InBlock => NSub < JobStart[1]
  /\ InRet => NSub < RetStart
SRelRead ==
  /\ rd \in 0 .. Len(wire) /\ Blocks(SubSeq(wire, 1, rd))
  /\ dec = RIds(SubSeq(wire, 1, rd))
SRelClient ==
  /\ cw = Cardinality({a \in 1 .. NItems : ELast(a) <= Len(dec)})
            + (IF Done <= Len(dec) THEN 1 ELSE 0)
  /\ cr \in 0 .. Want
  /\ Len(cl) = Max(cw, cr)
  /\ \A c \in 1 .. Len(cl) :
       /\ c <= cw => cl[c].row = (IF c <= NItems THEN ELast(c) ELSE Done)
       /\ c > cw => cl[c].row = 0 /\ cl[c].st = "pending" /\ cl[c].val = 0
  /\ wst \in {"none", "resolved", "init"}
  /\ (wst = "none") = (Len(dec) < Writer)

(* The concrete state relation: the transport, the read point and the
   client clauses that the proof of QSRefines uses.
   @ref LLP 0153#b13
   @ref LLP 0154#b11 *)
SRel == SRelTransport /\ SRelRead /\ SRelClient
=============================================================================
