---- MODULE QueueSearch ----
EXTENDS Naturals, Sequences
CONSTANT Linked
VARIABLES submitted, receipts, screen, staged, sharedPending, durable, work,
          selected, ticket, canceled, yielded, committing, commits, arrival,
          policy, app, early, form, interrupted, turns
q == <<submitted, receipts, screen>>
h == <<staged, sharedPending, durable>>
control == <<work, selected, ticket, canceled, yielded, committing, commits>>
inputs == <<arrival, policy, early, form>>
vars == <<q, h, control, inputs, app, interrupted, turns>>
Sync == "sync"
Deferred == {"d","linked"}
Width == IF Linked THEN 2 ELSE 1
Urgent == Width + 1
Final == Urgent + 1
Call(i) == [id |-> i]
AppendId(ids, call) == Append(ids, call.id)
LanePolicy == INSTANCE JointLanePolicy
P == INSTANCE ConcurrentUpdatesContract
H == INSTANCE HookPendingBoundary
W == INSTANCE RootWorkBoundary
S == INSTANCE UpdateQueueClassSelection WITH InitialValue <- <<>>, Apply <- AppendId,
  DeferredClasses <- Deferred, requests <- <<>>, acknowledged <- {}, value <- <<>>,
  calculations <- {}, reserved <- {}
A == INSTANCE ActionQueueEnvironment WITH InitialValue <- <<>>, Apply <- AppendId
Show(previous, call) == call.id
C == INSTANCE ActionQueueEnvironment WITH InitialValue <- 0, Apply <- Show
Kinds == [i \in DOMAIN submitted |-> submitted[i].lane]
F == INSTANCE StarvationContract WITH offered <- Kinds, committed <- receipts
Waiting == DOMAIN submitted \ receipts
Pending == {Kinds[i] : i \in Waiting}
Finished == receipts = 1..Urgent
Initial == [phase |-> "idle", current |-> 1, result |-> 0, preview |-> 0,
            events |-> <<>>, frames |-> <<>>, resets |-> 0, owner |-> 0, replyAt |-> 0]
Init ==
  /\ arrival \in {"before","sealed","commit"}
  /\ policy \in {"new","return","empty","failed"}
  /\ early \in BOOLEAN /\ form \in BOOLEAN
  /\ P!Init /\ H!Init /\ W!Init
  /\ interrupted = <<"none", FALSE>>
  /\ turns = <<>>
  /\ selected = {} /\ ticket = 0 /\ canceled = {}
  /\ yielded = FALSE /\ committing = FALSE /\ commits = <<>> /\ app = Initial

\* Link dispatch and durable transfer to one receipt ledger. A sync arrival
\* before seal can discard this root's paused work. The later arrivals do
\* not move the captured cut of a sealed ticket.
AtInterrupt ==
  CASE arrival = "before" -> work.stage = "paused"
    [] arrival = "sealed" -> work.stage = "sealed" /\ ~committing
    [] OTHER -> committing
Due == Len(submitted) = Width /\ AtInterrupt
Submit ==
  /\ Len(submitted) < Width \/ Due
  /\ LET id == Len(submitted)+1
         kind == IF id = Urgent THEN Sync ELSE IF id = 1 THEN "d" ELSE "linked"
     IN /\ P!Dispatch(kind) /\ H!Dispatch([id |-> id, lane |-> kind])
  /\ interrupted' = IF Due THEN <<work.stage,committing>> ELSE interrupted
  /\ UNCHANGED control
