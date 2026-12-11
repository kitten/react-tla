---- MODULE FlightRecordYieldSlices ----
EXTENDS Naturals, Integers, Sequences

VARIABLES profile, pub, pos, parser, coalesced

vars == <<profile, pub, pos, parser, coalesced>>
Profiles == {"scalar", "record-inline", "record-long", "text"}
HasDef == profile \in {"record-long", "text"}
WriterSize == CASE profile = "scalar" -> 2 [] profile = "record-inline" -> 11
                [] profile = "record-long" -> 13 [] OTHER -> 4

\* Nonnegative atoms are literal framing bytes. -n represents n body bytes,
\* containing no newline for the newline-framed rows in this word.
Line(id, t, n) ==
  <<48 + id, 58>> \o (IF t = 0 THEN <<>> ELSE <<t>>) \o
  (IF n = 0 THEN <<>> ELSE <<-1, 1 - n>>) \o <<10>>
Text(id, hex, n) == <<48 + id, 58, 84>> \o hex \o <<44, -1, -1, 3 - n, -1>>
Frames ==
  <<Tail(Line(0, 72, 23)), Line(1, 120, 0), Line(0, 0, 26),
    Text(2, <<53, 53, 54>>, 1366), Line(1, 0, 13)>> \o
  (IF HasDef THEN <<Text(4, <<97, 97, 99>>, 2732)>> ELSE <<>>) \o
  <<Line(3, 0, WriterSize), Line(1, 67, 4)>>
RECURSIVE Word(_)
Word(k) == IF k = 0 THEN <<>> ELSE Word(k - 1) \o Frames[k]
Atoms == Word(Len(Frames))
Publication == [k \in 1..(Len(Frames) + 1) |-> Len(Word(k - 1))]

Width(b) == IF b < 0 THEN -b ELSE 1
RECURSIVE Offset(_)
Offset(p) == IF p = 0 THEN 0 ELSE Width(Atoms[p]) + Offset(p - 1)
Hex(b) == IF b >= 97 THEN b - 87 ELSE b - 48
Expected ==
  <<<<0, 72, 23, 26>>, <<1, 120, 0, 30>>, <<0, 0, 26, 59>>,
    <<2, 84, 1366, 1432>>, <<1, 0, 13, 1448>>>> \o
  (IF HasDef THEN <<<<4, 84, 2732, 4187>>>> ELSE <<>>) \o
  LET base == IF HasDef THEN 4187 ELSE 1448
      wend == base + WriterSize + 3
  IN <<<<3, 0, WriterSize, wend>>, <<1, 67, 4, wend + 8>>>>

Fault == "off"
Witness == "off"
Phase == parser[1]
Rows == parser[6]
DoneRow(s, end) == <<"id", 0, 0, 0, 0, Append(s[6], <<s[2], s[3], s[4], end>>)>>
Step(s, b, end) ==
  CASE s[1] = "id" ->
         IF b = 58 THEN <<"tag", s[2], 0, 0, 0, s[6]>>
         ELSE <<"id", 16 * s[2] + Hex(b), 0, 0, 0, s[6]>>
    [] s[1] = "tag" ->
         IF b = 84 THEN <<"len", s[2], b, 0, 0, s[6]>>
         ELSE IF b \in {72, 120, 67} THEN <<"line", s[2], b, 0, 0, s[6]>>
         ELSE <<"line", s[2], 0, Width(b), 0, s[6]>>
    [] s[1] = "len" ->
         IF b = 44 THEN <<"body", s[2], s[3], s[4], s[4], s[6]>>
         ELSE <<"len", s[2], s[3], 16 * s[4] + Hex(b), 0, s[6]>>
    [] s[1] = "line" ->
         IF b = 10 THEN DoneRow(s, end)
         ELSE <<"line", s[2], s[3], s[4] + Width(b), 0, s[6]>>
    [] OTHER ->
         IF s[5] = Width(b) THEN DoneRow(s, end)
         ELSE <<"body", s[2], s[3], s[4], s[5] - Width(b), s[6]>>

RECURSIVE Scan(_, _, _)
Scan(s, first, last) ==
  IF first > last THEN s
  ELSE Scan(Step(s, Atoms[first], Offset(first)), first + 1, last)

Init ==
  /\ profile \in Profiles /\ pub = 1 /\ pos = 0 /\ coalesced = FALSE
  /\ parser = <<"id", 0, 0, 0, 0, <<>>>>
Publish ==
  /\ pub < Len(Publication) /\ pub' = pub + 1
  /\ UNCHANGED <<profile, pos, parser, coalesced>>
Receive ==
  \E last \in (pos + 1)..Publication[pub]:
    /\ pos' = last
    /\ LET parsed == Scan(parser, pos + 1, last) IN
       /\ parser' = IF Fault = "forget header" /\ parsed[1] = "len"
                    THEN <<"id", 0, 0, 0, 0, parsed[6]>> ELSE parsed
       /\ coalesced' = (coalesced \/ Len(parsed[6]) >= Len(Rows) + 2)
    /\ UNCHANGED <<profile, pub>>
Spec == Init /\ [][Publish \/ Receive]_vars

\* @ref LLP 0155#b19
SlicePrefix ==
  /\ Rows = SelectSeq(Expected, LAMBDA row : row[4] <= Offset(pos))
  /\ ((Offset(pos) \in {0} \cup {Expected[j][4] : j \in 1..Len(Expected)})
      => SubSeq(parser, 1, 5) = <<"id", 0, 0, 0, 0>>)
  /\ \A j \in {i \in 1..Len(Expected) : Expected[i][2] = 84}:
        LET finish == Expected[j][4]
            length == Expected[j][3]
            cursor == Offset(pos)
        IN /\ finish - length - 4 <= cursor /\ cursor < finish - length => Phase = "len"
           /\ finish - length <= cursor /\ cursor < finish =>
                 /\ Phase = "body" /\ parser[5] = finish - cursor

\* @ref LLP 0155#b19
ExcludeSliceWitness ==
  /\ (Witness = "header" => Phase # "len")
  /\ (Witness = "payload" => Phase # "body" \/ parser[5] = parser[4])
  /\ (Witness = "return-payload" => Phase # "body" \/ parser[4] # 2732 \/ parser[5] = parser[4])
  /\ (Witness = "coalesced" => ~coalesced)
  /\ (Witness = "complete" => pos # Len(Atoms))
====
