---- MODULE CompositionReplay ----
EXTENDS Naturals, Sequences

CONSTANTS Readers, Written
VARIABLES run, dev, reader, requests, visible, attached, phase, callbacks, painted, retired,
          currentInstance, mode, held, owed

K == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- run.last
R == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0
L == INSTANCE RefsContract WITH Instances <- {"host"}, Handles <- {"handle"}, InitialHandle <- "handle"
root == <<requests, visible, attached, phase, callbacks, painted, retired>>
ref == <<currentInstance, mode, held, owed>>
vars == <<run, dev, reader, root, ref>>

Description == <<"target-key", "function">>
Child == <<Description, "target-life">>
LayoutEvent == [kind |-> "layout-setup", id |-> "layout"]
PassiveEvent == [kind |-> "passive-setup", id |-> "subscription"]
Mounting == run.round = 1
Replay == dev /\ Mounting
InitialOffer == K!Event(FALSE, FALSE, "unmount", 0, <<>>, <<>>, <<<<"publish", 0>>>>, K!NoWindow)
ReplayStages == {"replay-layout-clean", "detach", "replay-passive-clean", "write",
                 "reattach", "replay-layout-setup", "resubscribe", "recheck"}

Init ==
  /\ reader \in Readers
  /\ dev \in (IF reader = "none" THEN BOOLEAN ELSE {TRUE})
  /\ run = [stage |-> "start", round |-> 1, reads |-> <<>>, trace |-> <<>>,
            snapshot |-> 0, watching |-> FALSE, queued |-> FALSE, refLog |-> <<>>,
            mount |-> InitialOffer, last |-> InitialOffer]
  /\ R!Init /\ L!Init

Submit ==
  /\ run.stage = "start"
  /\ R!Request([context |-> 0, children |-> <<Description>>])
  /\ run' = [run EXCEPT !.stage = "body"]
  /\ UNCHANGED ref

Body ==
  /\ run.stage \in {"body", "dev-body"}
  /\ run' = [run EXCEPT !.trace = Append(@, <<"render", run.snapshot>>),
             !.stage = IF dev /\ run.stage = "body" THEN "dev-body" ELSE "sample"]
  /\ UNCHANGED <<root, ref>>

Sample ==
  /\ run.stage = "sample"
  /\ run' = [run EXCEPT !.reads = Append(@, run.snapshot),
             !.stage = IF Len(run.reads) = 0 THEN "sample" ELSE "publish"]
  /\ UNCHANGED <<root, ref>>

Publish ==
  /\ run.stage = "publish"
  /\ LET frame == [id |-> visible.id + 1, applied |-> {1}, children |-> <<Child>>,
                   context |-> 0, contextReads |-> <<0, 0>>, storeReads |-> run.reads]
     IN R!Publication(frame, <<>>)
  /\ run' = [run EXCEPT !.stage = IF Mounting THEN "attach" ELSE "layout",
             !.trace = Append(@, <<"publish", visible'.storeReads[1]>>)]
  /\ UNCHANGED ref

Attach ==
  /\ run.stage \in {"attach", "reattach"}
  /\ L!Attach("host", "callback")
  /\ run' = [run EXCEPT !.refLog = Append(@, <<"attach", "host">>),
             !.stage = IF run.stage = "attach" THEN "layout" ELSE "replay-layout-setup"]
  /\ UNCHANGED root

Layout ==
  /\ run.stage = "layout"
  /\ R!Layout(IF Mounting THEN <<LayoutEvent>> ELSE <<>>, Mounting)
  /\ run' = [run EXCEPT !.stage = IF Mounting THEN "passive" ELSE "offer",
             !.trace = IF Mounting THEN Append(@, <<"setup", LayoutEvent.id>>) ELSE @]
  /\ UNCHANGED ref

Passive ==
  /\ run.stage = "passive"
  /\ R!Passive(<<PassiveEvent>>)
  /\ run' = [run EXCEPT !.stage = IF Replay THEN "replay-layout-clean" ELSE "offer",
             !.trace = Append(@, <<"setup", PassiveEvent.id>>), !.watching = TRUE]
  /\ UNCHANGED ref

Detach ==
  /\ run.stage = "detach"
  /\ L!Detach
  /\ run' = [run EXCEPT !.stage = "replay-passive-clean",
             !.refLog = Append(@, <<"cleanup", "host">>)]
  /\ UNCHANGED root

