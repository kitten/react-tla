---- MODULE ResourceAttempt ----
EXTENDS Naturals, Sequences
CONSTANT Width
R == INSTANCE ResourceAttemptEnvironment
F == INSTANCE SuspenseTransitionsContract WITH visible <- 0
VARIABLES outcome, policy, active, blocked, retired, oldWake, phase, row, editions
vars == <<outcome, policy, active, blocked, retired, oldWake, phase, row, editions>>
First == R!Ticket("book", 1, 11, 101)
Blockers == 1..Width
Payloads == <<"0","false","\"\"","null","\"ready\"","\"failed\"">>
Rejected == outcome = 6
Status == IF Rejected THEN "rejected" ELSE "fulfilled"
Waiting(t) == [ticket |-> t, view |-> "fallback", payload |-> "absent", report |-> "none", serviced |-> FALSE]
Init ==
  /\ outcome \in DOMAIN Payloads
  /\ policy \in IF Rejected THEN {"inner","outer","uncaught","stored","swallowed"} ELSE {"inner","hold"}
  /\ active = First /\ blocked = Blockers /\ retired = {}
  /\ editions = [b \in Blockers |-> 0]
  /\ oldWake = {} /\ phase = "blocked" /\ row = Waiting(First)

\* Replace the request under a retained owner or replace the owner itself.
Supersede(owner) ==
  /\ phase = "blocked" /\ active = First /\ blocked # {}
  /\ active' = R!Ticket("book", 2, owner, 102)
  /\ editions' = [b \in Blockers |-> 0]
  /\ oldWake' = blocked /\ blocked' = Blockers
  /\ retired' = IF owner = active.owner THEN {} ELSE {active.owner}
  /\ row' = Waiting(active')
  /\ UNCHANGED <<phase, outcome, policy>>

Complete(b, stale) ==
  /\ b \in (IF stale THEN oldWake ELSE blocked)
  /\ editions' = IF stale THEN editions ELSE [editions EXCEPT ![b] = active.generation]
  /\ blocked' = IF stale THEN blocked ELSE blocked \ {b}
  /\ oldWake' = IF stale THEN oldWake \ {b} ELSE oldWake
  /\ phase' = IF ~stale /\ blocked' = {} THEN "ready" ELSE phase
  /\ UNCHANGED <<active, outcome, policy, retired, row>>

Service ==
  /\ phase = "ready"
  /\ phase' = "done"
  /\ row' = [
       ticket |-> active,
       serviced |-> TRUE,
       view |-> CASE policy = "hold" -> "fallback"
                 [] ~Rejected -> "content"
                 [] policy = "uncaught" -> "empty"
                 [] policy \in {"stored","swallowed"} -> "fallback"
                 [] OTHER -> "error",
       payload |-> IF policy = "swallowed" THEN "absent" ELSE Payloads[outcome],
       report |-> CASE policy = "hold" -> "held"
                   [] ~Rejected \/ policy \in {"stored","swallowed"} -> "none"
                   [] policy = "uncaught" -> "root"
                   [] OTHER -> policy]
  /\ UNCHANGED <<active, outcome, policy, retired, blocked, oldWake, editions>>

Next ==
  \/ \E owner \in {11,12} : Supersede(owner)
  \/ \E b \in Blockers, stale \in BOOLEAN : Complete(b, stale)
  \/ Service
Spec == Init /\ [][Next]_vars

\* @ref LLP 0448#b1
Latest ==
  /\ (active = First /\ blocked # {} =>
       \A owner \in {11,12} :
         ENABLED (Next /\ active' = R!Ticket("book", 2, owner, 102)
                       /\ oldWake' = blocked /\ blocked' = Blockers))
  /\ \A b \in oldWake :
       ENABLED (Next /\ oldWake' = oldWake \ {b}
                     /\ UNCHANGED <<active, blocked, retired, phase, row, editions>>)
  /\ active.owner \notin retired
  /\ (active # First =>
       R!Replaces(First, active, {}) /\ (First.owner \in retired) = (First.owner # active.owner))
  /\ row.ticket = active
  /\ \A b \in Blockers : editions[b] = (IF b \in blocked THEN 0 ELSE active.generation)
  /\ (phase # "done" => row = Waiting(active))
  /\ (phase = "blocked") = (blocked # {})

\* @ref LLP 0448#b1
WakeOwnership ==
  [][IF active' # active
     THEN /\ active = First /\ blocked # {}
          /\ oldWake' = blocked /\ blocked' = Blockers
     ELSE (oldWake' # oldWake \/ blocked' # blocked) =>
       \E b \in Blockers :
         LET prior == oldWake' # oldWake
             ticket == IF prior THEN First ELSE active
         IN /\ IF prior
               THEN /\ b \in oldWake /\ oldWake' = oldWake \ {b}
                    /\ UNCHANGED <<phase, row, retired, editions>>
               ELSE b \in blocked
            /\ R!Wake(active, blocked, ticket, b, blocked')]_vars

\* @ref LLP 0448#b2
ServicedOutcome ==
  /\ phase \in {"blocked", "ready", "done"}
  /\ ~ENABLED (Next /\ ~UNCHANGED <<outcome, policy>>)
  /\ (phase = "blocked" =>
       \A b \in blocked : ENABLED (Next /\ active' = active /\ blocked' = blocked \ {b}))
  /\ (phase = "ready" => ENABLED (Next /\ phase' = "done" /\ active' = active))
  /\ phase = "done" => R!Terminal(active, blocked, Status, Payloads[outcome], policy, row)

\* @ref LLP 0448#b3
FullPreview ==
  LET before == F!Frame("content", 1, 1, TRUE, 2, 10, 10, FALSE)
      after == [before EXCEPT !.view = "fallback"]
      first == [F!Empty EXCEPT !.view = "fallback"]
      phantom == [F!Empty EXCEPT !.identity = 1]
  IN /\ R!Fallback(active.owner, active, before, after, "urgent", FALSE, Blockers)
     /\ R!Fallback(active.owner, active, F!Empty, first, "transition", FALSE, Blockers)
     /\ R!Fallback(active.owner, active, first, first, "urgent", FALSE, Blockers)
     /\ ~R!Fallback(active.owner, active, phantom, [first EXCEPT !.identity = 1],
                    "urgent", FALSE, Blockers)
     /\ R!Cohort({1,2}, {2}, {1}, {1,2})
     /\ ~R!Cohort({}, {}, {1}, {})
====
