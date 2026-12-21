---- MODULE FlightPairedStream ----
EXTENDS Naturals, Sequences, FiniteSets

VARIABLES word, row, offset, sealed, eof, handles, exposed,
          byteQueue, byteRead, byteClosed, byteDone,
          installed, owed, effects, objectRead
vars == <<word, row, offset, sealed, eof, handles, exposed,
          byteQueue, byteRead, byteClosed, byteDone, installed, owed, effects, objectRead>>
wire == <<word, row, offset, sealed, eof>>
binding == <<handles, exposed>>
byteState == <<byteQueue, byteRead, byteClosed, byteDone>>
objectState == <<installed, owed, effects, objectRead>>

Starts == <<"byte-start", "object-start", "root">>
ByteRows == <<"byte-1", "byte-2", "byte-close">>
ObjectRows == <<"view", "head", "text", "object-close">>
Writers == <<"part", "blob">>
Sizes(r) == CASE r = "byte-start" -> 4
         [] r = "object-start" -> 4
         [] r = "root" -> 30
         [] r = "byte-1" -> 7
         [] r = "byte-2" -> 7
         [] r = "byte-close" -> 4
         [] r = "view" -> 10
         [] r = "head" -> 29
         [] r = "text" -> 16
         [] r = "object-close" -> 4
         [] r = "part" -> 9
         [] OTHER -> 32
Bytes(r) == IF r = "byte-1" THEN <<58, 10>> ELSE <<0, 255>>
ByteWord == <<58, 10, 0, 255>>
ObjectWord == <<"Blob/view record", "ready text", "done">>
Slots == {"byte", "object"}
SetOf(s) == {s[i] : i \in 1..Len(s)}
Seen == SetOf(SubSeq(word, 1, row))
Published == SetOf(word)
Count(s) == Cardinality(SetOf(s) \cap Published)
Prefix(a, b) == IF Len(a) > Len(b) THEN FALSE ELSE a = SubSeq(b, 1, Len(a))
Before(a, b) ==
  \E i, j \in 1..Len(word): i < j /\ word[i] = a /\ word[j] = b

Init ==
  /\ word = <<>> /\ row = 0 /\ offset = 0 /\ sealed = FALSE /\ eof = FALSE
  /\ handles = [s \in Slots |-> "absent"] /\ exposed = FALSE
  /\ byteQueue = <<>> /\ byteRead = <<>> /\ byteClosed = FALSE /\ byteDone = FALSE
  /\ installed = {} /\ owed = <<>> /\ effects = <<>> /\ objectRead = <<>>

Publish(rows) ==
  /\ word' = word \o rows
  /\ UNCHANGED <<row, offset, sealed, eof, binding, byteState, objectState>>

\* Choose only a captured order. Group the same view/head and part/blob
\* rows as the producer, while allowing receipt to split either group.
ByteFirst == Starts \o ByteRows \o ObjectRows \o Writers
ObjectFirst == Starts \o <<"view", "head">> \o Writers \o <<"text", "object-close">> \o ByteRows

Produce ==
  IF word = <<>> THEN Publish(Starts)
  ELSE /\ Len(word) < 12
       /\ \E order \in {ByteFirst, ObjectFirst}:
            /\ Prefix(word, order)
            /\ LET i == Len(word)+1
                   together == order[i] \in {"view", "part"}
               IN Publish(SubSeq(order, i, IF together THEN i+1 ELSE i))

Seal ==
  /\ ~sealed /\ Len(word) = 12
  /\ sealed' = TRUE
  /\ UNCHANGED <<word, row, offset, eof, binding, byteState, objectState>>

Bind(slot, id) ==
  /\ handles' = [handles EXCEPT ![slot] = id]
  /\ UNCHANGED <<exposed, byteState, objectState>>

Offer(value) ==
  /\ IF owed = <<>>
        THEN /\ effects' = Append(effects, value) /\ UNCHANGED owed
        ELSE /\ owed' = Append(owed, value) /\ UNCHANGED effects
  /\ UNCHANGED <<installed, objectRead, byteState, binding>>

Dispatch(r) ==
  CASE r = "byte-start" -> Bind("byte", "1")
    [] r = "object-start" -> Bind("object", "2")
    [] r \in {"view", "part"} ->
         /\ installed' = installed \cup {r}
         /\ UNCHANGED <<owed, effects, objectRead, byteState, binding>>
    [] r = "head" ->
         /\ "view" \in installed
         /\ owed' = <<"Blob/view record">>
         /\ UNCHANGED <<installed, effects, objectRead, byteState, binding>>
    [] r = "blob" ->
         /\ "part" \in installed
         /\ effects' = effects \o owed /\ owed' = <<>>
         /\ UNCHANGED <<installed, objectRead, byteState, binding>>
    [] r = "text" -> Offer("ready text")
    [] r = "object-close" -> Offer("done")
    [] r = "byte-close" ->
         /\ byteClosed' = TRUE
         /\ UNCHANGED <<byteQueue, byteRead, byteDone, objectState, binding>>
    [] OTHER -> UNCHANGED <<byteState, objectState, binding>>

