---- MODULE CompositionResource ----
EXTENDS Naturals, Sequences
CONSTANTS Width, RouteDepth
ASSUME Width \in {1, 2} /\ RouteDepth \in {1, 2}

VARIABLES job, oldWake, visible, fault, version, listening, samples, notified, retried, published

R == INSTANCE ResourceAttemptEnvironment
S == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- 0
V == INSTANCE SuspenseTransitionsContract WITH visible <- visible
B == INSTANCE ErrorBoundariesContract WITH MaxDepth <- RouteDepth, Values <- {}, observation <- 0
T == INSTANCE TransitionsContract WITH Values <- {}, Requests <- {}, MaxCallbackCount <- 0,
       MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- 0
N == INSTANCE ExternalStoreContract WITH Snapshots <- {}, Subscriptions <- {}, observation <- 0
O == INSTANCE ExternalStoresContract WITH Snapshots <- {}, published <- published
Store == INSTANCE StoreWorkBoundary
Boundary == INSTANCE SuspenseTransitionBoundary WITH work <- job.origin, waiting <- job.waiting, pinged <- FALSE

storeVars == <<version, listening, samples>>
vars == <<job, oldWake, visible, fault, storeVars, notified, retried, published>>
Blockers == 1..Width
Paths == {<<>>, <<"handles">>} \cup
         (IF RouteDepth = 2 THEN {<<"throws", "handles">>} ELSE {})
Ticket(generation) == R!Ticket("resource", generation, 1, generation)
NewJob(generation, origin, action, path) ==
  [phase |-> IF generation = 0 THEN "idle" ELSE "active",
   ticket |-> Ticket(generation), origin |-> origin, action |-> action,
   path |-> path, waiting |-> Blockers, waitedAs |-> "none",
   status |-> "pending", payload |-> "absent"]
NoFault == [view |-> "none", screen |-> <<>>, report |-> <<>>, payload |-> "absent"]

Init ==
  /\ job = NewJob(0, "none", FALSE, <<>>)
  /\ oldWake = {}
  /\ visible = V!Frame("content", 1, "previous", FALSE, "previous", 10, 10, FALSE)
  /\ fault = NoFault
  /\ Store!Init("v0") /\ O!Init
  /\ notified = FALSE /\ retried = FALSE

Start(kind, action, path) ==
  /\ job.phase = "idle"
  /\ (~action \/ kind = "transition")
  /\ job' = NewJob(1, kind, action, path)
  /\ Store!Activate
  /\ UNCHANGED <<oldWake, visible, fault, notified, retried, published>>

Supersede ==
  /\ job.phase = "active" /\ job.ticket.generation = 1 /\ ~job.action
  /\ job.waiting # {}
  /\ job' = NewJob(2, job.origin, FALSE, job.path)
  /\ oldWake' = job.waiting
  /\ Store!Clear
  /\ UNCHANGED <<visible, fault, notified, retried, published>>

WakeCurrent(b) ==
  /\ job.phase = "active" /\ b \in job.waiting
  /\ job' = [job EXCEPT !.waiting = @ \ {b}]
  /\ UNCHANGED <<oldWake, visible, fault, storeVars, notified, retried, published>>

WakeOld(b) ==
  /\ job.phase = "active" /\ b \in oldWake
  /\ oldWake' = oldWake \ {b}
  /\ UNCHANGED <<job, visible, fault, storeVars, notified, retried, published>>

\* Waking all blockers schedules a read. The source still owes its outcome.
Settle(status, payload) ==
  /\ job.phase = "active" /\ job.waiting = {} /\ job.status = "pending"
  /\ job' = [job EXCEPT !.status = status, !.payload = payload]
  /\ UNCHANGED <<oldWake, visible, fault, storeVars, notified, retried, published>>

Resolve ==
  \/ \E b \in Blockers : WakeCurrent(b)
  \/ \E payload \in {"0", "ready"} : Settle("fulfilled", payload)
  \/ Settle("rejected", "reason")

Write ==
  /\ job.phase = "active" /\ version = "v0"
  /\ Store!Write("v1")
  /\ UNCHANGED <<job, oldWake, visible, fault, notified, retried, published>>

Notify ==
  /\ job.phase = "active" /\ listening /\ version = "v1" /\ ~notified
  /\ notified' = TRUE
  /\ UNCHANGED <<job, oldWake, visible, fault, storeVars, retried, published>>

Kind == IF notified \/ retried THEN "urgent" ELSE job.origin
Paired == Len(samples) = 2
Fresh == Store!Values = <<version, version>>
Ready == job.waiting = {} /\ job.status = "fulfilled"

