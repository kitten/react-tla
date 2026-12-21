---- MODULE HiddenView ----
EXTENDS Naturals, Sequences, TLC

CONSTANTS MaxAttempts, BatchWidth, Lazy
ASSUME MaxAttempts \in Nat \ {0} /\ BatchWidth \in {1, 2} /\ Lazy \in BOOLEAN
VARIABLES epoch, retired, serial, work, frame, hosts, ref, window

S == INSTANCE SuspenseContract WITH Identities <- {1, 2}, observation <- FALSE
V == INSTANCE SuspenseTransitionsContract WITH visible <- frame
F == INSTANCE EffectsRefsContract WITH published <- hosts.target, refValue <- ref

Clear == "clear"
Primary(id) == ToString(<<"primary", id>>)
Fallback(id) == ToString(<<"fallback", id>>)
FallbackHosts == {Fallback(id) : id \in 1..MaxAttempts}
Instances == {Primary(id) : id \in {1, 2}} \cup FallbackHosts
Mode(id) == IF id = Clear THEN "none" ELSE "object"
R == INSTANCE RefsContract WITH Handles <- {"unused-handle"}, InitialHandle <- "unused-handle",
       currentInstance <- ref, mode <- Mode(ref), held <- ref, owed <- 0

Initialize(arg) == arg + 1
Reduce(value, action) == IF action = "inc" THEN value + 1 ELSE value * 2
U == INSTANCE UseReducerContract

vars == <<epoch, retired, serial, work, frame, hosts, ref, window>>
HostFrame(primary, fallback, target) == [primary |-> primary, fallback |-> fallback, target |-> target]
NoHosts == HostFrame(Clear, Clear, Clear)
NoWork == [id |-> 0, owner |-> 0, kind |-> "none", status |-> "none",
           delivery |-> 0, batch |-> <<>>, marked |-> FALSE, value |-> 0, calls |-> <<>>, entries |-> 0]

Init ==
  /\ epoch = 1 /\ retired = {} /\ serial = 0 /\ work = NoWork
  /\ V!Init /\ hosts = NoHosts /\ R!Init /\ window = "settled"

Start(kind, batch) ==
  /\ window = "settled" /\ work = NoWork /\ serial < MaxAttempts
  /\ serial' = serial + 1
  /\ work' = [NoWork EXCEPT !.id = serial', !.owner = epoch, !.kind = kind,
                            !.status = "blocked", !.batch = batch]
  /\ UNCHANGED <<epoch, retired, frame, hosts, ref, window>>

\* A delivered stale signal projects to stuttering. Only the current
\* blocked request can make progress here, including after a key replacement.
Ready(id) ==
  /\ window = "settled" /\ work.status = "blocked" /\ id = work.id
  /\ work' = [work EXCEPT !.status = "ready", !.delivery = id]
  /\ UNCHANGED <<epoch, retired, serial, frame, hosts, ref, window>>

\* This is a finite implementation of the reducer calculation. The
\* specification oracle uses Fold on the entire ordered batch.
Calculate(value, batch) ==
  IF Len(batch) = 1 THEN Reduce(value, batch[1])
  ELSE Reduce(Reduce(value, batch[1]), batch[2])

Seal ==
  /\ window = "settled" /\ work.status = "ready"
  /\ IF frame.identity = 0
     THEN work' = [work EXCEPT !.status = "sealed", !.entries = 1,
                               !.calls = IF Lazy THEN <<1>> ELSE <<>>,
                               !.value = IF Lazy THEN Initialize(1) ELSE 1]
     ELSE work' = [work EXCEPT !.status = "sealed", !.entries = 1,
                               !.value = Calculate(frame.value, work.batch)]
  /\ UNCHANGED <<epoch, retired, serial, frame, hosts, ref, window>>

Abandon ==
  /\ window = "settled" /\ work # NoWork
  /\ work' = NoWork
  /\ UNCHANGED <<epoch, retired, serial, frame, hosts, ref, window>>

Mutate(nextFrame, nextHosts) ==
  /\ window = "settled"
  /\ frame' = nextFrame /\ hosts' = nextHosts
  /\ IF ref # Clear /\ nextHosts.target # hosts.target THEN R!Detach
     ELSE UNCHANGED ref
  /\ window' = "await-layout"

