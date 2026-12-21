---- MODULE TestUtils ----
EXTENDS Naturals, Sequences
VARIABLES phase, result
vars == <<phase, result>>
Init == phase = "start" /\ result = <<>>
Events(enabled) ==
  [log |-> (IF enabled THEN <<"pointerdown">> ELSE <<>>) \o <<"mousedown">> \o
           (IF enabled THEN <<"pointerup">> ELSE <<>>) \o <<"mouseup", "click-1", "Enter", "click-0">>]
Retry(id) == [ids |-> <<id, id>>, value |-> "done", restored |-> TRUE]
Step(kind, value) == phase = "start" /\ phase' = kind /\ result' = value
Next ==
  \/ Step("pointer", Events(TRUE))
  \/ Step("fallback", Events(FALSE))
  \/ Step("tasks", [order |-> <<"microtask", "task">>, text |-> "after", drained |-> <<>>])
  \/ Step("resolve", Retry(1))
  \/ Step("reject", Retry(2))
Spec == Init /\ [][Next]_vars

\* @ref LLP 0427#b1
EventSequence ==
  /\ (phase = "start" => \A tag \in {"pointer", "fallback"} : ENABLED (Next /\ phase' = tag))
  /\ phase = "pointer" => result.log =
       <<"pointerdown", "mousedown", "pointerup", "mouseup", "click-1", "Enter", "click-0">>
  /\ phase = "fallback" => result.log =
       <<"mousedown", "mouseup", "click-1", "Enter", "click-0">>

\* @ref LLP 0427#b2
TaskAssertions ==
  /\ (phase = "start" => ENABLED (Next /\ phase' = "tasks"))
  /\ phase = "tasks" =>
       result.order = <<"microtask", "task">> /\ result.text = "after" /\ result.drained = <<>>

\* @ref LLP 0427#b3
SuspenseRetry ==
  /\ (phase = "start" => \A tag \in {"resolve", "reject"} : ENABLED (Next /\ phase' = tag))
  /\ phase \in {"resolve", "reject"} =>
       /\ result.value = "done" /\ result.restored
       /\ result.ids = IF phase = "resolve" THEN <<1, 1>> ELSE <<2, 2>>
====
