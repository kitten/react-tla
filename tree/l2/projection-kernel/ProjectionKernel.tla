---- MODULE ProjectionKernel ----
EXTENDS Naturals
CONSTANT Width
ASSUME Width \in Nat /\ Width > 0
Ports == 1..Width
Tokens == {1, 2}
Empty == [i \in Ports |-> 0]

\* One selected occurrence. A private turn has one owner. Staging
\* freezes that owner's input and result. A read consumes an observation
\* but cannot change the observed cell at the cut. See LLP 0480.
VARIABLES members, writers, cell, cursor, intent, receipt, closed
vars == <<members, writers, cell, cursor, intent, receipt, closed>>

Init ==
  /\ members \in SUBSET Ports
  /\ writers \in SUBSET members
  /\ cell = [i \in Ports |-> 1]
  /\ cursor = Empty
  /\ intent = Empty
  /\ receipt = Empty
  /\ closed = FALSE

Private(i, v) ==
  /\ intent[i] = 0
  /\ cell' = [cell EXCEPT ![i] = v]
  /\ cursor' = [cursor EXCEPT ![i] = 1 - @]
  /\ UNCHANGED <<members, writers, intent, receipt, closed>>

Stage(i, v) ==
  /\ i \in members
  /\ intent[i] = 0
  /\ i \in writers \/ v = cell[i]
  /\ intent' = [intent EXCEPT ![i] = v]
  /\ UNCHANGED <<members, writers, cell, cursor, receipt, closed>>

Ready == members # {} /\ \A i \in members : intent[i] # 0
Publish ==
  /\ Ready
  /\ ~closed
  /\ closed' = TRUE
  /\ cell' = [i \in Ports |-> IF i \in writers THEN intent[i] ELSE cell[i]]
  /\ cursor' = [i \in Ports |-> IF i \in members THEN 1 - cursor[i] ELSE cursor[i]]
  /\ receipt' = [i \in Ports |-> IF i \in members THEN 1 ELSE 0]
  /\ UNCHANGED <<members, writers, intent>>

Next ==
  \/ \E i \in Ports, v \in Tokens : Private(i, v) \/ Stage(i, v)
  \/ Publish

Spec == Init /\ [][Next]_vars /\ WF_vars(Publish)

\* @ref LLP 0480#b1
PrivateFrame ==
  /\ ~closed /\ intent = Empty /\ receipt = Empty /\ cursor = Empty
  /\ cell = [i \in Ports |-> 1]
  /\ [][(UNCHANGED <<intent, closed>>) =>
       /\ UNCHANGED <<members, writers, receipt>>
       /\ \E i \in Ports :
            /\ intent[i] = 0
            /\ cursor'[i] = 1 - cursor[i]
            /\ \A j \in Ports \ {i} :
                 /\ cursor'[j] = cursor[j]
                 /\ cell'[j] = cell[j]
    ]_vars

\* @ref LLP 0480#b2
SealedInput ==
  [][intent' # intent =>
       /\ UNCHANGED <<members, writers, cell, cursor, receipt, closed>>
       /\ \E i \in members :
            /\ intent[i] = 0 /\ intent'[i] \in Tokens
            /\ (i \notin writers => intent'[i] = cell[i])
            /\ \A j \in Ports \ {i} : intent'[j] = intent[j]
    ]_vars

\* @ref LLP 0480#b3
AtomicDelivery ==
  [][closed' # closed =>
       /\ ~closed /\ members # {}
       /\ UNCHANGED <<members, writers, intent>>
       /\ \A i \in Ports :
            IF i \in members
            THEN /\ intent[i] \in Tokens
                 /\ cell'[i] = intent[i]
                 /\ cursor'[i] = 1 - cursor[i]
            ELSE /\ cell'[i] = cell[i]
                 /\ cursor'[i] = cursor[i]
    ]_vars

\* @ref LLP 0480#b4
CohortTicket ==
  \A i \in Ports :
    IF closed /\ i \in members THEN receipt[i] = 1 ELSE receipt[i] = 0

\* @ref LLP 0480#b5
PublicationService == Ready ~> closed
\* @ref LLP 0480#b5
ProjectionKernelEnabled ==
  /\ \A i \in Ports :
       intent[i] = 0 =>
         /\ \A v \in Tokens : ENABLED (Private(i, v) /\ Next /\ cell'[i] = v /\ cursor'[i] = 1 - cursor[i])
         /\ i \in members =>
              \A v \in (IF i \in writers THEN Tokens ELSE {cell[i]}) :
                ENABLED (Stage(i, v) /\ Next /\ intent'[i] = v)
  /\ (Ready /\ ~closed => ENABLED (Publish /\ Next /\ closed'))

====
