---- MODULE MockControls ----
EXTENDS Naturals, Sequences
VARIABLES step, log, time, pending
vars == <<step,log,time,pending>>
Init == step = 0 /\ log = <<>> /\ time = 0 /\ pending = FALSE
Next ==
  /\ step < 6 /\ step' = step + 1
  /\ log' = CASE step = 0 -> <<"one">>
              [] step = 1 -> <<"paint">>
              [] step = 3 -> <<"expired">>
              [] step = 4 -> <<"two">>
              [] OTHER -> <<>>
  /\ time' = IF step \in {3,4} THEN 8 ELSE 0
  /\ pending' = (step < 4)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0430#b3
FlushControls ==
  /\ (ENABLED Next) = (step < 6)
  /\ ~ENABLED (Next /\ step' # step + 1)
  /\ log = (<<<<>>,<<"one">>,<<"paint">>,<<>>,<<"expired">>,<<"two">>,<<>>>>)[step + 1]
  /\ time = (<<0,0,0,0,8,8,0>>)[step + 1]
  /\ pending = (step \in 1..4)
====
