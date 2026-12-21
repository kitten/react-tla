---- MODULE CompositionAttempt ----
EXTENDS Naturals, Sequences

CONSTANTS MaxAttempts, HostUnits, DeferredClasses, Cases
VARIABLES span, renderClass, yieldFlag, phase, begun, done, attempt, recorded,
          input, dev, visits, discarded, result, settled

P == INSTANCE RenderPhaseContract WITH MaxSize <- HostUnits + 1
M == INSTANCE MemoContract
Identity(arg) == arg
Reduce(state, action) == CASE action = "keep" -> state [] action = "one" -> 1 [] OTHER -> 0
U == INSTANCE UseReducerContract WITH Initialize <- Identity, Reduce <- Reduce
K == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- result

walk == <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded>>
vars == <<walk, input, dev, visits, discarded, result, settled>>
window == <<visits, discarded, result, settled>>

\* The target is the first projected unit. A pre-body bailout or an
\* equal-state event skips its descendants. Other visits continue to host work.
Previous == [value |-> 0]
Incoming == [value |-> IF input \in {"props", "renderSame", "renderChange"} THEN 1 ELSE 0]
Ref == IF input = "ref" THEN "new" ELSE "old"
Site == CASE input \in {"eventSame", "eventChange", "eventRestore"} -> "event"
          [] input \in {"renderSame", "renderChange"} -> "render"
          [] OTHER -> "none"
Actions == CASE input = "eventRestore" -> <<"one", "zero">>
             [] input \in {"eventChange", "renderChange"} -> <<"one">>
             [] OTHER -> <<"keep">>
Selected == Site = "event"
\* In the render-dispatch case a separate parent prop change causes entry.
NeedsBody == Incoming # Previous \/ Ref # "old" \/ Selected
Size == IF ~NeedsBody \/ input \in {"eventSame", "eventRestore"} THEN 1 ELSE HostUnits + 1

Entry(kind, state) == <<kind, state, Incoming.value, attempt>>
TargetVisit ==
  LET state == IF input = "eventChange" THEN 1 ELSE 0
  IN IF ~NeedsBody THEN <<>>
     ELSE <<Entry("first", state)>> \o
          (IF Site = "render" THEN <<Entry("hook-rerender", IF input = "renderChange" THEN 1 ELSE 0)>>
           ELSE IF dev THEN <<Entry("dev-replay", state)>> ELSE <<>>)

Init ==
  /\ P!Init
  /\ input \in Cases /\ dev \in (IF Site = "none" THEN BOOLEAN ELSE {FALSE})
  /\ visits = <<>> /\ discarded = {}
  /\ result = [ticket |-> 0, consumed |-> [origin |-> 0, word |-> <<>>],
               state |-> 0, props |-> Previous, frames |-> 0]
  /\ settled = FALSE

Start(class) ==
  /\ attempt < MaxAttempts
  /\ phase \in {"idle", "unwound"}
  /\ P!Start(class, Size)
  /\ visits' = Append(visits, <<>>)
  /\ UNCHANGED <<discarded, result, settled>>

Replace(class) ==
  /\ attempt < MaxAttempts /\ begun < span
  /\ P!Restart(class, Size)
  /\ visits' = Append(visits, <<>>)
  /\ discarded' = discarded \cup {attempt}
  /\ UNCHANGED <<result, settled>>

Drop ==
  /\ attempt < MaxAttempts /\ begun < span
  /\ P!Unwind
  /\ discarded' = discarded \cup {attempt}
  /\ UNCHANGED <<visits, result, settled>>

Visit ==
  /\ P!Begin
  /\ LET word == IF begun = 0 THEN TargetVisit ELSE <<>>
     IN visits' = [visits EXCEPT ![attempt] = Append(@, word)]
  /\ UNCHANGED <<discarded, result, settled>>

Target(id) == IF Len(visits[id]) = 0 THEN <<>> ELSE visits[id][1]
BodyOf(id) == [origin |-> id, word |-> Target(id)]
Last(xs) == xs[Len(xs)]

Finish ==
  /\ P!Complete
  /\ UNCHANGED window

Decide ==
  /\ phase = "finished" /\ ~settled
  /\ LET consumed == BodyOf(recorded)
         body == consumed.word
         state == IF body = <<>> THEN 0 ELSE Last(body)[2]
         frames == IF body = <<>> \/ (Site = "event" /\ state = 0) THEN 0 ELSE 1
     IN result' = [ticket |-> recorded, consumed |-> consumed,
                   state |-> state, frames |-> frames,
                   props |-> IF body = <<>> THEN Previous ELSE [value |-> Last(body)[3]]]
  /\ settled' = TRUE
  /\ UNCHANGED <<walk, visits, discarded>>

Next ==
  /\ ~settled
  /\ UNCHANGED <<input, dev>>
  /\ \/ \E class \in P!Classes : Start(class) \/ Replace(class)
     \/ Drop \/ Visit \/ Finish \/ Decide
     \/ ((\E flag \in BOOLEAN : P!SetYield(flag)) /\ UNCHANGED window)
     \/ ((P!Yield \/ P!Resume) /\ UNCHANGED window)

Spec == Init /\ [][Next]_vars

