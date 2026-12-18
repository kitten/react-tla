---- MODULE ServerSnapshot ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
EXTENDS Naturals, Sequences

CONSTANT Focus
Cases == {"equal", "changed", "missing", "throw", "mismatch", "separate", "split"}
VARIABLES mode, scenario, phase, shell, hydrationText, serverReads, clientRead, subscriptions,
          commits, retained, recovery, cleanups
vars == <<mode, scenario, phase, shell, hydrationText, serverReads, clientRead, subscriptions,
          commits, retained, recovery, cleanups>>

Store == INSTANCE ExternalStoreContract WITH Snapshots <- {}, Subscriptions <- {}, observation <- phase

Getter == CASE scenario = "missing" -> "missing"
            [] scenario = "throw" -> "throw"
            [] OTHER -> "one"
Live == IF scenario = "equal" THEN "one" ELSE "three"
Hydrating == CASE scenario = "mismatch" -> "two"
               [] scenario = "split" -> Live
               [] OTHER -> Getter
Failed == Getter # "one"
Reuse == ~Failed /\ Hydrating = shell
First == IF Reuse THEN Hydrating ELSE Live

Init ==
  /\ mode \in {"dev", "prod"}
  /\ scenario \in (IF Focus = "all" THEN Cases ELSE {"changed", "missing"})
  /\ phase = "start"
  /\ shell = "none" /\ hydrationText = "none" /\ serverReads = 0 /\ clientRead = FALSE /\ subscriptions = 0
  /\ commits = <<>> /\ retained = FALSE /\ recovery = "none" /\ cleanups = 0

Fizz ==
  /\ phase = "start" /\ phase' = "fizz"
  /\ shell' = Getter
  /\ serverReads' = IF scenario = "missing" THEN 0 ELSE 1
  /\ UNCHANGED <<mode, scenario, hydrationText, clientRead, subscriptions, commits, retained, recovery, cleanups>>

Hydrate ==
  /\ phase = "fizz" /\ phase' = "hydrated"
  /\ serverReads' = IF scenario = "missing" THEN 0
                    ELSE IF Failed \/ mode = "prod" THEN 1 ELSE 2
  /\ hydrationText' = IF Failed THEN "none" ELSE Hydrating
  /\ retained' = Reuse
  /\ recovery' = IF Failed THEN Getter ELSE IF Reuse THEN "none" ELSE "mismatch"
  /\ commits' = IF First = Live THEN <<First>> ELSE <<First, Live>>
  /\ clientRead' = TRUE /\ subscriptions' = 1
  /\ UNCHANGED <<mode, scenario, shell, cleanups>>

Notify ==
  /\ phase = "hydrated" /\ phase' = "notified"
  /\ commits' = Append(commits, "four")
  /\ UNCHANGED <<mode, scenario, shell, hydrationText, serverReads, clientRead, subscriptions, retained, recovery, cleanups>>

Unmount ==
  /\ phase = "notified" /\ phase' = "removed"
  /\ cleanups' = subscriptions
  /\ UNCHANGED <<mode, scenario, shell, hydrationText, serverReads, clientRead, subscriptions, commits, retained, recovery>>

Next == Fizz \/ Hydrate \/ Notify \/ Unmount
Spec == Init /\ [][Next]_vars

\* @ref LLP 0019#b6 @invariant INV-SNAPSHOT
ServerRead ==
  phase = "fizz" =>
    /\ shell = (IF scenario \in {"missing", "throw"} THEN scenario ELSE "one")
    /\ serverReads = (IF scenario = "missing" THEN 0 ELSE 1)
    /\ clientRead = FALSE /\ subscriptions = 0 /\ commits = <<>>

\* @ref LLP 0019#b6 @invariant INV-SNAPSHOT
HydrationRead ==
  phase = "hydrated" =>
    /\ serverReads = (CASE scenario = "missing" -> 0
                         [] scenario = "throw" -> 1
                         [] mode = "dev" -> 2
                         [] OTHER -> 1)
    /\ retained = (scenario \in {"equal", "changed", "separate"})
    /\ recovery = (IF retained THEN "none" ELSE IF scenario = "split" THEN "mismatch" ELSE scenario)
    /\ IF Failed THEN hydrationText = "none" /\ commits = <<"three">>
       ELSE Store!Hydrated(shell, hydrationText, Live, retained, commits)

\* @ref LLP 0019#b6 @invariant INV-SNAPSHOT
LiveSubscription ==
  phase \in {"hydrated", "notified", "removed"} =>
    /\ clientRead /\ subscriptions = 1
    /\ cleanups = (IF phase = "removed" THEN 1 ELSE 0)
    /\ (phase # "hydrated" => commits[Len(commits)] = "four")
====
