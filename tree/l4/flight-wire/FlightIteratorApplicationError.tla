---- MODULE FlightIteratorApplicationError ----
EXTENDS Integers, Sequences

CONSTANT Reserved
VARIABLE s

First == <<"fulfilled", FALSE, "first">>
Second == <<"fulfilled", FALSE, "second">>
Done == <<"fulfilled", TRUE, "undefined">>
Reason == "ordered-terminal-application-error"
Reject(reason) == <<"rejected", reason>>
TailValue == "independent tail"
CallCount == IF Reserved THEN 5 ELSE 4

Init ==
  s = [calls |-> 0, items |-> 0, error |-> FALSE, frontier |-> 0,
       slots |-> [i \in 1..5 |-> <<>>], observed |-> <<>>,
       tail |-> "", eof |-> FALSE]

Call ==
  LET i == s.calls + 1 IN
  /\ CASE i = 1 -> TRUE
       [] i = 2 -> Len(s.observed) = 1
       [] Reserved /\ i \in {3, 4} -> ~s.error
       [] OTHER -> s.eof /\ Len(s.observed) = i - 1
  /\ i <= CallCount
  /\ s' = [s EXCEPT !.calls = i,
            !.slots[i] = IF s.error /\ i > s.frontier THEN Done ELSE @]

ReceiveItem ==
  LET i == s.items + 1 IN
  /\ i <= 2 /\ i <= s.calls
  /\ s' = [s EXCEPT !.items = i,
            !.slots[i] = IF i = 1 THEN First ELSE Second]

ReceiveError ==
  /\ s.items = 2 /\ ~s.error
  /\ IF Reserved THEN s.calls = 4 ELSE Len(s.observed) = 2
  /\ LET frontier == IF s.calls > 3 THEN s.calls ELSE 3 IN
     s' = [s EXCEPT !.error = TRUE, !.frontier = frontier,
           !.slots = [i \in 1..5 |->
             IF i \in 3..frontier THEN Reject(Reason) ELSE s.slots[i]]]

Observe ==
  LET i == Len(s.observed) + 1 IN
  /\ i <= s.calls /\ s.slots[i] # <<>>
  /\ (Reserved /\ i = 2) => s.calls >= 4
  /\ s' = [s EXCEPT !.observed = Append(@, s.slots[i])]

FulfillTail ==
  /\ s.tail = ""
  /\ IF Reserved THEN Len(s.observed) = 4 ELSE Len(s.observed) = 2
  /\ s' = [s EXCEPT !.tail = TailValue]

End ==
  /\ s.error /\ s.tail = TailValue /\ ~s.eof
  /\ s' = [s EXCEPT !.eof = TRUE]

Next == Call \/ ReceiveItem \/ ReceiveError \/ Observe \/ FulfillTail \/ End
Spec == Init /\ [][Next]_s /\ WF_s(Next)

\* @ref LLP 0284#b1 @invariant INV-ITERATORERRORFRONTIER
FrontierAtError ==
  IF s.error THEN s.frontier = (IF Reserved THEN 4 ELSE 3)
  ELSE s.frontier = 0

\* @ref LLP 0284#b2 @invariant INV-ITERATORERRORRETENTION
RetainedSlots ==
  /\ s.slots[1] = (IF s.items >= 1 THEN First ELSE <<>>)
  /\ s.slots[2] = (IF s.items >= 2 THEN Second ELSE <<>>)
  /\ s.error =>
       \A i \in 3..s.frontier : s.slots[i] = Reject(Reason)

\* The expected vectors are explicit and independent of slot assignment and frontier.
ReservedVector ==
  <<<<"fulfilled", FALSE, "first">>, <<"fulfilled", FALSE, "second">>,
    <<"rejected", "ordered-terminal-application-error">>,
    <<"rejected", "ordered-terminal-application-error">>,
    <<"fulfilled", TRUE, "undefined">>>>

UnreservedVector ==
  <<<<"fulfilled", FALSE, "first">>, <<"fulfilled", FALSE, "second">>,
    <<"rejected", "ordered-terminal-application-error">>,
    <<"fulfilled", TRUE, "undefined">>>>

\* @ref LLP 0284#b3 @invariant INV-ITERATORERRORRESERVEDVECTOR
ReservedCalls ==
  /\ Len(s.observed) <= 5
  /\ s.observed = SubSeq(ReservedVector, 1, Len(s.observed))
  /\ s.eof => Len(s.observed) >= 4

\* @ref LLP 0284#b3 @invariant INV-ITERATORERRORUNRESERVEDVECTOR
UnreservedCalls ==
  /\ Len(s.observed) <= 4
  /\ s.observed = SubSeq(UnreservedVector, 1, Len(s.observed))
  /\ ~s.eof => s.calls <= 2

\* @ref LLP 0284#b4
SilentEnd == [][~s.eof /\ s.eof' =>
  (s.error /\ s.tail = TailValue /\ s' = [s EXCEPT !.eof = TRUE])]_s

\* @ref LLP 0284#b5
Complete == <>(s.eof /\ s.tail = TailValue /\ Len(s.observed) = (IF Reserved THEN 5 ELSE 4))
====
