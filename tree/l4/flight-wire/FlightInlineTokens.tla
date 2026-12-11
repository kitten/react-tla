-------------------------- MODULE FlightInlineTokens --------------------------
EXTENDS Naturals, Sequences, FiniteSets

CONSTANT RootBytes, ResultBytes
VARIABLES published, piped, closed, cursor, retained, eof, demanded, observed
vars == <<published, piped, closed, cursor, retained, eof, demanded, observed>>

Count == IF ResultBytes = 0 THEN 1 ELSE 2
Rows == 1..Count
Boundary(i) == IF i = 1 THEN RootBytes ELSE RootBytes + ResultBytes
Total == Boundary(Count)
Received(c) == {i \in Rows : Boundary(i) <= c}

Init ==
  /\ published = 0 /\ piped = FALSE /\ closed = FALSE
  /\ cursor = 0 /\ retained = {} /\ eof = FALSE
  /\ demanded = {} /\ observed = {}

Publish ==
  /\ published < Count
  /\ published' = published + 1
  /\ UNCHANGED <<piped, closed, cursor, retained, eof, demanded, observed>>

Pipe ==
  /\ ~piped /\ piped' = TRUE
  /\ UNCHANGED <<published, closed, cursor, retained, eof, demanded, observed>>

Close ==
  /\ piped /\ ~closed /\ published = Count
  /\ closed' = TRUE
  /\ UNCHANGED <<published, piped, cursor, retained, eof, demanded, observed>>

Receive(n) ==
  /\ piped /\ ~eof
  /\ published > 0 /\ n <= Boundary(published)
  /\ cursor' = n
  /\ retained' = retained \cup {i \in Rows : cursor < Boundary(i) /\ Boundary(i) <= n}
  /\ UNCHANGED <<published, piped, closed, eof, demanded, observed>>

End ==
  /\ closed /\ ~eof /\ cursor = Total
  /\ eof' = TRUE
  /\ UNCHANGED <<published, piped, closed, cursor, retained, demanded, observed>>

Demand(i) ==
  /\ i \notin demanded /\ (i = 1 \/ 1 \in observed)
  /\ demanded' = demanded \cup {i}
  /\ UNCHANGED <<published, piped, closed, cursor, retained, eof, observed>>

Grant(i) ==
  /\ i \in (demanded \cap retained) \ observed
  /\ observed' = observed \cup {i}
  /\ UNCHANGED <<published, piped, closed, cursor, retained, eof, demanded>>

Next ==
  \/ Publish \/ Pipe \/ Close \/ End
  \/ \E n \in (cursor+1)..Total : Receive(n)
  \/ \E i \in Rows : Demand(i) \/ Grant(i)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0189#b2 @invariant INV-INLINE-TOKEN-FIFO
FIFO ==
  /\ retained = Received(cursor)
  /\ retained \subseteq 1..published
  /\ (closed => piped /\ published = Count)
  /\ (eof => closed /\ cursor = Total)

\* @ref LLP 0189#b2 @invariant INV-INLINE-TOKEN-READY
Ready ==
  /\ observed \subseteq (demanded \cap retained)
  /\ (2 \in demanded => 1 \in observed)
  /\ (eof => retained = Rows)

\* @ref LLP 0189#b2
Completes == <>(eof /\ observed = Rows)
=============================================================================
