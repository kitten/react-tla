---- MODULE FlightOutcomeBlobSlices ----
EXTENDS Naturals, Integers, Sequences

VARIABLES windows, order, blueprint, pub, pos, parser, coalesced, eof
vars == <<windows, order, blueprint, pub, pos, parser, coalesced, eof>>
Wire == INSTANCE FlightRecordYieldSlices WITH profile <- order

\* The three captured retry orders. The yield holder refers to the Blob model at id 2;
\* the return's Blob task ID is one past its writer ID.
Writer == IF order = "before" THEN 3 + windows ELSE 3
PartY == IF order = "before" THEN 3 ELSE IF order = "yield-first" THEN 5 ELSE 5 + windows
PartU == IF order = "before" THEN Writer + 2 ELSE IF order = "yield-first" THEN 5 + windows ELSE 5
Parts(b) ==
  LET tail == IF b = "Y" THEN 250 ELSE 251 IN
  IF windows = 1 THEN <<<<58, 10, 0, tail>>>> ELSE <<<<58, 10>>, <<0, tail>>>>

\* Each descriptor is <<id, tag, body length, binary bytes>>.
LineRow(id, tag, n) == <<id, tag, n, <<>>>>
Block(b, first, model) ==
  [i \in 1..windows |-> <<first + i - 1, 111, Len(Parts(b)[i]), Parts(b)[i]>>]
    \o <<LineRow(model, 0, 12 + 5 * windows)>>
Fault == "off"
Layout ==
  LET y == Block("Y", PartY, 2)
      u == Block("U", PartU, Writer + 1)
      writer == LineRow(Writer, 0, 5)
      stop == LineRow(1, 67, 4)
      close == IF Fault = "swap close" THEN <<stop, writer>> ELSE <<writer, stop>>
  IN <<LineRow(1, 120, 0), LineRow(0, 0, 17), LineRow(1, 0, 5)>> \o
    CASE order = "before" -> y \o close \o u
      [] order = "yield-first" -> close \o y \o u
      [] OTHER -> close \o u \o y

Frame(row) ==
  IF row[2] = 111 THEN <<48 + row[1], 58, 111, 48 + row[3], 44>> \o row[4]
  ELSE Wire!Line(row[1], row[2], row[3])
RECURSIVE Word(_)
Word(k) == IF k = 0 THEN <<>> ELSE Word(k - 1) \o Frame(Layout[k])
RECURSIVE Offsets(_, _, _)
Offsets(atoms, p, offset) ==
  <<offset>> \o (IF p > Len(atoms) THEN <<>>
                ELSE Offsets(atoms, p + 1, offset + Wire!Width(atoms[p])))
RECURSIVE End(_)
End(k) ==
  IF k = 0 THEN 0 ELSE
    LET r == Layout[k] IN
    End(k - 1) + r[3] + (IF r[2] = 111 THEN 5 ELSE IF r[2] = 0 THEN 3 ELSE 4)

Witness == "off"
InitialFrame == <<"id", 0, 0, 0, 0>>
Phase == parser[1]
Rows == parser[6]
Cursor == blueprint.offsets[pos + 1]
Descriptors ==
  [k \in 1..Len(Layout) |->
    LET r == Layout[k] IN <<r[1], r[2], r[3], End(k), r[4]>>]

\* Fixed tables are calculated once per profile at initialization.
Blueprint ==
  LET atoms == Word(Len(Layout))
  IN [atoms |-> atoms, offsets |-> Offsets(atoms, 1, 0),
      publication |-> [k \in 0..Len(Layout) |-> Len(Word(k))],
      expected |-> Descriptors]
Atoms == blueprint.atoms
Publication == blueprint.publication
Expected == blueprint.expected

Step(s, b, end) ==
  LET header == s[1] = "tag" /\ b = 111
      parsed == IF header THEN <<"len", s[2], b, 0, 0, s[6]>>
                ELSE Wire!Step(SubSeq(s, 1, 6), b, end)
      body == IF s[1] = "body" THEN Append(s[7], b) ELSE <<>>
  IN IF Len(parsed[6]) = Len(s[6])
     THEN Append(parsed, body)
     ELSE Append(SubSeq(parsed, 1, 5),
                 Append(s[6], Append(parsed[6][Len(parsed[6])], body))) \o <<<<>>>>