Receive ==
  /\ row < Len(word)
  /\ LET r == word[row+1]
         p == offset+1
         last == p = Sizes(r)
     IN /\ row' = IF last THEN row+1 ELSE row
        /\ offset' = IF last THEN 0 ELSE p
        /\ IF r \in {"byte-1", "byte-2"} /\ p > 5
           THEN /\ byteQueue' = Append(byteQueue, Bytes(r)[p-5])
                /\ UNCHANGED <<byteRead, byteClosed, byteDone, binding, objectState>>
           ELSE IF last THEN Dispatch(r)
                ELSE UNCHANGED <<byteState, binding, objectState>>
  /\ UNCHANGED <<word, sealed, eof>>

Expose ==
  /\ ~exposed /\ "root" \in Seen
  /\ exposed' = TRUE
  /\ UNCHANGED <<wire, handles, byteState, objectState>>

ReadByte ==
  /\ exposed /\ ~byteDone
  /\ IF Len(byteQueue) > 0
        THEN /\ \E n \in 1..Len(byteQueue):
                   /\ byteRead' = byteRead \o SubSeq(byteQueue, 1, n)
                   /\ byteQueue' = SubSeq(byteQueue, n+1, Len(byteQueue))
             /\ UNCHANGED byteDone
        ELSE /\ byteClosed
             /\ byteDone' = TRUE /\ UNCHANGED <<byteRead, byteQueue>>
  /\ UNCHANGED <<wire, binding, byteClosed, objectState>>

ReadObject ==
  /\ exposed /\ Len(objectRead) < Len(effects)
  /\ objectRead' = Append(objectRead, effects[Len(objectRead)+1])
  /\ UNCHANGED <<wire, binding, byteState, installed, owed, effects>>

End ==
  /\ ~eof /\ sealed /\ row = Len(word)
  /\ eof' = TRUE
  /\ UNCHANGED <<word, row, offset, sealed, binding, byteState, objectState>>

Next == Produce \/ Seal \/ Receive \/ Expose \/ ReadByte \/ ReadObject \/ End
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

Chain(s) ==
  /\ SetOf(s) \cap Published = SetOf(SubSeq(s, 1, Count(s)))
  /\ \A i, j \in 1..Count(s): i < j => Before(s[i], s[j])

\* @ref LLP 0259#b2 @invariant INV-PAIRED-STREAM-FIFO
FIFO ==
  /\ SetOf(word) \subseteq SetOf(Starts \o ByteRows \o ObjectRows \o Writers)
  /\ Cardinality(Published) = Len(word)
  /\ word # <<>> => Prefix(Starts, word)
  /\ (Prefix(word, ByteFirst) \/ Prefix(word, ObjectFirst))
  /\ Chain(ByteRows) /\ Chain(ObjectRows) /\ Chain(Writers)
  /\ "part" \in Published => Before("head", "part")
  /\ sealed => Len(word) = 12
  /\ eof => sealed /\ row = Len(word) /\ offset = 0

\* @ref LLP 0259#b2 @invariant INV-PAIRED-STREAM-HANDLES
Handles ==
  /\ handles["byte"] = IF "byte-start" \in Seen THEN "1" ELSE "absent"
  /\ handles["object"] = IF "object-start" \in Seen THEN "2" ELSE "absent"
  /\ exposed => "root" \in Seen /\ handles["byte"] # handles["object"]

ReceivedBytes ==
  LET pending == IF row < Len(word) THEN word[row+1] ELSE ""
      partial == IF pending \in {"byte-1", "byte-2"} /\ offset = 6 THEN 1 ELSE 0
      complete == 2 * Cardinality(Seen \cap {"byte-1", "byte-2"})
  IN SubSeq(ByteWord, 1, complete + partial)

\* @ref LLP 0259#b2 @invariant INV-PAIRED-STREAM-BYTES
BytePrefix ==
  /\ byteRead \o byteQueue = ReceivedBytes
  /\ byteClosed = ("byte-close" \in Seen)
  /\ Len(byteRead) > 0 => exposed
  /\ byteDone => exposed /\ byteClosed /\ byteRead = ByteWord /\ byteQueue = <<>>

\* @ref LLP 0259#b2 @invariant INV-PAIRED-STREAM-OBJECT
ObjectPrefix ==
  LET count == IF "blob" \notin Seen THEN 0
               ELSE IF "object-close" \in Seen THEN 3 ELSE IF "text" \in Seen THEN 2 ELSE 1
      offered == Cardinality(Seen \cap {"head", "text", "object-close"})
  IN /\ installed = Seen \cap {"view", "part"}
     /\ effects = SubSeq(ObjectWord, 1, count)
     /\ owed = SubSeq(ObjectWord, count+1, offered)
     /\ Prefix(objectRead, effects)
     /\ Len(objectRead) > 0 => exposed

\* @ref LLP 0259#b2 @invariant INV-PAIRED-STREAM-LOCAL-SERVICE
LocalService ==
  /\ (~exposed /\ "root" \in Seen) => ENABLED (Expose /\ Next)
  /\ exposed => \A n \in 1..Len(byteQueue):
       ENABLED (ReadByte /\ Next /\ Len(byteRead') = Len(byteRead) + n)
  /\ (exposed /\ ~byteDone /\ (byteQueue # <<>> \/ byteClosed)) => ENABLED (ReadByte /\ Next)
  /\ (exposed /\ Len(objectRead) < Len(effects)) => ENABLED (ReadObject /\ Next)

\* @ref LLP 0259#b2
Completes == <>(eof /\ exposed /\ byteDone /\ objectRead = ObjectWord)
====
