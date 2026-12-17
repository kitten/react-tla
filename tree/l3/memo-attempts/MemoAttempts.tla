---- MODULE MemoAttempts ----
EXTENDS Naturals, Sequences
CONSTANT Development
VARIABLES scenario, step, output
vars == <<scenario, step, output>>
Lists == {"grow","shrink","change","add","drop"}
Init ==
  /\ scenario \in Lists \cup {"strict","discard","restore","refresh","compare"}
  /\ step = 0 /\ output = <<>>
Pair(same, count, selected) == <<same, same, count, selected>>
Warning ==
  CASE ~Development \/ scenario = "drop" -> <<>>
    [] scenario = "add" -> <<"presence-useMemo","presence-useCallback">>
    [] OTHER -> <<"size-useMemo","size-useCallback">>

Dependencies ==
  /\ scenario \in Lists /\ step = 0
  /\ LET equalPrefix == scenario \in {"grow","shrink"}
         n == IF equalPrefix THEN 1 ELSE 2
     IN output' = Pair(equalPrefix, n, n) \o <<Warning>>
Strict ==
  /\ scenario = "strict" /\ step < 3
  /\ LET copies == IF Development THEN 2 ELSE 1
         count == IF step = 2 THEN copies * 2 ELSE copies
         selected == IF step = 2 THEN copies + 1 ELSE 1
     IN output' = Pair(step < 2, count, selected) \o <<copies * (step+1), TRUE, TRUE>>
Attempt ==
  /\ scenario \in {"discard","restore"}
  /\ step < (IF scenario = "discard" THEN 2 ELSE 3)
  /\ LET committed == IF scenario = "discard" THEN step ELSE IF step = 2 THEN 2 ELSE 1
         selected == IF step = 1 THEN 2 ELSE 1
         calls == IF step = 0 THEN 1 ELSE 2
     IN output' = Pair(selected = 1, calls, selected) \o <<committed>>
Refresh ==
  /\ scenario = "refresh" /\ step = 0
  /\ LET count == IF Development THEN 2 ELSE 1
     IN output' = Pair(~Development, count, count) \o
                    <<2, IF Development THEN "after" ELSE "before", "before">>
Compare ==
  /\ scenario = "compare" /\ step < 5
  /\ output' = CASE step = 0 -> <<"a0">>
                 [] step = 1 -> <<"a>skip">>
                 [] step = 2 -> <<"a>ref","ref0">>
                 [] step = 3 -> <<"ref>change","change0">>
                 [] OTHER -> <<"change1">>
Next ==
  /\ UNCHANGED scenario /\ step' = step + 1
  /\ Dependencies \/ Strict \/ Attempt \/ Refresh \/ Compare
Spec == Init /\ [][Next]_vars

\* @ref LLP 0434#b1
DependencyChanges ==
  scenario \in Lists /\ step = 1 =>
    /\ SubSeq(output,1,4) = (IF scenario \in {"change","add","drop"}
                             THEN <<FALSE,FALSE,2,2>> ELSE <<TRUE,TRUE,1,1>>)
    /\ output[5] = (IF Development /\ scenario # "drop"
          THEN IF scenario = "add" THEN <<"presence-useMemo","presence-useCallback">>
                ELSE <<"size-useMemo","size-useCallback">>
          ELSE <<>>)

\* @ref LLP 0434#b2
StrictReplay ==
  scenario = "strict" /\ step > 0 =>
    /\ output[1] = (step # 3) /\ output[2] = output[1]
    /\ output[6] /\ output[7]
    /\ output[5] = (IF Development THEN step * 2 ELSE step)
    /\ SubSeq(output,3,4) = (IF Development THEN IF step < 3 THEN <<2,1>> ELSE <<4,3>>
                              ELSE IF step < 3 THEN <<1,1>> ELSE <<2,2>>)

\* @ref LLP 0434#b3
AttemptLifetime ==
  scenario \in {"discard","restore"} /\ step > 0 =>
    CASE step = 1 -> output = <<TRUE,TRUE,1,1,IF scenario = "restore" THEN 1 ELSE 0>>
      [] step = 2 -> output = <<FALSE,FALSE,2,2,1>>
      [] OTHER -> output = <<TRUE,TRUE,2,1,2>>

\* @ref LLP 0434#b4
HotRefresh ==
  scenario = "refresh" /\ step = 1 =>
    output = (IF Development THEN <<FALSE,FALSE,2,2,2,"after","before">>
              ELSE <<TRUE,TRUE,1,1,2,"before","before">>)

\* @ref LLP 0434#b5
ComparatorEffects ==
  scenario = "compare" /\ step > 0 =>
    output = << <<"a0">>, <<"a>skip">>, <<"a>ref","ref0">>,
                <<"ref>change","change0">>, <<"change1">> >>[step]
====