Read ==
  /\ job.phase = "active" /\ Len(samples) < 2
  /\ Store!Save(version, TRUE)
  /\ UNCHANGED <<job, oldWake, visible, fault, notified, retried, published>>

Retry ==
  /\ job.phase = "active" /\ Ready /\ Paired /\ ~Fresh
  /\ Store!Clear /\ retried' = TRUE
  /\ UNCHANGED <<job, oldWake, visible, fault, notified, published>>

ShowWaiting ==
  /\ job.phase = "active" /\ job.status = "pending" /\ job.waitedAs # Kind
  /\ job' = [job EXCEPT !.waitedAs = Kind]
  /\ visible' = IF Kind = "urgent"
                 THEN [visible EXCEPT !.view = "fallback"]
                 ELSE [visible EXCEPT !.pending = TRUE, !.actionPending = job.action]
  /\ UNCHANGED <<oldWake, fault, storeVars, notified, retried, published>>

Batch == [id |-> published.id + 1, values |-> Store!Values]
Commit ==
  /\ job.phase = "active" /\ Ready /\ Paired /\ Fresh
  /\ visible' = [visible EXCEPT !.view = "content", !.value = job.payload,
                 !.input = job.payload, !.pending = FALSE, !.actionPending = FALSE]
  /\ published' = Batch
  /\ job' = [job EXCEPT !.phase = "done"]
  /\ UNCHANGED <<oldWake, fault, storeVars, notified, retried>>

Fault ==
  /\ job.phase = "active" /\ job.waiting = {} /\ job.status = "rejected"
  /\ LET handlers == {i \in DOMAIN job.path : job.path[i] = "handles"}
         handler == IF handlers = {} THEN 0
                    ELSE CHOOSE h \in handlers : \A i \in handlers : h <= i
     IN fault' = [view |-> IF handler = 0 THEN "empty" ELSE "error",
                  screen |-> IF handler = 0 THEN <<<<"empty", 0>>>> ELSE <<<<"fallback", handler>>>>,
                  report |-> IF handler = 0 THEN <<"uncaught", 0>> ELSE <<"caught", handler>>,
                  payload |-> job.payload]
  /\ job' = [job EXCEPT !.phase = "failed"]
  /\ UNCHANGED <<oldWake, visible, storeVars, notified, retried, published>>

Host == Read \/ Retry \/ ShowWaiting \/ Commit \/ Fault
Next ==
  \/ \E kind \in {"urgent", "transition"}, action \in BOOLEAN, path \in Paths : Start(kind, action, path)
  \/ Supersede \/ Resolve \/ (\E b \in Blockers : WakeOld(b))
  \/ Write \/ Notify \/ Host
Spec == Init /\ [][Next]_vars
FairSpec == Spec /\ WF_vars(Host) /\ WF_vars(Resolve)

Screen(frame) == [view |-> frame.view, identity |-> frame.identity]
SameTicket == job'.ticket = job.ticket
WaitStep == SameTicket /\ job'.waitedAs # job.waitedAs
Completion == job.phase = "active" /\ job'.phase = "done"
Rejection == job.phase = "active" /\ job'.phase = "failed"

FreshAttempt(generation) ==
  /\ job'.phase = "active"
  /\ job'.ticket = [cache |-> "resource", generation |-> generation, owner |-> 1, attempt |-> generation]
  /\ job'.waiting = Blockers /\ job'.waitedAs = "none"
  /\ job'.status = "pending" /\ job'.payload = "absent"
  /\ listening' /\ samples' = <<>>
  /\ UNCHANGED <<version, visible, fault, notified, retried, published>>

