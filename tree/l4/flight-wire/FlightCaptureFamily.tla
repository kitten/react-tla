---- MODULE FlightCaptureFamily ----
EXTENDS Integers, Sequences, FiniteSets

VARIABLE s

\* Semantic row keys, distinct from wire IDs (several tags can share an ID).
K == 1
Y == {2, 3, 4}
QRoot == 5
QC == 6
QU == 7
QV == 8
FU == 9
FV == 10
F0 == 11
QP(j) == 10 + 2*j
ZP(j) == 11 + 2*j
RC == 16
R0 == 17
RP(j) == 17 + j
Ps == {1, 2}
Models == {RC, R0, RP(1), RP(2)}
Fresh == s.profile
Reuse == 3 - Fresh
Owner == IF Fresh = 1 THEN <<4, 7>> ELSE <<8, 3>>
Total == IF Fresh = 1 THEN <<2, 5, 8>> ELSE <<6, 2, 4>>
C == IF Fresh = 1 THEN 3 ELSE 7
U == IF Fresh = 1 THEN 6 ELSE 9
V == IF Fresh = 1 THEN 9 ELSE 5
Slots == IF Fresh = 1 THEN 1..8 ELSE 1..10

\* Discovery walk's encoded roles: a capture model is an indirection.
Recipe == IF Fresh = 1 THEN <<C, Owner[1], Owner[1], Owner[2], Owner[2],
                              Total[1], Total[2], Total[3]>>
          ELSE <<Total[2], Owner[2], Owner[2], Total[1], C, Owner[1],
                 Owner[1], Owner[2], Total[3], Total[2]>>
Resolve(h) == IF h = C THEN Owner[1] ELSE h
Expected == IF Fresh = 1 THEN <<4,4,4,7,7,2,5,8>>
            ELSE <<2,3,3,6,8,8,8,3,4,2>>
Sigma(i) == IF i = 3 THEN 2 ELSE 1

CaptureUnit(i) == IF i = Fresh THEN C ELSE IF i = Reuse THEN U ELSE V
Created == {<<0,-1,0>>, <<C,0,Total[Fresh]>>, <<U,0,Total[Reuse]>>,
            <<V,0,Total[3]>>, <<Owner[1],C,0>>, <<Owner[2],0,0>>}

RootLedger == IF Fresh = 1
              THEN <<K, 2, 3, 4, QRoot, QU, FU, F0, QV, FV>>
              ELSE <<K, 3, 4, 2, QRoot, QV, FV, QU, FU, F0>>
RetryLedger(j) == IF ~s.write[j] THEN <<>>
                  ELSE (IF j = 1 THEN <<QC>> ELSE <<>>) \o <<QP(j), ZP(j)>>
Seen(row) == \E i \in 1..s.received: s.wire[i] = row
ToSet(q) == {q[i] : i \in DOMAIN q}
CountModels(q) == Cardinality({i \in DOMAIN q: q[i] \in Models})
Ends == Len(s.wire) = Len(RootLedger) + 4 + Len(RetryLedger(1)) + Len(RetryLedger(2))

Initial(profile, a, b, slot) ==
  [profile |-> profile, write |-> <<a,b>>, slot |-> slot,
           settled |-> {}, pings |-> <<>>, tried |-> <<>>, piped |-> FALSE,
           nextId |-> 1, created |-> {<<0,-1,0>>}, debt |-> 1, ledger |-> <<>>, models |-> <<>>,
           wire |-> <<>>, flushEnds |-> <<>>, received |-> 0, closed |-> FALSE, eof |-> FALSE,
           kind |-> FALSE, totals |-> {}, units |-> {}, edges |-> {}, bits |-> {},
           rootDemand |-> FALSE, handles |-> <<>>, demand |-> FALSE, result |-> ""]

Init ==
  \E profile \in {1, 2}, a,b \in BOOLEAN:
    \E slot \in (IF profile = 1 THEN 1..8 ELSE 1..10):
      s = Initial(profile, a, b, slot)

Settle(j) ==
  /\ j \in Ps \ s.settled
  /\ s' = [s EXCEPT !.settled = @ \cup {j}]

RootBatch ==
  /\ s.nextId = 1
  /\ s' = [s EXCEPT !.nextId = 10, !.created = Created, !.debt = 4,
              !.ledger = RootLedger, !.models = <<RC, R0>>]

Ping(j) ==
  /\ s.nextId = 10 /\ j \in s.settled \ ToSet(s.pings)
  /\ s' = [s EXCEPT !.pings = Append(@, j)]

RetryBatch ==
  /\ Len(s.pings) > Len(s.tried)
  /\ LET count == Len(s.pings) - Len(s.tried)
         j == s.pings[Len(s.tried) + 1]
         tail == IF count = 2 THEN s.pings[Len(s.tried) + 2] ELSE j
    IN s' = [s EXCEPT !.tried = SubSeq(s.pings, 1, Len(s.tried) + count),
        !.ledger = @ \o RetryLedger(j) \o (IF count = 2 THEN RetryLedger(tail) ELSE <<>>),
        !.models = @ \o (IF count = 2 THEN <<RP(j), RP(tail)>> ELSE <<RP(j)>>)]

