---- MODULE PrivateEntries ----
EXTENDS Naturals, Sequences

CONSTANT Experimental
VARIABLES scenario, step, output
vars == <<scenario, step, output>>
Reverse == {"backwards-visible", "backwards-collapsed", "backwards-hidden"}
Lists == Reverse \cup {"forwards", "forwards-visible", "forwards-collapsed",
                      "forwards-hidden", "together", "independent", "unstable_legacy-backwards-visible"}
Init ==
  /\ scenario \in (IF Experimental THEN Lists \cup {"legacy", "scope", "marker", "public"}
                    ELSE {"public", "independent"})
  /\ step = 0 /\ output = <<>>

Hidden ==
  /\ scenario = "legacy" /\ step < 6
  /\ output' = CASE step = 0 -> <<"", "absent">>
                 [] step = 1 -> <<"hidden", "">>
                 [] step = 5 -> <<"unstable-defer-without-hiding", "">>
                 [] OTHER -> <<"visible", "">>
Query ==
  /\ scenario = "scope" /\ step < 3
  /\ output' = IF step = 2 THEN <<TRUE>>
                ELSE <<IF step = 0 THEN "ab" ELSE "b", IF step = 0 THEN "a" ELSE "b",
                       TRUE, FALSE, TRUE, TRUE, "outer,sibling">>
Reveal ==
  /\ scenario \in Lists /\ step < 2
  /\ output' = <<IF step = 1 THEN IF scenario \in Reverse THEN "cba" ELSE "abc"
                ELSE CASE scenario = "forwards-visible" -> "aBC"
                       [] scenario = "backwards-visible" -> "CBa"
                       [] scenario = "forwards-collapsed" -> "aB"
                       [] scenario = "backwards-collapsed" -> "Ba"
                       [] scenario = "independent" -> "aBc"
                       [] scenario = "together" -> "ABC"
                       [] scenario = "unstable_legacy-backwards-visible" -> "ABc"
                       [] OTHER -> "a">>
Trace ==
  /\ scenario = "marker" /\ step < 3
  /\ output' = CASE step = 0 -> <<"onTransitionStart", "travel">>
                 [] step = 1 -> <<"onMarkerComplete", "travel", "mark", TRUE>>
                 [] OTHER -> <<"onTransitionComplete", "travel", TRUE, 3, "trace">>
Public ==
  /\ scenario = "public" /\ step = 0
  /\ output' = <<FALSE, FALSE, FALSE, Experimental>>

Next ==
  /\ UNCHANGED scenario /\ step' = step + 1
  /\ Hidden \/ Query \/ Reveal \/ Trace \/ Public
Spec == Init /\ [][Next]_vars

PrivateSlot(k) == scenario = "public" /\ step = 1 => ~output[k]

\* @ref LLP 0432#b1
LegacyVisibility ==
  /\ PrivateSlot(1)
  /\ scenario = "legacy" /\ step > 0 =>
      /\ IF step = 1 THEN output = <<"", "absent">> ELSE output[2] = ""
      /\ (step = 2 => output[1] = "hidden")
      /\ (step \in 3..5 => output[1] = "visible")
      /\ (step = 6 => output[1] = "unstable-defer-without-hiding")

\* @ref LLP 0432#b2
ScopeQueries ==
  /\ PrivateSlot(2)
  /\ scenario = "scope" /\ step > 0 =>
      IF step = 3 THEN output = <<TRUE>>
      ELSE /\ output[1] = (IF step = 1 THEN "ab" ELSE "b")
           /\ output[2] = (IF step = 1 THEN "a" ELSE "b")
           /\ SubSeq(output,3,7) = <<TRUE,FALSE,TRUE,TRUE,"outer,sibling">>

\* @ref LLP 0432#b3
RevealOrder ==
  /\ (scenario = "public" /\ step = 1 => output[4] = Experimental)
  /\ scenario \in Lists /\ step > 0 =>
       IF step = 2 THEN output = (IF scenario \in Reverse THEN <<"cba">> ELSE <<"abc">>)
       ELSE CASE scenario \in {"forwards","forwards-hidden","backwards-hidden"} -> output = <<"a">>
              [] scenario = "forwards-visible" -> output = <<"aBC">>
              [] scenario = "backwards-visible" -> output = <<"CBa">>
              [] scenario = "forwards-collapsed" -> output = <<"aB">>
              [] scenario = "backwards-collapsed" -> output = <<"Ba">>
              [] scenario = "together" -> output = <<"ABC">>
              [] scenario = "independent" -> output = <<"aBc">>
              [] OTHER -> output = <<"ABc">>

\* @ref LLP 0432#b4
MarkerCallbacks ==
  /\ PrivateSlot(3)
  /\ scenario = "marker" /\ step > 0 =>
       /\ output[2] = "travel"
       /\ (step = 1 => output[1] = "onTransitionStart")
       /\ (step = 2 => output = <<"onMarkerComplete","travel","mark",TRUE>>)
       /\ (step = 3 => output = <<"onTransitionComplete","travel",TRUE,3,"trace">>)
====
