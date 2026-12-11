--------------------- MODULE FlightEmptyItemDemand ---------------------
EXTENDS Naturals, Sequences
CONSTANTS Items, Fault
ASSUME Items \in {1, 2}
VARIABLES rows, arrived, cursor, cells, calls, delivered
vars == <<rows, arrived, cursor, cells, calls, delivered>>

\* The already installed stream has a one-digit hex ID. Its suffix
\* is Items copies of "1:A0," and then "1:C\n".
Total == Items + 1
Width(i) == IF i <= Items THEN 5 ELSE 4
Start(i) == 5 * (i - 1)
End(i) == IF i = 0 THEN 0 ELSE Start(i) + Width(i)
Value(i) == IF i <= Items THEN <<"ArrayBuffer", 0, i>> ELSE <<"done", "undefined">>
Prefix(s, n) == SubSeq(s, 1, n)
Min(a, b) == IF a < b THEN a ELSE b

Init ==
  /\ rows = 0 /\ arrived = 0 /\ cursor = 0
  /\ cells = <<>> /\ calls = 0 /\ delivered = <<>>

Emit ==
  /\ rows < Total
  /\ rows' = rows + 1
  /\ UNCHANGED <<arrived, cursor, cells, calls, delivered>>

\* Keep complete-row cursor only. A partial header or close is represented
\* by arrived > cursor; the next nonempty slice brings a longer prefix.
RECURSIVE Parse(_, _, _)
Parse(n, p, out) ==
  LET i == Len(out) + 1 IN
  IF i > Total THEN <<p, out>>
  ELSE IF p # Start(i) THEN <<p, out>>
  ELSE IF i <= Items THEN
    IF n > End(i) \/ (Fault = "comma" /\ n = End(i))
    THEN Parse(n, End(i) + (IF Fault = "steal" THEN 1 ELSE 0),
               Append(out, Value(IF Fault = "merge" THEN 1 ELSE i)))
    ELSE <<p, out>>
  ELSE IF n = End(i)
    THEN <<End(i), Append(out, IF Fault = "terminal" THEN <<"done", "null">> ELSE Value(i))>>
    ELSE <<p, out>>

ReceiveTo(n) ==
  /\ n \in (arrived + 1)..End(rows)
  /\ arrived' = n
  /\ LET parsed == Parse(n, cursor, cells) IN
       /\ cursor' = parsed[1]
       /\ cells' = parsed[2]
  /\ delivered' = IF Fault = "no-wake" THEN delivered
                   ELSE Prefix(cells', Min(calls, Len(cells')))
  /\ UNCHANGED <<rows, calls>>

Demand ==
  /\ calls < Total
  /\ calls' = calls + 1
  /\ delivered' = IF Fault = "no-late" THEN delivered
                   ELSE Prefix(cells, Min(calls', Len(cells)))
  /\ UNCHANGED <<rows, arrived, cursor, cells>>

Receive == \E n \in (arrived + 1)..End(rows): ReceiveTo(n)
Next == Emit \/ Receive \/ Demand
Safety == Init /\ [][Next]_vars
Fair == Safety
  /\ (IF Fault = "no-producer-service" THEN TRUE ELSE WF_vars(Emit))
  /\ (IF Fault = "no-transport-service" THEN TRUE ELSE WF_vars(Receive))
  /\ (IF Fault = "no-demand-service" THEN TRUE ELSE WF_vars(Demand))

\* @ref LLP 0180#b8 @invariant INV-EMPTY-DELIVERY-FRAME
Frame ==
  LET k == IF arrived = End(Total) THEN Total
           ELSE Min(Items, (IF arrived = 0 THEN 0 ELSE arrived - 1) \div 5)
  IN /\ cells = [i \in 1..k |-> Value(i)]
     /\ cursor = IF k = 0 THEN 0 ELSE End(k)

\* @ref LLP 0180#b8 @invariant INV-EMPTY-DELIVERY-CALLS
Outcomes == delivered = [i \in 1..Min(calls, Len(cells)) |-> Value(i)]

\* @ref LLP 0180#b8
Completes == <>(Len(delivered) = Total)
=========================================================================
