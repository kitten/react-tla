---- MODULE ClassLifecycle ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea.
\* ReactFiberClassComponent.js:129-156,705-851,1004-1185,
\* ReactFiberBeginWork.js:1671-1762, ReactFiberCommitEffects.js:339-565,634-748.
EXTENDS Integers, Sequences, ClassPayload, ClassComparison, ClassCommit
CONSTANTS Cases, Budget
VARIABLES stage, remaining, instance, host, follow, work, trace, previous,
          screen, ticket, window, events, painted,
          requests, visible, attached, phase, callbacks, rootPainted, retired
Commit == INSTANCE RenderCommitContract
L2 == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0, painted <- rootPainted

local == <<stage, remaining, instance, host, follow, work, trace, previous>>
commitVars == <<screen, ticket, window, events, painted>>
rootVars == <<requests, visible, attached, phase, callbacks, rootPainted, retired>>
vars == <<local, commitVars, rootVars>>
Absent == [mount |-> FALSE, props |-> 0, state |-> [x |-> 0, y |-> 0],
           derived |-> FALSE, legacy |-> FALSE]
Command(op, props, kind, arg, policy, derived, legacy, context, callback, followUp) ==
  [op |-> op, props |-> props, payload |-> [kind |-> kind, key |-> "x", arg |-> arg],
   policy |-> policy, derived |-> derived, legacy |-> legacy, context |-> context,
   callback |-> callback, followUp |-> followUp]
EmptyWork == [cmd |-> Command("mount", 0, "noop", 0, "allow", FALSE, FALSE, FALSE, FALSE, "none"),
              next |-> Absent, render |-> FALSE, snapshot |-> <<>>, target |-> <<>>, origin |-> "none"]
Init ==
  /\ stage = "idle" /\ remaining = Budget /\ instance = Absent /\ host = <<>>
  /\ follow = "none" /\ work = EmptyWork /\ trace = <<>> /\ previous = Absent
  /\ Commit!Init /\ L2!Init

View(state) == <<state["x"], state["y"]>>
Event(kind, data) == [kind |-> kind, data |-> data]
SProps(props) == [step |-> props]
Candidates(cmd) ==
  LET processed == ApplyAt(instance.state, cmd.payload, cmd.props)
  IN IF cmd.derived THEN Merge(processed, ("y" :> cmd.props)) ELSE processed

Affected(cmd) ==
  cmd.op \in {"mount", "props"} \/ cmd.context \/ cmd.payload.kind # "noop"
Change(cmd, next) ==
  /\ cmd.op # "unmount"
  /\ (cmd.op = "mount" \/ (Affected(cmd) /\
    ShouldRender(cmd.payload.kind = "force", cmd.context, cmd.policy,
                 SProps(instance.props), SProps(cmd.props), instance.state, next.state)))

RenderEvents(cmd, next, render) ==
  LET oldHooks == cmd.legacy /\ ~cmd.derived
  IN (IF cmd.op = "mount" THEN <<Event("constructor", <<next.props>>)>> ELSE <<>>)
     \o (IF oldHooks /\ cmd.op = "mount" THEN <<Event("will-mount", <<>>)>> ELSE <<>>)
     \o (IF oldHooks /\ cmd.op = "props" THEN <<Event("will-receive", <<next.props>>)>> ELSE <<>>)
     \o (IF oldHooks /\ instance.mount /\ render THEN <<Event("will-update", View(next.state))>> ELSE <<>>)
     \o (IF render THEN <<Event("render", View(next.state))>> ELSE <<>>)

