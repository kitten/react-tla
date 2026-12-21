---- MODULE CompositionCohort ----
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS Participants, Span
ASSUME Participants \in {1, 2} /\ Span \in 2..3

VARIABLES span, renderClass, yieldFlag, phase, begun, done, attempt, recorded
VARIABLES queue, acknowledged, queueWord, calculations
VARIABLES requests, visible, attached, rootPhase, callbacks, painted, retired
VARIABLES view, started, completed, slot, dropped, staleDelivered, history, arrival

walkVars == <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded>>
queueVars == <<queue, acknowledged, queueWord, calculations>>
rootVars == <<requests, visible, attached, rootPhase, callbacks, painted, retired>>
viewVars == <<view, completed, history>>
workVars == <<slot, dropped, staleDelivered>>
vars == <<walkVars, queueVars, rootVars, viewVars, workVars, started, arrival>>

Sync == "sync"
Deferred == IF Participants = 1 THEN {"d1"} ELSE {"d1", "d2"}
Urgent == Participants + 2
ParticipantIds == 2..(Urgent - 1)
LanePolicy == INSTANCE JointLanePolicy
P == INSTANCE RenderPhaseContract WITH MaxSize <- Span, DeferredClasses <- Deferred
AppendId(word, call) == Append(word, call.id)
Q == INSTANCE UpdateQueueContract WITH InitialValue <- <<>>, Apply <- AppendId,
        requests <- queue, value <- queueWord
R == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0, phase <- rootPhase
V == INSTANCE SuspenseTransitionsContract WITH visible <- view
T == INSTANCE TransitionsContract WITH Values <- {}, Requests <- {}, MaxCallbackCount <- 0,
        MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- 0
S == INSTANCE UpdateQueueClassSelection WITH InitialValue <- <<>>, Apply <- AppendId,
        DeferredClasses <- Deferred, requests <- queue, value <- queueWord, reserved <- {}

NoReply == [owner |-> 0, ids |-> {}, payload |-> 0]
NoSeal == [view |-> "empty", evidence |-> NoReply]
NoSlot == [owner |-> 0, cut |-> 0, root |-> "none", classes |-> {}, ids |-> {},
           paused |-> FALSE, reply |-> NoReply, seal |-> NoSeal]
Init ==
  /\ P!Init /\ Q!Init /\ R!Init /\ V!Init
  /\ started = {} /\ completed = {} /\ history = <<>>
  /\ slot = NoSlot /\ dropped = NoReply /\ staleDelivered = FALSE
  /\ arrival \in {"paused", "sealed"}

Call(id) == [id |-> id, wrapped |-> id \in ParticipantIds]
Class(id) == CASE id = 2 -> "d1" [] id = 3 /\ Participants = 2 -> "d2" [] OTHER -> Sync
Children == <<<<"boundary", "item">>>>
NamedChildren == <<<<Children[1], 1>>>>
Rest == rootPhase = "settled" /\ painted = visible.id
UnsentUrgent == Len(queue) = Urgent - 1
FirstDeferred == UnsentUrgent /\ slot.root \in Deferred
ArrivalPhase == IF arrival = "paused" THEN "paused" ELSE "finished"

\* One issue owns both ledger positions and, for a wrapped call, cohort entry.
Issue ==
  /\ CASE Len(queue) = 0 -> TRUE
       [] Len(queue) < Urgent - 1 -> 1 \in completed /\ Rest
       [] UnsentUrgent -> FirstDeferred /\ phase = ArrivalPhase
       [] OTHER -> FALSE
  /\ LET id == Len(queue) + 1
         call == Call(id)
     IN /\ Q!Submit(call, Class(id), calculations)
        /\ R!Request([children |-> Children, context |-> id])
        /\ started' = IF call.wrapped THEN started \cup {id} ELSE started
  /\ UNCHANGED <<walkVars, viewVars, workVars>>

