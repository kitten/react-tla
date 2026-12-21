---- MODULE ReplayBatchComposition ----
EXTENDS Integers, Sequences

CONSTANTS MaxSlots, ChangeDeps
VARIABLES s, placed, mounted, stage, cause, kinds, deps, previous, installed, layout, passives
VARIABLES screen, ticket, window, events, painted
VARIABLES target, held, refWindow
VARIABLES phase, commits, layouts, owed, passive, tree, finished

E == INSTANCE EffectsContract WITH MaxDep <- 1
K == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- s
F == INSTANCE EffectsRefsContract WITH published <- target, refValue <- held, window <- refWindow
I == INSTANCE CommitPhaseContract WITH MaxTreeSize <- 1, NodeIds <- {1}
W == INSTANCE RenderCommitContract
Add(value, action) == value + action
Identity(value) == value
U == INSTANCE UseReducerContract WITH Initialize <- Identity, Reduce <- Add

ev == <<placed, mounted, stage, cause, kinds, deps, previous, installed, layout, passives>>
fv == <<target, held, refWindow>>
iv == <<phase, commits, layouts, owed, passive, tree, finished>>
wv == <<screen, ticket, window, events, painted>>
vars == <<s, ev, fv, iv, wv>>

Shapes == IF MaxSlots = 2 THEN {<<"layout", "passive">>}
          ELSE {<<"layout", "passive", "layout">>, <<"passive", "layout", "passive">>}
Batches == IF MaxSlots = 2 THEN {<<1>>} ELSE {<<1, 2>>, <<2, 1>>}
Validating == s.dev /\ s.strict
ReplayStages == {"replay-layout-clean", "replay-passive-clean", "replay-layout-setup", "replay-passive-setup"}
OperationId == IF s.op = "mount" THEN 1 ELSE 2
OwesPassive == s.op = "mount" \/ s.changeDeps
DepValues == [i \in E!Slots |-> IF s.op = "update" /\ s.changeDeps THEN 1 ELSE 0]
Owner == "root-owner"
NoReceipt == [owner |-> "", callback |-> <<>>, actions |-> <<>>]

Init ==
  /\ E!Init /\ F!Init /\ I!Init /\ W!Init
  /\ \E dev, strict \in BOOLEAN, path \in {"ordinary", "dispatch", "write"},
        shape \in Shapes, source \in E!Slots, input \in Batches, changed \in ChangeDeps :
       s = [dev |-> dev, strict |-> strict, path |-> path, shape |-> shape,
            source |-> source, input |-> input, changeDeps |-> changed,
            pc |-> "place", op |-> "mount", val |-> 0, trace |-> <<>>,
            mount |-> <<>>, update |-> <<>>, publications |-> <<>>, rawRef |-> "clear",
            receipt |-> NoReceipt, admitted |-> <<>>, cell |-> 0, store |-> 0, writer |-> <<>>, sampled |-> 0]

Mark(origin, kind, site, slot, value) ==
  [origin |-> origin, kind |-> kind, site |-> site, slot |-> slot, value |-> value]