Transfer == H!Transfer /\ UNCHANGED <<q, control>>
\* Selection uses the task lane for a continuation and
\* checks expansion only when a fresh render stack captures a ticket.
LaneWip == IF work.stage = "paused" THEN {work.class} ELSE {}
FirstLane == "d"
WrappedFirstLane == "linked"
SecondLane == CHOOSE lane \in Deferred : lane # FirstLane
LanePick == LanePolicy!Pick(Pending, LaneWip, FirstLane, SecondLane)
DeferredLeader == IF Linked THEN FirstLane ELSE "d"
LaneLinks == IF Linked THEN Pending \cap Deferred ELSE {}
LaneTurn ==
  /\ (ticket' > ticket =>
         /\ LanePick = {work'.class}
         /\ selected' = LanePolicy!Expand(LanePick, LaneLinks))
  /\ (canceled' # canceled => LaneWip # {} /\ LanePick # LaneWip)
  /\ (work.stage = "paused" /\ work'.stage = "running" => LanePick = LaneWip)

\* @ref LLP 0461#pinned-lanes
PinnedLaneTurns == [][LaneTurn]_vars

Reserve ==
  /\ Pending # {} /\ Len(submitted) >= Width
  /\ LET root == CHOOSE lane \in LanePick : TRUE
     IN /\ W!Capture(Len(submitted)+1, root)
        /\ selected' = LanePolicy!Expand(LanePick, LaneLinks)
  /\ H!Drain /\ ticket' = ticket + 1
  /\ UNCHANGED <<q, canceled, yielded, committing, commits>>

Yield ==
  /\ ~yielded /\ W!Pause /\ yielded' = TRUE
  /\ UNCHANGED <<q,h,selected,ticket,canceled,committing,commits>>
Resume ==
  /\ work.stage = "paused" /\ LanePick = LaneWip /\ W!Resume
  /\ UNCHANGED <<q,h,selected,ticket,canceled,yielded,committing,commits>>
Abort ==
  /\ work.stage = "paused" /\ LanePick # LaneWip
  /\ W!Release /\ selected' = {} /\ canceled' = canceled \cup {ticket}
  /\ UNCHANGED <<q,h,ticket,yielded,committing,commits>>
Seal ==
  /\ yielded /\ W!Seal
  /\ UNCHANGED <<q,h,selected,ticket,canceled,yielded,committing,commits>>
Begin ==
  /\ work.stage = "sealed" /\ ~committing /\ committing' = TRUE
  /\ UNCHANGED <<q,h,work,selected,ticket,canceled,yielded,commits>>
Publish ==
  /\ committing /\ P!Publication(work.cut, selected)
  /\ commits' = Append(commits, [owner |-> ticket, cut |-> work.cut, classes |-> selected,
              seen |-> receipts, ack |-> receipts', ids |-> screen'])
  /\ W!Release /\ committing' = FALSE /\ selected' = {}
  /\ UNCHANGED <<h,ticket,canceled,yielded>>
Turn ==
  IF Len(submitted) < Width \/ Due THEN Submit
  ELSE /\ UNCHANGED interrupted
       /\ IF staged # <<>> THEN Transfer
          ELSE Reserve \/ Yield \/ Resume \/ Abort \/ Seal \/ Begin \/ Publish

\* A finite caller policy. Input 1 is in flight. The intermediate input is
\* canceled by the final one before the debounce turn. Only a nonempty
\* final query submits two serial actions to this cohort.
Label(id) == IF id = 1 THEN "a" ELSE IF id = Urgent THEN "b"
             ELSE CASE policy = "empty" -> "" [] policy = "return" -> "a" [] OTHER -> "c"
Busy == app.phase \in {"preview","second"}
Frame(state) == <<state.current, state.result, state.preview, Label(state.current)>>
Draw(state) == [state EXCEPT !.frames = Append(app.frames, Frame(state))]
Complete == app.phase = "drained"
Type ==
  /\ app.phase = "idle"
  /\ app' = Draw([app EXCEPT !.phase = "typing", !.owner = ticket, !.current = Urgent])
Replace ==
  /\ app.phase = "typing"
  /\ app' = Draw([app EXCEPT !.phase = "timer", !.current = Final])
Timer ==
  /\ app.phase = "timer"
  /\ app' = [app EXCEPT !.phase = IF early THEN "old" ELSE "ready"]
Reply ==
  /\ app.phase \in {"old","late"}
  /\ LET accepted == app.current = 1
         phase == IF early THEN "ready" ELSE "drained"
         next == [app EXCEPT !.phase = phase, !.replyAt = Len(app.frames), !.result = IF accepted THEN 1 ELSE @]
     IN app' = IF accepted THEN Draw(next) ELSE next
Done == IF early THEN "drained" ELSE "late"
StartAction ==
  /\ app.phase = "ready"
  /\ IF Label(app.current) = "" THEN app' = [app EXCEPT !.phase = Done]
     ELSE app' = Draw([app EXCEPT !.phase = "preview", !.preview = Final,
               !.events = <<C!Start(Final,0), C!View(TRUE,0)>>])