ReplayEffects ==
  /\ CASE run.stage = "replay-layout-clean" ->
             run' = [run EXCEPT !.stage = "detach", !.trace = Append(@, <<"cleanup", LayoutEvent.id>>)]
       [] run.stage = "replay-passive-clean" ->
             run' = [run EXCEPT !.stage = "write", !.watching = FALSE,
                     !.trace = Append(@, <<"cleanup", PassiveEvent.id>>)]
       [] run.stage = "replay-layout-setup" ->
             run' = [run EXCEPT !.stage = "resubscribe", !.trace = Append(@, <<"setup", LayoutEvent.id>>)]
       [] run.stage = "resubscribe" ->
             run' = [run EXCEPT !.stage = "recheck", !.watching = TRUE,
                     !.trace = Append(@, <<"setup", PassiveEvent.id>>)]
       [] OTHER -> FALSE
  /\ UNCHANGED <<root, ref>>

Write ==
  /\ run.stage = "write" /\ ~run.watching
  /\ run' = [run EXCEPT !.stage = "reattach", !.snapshot = IF reader = "none" THEN @ ELSE Written]
  /\ UNCHANGED <<root, ref>>

Recheck ==
  /\ run.stage = "recheck" /\ run.watching
  /\ run' = [run EXCEPT !.stage = "offer",
             !.queued = reader = "store" /\ run.snapshot # visible.storeReads[1]]
  /\ UNCHANGED <<root, ref>>

IsPassive(event) == event.kind \in {"passive-clean", "passive-setup"}
CallbackWord(log) ==
  [i \in DOMAIN log |->
    LET event == log[i]
        kind == CASE event.kind \in {"layout-clean", "passive-clean"} -> "cleanup"
                  [] event.kind \in {"layout-setup", "passive-setup"} -> "setup"
                  [] OTHER -> event.kind
    IN <<kind, event.id>>]

Offer ==
  /\ run.stage = "offer"
  /\ LET value == visible.storeReads[1]
         layout == CallbackWord(SelectSeq(callbacks, LAMBDA e: ~IsPassive(e)))
         passive == CallbackWord(SelectSeq(callbacks, IsPassive))
         window == IF ~Mounting \/ run.snapshot = value THEN K!NoWindow
                   ELSE K!Window(reader, IF reader = "store" THEN "seen" ELSE "missed", run.snapshot)
         offer == K!Event(dev, TRUE, IF Mounting THEN "mount" ELSE "update",
                          value, layout, passive, run.trace, window)
     IN run' = [run EXCEPT !.stage = "paint", !.last = offer,
                           !.mount = IF Mounting THEN offer ELSE @]
  /\ UNCHANGED <<root, ref>>

Paint ==
  /\ run.stage = "paint"
  /\ R!Paint
  /\ run' = IF run.queued THEN
               [run EXCEPT !.stage = "body", !.round = 2, !.queued = FALSE, !.reads = <<>>, !.trace = <<>>]
             ELSE [run EXCEPT !.stage = "done"]
  /\ UNCHANGED ref

Next ==
  /\ UNCHANGED <<dev, reader>>
  /\ Submit \/ Body \/ Sample \/ Publish \/ Attach \/ Layout \/ Passive \/
     Detach \/ ReplayEffects \/ Write \/ Recheck \/ Offer \/ Paint

Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0474#b6
RefReplay ==
  LET apart == run.stage \in {"replay-passive-clean", "write", "reattach"}
      expectedAttached == run.stage \notin {"start", "body", "dev-body", "sample", "publish", "attach"}
                     \/ ~Mounting
  IN /\ L!Paired /\ L!CleanupBeforeAttach
     /\ IF expectedAttached /\ ~apart
        THEN currentInstance = "host" /\ held = "host" /\ mode = "callback" /\ owed = 1
        ELSE currentInstance = "clear" /\ owed = 0
     /\ (run.stage \in {"offer", "paint", "done"} \/ ~Mounting) =>
          run.refLog = (IF dev THEN <<<<"attach", "host">>, <<"cleanup", "host">>, <<"attach", "host">>>>
                        ELSE <<<<"attach", "host">>>>)

EffectWord(trace) == SelectSeq(trace, LAMBDA row: row[1] \in {"setup", "cleanup"})

