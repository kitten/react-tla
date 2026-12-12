---- MODULE FlightStreamSuccessor ----
EXTENDS Naturals, Sequences, FiniteSets, TLC, FlightRowReady
CONSTANTS WidthA, WidthB, WidthD, WidthC, Budget, Fault
VARIABLES order, cursor, received, view, tail, listeners, effects
v == <<order, cursor, received, view, tail, listeners, effects>>
Events == {"A", "B", "D", "C"}
Widths == ("A" :> WidthA @@ "B" :> WidthB @@ "D" :> WidthD @@ "C" :> WidthC)
Sites == Events \cup {"M1", "M2"}
Graph == [site \in Sites |-> CASE site = "M1" -> {"A"} [] site = "M2" -> {"B"} [] OTHER -> {}]
Words == {s \in [1..4 -> Events] :
  {s[i] : i \in 1..4} = Events /\
  \E i, j \in 1..4 : i < j /\ s[i] = "D" /\ s[j] = "C"}
EndAt(n) ==
  CASE n = 1 -> Widths[order[1]]
    [] n = 2 -> Widths[order[1]] + Widths[order[2]]
    [] n = 3 -> Widths[order[1]] + Widths[order[2]] + Widths[order[3]]
    [] OTHER -> WidthA + WidthB + WidthD + WidthC
CompleteIndices(p) == {i \in 1..4 : EndAt(i) <= p}
CompleteAt(p) == {"M1", "M2"} \cup {order[i] : i \in CompleteIndices(p)}
Rank(e) == CHOOSE n \in 1..4 : order[n] = e

\* Start after two model dispatches, with model 1 waiting and model 2
\* queued behind it. Byte widths are abstract framing costs.
Init ==
  /\ order \in Words /\ cursor = 0 /\ received = 0
  /\ view = EmptyView(Sites) /\ tail = TRUE
  /\ listeners = <<>> /\ effects = <<>>

Payable(w, done, n) ==
  IF Fault = "ignore-writer" THEN n \notin w.ready
  ELSE CanCommit(w, done, Graph, n)

DispatchResult(e) ==
  LET done == CompleteAt(cursor)
      w == Install(view, e, e)
      first == Payable(w, done, "M1")
      w1 == IF first THEN Install(w, "M1", "M1") ELSE w
      second == "M1" \in w1.ready /\ Payable(w1, done, "M2")
      pending == IF e \in {"D", "C"} /\ tail THEN Append(listeners, e) ELSE listeners
  IN [view |-> IF second THEN Install(w1, "M2", "M2") ELSE w1
        , tail |-> tail /\ e # "C" /\ (~first \/ Fault = "retain-tail")
        , listeners |->
             IF second \/ (first /\ Fault = "lose-listeners") THEN <<>> ELSE pending
        , effects |-> effects
             \o (IF e \in {"D", "C"} /\ ~tail THEN <<e>> ELSE <<>>)
             \o (IF first THEN <<"M1">> ELSE <<>>)
             \o (IF second THEN <<"M2">> \o pending ELSE <<>>)
     ]

PendingResult == DispatchResult(order[received + 1])

Dispatch ==
  /\ received < 4
  /\ (received < Cardinality(CompleteIndices(cursor)) \/ Fault = "early-frame")
  /\ received' = received + 1
  /\ view' = PendingResult.view
  /\ tail' = PendingResult.tail
  /\ listeners' = PendingResult.listeners
  /\ effects' = PendingResult.effects
  /\ UNCHANGED <<order, cursor>>

CardinalityAt(p) == Cardinality(CompleteIndices(p))

Advance ==
  /\ received = CardinalityAt(cursor)
  /\ \E n \in cursor+1..EndAt(4) :
       /\ Budget = 0 \/ n - cursor <= Budget
       /\ cursor' = n
  /\ UNCHANGED <<order, received, view, tail, listeners, effects>>

Next == Dispatch \/ Advance
Spec == Init /\ [][Next]_v /\ WF_v(Next)

\* @ref LLP 0102#b8
Framed == received <= CardinalityAt(cursor)

\* @ref LLP 0102#b8
Writers == \A n \in {"M1", "M2"} : n \in view.ready => Graph[n] \subseteq view.ready

\* An independent rank oracle determines which direct effects bypass model 2.
Bypasses(e) == Rank("A") < Rank(e) /\ Rank(e) < Rank("B")
Suffix == <<"D", "C">>
Oracle == <<"M1">> \o SelectSeq(Suffix, LAMBDA e : Bypasses(e))
                \o <<"M2">> \o SelectSeq(Suffix, LAMBDA e : ~Bypasses(e))

\* @ref LLP 0102#b8
Cut == received = 4 => effects = Oracle

\* @ref LLP 0102#b8
Finishes == <>(received = 4)
====