Preview ==
  /\ work.status = "blocked" /\ work.kind = "transition" /\ ~work.marked
  /\ frame.view = "content" /\ ~frame.pending
  /\ Mutate([frame EXCEPT !.pending = TRUE], hosts)
  /\ work' = [work EXCEPT !.marked = TRUE]
  /\ UNCHANGED <<epoch, retired, serial>>

Hide ==
  /\ work.status = "blocked" /\ frame.view # "fallback"
  /\ frame.view = "empty" \/ work.kind = "urgent"
  /\ LET fallback == Fallback(work.id)
     IN Mutate([frame EXCEPT !.view = "fallback"], HostFrame(hosts.primary, fallback, fallback))
  /\ work' = [work EXCEPT !.marked = TRUE]
  /\ UNCHANGED <<epoch, retired, serial>>

Result ==
  /\ work.status = "sealed" /\ work.owner = epoch
  /\ LET primary == IF hosts.primary = Clear THEN Primary(epoch) ELSE hosts.primary
         nextFrame == V!Frame("content", epoch, work.value, FALSE, 0, 10, 10, FALSE)
     IN Mutate(nextFrame, HostFrame(primary, Clear, primary))
  /\ work' = NoWork
  /\ UNCHANGED <<epoch, retired, serial>>

Retire ==
  /\ epoch = 1 /\ frame.view # "empty"
  /\ Mutate(V!Empty, NoHosts)
  /\ epoch' = epoch + 1
  /\ retired' = IF frame.identity = 0 THEN retired ELSE retired \cup {frame.identity}
  /\ work' = NoWork
  /\ UNCHANGED serial

Layout ==
  /\ window = "await-layout" /\ window' = "settled"
  /\ IF ref = Clear /\ hosts.target # Clear THEN R!Attach(hosts.target, "object")
     ELSE UNCHANGED ref
  /\ UNCHANGED <<epoch, retired, serial, work, frame, hosts>>

Batches == IF BatchWidth = 1 THEN {<<"inc">>}
           ELSE {<<"inc", "double">>, <<"double", "inc">>}

Next ==
  \/ \E kind \in {"urgent", "transition"}, batch \in Batches : Start(kind, batch)
  \/ \E id \in 1..serial : Ready(id)
  \/ Seal \/ Abandon \/ Preview \/ Hide \/ Result \/ Retire \/ Layout

Spec == Init /\ [][Next]_vars

Screen(f) == [view |-> f.view, identity |-> f.identity]
Mutation == window = "settled" /\ window' = "await-layout"
Completion == work.status = "sealed"
Retirement == epoch' # epoch
OrdinaryDispatch == /\ frame.view = "content" /\ work.kind = "urgent"
                    /\ ~frame.pending /\ ~work.marked

