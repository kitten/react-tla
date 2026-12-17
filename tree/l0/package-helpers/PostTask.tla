---- MODULE PostTask ----
EXTENDS Naturals, Sequences
VARIABLES priority, yielding, step, host, delay, via, calls, aborted
vars == <<priority,yielding,step,host,delay,via,calls,aborted>>
Init ==
  /\ priority \in 1..5 /\ yielding \in BOOLEAN /\ step = 0 /\ host = ""
  /\ delay = 0 /\ via = "" /\ calls = <<>> /\ aborted = FALSE
Next ==
  /\ step < 3 /\ step' = step + 1
  /\ host' = CASE priority <= 2 -> "user-blocking"
               [] priority = 5 -> "background"
               [] OTHER -> "user-visible"
  /\ delay' = 9
  /\ via' = IF step = 0 THEN "" ELSE IF yielding THEN "yield" ELSE "post"
  /\ calls' = IF step = 0 THEN calls ELSE Append(calls,priority)
  /\ aborted' = (step = 2)
  /\ UNCHANGED <<priority,yielding>>
Spec == Init /\ [][Next]_vars

\* @ref LLP 0430#b1
PostContinuation ==
  step = 3 =>
    /\ host = (<<"user-blocking","user-blocking","user-visible","user-visible","background">>)[priority]
    /\ delay = 9 /\ calls = <<priority,priority>> /\ aborted
    /\ via = (IF yielding THEN "yield" ELSE "post")
====
