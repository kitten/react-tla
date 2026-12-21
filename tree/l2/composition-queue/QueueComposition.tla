---- MODULE QueueComposition ----
EXTENDS QueueSearch

VARIABLES span, renderClass, yieldFlag, walkPhase, begun, done, attempt, recorded,
          commitPhase, opened, laidOut, owed, passive, tree, finished,
          batchScreen, batchTicket, window, events, batchPaint,
          rootRequests, visible, attached, rootPhase, callbacks, painted, retired,
          seal, hasPassive

Depth == Width + 1
Nodes == [i \in 1..Depth |-> i]
Walk == INSTANCE RenderPhaseContract WITH MaxSize <- Depth, DeferredClasses <- Deferred,
         phase <- walkPhase
Commit == INSTANCE CommitPhaseContract WITH MaxTreeSize <- Depth, NodeIds <- 1..Depth,
           phase <- commitPhase, commits <- opened, layouts <- laidOut
Batch == INSTANCE RenderCommitContract WITH screen <- batchScreen, ticket <- batchTicket,
          painted <- batchPaint
Root == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- Urgent,
         requests <- rootRequests, phase <- rootPhase
Queue == INSTANCE UpdateQueueClassSelection WITH InitialValue <- <<>>, Apply <- AppendId,
          DeferredClasses <- Deferred, requests <- Ledger, acknowledged <- receipts,
          value <- screen, calculations <- {}, reserved <- selected
Reducer == INSTANCE UseReducerContract WITH Initialize <- LAMBDA arg: arg, Reduce <- AppendId
LastWrite == INSTANCE UseReducerContract WITH Initialize <- LAMBDA arg: arg, Reduce <- Show
Lanes == INSTANCE SchedulerEnvironment

walkVars == <<span, renderClass, yieldFlag, walkPhase, begun, done, attempt, recorded>>
commitVars == <<commitPhase, opened, laidOut, owed, passive, tree, finished>>
batchVars == <<batchScreen, batchTicket, window, events, batchPaint>>
rootVars == <<rootRequests, visible, attached, rootPhase, callbacks, painted, retired>>
fixed == <<inputs, hasPassive>>
jointVars == <<vars, walkVars, commitVars, batchVars, rootVars, seal, hasPassive>>

NoSeal == [owner |-> 0, cut |-> 0, classes |-> {}, base |-> {}, ids |-> <<>>]
Calls(ids) == [i \in DOMAIN ids |-> Call(ids[i])]
Ids(word) == {word[i] : i \in DOMAIN word}
Payload(i) == [children |-> <<>>, context |-> i]

\* Read the drained hook history at completion. Later arrivals append to
\* the queue; they cannot enter this completed offer.
CaptureSeal ==
  LET chosen == SelectSeq(durable, LAMBDA entry:
        entry.id < work.cut /\ (entry.id \in receipts \/ entry.lane \in selected))
  IN [owner |-> ticket, cut |-> work.cut, classes |-> selected, base |-> receipts,
      ids |-> [i \in DOMAIN chosen |-> chosen[i].id]]

BatchFrame(owner, ids) ==
  [id |-> owner, values |-> [i \in 1..Depth |-> IF i = 1 THEN ids ELSE 0]]
BatchOffer == BatchFrame(seal.owner, seal.ids)
RootOffer ==
  LET context == IF seal.ids = <<>> THEN 0 ELSE seal.ids[Len(seal.ids)]
  IN [id |-> Len(commits) + 1, applied |-> Ids(seal.ids), children |-> <<>>,
      context |-> context, contextReads |-> <<context, context>>, storeReads |-> <<0,0>>]

Log(kind) == [i \in 1..Depth |-> Batch!Event(Depth + 1 - i, 1, kind)]
Prior(kind) == IF Len(commits) > 1 THEN Log(kind) ELSE <<>>
MutationLog == IF commits = <<>> THEN <<>> ELSE Log("layout-clean")
PassiveLog == Prior("passive-clean") \o Log("passive-setup")

