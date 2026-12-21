--------------------------- MODULE FlightClosedOutline ---------------------------
EXTENDS Naturals, Sequences, FiniteSets

VARIABLES first, early, published, received, eof, ready, slot, seen
vars == <<first, early, published, received, eof, ready, slot, seen>>
Fault == "off"
Witness == "off"

Public == {"root", "a", "b", "h"}
Roles == Public \cup {"text", "set", "bin", "map"}
Id(r) ==
  CASE r = "root" -> 0
    [] r = "a" -> 1
    [] r = "b" -> 2
    [] r = "h" -> IF first = "a" THEN 5 ELSE IF Fault = "id overlap" THEN 3 ELSE 4
    [] r = "text" -> IF first = "a" THEN 6 ELSE 5
    [] r = "set" -> IF first = "a" THEN 4 ELSE 3
    [] r = "bin" -> 7
    [] r = "map" -> IF first = "a" THEN 3 ELSE 6
Word ==
  IF first = "a"
    THEN <<"root", "text", "set", "bin", "map", "a", "b", "h">>
  ELSE IF Fault = "open outline"
    THEN <<"root", "text", "set", "bin", "map", "a", "b", "h">>
  ELSE <<"root", "text", "set", "b", "bin", "map", "a", "h">>
Prefix(n) == {Word[i] : i \in 1..n}

(* Private list readiness is separate from constructing the native value.
   Strong markers name reserved chunks, not the values in those chunks. *)
Prereq(r) ==
  CASE r = "set" -> {"text"}
    [] r = "map" -> {"set", "bin"} \cup (IF first = "b" THEN {"b"} ELSE {})
    [] r = "a" -> {"map", "set"}
    [] r = "b" -> {"set"} \cup (IF first = "a" THEN {"map"} ELSE {})
    [] OTHER -> {}
Inputs(r) == Prereq(r) \cup (IF Fault = "settlement debt" /\ r = "set" THEN {"h"} ELSE {})

X == <<"array", Id("set"), 1, <<7>>>>
Y == <<"array", Id("set"), 0, <<7>>>>
SourceS == IF first = "a" THEN Id("map") ELSE 2
PathS == IF first = "a" THEN <<0, 1>> ELSE <<"set">>
H(r) == <<"handle", Id(r)>>
Text == <<"lambda", 1024, 2048>>
Bytes == <<"Uint8Array", 7, <<10, 58, 44>>>>
Leaf == <<"done", <<"null", FALSE>>>>
MapOut == <<"Map", 1, <<"map">>, slot["map"]>>
SetOut == <<"Set", IF Fault = "outline destination" THEN Id("set") ELSE SourceS,
             PathS, slot["set"]>>

Value(r) ==
  CASE r = "root" -> <<H("a"), H("b"), H("a"), H("b")>>
    [] r = "text" -> Text
    [] r = "bin" -> Bytes
    [] r = "h" -> Leaf
    [] r = "set" -> <<Y, IF Fault = "merge keys" THEN Y ELSE X,
                      IF Fault = "split handle" THEN H("a") ELSE H("h"), slot["text"]>>
    [] r = "map" ->
      LET s == IF first = "a" THEN SetOut ELSE slot["b"][1][2]
          pairX == <<slot["set"][2], slot["bin"]>>
          pairY == <<slot["set"][1], H("h")>>
      IN IF Fault = "reverse map" THEN <<<<"set", s>>, pairY, pairX>>
         ELSE <<<<"set", s>>, pairX, pairY>>
    [] r = "a" -> <<<<"map", MapOut>>, <<"x", slot["set"][2]>>, <<"h", H("h")>>>>
    [] r = "b" ->
      LET s == IF first = "a" THEN slot["map"][1][2] ELSE SetOut
      IN <<<<"set", s>>, <<"x", slot["set"][2]>>, <<"h", H("h")>>>>

