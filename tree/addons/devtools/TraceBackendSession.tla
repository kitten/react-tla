---- MODULE TraceBackendSession ----
EXTENDS Naturals, Sequences
CONSTANT Session
VARIABLE cursor
Start == cursor = 0
Next == cursor < Len(Session.reads) /\ cursor' = cursor + 1

\* Keep each LLP 0328 session check a state predicate. Even a mismatch in
\* constant data must violate its named invariant at a reachable cursor.
Reading == cursor \in 0..Len(Session.reads)

\* @ref LLP 0328#b8
Connection ==
  /\ Reading
  /\ Session.batches = << << <<1,1>>, <<1,4>> >>, << <<1,7>> >> >>
  /\ Session.forwarded = 0
  /\ Session.oldMessages = 0

\* The old ID 5 and the new ID 8 resolve to the surviving component.
\* This records a counterexample to isolation by ID after reconnect.
ExpectedReads ==
  << <<2,"one">>, <<5,"two">>, <<2,"changed">>, <<5,"two">>,
     <<2,"not-found">>, <<5,"after">>, <<5,"after">>, <<8,"after">>, <<8,"stale">> >>

\* @ref LLP 0328#b9
Inspections ==
  /\ Reading
  /\ Len(Session.reads) = Len(ExpectedReads)
  /\ (cursor > 0 => Session.reads[cursor] = ExpectedReads[cursor])

\* @ref LLP 0328#b10
Recording ==
  /\ Reading
  /\ Session.statuses = <<TRUE, FALSE, TRUE, FALSE>>
  /\ Session.profiles = << << <<1,1>> >>, << <<4,1>> >> >>
====
