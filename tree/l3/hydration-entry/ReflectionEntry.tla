---- MODULE ReflectionEntry ----
EXTENDS Naturals, Sequences

VARIABLES main, phase, result
vars == <<main, phase, result>>
Start(build, at, value) == build \in BOOLEAN /\ at = "start" /\ value = <<>>
Init == Start(main, phase, result)

\* One keyed Fragment between before and after. A portal precedes
\* the local host, whose child is the text inside. Tail is a text sibling.
Deep == <<"portal", "local", "inside", "tail">>
Roots == SelectSeq(Deep, LAMBDA n : n # "inside")
Local == SelectSeq(Roots, LAMBDA n : n # "portal")
Current(revision) ==
  [mounted |-> TRUE, original |-> revision = 1, revision |-> revision,
   first |-> Head(Roots), skip |-> Head(Local), contains |-> TRUE, outside |-> FALSE]
Walk ==
  [shallow |-> Roots, deep |-> Deep, stop |-> SubSeq(Deep, 1, 2), parent |-> "box",
   portaled |-> <<TRUE, FALSE>>, target |-> TRUE,
   rootInfo |-> IF main THEN "root" ELSE "absent"]
Relations ==
  LET adjacent == <<"before", "after">>
  IN [siblings |-> adjacent, next |-> <<Head(Roots), adjacent[2], "none">>,
      ancestor |-> TRUE, member |-> <<TRUE, FALSE>>,
      containing |-> <<TRUE, TRUE>>,
      preceding |-> <<FALSE, TRUE>>, following |-> <<TRUE, FALSE>>]
Step(from, to, value) == phase = from /\ phase' = to /\ result' = value
Next ==
  /\ UNCHANGED main
  /\ \/ Step("start", "constants",
             [tags |-> <<0, 1>>, levels |-> <<0, 2, 8, 32, 268435456>>])
     \/ Step("constants", "mounted", Current(1))
     \/ Step("mounted", "walk", Walk)
     \/ Step("walk", "relations", Relations)
     \/ Step("relations", "updated", Current(2))
     \/ Step("updated", "removed", [detached |-> TRUE, empty |-> TRUE])
Spec == Init /\ [][Next]_vars

\* @ref LLP 0414#b4
Constants ==
  phase = "constants" =>
    /\ result.tags = <<0, 1>> /\ result.levels = <<0, 2, 8, 32, 268435456>>

\* @ref LLP 0414#b5
CurrentTree ==
  /\ (Init => main \in BOOLEAN /\ phase = "start" /\ result = <<>>)
  /\ \A build \in BOOLEAN :
       ENABLED (main' = build /\ phase' = "start" /\ result' = <<>> /\ Init')
  /\ phase \in {"start","constants","mounted","walk","relations","updated","removed"}
  /\ (phase = "start" => result = <<>>)
  /\ (ENABLED Next) = (phase # "removed")
  /\ ~ENABLED (Next /\ (main' # main \/
       phase' # (CASE phase = "start" -> "constants"
                   [] phase = "constants" -> "mounted"
                   [] phase = "mounted" -> "walk"
                   [] phase = "walk" -> "relations"
                   [] phase = "relations" -> "updated"
                   [] OTHER -> "removed")))
  /\ phase \in {"mounted", "updated"} =>
       /\ result.mounted /\ result.contains /\ ~result.outside
       /\ result.first = "portal" /\ result.skip = "local"
       /\ result.original = (phase = "mounted")
       /\ result.revision = (IF phase = "mounted" THEN 1 ELSE 2)
  /\ phase = "removed" => result.detached /\ result.empty

\* @ref LLP 0414#b6
FragmentTraversal ==
  phase = "walk" =>
    /\ result.shallow = <<"portal", "local", "tail">>
    /\ result.deep = <<"portal", "local", "inside", "tail">>
    /\ result.stop = <<"portal", "local">> /\ result.parent = "box"
    /\ result.portaled = <<TRUE, FALSE>> /\ result.target
    /\ result.rootInfo = (IF main THEN "root" ELSE "absent")

\* @ref LLP 0414#b7
FragmentOrder ==
  phase = "relations" =>
    /\ result.siblings = <<"before", "after">>
    /\ result.next = <<"portal", "after", "none">> /\ result.ancestor
    /\ result.member = <<TRUE, FALSE>> /\ result.containing = <<TRUE, TRUE>>
    /\ result.preceding = <<FALSE, TRUE>> /\ result.following = <<TRUE, FALSE>>
====
