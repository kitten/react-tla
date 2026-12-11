-------------------------- MODULE FlightDensePromise --------------------------
EXTENDS Naturals, Sequences

CONSTANT Fault
VARIABLE s

Slots == {1, 2}
Root(roles) == [owner |-> 0, roles |-> roles, text |-> "none"]
Result(text) == [owner |-> 1, roles |-> <<>>, text |-> text]
Word == <<Root(<<1, 1>>), Result("pear")>>
Offset(n) == CASE n = 0 -> 0 [] n = 1 -> 16 [] OTHER -> 27
Rows(n) == IF n < 16 THEN 0 ELSE IF n < 27 THEN 1 ELSE 2

Init ==
  s = [settled |-> FALSE, pinged |-> FALSE, attached |-> FALSE,
       nextId |-> 1, debt |-> 1, refs |-> <<>>, declarations |-> <<>>,
       published |-> <<>>, offered |-> 0, ended |-> FALSE,
       bytes |-> 0, cell |-> "absent", value |-> "none", eof |-> FALSE,
       rootDemand |-> FALSE, roles |-> <<>>, issued |-> {},
       results |-> [i \in Slots |-> "none"]]

Settle ==
  /\ ~s.settled
  /\ s' = [s EXCEPT !.settled = TRUE]

Attach ==
  /\ ~s.attached
  /\ s' = [s EXCEPT !.attached = TRUE]

PublishRoot ==
  /\ Len(s.published) = 0
  /\ s' = [s EXCEPT !.published = <<Root(IF Fault = "wrong-role" THEN <<2, 2>> ELSE <<1, 1>>)>>,
              !.nextId = 2,
              !.refs = IF Fault = "omit-edge" THEN <<>> ELSE << <<0, 1>> >>,
              !.declarations = IF Fault \in {"edge-debt", "declare-edge"} THEN <<0>> ELSE <<>>,
              !.debt = IF Fault \in {"edge-debt", "add-debt"} THEN 3 ELSE 2]

Ping ==
  /\ s.settled /\ Len(s.published) = 1 /\ ~s.pinged
  /\ s' = [s EXCEPT !.pinged = TRUE]

PublishResult ==
  /\ s.pinged /\ Len(s.published) = 1
  /\ s' = [s EXCEPT !.published = Append(@, Result(IF Fault = "wrong-result" THEN "wrong" ELSE "pear"))]

Offer ==
  /\ s.attached /\ s.offered < Len(s.published)
  /\ s' = [s EXCEPT !.offered = Len(s.published), !.debt = @ - (Len(s.published) - s.offered)]

End ==
  /\ (IF Fault = "early-end" THEN s.offered = 1 ELSE s.offered = 2 /\ s.debt = 0)
  /\ ~s.ended
  /\ s' = [s EXCEPT !.ended = TRUE]

Receive ==
  \E n \in (s.bytes + 1)..Offset(s.offered):
    s' = [s EXCEPT !.bytes = n,
                   !.cell = IF Rows(s.bytes) < 2 /\ Rows(n) = 2 THEN "recipe" ELSE @]

EOF ==
  /\ s.ended /\ s.bytes = Offset(2) /\ ~s.eof
  /\ s' = [s EXCEPT !.eof = TRUE,
                 !.cell = IF Fault = "drop-on-eof" /\ @ = "recipe" THEN "absent" ELSE @]

DemandRoot ==
  /\ ~s.rootDemand
  /\ s' = [s EXCEPT !.rootDemand = TRUE]

ExposeRoot ==
  /\ s.rootDemand /\ Rows(s.bytes) >= 1 /\ s.roles = <<>>
  /\ LET roles == s.published[1].roles
     IN s' = [s EXCEPT !.roles = IF Fault = "copy-handle" THEN <<roles[1], 2>> ELSE roles,
                       !.cell = IF @ = "absent" THEN "pending" ELSE @]

Demand(i) ==
  /\ s.roles # <<>> /\ i \notin s.issued
  /\ s' = [s EXCEPT !.issued = @ \cup {i}]

DemandSlot == \E i \in Slots: Demand(i)

Initialize ==
  /\ s.issued # {} /\ s.cell = "recipe"
  /\ s' = [s EXCEPT !.cell = "value", !.value = s.published[2].text]

NotifyOne(i) ==
  /\ i \in s.issued /\ s.cell = "value" /\ s.results[i] = "none"
  /\ s' = [s EXCEPT !.results[i] = s.value]

Notify == \E i \in Slots: NotifyOne(i)

Internal == Settle \/ Attach \/ PublishRoot \/ Ping \/ PublishResult \/ Offer \/ End \/
            Receive \/ EOF \/ DemandRoot \/ ExposeRoot \/ Initialize \/ Notify
Next == Internal \/ DemandSlot
Safety == Init /\ [][Next]_s

(* @ref LLP 0188#b1
   @invariant INV-DENSEPROMISELEDGER *)
Ledger ==
  /\ s.nextId = (IF Len(s.published) = 0 THEN 1 ELSE 2)
  /\ s.debt + s.offered = s.nextId

(* @ref LLP 0188#b1
   @invariant INV-DENSEPROMISEEDGE *)
BufferedEdge ==
  s.refs = (IF Len(s.published) = 0 THEN <<>> ELSE << <<0, 1>> >>)

(* @ref LLP 0188#b1
   @invariant INV-DENSEPROMISEUNDECLARED *)
Undeclared == s.declarations = <<>>

(* @ref LLP 0188#b1
   @invariant INV-DENSEPROMISEFIFO *)
Fifo ==
  /\ s.published = SubSeq(Word, 1, Len(s.published))
  /\ Len(s.published) <= 2
  /\ s.offered <= Len(s.published)
  /\ s.bytes <= Offset(s.offered)
  /\ s.ended => (s.attached /\ s.offered = 2 /\ s.debt = 0)
  /\ s.eof => (s.ended /\ Rows(s.bytes) = 2)

(* @ref LLP 0188#b1
   @invariant INV-DENSEPROMISEALIAS *)
Alias == s.roles = <<>> \/ (Len(s.roles) = 2 /\ s.roles[1] = s.roles[2])

(* @ref LLP 0188#b1
   @invariant INV-DENSEPROMISEOBSERVATION *)
Observation ==
  /\ s.roles # <<>> => (s.roles = Word[1].roles /\ s.rootDemand /\ Rows(s.bytes) >= 1)
  /\ s.cell = (CASE Rows(s.bytes) = 2 -> IF s.value = "none" THEN "recipe" ELSE "value"
                    [] s.roles # <<>> -> "pending"
                    [] OTHER -> "absent")
  /\ s.cell = "value" => (s.value = "pear" /\ s.issued # {})
  /\ \A i \in Slots: s.results[i] # "none" =>
       (i \in s.issued /\ s.roles[i] = Word[2].owner /\ s.results[i] = Word[2].text)

\* Every nonstuttering step advances some component permanently, with no
\* infinite internal activity. Weak fairness of their disjunction suffices.
Owed == Internal \/ (IF Fault = "unowed" THEN Demand(1) ELSE DemandSlot)
Fair == Safety /\ WF_s(Owed)

\* @ref LLP 0188#b1
Complete == <>(s.eof /\ s.roles = Word[1].roles /\ \A i \in Slots: s.results[i] = Word[2].text)
=============================================================================