RootChildren(mounted) == IF mounted THEN <<<<"class", "item">>>> ELSE <<>>
Offer(cmd) ==
  /\ stage = "idle" /\ (cmd.op = "mount") = ~instance.mount
  /\ ((follow = "none") = (cmd.op # "follow"))
  /\ (cmd.op = "follow" => cmd.props = instance.props)
  /\ (instance.mount /\ cmd.op # "unmount" =>
         cmd.derived = instance.derived /\ cmd.legacy = instance.legacy)
  /\ LET next == IF cmd.op = "unmount" THEN Absent
                  ELSE [mount |-> TRUE, props |-> cmd.props, state |-> Candidates(cmd),
                          derived |-> cmd.derived, legacy |-> cmd.legacy]
         render == Change(cmd, next)
     IN /\ work' = [cmd |-> cmd, next |-> next, render |-> render, snapshot |-> <<>>, origin |-> follow,
                      target |-> IF ~next.mount THEN <<>> ELSE IF render THEN View(next.state) ELSE host]
        /\ trace' = RenderEvents(cmd, next, render)
  /\ previous' = instance /\ stage' = "rendered"
  /\ follow' = IF cmd.op = "follow" THEN "none" ELSE follow
  /\ UNCHANGED <<instance, host, commitVars, rootVars>>

Discard ==
  /\ stage = "rendered"
  /\ stage' = "idle" /\ trace' = <<>>
  /\ follow' = IF work.cmd.op = "follow" THEN work.origin ELSE follow
  /\ UNCHANGED <<instance, host, previous, work, commitVars, rootVars>>

Seal ==
  /\ stage = "rendered"
  /\ LET snap == IF work.render /\ previous.mount /\ (~work.cmd.legacy \/ work.cmd.derived)
                  THEN <<previous.props>> \o View(previous.state) \o host ELSE <<>>
     IN /\ work' = [work EXCEPT !.snapshot = snap]
        /\ trace' = trace \o (IF snap = <<>> THEN <<>> ELSE <<Event("snapshot", snap)>>)
  /\ Commit!Begin([id |-> screen.id + 1, values |-> work.target])
  /\ L2!Request([children |-> RootChildren(work.next.mount), context |-> 0])
  /\ stage' = "sealed"
  /\ follow' = IF work.render /\ work.cmd.followUp = "render" THEN "render" ELSE follow
  /\ UNCHANGED <<instance, host, previous>>

RootFrame ==
  [id |-> visible.id + 1, applied |-> DOMAIN requests,
   children |-> IF work.next.mount THEN <<<<<< "class", "item">>, "mounted">>>> ELSE <<>>,
   context |-> 0, contextReads |-> <<0, 0>>, storeReads |-> <<0, 0>>]
Mutate ==
  /\ stage = "sealed"
  /\ LET unmount == WillUnmount(previous.mount, work.next.mount)
         clean == IF unmount THEN <<Commit!Event(1, 1, "layout-clean")>> ELSE <<>>
     IN /\ Commit!Mutation(clean)
        /\ L2!Publication(RootFrame, clean)
        /\ trace' = trace \o (IF unmount THEN <<Event("will-unmount", host)>> ELSE <<>>)
                       \o (IF work.render \/ unmount THEN <<Event("publish", work.target)>> ELSE <<>>)
  /\ instance' = work.next /\ host' = work.target /\ stage' = "mutation"
  /\ UNCHANGED <<follow, work, previous>>

Layout ==
  /\ stage = "mutation"
  /\ LET lifecycle == IF ~instance.mount THEN <<>>
          ELSE IF ~previous.mount THEN <<Event("did-mount", host)>>
          ELSE IF DidUpdate(previous.mount, instance.mount, work.render) THEN <<Event("did-update", work.snapshot \o host)>> ELSE <<>>
         batch == IF lifecycle = <<>> THEN <<>> ELSE <<Commit!Event(1, 1, "layout-setup")>>
     IN /\ trace' = trace \o lifecycle \o
                  (IF work.cmd.callback THEN <<Event("callback", View(instance.state))>> ELSE <<>>)
        /\ Commit!Layout(batch, FALSE)
        /\ L2!Layout(batch, FALSE)
  /\ follow' = IF work.cmd.callback /\ work.cmd.followUp = "callback" THEN "callback" ELSE follow
  /\ stage' = IF instance.mount THEN "idle" ELSE "done"
  /\ UNCHANGED <<instance, host, work, previous>>

Follow ==
  Offer(Command("follow", instance.props, "merge", 4, "allow", instance.derived,
                instance.legacy, FALSE, TRUE, "none"))
ExamplesFor(name) ==
  CASE name = "mount" -> Command("mount", 1, "noop", 0, "allow", TRUE, FALSE, FALSE, FALSE, "none")
    [] name = "guarded-legacy" -> Command("mount", 1, "noop", 0, "allow", TRUE, TRUE, FALSE, FALSE, "none")
    [] name = "legacy" -> Command("mount", 1, "noop", 0, "allow", FALSE, TRUE, FALSE, FALSE, "none")
    [] name = "render" -> Command("mount", 1, "noop", 0, "allow", FALSE, FALSE, FALSE, FALSE, "render")
    [] name = "props" -> Command("props", 2, "append", 0, "allow", TRUE, FALSE, FALSE, TRUE, "none")
    [] name = "legacy-props" -> Command("props", 2, "noop", 0, "allow", FALSE, TRUE, FALSE, FALSE, "none")
    [] name = "deny" -> Command("update", instance.props, "merge", 1, "deny", TRUE, FALSE, FALSE, TRUE, "none")
    [] name = "force" -> Command("update", instance.props, "force", 0, "deny", TRUE, FALSE, FALSE, TRUE, "none")
    [] name = "callback" -> Command("update", instance.props, "merge", 1, "allow", TRUE, FALSE, FALSE, TRUE, "callback")
    [] name = "context" -> Command("update", instance.props, "noop", 0, "deny", TRUE, FALSE, TRUE, TRUE, "none")
    [] name = "pure" -> Command("props", instance.props, "merge", instance.state["x"], "pure", FALSE, FALSE, FALSE, TRUE, "none")
    [] OTHER -> Command("unmount", 0, "noop", 0, "allow", FALSE, FALSE, FALSE, FALSE, "none")

Next ==
  \/ (remaining > 0 /\ \E name \in Cases : Offer(ExamplesFor(name)))
  \/ (remaining > 0 /\ follow # "none" /\ Follow)
  \/ Discard \/ Seal \/ Mutate \/ Layout
Tick ==
  /\ Next
  /\ IF stage = "idle" /\ stage' = "rendered" THEN remaining' = remaining - 1 ELSE UNCHANGED remaining

Spec == Init /\ [][Tick]_vars

Kinds == [i \in DOMAIN trace |-> trace[i].kind]
Count(kind) == Len(SelectSeq(trace, LAMBDA e: e.kind = kind))
Where(kind) == CHOOSE i \in DOMAIN trace : trace[i].kind = kind
Before(left, right) == Count(left) = 0 \/ Count(right) = 0 \/ Where(left) < Where(right)
Committed == stage \in {"mutation", "idle", "done"}
Active == stage \in {"rendered", "sealed", "mutation"} \/ (stage = "idle" /\ trace # <<>>) \/ stage = "done"

\* @ref LLP 0312#b1
PreparedState ==
  Active /\ work.next.mount =>
    LET p == ApplyAt(previous.state, work.cmd.payload, work.cmd.props)
    IN /\ work.next.props = work.cmd.props
       /\ work.next.state["x"] = p["x"]
       /\ work.next.state["y"] = IF work.cmd.derived THEN work.cmd.props ELSE p["y"]

\* @ref LLP 0312#b2
RenderDecision ==
  Active =>
    /\ (work.next.mount /\ (~previous.mount \/ work.cmd.payload.kind = "force" \/ work.cmd.context) => Count("render") = 1)
    /\ (previous.mount /\ work.next.mount /\ work.cmd.policy = "deny" /\
         work.cmd.payload.kind # "force" /\ ~work.cmd.context => Count("render") = 0)
    /\ (previous.mount /\ work.next.mount /\ work.cmd.policy = "pure" /\
         work.cmd.payload.kind # "force" /\ ~work.cmd.context =>
         (Count("render") = 0 <=> previous.props = work.next.props /\ previous.state = work.next.state))

Occurs(kind, due) == Count(kind) = (IF due THEN 1 ELSE 0)
MountedNow == ~previous.mount /\ work.next.mount
UpdatedNow == previous.mount /\ work.next.mount /\ work.render
RemovedNow == previous.mount /\ ~work.next.mount
AfterLayout == stage \in {"idle", "done"}
OldHooks == work.cmd.legacy /\ ~work.cmd.derived

\* @ref LLP 0312#b3 @invariant INV-EFFECTS
EffectOrder ==
  /\ Before("render", "snapshot") /\ Before("snapshot", "publish")
  /\ Before("will-unmount", "publish") /\ Before("publish", "did-mount")
  /\ Before("publish", "did-update") /\ Before("did-mount", "callback")
  /\ Before("did-update", "callback")
  /\ (Active =>
       /\ Occurs("constructor", MountedNow)
       /\ Occurs("snapshot", stage # "rendered" /\ UpdatedNow /\ ~OldHooks)
       /\ Occurs("will-unmount", Committed /\ RemovedNow)
       /\ Occurs("publish", Committed /\ (work.render \/ RemovedNow))
       /\ Occurs("did-mount", AfterLayout /\ MountedNow)
       /\ Occurs("did-update", AfterLayout /\ UpdatedNow)
       /\ Occurs("callback", AfterLayout /\ work.cmd.callback))
  /\ (stage = "sealed" /\ UpdatedNow /\ ~OldHooks =>
       trace[Where("snapshot")].data = <<previous.props, previous.state["x"], previous.state["y"]>> \o host)
  /\ (Count("callback") = 1 => trace[Where("callback")].data = View(instance.state))
  /\ (Count("snapshot") = 1 /\ Count("did-update") = 1 =>
       trace[Where("did-update")].data = trace[Where("snapshot")].data \o host)

\* @ref LLP 0312#b4
PublicationEnabled ==
  /\ (stage = "rendered" => ENABLED (Discard /\ Tick /\ stage' = "idle" /\ trace' = <<>>))
  /\ (stage = "idle" /\ remaining > 0 /\ follow = "none" =>
       \A name \in Cases :
         LET cmd == ExamplesFor(name)
         IN ((cmd.op = "mount") = ~instance.mount /\
             (~instance.mount \/ cmd.op = "unmount" \/
               (cmd.derived = instance.derived /\ cmd.legacy = instance.legacy))) =>
              ENABLED (Tick /\ stage' = "rendered" /\ work'.cmd = cmd))
  /\ (stage = "rendered" => ENABLED (Tick /\ window' = "mutation"))
  /\ (window = "mutation" => ENABLED (Tick /\ window' = "layout" /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (Tick /\ window' = "idle"))

\* @ref LLP 0312#b4 @invariant INV-ATOMIC
AtomicHost ==
  /\ screen.values = host /\ visible.id = screen.id
  /\ (Len(visible.children) = 1) = instance.mount
  /\ (stage \in {"rendered", "sealed"} => instance = previous)
  /\ (Committed /\ Active => instance = work.next /\ host = work.target)

\* @ref LLP 0312#b5
FollowUp ==
  /\ (stage = "idle" /\ Active /\ work.cmd.followUp = "callback" /\ work.cmd.callback => follow = "callback")
  /\ (stage \in {"sealed", "mutation", "idle"} /\ Active /\ work.cmd.followUp = "render" /\ work.render =>
       follow = "render")
  /\ (stage = "idle" /\ follow # "none" => ENABLED Follow)
  /\ (stage = "idle" /\ follow # "none" /\ remaining > 0 => ENABLED (Follow /\ Tick /\ stage' = "rendered" /\ work'.cmd.op = "follow"))

\* @ref LLP 0312#b6
LegacyCallbacks ==
  /\ Before("will-mount", "render") /\ Before("will-receive", "will-update")
  /\ Before("will-update", "render")
  /\ (Active =>
       /\ Occurs("will-mount", OldHooks /\ MountedNow)
       /\ Occurs("will-receive", OldHooks /\ work.cmd.op = "props")
       /\ Occurs("will-update", OldHooks /\ UpdatedNow))
====
