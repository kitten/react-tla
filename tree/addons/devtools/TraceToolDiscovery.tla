---- MODULE TraceToolDiscovery ----
EXTENDS Naturals, Sequences
CONSTANT Session
VARIABLE cursor
Start == cursor = 0
Next == cursor < Len(Session.responses) /\ cursor' = cursor + 1
Expected == <<0,1,1,0,1,0>>

\* Keep each LLP 0328 discovery check a state predicate. Even a mismatch in
\* constant data must violate its named invariant at a reachable cursor.
Discovering == cursor \in 0..Len(Session.responses)

\* @ref LLP 0328#b12
Facade ==
  /\ Discovering
  /\ Session.names = <<"createRoot()", "App", "test", "Unknown">>
  /\ Session.report = SubSeq(Session.names,1,3)
  /\ Session.labels = <<"initial","updated","retained">>
  /\ Session.forwarded = << <<"inject","extra">>, <<"commit",7,3,TRUE,"tail">>,
                             <<"post",7,"postTail">> >>
  /\ Session.mounted = <<TRUE,TRUE,TRUE>>
  /\ Session.unmounted = <<0,0,0>>

\* @ref LLP 0328#b13
Discovery ==
  /\ Discovering
  /\ Len(Session.responses) = Len(Expected)
  /\ cursor > 0 => Session.responses[cursor] = Expected[cursor]
  /\ Session.tools = 12
  /\ Session.failure = "Component not found: \"invalid\""
====
