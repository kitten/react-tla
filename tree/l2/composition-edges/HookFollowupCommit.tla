---- MODULE HookFollowupCommit ----
EXTENDS Integers, Sequences

CONSTANTS BatchSize, LazyModes
ASSUME BatchSize \in {1, 2} /\ LazyModes \subseteq BOOLEAN /\ LazyModes # {}
VARIABLES turn, site, payload, lazy, stored, initCalls, issued, run,
          phase, commits, layouts, owed, passive, tree, finished,
          screen, ticket, window, events, painted,
          requests, frame, attached, rootPhase, callbacks, retired,
          target, held, refWindow

I == INSTANCE CommitPhaseContract WITH MaxTreeSize <- 1, NodeIds <- {1}
W == INSTANCE RenderCommitContract
F == INSTANCE EffectsRefsContract WITH published <- target, refValue <- held, window <- refWindow
R == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0,
       visible <- frame, phase <- rootPhase
InitValue(arg) == arg + 2
ReduceValue(v, action) ==
  CASE action = "inc" -> v + 1
    [] action = "dec" -> v - 1
    [] action = "double" -> v * 2
    [] action = "stay" -> v
U == INSTANCE UseReducerContract WITH Initialize <- InitValue, Reduce <- ReduceValue

cv == <<phase, commits, layouts, owed, passive, tree, finished>>
wv == <<screen, ticket, window, events, painted>>
rv == <<requests, frame, attached, rootPhase, callbacks, painted, retired>>
fv == <<target, held, refWindow>>
host == <<cv, screen, ticket, window, events, rv, fv>>
inputs == <<site, payload, lazy>>
vars == <<turn, inputs, stored, initCalls, issued, run, host>>

Batches == IF BatchSize = 1 THEN {<<"inc">>, <<"stay">>}
           ELSE {<<"inc", "double">>, <<"double", "inc">>, <<"inc", "dec">>}
Arg == 1
Child == <<"hook-child", "item">>
LayoutLog == <<W!Event(1, 1, "layout-setup")>>
PassiveLog == <<W!Event(1, 2, "passive-setup")>>
NoIssue == [id |-> 0, source |-> "none", log |-> <<>>, hostRef |-> "clear", calls |-> <<>>]
NoRun == [id |-> 0, prior |-> 0, entries |-> 0, result |-> 0]

Init ==
  /\ turn = "start"
  /\ site \in {"layout", "passive"} /\ payload \in Batches /\ lazy \in LazyModes
  /\ stored = 0 /\ initCalls = <<>> /\ issued = NoIssue /\ run = NoRun
  /\ I!Init /\ W!Init /\ R!Init /\ F!Init

MountRequest ==
  /\ turn = "start"
  /\ R!Request([context |-> 0, children |-> <<Child>>])
  /\ turn' = "seal"
  /\ UNCHANGED <<inputs, stored, initCalls, issued, run, cv, wv, fv>>

BeginTicket(nextValue, hasPassive) ==
  /\ I!Begin(<<1>>, hasPassive)
  /\ W!Begin([id |-> screen.id + 1, values |-> <<nextValue>>])
  /\ turn' = "publish"
  /\ UNCHANGED <<rv, fv>>

SealMount ==
  /\ turn = "seal"
  /\ LET initial == IF lazy THEN InitValue(Arg) ELSE Arg
     IN BeginTicket(initial, TRUE)
  /\ initCalls' = IF lazy THEN <<Arg>> ELSE <<>>
  /\ UNCHANGED <<inputs, stored, issued, run>>

Publish ==
  /\ turn = "publish"
  /\ I!Mutate /\ W!Mutation(<<>>) /\ F!Publish("host")
  /\ R!Publication([id |-> ticket.id, applied |-> {1}, children |-> <<<<Child, 1>>>>,
                    context |-> 0, contextReads |-> <<0, 0>>, storeReads |-> <<0, 0>>], <<>>)
  /\ stored' = ticket.values[1]
  /\ turn' = "attach"
  /\ UNCHANGED <<inputs, initCalls, issued, run>>

Attach ==
  /\ turn = "attach" /\ F!Finish
  /\ turn' = "layout"
  /\ UNCHANGED <<inputs, stored, initCalls, issued, run, cv, wv, rv>>

RecordIssue(source, log) ==
  [id |-> screen.id, source |-> source, log |-> log, hostRef |-> held, calls |-> payload]

Layout ==
  /\ turn = "layout"
  /\ LET isMount == screen.id = 1
         log == IF isMount THEN LayoutLog ELSE <<>>
     IN /\ I!Layout /\ W!Layout(log, isMount) /\ R!Layout(log, isMount)
        /\ issued' = IF isMount /\ site = "layout" THEN RecordIssue("layout", log) ELSE issued
        /\ turn' = IF isMount THEN "passive" ELSE "done"
  /\ UNCHANGED <<inputs, stored, initCalls, run, fv>>

Flush ==
  /\ turn = "passive"
  /\ I!Flush /\ W!Passive(PassiveLog) /\ R!Passive(PassiveLog)
  /\ issued' = IF site = "passive" THEN RecordIssue("passive", PassiveLog) ELSE issued
  /\ turn' = "ready"
  /\ UNCHANGED <<inputs, stored, initCalls, run, fv>>