RECURSIVE Scan(_, _, _)
Scan(s, first, last) ==
  IF first > last THEN s
  ELSE Scan(Step(s, Atoms[first], blueprint.offsets[first + 1]), first + 1, last)

Init ==
  /\ windows \in 1..2 /\ order \in {"before", "yield-first", "return-first"}
  /\ blueprint = Blueprint
  /\ pub = 0 /\ pos = 0 /\ parser = InitialFrame \o <<<<>>, <<>>>>
  /\ coalesced = FALSE /\ eof = FALSE
Publish ==
  /\ pub < Len(Expected) /\ pub' = pub + 1
  /\ UNCHANGED <<windows, order, blueprint, pos, parser, coalesced, eof>>
Receive ==
  \E last \in (pos + 1)..Publication[pub]:
    /\ pos' = last
    /\ LET parsed == Scan(parser, pos + 1, last) IN
       /\ parser' = CASE Fault = "forget length" /\ parsed[1] = "len" ->
                            [parsed EXCEPT ![4] = 0]
                      [] Fault = "forget payload" /\ parsed[1] = "body" ->
                            [parsed EXCEPT ![7] = <<>>]
                      [] OTHER -> parsed
       /\ coalesced' = (coalesced \/ Len(parsed[6]) >= Len(Rows) + 2)
    /\ UNCHANGED <<windows, order, blueprint, pub, eof>>
EOF ==
  /\ ~eof /\ pub = Len(Expected) /\ pos = Len(Atoms) /\ eof' = TRUE
  /\ UNCHANGED <<windows, order, blueprint, pub, pos, parser, coalesced>>
Spec == Init /\ [][Publish \/ Receive \/ EOF]_vars

\* @ref LLP 0158#b37
SlicePrefix ==
  /\ Rows = SelectSeq(Expected, LAMBDA row : row[4] <= Cursor)
  /\ Len(Rows) <= pub
  /\ eof => Len(Rows) = Len(Expected)
  /\ (Cursor \in {0} \cup {Expected[j][4] : j \in 1..Len(Expected)} =>
        SubSeq(parser, 1, 5) = InitialFrame)
  /\ \A j \in {i \in 1..Len(Expected) : Expected[i][2] = 111}:
       LET r == Expected[j]
           end == r[4]
           body == end - r[3]
       IN /\ body - 2 <= Cursor /\ Cursor < body =>
               SubSeq(parser, 1, 5) = <<"len", r[1], 111, IF Cursor = body - 1 THEN r[3] ELSE 0, 0>>
          /\ body <= Cursor /\ Cursor < end =>
               /\ SubSeq(parser, 1, 5) = <<"body", r[1], 111, r[3], end - Cursor>>
               /\ parser[7] = SubSeq(r[5], 1, Cursor - body)

Prior(k, id, tag) == \E j \in 1..(k - 1) : SubSeq(Rows[j], 1, 2) = <<id, tag>>
BlockOrder(k, holder, first) ==
  /\ k > windows
  /\ Prior(k - windows, holder, 0)
  /\ \A i \in 1..windows :
       SubSeq(Rows[k - windows + i - 1], 1, 2) = <<first + i - 1, 111>>

\* @ref LLP 0158#b37
OwnerOrder ==
  \A k \in 1..Len(Rows):
    /\ (Rows[k][2] = 67 => k > 1 /\ SubSeq(Rows[k - 1], 1, 2) = <<Writer, 0>>)
    /\ (SubSeq(Rows[k], 1, 2) = <<2, 0>> => BlockOrder(k, 1, PartY))
    /\ (SubSeq(Rows[k], 1, 2) = <<Writer + 1, 0>> => BlockOrder(k, Writer, PartU))

\* @ref LLP 0158#b37
ExcludeSliceWitness ==
  /\ (Witness = "length" => Phase # "len" \/ parser[4] = 0)
  /\ (Witness = "payload" => Phase # "body" \/ parser[7] = <<>>)
  /\ (Witness = "definition" => Rows = <<>> \/ Rows[Len(Rows)][2] # 111 \/ Len(Rows) # pub)
  /\ (Witness = "writer" => Rows = <<>> \/ Rows[Len(Rows)][1] # Writer \/ Len(Rows) # pub)
  /\ (Witness = "coalesced" => ~coalesced)
  /\ (Witness = "eof" => ~eof)
====
