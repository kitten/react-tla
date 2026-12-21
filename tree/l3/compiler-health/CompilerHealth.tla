---- MODULE CompilerHealth ----
EXTENDS Naturals, Sequences
VARIABLES phase, result
vars == <<phase, result>>
Init == phase = "start" /\ result = <<>>
Report(count, project) ==
  [ok |-> count, total |-> count, strict |-> project,
   found |-> IF project THEN <<"mobx-react">> ELSE <<>>, html |-> "<span>7</span>"]
Step(kind, value) == phase = "start" /\ phase' = kind /\ result' = value
Next ==
  \/ Step("project", Report(1, TRUE))
  \/ Step("selected", Report(1, FALSE))
  \/ Step("conditional", Report(0, FALSE))
Spec == Init /\ [][Next]_vars

\* @ref LLP 0437#b1
HealthScan ==
  /\ phase \in {"start", "project", "selected", "conditional"}
  /\ IF phase = "start" THEN result = <<>> ELSE ~ENABLED Next
  /\ (phase = "start" => \A tag \in {"project", "selected", "conditional"} : ENABLED (Next /\ phase' = tag))
  /\ phase # "start" =>
       /\ result.ok = result.total /\ result.total = (IF phase = "conditional" THEN 0 ELSE 1)
       /\ result.strict = (phase = "project")
       /\ result.found = IF phase = "project" THEN <<"mobx-react">> ELSE <<>>
       /\ result.html = "<span>7</span>"
====
