---- MODULE ProfilerCommit ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea, ReactFiberCommitEffects.js:933-1036.
EXTENDS Naturals, Sequences
CONSTANTS Budget, Modes, Durations
VARIABLES left, enabled, cost, start, clock, log, screen, ticket, window, events, painted
Cycle == INSTANCE RenderCommitContract
cycleVars == <<screen, ticket, window, events, painted>>
vars == <<left, enabled, cost, start, clock, log, cycleVars>>

Init ==
  /\ Cycle!Init
  /\ left = Budget /\ enabled = FALSE /\ cost = 0 /\ start = 0 /\ clock = 0 /\ log = <<>>

Prepare(profile, duration) ==
  /\ duration \in Nat
  /\ Cycle!Begin([id |-> screen.id + 1, values |-> <<duration>>])
  /\ enabled' = profile /\ cost' = duration /\ start' = clock /\ clock' = clock + duration
  /\ log' = <<>>

Mutation ==
  /\ Cycle!Mutation(<<>>)
  /\ UNCHANGED <<left, enabled, cost, start, clock, log>>

Phase == IF screen.id = 1 THEN "mount" ELSE "update"
Notification(name) == <<name, Phase, start, clock, cost>>
Layout ==
  /\ Cycle!Layout(<<>>, TRUE)
  /\ log' = IF enabled THEN <<Notification("render"), Notification("commit")>> ELSE <<>>
  /\ UNCHANGED <<left, enabled, cost, start, clock>>

Passive ==
  /\ Cycle!Passive(<<Cycle!Event(1, 1, "passive-setup")>>)
  /\ log' = log \o IF enabled
      THEN <<Notification("effect"), Notification("post")>>
      ELSE <<Notification("effect")>>
  /\ UNCHANGED <<left, enabled, cost, start, clock>>

Next ==
  \/ /\ left > 0 /\ left' = left - 1
     /\ \E mode \in Modes, duration \in Durations : Prepare(mode, duration)
  \/ Mutation \/ Layout \/ Passive
Spec == Init /\ [][Next]_vars

\* @ref LLP 0321#b1
PublicationEnabled ==
  /\ (window = "idle" /\ left > 0 =>
       \A mode \in Modes, duration \in Durations :
         ENABLED (Next /\ window' = "mutation" /\ enabled' = mode /\ cost' = duration))
  /\ (window = "mutation" => ENABLED (Next /\ window' = "layout" /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (Next /\ window' \in {"idle", "passive"}))
  /\ (window = "passive" => ENABLED (Next /\ window' = "idle"))

\* @ref LLP 0321#b1
CallbackOrder ==
  /\ events = (IF screen.id > 0 /\ window \in {"idle", "mutation"}
               THEN <<[node |-> 1, slot |-> 1, kind |-> "passive-setup"]>> ELSE <<>>)
  /\ (window \in {"mutation", "layout"} => log = <<>>)
  /\ (window = "passive" => [i \in DOMAIN log |-> log[i][1]] =
       (IF enabled THEN <<"render", "commit">> ELSE <<>>))
  /\ (window = "idle" /\ screen.id > 0 => [i \in DOMAIN log |-> log[i][1]] =
       (IF enabled THEN <<"render", "commit", "effect", "post">> ELSE <<"effect">>))

\* @ref LLP 0321#b2
PhaseAndTiming ==
  /\ cost \in Nat /\ clock = start + cost
  /\ \A i \in DOMAIN log :
       /\ Len(log[i]) = 5
       /\ log[i][2] = (IF screen.id > 1 THEN "update" ELSE "mount")
       /\ log[i][3] = start /\ log[i][4] = clock /\ log[i][5] = cost
====
