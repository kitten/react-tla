---- MODULE CompilerSnap ----
EXTENDS Naturals, Sequences
VARIABLES phase, result
vars == <<phase, result>>
Init == phase = "start" /\ result = <<>>
Step(kind, value) == phase = "start" /\ phase' = kind /\ result' = value
Next ==
  \/ Step("snapshot", [html |-> "<span>7</span>", missing |-> FALSE, equal |-> TRUE, changed |-> FALSE])
  \/ Step("controls", [wrong |-> FALSE, stale |-> FALSE, expected |-> TRUE])
Spec == Init /\ [][Next]_vars

\* @ref LLP 0439#b1
SnapshotMatch ==
  /\ phase \in {"start", "snapshot", "controls"}
  /\ IF phase = "start" THEN result = <<>> ELSE ~ENABLED Next
  /\ (phase = "start" => ENABLED (Next /\ phase' = "snapshot"))
  /\ phase = "snapshot" =>
       result.html = "<span>7</span>" /\ ~result.missing /\ result.equal /\ ~result.changed

\* @ref LLP 0439#b2
FixtureStatus ==
  /\ (phase = "start" => ENABLED (Next /\ phase' = "controls"))
  /\ phase = "controls" => ~result.wrong /\ ~result.stale /\ result.expected
====
