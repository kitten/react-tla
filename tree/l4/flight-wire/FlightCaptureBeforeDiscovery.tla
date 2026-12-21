---- MODULE FlightCaptureBeforeDiscovery ----
EXTENDS Integers, Sequences, FiniteSets

VARIABLES writing, dedupe, creator, rootRef, stage, piped, wire, firstFlush, pending, cursor, dispatched, graph,
          demanded, handles, observed, eof, reduced
vars == <<writing, dedupe, creator, rootRef, stage, piped, wire, firstFlush, pending, cursor, dispatched, graph,
          demanded, handles, observed, eof, reduced>>

\* K1, Y2, Q[0], F0, model 3, Q[3], Q[4], Z4, model 0, model 4.
RootLedger == <<1, 2, 3, 4>>
RetryLedger == IF writing THEN <<6, 7, 8>> ELSE <<>>
RootWord == RootLedger \o <<5, 9>>
LateWord == RootLedger \o RetryLedger \o <<5, 9, 10>>
EarlyWord == RootWord \o RetryLedger \o <<10>>
Bytes == <<5, 5, 13, 9, 8, 15, 12, 11, 21, 11>>
RECURSIVE Offset(_)
Offset(n) == IF n = 0 THEN 0 ELSE Offset(n - 1) + Bytes[wire[n]]
FinalSize == IF writing THEN 110 ELSE 72

Init ==
  /\ writing \in BOOLEAN
  /\ dedupe = 0 /\ creator = -1 /\ rootRef = -1
  /\ stage = 0 /\ piped = FALSE /\ wire = <<>> /\ firstFlush = 0 /\ pending = 1
  /\ cursor = 0 /\ dispatched = 0
  /\ graph = [kind |-> "", totalType |-> -1, rootUnit |-> FALSE,
              captureParent |-> -1, captureTotal |-> -1,
              edge |-> -1, writeParent |-> -1, bit |-> FALSE]
  /\ demanded = {} /\ handles = <<>> /\ observed = <<"", "", "">>
  /\ eof = FALSE /\ reduced = ""

\* Dedupe 0 denotes absence, 3 the temporary by-value entry, and 4 the final Promise entry.
Capture ==
  /\ stage = 0 /\ dedupe = 0
  /\ stage' = 1 /\ dedupe' = 3 /\ pending' = pending + 1
  /\ UNCHANGED <<writing, creator, rootRef, piped, wire, firstFlush, cursor,
                  dispatched, graph, demanded, handles, observed, eof, reduced>>

ReservePromise ==
  /\ stage = 1 /\ dedupe = 3
  /\ stage' = 2 /\ creator' = dedupe /\ dedupe' = 4 /\ pending' = pending + 1
  /\ UNCHANGED <<writing, rootRef, piped, wire, firstFlush, cursor,
                  dispatched, graph, demanded, handles, observed, eof, reduced>>

PublishRoot ==
  /\ stage = 2 /\ dedupe = 4
  /\ stage' = 3 /\ rootRef' = dedupe
  /\ UNCHANGED <<writing, dedupe, creator, piped, wire, firstFlush, pending, cursor,
                  dispatched, graph, demanded, handles, observed, eof, reduced>>

