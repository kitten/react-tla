---- MODULE FlightObjectStreamModels ----
EXTENDS Naturals, Sequences, FiniteSets

VARIABLES word, cursor, granted, listeners, effects, pending, reads, eof
vars == <<word, cursor, granted, listeners, effects, pending, reads, eof>>

Blocks == << <<"R">>, <<"root">>, <<"prefix-view", "prefix">>,
           <<"head-view", "head">>, <<"text">>,
           <<"first-text", "first-view", "first">>, <<"view">>,
           <<"last-view", "last">>, <<"C">> >>
Blob == <<"part", "blob">>
RECURSIVE Flatten(_)
Flatten(s) == IF s = <<>> THEN <<>> ELSE Head(s) \o Flatten(Tail(s))
SetOf(s) == {s[i] : i \in 1..Len(s)}
Regular == Flatten(Blocks)
Published == [i \in 1..Cardinality(SetOf(word) \cap SetOf(Regular)) |->
                Regular[i]]
BlockCount == Cardinality({i \in 1..Len(Blocks) : SetOf(Blocks[i]) \subseteq SetOf(word)})
Seen == {word[i] : i \in 1..(cursor \div 2)}
Offers == <<"prefix", "head", "text", "first", "view", "last", "C">>
Needs == <<{"prefix-view", "prefix"}, {"head-view", "head", "part", "blob"},
           {"text"}, {"first-text", "first-view", "first"}, {"view"},
           {"last-view", "last"}, {"C"}>>
Owners == 1..Len(Offers)

Init ==
  /\ word = <<>> /\ cursor = 0 /\ granted = {} /\ listeners = <<>>
  /\ effects = <<>> /\ pending = FALSE /\ reads = <<>> /\ eof = FALSE

Publish ==
  /\ BlockCount < Len(Blocks)
  /\ word' = word \o Blocks[BlockCount+1]
  /\ UNCHANGED <<cursor, granted, listeners, effects, pending, reads, eof>>

PublishBlob ==
  /\ "head" \in SetOf(word) /\ "blob" \notin SetOf(word)
  /\ word' = word \o Blob
  /\ UNCHANGED <<cursor, granted, listeners, effects, pending, reads, eof>>

Dispatch(row) ==
  CASE row = "head" ->
    /\ listeners' = << <<2>> >> /\ UNCHANGED <<granted, effects>>
  [] row = "blob" ->
    /\ granted' = granted \cup {2}
    /\ effects' = effects \o Flatten(listeners)
    /\ listeners' = <<>>
  [] row \in SetOf(Offers) ->
    LET i == CHOOSE j \in Owners : Offers[j] = row IN
      /\ granted' = granted \cup {i}
      /\ IF listeners = <<>>
         THEN /\ effects' = Append(effects, i) /\ UNCHANGED listeners
         ELSE /\ UNCHANGED effects
              /\ listeners' = IF row \in {"first", "last"}
                              THEN Append(listeners, <<i>>)
                              ELSE [listeners EXCEPT ![Len(listeners)] = Append(@, i)]
  [] OTHER -> UNCHANGED <<granted, listeners, effects>>

Receive ==
  /\ cursor < 2 * Len(word)
  /\ cursor' = cursor + 1
  /\ IF cursor' % 2 = 0 THEN Dispatch(word[cursor' \div 2])
      ELSE UNCHANGED <<granted, listeners, effects>>
  /\ UNCHANGED <<word, pending, reads, eof>>

Demand ==
  /\ "root" \in Seen /\ ~pending /\ Len(reads) < Len(Offers)
  /\ pending' = TRUE
  /\ UNCHANGED <<word, cursor, granted, listeners, effects, reads, eof>>

Read ==
  /\ pending /\ Len(reads) < Len(effects)
  /\ reads' = Append(reads, effects[Len(reads)+1])
  /\ pending' = FALSE
  /\ UNCHANGED <<word, cursor, granted, listeners, effects, eof>>

End ==
  /\ ~eof /\ cursor = 2 * Len(word) /\ {"C", "blob"} \subseteq Seen
  /\ eof' = TRUE
  /\ UNCHANGED <<word, cursor, granted, listeners, effects, pending, reads>>

Next == Publish \/ PublishBlob \/ Receive \/ Demand \/ Read \/ End
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0252#b1 @invariant INV-OBJECT-STREAM-MODELS-DELIVERY
Delivery ==
  /\ SelectSeq(word, LAMBDA r : r \notin SetOf(Blob)) = Published
  /\ Cardinality(SetOf(word)) = Len(word)
  /\ ("blob" \in SetOf(word) =>
     \E i, j \in 1..(Len(word)-1) : i < j /\ word[i] = "head" /\
                              word[j] = "part" /\ word[j+1] = "blob")
  /\ (eof => cursor = 2 * Len(word) /\ SetOf(Regular \o Blob) = Seen)

\* @ref LLP 0252#b1 @invariant INV-OBJECT-STREAM-MODELS-READY
Ready == granted = {i \in Owners : Needs[i] \subseteq Seen}

\* @ref LLP 0252#b1 @invariant INV-OBJECT-STREAM-MODELS-ORDER
Ordered ==
  LET eligible == Cardinality({i \in Owners : 1..i \subseteq granted})
  IN /\ Len(effects) = eligible
     /\ \A i \in 1..Len(effects) : effects[i] = i
     /\ Len(reads) <= Len(effects)
     /\ \A i \in 1..Len(reads) : reads[i] = i

\* @ref LLP 0252#b1
Completes == <>(eof /\ Len(reads) = Len(Offers))
=============================================================================
