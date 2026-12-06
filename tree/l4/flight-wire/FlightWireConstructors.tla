------------------------- MODULE FlightWireConstructors -------------------------
EXTENDS Naturals, Sequences

CONSTANTS Budget, Texts, Types, Fault
VARIABLES text, mime, cursor, parts, entries, result
vars == <<text, mime, cursor, parts, entries, result>>

Word == [i \in 1..Budget |-> i]
BlobValue(typ, bytes) == <<"blob", typ, bytes>>
FileValue(typ, bytes) == <<"file", typ, bytes>>
StringValue(s) == <<"string", s>>
Expected == <<<<"dup", StringValue(text)>>, <<"other", StringValue("")>>,
              <<"dup", FileValue(mime, Word)>>, <<"dup", StringValue("tail")>>>>

RECURSIVE Flatten(_)
Flatten(xs) == IF xs = <<>> THEN <<>> ELSE Head(xs) \o Flatten(Tail(xs))

Init ==
  /\ text \in Texts
  /\ mime \in Types
  /\ cursor = 0
  /\ parts = <<>>
  /\ entries = <<>>
  /\ result = <<>>

Part(n) ==
  /\ cursor' = cursor + n
  /\ parts' = Append(parts, SubSeq(Word, cursor + 1,
                  IF Fault = "byte" THEN cursor + n - 1 ELSE cursor + n))
  /\ UNCHANGED <<text, mime, entries, result>>

AppendEntry ==
  /\ Len(entries) < Len(Expected)
  /\ LET i == Len(entries) + 1
         typ == IF Fault = "type" THEN "" ELSE mime
         entry == CASE i = 3 -> <<"dup", IF Fault = "kind" THEN StringValue("blob")
                                          ELSE FileValue(typ, Flatten(parts))>>
                    [] Fault = "order" /\ i = 1 -> Expected[4]
                    [] Fault = "order" /\ i = 4 -> Expected[1]
                    [] OTHER -> Expected[i]
     IN /\ (i = 3 => cursor = Budget)
        /\ entries' = Append(entries, entry)
  /\ UNCHANGED <<text, mime, cursor, parts, result>>

Publish ==
  /\ Len(entries) = Len(Expected)
  /\ result = <<>>
  /\ result' = <<BlobValue(mime, Flatten(parts)), entries>>
  /\ UNCHANGED <<text, mime, cursor, parts, entries>>

Next == (\E n \in 1..(Budget - cursor): Part(n)) \/ AppendEntry \/ Publish
        \/ (result # <<>> /\ UNCHANGED vars)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0098#b1 @invariant INV-WIRE
BytePrefix == Flatten(parts) = SubSeq(Word, 1, cursor)

\* @ref LLP 0098#b2 @invariant INV-WIRE
ConstructorContent ==
  result # <<>> => result = <<BlobValue(mime, Word), Expected>>

\* @ref LLP 0098#b2 @invariant INV-WIRE
Completes == <>(result # <<>>)
================================================================================
