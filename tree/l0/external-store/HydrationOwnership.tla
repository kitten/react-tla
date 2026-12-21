---- MODULE HydrationOwnership ----
EXTENDS Naturals, Sequences
CONSTANT Cases
VARIABLES scenario, phase, shell, initial, first, serverVersion, localVersion,
          retained, recovered, attempts, provisional, committed, active, commits
H == INSTANCE HydrationContract WITH Regions <- {"r"}, MaxSteps <- 4, view <- phase, steps <- phase
X == INSTANCE ExternalStoreContract WITH Snapshots <- {}, Subscriptions <- {}, observation <- phase
A == INSTANCE StoreAttemptEnvironment
Live == IF scenario = "equal" THEN "one" ELSE "three"
FirstText == IF scenario = "transfer" THEN "one" ELSE Live

Init ==
  /\ scenario \in Cases /\ phase = "start"
  /\ shell = "" /\ initial = "" /\ first = ""
  /\ serverVersion = 0 /\ localVersion = 0
  /\ retained = FALSE /\ recovered = 0
  /\ attempts = <<>> /\ provisional = <<>> /\ committed = <<>> /\ active = <<>> /\ commits = <<>>
Emit ==
  /\ phase = "start" /\ phase' = "shell" /\ shell' = "one" /\ initial' = Live
  /\ UNCHANGED <<scenario, first, serverVersion, localVersion, retained, recovered,
                 attempts, provisional, committed, active, commits>>
Read ==
  /\ phase = "shell" /\ phase' = "read" /\ first' = FirstText
  /\ attempts' = <<1>> /\ provisional' = <<1>> /\ active' = <<1>>
  /\ UNCHANGED <<scenario, shell, initial, serverVersion, localVersion, retained, recovered, committed, commits>>
Recover ==
  /\ phase = "read" /\ first # shell /\ phase' = "retry"
  /\ attempts' = <<1,2>> /\ provisional' = <<1,2>> /\ active' = <<1,2>>
  /\ UNCHANGED <<scenario, shell, initial, first, serverVersion, localVersion,
                 retained, recovered, committed, commits>>
Subscribe ==
  /\ (phase = "retry" \/ (phase = "read" /\ first = shell))
  /\ phase' = "subscribed"
  /\ retained' = (shell = first)
  /\ recovered' = IF retained' THEN 0 ELSE 1
  /\ provisional' = <<>> /\ committed' = <<Len(attempts)>> /\ active' = committed'
  /\ commits' = <<first>>
  /\ UNCHANGED <<scenario, shell, initial, first, serverVersion, localVersion, attempts>>
Refresh ==
  /\ phase = "subscribed" /\ phase' = "ready"
  /\ commits' = IF first = initial THEN commits ELSE Append(commits, initial)
  /\ UNCHANGED <<scenario, shell, initial, first, serverVersion, localVersion, retained, recovered,
                 attempts, provisional, committed, active>>
Dispatch ==
  /\ phase = "ready" /\ phase' = "updated" /\ commits' = Append(commits, "later")
  /\ UNCHANGED <<scenario, shell, initial, first, serverVersion, localVersion, retained, recovered,
                 attempts, provisional, committed, active>>
Unmount ==
  /\ phase = "updated" /\ phase' = "removed"
  /\ committed' = <<>> /\ active' = <<>>
  /\ UNCHANGED <<scenario, shell, initial, first, serverVersion, localVersion,
                 retained, recovered, attempts, provisional, commits>>
Next == Emit \/ Read \/ Recover \/ Subscribe \/ Refresh \/ Dispatch \/ Unmount

\* @ref LLP 0447#b3
MarkupAgreement ==
  /\ serverVersion = 0 /\ localVersion = 0
  /\ shell = (IF phase = "start" THEN "" ELSE "one")
  /\ initial = (IF phase = "start" THEN "" ELSE IF scenario = "equal" THEN "one" ELSE "three")
  /\ first = (IF phase \in {"start","shell"} THEN ""
              ELSE IF scenario = "split" THEN "three" ELSE "one")
  /\ (phase \in {"start","shell","read","retry"} =>
       ~retained /\ recovered = 0 /\ commits = <<>>)
  /\ (phase \in {"subscribed","ready","updated","removed"} =>
      /\ retained = (scenario # "split")
      /\ recovered = (IF scenario = "split" THEN 1 ELSE 0)
      /\ LET working == H!Change(H!Initial({"r"}), H!Request("begin","r"))
             result == H!Change(working, H!Request(IF retained THEN "reuse" ELSE "replace","r"))
             published == H!Change(result,H!Request("settle","r"))
         IN /\ H!Allows(H!Initial({"r"}), H!Request("begin","r"))
            /\ H!Allows(working,H!Request(IF retained THEN "reuse" ELSE "replace","r"))
            /\ H!Allows(result,H!Request("settle","r"))
            /\ published.published = [ready |-> {"r"}, visible |-> published.visible]
            /\ "r" \in published.ready
            /\ published.visible["r"] = (IF shell = first THEN "server" ELSE "client"))
  /\ (phase = "ready" => X!Hydrated(shell, first, initial, retained, commits))
  /\ (phase = "subscribed" => commits = <<first>>)
  /\ (phase \in {"updated","removed"} =>
        commits = CASE scenario = "transfer" -> <<"one","three","later">>
                    [] scenario = "split" -> <<"three","later">>
                    [] OTHER -> <<"one","later">>)

\* @ref LLP 0447#b3
OwnedListener ==
  /\ A!Listeners(committed, provisional, active)
  /\ (phase \in {"subscribed","ready","updated"} =>
        /\ committed = <<IF scenario = "split" THEN 2 ELSE 1>>
        /\ A!Drain(<<>>, provisional, committed, active))
  /\ (phase = "removed" => active = <<>>)
====
