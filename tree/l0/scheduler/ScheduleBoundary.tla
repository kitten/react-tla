---- MODULE ScheduleBoundary ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea:
\* scheduler/src/forks/Scheduler.js:193, 220, 335, 459;
\* ReactFiberRootScheduler.js:304, 412, 483.
\* Tasks, expiration and yield on one side. Root sync flush on the other.
EXTENDS Naturals, FiniteSets

Priorities == {"immediate", "normal"}
TaskIds == {"t1", "t2"}
Timeout(priority) == IF priority = "immediate" THEN 0 ELSE 3

VARIABLES queued, running, now, syncPending, hostYield,
          checkingContinue, rememberedId, rememberedExpiration

Expiration(tasks) == IF tasks = {} THEN 0 ELSE (CHOOSE task \in tasks : TRUE).expiration

Init ==
  /\ queued = {}
  /\ running = {}
  /\ now = 0
  /\ syncPending = FALSE
  /\ hostYield = FALSE
  /\ checkingContinue = FALSE
  /\ rememberedId = "t1"
  /\ rememberedExpiration = 0

Schedule(id, priority) ==
  /\ running = {}
  /\ \A task \in queued : task.id # id
  /\ Cardinality(queued) < 2
  /\ queued' = queued \cup {[id |-> id, priority |-> priority,
                            expiration |-> now + Timeout(priority)]}
  /\ checkingContinue' = FALSE
  /\ UNCHANGED <<running, now, syncPending, hostYield, rememberedId, rememberedExpiration>>

MarkSync ==
  /\ syncPending' = TRUE
  /\ checkingContinue' = FALSE
  /\ UNCHANGED <<queued, running, now, hostYield, rememberedId, rememberedExpiration>>

FlushSync ==
  /\ running = {}
  /\ syncPending
  /\ syncPending' = FALSE
  /\ checkingContinue' = FALSE
  /\ UNCHANGED <<queued, running, now, hostYield, rememberedId, rememberedExpiration>>

Earliest(tasks) ==
  CHOOSE task \in tasks : \A other \in tasks : task.expiration <= other.expiration

Start ==
  /\ running = {}
  /\ ~syncPending
  /\ queued # {}
  /\ LET task == Earliest(queued)
     IN /\ running' = {task}
        /\ queued' = queued \ {task}
  /\ checkingContinue' = FALSE
  /\ UNCHANGED <<now, syncPending, hostYield, rememberedId, rememberedExpiration>>

Yield ==
  /\ running # {}
  /\ hostYield
  /\ now < Expiration(running)
  /\ queued' = queued \cup running
  /\ running' = {}
  /\ checkingContinue' = FALSE
  /\ UNCHANGED <<now, syncPending, hostYield, rememberedId, rememberedExpiration>>

Finish ==
  /\ running # {}
  /\ running' = {}
  /\ checkingContinue' = FALSE
  /\ UNCHANGED <<queued, now, syncPending, hostYield, rememberedId, rememberedExpiration>>

Continue ==
  /\ running # {}
  /\ LET task == CHOOSE item \in running : TRUE
     IN /\ queued' = queued \cup {[id |-> task.id, priority |-> task.priority,
                                  expiration |-> task.expiration]}
        /\ rememberedId' = task.id
        /\ rememberedExpiration' = task.expiration
  /\ running' = {}
  /\ checkingContinue' = TRUE
  /\ UNCHANGED <<now, syncPending, hostYield>>

Tick ==
  /\ now < 3
  /\ now' = now + 1
  /\ checkingContinue' = FALSE
  /\ UNCHANGED <<queued, running, syncPending, hostYield, rememberedId, rememberedExpiration>>

SetYield(flag) ==
  /\ hostYield' = flag
  /\ checkingContinue' = FALSE
  /\ UNCHANGED <<queued, running, now, syncPending, rememberedId, rememberedExpiration>>

