-------------------------- MODULE FlightHintResplit --------------------------
\* LLP 0143 B6: delete the hint rows from the accepted bytes of a run and
\* re-split the rest so that the client completes the same regular rows in
\* each slice. The parser follows the pinned client loop: a row completes at
\* its last byte, except a length row with an empty body, which completes
\* at the next byte that the client parses, in whatever slice that byte is.
\* An empty slice parses nothing. Bytes are abstract: a row is a run of
\* bytes, a regular row has RLen bytes and a hint row HLen bytes.
\* ResplitSameLog and its companion invariants are checked for the .cfg word.
\* LLP 0143 B6 gives source guidance. R-109 records the checked bound.
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS
  NReg,      \* regular rows of the base word, in push order
  EmptyRows, \* regular rows that are text headers with an empty body
  NHint,     \* hint rows, in FIFO order
  RLen,      \* bytes of each regular row
  HLen       \* bytes of each hint row

ASSUME NReg \in Nat /\ NReg >= 1 /\ NHint \in Nat
\* An empty text row is never the last row: the done row follows it.
ASSUME EmptyRows \subseteq 1 .. NReg - 1
\* A regular row has an ID byte before its last byte.
ASSUME RLen \in Nat /\ RLen >= 2 /\ HLen \in Nat /\ HLen >= 1

\* Rows are 1 .. NReg (regular) and 100 + h (hint h).
ASSUME NReg < 100
IsHint(r) == r >= 100
Row(r, n) == [i \in 1 .. n |-> [row |-> r, first |-> i = 1, last |-> i = n]]

RECURSIVE HintsAt(_, _, _)
HintsAt(pl, g, h) ==
  IF h > NHint THEN <<>>
  ELSE (IF pl[h] = g THEN Row(100 + h, HLen) ELSE <<>>) \o HintsAt(pl, g, h + 1)

\* The accepted bytes: the base word with the hint rows placed between
\* regular rows. pl[h] is the number of regular rows before hint row h.
RECURSIVE WordFrom(_, _)
WordFrom(pl, g) ==
  IF g > NReg THEN <<>>
  ELSE (IF g = 0 THEN <<>> ELSE Row(g, RLen)) \o HintsAt(pl, g, 1)
       \o WordFrom(pl, g + 1)

N == NReg * RLen + NHint * HLen
Placements ==
  {f \in [1 .. NHint -> 0 .. NReg] : \A h \in 1 .. NHint - 1 : f[h] <= f[h + 1]}

VARIABLES
  pl, \* where each hint row falls among the regular rows
  si, \* the slice of each byte: a nondecreasing split into slices
  w   \* the accepted bytes, a function of pl
vars == <<pl, si, w>>

CutChoices == SUBSET (1 .. N - 1)
SliceIds(cuts) == [j \in 1 .. N |-> 1 + Cardinality({c \in cuts : c < j})]

Init ==
  \E f \in Placements, cuts \in CutChoices :
    /\ pl = f
    /\ si = SliceIds(cuts)
    /\ w = WordFrom(f, 0)
Next == UNCHANGED vars
Spec == Init /\ [][Next]_vars

NSlices == si[N]
Pos == [j \in 1 .. N |-> j]
Reg(j) == ~IsHint(w[j].row)

\* Byte j is the last header byte of an empty text row.
EmptyEnd(j) == w[j].last /\ w[j].row \in EmptyRows
\* The first regular byte after j. It exists because the done row follows.
NextReg(j) == CHOOSE p \in j + 1 .. N :
  Reg(p) /\ \A q \in j + 1 .. p - 1 : ~Reg(q)
\* The client completes the empty row at byte j + 1. Erasing hint bytes
\* moves that point only when byte j + 1 is a hint byte and its slice has
\* no later regular byte.
Moves(j) ==
  /\ EmptyEnd(j) /\ ~Reg(j + 1)
  /\ ~\E q \in j + 2 .. N : si[q] = si[j + 1] /\ Reg(q)

