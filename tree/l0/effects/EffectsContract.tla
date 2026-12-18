---- MODULE EffectsContract ----
\* One component, with its layout list followed by a later passive list.
\* Children before parents, and phase order across a tree, are not this module.
EXTENDS Integers, Sequences

CONSTANTS MaxSlots, MaxDep
ASSUME MaxSlots \in Nat /\ MaxDep \in Nat

Slots == 1..MaxSlots
Positions == 1..(2 * MaxSlots)
Kind == {"none", "layout", "passive"}
Dep == 0..MaxDep

VARIABLES placed, mounted, stage, cause, kinds, deps, previous, installed, layout, passives
vars == <<placed, mounted, stage, cause, kinds, deps, previous, installed, layout, passives>>

IsLayout(kind) == kind = "layout"
IsPassive(kind) == kind = "passive"

\* Cleanup codes come first, then setup codes, both in slot order.
\* Compact the selected codes and pad the rest of the list with zeroes.
EventList(clean, setup) ==
  LET codes == [i \in Positions |-> i]
      Selected(code) == IF code <= MaxSlots THEN clean[code] ELSE setup[code - MaxSlots]
      events == SelectSeq(codes, Selected)
  IN [i \in Positions |-> IF i <= Len(events) THEN events[i] ELSE 0]

EmptyList == [i \in Positions |-> 0]
NoEvents == [slot \in Slots |-> FALSE]

