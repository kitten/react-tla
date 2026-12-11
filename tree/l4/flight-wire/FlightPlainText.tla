--------------------------- MODULE FlightPlainText ---------------------------
EXTENDS Naturals, FiniteSets

CONSTANT HandleBytes, DefBytes, TextBytes
VARIABLES sent, piped, closed, cursor, retained, eof, demanded, observed
vars == <<sent, piped, closed, cursor, retained, eof, demanded, observed>>

HasHandle == HandleBytes > 0
HasDef == DefBytes > 0
Roles == {"text"} \cup (IF HasHandle THEN {"handle"} ELSE {})
Rows == Roles \cup (IF HasDef THEN {"def"} ELSE {})
EndOf(row) ==
  CASE row = "handle" -> HandleBytes
    [] row = "def" -> HandleBytes + DefBytes
    [] OTHER -> HandleBytes + DefBytes + TextBytes
Complete(n) == {row \in Rows : EndOf(row) <= n}
Total == EndOf("text")

Init ==
  /\ sent = {} /\ piped = FALSE /\ closed = FALSE
  /\ cursor = 0 /\ retained = {} /\ eof = FALSE
  /\ demanded = {} /\ observed = {}

Publish(row) ==
  /\ row \notin sent
  /\ \A prev \in Rows : EndOf(prev) < EndOf(row) => prev \in sent
  /\ sent' = sent \cup {row}
  /\ UNCHANGED <<piped, closed, cursor, retained, eof, demanded, observed>>

Pipe ==
  /\ ~piped /\ piped' = TRUE
  /\ UNCHANGED <<sent, closed, cursor, retained, eof, demanded, observed>>

Close ==
  /\ piped /\ ~closed /\ sent = Rows
  /\ closed' = TRUE
  /\ UNCHANGED <<sent, piped, cursor, retained, eof, demanded, observed>>

Receive(n) ==
  /\ piped /\ ~eof
  /\ \E row \in sent : n <= EndOf(row)
  /\ cursor' = n
  /\ retained' = retained \cup {row \in Rows : cursor < EndOf(row) /\ EndOf(row) <= n}
  /\ UNCHANGED <<sent, piped, closed, eof, demanded, observed>>

End ==
  /\ closed /\ ~eof /\ cursor = Total
  /\ eof' = TRUE
  /\ UNCHANGED <<sent, piped, closed, cursor, retained, demanded, observed>>

Demand(role) ==
  /\ role \notin demanded
  /\ (role = "handle" \/ ~HasHandle \/ "handle" \in observed)
  /\ demanded' = demanded \cup {role}
  /\ UNCHANGED <<sent, piped, closed, cursor, retained, eof, observed>>

Grant(role) ==
  /\ role \in demanded \ observed /\ role \in retained
  /\ observed' = observed \cup {role}
  /\ UNCHANGED <<sent, piped, closed, cursor, retained, eof, demanded>>

Next ==
  \/ \E row \in Rows : Publish(row)
  \/ Pipe \/ Close \/ End
  \/ \E n \in (cursor+1)..Total : Receive(n)
  \/ \E role \in Roles : Demand(role) \/ Grant(role)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0199#b2 @invariant INV-PLAIN-TEXT-FIFO
FIFO ==
  /\ \A row \in sent : Complete(EndOf(row)) \subseteq sent
  /\ retained = Complete(cursor)
  /\ retained \subseteq sent
  /\ (closed => piped /\ sent = Rows)
  /\ (eof => closed /\ retained = Rows)

\* @ref LLP 0199#b2 @invariant INV-PLAIN-TEXT-OWNED
Owned ==
  /\ observed \subseteq (Roles \cap demanded \cap retained)
  /\ (HasHandle /\ "text" \in demanded => "handle" \in observed)
  /\ (HasDef /\ "text" \in observed => "def" \in retained)

\* @ref LLP 0199#b2
Completes == <>(eof /\ observed = Roles)
=============================================================================
