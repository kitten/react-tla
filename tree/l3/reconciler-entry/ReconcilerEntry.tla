---- MODULE ReconcilerEntry ----
EXTENDS Naturals, Sequences

VARIABLES dev, strict, kind, phase, warningIssued, result
vars == <<dev, strict, kind, phase, warningIssued, result>>
Roots == {"client", "matching", "different", "mismatch", "minimal"}
Failures == {"caught", "server", "uncaught"}
Views == {"both", "remote", "local", "blank"}
Init ==
  /\ dev \in BOOLEAN
  /\ kind \in Roots \cup Failures \cup {"factory", "lookup"}
  /\ strict \in (IF kind \in Failures \cup {"factory", "minimal"} THEN {FALSE} ELSE BOOLEAN)
  /\ phase = "initial" /\ result = <<>> /\ warningIssued = FALSE

Step(from, to, observation) ==
  /\ phase = from /\ phase' = to /\ result' = observation
  /\ UNCHANGED warningIssued

\* The factory binds the host operations when invoked. Portal key
\* coercion is independent of container validation.
Construct ==
  /\ kind = "factory"
  /\ \/ Step("initial", "bound",
             [fresh |-> TRUE, empty |-> "function", invalid |-> "type", captured |-> TRUE])
     \/ Step("bound", "portal",
             [brand |-> "react.portal", key |-> "13", same |-> TRUE, absent |-> TRUE,
              optimistic |-> TRUE, unchecked |-> TRUE, badKey |-> "type",
              warnings |-> IF dev THEN <<"error">> ELSE <<>>])

\* A form marker selects server state only if it matches. An absent
\* marker triggers a client retry and stack sampling (LLP 0406 R-223).
Missing == kind \in {"mismatch", "minimal"}
Mounted ==
  LET hydrated == kind # "client" /\ ~Missing
      stacks == IF ~Missing THEN <<>>
                ELSE IF dev THEN <<"component">> ELSE <<"empty", "component">>
      prefix == CASE kind = "client" -> "_client-r_"
                  [] kind = "minimal" -> "none"
                  [] hydrated -> "_server-R_"
                  [] OTHER -> "_server-r_"
      bodies == IF dev /\ strict THEN 2 ELSE 1
  IN [renders |-> bodies + (IF Missing THEN 1 + Len(stacks) ELSE 0),
      value |-> IF kind = "matching" THEN 7 ELSE 1,
      id |-> prefix, reused |-> hydrated,
      calls |-> <<"callback">> \o [i \in DOMAIN stacks |-> "recover"],
      reports |-> [i \in DOMAIN stacks |-> "global"], stack |-> stacks, empty |-> TRUE]
Root ==
  /\ kind \in Roots
  /\ \/ Step("initial", "scheduled", [renders |-> 0, calls |-> <<>>, empty |-> TRUE])
     \/ Step("scheduled", "ready", Mounted)
     \/ Step("ready", "cleared", [empty |-> TRUE, removed |-> TRUE])

Report ==
  LET caught == kind # "uncaught"
      logger == IF dev /\ kind = "server" THEN "Server" ELSE "error"
      extra == IF dev THEN <<"warn">> ELSE <<>>
  IN /\ kind \in Failures
     /\ Step("initial", "reported",
             [calls |-> IF caught THEN <<"caught">> ELSE <<"uncaught">>,
              output |-> IF caught THEN <<logger>> ELSE <<"global">> \o extra,
              retry |-> caught])

\* The portal precedes the local child. Only the ordinary search
\* descends into the portal. The class instance survives all four views.
View(from, to, remote, local) ==
  LET native == IF local THEN "local" ELSE "none"
      first == IF remote THEN "remote" ELSE native
      notify == first # "none" /\ dev /\ strict /\ ~warningIssued
  IN /\ phase = from /\ phase' = to
     /\ warningIssued' = (warningIssued \/ notify)
     /\ result' = [root |-> "class", ordinary |-> first, excluded |-> native,
                   warned |-> <<first, first>>, diagnostics |-> IF notify THEN <<"error">> ELSE <<>>]
Lookup ==
  /\ kind = "lookup"
  /\ \/ Step("initial", "empty", [root |-> "none", invalid |-> "invalid"])
     \/ View("empty", "both", TRUE, TRUE)
     \/ View("both", "remote", TRUE, FALSE)
     \/ View("remote", "local", FALSE, TRUE)
     \/ View("local", "blank", FALSE, FALSE)
     \/ Step("blank", "removed", [root |-> "none", ordinary |-> "removed", warned |-> "removed"])
     \/ Step("removed", "host", [root |-> "leaf"])