\* @ref LLP 0477#b2
\* One phase list. Zero means no destroy. Each nonzero entry identifies
\* the setup that returned the destroy. A throwing setup returns none.
CallbackSlots(debt, setup) ==
  LET due == [i \in Slots |-> debt[i] # 0]
      codes == IF setup THEN EventList(NoEvents, [i \in Slots |-> TRUE])
               ELSE EventList(due, NoEvents)
      calls == SelectSeq(codes, LAMBDA c : c # 0)
  IN [i \in DOMAIN calls |-> IF setup THEN calls[i] - MaxSlots ELSE calls[i]]

ClearDestroy(debt, i) == [debt EXCEPT ![i] = 0]
AfterSetup(debt, i, generation, failed) ==
  [debt EXCEPT ![i] = IF failed THEN 0 ELSE generation]

Changed(kind, next, prior) == kind # "none" /\ next # prior

NextDeps(values) == [slot \in Slots |-> IF kinds[slot] = "none" THEN 0 ELSE values[slot]]

InLayout(code) == \E i \in Positions : layout[i] = code
InPassive(code) == \E i \in Positions : passives[i] = code

Mentioned(slot) ==
  \/ InLayout(slot) \/ InLayout(MaxSlots + slot)
  \/ InPassive(slot) \/ InPassive(MaxSlots + slot)

OrderOk(events) ==
  \A i \in 2..(2 * MaxSlots) :
    events[i] = 0 \/ (events[i - 1] # 0 /\ events[i - 1] < events[i])

CodeOk(code, kind) ==
  IF code = 0 THEN TRUE
  ELSE IF code \notin Positions THEN FALSE
  ELSE kinds[IF code <= MaxSlots THEN code ELSE code - MaxSlots] = kind

Init ==
  /\ placed = FALSE
  /\ mounted = FALSE
  /\ stage = "open"
  /\ cause = "none"
  /\ kinds = [slot \in Slots |-> "none"]
  /\ deps = [slot \in Slots |-> 0]
  /\ previous = deps
  /\ installed = NoEvents
  /\ layout = EmptyList
  /\ passives = EmptyList

Place(newKinds) ==
  /\ ~placed
  /\ placed' = TRUE
  /\ kinds' = newKinds
  /\ UNCHANGED <<mounted, stage, cause, deps, previous, installed, layout, passives>>

Mount(values) ==
  /\ placed /\ ~mounted /\ stage = "open"
  /\ LET next == NextDeps(values)
         setup == [slot \in Slots |-> IsLayout(kinds[slot])]
     IN /\ deps' = next
        /\ previous' = next
        /\ layout' = EventList(NoEvents, setup)
        /\ passives' = EmptyList
        /\ installed' = setup
        /\ mounted' = TRUE
        /\ cause' = "mount"
        /\ stage' = "layout"
        /\ UNCHANGED <<placed, kinds>>

Update(values) ==
  /\ mounted /\ stage = "settled"
  /\ LET next == NextDeps(values)
         setup == [slot \in Slots |-> IsLayout(kinds[slot]) /\ Changed(kinds[slot], next[slot], deps[slot])]
         clean == [slot \in Slots |-> setup[slot] /\ installed[slot]]
     IN /\ previous' = deps
        /\ deps' = next
        /\ layout' = EventList(clean, setup)
        /\ passives' = EmptyList
        /\ installed' = [slot \in Slots |-> IF IsLayout(kinds[slot]) THEN TRUE ELSE installed[slot]]
        /\ cause' = "update"
        /\ stage' = "layout"
        /\ UNCHANGED <<placed, mounted, kinds>>

Unmount ==
  /\ mounted /\ stage = "settled"
  /\ LET drop == [slot \in Slots |-> IsLayout(kinds[slot]) /\ installed[slot]]
     IN /\ layout' = EventList(drop, NoEvents)
        /\ passives' = EmptyList
        /\ installed' = [slot \in Slots |-> IF IsLayout(kinds[slot]) THEN FALSE ELSE installed[slot]]
        /\ cause' = "unmount"
        /\ stage' = "layout"
        /\ UNCHANGED <<placed, mounted, kinds, deps, previous>>

Passive ==
  /\ stage = "layout"
  /\ LET again(slot) == kinds[slot] # "none" /\ deps[slot] # previous[slot]
         clean == [slot \in Slots |-> IsPassive(kinds[slot]) /\ installed[slot] /\
                           (cause = "unmount" \/ (cause = "update" /\ again(slot)))]
         setup == [slot \in Slots |-> IsPassive(kinds[slot]) /\
                           (cause = "mount" \/ (cause = "update" /\ again(slot)))]
     IN /\ passives' = EventList(clean, setup)
        /\ installed' = [slot \in Slots |-> IF IsPassive(kinds[slot]) THEN cause # "unmount" ELSE installed[slot]]
        /\ stage' = IF cause = "unmount" THEN "gone" ELSE "settled"
        /\ UNCHANGED <<placed, mounted, cause, kinds, deps, previous, layout>>

Next ==
  \/ \E newKinds \in [Slots -> Kind] : Place(newKinds)
  \/ \E values \in [Slots -> Dep] : Mount(values)
  \/ \E values \in [Slots -> Dep] : Update(values)
  \/ Unmount
  \/ Passive

Spec == Init /\ [][Next]_vars

MountedSlot(slot) ==
  LET kind == kinds[slot]
      clean == slot
      setup == MaxSlots + slot
  IN IF kind = "none" THEN ~Mentioned(slot)
     ELSE IF kind = "layout" THEN InLayout(setup) /\ ~InLayout(clean) /\ ~InPassive(setup) /\ ~InPassive(clean)
     ELSE IF stage = "layout" THEN ~Mentioned(slot)
     ELSE InPassive(setup) /\ ~InPassive(clean) /\ ~InLayout(setup) /\ ~InLayout(clean)

ClearedSlot(slot) ==
  LET kind == kinds[slot]
      clean == slot
      setup == MaxSlots + slot
  IN IF kind = "none" THEN ~Mentioned(slot)
     ELSE IF kind = "layout" THEN InLayout(clean) /\ ~InLayout(setup) /\ ~InPassive(clean) /\ ~InPassive(setup)
     ELSE IF stage = "layout" THEN ~InLayout(clean) /\ ~InLayout(setup) /\ ~InPassive(clean) /\ ~InPassive(setup)
     ELSE InPassive(clean) /\ ~InPassive(setup) /\ ~InLayout(clean) /\ ~InLayout(setup)

Skipped(slot) ==
  kinds[slot] = "none" \/ deps[slot] # previous[slot] \/ ~Mentioned(slot)

Paired(slot) ==
  LET kind == kinds[slot]
      clean == slot
      setup == MaxSlots + slot
  IN \/ cause # "update"
     \/ kind = "none"
     \/ deps[slot] = previous[slot]
     \/ /\ kind = "layout"
        /\ InLayout(clean) /\ InLayout(setup)
     \/ /\ kind = "passive"
        /\ stage = "layout"
        /\ ~InLayout(clean) /\ ~InLayout(setup)
        /\ ~InPassive(clean) /\ ~InPassive(setup)
     \/ /\ kind = "passive"
        /\ stage # "layout"
        /\ InPassive(clean) /\ InPassive(setup)

\* @ref LLP 0016#b1 @source COMMENTED
MountRunsSetup == cause # "mount" \/ (\A slot \in Slots : MountedSlot(slot))

\* @ref LLP 0016#b2 @source COMMENTED
EqualDepsSkip == cause # "update" \/ (\A slot \in Slots : Skipped(slot))

\* @ref LLP 0016#b2 @source DERIVED
DependenciesWithinBound ==
  \A slot \in Slots : deps[slot] \in 0..MaxDep

\* @ref LLP 0016#b3 @invariant INV-EFFECTS @source DERIVED
CleanupThenSetup ==
  /\ OrderOk(layout)
  /\ OrderOk(passives)
  /\ \A slot \in Slots : Paired(slot)

\* @ref LLP 0016#b4 @source COMMENTED
UnmountRunsCleanup == cause # "unmount" \/ (\A slot \in Slots : ClearedSlot(slot))

\* @ref LLP 0016#b5 @source COMMENTED
PassiveNotInLayout ==
  /\ \A i \in Positions : CodeOk(layout[i], "layout")
  /\ \A i \in Positions : CodeOk(passives[i], "passive")
====
