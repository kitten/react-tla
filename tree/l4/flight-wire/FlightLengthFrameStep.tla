------------------------- MODULE FlightLengthFrameStep -------------------------
\* LLP 0175 B2: one Iter pass from every state of a local universe that
\* matches Ideal, not only reachable states. The slice holds Pre bytes
\* already parsed, the rest of the current row, then the next row's bytes.
\* LLP 0175 B3 maps a step violation at any size into this universe.
EXTENDS FlightLengthFrame

VARIABLES row, q, buf, pre, avail, res

HexDigits == (48 .. 57) \cup (97 .. 102)
\* Family I: every hex digit and a two-digit ID. Family T: every length tag.
\* Family N: lengths 0-4, with a leading zero and a two-digit spelling.
RowsU ==
  {MkRow(<<d>>, 84, <<49>>) : d \in HexDigits} \cup {MkRow(<<102, 49>>, 84, <<49>>)}
  \cup {MkRow(<<49>>, t, <<49>>) : t \in GrammarTags}
  \cup {MkRow(<<97>>, t, l) : t \in {84, 65},
        l \in {<<48>>, <<49>>, <<50>>, <<51>>, <<52>>, <<48, 51>>, <<48, 48>>}}
  \cup {MkRow(<<49>>, 84, <<d>>) : d \in HexDigits}
  \cup {MkRow(<<49>>, 84, <<49, d>>) : d \in HexDigits}
Base == 100
Pre(k) == [x \in 1 .. k |-> [c |-> Comma, w |-> 0]]
After == [x \in 1 .. 5 |-> [c |-> <<50, Colon, 84, 49, Comma>>[x], w |-> -x]]
\* Every split of a buffered payload into nonempty slices. A pending payload
\* in this universe has at most three bytes.
P(s, a, b) == SubSeq(s, a, b)
Parts(s) ==
  CASE Len(s) = 0 -> {<<>>}
    [] Len(s) = 1 -> {<<s>>}
    [] Len(s) = 2 -> {<<s>>, <<P(s, 1, 1), P(s, 2, 2)>>}
    [] Len(s) = 3 -> {<<s>>, <<P(s, 1, 1), P(s, 2, 3)>>, <<P(s, 1, 2), P(s, 3, 3)>>,
                      <<P(s, 1, 1), P(s, 2, 2), P(s, 3, 3)>>}

Chunk == LET rest == SubSeq(Bytes(row, Base), q + 1, Size(row)) \o After
         IN Pre(pre) \o SubSeq(rest, 1, avail)
St0 == LET I == Ideal(row, Base, q, FALSE) IN
       [rs |-> I.rs, id |-> I.id, tag |-> I.tag, len |-> I.len, buf |-> buf]

\* The run variables of FlightLengthFrame are fixed and unused here.
Idle == wd = <<R1, R2>> /\ cur = <<>> /\ i = 0 /\ pos = 0 /\ st = Reset /\ out = <<>>
sv == <<row, q, buf, pre, avail, res, wd, cur, i, pos, st, out>>

StepInit ==
  /\ Idle
  /\ row \in RowsU
  /\ q \in {x \in 0 .. Size(row) : (x < Size(row) \/ row.n = 0) /\ (row.n <= 4 \/ x < HS(row))}
  /\ buf \in Parts(Ideal(row, Base, q, FALSE).acc)
  /\ pre \in 0 .. 2
  /\ avail \in 1 .. 5
  /\ res = Iter(St0, Chunk, pre)

StepNext == UNCHANGED sv

Pending == Ideal(row, Base, q, FALSE).rs = "blen" /\ Ideal(row, Base, q, FALSE).len = 0
\* Bytes of the slice that the pass consumed. A break consumes the rest.
K == IF res.brk THEN Len(Chunk) - pre ELSE res.i - pre

\* @ref LLP 0175#b2
StepSquare ==
  IF Pending
  THEN /\ K = 0 /\ ~res.brk /\ Len(res.out) = 1
       /\ EmitsAs(res.out[1], Emit(row, Base))
       /\ Matches(res.st, Ideal(row, Base, q, TRUE))
  ELSE /\ 1 <= K /\ q + K <= Size(row)
       /\ Matches(res.st, Ideal(row, Base, q + K, FALSE))
       /\ IF Done(row, q + K, FALSE)
          THEN Len(res.out) = 1 /\ EmitsAs(res.out[1], Emit(row, Base)) /\ ~res.brk
          ELSE res.out = <<>>
================================================================================
