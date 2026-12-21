---- MODULE FlightCapturedReuse ----
EXTENDS Integers, Sequences, FiniteSets

VARIABLES writing, stage, piped, wire, firstFlush, pending, cursor, dispatched, graph,
          demanded, handles, observed, eof, reduced
vars == <<writing, stage, piped, wire, firstFlush, pending, cursor, dispatched, graph,
          demanded, handles, observed, eof, reduced>>

\* K2, Y3, Q[0], Q[4], F4, Q[1], Z1, model 0, model 1.
RootLedger == <<1, 2, 3, 4, 5>>
RetryLedger == IF writing THEN <<6, 7>> ELSE <<>>
RootWord == Append(RootLedger, 8)
LateWord == RootLedger \o RetryLedger \o <<8, 9>>
EarlyWord == RootWord \o RetryLedger \o <<9>>
Bytes == <<5, 5, 13, 15, 9, 12, 11, 22, 11>>
RECURSIVE Offset(_)
Offset(n) == IF n = 0 THEN 0 ELSE Offset(n - 1) + Bytes[wire[n]]
FinalSize == IF writing THEN 103 ELSE 80

Init ==
  /\ writing \in BOOLEAN
  /\ stage = 0 /\ piped = FALSE /\ wire = <<>> /\ firstFlush = 0 /\ pending = 1
  /\ cursor = 0 /\ dispatched = 0
  /\ graph = [kind |-> "", totalType |-> -1, rootUnit |-> FALSE,
              captureParent |-> -1, captureTotal |-> -1,
              edge |-> -1, writeParent |-> -1, bit |-> FALSE]
  /\ demanded = {} /\ handles = <<>> /\ observed = <<"", "", "">>
  /\ eof = FALSE /\ reduced = ""

RootBatch ==
  /\ stage = 0 /\ stage' = 1 /\ pending' = pending + 1
  /\ UNCHANGED <<writing, piped, wire, firstFlush, cursor, dispatched, graph,
                  demanded, handles, observed, eof, reduced>>

RetryBatch ==
  /\ stage = 1 /\ stage' = 2
  /\ UNCHANGED <<writing, piped, wire, firstFlush, pending, cursor, dispatched, graph,
                  demanded, handles, observed, eof, reduced>>

Pipe ==
  /\ ~piped /\ piped' = TRUE
  /\ UNCHANGED <<writing, stage, wire, firstFlush, pending, cursor, dispatched, graph,
                  demanded, handles, observed, eof, reduced>>

Flush ==
  /\ piped /\ stage > 0 /\ pending > 0
  /\ firstFlush' = IF wire = <<>> THEN stage ELSE firstFlush
  /\ IF wire = <<>>
        THEN IF stage = 1
                THEN /\ wire' = RootWord /\ pending' = pending - 1
                ELSE /\ wire' = LateWord /\ pending' = pending - 2
        ELSE /\ stage = 2 /\ wire' = wire \o RetryLedger \o <<9>>
             /\ pending' = pending - 1
  /\ UNCHANGED <<writing, stage, piped, cursor, dispatched, graph,
                  demanded, handles, observed, eof, reduced>>

Receive(n) ==
  /\ n \in (cursor + 1)..Offset(Len(wire))
  /\ cursor' = n
  /\ UNCHANGED <<writing, stage, piped, wire, firstFlush, pending, dispatched, graph,
                  demanded, handles, observed, eof, reduced>>

Install(row) ==
  CASE row = 1 -> [graph EXCEPT !.kind = "bit"]
    [] row = 2 -> [graph EXCEPT !.totalType = IF graph.kind = "bit" THEN 2 ELSE -1]
    [] row = 3 -> [graph EXCEPT !.rootUnit = TRUE]
    [] row = 4 -> [graph EXCEPT !.captureParent = IF graph.rootUnit THEN 0 ELSE -1,
                                !.captureTotal = IF graph.totalType = 2 THEN 3 ELSE -1]
    [] row = 5 -> [graph EXCEPT !.edge = IF graph.captureTotal = 3 THEN 1 ELSE -1]
    [] row = 6 -> [graph EXCEPT !.writeParent = IF graph.rootUnit THEN 0 ELSE -1]
    [] row = 7 -> [graph EXCEPT !.bit = graph.writeParent = 0 /\ graph.kind = "bit"]
    [] OTHER -> graph

Dispatch(row) ==
  /\ dispatched < Len(wire) /\ row = wire[dispatched + 1]
  /\ Offset(dispatched + 1) <= cursor
  /\ dispatched' = dispatched + 1 /\ graph' = Install(row)
  /\ UNCHANGED <<writing, stage, piped, wire, firstFlush, pending, cursor,
                  demanded, handles, observed, eof, reduced>>

Seen(row) == row \in {wire[i] : i \in 1..dispatched}
Positions == 1..3
Handlers == Positions \cup {0}

Demand(i) ==
  /\ i \in Handlers /\ i \notin demanded
  /\ i = 0 \/ handles # <<>>
  /\ demanded' = demanded \cup {i}
  /\ UNCHANGED <<writing, stage, piped, wire, firstFlush, pending, cursor, dispatched,
                  graph, handles, observed, eof, reduced>>

