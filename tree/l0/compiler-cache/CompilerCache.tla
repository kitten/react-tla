---- MODULE CompilerCache ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea, ReactFiberHooks.js:1169.
EXTENDS Naturals, Sequences
CONSTANTS Budget, Inputs, SlotCount, Policies
VARIABLES left, sharing, mounted, phase, current, draft, atStart, reported, slot
vars == <<left, sharing, mounted, phase, current, draft, atStart, reported, slot>>

EmptyCache(n) == [i \in 1..n |-> <<0, 0>>]
InitWith(share, count) ==
  /\ left = Budget /\ sharing = share /\ mounted = FALSE /\ phase = "idle"
  /\ current = EmptyCache(count) /\ draft = current /\ atStart = current
  /\ reported = <<0, 0>> /\ slot = 0
Init == \E share \in Policies : InitWith(share, SlotCount)

Begin ==
  /\ phase = "idle" /\ phase' = "started"
  /\ draft' = current /\ atStart' = current /\ slot' = 0 /\ reported' = <<0, 0>>
  /\ UNCHANGED <<sharing, mounted, current>>

Read(which, input) ==
  /\ phase = "started" /\ which = slot + 1 /\ which \in DOMAIN draft /\ input > 0
  /\ reported' = draft[which] /\ slot' = which
  /\ draft' = [draft EXCEPT ![which] = <<input, input * 10>>]
  /\ current' = IF sharing /\ mounted THEN draft' ELSE current
  /\ UNCHANGED <<left, sharing, mounted, phase, atStart>>

Commit ==
  /\ phase = "started" /\ phase' = "idle" /\ current' = draft /\ mounted' = TRUE
  /\ UNCHANGED <<left, sharing, draft, atStart, reported, slot>>
Discard ==
  /\ phase = "started" /\ phase' = "idle"
  /\ UNCHANGED <<left, sharing, mounted, current, draft, atStart, reported, slot>>

Next ==
  \/ left > 0 /\ left' = left - 1 /\ Begin
  \/ \E i \in DOMAIN draft, input \in Inputs : Read(i, input)
  \/ Commit \/ Discard
Spec == Init /\ [][Next]_vars

\* @ref LLP 0322#b1
RowsByCallPosition ==
  /\ (slot > 0 => reported = atStart[slot])
  /\ \A i \in DOMAIN draft : i > slot => draft[i] = atStart[i]

\* @ref LLP 0322#b2
CachePolicy ==
  phase = "started" => current = (IF sharing /\ mounted THEN draft ELSE atStart)

\* @ref LLP 0322#b3
PairedWrites ==
  \A i \in DOMAIN draft : draft[i][2] = draft[i][1] * 10
====
