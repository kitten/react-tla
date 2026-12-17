---- MODULE HydrationEntry ----
EXTENDS Naturals, Sequences

\* The host logs the Scheduler priority during instance hydration,
\* followed by the root callback or boundary commit. These are not lanes.
VARIABLES method, target, priority, phase, events
vars == <<method, target, priority, phase, events>>
Continuous == "attemptContinuousHydration"
Current == "attemptHydrationAtCurrentPriority"
Sync == "attemptSynchronousHydration"
Boundary == target \in {"suspense", "activity"}
Init ==
  /\ method \in {"baseline", Continuous, Current, Sync}
  /\ target \in {"root", "host", "suspense", "activity"}
  /\ priority \in (IF method = Current THEN {"Discrete", "Continuous", "Default", "Idle"}
                   ELSE {"Discrete"})
  /\ phase = "ready"
  /\ events = (CASE target = "root" -> <<>>
                 [] Boundary -> <<"root">>
                 [] OTHER -> <<3, "root">>)

Finish ==
  CASE target = "host" -> "ready"
    [] method = Sync -> "returned"
    [] Boundary /\ method = Current /\ priority = "Discrete" -> "microtask"
    [] OTHER -> "drained"
Level ==
  CASE ~Boundary -> 3
    [] method = "baseline" -> 5
    [] method = Current /\ priority = "Continuous" -> 2
    [] method = Current /\ priority = "Idle" -> 5
    [] OTHER -> 3
Next ==
  /\ phase # "drained"
  /\ phase' = (CASE phase = "ready" -> "returned"
                  [] phase = "returned" -> "microtask"
                  [] OTHER -> "drained")
  /\ events' = IF phase' = Finish THEN <<Level, IF Boundary THEN "boundary" ELSE "root">> ELSE <<>>
  /\ UNCHANGED <<method, target, priority>>
Spec == Init /\ [][Next]_vars

At(p, log) == events = (IF phase = p THEN log ELSE <<>>)
Untouched ==
  IF target = "host" THEN At("ready", <<3, "root">>) ELSE At("drained", <<3, "root">>)

\* @ref LLP 0414#b1
ContinuousCall ==
  phase # "ready" /\ method \in {"baseline", Continuous} =>
    IF Boundary THEN At("drained", <<IF method = Continuous THEN 3 ELSE 5, "boundary">>)
    ELSE Untouched

\* @ref LLP 0414#b2
CurrentCall ==
  phase # "ready" /\ method = Current =>
    IF ~Boundary THEN Untouched
    ELSE CASE priority = "Discrete" -> At("microtask", <<3, "boundary">>)
           [] priority = "Continuous" -> At("drained", <<2, "boundary">>)
           [] priority = "Default" -> At("drained", <<3, "boundary">>)
           [] priority = "Idle" -> At("drained", <<5, "boundary">>)

\* @ref LLP 0414#b3
SynchronousCall ==
  /\ phase = "ready" =>
       events = (IF Boundary THEN <<"root">> ELSE IF target = "root" THEN <<>> ELSE <<3, "root">>)
  /\ phase # "ready" /\ method = Sync =>
       CASE target = "host" -> events = <<>>
         [] target = "root" -> At("returned", <<3, "root">>)
         [] OTHER -> At("returned", <<3, "boundary">>)
====