Decode(log, site) ==
  LET codes == SelectSeq(log, LAMBDA code: code # 0)
  IN [i \in DOMAIN codes |->
    LET clean == codes[i] <= MaxSlots
        slot == IF clean THEN codes[i] ELSE codes[i] - MaxSlots
    IN Mark("ordinary", IF clean THEN "cleanup" ELSE "setup", site,
            slot, IF clean THEN previous[slot] ELSE deps[slot])]

LayoutClean == SelectSeq(Decode(layout, "layout"), LAMBDA e: e.kind = "cleanup")
LayoutSetup == SelectSeq(Decode(layout, "layout"), LAMBDA e: e.kind = "setup")
PassiveLog == Decode(passives, "passive")
HostLog(log) ==
  [i \in DOMAIN log |->
    LET e == log[i]
        kind == IF e.site = "layout" THEN (IF e.kind = "cleanup" THEN "layout-clean" ELSE "layout-setup")
                ELSE (IF e.kind = "cleanup" THEN "passive-clean" ELSE "passive-setup")
    IN W!Event(1, e.slot, kind)]

ReplayLog(site, kind) ==
  LET live == SelectSeq([i \in E!Slots |-> i], LAMBDA i: installed[i] /\ kinds[i] = site)
  IN [i \in DOMAIN live |-> Mark("replay", kind, site, live[i], deps[live[i]])]

\* One designated mount callback may enqueue a whole ordered batch or write.
\* The receipt is taken from the emitted callback, before any later body entry.
Record(state, next, log) ==
  LET hits == SelectSeq(log, LAMBDA e:
         e.slot = s.source /\ s.op = "mount" /\
           (IF s.path = "ordinary" THEN e.origin = "ordinary" /\ e.kind = "setup"
            ELSE e.origin = "replay" /\ e.kind = "cleanup"))
      dispatch == hits # <<>> /\ s.path # "write"
      write == hits # <<>> /\ s.path = "write"
  IN [state EXCEPT !.pc = next, !.trace = @ \o log,
       !.receipt = IF dispatch THEN [owner |-> Owner, callback |-> Head(hits), actions |-> s.input] ELSE @,
       !.store = IF write THEN Head(s.input) ELSE @,
       !.writer = IF write THEN Head(hits) ELSE @]

Place ==
  /\ s.pc = "place" /\ E!Place(s.shape)
  /\ s' = [s EXCEPT !.pc = "body"]
  /\ UNCHANGED <<fv, iv, wv>>

Body ==
  /\ s.pc = "body"
  /\ s' = Record(s, IF Validating THEN "validation" ELSE "begin",
                    <<Mark("body", "render", "none", 0, s.val)>>)
  /\ UNCHANGED <<ev, fv, iv, wv>>

Validate ==
  /\ s.pc = "validation"
  /\ s' = Record(s, "begin", <<Mark("validation", "render", "none", 0, s.val)>>)
  /\ UNCHANGED <<ev, fv, iv, wv>>

Begin ==
  /\ s.pc = "begin"
  /\ IF s.op = "mount" THEN E!Mount(DepValues) ELSE E!Update(DepValues)
  /\ I!Begin(<<1>>, OwesPassive)
  /\ W!Begin([id |-> screen.id + 1, values |-> <<s.val>>])
  /\ s' = [s EXCEPT !.pc = "publish"]
  /\ UNCHANGED fv

Publish ==
  /\ s.pc = "publish"
  /\ I!Mutate /\ F!Publish("root") /\ W!Mutation(HostLog(LayoutClean))
  /\ s' = Record([s EXCEPT !.publications = Append(@, <<ticket.id, s.val>>),
                           !.rawRef = held'],
                 "layout", LayoutClean \o <<Mark("host", "publish", "none", 0, s.val)>>)
  /\ UNCHANGED ev

Layout ==
  /\ s.pc = "layout"
  /\ I!Layout /\ F!Finish /\ W!Layout(HostLog(LayoutSetup), OwesPassive)
  /\ s' = Record([s EXCEPT !.rawRef = held'], "passive", LayoutSetup)
  /\ UNCHANGED ev

