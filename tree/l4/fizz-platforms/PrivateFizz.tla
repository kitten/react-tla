---- MODULE PrivateFizz ----
EXTENDS Naturals, Sequences
VARIABLES action, step, done, counts, error, chunk
vars == <<action,step,done,counts,error,chunk>>

Init ==
  /\ action \in {"ok","finish","abort","throw","absent"}
  /\ step = 0 /\ done = FALSE /\ counts = <<>> /\ error = FALSE /\ chunk = ""

Absent ==
  /\ action = "absent" /\ step = 0 /\ step' = 1 /\ chunk' = "public-only"
  /\ UNCHANGED <<action,done,counts,error>>

Pull ==
  /\ action # "absent" /\ step < 6
  /\ LET n == step + 1
         pending == action \in {"finish","abort"}
         failed == (action = "throw" /\ n >= 2) \/ (action = "abort" /\ n >= 4)
         closed == failed \/ n >= 5 \/ (~pending /\ n >= 2)
     IN /\ step' = n
        /\ done' = closed
        /\ counts' = CASE n = 1 -> <<1,1,1>>
                       [] closed -> <<0,0,0>>
                       [] OTHER -> <<0,1,IF n = 4 THEN 1 ELSE 0>>
        /\ error' = failed
        /\ chunk' = CASE n = 2 -> IF pending THEN "shell" ELSE IF failed THEN "fallback" ELSE "inline"
                      [] n = 5 /\ pending -> IF failed THEN "handoff" ELSE "publish"
                      [] OTHER -> ""
  /\ UNCHANGED action

Spec == Init /\ [][Absent \/ Pull]_vars
\* @ref LLP 0422#b2
PullDrain ==
  /\ (step = 1 => IF action = "absent" THEN chunk = "public-only"
                  ELSE counts = <<1,1,1>> /\ ~done /\ ~error)
  /\ (step >= 2 /\ action \in {"ok","throw"} =>
       /\ done /\ counts = <<0,0,0>> /\ error = (action = "throw")
       /\ chunk = (IF step > 2 THEN "" ELSE IF error THEN "fallback" ELSE "inline"))
  /\ (step \in {2,3} /\ action \in {"finish","abort"} =>
       /\ ~done /\ ~error /\ counts = <<0,1,0>>
       /\ chunk = (IF step = 2 THEN "shell" ELSE ""))
  /\ (action = "finish" /\ step >= 4 =>
       /\ done = (step > 4) /\ ~error
       /\ counts = (IF done THEN <<0,0,0>> ELSE <<0,1,1>>)
       /\ chunk = (IF step = 5 THEN "publish" ELSE ""))

\* @ref LLP 0422#b3
AbortAfterShell ==
  action = "abort" /\ step >= 4 =>
    /\ done /\ error /\ counts = <<0,0,0>>
    /\ chunk = (IF step = 5 THEN "handoff" ELSE "")
====
