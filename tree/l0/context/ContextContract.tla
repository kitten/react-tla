---- MODULE ContextContract ----
\* What a consumer reads. Nodes are providers, consumers, or plain ancestors.
\* The default value is 0. One publish shows one value per provider.
EXTENDS Integers

CONSTANT MaxFibers
ASSUME MaxFibers \in Nat /\ MaxFibers >= 1

Ids == 1..MaxFibers
Contexts == {"a", "b"}

VARIABLES placed, kind, ctx, above, shown, earlier, reading, revised
vars == <<placed, kind, ctx, above, shown, earlier, reading, revised>>

ParentOf(p2, p3, id) ==
  IF id = 1 THEN 0
  ELSE IF id = 2 THEN IF p2 = 1 THEN 1 ELSE 0
  ELSE IF p3 = 1 THEN 1 ELSE IF p3 = 2 THEN 2 ELSE 0

Ancestors(p2, p3, id) ==
  LET parent == ParentOf(p2, p3, id)
      grand == IF parent = 0 THEN 0 ELSE ParentOf(p2, p3, parent)
  IN (IF parent = 0 THEN {} ELSE {parent}) \cup (IF grand = 0 THEN {} ELSE {grand})

ValueOf(id, n1, n2, n3) == IF id = 1 THEN n1 ELSE IF id = 2 THEN n2 ELSE n3

ImplementedNearest(id) ==
  LET wanted == ctx[id]
      matches == {p \in above[id] : kind[p] = "provider" /\ ctx[p] = wanted}
  IN IF matches = {} THEN 0
     ELSE CHOOSE p \in matches : \A q \in matches : above[q] \subseteq above[p] \* nearest

OracleNearest(id) ==
  LET context == ctx[id]
      matches == {p \in above[id] : kind[p] = "provider" /\ ctx[p] = context}
  IN IF matches = {} THEN 0
     ELSE CHOOSE p \in matches : \A q \in matches : above[q] \subseteq above[p]

Expected(id) ==
  IF kind[id] # "consumer" THEN 0
  ELSE IF OracleNearest(id) = 0 THEN 0 ELSE shown[OracleNearest(id)]

Chosen(id, n1, n2, n3) ==
  LET found == ImplementedNearest(id)
  IN IF kind[id] # "consumer" THEN 0
     ELSE IF found = 0 THEN 0 ELSE ValueOf(found, n1, n2, n3)

Moved(id, n1, n2, n3) ==
  ImplementedNearest(id) # 0 /\ ValueOf(ImplementedNearest(id), n1, n2, n3) # shown[ImplementedNearest(id)]

Flag(id, n1, n2, n3) == kind[id] = "consumer" /\ Moved(id, n1, n2, n3)

Foreign(id) ==
  LET other == IF ctx[id] = "a" THEN "b" ELSE "a"
      matches == {p \in above[id] : kind[p] = "provider" /\ ctx[p] = other}
  IN IF matches = {} THEN 0
     ELSE CHOOSE p \in matches : \A q \in matches : above[q] \subseteq above[p]

Init ==
  /\ placed = FALSE
  /\ kind = [id \in Ids |-> "plain"]
  /\ ctx = [id \in Ids |-> "a"]
  /\ above = [id \in Ids |-> {}]
  /\ shown = [id \in Ids |-> 0]
  /\ earlier = [id \in Ids |-> 0]
  /\ reading = [id \in Ids |-> 0]
  /\ revised = [id \in Ids |-> FALSE]

Place(r1, r2, r3, c1, c2, c3, p2, p3) ==
  /\ ~placed
  /\ placed' = TRUE
  /\ kind' = [id \in Ids |-> IF id = 1 THEN r1 ELSE IF id = 2 THEN r2 ELSE r3]
  /\ ctx' = [id \in Ids |-> IF id = 1 THEN c1 ELSE IF id = 2 THEN c2 ELSE c3]
  /\ above' = [id \in Ids |-> Ancestors(p2, p3, id)]
  /\ UNCHANGED <<shown, earlier, reading, revised>>

Publish(n1, n2, n3) ==
  /\ placed
  /\ shown' = [id \in Ids |-> IF kind[id] = "provider" THEN ValueOf(id, n1, n2, n3) ELSE 0]
  /\ earlier' = shown
  /\ reading' = [id \in Ids |-> Chosen(id, n1, n2, n3)]
  /\ revised' = [id \in Ids |-> Flag(id, n1, n2, n3)]
  /\ UNCHANGED <<placed, kind, ctx, above>>

Next ==
  \/ \E r1, r2, r3 \in {"provider", "consumer", "plain"} :
       \E c1, c2, c3 \in Contexts :
         \E p2 \in 0..1, p3 \in 0..2 :
           Place(r1, r2, r3, c1, c2, c3, p2, p3)
  \/ \E n1, n2, n3 \in 0..2 : Publish(n1, n2, n3)

Spec == Init /\ [][Next]_vars

\* @ref LLP 0018#b1 @source COMMENTED
ReadsNearest == \A id \in Ids : kind[id] # "consumer" \/ reading[id] = Expected(id)

\* @ref LLP 0018#b2 @source COMMENTED
UnchangedKeepsReading ==
  \A id \in Ids :
    \/ kind[id] # "consumer"
    \/ OracleNearest(id) # 0 /\ shown[OracleNearest(id)] # earlier[OracleNearest(id)]
    \/ ~revised[id]

\* @ref LLP 0018#b2 @source COMMENTED
ChangedValueReachesConsumers ==
  \A id \in Ids :
    \/ kind[id] # "consumer"
    \/ OracleNearest(id) = 0
    \/ shown[OracleNearest(id)] = earlier[OracleNearest(id)]
    \/ reading[id] = shown[OracleNearest(id)] /\ revised[id]

\* @ref LLP 0018#b3 @source COMMENTED
ContextsDoNotInterfere ==
  \A id \in Ids :
    \/ kind[id] # "consumer"
    \/ Foreign(id) = 0
    \/ shown[Foreign(id)] = Expected(id)
    \/ reading[id] = Expected(id)

\* @ref LLP 0018#b4 @invariant INV-TEAR @source DERIVED
OneCommitOneValue ==
  \A i, j \in Ids :
    \/ kind[i] # "consumer"
    \/ kind[j] # "consumer"
    \/ OracleNearest(i) # OracleNearest(j)
    \/ reading[i] = reading[j]
====
