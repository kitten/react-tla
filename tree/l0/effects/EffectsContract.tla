---- MODULE EffectsContract ----
\* One component. At most three effects. Kinds are layout and passive.
\* Deps are 0..MaxDep. The checked value is 2. Equality is identity.
\* The layout list is cleanups then setups of layout effects.
\* The passive list is the same for passive effects, and it is a later step.
\* Codes 1, 2, 3 are cleanups. Codes 4, 5, 6 are setups. 0 is empty.
\* Children before parents, and phase order across a tree, are not this module.
EXTENDS Integers

CONSTANT MaxDep
ASSUME MaxDep \in Nat /\ MaxDep >= 0
Kind == {"none", "layout", "passive"}
Dep == 0..MaxDep

VARIABLES placed, mounted, stage, cause,
          kind0, kind1, kind2, dep0, dep1, dep2, prev0, prev1, prev2,
          installed0, installed1, installed2,
          l0, l1, l2, l3, l4, l5, p0, p1, p2, p3, p4, p5
vars == <<placed, mounted, stage, cause,
          kind0, kind1, kind2, dep0, dep1, dep2, prev0, prev1, prev2,
          installed0, installed1, installed2,
          l0, l1, l2, l3, l4, l5, p0, p1, p2, p3, p4, p5>>

IsLayout(kind) == kind = "layout"
IsPassive(kind) == kind = "passive"

\* Action helper. The properties below do not call this.
Pack(index, c0, c1, c2, s0, s1, s2) ==
  LET n0 == IF c0 THEN 1 ELSE 0
      n1 == n0 + IF c1 THEN 1 ELSE 0
      n2 == n1 + IF c2 THEN 1 ELSE 0
      n3 == n2 + IF s0 THEN 1 ELSE 0
      n4 == n3 + IF s1 THEN 1 ELSE 0
  IN IF c0 /\ index = 0 THEN 1
     ELSE IF c1 /\ index = n0 THEN 2
     ELSE IF c2 /\ index = n1 THEN 3
     ELSE IF s0 /\ index = n2 THEN 4
     ELSE IF s1 /\ index = n3 THEN 5
     ELSE IF s2 /\ index = n4 THEN 6
     ELSE 0

List(c0, c1, c2, s0, s1, s2) ==
  <<Pack(0, c0, c1, c2, s0, s1, s2),
    Pack(1, c0, c1, c2, s0, s1, s2),
    Pack(2, c0, c1, c2, s0, s1, s2),
    Pack(3, c0, c1, c2, s0, s1, s2),
    Pack(4, c0, c1, c2, s0, s1, s2),
    Pack(5, c0, c1, c2, s0, s1, s2)>>

\* Action helper. Properties compare deps themselves.
Changed(kind, next, previous) == kind # "none" /\ next # previous

NextDep(kind, value) == IF kind = "none" THEN 0 ELSE value

KindOf(slot) == IF slot = 0 THEN kind0 ELSE IF slot = 1 THEN kind1 ELSE kind2

DepOf(slot) == IF slot = 0 THEN dep0 ELSE IF slot = 1 THEN dep1 ELSE dep2

PrevOf(slot) == IF slot = 0 THEN prev0 ELSE IF slot = 1 THEN prev1 ELSE prev2

Seen(code, a, b, c, d, e, f) ==
  a = code \/ b = code \/ c = code \/ d = code \/ e = code \/ f = code

InLayout(code) == Seen(code, l0, l1, l2, l3, l4, l5)

InPassive(code) == Seen(code, p0, p1, p2, p3, p4, p5)

Mentioned(slot) ==
  \/ InLayout(slot + 1) \/ InLayout(slot + 4)
  \/ InPassive(slot + 1) \/ InPassive(slot + 4)

