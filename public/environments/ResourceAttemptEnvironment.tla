---- MODULE ResourceAttemptEnvironment ----
EXTENDS Naturals
S == INSTANCE SuspenseContract WITH Identities <- {}, observation <- 0
F == INSTANCE SuspenseTransitionsContract WITH visible <- 0
T == INSTANCE TransitionsContract WITH Values <- {}, Requests <- {}, MaxCallbackCount <- 0,
     MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- 0

\* @ref LLP 0448#b1
Ticket(cache, generation, owner, attempt) ==
  [cache |-> cache, generation |-> generation, owner |-> owner, attempt |-> attempt]
Valid(t) == t.owner > 0 /\ t.generation > 0 /\ t.attempt > 0
Replaces(before, after, retired) ==
  /\ Valid(before) /\ Valid(after)
  /\ before.owner \notin retired /\ after.owner \notin retired
  /\ after.attempt > before.attempt
  /\ (after.cache = before.cache => after.generation > before.generation)

\* The caller supplies a previously registered wake. An older ticket
\* cannot remove a same-named blocker of its replacement.
Wake(active, blockers, ticket, blocker, remaining) ==
  /\ Valid(active) /\ Valid(ticket)
  /\ IF active = ticket
     THEN blocker \in blockers /\ remaining = blockers \ {blocker}
     ELSE ticket.attempt < active.attempt /\ remaining = blockers

\* @ref LLP 0448#b2
\* row = [ticket, view, payload, report, serviced]. For a stored failure
\* payload is the independently observed stored reason; for a swallowed
\* failure it is the absence marker. The policy precedes the observation.
Terminal(active, blockers, status, expected, policy, row) ==
  /\ Valid(active) /\ active = row.ticket
  /\ blockers = {} /\ row.serviced
  /\ policy \in {"inner", "outer", "uncaught", "stored", "swallowed", "hold"}
  /\ CASE policy = "hold" ->
          /\ status = "fulfilled" /\ row.report = "held"
          /\ row.view = "fallback" /\ row.payload = expected
       [] status = "fulfilled" /\ policy # "hold" ->
          /\ S!Outcome(status, expected, row.view, row.payload)
          /\ row.report = "none"
       [] status = "rejected" /\ policy # "hold" ->
          IF policy \in {"inner", "outer"}
          THEN S!Outcome(status, expected, row.view, row.payload) /\ row.report = policy
          ELSE CASE policy = "uncaught" ->
                      row.view = "empty" /\ row.report = "root" /\ row.payload = expected
                 [] policy = "stored" ->
                      row.view = "fallback" /\ row.report = "none" /\ row.payload = expected
                 [] OTHER -> row.view = "fallback" /\ row.report = "none" /\ row.payload = "absent"
       [] OTHER -> FALSE

\* @ref LLP 0448#b3
Cohort(started, finished, unfinished, shown) ==
  /\ finished \subseteq started
  /\ unfinished = started \ finished
  /\ T!Pending(started, unfinished, shown)
  /\ (unfinished = {} => shown = {})

Fallback(owner, active, before, after, kind, complete, blockers) ==
  /\ Valid(active) /\ owner = active.owner
  /\ kind \in {"urgent", "transition"} /\ ~complete /\ blockers # {}
  /\ before.view \in {"empty", "fallback", "content"}
  /\ (before.view = "empty" => before = F!Empty)
  /\ (before.identity = 0 => before = F!Empty \/ before = [F!Empty EXCEPT !.view = "fallback"])
  /\ F!Allows(before, after, kind, complete)
  /\ after = [before EXCEPT !.view = "fallback"]
====
