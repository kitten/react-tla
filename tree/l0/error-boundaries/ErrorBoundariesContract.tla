---- MODULE ErrorBoundariesContract ----
EXTENDS Sequences, Integers
CONSTANTS MaxDepth, Values
VARIABLE observation

\* Paths are nearest first. "handles" shows a fallback, "throws" fails
\* while showing one, and "plain" does not handle errors.
\* A search for the next capture site supplies "handles" for all
\* eligible positions. For a commit throw, mask deleted ancestors as
\* "plain" to preserve the original position numbers. @ref LLP 0477#b1
RECURSIVE Handler(_)
Handler(path) ==
  IF Len(path) = 0 THEN 0
  ELSE IF Head(path) = "handles" THEN 1
  ELSE LET outer == Handler(Tail(path)) IN IF outer = 0 THEN 0 ELSE outer + 1

Event(kind, args) == [kind |-> kind, args |-> args]
Fault(e) == IF e.kind = "fault" THEN
  LET handler == Handler(e.args[1]) IN
    /\ e.args[2] = IF handler = 0 THEN <<<<"empty", 0>>>> ELSE <<<<"fallback", handler>>>>
    /\ e.args[3] = IF handler = 0 THEN <<"uncaught", 0>> ELSE <<"caught", handler>>
  ELSE TRUE
Recovery(e) == IF e.kind = "recovered" THEN
  /\ e.args[2] = <<<<"child", e.args[1]>>>>
  /\ e.args[3] = <<"recoverable", 0>>
  ELSE TRUE
Reset(e) == IF e.kind = "reset" THEN
  LET fresh == e.args[1]
      before == e.args[2]
  IN /\ before[1] = "fallback"
     /\ e.args[4] = IF fresh THEN <<"child", e.args[3]>> ELSE before
     /\ e.args[5] = <<>>
  ELSE TRUE

Allows(e) ==
  /\ e.kind \in {"fault", "recovered", "reset"}
  /\ Fault(e) /\ Recovery(e) /\ Reset(e)
Offer(e) == Allows(e) /\ observation' = e

\* Only the explorer uses these bounds and sample values.
Init == observation = Event("fault", <<<<>>, <<<<"empty", 0>>>>, <<"uncaught", 0>>>>)
Paths == UNION {[1..n -> {"handles", "throws", "plain"}] : n \in 0..MaxDepth}
Outputs == {<<"empty", 0>>} \cup {<<"fallback", i>> : i \in 1..MaxDepth}
Reports == {<<"caught", i>> : i \in 1..MaxDepth} \cup {<<"uncaught", 0>>, <<"recoverable", 0>>, <<>>}
Next ==
  \/ \E path \in Paths, out \in Outputs, report \in Reports:
      Offer(Event("fault", <<path, <<out>>, report>>))
  \/ \E v \in Values: \E out \in Outputs \cup {<<"child", v>>, <<"child", v + 1>>}, report \in Reports:
      Offer(Event("recovered", <<v, <<out>>, report>>))
  \/ \E fresh \in BOOLEAN, i \in 1..MaxDepth, v \in Values:
      \E out \in Outputs \cup {<<"child", v>>, <<"child", v + 1>>}, report \in Reports:
      Offer(Event("reset", <<fresh, <<"fallback", i>>, v, out, report>>))

\* @ref LLP 0023#b1
PublicFault == Fault(observation)
\* @ref LLP 0023#b2
PublicRecovery == Recovery(observation)
\* @ref LLP 0023#b3
PublicReset == Reset(observation)
====
