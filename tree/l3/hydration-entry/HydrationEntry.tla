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
Call(m, t, p) ==
  /\ m \in {"baseline", Continuous, Current, Sync}
  /\ t \in {"root", "host", "suspense", "activity"}
  /\ p \in (IF m = Current THEN {"Discrete", "Continuous", "Default", "Idle"}
             ELSE {"Discrete"})
Init ==
  /\ Call(method, target, priority)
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

\* The call, target and event priority are supplied once by the host.
\* Phase-local outputs alone cannot distinguish the two marker kinds.
Lifecycle ==
  /\ Boundary = (target = "suspense" \/ target = "activity")
  /\ phase \in {"ready","returned","microtask","drained"}
  /\ (ENABLED Next) = (phase # "drained")
  /\ ~ENABLED (Next /\ (<<method',target',priority'>> # <<method,target,priority>> \/
       phase' # (CASE phase = "ready" -> "returned"
                   [] phase = "returned" -> "microtask"
                   [] OTHER -> "drained")))
Calls(m, priorities) ==
  /\ \A t \in {"root","host","suspense","activity"}, p \in priorities :
       ENABLED (method' = m /\ target' = t /\ priority' = p /\ phase' = "ready"
                /\ events' = (CASE t = "root" -> <<>> [] t = "host" -> <<3, "root">> [] OTHER -> <<"root">>)
                /\ Init')
  /\ (method = m => priority \in priorities /\ Lifecycle)

\* @ref LLP 0414#b1
ContinuousCall ==
  /\ (Init => phase = "ready")
  /\ Calls("baseline", {"Discrete"})
  /\ Calls("attemptContinuousHydration", {"Discrete"})
  /\ (phase # "ready" /\ method \in {"baseline", "attemptContinuousHydration"} =>
       IF Boundary THEN At("drained", <<IF method = "attemptContinuousHydration" THEN 3 ELSE 5, "boundary">>)
       ELSE Untouched)

\* @ref LLP 0414#b2
CurrentCall ==
  /\ Calls("attemptHydrationAtCurrentPriority", {"Discrete","Continuous","Default","Idle"})
  /\ (phase # "ready" /\ method = "attemptHydrationAtCurrentPriority" =>
       IF ~Boundary THEN Untouched
       ELSE CASE priority = "Discrete" -> At("microtask", <<3, "boundary">>)
              [] priority = "Continuous" -> At("drained", <<2, "boundary">>)
              [] priority = "Default" -> At("drained", <<3, "boundary">>)
              [] priority = "Idle" -> At("drained", <<5, "boundary">>))

\* @ref LLP 0414#b3
SynchronousCall ==
  /\ Calls("attemptSynchronousHydration", {"Discrete"})
  /\ target \in {"root","host","suspense","activity"}
  /\ method \in {"baseline","attemptContinuousHydration","attemptHydrationAtCurrentPriority",
                  "attemptSynchronousHydration"}
  /\ phase = "ready" =>
       events = (IF Boundary THEN <<"root">> ELSE IF target = "root" THEN <<>> ELSE <<3, "root">>)
  /\ phase # "ready" /\ method = "attemptSynchronousHydration" =>
       CASE target = "host" -> events = <<>>
         [] target = "root" -> At("returned", <<3, "root">>)
         [] OTHER -> At("returned", <<3, "boundary">>)
====
