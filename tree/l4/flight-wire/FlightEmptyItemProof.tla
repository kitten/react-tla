------------------------ MODULE FlightEmptyItemProof ------------------------
\* LLP 0180 B7: the shared queue and cursor operators at arbitrary sizes.
EXTENDS FlightEmptyItemCore, TLAPS

\* @ref LLP 0180#b7
THEOREM BinaryAppend == ASSUME NEW w, NEW s, NEW z
  PROVE AppendBinary(w, s, z) = Append(w, [k |-> "item", id |-> s, z |-> z, own |-> s])
BY DEF AppendBinary, ItemRow, Rw

\* @ref LLP 0180#b7
THEOREM CloseAppend == ASSUME NEW w, NEW s
  PROVE AppendClose(w, s) = Append(w, [k |-> "close", id |-> s, z |-> FALSE, own |-> s])
BY DEF AppendClose, Rw

\* @ref LLP 0180#b7
THEOREM LaterClose == ASSUME NEW w, NEW closed, NEW p \in 1 .. Len(w),
    w[p].k = "item", w[p].id \in closed,
    ClosedHaveClose(w, closed), CloseAfterItems(w)
  PROVE \E q \in 1 .. Len(w) : p < q /\ AtRow(w, "close", w[p].id, q)
BY DEF ClosedHaveClose, CloseAfterItems

Available(size, j) == j < size

\* @ref LLP 0180#b7
THEOREM NextByte == ASSUME NEW size \in Nat, NEW j \in Nat, Available(size, j)
  PROVE LET last == LengthEnd(j, 0, size) IN
    /\ last >= 0
    /\ last - j = 0
    /\ Resume(last, FALSE) = j
<1>1 j + 0 = j OBVIOUS
<1>2 ~(j + 0 > size) BY <1>1 DEF Available
<1>3 LengthEnd(j, 0, size) = j BY <1>1, <1>2 DEF LengthEnd
<1> QED BY <1>3 DEF Resume
=============================================================================