Pipe ==
  /\ ~s.piped
  /\ s' = [s EXCEPT !.piped = TRUE]

Flush ==
  /\ s.piped /\ s.models # <<>>
  /\ s' = [s EXCEPT !.wire = @ \o s.ledger \o s.models,
        !.flushEnds = Append(@, Len(s.wire) + Len(s.ledger) + Len(s.models)),
        !.debt = @ - Len(s.models), !.ledger = <<>>, !.models = <<>>]

Close ==
  /\ s.debt = 0 /\ ~s.closed
  /\ s' = [s EXCEPT !.closed = TRUE]

\* Graph installation uses prerequisite checks, not the authored totals.
Declare(u, parent, total) ==
  IF (parent \in s.units) /\ (total = 0 \/ total \in s.totals)
  THEN s.units \cup {u} ELSE s.units
Dispatch(row) ==
  /\ s.received < Len(s.wire) /\ s.wire[s.received + 1] = row
  /\ s' = [s EXCEPT !.received = @ + 1,
      !.kind = @ \/ row = K,
      !.totals = IF row \in Y /\ s.kind THEN @ \cup {Total[row-1]} ELSE @,
      !.units = CASE row = QRoot -> @ \cup {0}
                  [] row = QC -> Declare(C, 0, Total[Fresh])
                  [] row = QU -> Declare(U, 0, Total[Reuse])
                  [] row = QV -> Declare(V, 0, Total[3])
                  [] row = QP(1) -> Declare(Owner[1], C, 0)
                  [] row = QP(2) -> Declare(Owner[2], 0, 0)
                  [] OTHER -> @,
      !.edges = CASE row = FU /\ U \in s.units -> @ \cup {<<U, Owner[1]>>}
                  [] row = FV /\ V \in s.units -> @ \cup {<<V, Owner[2]>>}
                  [] row = F0 /\ 0 \in s.units ->
                     @ \cup (IF Fresh = 1 THEN {<<0, Owner[1]>>}
                              ELSE {<<0, Owner[1]>>, <<0, Owner[2]>>})
                  [] OTHER -> @,
      !.bits = @ \cup {Owner[j] : j \in {p \in Ps : row = ZP(p) /\
                                          Owner[p] \in s.units /\ s.kind}}]

End ==
  /\ s.closed /\ s.received = Len(s.wire) /\ ~s.eof
  /\ s' = [s EXCEPT !.eof = TRUE]

DemandRoot ==
  /\ ~s.rootDemand
  /\ s' = [s EXCEPT !.rootDemand = TRUE]

ReadRoot ==
  /\ s.rootDemand /\ s.handles = <<>> /\ Seen(R0) /\ Seen(RC)
  /\ ToSet(Total) \subseteq s.totals
  /\ s' = [s EXCEPT !.handles = [i \in Slots |-> Resolve(Recipe[i])]]

Demand ==
  /\ s.handles # <<>> /\ ~s.demand
  /\ s' = [s EXCEPT !.demand = TRUE]

Reached(i) ==
  LET u == CaptureUnit(i)
      children == IF u = C /\ Owner[1] \in s.units THEN {Owner[1]} ELSE {}
  IN IF u \in s.units /\ Total[i] \in s.totals
     THEN children \cup {e[2] : e \in {a \in s.edges : a[1] = u}}
     ELSE {}

CanServe(h) ==
  (\E j \in Ps: h = Owner[j] /\ Seen(RP(j))) \/ (h \in ToSet(Total) /\ s.eof)

Serve ==
  /\ s.demand /\ s.result = ""
  /\ LET h == s.handles[s.slot]
     IN /\ CanServe(h)
        /\ s' = [s EXCEPT !.result = IF h \in ToSet(Owner) THEN "$🍐"
                   ELSE IF \E i \in 1..3: Total[i] = h /\ Reached(i) \cap s.bits # {}
                        THEN "true" ELSE "false"]

Progress == (\E j \in Ps: Settle(j) \/ Ping(j)) \/ RootBatch \/ RetryBatch \/ Pipe \/ Flush
            \/ Close \/ End \/ DemandRoot \/ ReadRoot \/ Demand \/ Serve
            \/ (\E row \in 1..19: Dispatch(row))
Done == s.eof /\ s.result # ""
Next == Progress \/ (Done /\ UNCHANGED s)
Fair == Init /\ [][Next]_s /\ WF_s(Progress)

