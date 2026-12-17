---- MODULE StrictMode ----
EXTENDS Integers, Sequences
CONSTANTS MaxSlots, MaxDep
VARIABLES span, renderClass, yieldFlag, phase, begun, done, attempt, recorded
VARIABLES placed, mounted, stage, cause, kinds, deps, previous, installed, layout, passives
VARIABLE s

R == INSTANCE RenderPhaseContract WITH MaxSize <- 1, DeferredClasses <- {}
E == INSTANCE EffectsContract
Public == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- s

RenderVars == <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded>>
EffectVars == <<placed, mounted, stage, cause, kinds, deps, previous, installed, layout, passives>>

Init ==
  /\ R!Init /\ E!Init
  /\ \E dev, strict \in BOOLEAN, op \in {"mount", "update", "unmount"}, value \in 0..MaxDep:
       s = [dev |-> dev, strict |-> strict, operation |-> op,
            value |-> IF op = "unmount" THEN 0 ELSE value, pc |-> "place", trace |-> <<>>]

Move(pc) == s' = [s EXCEPT !.pc = pc]
Record(pc, entries) == s' = [s EXCEPT !.pc = pc, !.trace = @ \o entries]
Validate == s.dev /\ s.strict
Target == [slot \in E!Slots |-> s.value]

\* Give retained components their ordinary installed effects before testing
\* the selected operation. That preparatory mount is outside its observation.
Place ==
  /\ s.pc = "place"
  /\ \E shape \in [E!Slots -> E!Kind]: E!Place(shape)
  /\ Move(IF s.operation = "mount" THEN "start" ELSE "prepare")
  /\ UNCHANGED RenderVars
Prepare ==
  /\ s.pc = "prepare"
  /\ E!Mount([slot \in E!Slots |-> 0])
  /\ Move("prepare-passive")
  /\ UNCHANGED RenderVars
PreparePassive ==
  /\ s.pc = "prepare-passive"
  /\ E!Passive /\ Move("start")
  /\ UNCHANGED RenderVars

Start ==
  /\ s.pc = "start"
  /\ R!Start("sync", 1)
  /\ Move(IF s.operation = "unmount" THEN "complete" ELSE "call")
  /\ UNCHANGED EffectVars
Call ==
  /\ s.pc = "call"
  /\ R!Begin
  /\ Record(IF Validate THEN "call-again" ELSE "finish-call", <<<<"render", s.value>>>>)
  /\ UNCHANGED EffectVars
CallAgain ==
  /\ s.pc = "call-again"
  /\ Record("finish-call", <<<<"render", s.value>>>>)
  /\ UNCHANGED <<RenderVars, EffectVars>>
FinishCall ==
  /\ s.pc \in {"finish-call", "complete"}
  /\ (IF s.pc = "complete" THEN R!Begin ELSE R!Complete)
  /\ Move(IF s.pc = "complete" THEN "finish-call" ELSE "layout")
  /\ UNCHANGED EffectVars

\* Decode the existing effects contract's lists, preserving callback identity
\* and the dependency value captured by the setup being called or cleaned up.
Decode(events) ==
  LET codes == SelectSeq(events, LAMBDA x: x # 0)
  IN [i \in 1..Len(codes) |->
    LET code == codes[i]
    IN IF code <= MaxSlots THEN <<"cleanup", <<code, previous[code]>>>>
       ELSE LET slot == code - MaxSlots IN <<"setup", <<slot, deps[slot]>>>>]
LayoutClean == SelectSeq(Decode(layout), LAMBDA e: e[1] = "cleanup")
LayoutSetup == SelectSeq(Decode(layout), LAMBDA e: e[1] = "setup")

Layout ==
  /\ s.pc = "layout"
  /\ CASE s.operation = "mount" -> E!Mount(Target)
       [] s.operation = "update" -> E!Update(Target)
       [] OTHER -> E!Unmount
  /\ Record("publish", LayoutClean')
  /\ UNCHANGED RenderVars
Publish ==
  /\ s.pc = "publish"
  /\ phase = "finished" /\ recorded = attempt
  /\ Record("passive", <<<<"publish", s.value>>>> \o LayoutSetup)
  /\ UNCHANGED <<RenderVars, EffectVars>>
Passive ==
  /\ s.pc = "passive"
  /\ E!Passive
  /\ Record(IF Validate /\ s.operation = "mount" THEN "layout-cleanup" ELSE "done",
            Decode(passives)')
  /\ UNCHANGED RenderVars

Cleanup(xs) == [i \in 1..Len(xs) |-> <<"cleanup", xs[i][2]>>]
Replay ==
  /\ CASE s.pc = "layout-cleanup" -> Record("passive-cleanup", Cleanup(LayoutSetup))
       [] s.pc = "passive-cleanup" -> Record("layout-setup", Cleanup(Decode(passives)))
       [] s.pc = "layout-setup" -> Record("passive-setup", LayoutSetup)
       [] s.pc = "passive-setup" -> Record("done", Decode(passives))
       [] OTHER -> FALSE
  /\ UNCHANGED <<RenderVars, EffectVars>>

Next == Place \/ Prepare \/ PreparePassive \/ Start \/ Call \/ CallAgain \/
        FinishCall \/ Layout \/ Publish \/ Passive \/ Replay

Observed == Public!Event(s.dev, s.strict, s.operation, s.value,
                         Decode(layout), Decode(passives), s.trace, Public!NoWindow)

\* @ref LLP 0024#b1
RenderRefines == s.pc = "done" => Public!RenderAgrees(Observed)
\* @ref LLP 0024#b2
EffectsRefine == s.pc = "done" => Public!EffectsAgree(Observed)
\* @ref LLP 0024#b3
OrderRefines == s.pc = "done" => Public!OrderAgrees(Observed)
====
