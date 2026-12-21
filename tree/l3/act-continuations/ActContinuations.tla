---- MODULE ActContinuations ----
EXTENDS Naturals, Sequences
CONSTANT Development
VARIABLES scenario, step, output, depth
vars == <<scenario, step, output, depth>>
Paired == {"nested", "overlap"}
Start(s, n, result, savedDepth) ==
  /\ s \in (IF Development THEN Paired \cup {"public","reject","resume","late","warnings"}
            ELSE {"public"})
  /\ n = 0 /\ result = <<>>
  /\ savedDepth = (IF s \in Paired THEN 2 ELSE 0)
Init == Start(scenario, step, output, depth)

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

\* Each scenario has a finite sequence of observations. Check availability
\* independently of the guards, including the last observation and the stop.
Pattern(s, last) ==
  /\ Start(s, 0, <<>>, IF s \in {"nested","overlap"} THEN 2 ELSE 0)
       = (Development \/ s = "public")
  /\ (scenario = s =>
       /\ Development \/ s = "public"
       /\ step \in 0..last
       /\ (step = 0 => output = <<>> /\ depth = (IF s \in {"nested","overlap"} THEN 2 ELSE 0))
       /\ (s \notin {"nested","overlap"} => depth = 0)
       /\ (ENABLED Next) = (step < last)
       /\ ~ENABLED (Next /\ (step' # step + 1 \/ scenario' # s)))

\* @ref LLP 0435#b1
ScopeOrder ==
  /\ Pattern("nested", 2) /\ Pattern("overlap", 2)
  /\ (scenario \in Paired /\ step > 0 =>
        IF scenario = "nested"
        THEN /\ output = (IF step = 1 THEN <<"second",<<>>>> ELSE <<"first",<<>>>>)
             /\ depth = 2 - step
        ELSE /\ output = (IF step = 1 THEN <<"first",<<"overlap">>>> ELSE <<"second",<<"overlap">>>>)
             /\ depth = step - 1)

\* @ref LLP 0435#b2
RejectionDrain ==
  /\ Pattern("reject", 3)
  /\ (scenario = "reject" /\ step > 0 =>
        output = << <<"throw",TRUE,<<>>>>, <<"reject",TRUE,<<>>,<<>>>>,
                    <<"recovered",<<>>,<<"render","effect">>>> >>[step])

\* @ref LLP 0435#b3
AwaitDiagnostic ==
  /\ Pattern("public", 1) /\ Pattern("warnings", 2)
  /\ scenario \in {"public","warnings","nested","overlap","late","resume","reject"}
  /\ (scenario = "public" /\ step = 1 => output = <<Development>>)
  /\ (scenario = "warnings" /\ step > 0 =>
       output = (IF step = 1 THEN <<<<"async">>,"done">> ELSE <<<<>>,"done">>))

\* @ref LLP 0435#b4
SuspendedQueue ==
  /\ Pattern("late", 3) /\ Pattern("resume", 3)
  /\ (scenario \in {"resume","late"} /\ step > 0 =>
        IF step = 3 THEN output = <<<<"read","read","ready","effect">>,<<>>,"done">>
        ELSE output = <<<<"read">>,IF scenario = "late" /\ step = 2 THEN <<"suspend">> ELSE <<>>>>)
====
