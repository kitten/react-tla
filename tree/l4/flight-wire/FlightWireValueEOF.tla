--------------------------- MODULE FlightWireValueEOF ---------------------------
EXTENDS Naturals, Sequences

CONSTANTS Budget, Fault
VARIABLES placement, cursor, installed, ready, eof, demand, result
vars == <<placement, cursor, installed, ready, eof, demand, result>>

(* Split the referring model after its first byte. The second token
   stands for the remainder through the newline. *)
Bytes == [i \in 1..Budget |-> IF i = 1 THEN 10 ELSE i]
HandleEnd == IF placement = "promise" THEN 1 ELSE 0
Comma == HandleEnd + 1
BinaryEnd == Comma + Budget
ModelStart == BinaryEnd + 1
ModelEnd == ModelStart + 1
DispatchAt == IF Budget = 0 THEN ModelStart ELSE BinaryEnd
Value(word) == <<"Uint8Array", word>>

Init ==
  /\ placement \in {"root", "promise"}
  /\ cursor = 0
  /\ installed = <<>>
  /\ ready = FALSE
  /\ eof = FALSE
  /\ demand = "none"
  /\ result = <<>>

Receive(n) ==
  /\ ~eof
  /\ cursor' = cursor + n
  /\ installed' =
       IF installed # <<>> THEN installed
       ELSE IF cursor' >= (IF Fault = "late-empty" /\ Budget = 0 THEN ModelEnd ELSE DispatchAt) /\ ~(Fault = "empty" /\ Budget = 0)
            THEN Value(Bytes)
            ELSE IF Fault = "prefix" /\ cursor' > Comma /\ cursor' < BinaryEnd
                 THEN Value(SubSeq(Bytes, 1, cursor' - Comma))
                 ELSE <<>>
  /\ ready' = (cursor' >= (IF Fault = "early-ready" THEN ModelStart ELSE ModelEnd) /\ installed' # <<>>)
  /\ UNCHANGED <<placement, eof, demand, result>>

End ==
  /\ ~eof
  /\ cursor = (IF Fault = "early-end" THEN BinaryEnd ELSE ModelEnd)
  /\ eof' = TRUE
  /\ installed' = IF Fault = "forget" THEN <<>> ELSE installed
  /\ UNCHANGED <<placement, cursor, ready, demand, result>>

Demand ==
  /\ demand = "none"
  /\ demand' = IF eof THEN "late" ELSE "early"
  /\ UNCHANGED <<placement, cursor, installed, ready, eof, result>>

Observe ==
  /\ ready /\ demand # "none" /\ result = <<>>
  /\ result' = installed
  /\ UNCHANGED <<placement, cursor, installed, ready, eof, demand>>

Next == (\E n \in 1..(ModelEnd - cursor): Receive(n)) \/ End \/ Demand \/ Observe
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0099#b2 @invariant INV-WIRE
Framing == installed = (IF cursor >= DispatchAt THEN Value(Bytes) ELSE <<>>)

\* @ref LLP 0099#b1 @invariant INV-WIRE
SuccessfulEnd ==
  /\ (ready <=> (cursor = ModelEnd /\ installed = Value(Bytes)))
  /\ (eof => cursor = ModelEnd /\ ready)
  /\ (result # <<>> => ready /\ result = Value(Bytes))

\* @ref LLP 0099#b1 @invariant INV-WIRE
Completes == <>(eof /\ result = Value(Bytes))
=============================================================================
