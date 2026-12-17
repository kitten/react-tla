---- MODULE DOMForms ----
EXTENDS Naturals, Sequences

VARIABLES scenario, dev, phase, calls, resets, errors, reads, value, warnings, pending, amount, method
dom == <<value, warnings, pending, amount, method>>
vars == <<scenario, dev, phase, calls, resets, errors, reads, dom>>
Host == scenario \in {"action", "passive", "nullIdle"}
Submit == scenario = "submit"
Idle == <<FALSE, "-", "-">>
status == <<pending, amount, method>>

Init ==
  /\ dev \in BOOLEAN
  /\ scenario \in {"action", "passive", "nullIdle", "submit", "outside", "transition"}
  /\ phase = "init" /\ calls = 0 /\ resets = 0 /\ errors = 0 /\ reads = <<>>
  /\ value = "7" /\ warnings = 0 /\ pending = FALSE /\ amount = "-" /\ method = "-"

Mount ==
  /\ phase = "init" /\ phase' = "mounted"
  /\ reads' = IF Host THEN <<FALSE>> ELSE <<>>
  /\ UNCHANGED <<calls, resets, errors, dom>>

Request ==
  /\ phase = "mounted" /\ ~Host /\ ~Submit /\ phase' = "request"
  /\ warnings' = IF dev /\ scenario = "outside" THEN 1 ELSE 0
  /\ UNCHANGED <<calls, resets, errors, reads, value, status>>

SubmitForm ==
  /\ phase = "mounted" /\ Submit /\ phase' = "pending"
  /\ calls' = calls + 1 /\ pending' = TRUE /\ amount' = value /\ method' = "get"
  /\ UNCHANGED <<resets, errors, reads, value, warnings>>

CommitReset ==
  /\ ~Host /\ phase \in {"request", "pending"} /\ phase' = "settled"
  /\ resets' = resets + 1 /\ value' = "3"
  /\ pending' = FALSE /\ amount' = "-" /\ method' = "-"
  /\ UNCHANGED <<calls, errors, reads, warnings>>

Start ==
  /\ Host /\ phase = "mounted" /\ phase' = "start"
  /\ calls' = IF scenario = "action" THEN 1 ELSE 0
  /\ UNCHANGED <<resets, errors, reads, dom>>

Publish ==
  /\ Host /\ phase = "start" /\ phase' = "pending"
  /\ reads' = Append(reads, TRUE)
  /\ UNCHANGED <<calls, resets, errors, dom>>

Finish ==
  /\ Host /\ phase = "pending" /\ phase' = "settled"
  /\ reads' = IF scenario = "nullIdle" THEN reads ELSE Append(reads, FALSE)
  /\ errors' = IF scenario = "nullIdle" THEN 1 ELSE 0
  /\ resets' = calls
  /\ UNCHANGED <<calls, dom>>

Next ==
  /\ UNCHANGED <<scenario, dev>>
  /\ (Mount \/ Request \/ SubmitForm \/ CommitReset \/ Start \/ Publish \/ Finish)
Spec == Init /\ [][Next]_vars

ResetCommit ==
  /\ resets = (IF phase = "settled" THEN 1 ELSE 0)
  /\ value = (IF phase = "settled" THEN "3" ELSE "7")

\* @ref LLP 0408#b1
FormReset ==
  scenario \in {"outside", "transition"} =>
    /\ ResetCommit /\ calls = 0 /\ status = Idle
    /\ warnings = (IF dev /\ scenario = "outside" /\ phase \in {"request", "settled"}
                   THEN 1 ELSE 0)

\* @ref LLP 0408#b2
FormStatus ==
  Submit =>
    /\ ResetCommit /\ calls = (IF phase \in {"pending", "settled"} THEN 1 ELSE 0)
    /\ status = (IF phase = "pending" THEN <<TRUE, "7", "get">> ELSE Idle)

\* @ref LLP 0408#b3
HostTransition ==
  Host /\ phase # "init" =>
    /\ calls = (IF scenario = "action" /\ phase # "mounted" THEN 1 ELSE 0)
    /\ resets = (IF scenario = "action" /\ phase = "settled" THEN 1 ELSE 0)
    /\ errors = (IF phase = "settled" /\ scenario = "nullIdle" THEN 1 ELSE 0)
    /\ reads = (CASE phase \in {"mounted", "start"} -> <<FALSE>>
                  [] OTHER -> IF phase = "pending" \/ scenario = "nullIdle"
                              THEN <<FALSE, TRUE>> ELSE <<FALSE, TRUE, FALSE>>)
====
