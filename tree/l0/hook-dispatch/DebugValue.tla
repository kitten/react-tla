---- MODULE DebugValue ----
EXTENDS Naturals, Sequences

\* The export forwards its arguments in development. A probe dispatcher
\* records them. The ordinary mount and update dispatchers ignore them.
VARIABLES dev, site, arg, forwarded, formatted
vars == <<dev, site, arg, forwarded, formatted>>

Init ==
  /\ dev \in BOOLEAN
  /\ site = "start"
  /\ arg = <<>>
  /\ forwarded = <<>>
  /\ formatted = <<>>

Call(s, v, f) ==
  LET args == <<v, f>>
      sent == IF dev THEN args ELSE <<>>
  IN /\ site' = s
     /\ arg' = args
     /\ forwarded' = IF s = "probe" THEN sent ELSE <<>>
     /\ formatted' = <<>>
     /\ UNCHANGED dev

Next ==
  /\ site \in {"start", "mount"}
  /\ \E v \in {1, 5}, f \in BOOLEAN :
       IF site = "start" THEN Call("probe", v, f) \/ Call("mount", v, f)
       ELSE Call("update", v, f)

Spec == Init /\ [][Next]_vars

\* @ref LLP 0400#b1
Forwarding ==
  site = "probe" => forwarded = (IF dev THEN arg ELSE <<>>)

\* @ref LLP 0400#b1
NoEagerFormat == formatted = <<>>
====