Paint ==
  /\ turn \in {"passive", "ready", "done"} /\ W!Paint /\ R!Paint
  /\ UNCHANGED <<turn, inputs, stored, initCalls, issued, run, cv, fv>>

RECURSIVE Evaluate(_, _)
Evaluate(base, calls) ==
  IF calls = <<>> THEN base
  ELSE ReduceValue(Evaluate(base, SubSeq(calls, 1, Len(calls) - 1)), calls[Len(calls)])

Service ==
  /\ turn = "ready" /\ issued # NoIssue
  /\ LET result == Evaluate(stored, issued.calls)
     IN /\ run' = [id |-> issued.id, prior |-> stored, entries |-> 1, result |-> result]
        /\ IF result = stored
           THEN /\ turn' = "done" /\ UNCHANGED host
           ELSE BeginTicket(result, FALSE)
  /\ UNCHANGED <<inputs, stored, initCalls, issued>>

Next == MountRequest \/ SealMount \/ Publish \/ Attach \/ Layout \/ Flush \/ Paint \/ Service
Spec == Init /\ [][Next]_vars

\* @ref LLP 0469#b7
AttachedHookSite ==
  /\ target = (IF screen.id = 0 THEN "clear" ELSE "host")
  /\ refWindow = (IF turn = "attach" THEN "await-layout" ELSE "settled")
  /\ held = (IF screen.id = 1 /\ turn = "attach" THEN "clear" ELSE target)
  /\ (issued # NoIssue => issued.hostRef = "host")

\* @ref LLP 0469#b8
PhaseHookSite ==
  /\ I!FinishedOnlyAfterLayout
  /\ phase = (CASE turn = "publish" -> "before-mutation"
                 [] turn \in {"attach", "layout"} -> "mutation"
                 [] OTHER -> "idle")
  /\ owed = (IF commits = 1 /\ turn \in {"publish", "attach", "layout", "passive"} THEN 1 ELSE 0)
  /\ (issued # NoIssue => issued.source = site)
  /\ (turn = "passive" => (issued # NoIssue) = (site = "layout"))
  /\ (turn \in {"ready", "done"} => issued # NoIssue /\ owed = 0)

\* @ref LLP 0469#b9
RootHookFrame ==
  /\ frame.id = screen.id
  /\ rootPhase = (IF window \in {"layout", "passive"} THEN window ELSE "settled")
  /\ retired = {}
  /\ (frame.id > 0 =>
        /\ frame.applied = {1}
        /\ frame.children = <<<<Child, 1>>>>
        /\ stored = screen.values[1]
        /\ callbacks = events
        /\ R!Consistent(frame))
  /\ (issued # NoIssue => issued.id = 1 /\ attached = {1})
  /\ (run = NoRun => screen.id <= 1)
  /\ (run # NoRun /\ screen.id = 1 => stored = run.prior)

\* @ref LLP 0469#b10
TicketHookBatch ==
  /\ (screen.id = 1 => U!Mount(Arg, lazy, initCalls, stored))
  /\ (issued # NoIssue =>
        /\ issued.calls = payload
        /\ issued.log = (IF site = "layout" THEN LayoutLog ELSE PassiveLog)
        /\ (screen.id = 1 => \A i \in DOMAIN issued.log : \E j \in DOMAIN events : issued.log[i] = events[j]))
  /\ (run # NoRun =>
        /\ run.id = issued.id
        /\ run.prior = (IF lazy THEN InitValue(Arg) ELSE Arg)
        /\ (turn = "publish" => screen.id = run.id /\ ticket.id = run.id + 1))
  /\ (turn = "done" =>
        /\ issued # NoIssue
        /\ run # NoRun
        /\ U!Dispatch(issued.source, run.prior, payload, stored, run.entries, screen.id - run.id)
        /\ run.result = stored)

\* @ref LLP 0469#b11
HookTurnEnabled ==
  /\ screen.id \in 0..2 /\ painted \in 0..screen.id
  /\ (turn = "done" /\ painted = screen.id => ~ENABLED <<Next>>_vars)
  /\ (turn \in {"passive", "ready", "done"} /\ painted < screen.id =>
       ENABLED (Paint /\ Next /\ painted' = screen.id))
  /\ (turn = "passive" => ENABLED (Flush /\ Next /\ turn' # turn))
  /\ (turn = "ready" => ENABLED (Service /\ Next /\ turn' # turn /\ run' # NoRun))
  /\ (turn # "done" => ENABLED (Next /\ turn' # turn))

HookRank ==
  7 * screen.id + CASE turn \in {"start", "attach"} -> 0
                    [] turn \in {"seal", "layout"} -> 1
                    [] turn = "passive" -> 2
                    [] turn = "ready" -> 3
                    [] turn = "publish" -> 4
                    [] turn = "done" -> 5

\* @ref LLP 0469#b11
HookProgress ==
  [][ /\ UNCHANGED inputs
      /\ (issued # NoIssue => UNCHANGED issued)
      /\ (turn # "ready" => UNCHANGED run)
      /\ (turn # "seal" => UNCHANGED initCalls)
      /\ (turn # "publish" => UNCHANGED stored)
      /\ IF painted' # painted
         THEN /\ painted' > painted /\ UNCHANGED <<turn, issued, run>>
         ELSE HookRank' > HookRank
    ]_vars
====
