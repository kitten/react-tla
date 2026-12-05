---- MODULE FlightWireDecoder ----
EXTENDS Naturals, Sequences
CONSTANT Variant
VARIABLE s

\* Occurrence IDs, not Flight IDs. Two ranks are relevant: byte dispatch
\* order within one stream, and dependencies of initialization/effects.
Root == 1
RecordRow == 2
Outline == 3
Open == 4
First == 5
Second == 6
Close == 7
LaterRecord == 8
Ops == IF Variant = 1 THEN 1..7 ELSE 1..8
Streams == {Open}
Models == Ops \ {Open, First, Second, Close}
Items == {First, Second}
StreamOrder == [k \in Streams |-> <<Open, First, Second, Close>>]
NoValue == [kind |-> "undefined"]
Leaf == [label |-> "$pear"]
ItemArray == <<"plum", NoValue>>
Values(i) == CASE i = Root -> {Outline, Open}
               [] i = Outline -> {RecordRow}
               [] i = First -> {Outline}
               [] i = Second /\ Variant = 2 -> {LaterRecord}
               [] OTHER -> {}
StreamOf(i) == Open
Position(i) == CASE i = Open -> 1 [] i = First -> 2
                  [] i = Second -> 3 [] OTHER -> 4
Prior(i) == IF i \in Models THEN {}
  ELSE {StreamOrder[StreamOf(i)][j] : j \in 1..(Position(i)-1)}
Effects(i) == IF i \in Models THEN {} ELSE Prior(i)
Local(i, values) ==
  CASE i = RecordRow -> [detail |-> Leaf]
    [] i = LaterRecord -> [detail |-> [label |-> "plum"]]
    [] i = Outline -> values[RecordRow].detail
    [] i = Open -> [stream |-> Open]
    [] i = Root -> [fruit |-> values[Outline], items |-> values[Open]]
    [] i = First -> values[Outline]
    [] i = Second -> IF Variant = 1 THEN ItemArray
                     ELSE <<values[LaterRecord].detail.label, NoValue>>
    [] OTHER -> "done"

ExpectedItems == <<Leaf, IF Variant = 1 THEN ItemArray ELSE <<"plum", NoValue>>>>
Expected == [i \in Ops |->
  CASE i = Root -> [fruit |-> Leaf, items |-> [stream |-> Open]]
    [] i = RecordRow -> [detail |-> Leaf]
    [] i = LaterRecord -> [detail |-> [label |-> "plum"]]
    [] i = Outline -> Leaf
    [] i = Open -> [stream |-> Open]
    [] i = First -> ExpectedItems[1]
    [] i = Second -> ExpectedItems[2]
    [] OTHER -> "done"]

Init == s = [received |-> {}, wanted |-> {}, completed |-> {},
             values |-> [i \in Ops |-> "uninitialized"],
             enqueued |-> [k \in Streams |-> <<>>], ended |-> FALSE]

Receive(i) == /\ i \notin s.received /\ Prior(i) \subseteq s.received
              /\ ~s.ended
              /\ s' = [s EXCEPT !.received = @ \cup {i}]

Active(i) == i \in s.received /\
  IF i \in Models THEN i \in s.wanted ELSE Effects(i) \subseteq s.completed

Demand(i) == /\ i \in Models \ s.wanted
             /\ (i = Root \/ \E j \in Ops : Active(j) /\ i \in Values(j))
             /\ s' = [s EXCEPT !.wanted = @ \cup {i}]

Commit(i) ==
  /\ Active(i) /\ i \notin s.completed
  /\ Values(i) \subseteq s.completed
  /\ LET v == Local(i, s.values) IN
       s' = [s EXCEPT !.completed = @ \cup {i}, !.values[i] = v,
             !.enqueued = IF i \in Items
                          THEN [@ EXCEPT ![StreamOf(i)] = Append(@, v)] ELSE @]

Next == \/ \E i \in Ops : Receive(i) \/ Demand(i) \/ Commit(i)
        \/ /\ ~s.ended /\ s.received = Ops
           /\ s' = [s EXCEPT !.ended = TRUE]

Spec == Init /\ [][Next]_s
Done == s.ended /\ {Root, Close} \subseteq s.completed

\* @ref LLP 0093#b11
InitializedPaths == \A i \in s.completed :
  /\ Values(i) \subseteq s.completed
  /\ s.values[i] = Expected[i]

\* @ref LLP 0093#b11
OrderedPrefix == /\ s.enqueued[Open] = SubSeq(ExpectedItems, 1, Len(s.enqueued[Open]))
                 /\ Len(s.enqueued[Open]) <= Len(ExpectedItems)
                 /\ (Close \in s.completed => s.enqueued[Open] = ExpectedItems)

\* @ref LLP 0093#b11
NoStrandedWork == ~Done => ENABLED Next
====
