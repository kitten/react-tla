---- MODULE FlightStreamSuccessor ----
EXTENDS Naturals, Sequences, FiniteSets, TLC, FlightRowReady
CONSTANTS WidthA, WidthB, WidthD, WidthC, Budget, Fault
VARIABLES order, cursor, received, view, tail, listeners, effects
v == <<order, cursor, received, view, tail, listeners, effects>>
Events == {"A", "B", "D", "C"}
Widths == ("A" :> WidthA @@ "B" :> WidthB @@ "D" :> WidthD @@ "C" :> WidthC)
Sites == Events \cup {"M1", "M2"}
Graph == [site \in Sites |-> CASE site = "M1" -> {"A"} [] site = "M2" -> {"B"} [] OTHER -> {}]
\* Successful-close envelope: the terminal arrives after both
\* writers and the direct item, as in the captured producer words.
Words == {s \in [1..4 -> Events] :
  {s[i] : i \in 1..4} = Events /\ s[4] = "C"}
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
Start(word, pos, count, initialView, blocked, waiting, emitted) ==
  /\ word \in Words /\ pos = 0 /\ count = 0
  /\ initialView = EmptyView(Sites) /\ blocked = TRUE
  /\ waiting = <<>> /\ emitted = <<>>

Init == Start(order, cursor, received, view, tail, listeners, effects)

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

\* Reconstruct boundaries from the widths of all dispatched occurrences.
\* An input slice is available only after every complete row dispatches.
Bytes(k) ==
  LET before == {order[i] : i \in 1..k}
  IN (IF "A" \in before THEN WidthA ELSE 0)
     + (IF "B" \in before THEN WidthB ELSE 0)
     + (IF "D" \in before THEN WidthD ELSE 0)
     + (IF "C" \in before THEN WidthC ELSE 0)
Due == received < 4 /\ Bytes(received + 1) <= cursor
MayAdvance(n) == ~Due /\ n > cursor /\ n <= Bytes(4) /\ (Budget = 0 \/ n <= cursor + Budget)

\* The sole bypass order must remain available even if the generator
\* or the admission predicate changes.
Schedules == {<<"A","B","D","C">>, <<"A","D","B","C">>,
              <<"B","A","D","C">>, <<"B","D","A","C">>,
              <<"D","A","B","C">>, <<"D","B","A","C">>}

\* @ref LLP 0102#b8
Framed ==
  /\ order \in Schedules
  /\ (Init =>
       /\ cursor = 0 /\ received = 0 /\ view.ready = {}
       /\ tail /\ listeners = <<>> /\ effects = <<>>
       /\ \A word \in Schedules :
            ENABLED (order' = word /\ cursor' = 0 /\ received' = 0 /\ view' = EmptyView(Sites)
                     /\ tail' = TRUE /\ listeners' = <<>> /\ effects' = <<>> /\ Init'))
  /\ ~ENABLED (Next /\ order' # order)
  /\ received \in 0..4 /\ cursor \in Bytes(received)..Bytes(4)
  /\ (ENABLED (Next /\ received' # received)) = Due
  /\ \A n \in (cursor+1)..Bytes(4): (ENABLED (Next /\ cursor' = n)) = MayAdvance(n)
  /\ ~ENABLED (Next /\ ~(IF Due THEN received' = received + 1 /\ cursor' = cursor
                         ELSE MayAdvance(cursor') /\ received' = received))

Dispatched == {order[i] : i \in 1..received}
FirstReady == "A" \in Dispatched
SecondReady == {"A", "B"} \subseteq Dispatched

\* @ref LLP 0102#b8
Writers ==
  /\ view.ready \cap Events = Dispatched
  /\ ("M1" \in view.ready) = FirstReady
  /\ ("M2" \in view.ready) = SecondReady
  /\ \A n \in view.ready: view.value[n] = n

\* Only the direct item can bypass the second model. Close stays last.
DirectBypasses == Rank("A") < Rank("D") /\ Rank("D") < Rank("B")
Oracle ==
  IF DirectBypasses THEN <<"M1", "D", "M2", "C">>
  ELSE <<"M1", "M2", "D", "C">>

\* If D arrives before A it must stay attached until both models have
\* resolved. A later D sees the cleared tail and can bypass model two.
Waiting == "D" \in Dispatched /\ Rank("D") < Rank("A") /\ ~SecondReady
Emitted == (view.ready \cap {"M1", "M2", "C"}) \cup
           (IF "D" \in Dispatched /\ ~Waiting THEN {"D"} ELSE {})

\* @ref LLP 0102#b8
Cut ==
  /\ tail = ~FirstReady
  /\ listeners = (IF Waiting THEN <<"D">> ELSE <<>>)
  /\ effects = SubSeq(Oracle, 1, Cardinality(Emitted))

\* @ref LLP 0102#b8
Finishes == <>(received = 4)
====