\* @ref LLP 0192#b1 @invariant INV-CAPFAMILY-WIRE
Wire ==
  /\ s.created = (IF s.nextId = 1 THEN {<<0,-1,0>>} ELSE Created)
  /\ s.debt = (IF s.nextId = 1 THEN 1 ELSE 4) - CountModels(s.wire)
  /\ Len(s.wire) = Cardinality(ToSet(s.wire))
  /\ ToSet(s.wire) \cap Models = IF s.wire = <<>> THEN {} ELSE {RC,R0} \cup
                                     {RP(j): j \in {p \in Ps: RP(p) \notin ToSet(s.models)
                                                             /\ p \in ToSet(s.tried)}}
  /\ s.wire # <<>> => /\ s.piped /\ SubSeq(s.wire, 1, Len(RootLedger)) = RootLedger
                      /\ SelectSeq(s.wire, LAMBDA r: r \in Models) =
                           <<RC,R0>>
                             \o [i \in 1..(CountModels(s.wire)-2) |-> RP(s.tried[i])]
  /\ IF s.flushEnds = <<>> THEN s.wire = <<>>
      ELSE s.flushEnds[Len(s.flushEnds)] = Len(s.wire)
  /\ \A f \in DOMAIN s.flushEnds:
       LET start == IF f = 1 THEN 1 ELSE s.flushEnds[f-1] + 1
           batch == SubSeq(s.wire, start, s.flushEnds[f])
           paid == CountModels(batch)
       IN /\ paid > 0
          /\ \A i \in DOMAIN batch: (batch[i] \in Models) <=> (i > Len(batch) - paid)
  /\ s.wire # <<>> =>
       LET sent == CountModels(s.wire) - 2 IN
       SelectSeq(s.wire, LAMBDA r: r \notin Models) =
         RootLedger \o (IF sent >= 1 THEN RetryLedger(s.tried[1]) ELSE <<>>)
                    \o (IF sent = 2 THEN RetryLedger(s.tried[2]) ELSE <<>>)
  /\ \A a,b \in DOMAIN s.wire:
       (s.wire[b] = R0 /\ s.wire[a] \in ToSet(RootLedger)) \/
       (\E j \in Ps: s.wire[b] = RP(j) /\ s.wire[a] \in ToSet(RetryLedger(j)))
       => a < b
  /\ s.closed => s.debt = 0 /\ Ends
                   /\ ToSet(s.wire) = ToSet(RootLedger \o RetryLedger(1) \o RetryLedger(2)) \cup Models
  /\ s.received <= Len(s.wire)
  /\ s.eof => s.closed /\ s.received = Len(s.wire)

\* @ref LLP 0192#b1 @invariant INV-CAPFAMILY-GRAPH
Graph ==
  /\ s.kind = Seen(K)
  /\ s.totals = {Total[i]: i \in {n \in 1..3: Seen(n+1)}}
  /\ s.units = {u \in {0,C,U,V,Owner[1],Owner[2]} :
                   Seen(CASE u = 0 -> QRoot [] u = C -> QC [] u = U -> QU
                          [] u = V -> QV [] u = Owner[1] -> QP(1) [] OTHER -> QP(2))}
  /\ s.bits = {Owner[j]: j \in {p \in Ps: Seen(ZP(p))}}
  /\ \A i \in 1..3:
       Reached(i) = IF (CASE i = Fresh -> Seen(QP(1)) [] i = Reuse -> Seen(FU)
                        [] OTHER -> Seen(FV))
                    THEN {Owner[Sigma(i)]} ELSE {}
  /\ Seen(F0) => /\ <<0,Owner[1]>> \in s.edges
                  /\ (<<0,Owner[2]>> \in s.edges) = (Fresh = 2)

\* @ref LLP 0192#b1 @invariant INV-CAPFAMILY-ROLES
Roles ==
  /\ s.handles # <<>> => s.handles = Expected /\ s.rootDemand /\ Seen(R0)
  /\ s.result # "" =>
       /\ s.demand /\ s.handles = Expected
       /\ LET h == Expected[s.slot]
          IN IF h \in ToSet(Owner)
             THEN s.result = "$🍐" /\ \E j \in Ps: h = Owner[j] /\ Seen(RP(j))
             ELSE s.eof /\ \E i \in 1..3: h = Total[i] /\
                                s.result = (IF s.write[Sigma(i)] THEN "true" ELSE "false")

ReadyFor(step) ==
  /\ ~s.rootDemand => ENABLED (DemandRoot /\ step)
  /\ s.handles # <<>> /\ ~s.demand => ENABLED (Demand /\ step)
  /\ s.rootDemand /\ s.handles = <<>> /\ Seen(R0) => ENABLED (ReadRoot /\ step)
  /\ s.demand /\ s.result = "" =>
       LET h == Expected[s.slot]
       IN (ENABLED (Serve /\ step)) <=> ((\E j \in Ps: h = Owner[j] /\ Seen(RP(j))) \/
                                (h \in ToSet(Total) /\ s.eof))

\* @ref LLP 0192#b1 @invariant INV-CAPFAMILY-READY
Ready == ReadyFor(Next)

\* @ref LLP 0192#b1
Service == <>Done
====
