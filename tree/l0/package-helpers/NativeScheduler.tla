---- MODULE NativeScheduler ----
EXTENDS Naturals, Sequences
VARIABLES bound, step, priorities, current, calls, unsupported
vars == <<bound,step,priorities,current,calls,unsupported>>
Init ==
  /\ bound \in BOOLEAN /\ step = 0 /\ priorities = <<>>
  /\ current = 0 /\ calls = <<>> /\ unsupported = 0
Next ==
  /\ step < 2 /\ step' = step + 1
  /\ LET offset == IF bound THEN 10 ELSE 0
     IN /\ priorities' = <<offset+1,offset+2,offset+3,offset+4,offset+5>>
        /\ current' = offset + 3
  /\ calls' = IF step = 1 THEN <<"run">> ELSE <<>>
  /\ unsupported' = IF step = 1 THEN 4 ELSE 0
  /\ UNCHANGED bound
Spec == Init /\ [][Next]_vars

\* @ref LLP 0430#b2
NativeBinding ==
  /\ (ENABLED Next) = (step < 2)
  /\ ~ENABLED (Next /\ (step' # step + 1 \/ bound' # bound))
  /\ priorities = (IF step = 0 THEN <<>> ELSE
       IF bound THEN <<11,12,13,14,15>> ELSE <<1,2,3,4,5>>)
  /\ current = (IF step = 0 THEN 0 ELSE priorities[3])
  /\ calls = (IF step = 2 THEN <<"run">> ELSE <<>>)
  /\ unsupported = (IF step = 2 THEN 4 ELSE 0)
====