\* @ref LLP 0474#b6
RefEffectOrder ==
  [][(currentInstance' # currentInstance \/ run.refLog' # run.refLog) =>
      LET count == Len(run.refLog')
          layoutCleaned == <<<<"setup", LayoutEvent.id>>, <<"setup", PassiveEvent.id>>,
                             <<"cleanup", LayoutEvent.id>>>>
          prefix == CASE count = 1 -> <<>>
                       [] count = 2 -> layoutCleaned
                       [] OTHER -> Append(layoutCleaned, <<"cleanup", PassiveEvent.id>>)
      IN /\ count = Len(run.refLog) + 1 /\ count \in 1..3
         /\ EffectWord(run.trace) = prefix
         /\ EffectWord(run.trace') = prefix
    ]_vars

\* @ref LLP 0474#b7
StrictRoot ==
  /\ visible.id = 0 \/ R!Consistent(visible)
  /\ K!Allows(run.last)
  /\ (run.stage = "start" => run.snapshot = 0 /\ run.reads = <<>> /\ ~run.watching /\ ~run.queued)
  /\ (run.stage = "done" => painted = visible.id /\ visible.id = run.round)
  /\ (run.stage \in ReplayStages => visible.id = 1 /\ phase = "settled" /\ attached = {"target-life"})
  /\ (visible.id = 2 =>
       /\ run.mount.replayWindow.outcome = "seen"
       /\ visible.storeReads = <<run.mount.replayWindow.value, run.mount.replayWindow.value>>
       /\ visible.children = <<Child>> /\ visible.applied = {1})
  /\ (run.last.operation = "update" => K!Follows(run.mount, run.last))

\* @ref LLP 0474#b7
OrdinaryCallbacks ==
  callbacks = (CASE visible.id # 1 \/ phase = "layout" -> <<>>
                  [] phase = "passive" -> <<LayoutEvent>>
                  [] OTHER -> <<LayoutEvent, PassiveEvent>>)

\* @ref LLP 0474#b7
MountWindow ==
  (~Mounting \/ run.stage \in {"paint", "done"}) =>
    LET expected == CASE reader = "store" -> K!Window("store", "seen", Written)
                      [] reader = "effect" -> K!Window("effect", "missed", Written)
                      [] OTHER -> K!NoWindow
    IN /\ run.mount.operation = "mount" /\ run.mount.value = 0
       /\ run.mount.replayWindow = expected /\ run.snapshot = expected.value
       /\ (Mounting => run.last = run.mount)

\* @ref LLP 0474#b7
ReplayFramesRoot ==
  [][ /\ (run.stage \in ReplayStages => UNCHANGED root)
      /\ IF run.stage = "sample"
         THEN /\ Len(run.reads) < 2
              /\ run'.reads = Append(run.reads, run.snapshot)
              /\ run'.stage = (IF Len(run.reads) = 1 THEN "publish" ELSE "sample")
         ELSE IF run.stage = "paint" /\ run.queued
              THEN run'.reads = <<>>
              ELSE run'.reads = run.reads
      /\ (run.stage = "publish" =>
            Len(run.reads) = 2 /\ visible'.storeReads = run.reads /\ visible'.id = run.round)
      /\ run'.watching = (CASE run.stage \in {"passive", "resubscribe"} -> TRUE
                             [] run.stage = "replay-passive-clean" -> FALSE
                             [] OTHER -> run.watching)
      /\ (run.stage = "replay-passive-clean" => run.watching /\ run'.stage = "write")
      /\ (run.stage = "write" => ~run.watching /\ run'.stage = "reattach")
      /\ run'.snapshot = (IF run.stage = "write" /\ reader # "none" THEN Written ELSE run.snapshot)
      /\ (run.stage = "resubscribe" => ~run.watching /\ run'.stage = "recheck")
      /\ (run.stage = "recheck" => run.watching /\ run'.stage = "offer")
      /\ run'.queued = (CASE run.stage = "recheck" -> reader = "store" /\ run.snapshot # visible.storeReads[2]
                           [] run.stage = "paint" -> FALSE
                           [] OTHER -> run.queued)
      /\ (run.stage = "paint" => painted' = visible.id /\ run'.stage = (IF run.queued THEN "body" ELSE "done"))
    ]_vars

\* @ref LLP 0474#b8
DriverCanAdvance ==
  run.stage = "done" \/ ENABLED <<Next>>_vars

\* @ref LLP 0474#b8
SeenPublishes ==
  (run.mount.replayWindow.outcome = "seen") ~>
    (run.last.operation = "update" /\ visible.id = 2 /\ painted = 2)
====
