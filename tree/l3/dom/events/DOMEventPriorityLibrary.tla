---- MODULE DOMEventPriorityLibrary ----
VARIABLES kind, request
Priority == INSTANCE DOMEventPriorityContract
Expected == [click |-> "sync", input |-> "sync", mousemove |-> "continuous", load |-> "default"]
Init == kind \in DOMAIN Expected /\ request = "none"
Next == request = "none" /\ request' = Priority!UpdateClass(kind,"none") /\ UNCHANGED kind
Spec == Init /\ [][Next]_<<kind,request>>

\* @ref LLP 0309#b1
IsolatedRequest ==
  /\ Priority!Classify(kind) = Expected[kind]
  /\ IF request = "none" THEN ENABLED Next ELSE request = Expected[kind]
====
