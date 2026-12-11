-------------------- MODULE FlightBinaryWindowBound --------------------
EXTENDS Naturals, Sequences, FiniteSets

CONSTANT Fault
VARIABLES placement, kind, rows, arrived, defs, stash, rootDemand, root, calls, cells,
          delivered, closed
vars == <<placement, kind, rows, arrived, defs, stash, rootDemand, root, calls, cells,
          delivered, closed>>

Kinds == {"ArrayBuffer", "DataView", "Int8Array", "Uint8Array", "Uint8ClampedArray",
          "Int16Array", "Uint16Array", "Int32Array", "Uint32Array", "Float32Array",
          "Float64Array", "BigInt64Array", "BigUint64Array"}
Width == CASE kind \in {"Int16Array", "Uint16Array"} -> 2
           [] kind \in {"Int32Array", "Uint32Array", "Float32Array"} -> 4
           [] kind \in {"Float64Array", "BigInt64Array", "BigUint64Array"} -> 8
           [] OTHER -> 1
Bytes == SubSeq(<<10, 44, 0, 58, 1, 2, 3, 4>>, 1, Width)
Min(a, b) == IF a < b THEN a ELSE b
Max(a, b) == IF a > b THEN a ELSE b
PromisePlacement == placement = "promise"
LastRow == IF PromisePlacement THEN 3 ELSE 7
DemandLimit == IF PromisePlacement THEN 1 ELSE 3
Ends == IF PromisePlacement
        THEN <<0, 17, 22 + Width, 29 + Width>>
        ELSE <<0, 5 + Width, 10 + 2 * Width, 14 + 2 * Width,
          62 + 2 * Width, 67 + 2 * Width, 72 + 2 * Width, 76 + 2 * Width>>
End(i) == Ends[i + 1]
DefCount == IF PromisePlacement THEN 1 ELSE 2
DefRow(i) == IF PromisePlacement THEN i + 1 ELSE i
Comma(i) == End(DefRow(i) - 1) + 5
RootRow == IF PromisePlacement THEN 1 ELSE 4
Value(id, bytes) == <<kind, id, bytes>>
PromiseHandle == <<"promise">>
Done == <<"done", "undefined">>

Init ==
  /\ placement \in {"iterator", "promise"}
  /\ kind \in Kinds
  /\ rows = 0 /\ arrived = 0 /\ defs = <<>> /\ stash = <<>>
  /\ rootDemand = FALSE /\ root = <<>> /\ calls = 0
  /\ cells = <<>> /\ delivered = <<>> /\ closed = FALSE

Emit ==
  /\ rows < LastRow /\ rows' = rows + 1
  /\ UNCHANGED <<placement, kind, arrived, defs, stash, rootDemand, root, calls, cells, delivered, closed>>

Payload(i, n) ==
  (IF i = Len(defs) + 1 THEN stash ELSE <<>>) \o
  SubSeq(Bytes, Max(1, arrived - Comma(i) + 1), Min(Width, n - Comma(i)))
ReadRoot(ds, n) ==
  IF n < End(RootRow) THEN <<>>
  ELSE IF PromisePlacement THEN PromiseHandle
  ELSE <<ds[1], ds[2], ds[IF Fault = "retarget-root-alias" THEN 2 ELSE 1]>>

Install(i, n) ==
  LET bytes == Payload(i, n)
  IN Value(i, IF Fault = "drop-definition-byte" THEN SubSeq(bytes, 1, Width - 1)
              ELSE bytes)

