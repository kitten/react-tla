--------------------------- MODULE FlightLengthFrame ---------------------------
\* LLP 0175: the client byte parser for length rows. Iter is one pass of
\* the processBinaryChunk loop at f732f2ad70f3. A byte is a record of its
\* code and a witness, so a copied payload keeps its positions. Ideal is the
\* state of a row at a byte count, defined from the row grammar only.
EXTENDS Naturals, Integers, Sequences

CONSTANT SliceMax

\* ---- Source transcription (ReactFlightClient.js:6188-6350) ----
Colon == 58
Comma == 44
NL == 10
BTag == 98
\* Tags that select ROW_LENGTH (6222-6236), "b" included.
LengthTags == {84, 65, 79, 111, 98, 85, 83, 115, 76, 108, 71, 103, 77, 109, 86}
LengthTagged(b) == b \in LengthTags
\* (rowID << 4) | digit. LLP 0175 B1 ties the bit form to this sum.
Hex(b) == IF b > 96 THEN b - 87 ELSE b - 48
Fold(x, b) == x * 16 + Hex(b)

Reset == [rs |-> "id", id |-> 0, tag |-> 0, len |-> 0, buf |-> <<>>]
\* JS subarray [from, to) of a 1-based TLA sequence.
Slice(c, from, to) == SubSeq(c, from + 1, to)
RECURSIVE Flat(_)
Flat(B) == IF B = <<>> THEN <<>> ELSE Head(B) \o Flat(Tail(B))
RECURSIVE IndexOf(_, _, _)
IndexOf(c, v, i) == IF i >= Len(c) THEN -1 ELSE IF c[i + 1].c = v THEN i ELSE IndexOf(c, v, i + 1)

Res(st, i, out, brk) == [st |-> st, i |-> i, out |-> out, brk |-> brk]

\* After the switch (6281-6348). lastIdx > -1 dispatches the row. The
\* stash path leaves i and breaks the loop; the caller drops the slice.
Finish(st, c, i, lastIdx) ==
  LET L == Len(c) IN
  IF lastIdx > -1
  THEN LET last == Slice(c, i, lastIdx)
           ev == IF st.tag = BTag
                 THEN [k |-> "buffer", id |-> st.id, parts |-> <<last>>]
                 ELSE [k |-> "row", id |-> st.id, tag |-> st.tag, parts |-> Append(st.buf, last)]
       IN Res(Reset, lastIdx + (IF st.rs = "nl" THEN 1 ELSE 0), <<ev>>, FALSE)
  ELSE LET rest == Slice(c, i, L) IN
       IF st.tag = BTag
       THEN Res([st EXCEPT !.len = @ - (L - i)], i,
                <<[k |-> "buffer", id |-> st.id, parts |-> <<rest>>]>>, TRUE)
       ELSE Res([st EXCEPT !.buf = Append(@, rest), !.len = @ - (L - i)], i, <<>>, TRUE)

Iter(st, c, i) ==
  CASE st.rs = "id" ->
         LET b == c[i + 1].c IN
         IF b = Colon THEN Res([st EXCEPT !.rs = "tag"], i + 1, <<>>, FALSE)
         ELSE Res([st EXCEPT !.id = Fold(@, b)], i + 1, <<>>, FALSE)
    [] st.rs = "tag" ->
         LET b == c[i + 1].c IN
         IF LengthTagged(b) THEN Res([st EXCEPT !.tag = b, !.rs = "len"], i + 1, <<>>, FALSE)
         ELSE IF (b > 64 /\ b < 91) \/ b \in {35, 114, 120}
         THEN Res([st EXCEPT !.tag = b, !.rs = "nl"], i + 1, <<>>, FALSE)
         ELSE Res([st EXCEPT !.tag = 0, !.rs = "nl"], i, <<>>, FALSE)
    [] st.rs = "len" ->
         LET b == c[i + 1].c IN
         IF b = Comma THEN Res([st EXCEPT !.rs = "blen"], i + 1, <<>>, FALSE)
         ELSE Res([st EXCEPT !.len = Fold(@, b)], i + 1, <<>>, FALSE)
    [] st.rs = "nl" -> Finish(st, c, i, IndexOf(c, NL, i))
    [] st.rs = "blen" ->
         Finish(st, c, i, IF i + st.len > Len(c) THEN -1 ELSE i + st.len)

\* ---- Row grammar (independent of Iter) ----
\* A length row: ID digits, ":", tag, length digits, ",", n payload bytes.
HexAlphabet == <<48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 97, 98, 99, 100, 101, 102>>
DigitVal(b) == CHOOSE k \in 0 .. 15 : HexAlphabet[k + 1] = b
RECURSIVE HexVal(_)
HexVal(s) == IF s = <<>> THEN 0 ELSE 16 * HexVal(SubSeq(s, 1, Len(s) - 1)) + DigitVal(s[Len(s)])
\* Text "T" and the typed array and DataView tags (LLP 0097). Not "b".
GrammarTags == {84, 65, 79, 111, 85, 83, 115, 76, 108, 71, 103, 77, 109, 86}
\* Payload codes include ":", "," and newline, which the header reads.
PayCode(k) == <<Colon, Comma, NL>>[(k % 3) + 1]
MkRow(idd, tag, lend) == [idd |-> idd, tag |-> tag, lend |-> lend, n |-> HexVal(lend)]
HS(r) == Len(r.idd) + Len(r.lend) + 3
Size(r) == HS(r) + r.n
Codes(r) == r.idd \o <<Colon, r.tag>> \o r.lend \o <<Comma>> \o [k \in 1 .. r.n |-> PayCode(k)]
Bytes(r, base) == [k \in 1 .. Size(r) |-> [c |-> Codes(r)[k], w |-> base + k]]
Payload(r, base) == SubSeq(Bytes(r, base), HS(r) + 1, Size(r))
Emit(r, base) == [id |-> HexVal(r.idd), tag |-> r.tag, bytes |-> Payload(r, base)]