PilotInit ==
  /\ Init /\ Walk!Init /\ Commit!Init /\ Batch!Init /\ Root!Init
  /\ seal = NoSeal /\ hasPassive \in BOOLEAN

\* Only the extra host work is scheduled here. Each queue-changing step
\* is still a QueueSearch turn with its original arrival priority.
TrackWalk ==
  CASE ticket' > ticket -> Walk!Start(work'.class, Depth)
    [] canceled' # canceled -> Walk!Unwind
    [] ~yielded /\ yielded' -> begun = 1 /\ Walk!Yield
    [] work.stage = "paused" /\ work'.stage = "running" -> Walk!Resume
    [] work.stage = "running" /\ work'.stage = "sealed" -> Walk!Complete
    [] OTHER -> UNCHANGED walkVars

TrackCommit ==
  CASE ~committing /\ committing' ->
         /\ Commit!Begin(Nodes, hasPassive) /\ Batch!Begin(BatchOffer)
         /\ UNCHANGED <<rootVars, seal>>
    [] commits' # commits ->
         /\ Commit!Mutate /\ Batch!Mutation(MutationLog) /\ Root!Publication(RootOffer, MutationLog)
         /\ seal' = NoSeal
    [] Len(submitted') > Len(submitted) ->
         /\ Root!Request(Payload(Len(submitted')))
         /\ UNCHANGED <<commitVars, batchVars, seal>>
    [] OTHER ->
         /\ UNCHANGED <<commitVars, batchVars, rootVars>>
         /\ seal' = IF work.stage = "running" /\ work'.stage = "sealed" THEN CaptureSeal ELSE seal

CommitClear == commitPhase = "idle" /\ owed = 0 /\ painted = visible.id
QueueHost ==
  /\ CommitClear \/ committing
  /\ Turn /\ RecordTurn /\ UNCHANGED app
  /\ TrackWalk /\ TrackCommit

WalkHost ==
  /\ work.stage = "running"
  /\ \/ ticket = 1 /\ Walk!SetYield(TRUE)
     \/ (ticket # 1 \/ yielded \/ begun = 0) /\ Walk!Begin
  /\ UNCHANGED <<vars, commitVars, batchVars, rootVars, seal>>

CommitHost ==
  /\ \/ /\ Commit!Layout /\ Batch!Layout(Log("layout-setup"), passive)
        /\ Root!Layout(Log("layout-setup"), passive)
     \/ Commit!Flush /\ Batch!Passive(PassiveLog) /\ Root!Passive(PassiveLog)
     \/ UNCHANGED commitVars /\ owed = 0 /\ Batch!Paint /\ Root!Paint
  /\ UNCHANGED <<vars, walkVars, seal>>

FixedProjections == UNCHANGED <<walkVars, commitVars, batchVars, rootVars, seal>>
JointHost ==
  /\ UNCHANGED fixed
  /\ \/ QueueHost \/ WalkHost \/ CommitHost
     \/ CommitClear /\ Finished /\ Host /\ FixedProjections
JointClock == Clock /\ UNCHANGED fixed /\ FixedProjections
JointNetwork == Network /\ UNCHANGED fixed /\ FixedProjections
PilotNext == JointHost \/ JointClock \/ JointNetwork
PilotSpec == PilotInit /\ [][PilotNext]_jointVars
             /\ WF_jointVars(JointHost) /\ WF_jointVars(JointClock) /\ WF_jointVars(JointNetwork)

QueueAction ==
  CASE Len(submitted') > Len(submitted) ->
         LET id == Len(submitted')
         IN IF Kinds'[id] = Sync THEN Queue!SubmitUrgent(Call(id))
            ELSE Queue!SubmitDeferred(Call(id), Kinds'[id])
    [] ticket' > ticket -> Queue!Reserve({work'.class}, selected' \ {work'.class})
    [] canceled' # canceled -> Queue!Abort
    [] commits' # commits -> Queue!PublishReserved(work.cut, <<>>)
    [] OTHER -> UNCHANGED <<Ledger, receipts, screen, selected>>

\* @ref LLP 0461#b1
QueueProjection ==
  /\ [][Next]_vars
  /\ LedgerRefinement
  /\ Queue!Behavior(QueueAction)

\* @ref LLP 0461#b2
RenderBinding ==
  /\ attempt = ticket
  /\ (work # W!None =>
        /\ renderClass = work.class
        /\ span = Depth
        /\ walkPhase = CASE work.stage = "running" -> "open"
                         [] work.stage = "paused" -> "paused"
                         [] OTHER -> "finished"
        /\ (work.stage = "sealed" =>
              /\ recorded = ticket /\ done = span /\ seal.owner = ticket
              /\ seal.cut = work.cut /\ seal.classes = selected /\ seal.base = receipts))
  /\ (work = W!None => seal = NoSeal)
  /\ (Len(commits) > 0 => commits[Len(commits)].owner <= recorded)

\* @ref LLP 0461#b2
ReservationCut ==
  [][ /\ W!Frozen
      /\ (ticket' > ticket =>
            /\ work'.cut = Len(submitted) + 1
            /\ Lanes!RootChoice(Pending, work'.class, selected' \ {work'.class}, selected'))
      /\ (canceled' # canceled =>
            /\ canceled' = canceled \cup {ticket} /\ work.stage = "paused" /\ Sync \in Pending
            /\ walkPhase' = "unwound" /\ work' = W!None /\ UNCHANGED <<q, commits, recorded>>)
    ]_jointVars

\* @ref LLP 0461#pinned-lanes
JointPinnedLaneTurns == [][LaneTurn]_jointVars

\* @ref LLP 0461#b3
MutationReceipt ==
  [][ /\ (opened' > opened => /\ committing' /\ work.stage = "sealed"
                              /\ seal.owner = recorded /\ tree' = Nodes /\ UNCHANGED q
                              /\ passive' = hasPassive /\ owed' = (IF hasPassive THEN 1 ELSE 0))
      /\ ((commitPhase = "before-mutation" /\ commitPhase' = "mutation") <=> commits' # commits)
      /\ (commits' = commits => UNCHANGED <<receipts, screen>>)
      /\ (commits' # commits =>
            LET publication == commits'[Len(commits')]
            IN /\ opened = Len(commits')
               /\ publication.owner = seal.owner /\ publication.owner \notin canceled
               /\ publication.cut = seal.cut /\ publication.classes = seal.classes
               /\ publication.seen = seal.base /\ publication.ack = Ids(seal.ids)
               /\ publication.ids = seal.ids)
    ]_jointVars

\* Independently inspect the fields produced by BatchFrame, including
\* the gap in owner IDs after cancellation.
Carries(batch, receipt) ==
  /\ batch.id = receipt.owner /\ Len(batch.values) = Width + 1
  /\ batch.values[1] = receipt.ids
  /\ \A i \in 2..Len(batch.values) : batch.values[i] = 0

\* Begin retains the previous logs until mutation replaces them.
ExpectedPhase(kind) ==
  [i \in 1..Depth |-> [node |-> Depth - i + 1, slot |-> 1, kind |-> kind]]
ExpectedCallbacks ==
  LET again == Len(commits) > 1
      clean == IF again THEN ExpectedPhase("layout-clean") ELSE <<>>
      layout == IF rootPhase = "layout" THEN <<>> ELSE ExpectedPhase("layout-setup")
      prior == IF again THEN ExpectedPhase("passive-clean") ELSE <<>>
      tail == IF hasPassive /\ rootPhase = "settled"
              THEN prior \o ExpectedPhase("passive-setup") ELSE <<>>
  IN IF commits = <<>> THEN <<>> ELSE clean \o layout \o tail

\* @ref LLP 0461#b4
BatchPayload ==
  /\ (committing => Carries(batchTicket, seal))
  /\ (Len(commits) = 0 => batchScreen = Batch!Empty)
  /\ (Len(commits) > 0 => Carries(batchScreen, commits[Len(commits)]))
  /\ passive = (opened > 0 /\ hasPassive)
  /\ rootPhase = (CASE commitPhase = "mutation" -> "layout"
                        [] commitPhase = "idle" /\ owed = 1 -> "passive"
                        [] OTHER -> "settled")
  /\ window = (CASE commitPhase = "before-mutation" -> "mutation"
                    [] rootPhase = "settled" -> "idle"
                    [] OTHER -> rootPhase)
  /\ events = ExpectedCallbacks /\ callbacks = events
  /\ (rootPhase # "settled" => painted < Len(commits))
  /\ painted \in 0..Len(commits)
  /\ batchPaint = (IF painted = 0 THEN 0 ELSE commits[painted].owner)

\* @ref LLP 0461#b5
RootReceipts ==
  /\ rootRequests = [i \in DOMAIN submitted |-> [children |-> <<>>, context |-> i]]
  /\ visible.id = Len(commits)
  /\ visible.applied = receipts
  /\ visible.context = LastWrite!Fold(0, Calls(screen))
  /\ (visible.id > 0 => Root!Consistent(visible) /\ visible.storeReads = <<0, 0>>)

\* Reconstruct both histories independently of Draw and the current result.
SearchHistory ==
  LET typing == <<<<Urgent, 0, 0, Label(Urgent)>>>>
      initial == Append(typing, <<Final, 0, 0, Label(Final)>>)
      preview == Append(initial, <<Final, 0, Final, Label(Final)>>)
      started == <<C!Start(Final,0), C!View(TRUE,0)>>
      second == started \o <<C!Resolve(Final,Final), C!Start(Final+1,Final)>>
      final == IF policy = "failed" THEN 0 ELSE Final
      terminal == IF policy = "failed" THEN Append(started, C!Reject(Final,"error"))
                  ELSE second \o <<C!Resolve(Final+1,Final), C!View(FALSE,Final)>>
      histories == <<app.frames, app.events>>
  IN CASE app.phase = "idle" -> histories = <<<<>>,<<>>>>
       [] app.phase = "typing" -> histories = <<typing,<<>>>>
       [] app.phase \in {"timer","old","ready"} \/ policy = "empty" ->
            histories = <<initial,<<>>>>
       [] app.phase = "preview" -> histories = <<preview,started>>
       [] app.phase = "second" -> histories = <<preview,second>>
       [] OTHER -> /\ app.phase \in {"late","drained"}
                   /\ histories = <<Append(preview, <<Final, final, final, Label(Final)>>), terminal>>

\* @ref LLP 0461#b6
SearchBinding ==
  /\ Ticketed /\ EveryFrame /\ AtDrain /\ SearchHistory
  /\ (app.phase # "idle" => /\ Finished /\ painted = Len(commits)
                             /\ Urgent \in commits[Len(commits)].ack
                             /\ app.frames[1][1] = Urgent
                             /\ app.owner = commits[Len(commits)].owner)

\* @ref LLP 0461#b7
ReducerValue ==
  Finished => screen = Reducer!Fold(<<>>, Calls(AllIds))

\* @ref LLP 0461#b8
CanFinish ==
  /\ (Complete /\ CommitClear) \/ ENABLED (PilotNext /\ jointVars' # jointVars)
  /\ work.stage = "running" /\ walkPhase = "open" =>
       /\ ticket = 1 /\ ~yieldFlag =>
            ENABLED (WalkHost /\ JointHost /\ PilotNext /\ yieldFlag')
       /\ begun < Depth /\ (begun = 0 \/ yielded \/ ticket # 1) =>
            ENABLED (WalkHost /\ JointHost /\ PilotNext /\ begun' = begun + 1)

\* @ref LLP 0461#b8
PilotProgress == Serviced /\ <>(Complete /\ CommitClear)
====
