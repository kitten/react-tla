---- MODULE OrderedSequenceAdapter ----
EXTENDS OrderedSequenceView, FiniteSets

CONSTANTS MaxItems, Budget, Fault
VARIABLES n, runs
vars == <<n, runs>>
Sides == {"left", "right"}

Row == INSTANCE FlightRowReady
Sites == {"leaf", "alias", "pair", "twin"}
Graph == [r \in Sites |->
  CASE r = "alias" -> {"leaf"}
    [] r = "pair" -> {"alias", "leaf"}
    [] OTHER -> {}]
OrdinalSites == <<"pair", "alias", "twin">>
Site(i) == IF i = n+1 THEN "leaf" ELSE OrdinalSites[i]

\* Tokens carry the entire retained identity structure. A constructor
\* uses its own fresh site; a reference returns the original token.
Leaf(r) == <<"same payload", r>>
Pair(r, a, b) == <<"pair", r, a, b>>
Local(r, values) ==
  CASE r = "alias" -> values["leaf"]
    [] r = "pair" -> Pair(r, values["alias"], values["leaf"])
    [] OTHER -> Leaf(r)

\* Rank induction on Graph, expanded for this fixture. This oracle
\* neither reads the run's commit table nor calls the transition evaluator.
Normal(r) ==
  CASE r = "alias" -> <<"same payload", "leaf">>
    [] r = "pair" -> <<"pair", "pair", <<"same payload", "leaf">>,
                                       <<"same payload", "leaf">>>>
    [] OTHER -> <<"same payload", r>>
Certificate(i) == Normal(Site(i))

Init ==
  /\ n \in 0..MaxItems
  /\ runs = [side \in Sides |->
       [complete |-> {}, row |-> Row!EmptyView(Sites), seq |-> Empty]]

Step(side, s) ==
  \/ \E r \in Sites \ s.complete :
       runs' = [runs EXCEPT ![side].complete = @ \cup {r}]
  \/ \E r \in Sites :
       /\ Row!CanCommit(s.row, s.complete, Graph, r)
       /\ LET value == IF Fault = "copy" /\ r = "alias"
                       THEN Leaf(r) ELSE Local(r, s.row.value)
          IN runs' = [runs EXCEPT ![side].row = Row!Install(@, r, value)]
  \/ \E batch \in SUBSET {i \in Ordinals(n) \ s.seq.ready : Site(i) \in s.row.ready} :
       /\ batch # {}
       /\ Budget = 0 \/ Cardinality(batch) <= Budget
       /\ runs' = [runs EXCEPT ![side].seq = Grant(@, batch)]
  \/ /\ CanPublish(s.seq, n)
     /\ LET i == Owner(s.seq)
        IN runs' = [runs EXCEPT ![side].seq = Record(@, i, s.row.value[Site(i)])]

Next ==
  /\ \E side \in Sides : Step(side, runs[side])
  /\ UNCHANGED n
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0102#b6 @invariant INV-SEQUENCEADAPTER
AdapterCommits ==
  \A side \in Sides :
    LET s == runs[side] IN
      \A r \in s.row.ready :
        /\ r \in s.complete
        /\ Graph[r] \subseteq s.row.ready
        /\ s.row.value[r] = Normal(r)

\* @ref LLP 0102#b6 @invariant INV-SEQUENCEADAPTER
AdapterGrants ==
  \A side \in Sides :
    LET s == runs[side] IN
      \A i \in s.seq.ready :
        /\ Site(i) \in s.row.ready
        /\ s.row.value[Site(i)] = Certificate(i)

\* @ref LLP 0102#b6 @invariant INV-SEQUENCEADAPTER
AdapterPrefix ==
  \A side \in Sides :
    LET s == runs[side] IN
      /\ Len(s.seq.log) <= n+1
      /\ \A i \in 1..Len(s.seq.log) :
           /\ i \in s.seq.ready
           /\ s.seq.log[i] = <<i, Certificate(i)>>

\* @ref LLP 0102#b7
AdapterDrains == <>(\A side \in Sides : Completed(runs[side].seq, n))
====