Next ==
  \/ \E id \in TaskIds, priority \in Priorities : Schedule(id, priority)
  \/ MarkSync
  \/ FlushSync
  \/ Start
  \/ Yield
  \/ Finish
  \/ Continue
  \/ Tick
  \/ \E flag \in BOOLEAN : SetYield(flag)

(* @ref LLP 0005#b5 @source DERIVED *)
SyncBlocksStart ==
  /\ ~ENABLED (Next /\ syncPending /\ running = {} /\ running' # {})
  /\ ~ENABLED (Next /\ syncPending /\ ~syncPending' /\ running # {})
  /\ ~ENABLED (Next /\ syncPending' # syncPending /\
               ~UNCHANGED <<queued, running, now, hostYield>>)
  /\ (syncPending => ~ENABLED Start)
  /\ (~syncPending => ENABLED (Next /\ syncPending'))
  /\ (running = {} /\ syncPending => ENABLED (Next /\ FlushSync /\ ~syncPending'
       /\ UNCHANGED <<queued, running, now, hostYield>>))
  /\ (running = {} => \A id \in TaskIds, p \in Priorities :
       (\A t \in queued : t.id # id) =>
         ENABLED (Next /\ Schedule(id, p) /\
           queued' = queued \cup {[id |-> id, priority |-> p,
                                   expiration |-> IF p = "immediate" THEN now ELSE now + 3]}))

(* @ref LLP 0005#b5 @source DERIVED *)
ExpiredDoesNotYield ==
  /\ ~ENABLED (Next /\ now' # now /\
               ~(now' = now + 1 /\ now < 3 /\ UNCHANGED <<queued, running, syncPending, hostYield>>))
  /\ ~ENABLED (Next /\ hostYield' # hostYield /\
               ~UNCHANGED <<queued, running, now, syncPending>>)
  /\ (now < 3 => ENABLED (Next /\ Tick /\ now' = now + 1))
  /\ ENABLED (Next /\ hostYield' = ~hostYield)
  /\ (running # {} =>
       IF hostYield /\ now < Expiration(running)
       THEN ENABLED (Next /\ Yield /\ queued' = queued \cup running /\ running' = {})
       ELSE ~ENABLED Yield)

(* @ref LLP 0005#b5 @source DERIVED *)
EarliestRuns ==
  /\ ~ENABLED (Next /\ running' = running /\ ~(queued \subseteq queued'))
  /\ ~ENABLED (Next /\ running = {} /\ running' # {} /\
               ~(\E t \in queued : running' = {t} /\ queued' = queued \ {t}))
  /\ (running = {} \/ \A task \in queued : Expiration(running) <= task.expiration)
  /\ (running = {} /\ ~syncPending /\ queued # {} =>
       ENABLED (Next /\ Start /\ UNCHANGED <<now, syncPending, hostYield>>
                /\ \E t \in queued :
                     /\ running' = {t} /\ queued' = queued \ {t}
                     /\ \A other \in queued : t.expiration <= other.expiration))

(* @ref LLP 0005#b5 @source DERIVED *)
ContinuationKeepsExpiration ==
  /\ ~ENABLED (Next /\ running # {} /\
       ~(\/ UNCHANGED <<queued, running>>
         \/ /\ running' = {}
            /\ \/ queued' = queued
               \/ /\ queued' = queued \cup running
                  /\ checkingContinue' \/ (hostYield /\ now < Expiration(running))))
  /\ (checkingContinue =>
       \E task \in queued : task.id = rememberedId /\ task.expiration = rememberedExpiration)
  /\ (running # {} =>
       /\ ENABLED (Next /\ Finish /\ queued' = queued /\ running' = {})
       /\ ENABLED (Next /\ Continue /\ queued' = queued \cup running /\ running' = {}
                   /\ checkingContinue' /\ rememberedExpiration' = Expiration(running)
                   /\ \E t \in running : rememberedId' = t.id))

====