\* The re-split: each regular byte stays in its slice, except the first byte
\* of the next regular row after a moving empty header. That byte goes to the
\* end of the slice that holds the byte after the header.
Target == [p \in 1 .. N |->
  IF \E j \in 1 .. N - 1 : Moves(j) /\ p = NextReg(j)
    THEN si[(CHOOSE j \in 1 .. N - 1 : Moves(j) /\ p = NextReg(j)) + 1]
    ELSE si[p]]

Bytes(ps) == [i \in 1 .. Len(ps) |-> w[ps[i]]]
Stay(t, k) == SelectSeq(Pos, LAMBDA p : Reg(p) /\ t[p] = k /\ si[p] = k)
Moved(t, k) == SelectSeq(Pos, LAMBDA p : Reg(p) /\ t[p] = k /\ si[p] # k)
SliceR(k) == Bytes(SelectSeq(Pos, LAMBDA p : si[p] = k))
SliceW(t, k) == Bytes(Stay(t, k) \o Moved(t, k))
SliceNaive(k) == Bytes(SelectSeq(Pos, LAMBDA p : Reg(p) /\ si[p] = k))

\* The client loop over one slice from a pending empty row (0: none). Before
\* each byte it completes a pending empty row. A last byte completes its row
\* or, for an empty text header, makes it pending.
RECURSIVE Parse(_, _, _, _)
Parse(s, i, ev, pend) ==
  IF i > Len(s) THEN <<ev, pend>>
  ELSE LET e == IF pend # 0 THEN Append(ev, pend) ELSE ev
           b == s[i]
       IN IF ~b.last THEN Parse(s, i + 1, e, 0)
          ELSE IF b.row \in EmptyRows THEN Parse(s, i + 1, e, b.row)
          ELSE Parse(s, i + 1, Append(e, b.row), 0)

\* The rows completed in each slice, in order.
RECURSIVE Logs(_, _, _)
Logs(S, k, pend) ==
  IF k > Len(S) THEN <<>>
  ELSE LET r == Parse(S[k], 1, <<>>, pend) IN <<r[1]>> \o Logs(S, k + 1, r[2])

SW(t) == [k \in 1 .. NSlices |-> SliceW(t, k)]
LogR == Logs([k \in 1 .. NSlices |-> SliceR(k)], 1, 0)
LogW(t) == Logs(SW(t), 1, 0)
LogNaive == Logs([k \in 1 .. NSlices |-> SliceNaive(k)], 1, 0)
RegOnly(s) == SelectSeq(s, LAMBDA r : ~IsHint(r))

RECURSIVE Flat(_)
Flat(s) == IF s = <<>> THEN <<>> ELSE Head(s) \o Flat(Tail(s))
Erased == SelectSeq(w, LAMBDA b : ~IsHint(b.row))

\* The re-split slices concatenate to the word with the hint rows erased.
\* @ref LLP 0143#b6
ResplitPartition ==
  Flat(SW(Target)) = Erased

\* In every slice the client completes the same regular rows, in the same
\* order, as in the run with hints.
\* @ref LLP 0143#b6
ResplitSameLog ==
  LET lw == LogW(Target) IN
  \A k \in 1 .. NSlices : RegOnly(LogR[k]) = lw[k]

\* Only the first byte of the row after an empty header moves, never a last
\* byte, and only to an earlier slice.
\* @ref LLP 0143#b6
ResplitMinimal ==
  \A p \in 1 .. N : Reg(p) /\ Target[p] # si[p] =>
    /\ w[p].first /\ ~w[p].last /\ Target[p] < si[p]
    /\ \E j \in 1 .. N - 1 : EmptyEnd(j) /\ p = NextReg(j)

\* Every regular row completes exactly once, in push order.
\* @ref LLP 0143#b6
RowsOnce == Flat(LogW(Target)) = [k \in 1 .. NReg |-> k]
=============================================================================
