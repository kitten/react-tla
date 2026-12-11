---------------------- MODULE FlightInlineDateDelivery ----------------------
EXTENDS FlightInlineDateObserve

ReceiveEOFPair ==
  /\ T!ReceiveEOF /\ Base!ReceiveEOF /\ UNCHANGED kind

ReceiveRow(role, id) ==
  /\ st.w # <<>>
  /\ Head(st.w).r = role
  /\ Head(st.w).id = id
  /\ T!Dispatch /\ Base!Dispatch /\ UNCHANGED kind

Demand == T!Call /\ Base!Call /\ UNCHANGED kind
SenderAndParse ==
  \E p \in Params : p.a \notin {"dispatch", "call"} /\ T!Step(p) /\ Base!Step(p) /\ UNCHANGED kind

DeliveryNext ==
  \/ SenderAndParse \/ Demand \/ ReceiveEOFPair
  \/ \E role \in {"item", "C", "bm", "def"}, id \in 0 .. 1 + N*S*(1 + W) :
       ReceiveRow(role, id)
DeliverySpec == Init /\ [][DeliveryNext]_vars

DefinitionIDs(s, x) == [i \in 1 .. W |-> s.firstDef[x] + i - 1]

Drained(s) ==
  /\ s.eof /\ s.closed /\ s.pend = 0 /\ s.q = <<>> /\ s.w = <<>>
  /\ s.job = N + 2 /\ s.pinged = <<>> /\ s.latch
  /\ \A x \in Sites : kind[x] = "B" =>
       s.bs[x] = "retried" /\ s.defs[x] = DefinitionIDs(s, x) /\ s.cb[x] /\ ~s.wait[x]

\* @ref LLP 0166#b8
FIFOReceipt ==
  \A s \in {st, b} :
    /\ \A x \in Sites :
         /\ Len(s.defs[x]) <= W
         /\ s.defs[x] = SubSeq(DefinitionIDs(s, x), 1, Len(s.defs[x]))
         /\ s.cb[x] => s.defs[x] = DefinitionIDs(s, x)
    /\ s.eof => Drained(s)

\* @ref LLP 0166#b8
TerminalDemand ==
  \A s \in {st, b} : s.terminal = (s.latch /\ s.calls = N + 1)

\* The terminal reserve is paid by flushing C. Before retry the Blob
\* reserves only its own model row, not the future definitions.
\* @ref LLP 0166#b8
DrainAccounting ==
  \A s \in {st, b} :
    s.pend = Len(s.q) + (IF s.job <= N + 1 THEN 1 ELSE 0)
             + Cardinality({x \in Sites : s.bs[x] \in {"read", "pinged"}})

\* @ref LLP 0166#b8
DeliveryPreserves ==
  /\ Couple /\ EnabledAgree /\ FrameJob
  /\ CellObservation /\ Completed /\ NoEarlyClose

FairDelivery == DeliverySpec /\ WF_vars(DeliveryNext)

\* @ref LLP 0166#b8
DemandAndDrain ==
  <>[](Drained(st) /\ Drained(b) /\ st.terminal /\ b.terminal
       /\ Complete(st) /\ Complete(b))
=============================================================================
