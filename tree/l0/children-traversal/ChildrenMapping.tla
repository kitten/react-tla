---- MODULE ChildrenMapping ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea, ReactChildren.js:202-243.
EXTENDS ChildrenContract
CONSTANTS Budget, Cases
VARIABLES remaining, chosen, observed
vars == <<remaining, chosen, observed>>

Original == Leaf("element", "source", "k")
Out(key) == Leaf("element", "mapped", key)
Path(kind, source, replacement, relative) ==
  [kind |-> kind, source |-> source, replacement |-> replacement, relative |-> relative]
MappedEntry(input, originalKey, output) ==
  IF output.kind = "array" THEN
    [i \in DOMAIN ToArray(output) |->
       Path("array", input.path, "", ToArray(output)[i].path)]
  ELSE IF output.kind = "null" THEN <<>>
  ELSE <<Path("element", input.path,
              IF output.key = originalKey THEN "" ELSE output.key, <<>>)>>

Profiles ==
  [ same |-> <<Original, Out("k")>>,
    changed |-> <<Original, Out("new")>>,
    group |-> <<Collection(<<Collection(<<Original>>)>>),
                Collection(<<Out("left"), Leaf("null", "", ""), Out("right")>>)>>,
    omitted |-> <<Original, Leaf("null", "", "")>>]
Expected ==
  [ same |-> <<Path("element", <<"k">>, "", <<>>)>>,
    changed |-> <<Path("element", <<"k">>, "new", <<>>)>>,
    group |-> <<Path("array", <<0, "k">>, "", <<"left">>),
                 Path("array", <<0, "k">>, "", <<"right">>)>>,
    omitted |-> <<>>]

Init == remaining = Budget /\ chosen = "none" /\ observed = <<>>
Probe(name) ==
  LET input == Profiles[name][1]
      output == Profiles[name][2]
  IN /\ chosen' = name
     /\ observed' = MappedEntry(Visit(input)[1], Original.key, output)

Next == /\ remaining > 0 /\ remaining' = remaining - 1
        /\ \E name \in Cases : Probe(name)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0325#b1
ReplacementPaths == chosen # "none" => observed = Expected[chosen]
====
