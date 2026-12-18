---- MODULE NativeSequence ----
EXTENDS Naturals, Sequences

VARIABLES iterator, direct, demandAt, delivery, step, effects, slots
vars == <<iterator, direct, demandAt, delivery, step, effects, slots>>

\* Checkpoints: installed root, two occurrences and optional outline,
\* local C, item Blob, return Blob, EOF, late demand.
Jump == IF step = 1 /\ delivery = "whole" THEN 5
        ELSE IF step = 4 /\ ~iterator THEN 6 ELSE step + 1
Certificate == <<"item", direct, IF iterator THEN "return" ELSE "done">>
Ready(k,i) ==
  CASE i = 1 -> k >= 4
    [] i = 2 -> k >= 2 /\ (iterator \/ direct # "empty" \/ k >= 3)
    [] OTHER -> IF iterator THEN k >= 5 ELSE k >= 3

Init ==
  /\ iterator \in BOOLEAN /\ direct \in {"text","view","empty"}
  /\ delivery \in {"whole","rows","bytes"}
  /\ demandAt \in (IF delivery = "whole" THEN {1,5,7}
                   ELSE IF iterator THEN {1,2,3,4,5,7} ELSE {1,2,3,4,7})
  /\ step = 0 /\ effects = <<>>
  /\ slots = <<"wait","wait","wait","wait">>

\* The stream queues the direct item and close behind the first writer.
Stream(k) ==
  IF k < 4 THEN <<>> ELSE <<"item",direct,"done">>

\* An iterator has a separate buffer entry for each next call.
\* Local C can finish a fourth reservation before the return is ready.
Answer(k,i) ==
  IF k < demandAt THEN "wait"
  ELSE IF ~iterator THEN (IF i <= Len(Stream(k)) THEN Stream(k)[i] ELSE "wait")
  ELSE IF i = 4 THEN (IF k >= 3 THEN "done" ELSE "wait")
  ELSE IF Ready(k,i) THEN Certificate[i] ELSE "wait"

Advance ==
  /\ step < 7 /\ step' = Jump
  /\ effects' = IF iterator THEN <<>> ELSE Stream(Jump)
  /\ slots' = [i \in 1..4 |-> Answer(Jump,i)]
  /\ UNCHANGED <<iterator,direct,demandAt,delivery>>

Spec == Init /\ [][Advance]_vars

\* @ref LLP 0412#b1
StreamEffects ==
  ~iterator =>
    /\ effects = (IF step >= 4 THEN Certificate ELSE <<>>)
    /\ slots[4] = "wait"
    /\ (\A i \in 1..3 : slots[i] =
        (IF step >= 4 /\ step >= demandAt THEN Certificate[i] ELSE "wait"))

\* @ref LLP 0412#b2
IndexedResults ==
  iterator =>
    /\ effects = <<>>
    /\ (\A i \in 1..4 :
          slots[i] = (IF step < demandAt \/ step < <<4,2,5,3>>[i] THEN "wait"
                      ELSE IF i = 4 THEN "done" ELSE Certificate[i]))
====