Resolve ==
  /\ app.phase = "preview" /\ policy # "failed"
  /\ app' = [app EXCEPT !.phase = "second",
             !.events = @ \o <<C!Resolve(Final,Final), C!Start(Final+1,Final)>>]
Fail ==
  /\ app.phase = "preview" /\ policy = "failed"
  /\ app' = Draw([app EXCEPT !.phase = Done, !.preview = 0,
                   !.events = Append(@, C!Reject(Final,"error"))])
Finish ==
  /\ app.phase = "second"
  /\ app' = Draw([app EXCEPT !.phase = Done, !.preview = Final, !.result = Final,
                   !.resets = IF form THEN 1 ELSE 0,
                   !.events = @ \o <<C!Resolve(Final+1,Final), C!View(FALSE,Final)>>])

\* Each receipt concerns the single available root. Time is the ordinal
\* of the observed scheduler event. Neither fiber fields nor elapsed
\* time belong to this projection.
RecordTurn ==
  LET event == CASE Len(submitted') > Len(submitted) -> <<"schedule", Kinds'[Len(submitted')]>>
                 [] ticket' > ticket -> <<"start", work'.class>>
                 [] ~yielded /\ yielded' -> <<"yield", work.class>>
                 [] canceled' # canceled -> <<"cancel", work.class>>
                 [] work.stage = "paused" /\ work'.stage = "running" -> <<"continue", work.class>>
                 [] commits' # commits -> <<"finish", work.class>>
                 [] OTHER -> <<>>
  IN turns' = IF event = <<>> THEN turns ELSE Append(turns, event)
Host == (Turn /\ UNCHANGED app /\ RecordTurn) \/
        (Finished /\ (Type \/ Replace \/ StartAction \/ Finish) /\ UNCHANGED <<q,h,control,interrupted,turns>>)
Clock == Finished /\ Timer /\ UNCHANGED <<q,h,control,interrupted,turns>>
Network == Finished /\ (Reply \/ Resolve \/ Fail) /\ UNCHANGED <<q,h,control,interrupted,turns>>
Next == UNCHANGED inputs /\ (Host \/ Clock \/ Network)
Spec == Init /\ [][Next]_vars /\ WF_vars(Host /\ UNCHANGED inputs)
                              /\ WF_vars(Clock /\ UNCHANGED inputs)
                              /\ WF_vars(Network /\ UNCHANGED inputs)

Ledger == [i \in DOMAIN submitted |-> A!Request(Call(i),{Kinds[i]},<<>>)]
Checks(c) ==
  /\ c.owner \notin canceled
  /\ c.ack = c.seen \cup {i \in 1..(c.cut-1) : Kinds[i] \in c.classes}
  /\ A!Receipt(Ledger, c.seen, c.classes, c.cut, <<>>,
                [i \in DOMAIN c.ids |-> Call(c.ids[i])], c.ids)
  /\ c.ids = SelectSeq([i \in DOMAIN submitted |-> i], LAMBDA i: i \in c.ack)
Words == [i \in DOMAIN commits |-> commits[i].ids]
Completions == <<<<1,0>>>> \o [i \in DOMAIN commits |->
                 IF Urgent \in commits[i].ack THEN <<Urgent,0>> ELSE <<1,1>>]
AllIds == [i \in 1..Urgent |-> i]
First == IF arrival = "before" THEN <<Urgent>> ELSE [i \in 1..Width |-> i]
Expected == <<First, AllIds>>
ServiceWord ==
  <<<<"schedule","d">>>> \o (IF Linked THEN <<<<"schedule","linked">>>> ELSE <<>>)
  \o <<<<"start",DeferredLeader>>, <<"yield",DeferredLeader>>>>
  \o (IF arrival = "before"
      THEN <<<<"schedule",Sync>>, <<"cancel",DeferredLeader>>, <<"start",Sync>>, <<"finish",Sync>>,
             <<"start",DeferredLeader>>, <<"finish",DeferredLeader>>>>
      ELSE <<<<"continue",DeferredLeader>>, <<"schedule",Sync>>, <<"finish",DeferredLeader>>,
             <<"start",Sync>>, <<"finish",Sync>>>>)

\* @ref LLP 0449#b2
Ticketed ==
  /\ durable \o sharedPending \o staged = submitted
  /\ (Len(submitted) = Urgent =>
        interrupted = <<IF arrival = "before" THEN "paused" ELSE "sealed",arrival = "commit">>)
  /\ (selected # {} =>
       S!AdmissibleSelection({Kinds[i] : i \in {j \in Waiting : j < work.cut}},
                             {work.class}, selected \ {work.class}))
  /\ \A i \in DOMAIN commits : Checks(commits[i]) /\ commits[i].owner = i + (IF arrival = "before" THEN 1 ELSE 0)
  /\ Words = SubSeq(Expected,1,Len(commits))
  /\ turns = SubSeq(ServiceWord,1,Len(turns))
  /\ (Finished => /\ Words = Expected /\ canceled = (IF arrival = "before" THEN {1} ELSE {})
                   /\ turns = ServiceWord /\ work = W!None /\ ~committing)

\* @ref LLP 0449#b2
ServiceEnabled == Complete \/ ENABLED Next

\* @ref LLP 0449#b2
LedgerRefinement ==
  /\ P!Behavior((\E lane \in Deferred \cup {Sync} : P!Dispatch(lane)) \/
                  P!Publication(work.cut,selected))
  /\ F!Behavior((\E lane \in Deferred \cup {Sync} : F!Offer(lane)) \/
                  F!Publish(receipts' \ receipts))

\* The independent expected history uses the caller's input word. Reading
\* frame fields back from Draw would hide an omitted publication or value.
FrameCount ==
  CASE app.phase = "idle" -> 0
    [] app.phase = "typing" -> 1
    [] app.phase \in {"timer","old","ready"} -> 2
    [] app.phase \in {"preview","second"} -> 3
    [] OTHER -> IF policy = "empty" THEN 2 ELSE 4
ExpectedFrame(i) ==
  LET label == CASE policy = "empty" -> "" [] policy = "return" -> "a" [] OTHER -> "c"
      result == IF i = 4 /\ policy \in {"new","return"} THEN Final ELSE 0
  IN IF i = 1 THEN <<Urgent,0,0,"b">>
     ELSE <<Final,result,IF i = 3 THEN Final ELSE result,label>>

\* ActionWord checks seriality. This caller also fixes the result of
\* each callback and the observed views before and after settlement.
ExpectedEvents ==
  LET started == <<C!Start(Final, 0), C!View(TRUE, 0)>>
      second == started \o <<C!Resolve(Final, Final), C!Start(Final+1, Final)>>
  IN CASE FrameCount < 3 -> <<>>
       [] app.phase = "preview" -> started
       [] app.phase = "second" -> second
       [] policy = "failed" -> Append(started, C!Reject(Final, "error"))
       [] OTHER -> second \o <<C!Resolve(Final+1, Final), C!View(FALSE, Final)>>
ReplyCut ==
  IF early THEN IF app.phase \in {"ready","preview","second","drained"} THEN 2 ELSE 0
  ELSE IF Complete THEN FrameCount ELSE 0

\* @ref LLP 0449#b3
EveryFrame ==
  /\ app.events = ExpectedEvents
  /\ app.replyAt = ReplyCut
  /\ (FrameCount < 4 => app.resets = 0)
  /\ app.frames = [i \in 1..FrameCount |-> ExpectedFrame(i)]
  /\ (FrameCount > 0 => LET last == app.frames[FrameCount] IN
        <<app.current,app.result,app.preview>> = <<last[1],last[2],last[3]>>)
  /\ \A i \in DOMAIN app.frames : LET row == app.frames[i] IN row[2] \in {0,row[1]}
  /\ (app.phase # "idle" => app.owner = ticket /\ Finished)
  /\ C!OptimisticView(app.result, IF Busy THEN <<Call(app.current)>> ELSE <<>>, app.preview)

\* @ref LLP 0449#b3
AtDrain ==
  Complete =>
    /\ app.current = Final
    /\ app.replyAt = (IF early THEN 2 ELSE Len(app.frames))
    /\ app.result = (IF policy \in {"new","return"} THEN Final ELSE 0)
    /\ app.resets = (IF form /\ app.result # 0 THEN 1 ELSE 0)
    /\ IF policy = "empty" THEN app.events = <<>>
       ELSE C!ActionWord(<<Final, Final+1>>,app.events)

\* @ref LLP 0449#b4
Serviced ==
  /\ <>Complete
  /\ F!Progress(Sync)
  /\ F!Progress("d")
  /\ (Linked => F!Progress("linked"))
====
