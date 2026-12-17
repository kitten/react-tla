---- MODULE ClientWrappers ----
EXTENDS Naturals, Sequences

VARIABLES source, dev, phase, shape, wrapper, outside, fallback, fresh,
          cell, forward, owner, alias, hook, legacy, attached, events, current, dep
vars == <<source, dev, phase, shape, wrapper, outside, fallback, fresh,
          cell, forward, owner, alias, hook, legacy, attached, events, current, dep>>

Init ==
  /\ source \in {"main","release"} /\ dev \in BOOLEAN /\ phase = 0
  /\ shape = <<TRUE, TRUE, TRUE, TRUE>> /\ wrapper = <<TRUE, TRUE>>
  /\ outside = IF dev THEN "null" ELSE "absent"
  /\ fallback = <<0, 0>> /\ current = 0 /\ dep = 0
  /\ fresh = <<>> /\ cell = <<>> /\ forward = <<>> /\ owner = "none"
  /\ alias = <<>> /\ hook = 0 /\ legacy = 0 /\ attached = FALSE /\ events = <<>>

Cleanup == IF dep = 0 THEN <<>> ELSE << <<"cleanup", dep, attached>> >>
Render ==
  LET n == phase + 1
      nextDep == IF n < 3 THEN 1 ELSE 2
      setup == IF nextDep = dep THEN <<>> ELSE Cleanup \o << <<"setup", nextDep, attached>> >>
      provider == n + 1
      prefixed == source = "main"
  IN /\ phase < 3 /\ phase' = n
     /\ hook' = provider /\ legacy' = provider
     /\ fresh' = <<TRUE, TRUE, dev>>
     /\ cell' = <<current # 0, IF current = 0 THEN n ELSE current>>
     /\ forward' = <<TRUE, FALSE, attached>>
     /\ owner' = IF dev THEN <<"child", "WrapOwner">> ELSE "absent"
     /\ alias' = <<prefixed, IF prefixed /\ dev THEN 1 ELSE 0, n>>
     /\ attached' = TRUE /\ current' = n + 10 /\ dep' = nextDep
     /\ events' = setup \o << <<"layout", nextDep, attached'>> >>
     /\ UNCHANGED <<source, dev, shape, wrapper, outside, fallback>>

Remove ==
  /\ phase = 3 /\ phase' = 4 /\ attached' = FALSE /\ events' = Cleanup
  /\ UNCHANGED <<source, dev, shape, wrapper, outside, fallback, fresh,
                 cell, forward, owner, alias, hook, legacy, current, dep>>
Spec == Init /\ [][Render \/ Remove]_vars
Mounted == phase \in 1..3

\* @ref LLP 0404#b1
ContextShape == shape = <<TRUE, TRUE, TRUE, TRUE>> /\ fallback = <<0, 0>>
\* @ref LLP 0404#b1
ConsumerRead == Mounted => hook = phase + 1 /\ legacy = hook
\* @ref LLP 0404#b2
NewObject == Mounted => fresh = <<TRUE, TRUE, dev>>
\* @ref LLP 0404#b2
HeldObject == Mounted => cell = (IF phase = 1 THEN <<FALSE, 1>> ELSE <<TRUE, phase + 9>>)
\* @ref LLP 0404#b3
Forwarded ==
  /\ wrapper = <<TRUE, TRUE>> /\ attached = Mounted
  /\ (Mounted => forward = <<TRUE, FALSE, phase > 1>>)
\* @ref LLP 0404#b4
InsertionOrder ==
  events = CASE phase = 0 -> <<>>
             [] phase = 1 -> << <<"setup",1,FALSE>>, <<"layout",1,TRUE>> >>
             [] phase = 2 -> << <<"layout",1,TRUE>> >>
             [] phase = 3 -> << <<"cleanup",1,TRUE>>, <<"setup",2,TRUE>>, <<"layout",2,TRUE>> >>
             [] OTHER -> << <<"cleanup",2,TRUE>> >>
\* @ref LLP 0404#b5
OwnerCapture ==
  /\ outside = (IF dev THEN "null" ELSE "absent")
  /\ (Mounted => owner = (IF dev THEN <<"child", "WrapOwner">> ELSE "absent"))
\* @ref LLP 0404#b6
AliasWarning ==
  Mounted => alias = (IF source = "release" THEN <<FALSE,0,phase>>
                      ELSE <<TRUE,IF dev THEN 1 ELSE 0,phase>>)
====
