---------------------------- MODULE FlightWireBinary ----------------------------
EXTENDS Naturals, Sequences

CONSTANTS Budget, Kinds, Fault
VARIABLES kind, cursor, pieces, result
vars == <<kind, cursor, pieces, result>>

(* One payload, bracketed by sentinels that are not part of its window.
   The positive word varies by position and includes LF as data. *)
Authored == [i \in 1..Budget |-> IF i = 1 THEN 10 ELSE i]
Storage == <<238>> \o Authored \o <<239>>
Wire == IF Fault = "window" THEN SubSeq(Storage, 1, Budget)
        ELSE SubSeq(Storage, 2, Budget + 1)

RECURSIVE Flatten(_)
Flatten(xs) == IF Len(xs) = 0 THEN <<>>
               ELSE Head(xs) \o Flatten(Tail(xs))

Node(id, k, bytes) == <<id, k, bytes>>
Expected(id) == Node(id, kind, Authored)
MapObs(a, b) == <<<<a, "first">>, <<b, "second">>>>
Graph(a, b, path) == <<MapObs(a, b), <<b, a>>, <<path, b>>>>

Init ==
  /\ kind \in Kinds
  /\ cursor = 0
  /\ pieces = <<>>
  /\ result = <<>>

Consume(n) ==
  /\ cursor' = cursor + n
  /\ pieces' = Append(pieces, SubSeq(Wire, cursor + 1,
                    IF Fault = "drop" THEN cursor + n - 1 ELSE cursor + n))
  /\ UNCHANGED <<kind, result>>

Publish ==
  /\ cursor = Budget
  /\ result = <<>>
  /\ LET decodedKind == IF Fault = "tag" THEN "wrong" ELSE kind
         bytes == Flatten(pieces)
         a == Node(1, decodedKind, bytes)
         b == Node(IF Fault = "merge" THEN 1 ELSE 2, decodedKind, bytes)
         path == IF Fault = "split" THEN Node(3, decodedKind, bytes) ELSE a
     IN result' = Graph(a, b, path)
  /\ UNCHANGED <<kind, cursor, pieces>>

Next == (\E n \in 1..(Budget - cursor): Consume(n)) \/ Publish
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0097#b2 @invariant INV-WIRE
PayloadPrefix == Flatten(pieces) = SubSeq(Authored, 1, cursor)

\* @ref LLP 0097#b1 @invariant INV-WIRE
BinaryRoundTrip == result # <<>> => result = Graph(Expected(1), Expected(2), Expected(1))

\* @ref LLP 0097#b2 @invariant INV-WIRE
Completes == <>(result # <<>>)
=============================================================================