ReceiveTo(n) ==
  /\ n \in (arrived + 1)..End(rows)
  /\ arrived' = n
  /\ defs' = defs \o [i \in 1..Cardinality({j \in (Len(defs) + 1)..DefCount:
                                           n >= End(DefRow(j))})
                      |-> Install(Len(defs) + i, n)]
  /\ stash' = IF Len(defs') < DefCount THEN Payload(Len(defs') + 1, n) ELSE <<>>
  /\ root' = IF rootDemand /\ root = <<>> THEN ReadRoot(defs', n) ELSE root
  /\ cells' = cells \o
     (IF PromisePlacement THEN IF n = End(3) THEN <<defs'[1]>> ELSE <<>>
      ELSE
       (IF arrived <= End(5) /\
           n >= End(5) + (IF Fault = "dispatch-at-empty-comma" THEN 0 ELSE 1)
        THEN <<Value(3, <<>>)>> ELSE <<>>) \o
       (IF arrived <= End(6) /\ n > End(6) THEN <<Value(4, <<>>)>> ELSE <<>>) \o
       (IF n = End(7) THEN <<Done>> ELSE <<>>))
  /\ delivered' = IF PromisePlacement /\ Fault = "omit-promise-wake"
                  THEN delivered ELSE SubSeq(cells', 1, Min(calls, Len(cells')))
  /\ UNCHANGED <<placement, kind, rows, rootDemand, calls, closed>>

Receive == \E n \in (arrived + 1)..End(rows): ReceiveTo(n)

DemandRoot ==
  /\ ~rootDemand /\ rootDemand' = TRUE /\ root' = ReadRoot(defs, arrived)
  /\ UNCHANGED <<placement, kind, rows, arrived, defs, stash, calls, cells, delivered, closed>>

Demand ==
  /\ root # <<>> /\ calls < DemandLimit /\ calls' = calls + 1
  /\ delivered' = SubSeq(cells, 1, Min(calls', Len(cells)))
  /\ UNCHANGED <<placement, kind, rows, arrived, defs, stash, rootDemand, root, cells, closed>>

Close ==
  /\ ~closed /\ arrived = End(LastRow) /\ closed' = TRUE
  /\ UNCHANGED <<placement, kind, rows, arrived, defs, stash, rootDemand, root, calls, cells, delivered>>

Next == Emit \/ Receive \/ DemandRoot \/ Demand \/ Close
Safety == Init /\ [][Next]_vars
Fair == Safety /\ WF_vars(Emit) /\ WF_vars(Receive) /\ WF_vars(DemandRoot)
               /\ (IF Fault = "omit-demand-service" THEN TRUE ELSE WF_vars(Demand))
               /\ (IF Fault = "omit-close-service" THEN TRUE ELSE WF_vars(Close))

ReceivedCount ==
  IF PromisePlacement THEN IF arrived = End(3) THEN 1 ELSE 0
  ELSE IF arrived = End(7) THEN 3 ELSE IF arrived > End(6) THEN 2
       ELSE IF arrived > End(5) THEN 1 ELSE 0

\* @ref LLP 0242#b1 @invariant INV-BINARY-WINDOW-RECEIPT
Receipt ==
  LET d == IF PromisePlacement THEN IF arrived >= End(2) THEN 1 ELSE 0
           ELSE IF arrived >= End(2) THEN 2 ELSE IF arrived >= End(1) THEN 1 ELSE 0
      expected == IF PromisePlacement THEN <<Value(1, Bytes)>> ELSE <<Value(3, <<>>), Value(4, <<>>), Done>>
  IN /\ defs = [i \in 1..d |-> Value(i, Bytes)]
     /\ stash = IF d = DefCount THEN <<>> ELSE SubSeq(Bytes, 1, Max(0, arrived - Comma(d + 1)))
     /\ cells = SubSeq(expected, 1, ReceivedCount)
     /\ arrived <= End(rows)
     /\ (closed => ReceivedCount = DemandLimit)

\* @ref LLP 0242#b2 @invariant INV-BINARY-WINDOW-OBSERVATION
Observation ==
  /\ root = IF rootDemand /\ arrived >= End(RootRow)
             THEN IF PromisePlacement THEN PromiseHandle
                  ELSE <<Value(1, Bytes), Value(2, Bytes), Value(1, Bytes)>>
             ELSE <<>>
  /\ delivered = SubSeq(IF PromisePlacement THEN <<Value(1, Bytes)>>
                       ELSE <<Value(3, <<>>), Value(4, <<>>), Done>>,
                       1, Min(calls, ReceivedCount))
  /\ (calls > 0 => root # <<>>)

\* @ref LLP 0242#b3
Completes == <>(closed /\ root # <<>> /\ Len(delivered) = DemandLimit)
=========================================================================