\* State after q bytes of the row. A zero-length row stays pending at its
\* comma until a later byte is parsed (B1); fl means it was dispatched.
Ideal(r, base, q, fl) ==
  LET a == Len(r.idd) IN
  IF q <= a THEN [rs |-> "id", id |-> HexVal(SubSeq(r.idd, 1, q)), tag |-> 0, len |-> 0, acc |-> <<>>]
  ELSE IF q = a + 1 THEN [rs |-> "tag", id |-> HexVal(r.idd), tag |-> 0, len |-> 0, acc |-> <<>>]
  ELSE IF q < HS(r)
  THEN [rs |-> "len", id |-> HexVal(r.idd), tag |-> r.tag,
        len |-> HexVal(SubSeq(r.lend, 1, q - a - 2)), acc |-> <<>>]
  ELSE IF q = Size(r) /\ (r.n > 0 \/ fl)
  THEN [rs |-> "id", id |-> 0, tag |-> 0, len |-> 0, acc |-> <<>>]
  ELSE [rs |-> "blen", id |-> HexVal(r.idd), tag |-> r.tag, len |-> Size(r) - q,
        acc |-> SubSeq(Payload(r, base), 1, q - HS(r))]
Done(r, q, fl) == q = Size(r) /\ (r.n > 0 \/ fl)

\* The quotient: the buffered slices count only by their concatenation
\* (LLP 0097 merge, LLP 0100 streaming UTF-8 decode).
Matches(st, I) ==
  /\ st.rs = I.rs /\ st.id = I.id /\ st.tag = I.tag /\ st.len = I.len
  /\ Flat(st.buf) = I.acc
EmitsAs(ev, e) ==
  /\ ev.k = "row" /\ ev.id = e.id /\ ev.tag = e.tag /\ Flat(ev.parts) = e.bytes

\* ---- Whole-word regression over every partition with parts <= SliceMax ----
D1 == 49
DA == 97
R1 == MkRow(<<D1>>, 84, <<50>>)
R2 == MkRow(<<DA>>, 65, <<48>>)
R3 == MkRow(<<D1, 102>>, 86, <<49>>)
Words == {<<R1, R2>>, <<R2, R1>>, <<R2, R3>>, <<R3, R2>>}
RECURSIVE Off(_, _)
Off(wd, j) == IF j = 1 THEN 0 ELSE Off(wd, j - 1) + Size(wd[j - 1])
RECURSIVE WordBytes(_, _)
WordBytes(wd, j) == IF j > Len(wd) THEN <<>> ELSE Bytes(wd[j], Off(wd, j)) \o WordBytes(wd, j + 1)
Total(wd) == Off(wd, Len(wd)) + Size(wd[Len(wd)])

VARIABLES wd, cur, i, pos, st, out
vars == <<wd, cur, i, pos, st, out>>

Init ==
  /\ wd \in Words /\ cur = <<>> /\ i = 0 /\ pos = 0 /\ st = Reset /\ out = <<>>

Feed ==
  /\ i = Len(cur) /\ pos + Len(cur) < Total(wd)
  /\ \E L \in 1 .. SliceMax :
       /\ pos + Len(cur) + L <= Total(wd)
       /\ pos' = pos + Len(cur)
       /\ cur' = SubSeq(WordBytes(wd, 1), pos' + 1, pos' + L)
  /\ i' = 0
  /\ UNCHANGED <<wd, st, out>>

Step ==
  /\ i < Len(cur)
  /\ LET r == Iter(st, cur, i) IN
       /\ st' = r.st /\ out' = out \o r.out
       /\ i' = IF r.brk THEN Len(cur) ELSE r.i
  /\ UNCHANGED <<wd, cur, pos>>

Next == Feed \/ Step
Spec == Init /\ [][Next]_vars

\* @ref LLP 0175#b4
RunFramed ==
  LET j == Len(out) + 1
      a == pos + i IN
  /\ Len(out) <= Len(wd)
  /\ \A k \in 1 .. Len(out) : EmitsAs(out[k], Emit(wd[k], Off(wd, k)))
  /\ IF j > Len(wd)
     THEN a = Total(wd) /\ Matches(st, Ideal(wd[Len(wd)], Off(wd, Len(wd)), Size(wd[Len(wd)]), TRUE))
     ELSE /\ Off(wd, j) <= a /\ a <= Off(wd, j) + Size(wd[j])
          /\ Matches(st, Ideal(wd[j], Off(wd, j), a - Off(wd, j), FALSE))

\* @ref LLP 0175#b4
RunComplete ==
  (i = Len(cur) /\ pos + Len(cur) = Total(wd)) =>
    Len(out) = Len(wd) - (IF wd[Len(wd)].n = 0 THEN 1 ELSE 0)
================================================================================