Next == UNCHANGED <<dev, strict, kind>> /\ (Construct \/ Root \/ Report \/ Lookup)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0406#b1
FactoryBinding ==
  phase = "bound" =>
    /\ result.fresh /\ result.captured
    /\ result.empty = "function" /\ result.invalid = "type"

\* @ref LLP 0406#b2
RootOptions ==
  /\ phase = "scheduled" => result.renders = 0 /\ result.calls = <<>>
  /\ phase = "ready" /\ kind = "client" =>
       /\ result.renders = (IF strict /\ dev THEN 2 ELSE 1)
       /\ result.value = 1 /\ result.id = "_client-r_" /\ ~result.reused
       /\ result.calls = <<"callback">>
  /\ phase = "cleared" => result.removed /\ result.empty

\* @ref LLP 0406#b3
HydrationOptions ==
  phase = "ready" /\ kind # "client" =>
    /\ result.reused = (kind \in {"matching", "different"})
    /\ result.value = (IF kind = "matching" THEN 7 ELSE 1)
    /\ result.id = (CASE kind = "minimal" -> "none"
                      [] kind = "mismatch" -> "_server-r_"
                      [] OTHER -> "_server-R_")
    /\ result.renders =
         (IF Missing THEN (IF dev /\ ~strict THEN 3 ELSE 4)
          ELSE IF dev /\ strict THEN 2 ELSE 1)
    /\ result.calls = (IF ~Missing THEN <<"callback">>
                        ELSE IF dev THEN <<"callback", "recover">>
                        ELSE <<"callback", "recover", "recover">>)

\* @ref LLP 0406#b4
PortalRecord ==
  phase = "portal" =>
    /\ result.brand = "react.portal" /\ result.key = "13"
    /\ result.same /\ result.absent /\ result.optimistic /\ result.unchecked
    /\ result.badKey = "type" /\ result.warnings = (IF dev THEN <<"error">> ELSE <<>>)

\* @ref LLP 0406#b5
CaughtLogging ==
  phase = "reported" /\ kind \in {"caught", "server"} =>
    /\ result.calls = <<"caught">> /\ result.retry
    /\ result.output = (IF kind = "server" /\ dev THEN <<"Server">> ELSE <<"error">>)

\* @ref LLP 0406#b6
RecoverableReport ==
  phase = "ready" =>
    /\ result.stack = (IF ~Missing THEN <<>>
                        ELSE IF dev THEN <<"component">> ELSE <<"empty", "component">>)
    /\ Len(result.reports) = Len(result.calls) - 1
    /\ \A i \in DOMAIN result.reports : result.reports[i] = "global"

\* @ref LLP 0406#b7
UncaughtReport ==
  phase = "reported" /\ kind = "uncaught" =>
    /\ result.calls = <<"uncaught">> /\ ~result.retry
    /\ result.output = (IF dev THEN <<"global", "warn">> ELSE <<"global">>)

\* @ref LLP 0406#b8
HostLookup ==
  /\ phase = "empty" => result.invalid = "invalid"
  /\ phase \in Views =>
       result.ordinary = (CASE phase = "blank" -> "none"
                           [] phase = "local" -> "local"
                           [] OTHER -> "remote")
  /\ phase = "removed" => result.ordinary = "removed"

\* @ref LLP 0406#b9
SkipPortals ==
  phase \in Views =>
    result.excluded = (IF phase \in {"both", "local"} THEN "local" ELSE "none")

\* @ref LLP 0406#b10
StrictWarning ==
  /\ phase \in Views =>
       /\ result.warned = <<result.ordinary, result.ordinary>>
       /\ result.diagnostics = (IF dev /\ strict /\ phase = "both" THEN <<"error">> ELSE <<>>)
  /\ phase = "removed" => result.warned = "removed"

\* @ref LLP 0406#b11
PublicRoot ==
  /\ phase \in {"empty", "removed"} => result.root = "none"
  /\ phase \in Views => result.root = "class"
  /\ phase = "host" => result.root = "leaf"
  /\ phase \in {"scheduled", "ready", "cleared"} => result.empty
====