\* Check each required caller choice at the cut where it is offered.
\* Each witness must be a successor of Next for that same input.
CallerChoices ==
  IF window = "await-layout"
  THEN ENABLED (Layout /\ Next /\ window' = "settled")
  ELSE /\ (work = NoWork /\ serial < MaxAttempts =>
             \A kind \in {"urgent", "transition"},
                batch \in IF BatchWidth = 1 THEN {<<"inc">>}
                          ELSE {<<"inc", "double">>, <<"double", "inc">>} :
               ENABLED (Start(kind, batch) /\ Next /\ work'.kind = kind /\ work'.batch = batch))
       /\ (work # NoWork => ENABLED (Abandon /\ Next /\ work' = NoWork /\ ~Mutation))
       /\ (epoch = 1 /\ frame.view # "empty" => ENABLED (Retire /\ Next /\ epoch' = 2))
       /\ (work.status = "blocked" =>
             /\ \A id \in 1..serial : (id = serial) = ENABLED (Ready(id) /\ Next /\ work'.status = "ready")
             /\ (frame.view = "empty" \/ (frame.view = "content" /\ work.kind = "urgent") =>
                   ENABLED (Hide /\ Next /\ frame'.view = "fallback"))
             /\ (frame.view = "content" /\ ~frame.pending /\ work.kind = "transition" =>
                   ENABLED (Preview /\ Next /\ frame'.pending)))
       /\ (work.status = "ready" => ENABLED (Seal /\ Next /\ work'.status = "sealed"))
       /\ (Completion => ENABLED (Result /\ Next /\ Mutation /\ frame'.view = "content"))

\* @ref LLP 0472#b3
ViewAndOwner ==
  /\ CallerChoices
  /\ frame.identity \notin retired
  /\ frame.identity = 0 \/ frame.identity = epoch
  /\ hosts.primary = (IF frame.identity = 0 THEN Clear ELSE Primary(frame.identity))
  /\ (hosts.fallback # Clear) = (frame.view = "fallback")
  /\ hosts.fallback # Clear => hosts.fallback \in FallbackHosts
  /\ hosts.target = CASE frame.view = "content" -> hosts.primary
                       [] frame.view = "fallback" -> hosts.fallback
                       [] OTHER -> Clear
  /\ frame.view = "content" => frame.identity # 0
  /\ ref # Clear => ref = hosts.target
  /\ window = "settled" => ref = hosts.target

\* @ref LLP 0472#b4
RefHandoff ==
  /\ F!Init
  /\ [][IF Mutation THEN F!Publish(hosts'.target)
        ELSE IF window = "await-layout" /\ window' = "settled" THEN F!Finish
        ELSE UNCHANGED <<hosts.target, ref, window>>]_vars

\* Bind each admission to a globally fresh serial, including across
\* retirement. Check delivery at receipt even if the result is abandoned.
RequestCut ==
  /\ IF work = NoWork /\ work' # NoWork
     THEN /\ window = "settled" /\ ~Mutation
          /\ serial' = serial + 1 /\ serial' <= MaxAttempts
          /\ work'.id = serial' /\ work'.owner = epoch
          /\ work'.status = "blocked" /\ work'.delivery = 0 /\ ~work'.marked
          /\ work'.kind \in {"urgent", "transition"} /\ work'.batch \in Batches
     ELSE UNCHANGED serial
  /\ IF window = "await-layout" THEN UNCHANGED work
     ELSE IF Mutation
          THEN IF Retirement \/ Completion THEN work' = NoWork
               ELSE /\ ~work.marked /\ work' = [work EXCEPT !.marked = TRUE]
          ELSE IF work = NoWork \/ work' = NoWork THEN TRUE
               ELSE /\ UNCHANGED <<work.id, work.owner, work.kind, work.marked>>
                    /\ work'.delivery = serial
                    /\ \/ work.status = "blocked" /\ work'.status = "ready"
                       \/ work.status = "ready" /\ work'.status = "sealed"

ScreenCut ==
  IF Mutation
     THEN IF Retirement
          THEN /\ epoch = 1 /\ frame.view # "empty"
               /\ epoch' = epoch + 1 /\ frame' = V!Empty /\ work' = NoWork
               /\ retired' = retired \cup ({frame.identity} \ {0})
          ELSE /\ V!Allows(frame, frame', work.kind, Completion)
               /\ CASE frame'.view = "fallback" ->
                         /\ work.status = "blocked" /\ S!ShowFallback(Screen(frame), Screen(frame'))
                         /\ frame.view # "fallback" /\ work.id = serial
                         /\ hosts'.fallback = Fallback(serial)
                         /\ frame' = [frame EXCEPT !.view = "fallback"]
                      [] Completion ->
                         /\ work.owner = epoch
                         /\ S!ShowContent(Screen(frame), Screen(frame'), work.delivery = work.id, epoch)
                      [] OTHER ->
                         /\ work.status = "blocked" /\ work.kind = "transition"
                         /\ frame.view = "content" /\ ~frame.pending
                         /\ frame' = [frame EXCEPT !.pending = TRUE]
               /\ UNCHANGED retired
     ELSE UNCHANGED <<frame, hosts, epoch, retired>>

\* @ref LLP 0472#b5
PublicationHandoff ==
  /\ serial = 0 /\ epoch = 1 /\ work = NoWork /\ retired = {} /\ V!Init
  /\ [][RequestCut /\ ScreenCut]_vars

\* @ref LLP 0472#b6
ReducerHandoff ==
  [][ /\ (work # NoWork /\ work' # NoWork => work'.batch = work.batch)
      /\ IF Mutation /\ ~Retirement /\ Completion
         THEN /\ frame'.value = work.value
              /\ IF frame.identity = 0
                 THEN U!Mount(1, Lazy, work.calls, frame'.value)
                 ELSE /\ frame'.value = U!Fold(frame.value, work.batch)
                      /\ (OrdinaryDispatch =>
                            U!Dispatch("event", frame.value, work.batch, frame'.value,
                                       work.entries, 1))
         ELSE IF Retirement THEN frame'.value = 0
         ELSE UNCHANGED frame.value
    ]_vars
====
