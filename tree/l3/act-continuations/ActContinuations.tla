---- MODULE ActContinuations ----
EXTENDS Naturals, Sequences
CONSTANT Development
VARIABLES scenario, step, output, depth
vars == <<scenario, step, output, depth>>
Paired == {"nested", "overlap"}
Init ==
  /\ scenario \in (IF Development THEN Paired \cup {"public","reject","resume","late","warnings"}
                    ELSE {"public"})
  /\ step = 0 /\ output = <<>>
  /\ depth = (IF scenario \in Paired THEN 2 ELSE 0)

Pop ==
  /\ scenario \in Paired /\ step < 2
  /\ LET first == (step = 0) = (scenario = "overlap")
         saved == IF first THEN 0 ELSE 1
     IN /\ depth' = saved
        /\ output' = <<IF first THEN "first" ELSE "second",
                       IF depth = saved + 1 THEN <<>> ELSE <<"overlap">>>>
Reject ==
  /\ scenario = "reject" /\ step < 3
  /\ output' = CASE step = 0 -> <<"throw",TRUE,<<>>>>
                 [] step = 1 -> <<"reject",TRUE,<<>>,<<>>>>
                 [] OTHER -> <<"recovered",<<>>,<<"render","effect">>>>
Missed ==
  /\ scenario = "warnings" /\ step < 2
  /\ output' = <<IF step = 0 THEN <<"async">> ELSE <<>>, "done">>
Suspend ==
  /\ scenario \in {"resume","late"} /\ step < 3
  /\ output' = IF step = 2 THEN <<<<"read","read","ready","effect">>,<<>>,"done">>
                ELSE <<<<"read">>,IF step = 1 /\ scenario = "late" THEN <<"suspend">> ELSE <<>>>>
Public ==
  /\ scenario = "public" /\ step = 0
  /\ output' = <<Development>>
Next ==
  /\ UNCHANGED scenario /\ step' = step + 1
  /\ Pop \/ (UNCHANGED depth /\ (Reject \/ Missed \/ Suspend \/ Public))
Spec == Init /\ [][Next]_vars

\* @ref LLP 0435#b1
ScopeOrder ==
  scenario \in Paired /\ step > 0 =>
    IF scenario = "nested"
    THEN /\ output = (IF step = 1 THEN <<"second",<<>>>> ELSE <<"first",<<>>>>)
         /\ depth = 2 - step
    ELSE /\ output = (IF step = 1 THEN <<"first",<<"overlap">>>> ELSE <<"second",<<"overlap">>>>)
         /\ depth = step - 1

\* @ref LLP 0435#b2
RejectionDrain ==
  scenario = "reject" /\ step > 0 =>
    output = << <<"throw",TRUE,<<>>>>, <<"reject",TRUE,<<>>,<<>>>>,
                <<"recovered",<<>>,<<"render","effect">>>> >>[step]

\* @ref LLP 0435#b3
AwaitDiagnostic ==
  /\ (scenario = "public" /\ step = 1 => output[1] = Development)
  /\ (scenario = "warnings" /\ step > 0 =>
       output = (IF step = 1 THEN <<<<"async">>,"done">> ELSE <<<<>>,"done">>))

\* @ref LLP 0435#b4
SuspendedQueue ==
  scenario \in {"resume","late"} /\ step > 0 =>
    /\ (step < 3 => output[1] = <<"read">>)
    /\ (step = 3 => output[1] = <<"read","read","ready","effect">> /\ output[3] = "done")
    /\ output[2] = (IF scenario = "late" /\ step = 2 THEN <<"suspend">> ELSE <<>>)
====