(* Oracle from authored field/list order and logical identities, projected to
   this word's homes. It never reads a private recipe or calls Value. *)
AuthorSet == <<"Set", SourceS, PathS, <<Y, X, H("h"), Text>>>>
AuthorMap == <<"Map", 1, <<"map">>, <<<<"set", AuthorSet>>, <<X, Bytes>>, <<Y, H("h")>>>>>>
Author(r) ==
  CASE r = "root" -> <<<<"handle", 1>>, <<"handle", 2>>, <<"handle", 1>>, <<"handle", 2>>>>
    [] r = "a" -> <<<<"map", AuthorMap>>, <<"x", X>>, <<"h", H("h")>>>>
    [] r = "b" -> <<<<"set", AuthorSet>>, <<"x", X>>, <<"h", H("h")>>>>
    [] r = "h" -> <<"done", <<"null", FALSE>>>>

Init ==
  /\ first \in {"a", "b"}
  /\ early \in BOOLEAN
  /\ published = 0 /\ received = 0 /\ eof = FALSE
  /\ ready = {} /\ seen = {}
  /\ slot = [r \in Roles |-> <<>>]
Publish ==
  /\ published < Len(Word)
  /\ published' = published + 1
  /\ UNCHANGED <<first, early, received, eof, ready, slot, seen>>
Receive ==
  /\ received < published
  /\ received' = received + 1
  /\ UNCHANGED <<first, early, published, eof, ready, slot, seen>>
Close ==
  /\ received = Len(Word) /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<first, early, published, received, ready, slot, seen>>
Demanded == (IF early \/ eof THEN {"root"} ELSE {})
            \cup (IF "root" \in seen THEN {"a", "b"} ELSE {})
            \cup (IF "a" \in seen THEN {"h"} ELSE {})
RECURSIVE Work(_)
Work(rs) == rs \cup UNION {IF Inputs(r) = {} THEN {} ELSE Work(Inputs(r)) : r \in rs}
Initialize(r) ==
  /\ r \in (Prefix(received) \intersect Work(Demanded)) \ ready
  /\ Inputs(r) \subseteq ready
  /\ ready' = ready \cup {r}
  /\ slot' = [slot EXCEPT ![r] = Value(r)]
  /\ UNCHANGED <<first, early, published, received, eof, seen>>
Observe(r) ==
  /\ r \in Demanded \ seen
  /\ r \in ready \/ (Fault = "early observation" /\ r = "a")
  /\ seen' = seen \cup {r}
  /\ UNCHANGED <<first, early, published, received, eof, ready, slot>>
Next == Publish \/ Receive \/ Close \/ (\E r \in Roles : Initialize(r)) \/
        (\E r \in Public : Observe(r))
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0117#b4 @invariant INV-CLOSEDOUTLINE-FIFO
Publication ==
  /\ Cardinality({Id(r) : r \in Prefix(published)}) = published
  /\ \A r \in Prefix(published) : Id(r) \in 0..7
  /\ \A i \in 1..published : Prereq(Word[i]) \subseteq Prefix(i - 1)
  /\ seen \subseteq ready \intersect Demanded
  /\ ready \subseteq Prefix(received)
  /\ eof => received = Len(Word)

\* @ref LLP 0117#b4 @invariant INV-CLOSEDOUTLINE-NODEBT
NoResultDebt ==
  ("set" \in Prefix(received) \intersect Work(Demanded) /\
   "text" \in ready /\ "set" \notin ready /\ "h" \notin Prefix(received))
  => ENABLED (Initialize("set") /\ Next)

\* @ref LLP 0117#b4 @invariant INV-CLOSEDOUTLINE-RESULT
Observation == /\ X # Y
               /\ \A r \in seen : slot[r] = Author(r)

\* @ref LLP 0117#b4 @invariant INV-CLOSEDOUTLINE-DRAIN
Finishes == <>(eof /\ seen = Public)

\* @ref LLP 0117#b4 @invariant INV-CLOSEDOUTLINE-WITNESS
ExcludeWitness ==
  /\ ~(Witness = "a before handle" /\ first = "a" /\ "a" \in seen /\ received < Len(Word))
  /\ ~(Witness = "b before handle" /\ first = "b" /\ "b" \in seen /\ received < Len(Word))
  /\ ~(Witness = "retained after eof" /\ ~early /\ eof /\ ready = {})
  /\ ~(Witness = "served after eof" /\ ~early /\ eof /\ seen = Public)
=============================================================================
