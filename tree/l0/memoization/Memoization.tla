---- MODULE Memoization ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea.
\* ReactFiberHooks.js:450,2918,2951 and ReactFiberBeginWork.js:470,538.
EXTENDS ClassComparison, Naturals, Sequences
CONSTANTS Budget, Cases
VARIABLES remaining, profile, reuse, bailout
vars == <<remaining, profile, reuse, bailout>>

Slot(present, deps) == [present |-> present, deps |-> deps]
Absent == Slot(FALSE, <<>>)
Empty == Slot(TRUE, <<>>)
Number(value) == Slot(TRUE, <<value>>)

Reuse(previous, incoming) ==
  previous.present /\ incoming.present /\ previous.deps = incoming.deps

CanBailOut(oldProps, nextProps, oldRef, nextRef, hasWork, mode) ==
  /\ ~hasWork
  /\ oldRef = nextRef
  /\ IF mode = "default" THEN Shallow(oldProps, nextProps) ELSE mode = "equal"

Pair(a, b, propsEqual, refEqual, work, mode) ==
  [previous |-> a, incoming |-> b,
   oldProps |-> [x |-> "old"], nextProps |-> [x |-> IF propsEqual THEN "old" ELSE "new"],
   oldRef |-> "old", nextRef |-> IF refEqual THEN "old" ELSE "new",
   work |-> work, mode |-> mode]
Profiles ==
  [ same |-> Pair(Number("NaN"), Number("NaN"), TRUE, TRUE, FALSE, "default"),
    empty |-> Pair(Empty, Empty, TRUE, TRUE, FALSE, "default"),
    missing |-> Pair(Absent, Absent, TRUE, TRUE, TRUE, "default"),
    changed |-> Pair(Number("+0"), Number("-0"), FALSE, TRUE, FALSE, "default"),
    ref |-> Pair(Number("a"), Number("a"), TRUE, FALSE, FALSE, "equal"),
    custom |-> Pair(Number("a"), Number("b"), FALSE, TRUE, FALSE, "equal"),
    customDifferent |-> Pair(Absent, Absent, TRUE, TRUE, FALSE, "different")]

Init == remaining = Budget /\ profile = "none" /\ reuse = FALSE /\ bailout = FALSE
Probe(name) ==
  LET p == Profiles[name]
  IN /\ profile' = name
     /\ reuse' = Reuse(p.previous, p.incoming)
     /\ bailout' = CanBailOut(p.oldProps, p.nextProps, p.oldRef, p.nextRef, p.work, p.mode)
Next == /\ remaining > 0 /\ remaining' = remaining - 1
        /\ \E name \in Cases : Probe(name)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0317#b1
Dependencies == profile # "none" => reuse = (profile \in {"same", "empty", "ref"})

\* @ref LLP 0317#b2
ComponentDecision == profile # "none" => bailout = (profile \in {"same", "empty", "custom"})
====
