---- MODULE MemoRows ----
EXTENDS ClassComparison, Naturals
CONSTANT Tokens
VARIABLES phase, previous, incoming, oldRef, nextRef, hasWork, rendered, observed
vars == <<phase, previous, incoming, oldRef, nextRef, hasWork, rendered, observed>>
Public == INSTANCE MemoContract
Rows == [callback : Tokens, object : Tokens] \cup [callback : Tokens]
Init ==
  /\ phase = 0
  /\ previous \in Rows /\ incoming \in Rows
  /\ oldRef = 0 /\ nextRef \in 0..1 /\ hasWork \in BOOLEAN
  /\ rendered = FALSE /\ observed = previous

Eligible == ~hasWork /\ oldRef = nextRef /\ Shallow(previous, incoming)
Next ==
  /\ phase = 0 /\ phase' = 1
  /\ UNCHANGED <<previous, incoming, oldRef, nextRef, hasWork>>
  /\ rendered' \in (IF Eligible THEN BOOLEAN ELSE {TRUE})
  /\ observed' = (IF rendered' THEN incoming ELSE previous)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0317#b4
BailoutGate ==
  Eligible = Public!CanBailOut(previous, incoming, oldRef, nextRef, hasWork)

\* @ref LLP 0317#b4
CommittedProps ==
  phase = 1 => Public!Props(previous, incoming, oldRef, nextRef, hasWork, rendered, observed)

\* @ref LLP 0317#b4
ExactOffers ==
  \A didRender \in BOOLEAN, row \in Rows :
    Public!Props(previous, incoming, oldRef, nextRef, hasWork, didRender, row) =
      ((didRender \/ Eligible) /\ row = incoming)
====
