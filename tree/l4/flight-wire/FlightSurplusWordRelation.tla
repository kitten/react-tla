----------------------- MODULE FlightSurplusWordRelation -----------------------
\* LLP 0155 B16: the transport and read point clauses R1 and R2 of LLP 0153
\* B13 without its job clauses, for the loop model of
\* FlightIteratorHintsFlush with any word, where the done row is entry NReg.
\* They name no client and no job. The importing checks cover their configured
\* profiles. The extension to arbitrary words remains open.
EXTENDS FlightIteratorHintsFlush

\* A block is one hint chunk or the chunks of one regular entry.
RECURSIVE WBlocks(_)
WBlocks(s) ==
  IF s = <<>> THEN TRUE
  ELSE IF Head(s)[1] = "H" THEN WBlocks(Tail(s))
  ELSE IF Head(s)[1] \in {"R", "P"}
    THEN LET w == Len(Chunks(Head(s)[2])) IN
         /\ Len(s) >= w
         /\ SubSeq(s, 1, w) = Chunks(Head(s)[2])
         /\ WBlocks(SubSeq(s, w + 1, Len(s)))
  ELSE FALSE
\* The chunks of the regular entries a .. b, in push order.
RECURSIVE WEntryWord(_, _)
WEntryWord(a, b) == IF a > b THEN <<>> ELSE Chunks(a) \o WEntryWord(a + 1, b)
\* The regular entries that some flush has submitted.
WNSub == Len(RIds(wire \o sub))

WordRel ==
  /\ WBlocks(wire) /\ WBlocks(sub)
  /\ RIds(wire \o sub) = [k \in 1 .. WNSub |-> k]
  /\ WNSub <= reg /\ rq = WEntryWord(WNSub + 1, reg)
  /\ Idle => sub = <<>>
  /\ closed => WNSub = NReg
ReadRel ==
  /\ rd \in 0 .. Len(wire) /\ WBlocks(SubSeq(wire, 1, rd))
  /\ dec = RIds(SubSeq(wire, 1, rd))
=============================================================================