ReadRoot ==
  /\ 0 \in demanded /\ handles = <<>> /\ Seen(8)
  /\ graph.totalType = 2
  /\ handles' = <<1, 1, 3>>
  /\ UNCHANGED <<writing, stage, piped, wire, firstFlush, pending, cursor, dispatched,
                  graph, demanded, observed, eof, reduced>>

End ==
  /\ ~eof /\ pending = 0 /\ dispatched = Len(wire)
  /\ eof' = TRUE
  /\ reduced' = IF graph.captureTotal = 3 /\ graph.edge = 1 /\ graph.bit
                 THEN "true" ELSE "false"
  /\ UNCHANGED <<writing, stage, piped, wire, firstFlush, pending, cursor, dispatched,
                  graph, demanded, handles, observed>>

Serve(i) ==
  /\ i \in Positions /\ i \in demanded /\ observed[i] = ""
  /\ LET h == handles[i] IN
       \/ /\ h = 1 /\ Seen(9) /\ observed' = [observed EXCEPT ![i] = "$🍐"]
       \/ /\ h = 3 /\ reduced # "" /\ observed' = [observed EXCEPT ![i] = reduced]
  /\ UNCHANGED <<writing, stage, piped, wire, firstFlush, pending, cursor, dispatched,
                  graph, demanded, handles, eof, reduced>>

Done == eof /\ \A i \in Positions: observed[i] # ""
Progress ==
  \/ RootBatch \/ RetryBatch \/ Pipe \/ Flush \/ ReadRoot \/ End
  \/ \E n \in 1..103: Receive(n)
  \/ \E row \in 1..9: Dispatch(row)
  \/ \E i \in Handlers: Demand(i)
  \/ \E i \in Positions: Serve(i)
Next == Progress \/ (Done /\ UNCHANGED vars)
Spec == Init /\ [][Next]_vars /\ WF_vars(Progress)

\* @ref LLP 0112#b15 @invariant INV-CAPREUSE-WIRE
Wire ==
  /\ CASE firstFlush = 0 -> wire = <<>>
       [] firstFlush = 1 -> wire \in {RootWord, EarlyWord}
       [] firstFlush = 2 -> wire = LateWord
       [] OTHER -> FALSE
  /\ LET written == Cardinality({j \in DOMAIN wire: wire[j] \in {8, 9}}) IN
       pending = 1 + (IF stage > 0 THEN 1 ELSE 0) - written
  /\ wire # <<>> => piped /\ stage > 0
  /\ pending = 0 => stage = 2 /\ Offset(Len(wire)) = FinalSize
  /\ 0 <= dispatched /\ dispatched <= Len(wire)
  /\ Offset(dispatched) <= cursor /\ cursor <= Offset(Len(wire))
  /\ eof => pending = 0 /\ dispatched = Len(wire) /\ cursor = FinalSize

\* @ref LLP 0112#b15 @invariant INV-CAPREUSE-GRAPH
Graph ==
  /\ graph.kind = (IF Seen(1) THEN "bit" ELSE "")
  /\ graph.totalType = (IF Seen(2) THEN 2 ELSE -1)
  /\ graph.rootUnit = Seen(3)
  /\ graph.captureParent = (IF Seen(4) THEN 0 ELSE -1)
  /\ graph.captureTotal = (IF Seen(4) THEN 3 ELSE -1)
  /\ graph.edge = (IF Seen(5) THEN 1 ELSE -1)
  /\ graph.writeParent = (IF Seen(6) THEN 0 ELSE -1)
  /\ graph.bit = Seen(7)
  /\ Seen(7) => writing /\ Seen(6)
  /\ Seen(8) => \A row \in 1..5: Seen(row)
  /\ Seen(9) /\ writing => Seen(7)

\* @ref LLP 0112#b15 @invariant INV-CAPREUSE-ROLES
Roles ==
  /\ handles # <<>> => Seen(8) /\ handles = <<1, 1, 3>> /\ 0 \in demanded
  /\ reduced = (IF eof THEN IF writing THEN "true" ELSE "false" ELSE "")
  /\ \A i \in Positions:
       observed[i] # "" =>
         /\ i \in demanded /\ handles # <<>>
         /\ IF i = 3 THEN eof /\ observed[i] = reduced
                     ELSE Seen(9) /\ observed[i] = "$🍐"

\* @ref LLP 0112#b15 @invariant INV-CAPREUSE-READY
Ready ==
  /\ \A i \in Handlers:
       (i \notin demanded /\ (i = 0 \/ handles # <<>>)) => ENABLED (Demand(i) /\ Next)
  /\ Seen(8) /\ 0 \in demanded /\ handles = <<>> => ENABLED (ReadRoot /\ Next)
  /\ \A i \in Positions:
       i \in demanded /\ observed[i] = "" =>
         (ENABLED (Serve(i) /\ Next)) <=> (IF i = 3 THEN eof ELSE Seen(9))

\* @ref LLP 0112#b15
Service == <>Done
====
