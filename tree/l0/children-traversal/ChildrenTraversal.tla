---- MODULE ChildrenTraversal ----
EXTENDS ChildrenContract
CONSTANTS Budget, Inputs
VARIABLES remaining, selected, visits, output, only
vars == <<remaining, selected, visits, output, only>>

Fragment == Leaf("fragment", "group", "f")
Element == Leaf("element", "item", "k")
Empty == Leaf("null", "", "")
Text == Leaf("text", "x", "")
InputsByName ==
  [ nested |-> Collection(<<Fragment, Collection(<<Leaf("boolean", "", ""), Element>>), Text>>),
    single |-> Element, empty |-> Empty, wrapped |-> Collection(<<Element>>)]
VisitsByName ==
  [ nested |-> <<Entry("fragment", "group", <<"f">>), Entry("null", "", <<1, 0>>),
                 Entry("element", "item", <<1, "k">>), Entry("text", "x", <<2>>)>> ,
    single |-> <<Entry("element", "item", <<"k">>)>>,
    empty |-> <<>>,
    wrapped |-> <<Entry("element", "item", <<"k">>)>>]
OutputByName ==
  [ nested |-> <<Entry("fragment", "group", <<"f">>), Entry("element", "item", <<1, "k">>),
                 Entry("text", "x", <<2>>)>> ,
    single |-> VisitsByName.single, empty |-> <<>>, wrapped |-> VisitsByName.wrapped]

Init == remaining = Budget /\ selected = "none" /\ visits = <<>> /\ output = <<>> /\ only = FALSE
Probe(name) ==
  /\ selected' = name
  /\ visits' = Visit(InputsByName[name])
  /\ output' = ToArray(InputsByName[name])
  /\ only' = Only(InputsByName[name])
Next == /\ remaining > 0 /\ remaining' = remaining - 1
        /\ \E name \in Inputs : Probe(name)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0315#b1
OrderedVisits == selected # "none" => visits = VisitsByName[selected]

\* @ref LLP 0315#b2
FilteredWithPaths == selected # "none" => output = OutputByName[selected]

\* @ref LLP 0315#b3
SingleElement == selected # "none" => only = (selected = "single")
====
