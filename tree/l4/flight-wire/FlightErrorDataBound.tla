----------------------- MODULE FlightErrorDataBound -----------------------
EXTENDS Naturals, Sequences, FiniteSets
CONSTANT Fault
VARIABLES p, fifo, piped, pos, installed, eof, demanded, published, read
vars == <<p, fifo, piped, pos, installed, eof, demanded, published, read>>

Profiles == <<>> \* replaced by the standalone checker
P == Profiles[p]
Total == 2 * Len(P.rows)
Frontier(s, n) == SubSeq(s, 1, n \div 2)
Ready == P.required \subseteq {installed[i] : i \in 1..Len(installed)}

Init ==
  /\ p \in 1..Len(Profiles)
  /\ fifo = <<>> /\ piped = FALSE /\ pos = 0 /\ installed = <<>> /\ eof = FALSE
  /\ demanded = {} /\ published = <<>> /\ read = {}

Offer ==
  /\ fifo = <<>>
  /\ fifo' = IF Fault = "reverse" THEN [i \in 1..Len(P.rows) |-> P.rows[Len(P.rows) + 1 - i]] ELSE P.rows
  /\ UNCHANGED <<p, piped, pos, installed, eof, demanded, published, read>>

Pipe ==
  /\ ~piped /\ piped' = TRUE
  /\ UNCHANGED <<p, fifo, pos, installed, eof, demanded, published, read>>

Receive(n) ==
  /\ piped /\ fifo # <<>> /\ pos' = n /\ installed' = Frontier(fifo, n)
  /\ UNCHANGED <<p, fifo, piped, eof, demanded, published, read>>

End ==
  /\ ~eof /\ pos = Total /\ eof' = TRUE
  /\ UNCHANGED <<p, fifo, piped, pos, installed, demanded, published, read>>

Demand(r) ==
  /\ r \notin demanded /\ demanded' = demanded \cup {r}
  /\ UNCHANGED <<p, fifo, piped, pos, installed, eof, published, read>>

Publish ==
  /\ demanded # {} /\ published = <<>>
  /\ (Ready \/ (Fault = "early" /\ pos = Total - 1))
  /\ published' = IF Fault = "rebuild" THEN [i \in 1..Len(P.recipe) |-> i] ELSE P.recipe
  /\ UNCHANGED <<p, fifo, piped, pos, installed, eof, demanded, read>>

Observe(r) ==
  /\ r \in demanded \ read /\ published # <<>>
  /\ ~(Fault = "starve" /\ eof)
  /\ read' = read \cup {r}
  /\ UNCHANGED <<p, fifo, piped, pos, installed, eof, demanded, published>>

Next == Offer \/ Pipe \/ End \/ Publish
        \/ (\E n \in (pos + 1)..Total : Receive(n))
        \/ (\E r \in 1..2 : Demand(r) \/ Observe(r))
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0246#b1
Inventory ==
  /\ fifo \in {<<>>, P.rows}
  /\ installed = Frontier(P.rows, pos)
  /\ (pos > 0 => piped /\ fifo # <<>>)
  /\ (eof => pos = Total)

\* @ref LLP 0246#b2
Publication ==
  /\ published # <<>> => Ready /\ demanded # {} /\ published = P.expected
  /\ read \subseteq demanded
  /\ read # {} => published # <<>>

\* @ref LLP 0246#b3
Completes == <>(eof /\ read = {1, 2})
=============================================================================
