---- MODULE TestOutput ----
EXTENDS Naturals, Sequences
VARIABLES phase, result
vars == <<phase, result>>
Init == phase = "start" /\ result = <<>>
Flush(mutable) ==
  [token |-> "two", same |-> mutable, prop |-> "two",
   count |-> IF mutable THEN [hostUpdateCounter |-> 1] ELSE [hostCloneCounter |-> 1],
   reset |-> IF mutable THEN [hostUpdateCounter |-> 0] ELSE [hostCloneCounter |-> 0],
   log |-> <<"tick">>, drained |-> <<>>]
Step(kind, value) == phase = "start" /\ phase' = kind /\ result' = value
Next ==
  \/ Step("mutation", Flush(TRUE))
  \/ Step("persistent", Flush(FALSE))
  \/ Step("query", [same |-> TRUE, parent |-> TRUE, count |-> 1,
                    text |-> <<"a", "b">>, serialized |-> <<"box", "new", "a", "b">>,
                    tree |-> <<"component", "host", "a", "b">>])
  \/ Step("compare", [pass |-> TRUE, mismatch |-> FALSE, diagnostic |-> TRUE, empty |-> TRUE])
Spec == Init /\ [][Next]_vars

\* @ref LLP 0426#b1
NoopFlush ==
  /\ (phase = "start" => \A tag \in {"mutation", "persistent"} : ENABLED (Next /\ phase' = tag))
  /\ phase \in {"mutation", "persistent"} =>
       /\ result.token = "two" /\ result.prop = "two"
       /\ result.log = <<"tick">> /\ result.drained = <<>>
       /\ IF phase = "mutation"
          THEN result.same /\ result.count.hostUpdateCounter = 1 /\ result.reset.hostUpdateCounter = 0
          ELSE ~result.same /\ result.count.hostCloneCounter = 1 /\ result.reset.hostCloneCounter = 0

\* @ref LLP 0426#b2
InstanceQueries ==
  /\ (phase = "start" => ENABLED (Next /\ phase' = "query"))
  /\ phase = "query" =>
       /\ result.same /\ result.parent /\ result.count = 1
       /\ result.text = <<"a", "b">>
       /\ result.serialized = <<"box", "new", "a", "b">>
       /\ result.tree = <<"component", "host", "a", "b">>

\* @ref LLP 0426#b3
OutputMatcher ==
  /\ (phase = "start" => ENABLED (Next /\ phase' = "compare"))
  /\ phase = "compare" =>
       result.pass /\ ~result.mismatch /\ result.diagnostic /\ result.empty
====