RetryBatch ==
  /\ stage = 3 /\ (~piped \/ wire # <<>>) /\ stage' = 4
  /\ UNCHANGED <<writing, dedupe, creator, rootRef, piped, wire, firstFlush, pending,
                  cursor, dispatched, graph, demanded, handles, observed, eof, reduced>>

Pipe ==
  /\ ~piped /\ piped' = TRUE
  /\ UNCHANGED <<writing, dedupe, creator, rootRef, stage, wire, firstFlush, pending, cursor, dispatched, graph,
                  demanded, handles, observed, eof, reduced>>

Flush ==
  /\ piped /\ stage >= 3 /\ pending > 0
  /\ firstFlush' = IF wire = <<>> THEN stage ELSE firstFlush
  /\ IF wire = <<>>
        THEN IF stage = 3
                THEN /\ wire' = RootWord /\ pending' = pending - 2
                ELSE /\ wire' = LateWord /\ pending' = pending - 3
        ELSE /\ stage = 4 /\ wire' = wire \o RetryLedger \o <<10>>
             /\ pending' = pending - 1
  /\ UNCHANGED <<writing, dedupe, creator, rootRef, stage, piped, cursor, dispatched, graph,
                  demanded, handles, observed, eof, reduced>>

Receive(n) ==
  /\ n \in (cursor + 1)..Offset(Len(wire))
  /\ cursor' = n
  /\ UNCHANGED <<writing, dedupe, creator, rootRef, stage, piped, wire, firstFlush, pending, dispatched, graph,
                  demanded, handles, observed, eof, reduced>>

Install(row) ==
  CASE row = 1 -> [graph EXCEPT !.kind = "bit"]
    [] row = 2 -> [graph EXCEPT !.totalType = IF graph.kind = "bit" THEN 1 ELSE -1]
    [] row = 3 -> [graph EXCEPT !.rootUnit = TRUE]
    [] row = 4 -> [graph EXCEPT !.edge = IF graph.rootUnit THEN rootRef ELSE -1]
    [] row = 6 -> [graph EXCEPT !.captureParent = IF graph.rootUnit THEN 0 ELSE -1,
                                !.captureTotal = IF graph.totalType = 1 THEN 2 ELSE -1]
    [] row = 7 -> [graph EXCEPT !.writeParent = IF graph.captureTotal = 2 THEN creator ELSE -1]
    [] row = 8 -> [graph EXCEPT !.bit = graph.kind = "bit"]
    [] OTHER -> graph

Dispatch(row) ==
  /\ dispatched < Len(wire) /\ row = wire[dispatched + 1]
  /\ Offset(dispatched + 1) <= cursor
  /\ dispatched' = dispatched + 1 /\ graph' = Install(row)
  /\ UNCHANGED <<writing, dedupe, creator, rootRef, stage, piped, wire, firstFlush, pending, cursor,
                  demanded, handles, observed, eof, reduced>>

Seen(row) == row \in {wire[i] : i \in 1..dispatched}
Positions == 1..3
Handlers == Positions \cup {0}

Demand(i) ==
  /\ i \in Handlers /\ i \notin demanded
  /\ i = 0 \/ handles # <<>>
  /\ demanded' = demanded \cup {i}
  /\ UNCHANGED <<writing, dedupe, creator, rootRef, stage, piped, wire, firstFlush, pending, cursor, dispatched,
                  graph, handles, observed, eof, reduced>>

ReadRoot ==
  /\ 0 \in demanded /\ handles = <<>> /\ Seen(9)
  /\ Seen(5) /\ graph.totalType = 1
  /\ handles' = <<dedupe, rootRef, 2>>
  /\ UNCHANGED <<writing, dedupe, creator, rootRef, stage, piped, wire, firstFlush, pending, cursor, dispatched,
                  graph, demanded, observed, eof, reduced>>

\* Reduction starts at the unit registered with total 2, not at unit 0.
ReachedBit == graph.captureTotal = 2 /\ graph.writeParent = 3 /\ graph.bit

End ==
  /\ ~eof /\ pending = 0 /\ dispatched = Len(wire)
  /\ eof' = TRUE
  /\ reduced' = IF ReachedBit THEN "true" ELSE "false"
  /\ UNCHANGED <<writing, dedupe, creator, rootRef, stage, piped, wire, firstFlush, pending, cursor, dispatched,
                  graph, demanded, handles, observed>>

Serve(i) ==
  /\ i \in Positions /\ i \in demanded /\ observed[i] = ""
  /\ LET h == handles[i] IN
       \/ /\ h = 4 /\ Seen(10) /\ observed' = [observed EXCEPT ![i] = "$🍐"]
       \/ /\ h = 2 /\ reduced # "" /\ observed' = [observed EXCEPT ![i] = reduced]
  /\ UNCHANGED <<writing, dedupe, creator, rootRef, stage, piped, wire, firstFlush, pending, cursor, dispatched,
                  graph, demanded, handles, eof, reduced>>

Done == eof /\ \A i \in Positions: observed[i] # ""
Progress ==
  \/ Capture \/ ReservePromise \/ PublishRoot \/ RetryBatch \/ Pipe \/ Flush \/ ReadRoot \/ End
  \/ \E n \in 1..110: Receive(n)
  \/ \E row \in 1..10: Dispatch(row)
  \/ \E i \in Handlers: Demand(i)
  \/ \E i \in Positions: Serve(i)
Next == Progress \/ (Done /\ UNCHANGED vars)
Spec == Init /\ [][Next]_vars /\ WF_vars(Progress)

\* @ref LLP 0112#b11 @invariant INV-CAPFIRST-PRODUCER
Producer ==
  /\ dedupe = IF stage = 0 THEN 0 ELSE IF stage = 1 THEN 3 ELSE 4
  /\ creator = IF stage >= 2 THEN 3 ELSE -1
  /\ rootRef = IF stage >= 3 THEN 4 ELSE -1
  /\ LET written == Cardinality({j \in DOMAIN wire: wire[j] \in {5, 9, 10}}) IN
       pending = 1 + (IF stage >= 1 THEN 1 ELSE 0) + (IF stage >= 2 THEN 1 ELSE 0) - written

\* @ref LLP 0112#b11 @invariant INV-CAPFIRST-WIRE
Wire ==
  /\ CASE firstFlush = 0 -> wire = <<>>
       [] firstFlush = 3 -> wire \in {RootWord, EarlyWord}
       [] firstFlush = 4 -> wire = LateWord
       [] OTHER -> FALSE
  /\ wire # <<>> => piped /\ stage >= 3
  /\ pending = 0 => stage = 4 /\ Offset(Len(wire)) = FinalSize
  /\ 0 <= dispatched /\ dispatched <= Len(wire)
  /\ Offset(dispatched) <= cursor /\ cursor <= Offset(Len(wire))
  /\ eof => pending = 0 /\ dispatched = Len(wire) /\ cursor = FinalSize

\* @ref LLP 0112#b11 @invariant INV-CAPFIRST-GRAPH
Graph ==
  /\ graph.kind = (IF Seen(1) THEN "bit" ELSE "")
  /\ graph.totalType = (IF Seen(2) THEN 1 ELSE -1)
  /\ graph.rootUnit = Seen(3)
  /\ graph.edge = (IF Seen(4) THEN 4 ELSE -1)
  /\ graph.captureParent = (IF Seen(6) THEN 0 ELSE -1)
  /\ graph.captureTotal = (IF Seen(6) THEN 2 ELSE -1)
  /\ graph.writeParent = (IF Seen(7) THEN 3 ELSE -1)
  /\ graph.bit = Seen(8)
  /\ Seen(8) => writing /\ Seen(7)
  /\ Seen(9) => \A row \in 1..5: Seen(row)
  /\ Seen(10) /\ writing => Seen(8)

\* @ref LLP 0112#b11 @invariant INV-CAPFIRST-ROLES
Roles ==
  /\ handles # <<>> => Seen(9) /\ handles = <<4, 4, 2>> /\ 0 \in demanded
  /\ reduced = (IF eof THEN IF writing THEN "true" ELSE "false" ELSE "")
  /\ \A i \in Positions:
       observed[i] # "" =>
         /\ i \in demanded /\ handles # <<>>
         /\ IF i = 3 THEN eof /\ observed[i] = reduced
                     ELSE Seen(10) /\ observed[i] = "$🍐"

\* @ref LLP 0112#b11 @invariant INV-CAPFIRST-READY
Ready ==
  /\ \A i \in Handlers:
       (i \notin demanded /\ (i = 0 \/ handles # <<>>)) => ENABLED (Demand(i) /\ Next)
  /\ Seen(9) /\ 0 \in demanded /\ handles = <<>> => ENABLED (ReadRoot /\ Next)
  /\ \A i \in Positions:
       i \in demanded /\ observed[i] = "" =>
         (ENABLED (Serve(i) /\ Next)) <=> (IF i = 3 THEN eof ELSE Seen(10))

\* @ref LLP 0112#b11
Service == <>Done
====
