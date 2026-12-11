------------------------ MODULE FlightAddressableDAG ------------------------
EXTENDS Naturals, Sequences

CONSTANT Rooted
VARIABLES settled, word, recipes, piped, offered, received, closed, eof,
          demanded, observed
vars == <<settled, word, recipes, piped, offered, received, closed, eof,
          demanded, observed>>

Tasks == {1, 2}
Rows == {0} \cup Tasks
Slots == 1..4
Demands == {0} \cup Slots
Role(s) == IF s <= 2 THEN 1 ELSE 2
Handles == [s \in Slots |-> Role(s)]
Local == <<0, 1>>
RootShared == <<0, 3>>
Site(r, i) == <<r, i>>
Empty == <<>>
First == IF Len(word) >= 2 THEN word[2] ELSE 0
Home == IF Rooted THEN RootShared ELSE Site(First, 1)
Out(n) == {word[i] : i \in 1..n}
Visible == Out(received)

Init ==
  /\ settled = {} /\ word = <<>>
  /\ recipes = [r \in Rows |-> Empty]
  /\ piped = FALSE /\ offered = 0 /\ received = 0 /\ closed = FALSE /\ eof = FALSE
  /\ demanded = {} /\ observed = [s \in Demands |-> Empty]

Settle(r) ==
  /\ r \notin settled /\ settled' = settled \cup {r}
  /\ UNCHANGED <<word, recipes, piped, offered, received, closed, eof, demanded, observed>>

PublishRoot ==
  /\ word = <<>> /\ word' = <<0>>
  /\ recipes' = [recipes EXCEPT ![0] =
       [handles |-> Handles, nodes |-> IF Rooted THEN <<Local, Local, RootShared>>
                                                      ELSE <<Local, Local>>]]
  /\ UNCHANGED <<settled, piped, offered, received, closed, eof, demanded, observed>>

PublishResult(r) ==
  /\ Len(word) > 0 /\ r \in settled \ Out(Len(word))
  /\ LET target == IF ~Rooted /\ Len(word) = 1 THEN Site(r, 1) ELSE Home
     IN recipes' = [recipes EXCEPT ![r] = <<target, target>>]
  /\ word' = Append(word, r)
  /\ UNCHANGED <<settled, piped, offered, received, closed, eof, demanded, observed>>

Pipe ==
  /\ ~piped /\ piped' = TRUE
  /\ UNCHANGED <<settled, word, recipes, offered, received, closed, eof, demanded, observed>>

Offer ==
  /\ piped /\ offered < Len(word) /\ offered' = Len(word)
  /\ UNCHANGED <<settled, word, recipes, piped, received, closed, eof, demanded, observed>>

Receive(n) ==
  /\ n \in (received + 1)..offered /\ received' = n
  /\ UNCHANGED <<settled, word, recipes, piped, offered, closed, eof, demanded, observed>>

Close ==
  /\ ~closed /\ offered = 3 /\ closed' = TRUE
  /\ UNCHANGED <<settled, word, recipes, piped, offered, received, eof, demanded, observed>>

EOF ==
  /\ closed /\ ~eof /\ received = 3 /\ eof' = TRUE
  /\ UNCHANGED <<settled, word, recipes, piped, offered, received, closed, demanded, observed>>

Demand(s) ==
  /\ s \notin demanded /\ (s = 0 \/ observed[0] # Empty)
  /\ demanded' = demanded \cup {s}
  /\ UNCHANGED <<settled, word, recipes, piped, offered, received, closed, eof, observed>>

\* A self-address is an inline allocation, not a reference cycle.
InlineAt(a) ==
  /\ a[1] \in Visible
  /\ LET slots == IF a[1] = 0 THEN recipes[0].nodes ELSE recipes[a[1]]
     IN /\ a[2] \in DOMAIN slots
        /\ slots[a[2]] = a

Grant(s) ==
  /\ s \in demanded /\ observed[s] = Empty
  /\ IF s = 0
     THEN /\ 0 \in Visible /\ \A a \in {recipes[0].nodes[i] : i \in DOMAIN recipes[0].nodes} : InlineAt(a)
          /\ observed' = [observed EXCEPT ![0] = recipes[0]]
     ELSE LET r == observed[0].handles[s]
          IN /\ r \in Visible /\ \A i \in 1..2 : InlineAt(recipes[r][i])
             /\ observed' = [observed EXCEPT ![s] = [owner |-> r, items |-> recipes[r]]]
  /\ UNCHANGED <<settled, word, recipes, piped, offered, received, closed, eof, demanded>>

Next ==
  \/ PublishRoot \/ Pipe \/ Offer \/ Close \/ EOF
  \/ \E r \in Tasks : Settle(r) \/ PublishResult(r)
  \/ \E n \in 1..3 : Receive(n)
  \/ \E s \in Demands : Demand(s) \/ Grant(s)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

Granted == {s \in Demands : observed[s] # Empty}

\* @ref LLP 0210#b1 @invariant INV-ADDRESSABLE-FIFO
FIFO ==
  /\ received <= offered /\ offered <= Len(word)
  /\ (offered > 0 => piped)
  /\ \A i \in 1..Len(word) : IF i = 1 THEN word[i] = 0
                            ELSE word[i] \in settled \ Out(i - 1)
  /\ (closed => offered = 3)
  /\ (eof => closed /\ received = 3)

\* @ref LLP 0210#b2 @invariant INV-ADDRESSABLE-ROLES
Roles ==
  /\ Granted \subseteq demanded
  /\ (0 \in Granted => /\ 0 \in Visible /\ observed[0].handles = Handles)
  /\ \A s \in Granted \cap Slots :
       /\ 0 \in Granted /\ Role(s) \in Visible /\ observed[s].owner = Role(s)

\* @ref LLP 0210#b2 @invariant INV-ADDRESSABLE-IDENTITY
Identity ==
  /\ (0 \in Granted =>
        observed[0].nodes = (IF Rooted THEN <<Local, Local, RootShared>> ELSE <<Local, Local>>))
  /\ \A s \in Granted \cap Slots : observed[s].items = <<Home, Home>>

\* @ref LLP 0210#b3
Complete == <>(eof /\ Granted = Demands)
=============================================================================