LiveAt(cut, doneIds) == (1..(cut - 1)) \ doneIds
ClassesOf(ids) == UNION {queue[i].classes : i \in ids}
SelectedIds(ids, classes) == {i \in ids : queue[i].classes \cap classes # {}}
\* Both pending transition classes are linked by the alternate caller.
\* A paused stack keeps its task lane, distinct from its captured classes.
LanePending == ClassesOf(LiveAt(Len(queue) + 1, completed))
LaneWip == IF phase = "paused" THEN {slot.root} ELSE {}
FirstLane == "d1"
WrappedFirstLane == "d2"
SecondLane == IF FirstLane = "d1" THEN "d2" ELSE "d1"
LanePick == LanePolicy!Pick(LanePending, LaneWip, FirstLane, SecondLane)
\* Test-only configuration override for the original symbolic envelope.
EnvelopePick ==
  IF Sync \in LanePending THEN {Sync}
  ELSE IF LaneWip # {} THEN LaneWip ELSE LanePending
LaneTurn ==
  /\ (attempt' # attempt =>
        /\ LanePick = {slot'.root}
        /\ slot'.classes = LanePolicy!Expand(LanePick, LanePending \cap Deferred)
        /\ (phase = "paused" => LanePick # LaneWip))
  /\ (phase = "paused" /\ phase' = "open" /\ attempt' = attempt =>
        LanePick = LaneWip)

Selection(root, live) == LanePolicy!Expand({root}, ClassesOf(live) \cap Deferred)
Capture(root) ==
  LET cut == Len(queue) + 1
      live == LiveAt(cut, completed)
      classes == Selection(root, live)
  IN [NoSlot EXCEPT !.owner = attempt + 1, !.cut = cut, !.root = root,
                    !.classes = classes, !.ids = SelectedIds(live, classes)]
Preempt == phase = "paused" /\ LanePick # LaneWip

PermitYield == 1 \in completed /\ P!SetYield(TRUE) /\ UNCHANGED workVars
Start ==
  /\ slot = NoSlot /\ Rest
  /\ Len(queue) = 1 \/ (Len(queue) >= Urgent - 1 /\ yieldFlag)
  /\ \E root \in LanePick :
       /\ P!Start(root, Span)
       /\ slot' = Capture(root)
  /\ UNCHANGED <<dropped, staleDelivered>>
ReplyFor(work) ==
  [owner |-> work.owner, ids |-> work.ids,
   payload |-> CHOOSE i \in work.ids : \A j \in work.ids : j <= i]
Restart ==
  /\ Preempt
  /\ \E root \in LanePick :
       /\ P!Restart(root, Span)
       /\ dropped' = ReplyFor(slot) /\ slot' = Capture(root)
  /\ UNCHANGED staleDelivered
Walk ==
  /\ begun = 0 \/ ~FirstDeferred \/ slot.paused
  /\ P!Begin /\ UNCHANGED workVars
Pause ==
  /\ FirstDeferred /\ begun = 1 /\ ~slot.paused /\ P!Yield
  /\ slot' = [slot EXCEPT !.paused = TRUE]
  /\ UNCHANGED <<dropped, staleDelivered>>
Resume ==
  /\ ~Preempt /\ arrival = "sealed" /\ P!Resume
  /\ UNCHANGED workVars

NeedsReply == slot.ids = {1} \/ slot.ids \subseteq acknowledged
WorkKind(root) == IF root = Sync THEN "urgent" ELSE "transition"
Seal ==
  /\ ~NeedsReply \/ slot.reply # NoReply
  /\ P!Complete
  /\ LET received == slot.reply
         selectedView == IF received # NoReply THEN "content"
                         ELSE IF slot.root = Sync THEN "fallback" ELSE view.view
     IN slot' = [slot EXCEPT !.seal = [view |-> selectedView, evidence |-> received]]
  /\ UNCHANGED <<dropped, staleDelivered>>
Render ==
  /\ PermitYield \/ Start \/ Restart \/ Walk \/ Pause \/ Resume \/ Seal
  /\ UNCHANGED <<queueVars, rootVars, viewVars, started>>

Receive(packet) ==
  slot' = IF packet.owner = slot.owner /\ slot.seal = NoSeal
          THEN [slot EXCEPT !.reply = packet] ELSE slot
CurrentReply ==
  /\ slot # NoSlot /\ slot.seal = NoSeal /\ slot.reply = NoReply
  /\ ~(FirstDeferred /\ arrival = "paused")
  /\ Receive(ReplyFor(slot)) /\ UNCHANGED staleDelivered
StaleReply ==
  /\ dropped # NoReply /\ ~staleDelivered
  /\ Receive(dropped) /\ staleDelivered' = TRUE
Network ==
  /\ CurrentReply \/ StaleReply
  /\ UNCHANGED <<walkVars, queueVars, rootVars, viewVars, dropped, started>>

RootFrame(ids) ==
  LET context == R!LastRequest(ids).context
  IN [id |-> visible.id + 1, applied |-> ids, children |-> NamedChildren,
      context |-> context, contextReads |-> <<context, context>>, storeReads |-> <<0, 0>>]
ViewFrame(kind, ready) ==
  IF ready THEN LET val == slot.seal.evidence.payload
                IN V!Frame(slot.seal.view, 1, val, FALSE, val, 10, 10, FALSE)
  ELSE [view EXCEPT !.view = slot.seal.view, !.pending = kind = "transition"]
Publish ==
  /\ slot.seal # NoSeal /\ ~FirstDeferred
  /\ Q!Publish(slot.classes, slot.cut, <<>>)
  /\ R!Publication(RootFrame(acknowledged'), <<>>)
  /\ LET kind == WorkKind(renderClass)
         ready == slot.seal.evidence # NoReply
         finished == completed' \cap started
     IN /\ completed' = IF ready THEN completed \cup slot.ids ELSE completed
        /\ view' = ViewFrame(kind, ready)
        /\ history' = Append(history, [work |-> slot, walk |-> recorded, kind |-> kind,
                  before |-> view, after |-> view', ready |-> ready, seen |-> acknowledged,
                  ack |-> acknowledged', word |-> queueWord', applied |-> visible'.applied,
                  started |-> started, prior |-> completed, finished |-> finished,
                  shown |-> IF started = finished THEN {} ELSE started])
  /\ slot' = NoSlot
  /\ UNCHANGED <<walkVars, dropped, staleDelivered, started>>
CommitTail ==
  /\ visible.id > 0
  /\ R!Layout(<<>>, history[Len(history)].kind = "urgent") \/ R!Passive(<<>>) \/ R!Paint
  /\ UNCHANGED <<walkVars, queueVars, viewVars, workVars, started>>

Arrivals == Issue /\ UNCHANGED arrival
Host == (Render \/ Publish \/ CommitTail) /\ UNCHANGED arrival
Replies == Network /\ UNCHANGED arrival
Next == Arrivals \/ Host \/ Replies
Spec == Init /\ [][Next]_vars /\ WF_vars(Arrivals) /\ WF_vars(Host) /\ WF_vars(Replies)

\* @ref LLP 0475#pinned-lanes
PinnedLaneTurns == [][LaneTurn]_vars

Eligible(work, doneIds) ==
  LET live == LiveAt(work.cut, doneIds)
  IN /\ S!AdmissibleSelection(ClassesOf(live), {work.root}, work.classes \ {work.root})
     /\ work.root \in work.classes
     /\ work.ids = SelectedIds(live, work.classes)
     /\ (work.root \in Deferred => work.classes = ClassesOf(live))

\* The arrival window is checked against the walk before the issue.
UrgentWindow ==
  /\ Len(queue) = Urgent - 1 /\ slot.root \in Deferred /\ slot.paused
  /\ IF arrival = "paused" THEN phase = "paused" /\ slot.seal = NoSeal
     ELSE phase = "finished" /\ slot.seal # NoSeal

\* @ref LLP 0475#b1 @ref LLP 0475#b5 @invariant INV-COHORTCUT
CaptureUsesSubmissionCut ==
  [][ /\ (attempt' # attempt =>
           /\ rootPhase = "settled" /\ painted = visible.id
           /\ slot'.cut = Len(queue) + 1)
      /\ (Len(queue) < Urgent /\ Len(queue') = Urgent =>
           UrgentWindow /\ UNCHANGED <<walkVars, slot>>)
      /\ (slot'.owner = slot.owner => slot'.cut = slot.cut)
    ]_vars

\* @ref LLP 0475#b1
WorkClassAndPreemption ==
  /\ \A i \in DOMAIN queue :
       /\ T!Scope(1, TRUE, queue[i].call.wrapped, queue[i].classes \subseteq Deferred)
       /\ (i \in started) = queue[i].call.wrapped
  /\ (slot # NoSlot => /\ slot.owner = attempt /\ slot.root = renderClass
                        /\ Eligible(slot, completed))
  /\ (arrival = "paused" /\ Len(queue) = Urgent /\ slot.cut = Urgent /\ slot.root \in Deferred
      => phase = "paused")
  /\ \A i \in DOMAIN history :
       LET row == history[i]
       IN /\ Eligible(row.work, row.prior)
          /\ row.work.owner # dropped.owner
          /\ (i > 1 => history[i - 1].work.owner < row.work.owner)
  /\ (Len(queue) = Urgent /\ Len(history) >= 2 =>
       IF arrival = "paused" THEN /\ dropped.owner > history[1].work.owner
                                   /\ history[2].work.root = Sync
       ELSE /\ dropped = NoReply /\ history[2].work.root \in Deferred
            /\ history[2].work.cut = Urgent)

HistoryStep ==
  IF visible' = visible THEN UNCHANGED <<history, view, completed, acknowledged, queueWord>>
  ELSE /\ slot.seal # NoSeal /\ slot' = NoSlot
       /\ Len(history') = Len(history) + 1
       /\ LET row == history'[Len(history')]
          IN /\ SubSeq(history', 1, Len(history)) = history
             /\ row.work = slot /\ row.walk = recorded
             /\ row.before = view /\ row.after = view'
             /\ row.seen = acknowledged /\ row.ack = acknowledged'
             /\ row.word = queueWord' /\ row.applied = visible'.applied
             /\ row.started = started /\ row.prior = completed
             /\ row.finished = completed' \cap started

OwnedReply(work, packet) ==
  /\ packet.owner = work.owner /\ packet.ids = work.ids
  /\ packet.payload \in work.ids
  /\ \A id \in work.ids : id <= packet.payload

\* A matching packet cannot establish which delivery installed it.
ReplyStep ==
  /\ (staleDelivered' # staleDelivered =>
       /\ ~staleDelivered /\ dropped # NoReply
       /\ UNCHANGED <<walkVars, queueVars, rootVars, viewVars, slot, dropped, started, arrival>>)
  /\ IF slot'.owner # slot.owner
     THEN /\ slot'.reply = NoReply
          /\ IF slot # NoSlot /\ slot' # NoSlot
             THEN dropped = NoReply /\ OwnedReply(slot, dropped')
             ELSE UNCHANGED dropped
     ELSE /\ UNCHANGED dropped
          /\ (slot'.reply # slot.reply =>
               /\ slot # NoSlot /\ slot.reply = NoReply /\ slot.seal = NoSeal
               /\ ~(FirstDeferred /\ arrival = "paused")
               /\ OwnedReply(slot, slot'.reply)
               /\ slot' = [slot EXCEPT !.reply = slot'.reply]
               /\ UNCHANGED <<walkVars, queueVars, rootVars, viewVars, staleDelivered, started, arrival>>)

\* Only a first offer with new IDs after the mount may block.
MaySeal == slot.reply # NoReply \/ (slot.ids # {1} /\ slot.ids \ acknowledged # {})

\* @ref LLP 0475#b2 @ref LLP 0475#b3 @ref LLP 0475#b4 @ref LLP 0475#b5 @invariant INV-COHORTSEAL
SealUsesReceivedReply ==
  [][ /\ HistoryStep /\ ReplyStep
      /\ IF recorded' # recorded
         THEN /\ slot'.owner = slot.owner /\ slot'.seal # NoSeal
              /\ slot'.seal.evidence = slot.reply
              /\ MaySeal
         ELSE (slot'.seal # NoSeal => /\ slot'.owner = slot.owner /\ slot'.seal = slot.seal)
    ]_vars

\* @ref LLP 0475#b2 @invariant INV-COHORTOWNER
SelectedViewAndOwner ==
  /\ (slot.reply # NoReply => OwnedReply(slot, slot.reply) /\ slot.reply.owner # dropped.owner)
  /\ \A i \in DOMAIN history :
       LET row == history[i]
           work == row.work
           evidence == work.seal.evidence
       IN /\ row.walk = work.owner
          /\ (evidence # NoReply => OwnedReply(work, evidence) /\ evidence.owner # dropped.owner)
          /\ row.kind = IF work.root = Sync THEN "urgent" ELSE "transition"
          /\ row.ready = (evidence # NoReply)
          /\ row.after.view = work.seal.view
          /\ V!Allows(row.before, row.after, row.kind, row.ready)
          /\ IF row.ready
             THEN row.after.identity = 1 /\ row.after.value = evidence.payload
             ELSE IF work.root = Sync THEN row.after.view = "fallback" ELSE row.after.view = row.before.view

\* @ref LLP 0475#b3
AppliedReceiptsAndResult ==
  \A i \in DOMAIN history :
    LET row == history[i]
        cut == row.work.cut
        ids == (1..(cut - 1))
        expected == row.seen \cup SelectedIds(ids, row.work.classes)
    IN /\ row.seen = IF i = 1 THEN {} ELSE history[i - 1].ack
       /\ row.ack = expected /\ row.applied = expected
       /\ row.word = SelectSeq([j \in ids |-> j], LAMBDA j: j \in expected)
       /\ row.ready = (row.work.seal.evidence # NoReply)
       /\ (row.ready => OwnedReply(row.work, row.work.seal.evidence))
       /\ V!Allows(row.before, row.after, row.kind, row.ready)
       /\ row.after.identity = IF row.ready THEN 1 ELSE row.before.identity
       /\ row.after.value = IF row.ready THEN row.work.seal.evidence.payload ELSE row.before.value
       /\ row.work.ids \subseteq row.applied

\* @ref LLP 0475#b4 @invariant INV-COHORTFINISH
MembershipAndFinish ==
  /\ DOMAIN requests = DOMAIN queue
  /\ \A i \in DOMAIN requests : requests[i].context = queue[i].id
  /\ started = {i \in DOMAIN queue : queue[i].call.wrapped}
  /\ \A i \in DOMAIN history :
       LET row == history[i]
           previous == IF i = 1 THEN {} ELSE history[i - 1].finished
           evidence == row.work.seal.evidence
           newlyFinished == IF evidence = NoReply THEN {} ELSE row.work.ids \cap row.started
       IN /\ row.started = {j \in 1..(row.work.cut - 1) : queue[j].call.wrapped}
          /\ (evidence # NoReply => OwnedReply(row.work, evidence))
          /\ row.finished = previous \cup newlyFinished
          /\ row.finished \subseteq row.started \cap row.applied
          /\ T!Pending(row.started, row.started \ row.finished, row.shown)
          /\ (row.started = row.finished => row.shown = {})

Drained ==
  /\ Len(queue) = Urgent /\ completed = DOMAIN queue /\ acknowledged = DOMAIN queue
  /\ Rest /\ slot = NoSlot /\ (dropped # NoReply => staleDelivered)

\* @ref LLP 0475#b5
Serviced == <>Drained
\* @ref LLP 0475#b5
CompositionCohortEnabled ==
  /\ Drained \/ ENABLED (Next /\ vars' # vars)
  /\ (Len(queue) = 0
      \/ (Len(queue) \in 1..(Urgent - 2) /\ Rest /\ 1 \in completed)
      \/ UrgentWindow) => ENABLED (Issue /\ Arrivals /\ Next /\ Len(queue') = Len(queue) + 1)
  /\ ~yieldFlag /\ phase # "paused" /\ 1 \in completed =>
       ENABLED (PermitYield /\ Host /\ Next)
  /\ rootPhase = "settled" /\ painted = visible.id /\ slot = NoSlot
     /\ (Len(queue) = 1 \/ (yieldFlag /\ Len(queue) >= Urgent - 1)) =>
       \A lane \in LanePick : ENABLED (Start /\ Host /\ Next /\ renderClass' = lane /\ attempt' = attempt + 1)
  /\ Preempt =>
       \A lane \in LanePick : ENABLED (Restart /\ Host /\ Next /\ renderClass' = lane)
  /\ phase = "open" /\ begun < span /\ (slot.paused \/ ~FirstDeferred \/ begun = 0) =>
       ENABLED (Walk /\ Host /\ Next)
  /\ phase = "open" /\ begun = 1 /\ FirstDeferred /\ ~slot.paused =>
       ENABLED (Pause /\ Host /\ Next)
  /\ phase = "paused" /\ arrival = "sealed" /\ ~Preempt =>
       ENABLED (Resume /\ Host /\ Next)
  /\ phase = "open" /\ begun = span /\ MaySeal =>
       ENABLED (Seal /\ Host /\ Next /\ slot'.seal # NoSeal)
  /\ ~FirstDeferred /\ slot.seal # NoSeal => ENABLED (Publish /\ Host /\ Next)
  /\ rootPhase = "layout" => ENABLED (CommitTail /\ Host /\ Next /\ rootPhase' # "layout")
  /\ rootPhase = "passive" => ENABLED (CommitTail /\ Host /\ Next /\ rootPhase' = "settled")
  /\ painted < visible.id /\ rootPhase # "layout" =>
       ENABLED (CommitTail /\ Host /\ Next /\ painted' = visible.id)
  /\ slot # NoSlot /\ slot.reply = NoReply /\ slot.seal = NoSeal /\
       (arrival # "paused" \/ ~FirstDeferred) =>
         ENABLED (CurrentReply /\ Replies /\ Next /\ slot'.reply # NoReply)
  /\ ~staleDelivered /\ dropped # NoReply =>
       ENABLED (StaleReply /\ Replies /\ Next /\ staleDelivered')

====