\* @ref LLP 0464#b1
WakeOwnership ==
  [][ /\ (job.phase = "idle" =>
            /\ FreshAttempt(1) /\ oldWake' = {}
            /\ job'.origin \in {"urgent", "transition"} /\ job'.path \in Paths
            /\ job'.action \in BOOLEAN /\ (job'.action => job'.origin = "transition"))
      /\ (job.phase # "idle" =>
            /\ job.phase = "active"
            /\ UNCHANGED <<job.origin, job.action, job.path, listening>>)
      /\ (SameTicket /\ (job'.status # job.status \/ job'.payload # job.payload) =>
            /\ job.phase = "active" /\ job.status = "pending" /\ job.waiting = {}
            /\ <<job'.status, job'.payload>> \in
                 {<<"fulfilled", "0">>, <<"fulfilled", "ready">>, <<"rejected", "reason">>}
            /\ UNCHANGED <<job.phase, job.waiting, job.waitedAs, oldWake, visible,
                           fault, storeVars, notified, retried, published>>)
      /\ (job.phase = "active" /\ ~SameTicket =>
            /\ job.ticket.generation = 1 /\ ~job.action /\ job.waiting # {}
            /\ R!Replaces(job.ticket, job'.ticket, {}) /\ oldWake' = job.waiting
            /\ FreshAttempt(2))
      /\ (SameTicket /\ oldWake' # oldWake =>
         /\ job' = job /\ UNCHANGED <<visible, fault, storeVars, notified, retried, published>>
         /\ \E b \in oldWake : oldWake' = oldWake \ {b} /\
              R!Wake(job.ticket, job.waiting, Ticket(1), b, job'.waiting))
      /\ (SameTicket /\ job'.waiting # job.waiting =>
         /\ UNCHANGED <<job.phase, job.waitedAs, oldWake, visible, fault,
                        storeVars, notified, retried, published>>
         /\ \E b \in job.waiting : R!Wake(job.ticket, job.waiting, job.ticket, b, job'.waiting))
    ]_vars

\* @ref LLP 0464#b2
RejectedRoute ==
  [][ Rejection =>
      LET policy == CASE job.path = <<>> -> "uncaught"
                      [] job.path = <<"handles">> -> "inner"
                      [] OTHER -> "outer"
          row == [ticket |-> job'.ticket, view |-> fault'.view, payload |-> fault'.payload,
                  report |-> CASE fault'.report[1] = "uncaught" -> "root"
                             [] fault'.report[2] = 1 -> "inner"
                             [] OTHER -> "outer",
                  serviced |-> job'.phase = "failed"]
      IN /\ R!Terminal(job.ticket, job.waiting, job.status, job.payload, policy, row)
         /\ job.status = "rejected"
         /\ B!Fault(B!Event("fault", <<job.path, fault'.screen, fault'.report>>))
    ]_vars

\* @ref LLP 0464#b3
FaultSeparate ==
  [][ /\ (Rejection => UNCHANGED <<visible, published>>)
      /\ (fault' # fault => Rejection)
      /\ (~Rejection => V!Allows(visible, visible', Kind, Completion) \/ UNCHANGED visible)
    ]_vars

\* @ref LLP 0464#b4
StoreUrgency ==
  [][ /\ (notified' # notified =>
           /\ ~notified /\ notified' /\ listening /\ N!Request("v0", version, notified')
           /\ UNCHANGED <<job, oldWake, visible, fault, storeVars, retried, published>>)
      /\ (job.phase = "active" /\ ~SameTicket => samples' = <<>>)
      /\ (version' # version =>
           /\ version = "v0" /\ version' = "v1"
           /\ UNCHANGED <<job, oldWake, visible, fault, listening, samples, notified, retried, published>>)
      /\ (Len(samples') = Len(samples) => UNCHANGED samples)
      /\ (Len(samples') > Len(samples) =>
           /\ Len(samples) < 2
           /\ LET read == samples'[Len(samples')]
              IN /\ samples' = Append(samples, read)
                 /\ read.registered /\ N!Reads(version, read.value)
           /\ UNCHANGED <<job, oldWake, visible, fault, version, listening, notified, retried, published>>)
      /\ (retried' # retried \/ (SameTicket /\ Len(samples') < Len(samples)) =>
           /\ ~retried /\ retried' /\ Ready /\ Paired /\ N!Review(Store!ReviewSet, TRUE)
           /\ samples' = <<>>
           /\ UNCHANGED <<job, oldWake, visible, fault, version, listening, notified, published>>)
      /\ (WaitStep =>
           /\ job'.waitedAs = (IF notified \/ retried THEN "urgent" ELSE job.origin)
           /\ (notified \/ retried => visible'.view = "fallback"))
      /\ (Completion => N!Review(Store!ReviewSet, FALSE))
    ]_vars

\* @ref LLP 0464#b5
CommonSample ==
  [][ IF Completion
      THEN /\ O!Publish(published')
           /\ DOMAIN samples = {1, 2}
           /\ published'.values = Store!Values
           /\ \A i \in DOMAIN samples : samples[i].registered /\ samples[i].value = version
           /\ SameTicket /\ UNCHANGED version
      ELSE UNCHANGED published
    ]_vars

\* @ref LLP 0464#b6
RejectedAction ==
  [][ /\ (job.phase = "failed" /\ job.action => UNCHANGED job)
      /\ (Rejection /\ job.action =>
           /\ S!Outcome(job.status, job.payload, "error", fault'.payload)
           /\ T!ActionFailure(job.status = "rejected", FALSE,
                               published' # published \/ visible'.value # visible.value))
    ]_vars

\* @ref LLP 0464#b7
ReadyView ==
  [][ /\ (visible' # visible => Completion \/ WaitStep)
      /\ (Completion =>
            /\ V!Allows(visible, visible', Kind, TRUE)
            /\ job.waiting = {} /\ SameTicket
            /\ S!ShowContent(Screen(visible), Screen(visible'), job.status = "fulfilled", job.ticket.owner)
            /\ S!Outcome(job.status, job.payload, visible'.view, visible'.value))
      /\ (WaitStep =>
            /\ job.phase = "active" /\ job.status = "pending"
            /\ job' = [job EXCEPT !.waitedAs = job'.waitedAs]
            /\ V!Allows(visible, visible', job'.waitedAs, FALSE)
            /\ IF Boundary!Protected(job'.waitedAs, visible)
               THEN S!Wait(Screen(visible), Screen(visible'))
               ELSE S!ShowFallback(Screen(visible), Screen(visible')))
    ]_vars

Participants == IF job.origin = "transition" THEN {<<job.ticket, b>> : b \in Blockers} ELSE {}
Finished == {p \in Participants : p[2] # 1 /\ p[2] \notin job.waiting}

\* @ref LLP 0464#b8
PendingFlags ==
  [][ /\ (job.phase = "active" =>
            /\ Participants = (IF job.origin = "transition" THEN {job.ticket} \X (1..Width) ELSE {})
            /\ Finished = (IF job.origin = "transition" /\ Width = 2 /\ 2 \notin job.waiting
                           THEN {<<job.ticket, 2>>} ELSE {}))
      /\ (WaitStep /\ job'.waitedAs = "urgent" =>
           visible' = [visible EXCEPT !.view = "fallback"])
      /\ (Completion \/ (WaitStep /\ job'.waitedAs = "transition") =>
           LET finished == IF Completion THEN Participants ELSE Finished
               shown == IF visible'.pending THEN Participants ELSE {}
           IN /\ Participants \ finished =
                    (IF Completion THEN {} ELSE {job.ticket} \X (job.waiting \cup {1}))
              /\ R!Cohort(Participants, finished, Participants \ finished, shown)
              /\ IF job.action
                 THEN T!ActionView(~Completion, visible.value, job.payload,
                                   visible'.actionPending, visible'.value)
                 ELSE ~visible'.actionPending)
    ]_vars

\* @ref LLP 0464#b9
Progress == (job.phase = "active") ~> (job.phase \in {"done", "failed"})
\* @ref LLP 0464#b9
CompositionResourceEnabled ==
  /\ Blockers = 1..Width
  /\ Paths = (IF RouteDepth = 1 THEN {<<>>, <<"handles">>}
              ELSE {<<>>, <<"handles">>, <<"throws", "handles">>})
  /\ (job.phase = "idle" =>
       \A path \in Paths, kind \in {"urgent", "transition"} :
         \A action \in (IF kind = "transition" THEN BOOLEAN ELSE {FALSE}) :
           ENABLED (Start(kind, action, path) /\ Next /\ job'.phase = "active" /\ job'.origin = kind /\ job'.action = action /\ job'.path = path /\ job'.waiting = Blockers))
  /\ (job.phase = "active" =>
       /\ (version = "v0" => ENABLED (Write /\ Next /\ version' = "v1"))
       /\ (listening /\ version = "v1" /\ ~notified => ENABLED (Notify /\ Next /\ notified'))
       /\ (job.ticket.generation = 1 /\ ~job.action /\ job.waiting # {} => ENABLED (Supersede /\ Next /\ job'.ticket.generation = 2 /\ oldWake' = job.waiting))
       /\ (\A b \in oldWake : ENABLED (WakeOld(b) /\ Next /\ b \notin oldWake'))
       /\ (\A b \in job.waiting : ENABLED (WakeCurrent(b) /\ Resolve /\ Next /\ b \notin job'.waiting))
       /\ (job.waiting = {} /\ job.status = "pending" =>
            /\ ENABLED (Settle("rejected", "reason") /\ Resolve /\ Next /\ job'.status = "rejected" /\ job'.payload = "reason")
            /\ \A value \in {"0", "ready"} : ENABLED (Settle("fulfilled", value) /\ Resolve /\ Next /\ job'.status = "fulfilled" /\ job'.payload = value))
       /\ (Len(samples) < 2 => ENABLED (Read /\ Host /\ Next /\ Len(samples') = Len(samples) + 1))
       /\ (job.status = "pending" /\ job.waitedAs # Kind => ENABLED (ShowWaiting /\ Host /\ Next /\ job'.waitedAs = Kind))
       /\ (job.status = "rejected" => ENABLED (Fault /\ Host /\ Next /\ job'.phase = "failed"))
       /\ (Ready /\ Paired => IF Fresh THEN ENABLED (Commit /\ Host /\ Next /\ job'.phase = "done")
                              ELSE ENABLED (Retry /\ Host /\ Next /\ retried' /\ samples' = <<>>)))

====