StepOk(left, right) == right = 0 \/ (left # 0 /\ left < right)

OrderOk(a, b, c, d, e, f) ==
  /\ StepOk(a, b) /\ StepOk(b, c) /\ StepOk(c, d) /\ StepOk(d, e) /\ StepOk(e, f)

SlotOf(code) ==
  IF code = 1 \/ code = 4 THEN 0
  ELSE IF code = 2 \/ code = 5 THEN 1
  ELSE IF code = 3 \/ code = 6 THEN 2
  ELSE -1

LayoutCode(code) ==
  code = 0 \/ (SlotOf(code) >= 0 /\ KindOf(SlotOf(code)) = "layout")

PassiveCode(code) ==
  code = 0 \/ (SlotOf(code) >= 0 /\ KindOf(SlotOf(code)) = "passive")

Init ==
  /\ placed = FALSE
  /\ mounted = FALSE
  /\ stage = "open"
  /\ cause = "none"
  /\ kind0 = "none" /\ kind1 = "none" /\ kind2 = "none"
  /\ dep0 = 0 /\ dep1 = 0 /\ dep2 = 0
  /\ prev0 = 0 /\ prev1 = 0 /\ prev2 = 0
  /\ installed0 = FALSE /\ installed1 = FALSE /\ installed2 = FALSE
  /\ l0 = 0 /\ l1 = 0 /\ l2 = 0 /\ l3 = 0 /\ l4 = 0 /\ l5 = 0
  /\ p0 = 0 /\ p1 = 0 /\ p2 = 0 /\ p3 = 0 /\ p4 = 0 /\ p5 = 0

Place(a, b, c) ==
  /\ ~placed
  /\ placed' = TRUE
  /\ kind0' = a /\ kind1' = b /\ kind2' = c
  /\ UNCHANGED <<mounted, stage, cause, dep0, dep1, dep2, prev0, prev1, prev2,
                 installed0, installed1, installed2,
                 l0, l1, l2, l3, l4, l5, p0, p1, p2, p3, p4, p5>>

Mount(d0, d1, d2) ==
  /\ placed /\ ~mounted /\ stage = "open"
  /\ LET next0 == NextDep(kind0, d0)
         next1 == NextDep(kind1, d1)
         next2 == NextDep(kind2, d2)
         mount0 == IsLayout(kind0)
         mount1 == IsLayout(kind1)
         mount2 == IsLayout(kind2)
         list == List(FALSE, FALSE, FALSE, mount0, mount1, mount2)
     IN /\ dep0' = next0 /\ dep1' = next1 /\ dep2' = next2
        /\ prev0' = next0 /\ prev1' = next1 /\ prev2' = next2
        /\ l0' = list[1] /\ l1' = list[2] /\ l2' = list[3]
        /\ l3' = list[4] /\ l4' = list[5] /\ l5' = list[6]
        /\ p0' = 0 /\ p1' = 0 /\ p2' = 0 /\ p3' = 0 /\ p4' = 0 /\ p5' = 0
        /\ installed0' = mount0 /\ installed1' = mount1 /\ installed2' = mount2
        /\ mounted' = TRUE
        /\ cause' = "mount"
        /\ stage' = "layout"
        /\ UNCHANGED <<placed, kind0, kind1, kind2>>

Update(d0, d1, d2) ==
  /\ mounted /\ stage = "settled"
  /\ LET next0 == NextDep(kind0, d0)
         next1 == NextDep(kind1, d1)
         next2 == NextDep(kind2, d2)
         ch0 == Changed(kind0, next0, dep0)
         ch1 == Changed(kind1, next1, dep1)
         ch2 == Changed(kind2, next2, dep2)
         clean0 == IsLayout(kind0) /\ installed0 /\ ch0
         clean1 == IsLayout(kind1) /\ installed1 /\ ch1
         clean2 == IsLayout(kind2) /\ installed2 /\ ch2
         setup0 == IsLayout(kind0) /\ ch0
         setup1 == IsLayout(kind1) /\ ch1
         setup2 == IsLayout(kind2) /\ ch2
         list == List(clean0, clean1, clean2, setup0, setup1, setup2)
     IN /\ prev0' = dep0 /\ prev1' = dep1 /\ prev2' = dep2
        /\ dep0' = next0 /\ dep1' = next1 /\ dep2' = next2
        /\ l0' = list[1] /\ l1' = list[2] /\ l2' = list[3]
        /\ l3' = list[4] /\ l4' = list[5] /\ l5' = list[6]
        /\ p0' = 0 /\ p1' = 0 /\ p2' = 0 /\ p3' = 0 /\ p4' = 0 /\ p5' = 0
        /\ installed0' = IF IsLayout(kind0) THEN TRUE ELSE installed0
        /\ installed1' = IF IsLayout(kind1) THEN TRUE ELSE installed1
        /\ installed2' = IF IsLayout(kind2) THEN TRUE ELSE installed2
        /\ cause' = "update"
        /\ stage' = "layout"
        /\ UNCHANGED <<placed, mounted, kind0, kind1, kind2>>

Unmount ==
  /\ mounted /\ stage = "settled"
  /\ LET drop0 == IsLayout(kind0) /\ installed0
         drop1 == IsLayout(kind1) /\ installed1
         drop2 == IsLayout(kind2) /\ installed2
         list == List(drop0, drop1, drop2, FALSE, FALSE, FALSE)
     IN /\ l0' = list[1] /\ l1' = list[2] /\ l2' = list[3]
        /\ l3' = list[4] /\ l4' = list[5] /\ l5' = list[6]
        /\ p0' = 0 /\ p1' = 0 /\ p2' = 0 /\ p3' = 0 /\ p4' = 0 /\ p5' = 0
        /\ installed0' = IF IsLayout(kind0) THEN FALSE ELSE installed0
        /\ installed1' = IF IsLayout(kind1) THEN FALSE ELSE installed1
        /\ installed2' = IF IsLayout(kind2) THEN FALSE ELSE installed2
        /\ cause' = "unmount"
        /\ stage' = "layout"
        /\ UNCHANGED <<placed, mounted, kind0, kind1, kind2, dep0, dep1, dep2, prev0, prev1, prev2>>

Passive ==
  /\ stage = "layout"
  /\ LET again0 == kind0 # "none" /\ dep0 # prev0
         again1 == kind1 # "none" /\ dep1 # prev1
         again2 == kind2 # "none" /\ dep2 # prev2
         clean0 == IF cause = "unmount" THEN IsPassive(kind0) /\ installed0
                   ELSE IF cause = "update" THEN IsPassive(kind0) /\ installed0 /\ again0
                   ELSE FALSE
         clean1 == IF cause = "unmount" THEN IsPassive(kind1) /\ installed1
                   ELSE IF cause = "update" THEN IsPassive(kind1) /\ installed1 /\ again1
                   ELSE FALSE
         clean2 == IF cause = "unmount" THEN IsPassive(kind2) /\ installed2
                   ELSE IF cause = "update" THEN IsPassive(kind2) /\ installed2 /\ again2
                   ELSE FALSE
         setup0 == IF cause = "mount" THEN IsPassive(kind0)
                   ELSE IF cause = "update" THEN IsPassive(kind0) /\ again0
                   ELSE FALSE
         setup1 == IF cause = "mount" THEN IsPassive(kind1)
                   ELSE IF cause = "update" THEN IsPassive(kind1) /\ again1
                   ELSE FALSE
         setup2 == IF cause = "mount" THEN IsPassive(kind2)
                   ELSE IF cause = "update" THEN IsPassive(kind2) /\ again2
                   ELSE FALSE
         list == List(clean0, clean1, clean2, setup0, setup1, setup2)
     IN /\ p0' = list[1] /\ p1' = list[2] /\ p2' = list[3]
        /\ p3' = list[4] /\ p4' = list[5] /\ p5' = list[6]
        /\ installed0' = IF IsPassive(kind0) THEN cause # "unmount" ELSE installed0
        /\ installed1' = IF IsPassive(kind1) THEN cause # "unmount" ELSE installed1
        /\ installed2' = IF IsPassive(kind2) THEN cause # "unmount" ELSE installed2
        /\ stage' = IF cause = "unmount" THEN "gone" ELSE "settled"
        /\ UNCHANGED <<placed, mounted, cause, kind0, kind1, kind2,
                       dep0, dep1, dep2, prev0, prev1, prev2,
                       l0, l1, l2, l3, l4, l5>>

Next ==
  \/ \E a, b, c \in Kind : Place(a, b, c)
  \/ \E d0, d1, d2 \in Dep : Mount(d0, d1, d2)
  \/ \E d0, d1, d2 \in Dep : Update(d0, d1, d2)
  \/ Unmount
  \/ Passive

Spec == Init /\ [][Next]_vars

MountedSlot(slot) ==
  LET kind == KindOf(slot)
      clean == slot + 1
      setup == slot + 4
  IN IF kind = "none" THEN ~Mentioned(slot)
     ELSE IF kind = "layout" THEN InLayout(setup) /\ ~InLayout(clean) /\ ~InPassive(setup) /\ ~InPassive(clean)
     ELSE IF stage = "layout" THEN ~Mentioned(slot)
     ELSE InPassive(setup) /\ ~InPassive(clean) /\ ~InLayout(setup) /\ ~InLayout(clean)

ClearedSlot(slot) ==
  LET kind == KindOf(slot)
      clean == slot + 1
      setup == slot + 4
  IN IF kind = "none" THEN ~Mentioned(slot)
     ELSE IF kind = "layout" THEN InLayout(clean) /\ ~InLayout(setup) /\ ~InPassive(clean) /\ ~InPassive(setup)
     ELSE IF stage = "layout" THEN ~InLayout(clean) /\ ~InLayout(setup) /\ ~InPassive(clean) /\ ~InPassive(setup)
     ELSE InPassive(clean) /\ ~InPassive(setup) /\ ~InLayout(clean) /\ ~InLayout(setup)

Skipped(slot) ==
  KindOf(slot) = "none" \/ DepOf(slot) # PrevOf(slot) \/ ~Mentioned(slot)

Paired(slot) ==
  LET kind == KindOf(slot)
      clean == slot + 1
      setup == slot + 4
  IN \/ cause # "update"
     \/ kind = "none"
     \/ DepOf(slot) = PrevOf(slot)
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
MountRunsSetup == cause # "mount" \/ (MountedSlot(0) /\ MountedSlot(1) /\ MountedSlot(2))

\* @ref LLP 0016#b2 @source COMMENTED
EqualDepsSkip == cause # "update" \/ (Skipped(0) /\ Skipped(1) /\ Skipped(2))

\* @ref LLP 0016#b3 @invariant INV-EFFECTS @source DERIVED
CleanupThenSetup ==
  /\ OrderOk(l0, l1, l2, l3, l4, l5)
  /\ OrderOk(p0, p1, p2, p3, p4, p5)
  /\ Paired(0) /\ Paired(1) /\ Paired(2)

\* @ref LLP 0016#b4 @source COMMENTED
UnmountRunsCleanup == cause # "unmount" \/ (ClearedSlot(0) /\ ClearedSlot(1) /\ ClearedSlot(2))

\* @ref LLP 0016#b5 @source COMMENTED
PassiveNotInLayout ==
  /\ LayoutCode(l0) /\ LayoutCode(l1) /\ LayoutCode(l2)
  /\ LayoutCode(l3) /\ LayoutCode(l4) /\ LayoutCode(l5)
  /\ PassiveCode(p0) /\ PassiveCode(p1) /\ PassiveCode(p2)
  /\ PassiveCode(p3) /\ PassiveCode(p4) /\ PassiveCode(p5)
====