Passive ==
  /\ s.pc = "passive"
  /\ E!Passive
  /\ IF OwesPassive THEN I!Flush /\ W!Passive(HostLog(PassiveLog'))
                    ELSE UNCHANGED <<iv, wv>>
  /\ s' = Record(s, IF Validating /\ s.op = "mount" THEN "replay-layout-clean" ELSE "complete",
                    PassiveLog')
  /\ UNCHANGED fv

Replay ==
  /\ CASE s.pc = "replay-layout-clean" ->
       s' = Record([s EXCEPT !.rawRef = "clear"], "replay-passive-clean", ReplayLog("layout", "cleanup"))
     [] s.pc = "replay-passive-clean" ->
       s' = Record(s, "replay-layout-setup", ReplayLog("passive", "cleanup"))
     [] s.pc = "replay-layout-setup" ->
       s' = Record([s EXCEPT !.rawRef = "root"], "replay-passive-setup", ReplayLog("layout", "setup"))
     [] s.pc = "replay-passive-setup" ->
       s' = Record([s EXCEPT !.sampled = s.store], "complete", ReplayLog("passive", "setup"))
     [] OTHER -> FALSE
  /\ UNCHANGED <<ev, fv, iv, wv>>

Token(e) ==
  IF e.kind \in {"render", "publish"} THEN <<e.kind, e.value>>
  ELSE <<e.kind, <<e.site, e.slot, e.value>>>>
Tokens(log) == [i \in DOMAIN log |-> Token(log[i])]
Snapshot ==
  LET seen == s.op = "mount" /\ s.sampled # 0
      reading == IF seen THEN K!Window("store", "seen", s.sampled) ELSE K!NoWindow
  IN K!Event(s.dev, s.strict, s.op, s.val, Tokens(LayoutClean \o LayoutSetup),
             Tokens(PassiveLog), Tokens(s.trace), reading)

Complete ==
  /\ s.pc = "complete"
  /\ s' = IF s.op = "mount" THEN
             [s EXCEPT !.mount = Snapshot,
                       !.pc = IF s.receipt # NoReceipt \/ s.sampled # 0 THEN "admit" ELSE "done"]
          ELSE [s EXCEPT !.update = Snapshot, !.pc = "done"]
  /\ UNCHANGED <<ev, fv, iv, wv>>

RECURSIVE Accumulate(_, _)
Accumulate(value, actions) ==
  IF actions = <<>> THEN value ELSE Accumulate(value + Head(actions), Tail(actions))

Admit ==
  /\ s.pc = "admit"
  /\ LET work == IF s.receipt.owner = Owner THEN s.receipt.actions ELSE <<>>
         stored == Accumulate(s.cell, work)
     IN s' = [s EXCEPT !.pc = "body", !.op = "update", !.trace = <<>>,
                       !.admitted = work, !.cell = stored,
                       !.val = IF s.receipt = NoReceipt THEN s.sampled ELSE stored]
  /\ UNCHANGED <<ev, fv, iv, wv>>

Next == Place \/ Body \/ Validate \/ Begin \/ Publish \/ Layout \/ Passive \/ Replay \/ Complete \/ Admit
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

From(log, origin) == SelectSeq(log, LAMBDA e: e.origin = origin)
ByKind(log, kind) == SelectSeq(log, LAMBDA e: e.kind = kind)
SettledTurn == s.pc \in ReplayStages \cup {"complete", "admit", "done"}
MountFinished == s.mount # <<>>
UpdateFinished == s.update # <<>>
FromSource(e, origin, kind) ==
  /\ e \in {s.trace[i] : i \in DOMAIN s.trace}
  /\ e.origin = origin /\ e.kind = kind /\ e.slot = s.source /\ e.site = kinds[s.source]

CallbackMatches(origin, kind) ==
  /\ s.receipt.owner = Owner /\ s.receipt.actions = s.input
  /\ FromSource(s.receipt.callback, origin, kind)

\* Derive the producer from the chosen slot and turn, independently of
\* Record's search of the emitted log. Admission clears the mount trace.
BatchHandoff ==
  LET site == s.shape[s.source]
      ordinary == s.path = "ordinary"
      produce == s.op = "mount" /\
                 IF ordinary THEN s.pc = site
                 ELSE Validating /\ s.pc = (IF site = "layout" THEN "replay-layout-clean"
                                            ELSE "replay-passive-clean")
      callback == Mark(IF ordinary THEN "ordinary" ELSE "replay",
                       IF ordinary THEN "setup" ELSE "cleanup", site, s.source, 0)
      write == s.path = "write"
  IN /\ UNCHANGED <<s.dev, s.strict, s.path, s.source, s.shape, s.input>>
     /\ (produce => \E i \in (Len(s.trace)+1)..Len(s'.trace) : s'.trace[i] = callback)
     /\ (IF produce /\ ~write
         THEN s'.receipt = [owner |-> Owner, callback |-> callback, actions |-> s.input]
         ELSE UNCHANGED s.receipt)
     /\ (IF produce /\ write
         THEN s'.writer = callback /\ s'.store = Head(s.input)
         ELSE UNCHANGED <<s.writer, s.store>>)
     /\ (IF write /\ s.pc = "replay-passive-setup"
         THEN s'.sampled = s.store /\ s.store = Head(s.input)
         ELSE UNCHANGED s.sampled)
     /\ (IF s.pc = "admit"
         THEN IF write THEN s'.val = s.sampled /\ UNCHANGED <<s.admitted, s.cell>>
              ELSE s'.admitted = s.input /\ s'.admitted = s.receipt.actions /\ s'.val = s'.cell
         ELSE UNCHANGED <<s.admitted, s.cell, s.val>>)

BatchHistory ==
  /\ (s.pc = "place" =>
       /\ s.receipt = NoReceipt /\ s.admitted = <<>> /\ s.cell = 0
       /\ s.writer = <<>> /\ s.store = 0 /\ s.sampled = 0)
  /\ ~ENABLED (Next /\ ~BatchHandoff)

MeasuredBatch ==
  /\ s.admitted = s.input /\ s.admitted = s.receipt.actions
  /\ U!Dispatch(s.receipt.callback.site, 0, s.admitted, s.cell,
                Len(From(s.trace, "body")), Len(s.publications) - 1)
  /\ Len(From(s.trace, "validation")) = (IF Validating THEN 1 ELSE 0)
  /\ s.publications[2] = <<2, s.cell>>

\* @ref LLP 0467#b2
OrdinaryAndReplay ==
  /\ (MountFinished => K!Allows(s.mount))
  /\ (UpdateFinished => K!Allows(s.update))

\* @ref LLP 0467#b3
OrdinaryBatch ==
  /\ (MountFinished => U!Mount(0, FALSE, <<>>, s.publications[1][2]))
  /\ (s.path = "ordinary" => BatchHistory)
  /\ (s.path = "ordinary" /\ s.pc = "admit" => CallbackMatches("ordinary", "setup"))
  /\ (s.path = "ordinary" /\ s.pc = "done" => UpdateFinished /\ MeasuredBatch)

\* @ref LLP 0467#b4
RefBoundary ==
  /\ (s.pc = "layout" =>
       /\ target = "root" /\ refWindow = "await-layout" /\ s.rawRef = held
       /\ held = (IF s.op = "mount" THEN "clear" ELSE "root"))
  /\ ((s.pc = "passive" \/ SettledTurn) => target = "root" /\ held = target /\ refWindow = "settled")
  /\ (s.pc \in {"passive", "replay-layout-clean", "replay-passive-setup", "complete", "admit", "done"}
        => s.rawRef = held)
  /\ (SettledTurn => Len(s.publications) = OperationId)

\* @ref LLP 0467#b5
CommitBoundary ==
  /\ (s.pc = "publish" =>
       /\ phase = "before-mutation" /\ tree = <<1>> /\ passive = OwesPassive
       /\ owed = (IF OwesPassive THEN 1 ELSE 0))
  /\ (s.pc = "layout" => phase = "mutation" /\ commits = OperationId /\ ~finished)
  /\ (s.pc = "passive" => finished /\ layouts = OperationId /\ owed = (IF OwesPassive THEN 1 ELSE 0))
  /\ (SettledTurn => finished /\ phase = "idle" /\ commits = layouts /\ layouts = OperationId /\ owed = 0
                       /\ Len(s.publications) = commits)

\* @ref LLP 0467#b6
ReplayBatch ==
  /\ (s.path # "ordinary" => BatchHistory)
  /\ ((s.path = "dispatch" /\ s.pc = "admit") => Validating /\ CallbackMatches("replay", "cleanup"))
  /\ ((s.path = "dispatch" /\ s.pc = "done") =>
       IF Validating THEN UpdateFinished /\ MeasuredBatch
       ELSE ~UpdateFinished /\ s.receipt = NoReceipt /\ s.cell = 0)
  /\ ((s.path = "write" /\ s.pc = "admit") =>
       Validating /\ s.sampled = s.store /\ FromSource(s.writer, "replay", "cleanup"))
  /\ ((s.path = "write" /\ s.pc = "done") =>
       /\ s.receipt = NoReceipt /\ s.cell = 0
       /\ IF Validating THEN
             /\ s.store = Head(s.input) /\ s.sampled = s.store /\ UpdateFinished
             /\ s.mount.replayWindow = K!Window("store", "seen", s.store)
             /\ K!Follows(s.mount, s.update) /\ s.publications[2] = <<2, s.store>>
           ELSE s.store = 0 /\ s.sampled = 0 /\ ~UpdateFinished)

\* @ref LLP 0467#b7
RenderCommitBoundary ==
  SettledTurn =>
    /\ window = "idle" /\ screen = ticket /\ screen.id = OperationId /\ screen.values = <<s.val>>
    /\ s.publications[screen.id] = <<screen.id, s.val>>
    /\ Len(s.publications) = screen.id
    /\ events = HostLog(From(s.trace, "ordinary"))
    /\ Len(ByKind(s.trace, "publish")) = 1

\* @ref LLP 0467#b8
EnabledTurn == s.pc = "done" \/ ENABLED Next

\* @ref LLP 0467#b8
Serviced == <>(s.pc = "done")
====