\* @ref LLP 0474#b2
MemoVisit ==
  /\ (input = "skip" =>
       /\ begun <= 1
       /\ \A id \in 1..attempt : Len(visits[id]) <= 1)
  /\ \A id \in 1..attempt : \A unit \in 1..Len(visits[id]) :
       IF unit = 1
       THEN LET body == Target(id)
                entered == body # <<>>
                props == IF entered THEN [value |-> body[1][3]] ELSE Previous
            IN /\ (entered = (input # "skip"))
               /\ M!Props(Previous, Incoming, "old", Ref, Selected, entered, props)
       ELSE visits[id][unit] = <<>>
  /\ settled => M!Props(Previous, Incoming, "old", Ref, Selected,
                        result.consumed.word # <<>>, result.props)

\* @ref LLP 0474#b3
StrictVisit ==
  /\ \A id \in 1..attempt :
       (Site = "none" /\ Len(visits[id]) > 0 /\ input # "skip") =>
         LET first == <<"first", 0, Incoming.value, id>>
             second == <<"dev-replay", 0, Incoming.value, id>>
         IN Target(id) = (IF dev THEN <<first, second>> ELSE <<first>>)
  /\ (settled /\ Site = "none" /\ result.frames = 1) =>
       LET body == result.consumed.word
           observed == [i \in DOMAIN body |-> <<"render", body[i][3]>>]
           event == K!Event(dev, TRUE, "update", Incoming.value, <<>>, <<>>,
                            Append(observed, <<"publish", result.props.value>>), K!NoWindow)
       IN K!Allows(event)

\* @ref LLP 0474#b4
ReducerVisit ==
  /\ \A id \in 1..attempt :
       (Site # "none" /\ Len(visits[id]) > 0) =>
         LET body == Target(id)
         IN /\ Len(body) = (IF Site = "render" THEN 2 ELSE 1)
            /\ body[1][1] = "first"
            /\ (Site = "render" => body[2][1] = "hook-rerender" /\ body[1][2] = 0)
            /\ Last(body)[2] = (IF Last(Actions) = "one" THEN 1 ELSE 0)
  /\ (settled /\ Site # "none") =>
       LET body == result.consumed.word
       IN U!Dispatch(Site, 0, Actions, result.state, Len(body), result.frames)

AttemptChoices ==
  IF settled THEN ~ENABLED <<Next>>_vars
  ELSE /\ (phase # "paused" =>
             ENABLED (P!SetYield(~yieldFlag) /\ Next /\ yieldFlag' # yieldFlag))
       /\ (phase \in {"idle", "unwound"} =>
             /\ attempt < MaxAttempts
             /\ \A class \in P!Classes :
                  ENABLED (Start(class) /\ Next /\ attempt' = attempt + 1 /\ renderClass' = class))
       /\ (phase = "open" =>
             IF begun = span THEN ENABLED (Finish /\ Next /\ recorded' = attempt)
             ELSE /\ ENABLED (Visit /\ Next /\ begun' = begun + 1)
                  /\ (renderClass \in DeferredClasses /\ yieldFlag =>
                        ENABLED (P!Yield /\ Next /\ phase' = "paused")))
       /\ (phase = "paused" => ENABLED (P!Resume /\ Next /\ phase' = "open"))
       /\ (phase \in {"open", "paused"} /\ begun < span /\ attempt < MaxAttempts =>
             /\ (begun > 0 => ENABLED (Drop /\ Next /\ phase' = "unwound"))
             /\ \A class \in P!Classes \ {renderClass} :
                  ENABLED (Replace(class) /\ Next /\ attempt' = attempt + 1 /\ renderClass' = class))
       /\ (phase = "finished" => ENABLED (Decide /\ Next /\ settled'))

\* @ref LLP 0474#b5
OnlyCompletedTicket ==
  /\ AttemptChoices /\ attempt <= MaxAttempts
  /\ Len(visits) = attempt
  /\ (attempt > 0 =>
       span = IF input \in {"skip", "eventSame", "eventRestore"} THEN 1 ELSE 1 + HostUnits)
  /\ \A id \in DOMAIN visits : \A unit \in DOMAIN visits[id] :
       LET word == visits[id][unit]
       IN \A entry \in DOMAIN word : word[entry][4] = id
  /\ IF phase = "unwound" THEN discarded = 1..attempt
     ELSE discarded = 1..(attempt - 1)
  /\ IF settled
     THEN /\ phase = "finished" /\ result.ticket = attempt /\ result.ticket = recorded
          /\ result.ticket \notin discarded /\ done = span
          /\ Len(visits[attempt]) = span
          /\ result.consumed.origin = recorded
          /\ result.consumed.word = visits[recorded][1]
          /\ result.state = IF Target(recorded) = <<>> THEN 0 ELSE Last(Target(recorded))[2]
          /\ result.frames = (IF input \in {"skip", "eventSame", "eventRestore"} THEN 0 ELSE 1)
     ELSE /\ result.state = 0 /\ result.props = Previous
          /\ result.ticket = 0 /\ result.consumed = [origin |-> 0, word |-> <<>>] /\ result.frames = 0

\* @ref LLP 0474#b5
ResumeKeepsVisits ==
  [][(phase = "paused" /\ phase' = "open" /\ attempt' = attempt) =>
      UNCHANGED <<visits, begun, renderClass, span, recorded, result>>]_vars

\* @ref LLP 0474#b5
JournalKeepsVisits ==
  [][ /\ UNCHANGED <<input, dev>>
      /\ (settled' => ~settled /\ phase = "finished" /\ UNCHANGED <<walk, visits, discarded>>)
      /\ Len(visits') >= Len(visits)
      /\ \A id \in DOMAIN visits :
           IF id = attempt /\ attempt' = attempt /\ begun' = begun + 1
           THEN /\ Len(visits'[id]) = Len(visits[id]) + 1
                /\ SubSeq(visits'[id], 1, Len(visits[id])) = visits[id]
           ELSE visits'[id] = visits[id]
      /\ (attempt' > attempt => visits'[attempt'] = <<>>)
    ]_vars
====
