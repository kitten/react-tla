---- MODULE FragmentNormalization ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea, ReactChildFiber.js:1851.
EXTENDS Naturals, Sequences
CONSTANTS Budget, Cases
VARIABLES remaining, chosen, observation
vars == <<remaining, chosen, observation>>
Sibling == INSTANCE ChildReconcileContract WITH Keys <- {}, Kinds <- {}, MaxChildren <- 0
Element == [type |-> "element", key |-> "item", hasRef |-> FALSE]
Fragment(key, ref) == [type |-> "fragment", key |-> key, hasRef |-> ref, child |-> Element]
Plain == Fragment("", FALSE)
Nested == [Plain EXCEPT !.child = Plain]
Keyed == Fragment("group", FALSE)
Refed == Fragment("", TRUE)

Normalize(node) ==
  IF node.type = "fragment" /\ node.key = "" /\ ~node.hasRef
  THEN node.child
  ELSE node

Description(node) == <<node.key, node.type>>
OuterDescriptions(node) == <<Description(Normalize(node))>>
CasesByName ==
  [ transparent |-> <<Element, Plain>>,
    nested |-> <<Element, Nested>>,
    keyed |-> <<Plain, Keyed>>,
    stable |-> <<Keyed, Keyed>>,
    refed |-> <<Element, Refed>>]
ExpectedNew ==
  [ transparent |-> <<"item", "element">>,
    nested |-> <<"", "fragment">>,
    keyed |-> <<"group", "fragment">>,
    stable |-> <<"group", "fragment">>,
    refed |-> <<"", "fragment">>]

Init == remaining = Budget /\ chosen = "none" /\ Sibling!Init
Probe(name) ==
  LET pair == CasesByName[name]
      old == Sibling!Numbered(OuterDescriptions(pair[1]))
      request == OuterDescriptions(pair[2])
  IN /\ chosen' = name
     /\ Sibling!Offer(Sibling!Example(old, request))
Next == /\ remaining > 0 /\ remaining' = remaining - 1
        /\ \E name \in Cases : Probe(name)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0316#b1
OuterShape == chosen # "none" => observation.requested = <<ExpectedNew[chosen]>>

\* @ref LLP 0316#b2
Continuity == chosen # "none" =>
  (observation.visible[1][2] = observation.before[1][2]) = (chosen \in {"transparent", "stable"})
====
