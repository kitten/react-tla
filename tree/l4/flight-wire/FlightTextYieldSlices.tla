---- MODULE FlightTextYieldSlices ----
EXTENDS Naturals, Integers, Sequences

VARIABLES profile, pub, pos, parser, coalesced

vars == <<profile, pub, pos, parser, coalesced>>
Wire == INSTANCE FlightRecordYieldSlices
Profiles == {"scalar", "record-inline", "text"}
HasDef == profile = "text"
WriterSize == CASE profile = "scalar" -> 2 [] profile = "record-inline" -> 11 [] OTHER -> 4

Frames ==
  <<Tail(Wire!Line(0, 72, 23)), Tail(Wire!Line(0, 72, 22)), Wire!Line(1, 120, 0),
    Wire!Line(0, 0, 26), Wire!Text(1, <<49, 48, 48, 48>>, 4096),
    <<49, 58, 84, 48, 44>>>> \o
  (IF HasDef THEN <<Wire!Text(3, <<97, 97, 99>>, 2732)>> ELSE <<>>) \o
  <<Wire!Line(2, 0, WriterSize), Wire!Line(1, 67, 4)>>
RECURSIVE Word(_)
Word(k) == IF k = 0 THEN <<>> ELSE Word(k - 1) \o Frames[k]
Atoms == Word(Len(Frames))
Publication == [k \in 1..(Len(Frames) + 1) |-> Len(Word(k - 1))]

RECURSIVE Offset(_)
Offset(p) == IF p = 0 THEN 0 ELSE Wire!Width(Atoms[p]) + Offset(p - 1)
EmptyEnd == 4193
Expected ==
  <<<<0, 72, 23, 26>>, <<0, 72, 22, 51>>, <<1, 120, 0, 55>>, <<0, 0, 26, 84>>,
    <<1, 84, 4096, 4188>>, <<1, 84, 0, EmptyEnd + 1>>>> \o
  (IF HasDef THEN <<<<3, 84, 2732, 6932>>>> ELSE <<>>) \o
  LET base == IF HasDef THEN 6932 ELSE EmptyEnd
      wend == base + WriterSize + 3
  IN <<<<2, 0, WriterSize, wend>>, <<1, 67, 4, wend + 8>>>>

Fault == "off"
Witness == "off"
Phase == parser[1]
Rows == parser[6]
Cursor == Offset(pos)
InitialFrame == <<"id", 0, 0, 0, 0>>
PendingEmpty == <<"body", 1, 84, 0, 0>>
\* The next byte enables dispatch but still belongs to the successor.
Step(s, b, end) ==
  IF SubSeq(s, 1, 5) = PendingEmpty
  THEN LET dispatched == Wire!DoneRow(s, end - Wire!Width(b) + 1) IN
       IF Fault = "swallow lookahead" THEN dispatched
       ELSE Wire!Step(dispatched, b, end)
  ELSE LET parsed == Wire!Step(s, b, end) IN
       IF Fault = "early empty" /\ SubSeq(parsed, 1, 5) = PendingEmpty
       THEN Wire!DoneRow(parsed, end) ELSE parsed

RECURSIVE Scan(_, _, _)
Scan(s, first, last) ==
  IF first > last THEN s
  ELSE Scan(Step(s, Atoms[first], Offset(first)), first + 1, last)

Init ==
  /\ profile \in Profiles /\ pub = 1 /\ pos = 0 /\ coalesced = FALSE
  /\ parser = Append(InitialFrame, <<>>)
Publish ==
  /\ pub < Len(Publication) /\ pub' = pub + 1
  /\ UNCHANGED <<profile, pos, parser, coalesced>>
Receive ==
  \E last \in (pos + 1)..Publication[pub]:
    /\ pos' = last
    /\ LET parsed == Scan(parser, pos + 1, last) IN
       /\ parser' = IF Fault = "forget header" /\ parsed[1] = "len"
                    THEN Append(InitialFrame, parsed[6]) ELSE parsed
       /\ coalesced' = (coalesced \/ Len(parsed[6]) >= Len(Rows) + 2)
    /\ UNCHANGED <<profile, pub>>
Spec == Init /\ [][Publish \/ Receive]_vars

\* @ref LLP 0145#b10
SlicePrefix ==
  /\ Rows = SelectSeq(Expected, LAMBDA row : row[4] <= Cursor)
  /\ (Cursor # EmptyEnd + 1 /\
      Cursor \in ({0} \cup {Expected[j][4] : j \in 1..Len(Expected)})
      => SubSeq(parser, 1, 5) = InitialFrame)
  /\ (Cursor = EmptyEnd => SubSeq(parser, 1, 5) = PendingEmpty)
  /\ (Cursor = EmptyEnd + 1 =>
        SubSeq(parser, 1, 5) = <<"id", IF HasDef THEN 3 ELSE 2, 0, 0, 0>>)
  /\ \A id \in (IF HasDef THEN {5, 7} ELSE {5}):
        LET finish == Expected[id][4]
            length == Expected[id][3]
            digits == IF id = 5 THEN 4 ELSE 3
        IN /\ finish - length - digits - 1 <= Cursor /\ Cursor < finish - length => Phase = "len"
           /\ finish - length <= Cursor /\ Cursor < finish =>
                 /\ Phase = "body" /\ parser[5] = finish - Cursor

\* @ref LLP 0145#b10
ExcludeSliceWitness ==
  /\ (Witness = "header" => Phase # "len")
  /\ (Witness = "item-payload" => Phase # "body" \/ parser[4] # 4096 \/ parser[5] = parser[4])
  /\ (Witness = "return-payload" => Phase # "body" \/ parser[4] # 2732 \/ parser[5] = parser[4])
  /\ (Witness = "empty-without-successor" => Cursor # EmptyEnd \/ Publication[pub] # pos)
  /\ (Witness = "empty-before-writer" => HasDef \/ Cursor # EmptyEnd + 1)
  /\ (Witness = "empty-before-definition" => ~HasDef \/ Cursor # EmptyEnd + 1)
  /\ (Witness = "coalesced" => ~coalesced)
  /\ (Witness = "complete" => pos # Len(Atoms))
====
