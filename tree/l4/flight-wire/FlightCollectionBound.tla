------------------------- MODULE FlightCollectionBound -------------------------
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANT Fault
VARIABLES anchor, first, cursor, eof, asked, ready, slot, seen
vars == <<anchor, first, cursor, eof, asked, ready, slot, seen>>

Results == {1, 2, 3}
Public == Results \cup {0}
Rows == 0..7
Fifo == <<0, 4, 5, first, 6, 7, 3 - first, 3>>
Main(r) == IF r = first THEN 4 ELSE 6
Kind(r) == IF r = 1 THEN "Map" ELSE "Set"
Def == IF anchor = "root" THEN 0 ELSE 4
Need(r) ==
  CASE r \in {0, 5, 7} -> {}
    [] r = 3 -> {1, 2}
    [] r \in {1, 2} -> {Main(r), Main(r) + 1, Def}
    [] r = Def -> {}
    [] OTHER -> {Def}

(* All edges go to earlier physical rows. Work may still be retained
   instead of initialized when a later row is received. *)
RECURSIVE Work(_)
Work(rs) == rs \cup UNION {IF Need(r) = {} THEN {} ELSE Work(Need(r)) : r \in rs}

Body == <<"fruit", 7>>
Alloc(r, path) == <<r, path, Body>>
A == CASE Def = 0 -> Alloc(0, <<"a">>)
       [] first = 1 -> Alloc(4, <<0, 0>>)
       [] OTHER -> Alloc(4, <<1>>)
B == CASE Def = 0 -> Alloc(0, <<"b">>)
       [] first = 1 -> Alloc(4, <<1, 0>>)
       [] OTHER -> Alloc(4, <<0>>)

ReadA == CASE Def = 0 -> slot[0][2][1]
           [] first = 1 -> slot[4][1][1]
           [] OTHER -> slot[4][2]
ReadB == CASE Def = 0 -> slot[0][2][2]
           [] first = 1 -> slot[4][2][1]
           [] OTHER -> slot[4][1]
Outline(r) ==
  LET map == r = Main(1)
      a == IF r = Def THEN A ELSE ReadA
      b == IF r = Def THEN B ELSE ReadB
      keyB == IF Fault = "merge" THEN a ELSE b
  IN IF map
     THEN IF Fault = "map-order" THEN <<<<keyB, "second">>, <<a, "first">>>>
          ELSE <<<<a, "first">>, <<keyB, "second">>>>
     ELSE IF Fault = "set-order" THEN <<a, b>> ELSE <<b, a>>

(* The tag and destination identify a fresh constructor, not the outline.
   For distinct inputs LLP 0096's prefix induction gives exactly this list. *)
Construct(r, field, source) ==
  <<Kind(r), IF Fault = "destination" THEN source ELSE r, field, slot[source]>>
Result(r) ==
  LET path == IF r = 1 THEN ReadA ELSE ReadB
  IN <<Construct(r, "collection", Main(r)),
       IF Fault = "split" THEN Alloc(r, <<"path">>) ELSE path,
       Construct(r, "empty", Main(r) + 1)>>
Alias(r, i) ==
  IF Fault = "reconstruct" THEN [slot[r][i] EXCEPT ![2] = 3] ELSE slot[r][i]

Value(r) ==
  CASE r = 0 -> <<<<1, 2, 3>>, IF Def = 0 THEN <<A, B>> ELSE <<>>>>
    [] r \in {4, 6} -> Outline(r)
    [] r \in {5, 7} -> <<>>
    [] r = 3 -> <<Alias(1, 1), Alias(2, 1), Alias(1, 3), Alias(2, 3)>>
    [] OTHER -> Result(r)

Init ==
  /\ anchor \in {"root", "collection"}
  /\ first \in {1, 2}
  /\ cursor = 0
  /\ eof = FALSE
  /\ asked = {}
  /\ ready = {}
  /\ slot = [r \in Rows |-> <<>>]
  /\ seen = {}
Receive ==
  /\ cursor < Len(Fifo)
  /\ cursor' = cursor + 1
  /\ UNCHANGED <<anchor, first, eof, asked, ready, slot, seen>>
End ==
  /\ cursor = Len(Fifo) /\ ~eof
  /\ eof' = TRUE
  /\ UNCHANGED <<anchor, first, cursor, asked, ready, slot, seen>>
Demand(r) ==
  /\ r \notin asked
  /\ r = 0 \/ 0 \in seen
  /\ asked' = asked \cup {r}
  /\ UNCHANGED <<anchor, first, cursor, eof, ready, slot, seen>>
Initialize(i) ==
  LET r == Fifo[i]
  IN /\ r \in Work(asked) \ ready
     /\ Need(r) \subseteq ready
     /\ ready' = ready \cup {r}
     /\ slot' = [slot EXCEPT ![r] = Value(r)]
     /\ UNCHANGED <<anchor, first, cursor, eof, asked, seen>>
Observe(r) ==
  /\ r \in asked \ seen
  /\ r \in ready \/ (Fault = "early" /\ r \in Results)
  /\ seen' = seen \cup {r}
  /\ UNCHANGED <<anchor, first, cursor, eof, asked, ready, slot>>
Next ==
  Receive \/ End
  \/ (\E i \in 1..cursor : Initialize(i))
  \/ (\E r \in Public : Demand(r) \/ Observe(r))
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

(* The observation oracle does not read input outlines or invoke a mapper. *)
MapOut == <<"Map", 1, "collection", <<<<A, "first">>, <<B, "second">>>>>>
SetOut == <<"Set", 2, "collection", <<B, A>>>>
EmptyMap == <<"Map", 1, "empty", <<>>>>
EmptySet == <<"Set", 2, "empty", <<>>>>

\* @ref LLP 0096#b3 @invariant INV-WIRE
Publication ==
  /\ seen \subseteq asked \intersect ready
  /\ \A r \in ready : Need(r) \subseteq ready
  /\ \A r \in ready : r \in {Fifo[i] : i \in 1..cursor}
  /\ \A i \in 1..Len(Fifo) : Need(Fifo[i]) \subseteq {Fifo[j] : j \in 1..(i - 1)}

\* @ref LLP 0096#b3 @invariant INV-WIRE
ResultsMatch ==
  /\ A # B
  /\ 0 \in seen => slot[0] = <<<<1, 2, 3>>, IF Def = 0 THEN <<A, B>> ELSE <<>>>>
  /\ 1 \in seen => slot[1] = <<MapOut, A, EmptyMap>>
  /\ 2 \in seen => slot[2] = <<SetOut, B, EmptySet>>
  /\ 3 \in seen => slot[3] = <<MapOut, SetOut, EmptyMap, EmptySet>>

\* @ref LLP 0096#b3 @invariant INV-WIRE
CanFinish == ~(eof /\ seen = Public) => ENABLED Next

\* @ref LLP 0096#b3 @invariant INV-WIRE
Finishes == <>(eof /\ seen = Public)
=============================================================================
