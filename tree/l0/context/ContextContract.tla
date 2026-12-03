---- MODULE ContextContract ----
\* What a consumer reads. Nodes are providers, consumers, or plain ancestors.
\* One publish shows one value per provider.
EXTENDS Integers, FiniteSets

CONSTANTS MaxFibers, Contexts, InitialContext, Values, DefaultValue
ASSUME /\ MaxFibers \in Nat /\ MaxFibers >= 1
       /\ IsFiniteSet(Contexts) /\ InitialContext \in Contexts
       /\ IsFiniteSet(Values) /\ DefaultValue \in Values

Ids == 1..MaxFibers
Roles == {"provider", "consumer", "plain"}
NoParent == 0

VARIABLES placed, kind, ctx, above, shown, earlier, reading, revised
vars == <<placed, kind, ctx, above, shown, earlier, reading, revised>>

ParentOf(parents, id) == parents[id]

\* Each new id can link to any earlier id or have no parent.
RECURSIVE ParentMaps(_)
ParentMaps(n) ==
  IF n = 0 THEN {[id \in {} |-> NoParent]}
  ELSE UNION {{[id \in 1..n |-> IF id = n THEN p ELSE ParentOf(parents, id)]
                : p \in NoParent..(n - 1)} : parents \in ParentMaps(n - 1)}

RECURSIVE Ancestors(_, _)
Ancestors(parents, id) ==
  LET parent == ParentOf(parents, id)
  IN IF parent = NoParent THEN {} ELSE {parent} \cup Ancestors(parents, parent)

ImplementedNearest(id) ==
  LET wanted == ctx[id]
      matches == {p \in above[id] : kind[p] = "provider" /\ ctx[p] = wanted}
  IN IF matches = {} THEN NoParent
     ELSE CHOOSE p \in matches : \A q \in matches : above[q] \subseteq above[p] \* nearest

OracleNearest(id) ==
  LET context == ctx[id]
      matches == {p \in above[id] : kind[p] = "provider" /\ ctx[p] = context}
  IN IF matches = {} THEN NoParent
     ELSE CHOOSE p \in matches : \A q \in matches : above[q] \subseteq above[p]

Expected(id) ==
  IF kind[id] # "consumer" THEN DefaultValue
  ELSE IF OracleNearest(id) = NoParent THEN DefaultValue ELSE shown[OracleNearest(id)]

Chosen(id, values) ==
  LET found == ImplementedNearest(id)
  IN IF kind[id] # "consumer" THEN DefaultValue
     ELSE IF found = NoParent THEN DefaultValue ELSE values[found]

Moved(id, values) ==
  LET found == ImplementedNearest(id)
  IN found # NoParent /\ values[found] # shown[found]

Flag(id, values) == kind[id] = "consumer" /\ Moved(id, values)

ForeignProviders(id) ==
  {p \in above[id] : kind[p] = "provider" /\ ctx[p] # ctx[id]}

Init ==
  /\ placed = FALSE
  /\ kind = [id \in Ids |-> "plain"]
  /\ ctx = [id \in Ids |-> InitialContext]
  /\ above = [id \in Ids |-> {}]
  /\ shown = [id \in Ids |-> DefaultValue]
  /\ earlier = [id \in Ids |-> DefaultValue]
  /\ reading = [id \in Ids |-> DefaultValue]
  /\ revised = [id \in Ids |-> FALSE]

Place(roles, contexts, parents) ==
  /\ ~placed
  /\ placed' = TRUE
  /\ kind' = roles
  /\ ctx' = contexts
  /\ above' = [id \in Ids |-> Ancestors(parents, id)]
  /\ UNCHANGED <<shown, earlier, reading, revised>>

Publish(values) ==
  /\ placed
  /\ shown' = [id \in Ids |-> IF kind[id] = "provider" THEN values[id] ELSE DefaultValue]
  /\ earlier' = shown
  /\ reading' = [id \in Ids |-> Chosen(id, values)]
  /\ revised' = [id \in Ids |-> Flag(id, values)]
  /\ UNCHANGED <<placed, kind, ctx, above>>

Next ==
  \/ ~placed /\ \E roles \in [Ids -> Roles], contexts \in [Ids -> Contexts],
                  parents \in ParentMaps(MaxFibers) : Place(roles, contexts, parents)
  \/ placed /\ \E values \in [Ids -> Values] : Publish(values)

Spec == Init /\ [][Next]_vars

\* @ref LLP 0018#b6 @source DERIVED
PlacementCoversConfiguredIds ==
  IF DOMAIN kind # 1..MaxFibers THEN FALSE
  ELSE placed \/ (\A id \in 1..MaxFibers, role \in Roles :
    ENABLED (Next /\ placed' /\ IF id \in DOMAIN kind' THEN kind'[id] = role ELSE FALSE))

\* @ref LLP 0018#b6 @source DERIVED
PlacementCoversConfiguredParents ==
  placed \/ (\A id \in 1..MaxFibers :
    \A role \in Roles, ancestors \in SUBSET (1..(id - 1)) :
      ENABLED (Next /\ placed' /\
        IF id \in DOMAIN kind' \cap DOMAIN above'
        THEN kind'[id] = role /\ above'[id] = ancestors
        ELSE FALSE))

\* @ref LLP 0018#b6 @source DERIVED
ConfiguredProvidersCanPublish ==
  LET providers == [id \in 1..MaxFibers |-> "provider"]
      flat == [id \in 1..MaxFibers |-> {}]
  IN IF ~placed
     THEN ENABLED (Next /\ placed' /\ kind' = providers /\ above' = flat)
     ELSE kind = providers /\ above = flat =>
       \A values \in [1..MaxFibers -> Values] :
         ENABLED (Next /\ Publish(values) /\ shown' = values)

\* @ref LLP 0018#b1 @source COMMENTED
ReadsNearest == \A id \in Ids : kind[id] # "consumer" \/ reading[id] = Expected(id)

\* @ref LLP 0018#b2 @source COMMENTED
UnchangedKeepsReading ==
  \A id \in Ids :
    \/ kind[id] # "consumer"
    \/ OracleNearest(id) # NoParent /\ shown[OracleNearest(id)] # earlier[OracleNearest(id)]
    \/ ~revised[id]

\* @ref LLP 0018#b2 @source COMMENTED
ChangedValueReachesConsumers ==
  \A id \in Ids :
    \/ kind[id] # "consumer"
    \/ OracleNearest(id) = NoParent
    \/ shown[OracleNearest(id)] = earlier[OracleNearest(id)]
    \/ reading[id] = shown[OracleNearest(id)] /\ revised[id]

\* @ref LLP 0018#b3 @source COMMENTED
ContextsDoNotInterfere ==
  \A id \in Ids :
    \/ kind[id] # "consumer"
    \/ \A p \in ForeignProviders(id) : shown[p] = Expected(id) \/ reading[id] = Expected(id)

\* @ref LLP 0018#b4 @invariant INV-TEAR @source DERIVED
OneCommitOneValue ==
  \A i, j \in Ids :
    \/ kind[i] # "consumer"
    \/ kind[j] # "consumer"
    \/ OracleNearest(i) # OracleNearest(j)
    \/ reading[i] = reading[j]
====
