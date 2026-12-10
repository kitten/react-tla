---- MODULE WireProjMC ----
EXTENDS Integers, Sequences, FiniteSets

\* Finite cross-check of WireProjDef with TLC: WR agrees with SelectSeq and a
\* pointwise match, and each WireProj lemma holds for every source of
\* length at most 4 and every target of length at most 4. Mt is a
\* relation, not a function: "k2" matches either target entry.
El == {"k1", "k2", "d"}
Tg == {"a", "b"}
KpX(x) == x \in {"k1", "k2"}
MtX(b, s) == b = "k1" => s = "a"
W == INSTANCE WireProjDef WITH Kp <- KpX, Mt <- MtX
Upto(S, n) == UNION {[1 .. m -> S] : m \in 0 .. n}
BQ == Upto(El, 4)
SQ == Upto(Tg, 4)
Proj(bq, sq) ==
  LET k == SelectSeq(bq, KpX)
  IN Len(k) = Len(sq) /\ \A j \in 1 .. Len(sq) : MtX(k[j], sq[j])

ASSUME \A bq \in BQ, sq \in SQ : W!WR(bq, sq) <=> Proj(bq, sq)
ASSUME W!WR(<<>>, <<>>)
ASSUME \A bq \in BQ, sq \in SQ, x \in El, y \in Tg :
         W!WR(bq, sq) =>
           /\ KpX(x) /\ MtX(x, y) => W!WR(Append(bq, x), Append(sq, y))
           /\ ~KpX(x) => W!WR(Append(bq, x), sq)
ASSUME \A bq \in BQ, sq \in SQ :
         W!WR(bq, sq) /\ bq # <<>> =>
           /\ KpX(Head(bq)) => sq # <<>> /\ MtX(Head(bq), Head(sq)) /\ W!WR(Tail(bq), Tail(sq))
           /\ ~KpX(Head(bq)) => W!WR(Tail(bq), sq)
ASSUME \A bq \in BQ, x \in El : bq # <<>> => Tail(Append(bq, x)) = Append(Tail(bq), x)
ASSUME \A bq \in BQ, sq \in SQ :
         W!WR(bq, sq) /\ (\A j \in 1 .. Len(bq) : ~KpX(bq[j])) => sq = <<>>
\* Each projected entry has a kept matching source (the WRImage direction).
ASSUME \A bq \in BQ, sq \in SQ :
         W!WR(bq, sq) => \A j \in 1 .. Len(sq) : \E i \in W!KIdx(bq) : MtX(bq[i], sq[j])
\* Witnesses: each lemma premise is met by some pair.
ASSUME \E bq \in BQ, sq \in SQ : W!WR(bq, sq) /\ Len(sq) = 3 /\ Len(bq) = 4
ASSUME \E bq \in BQ, sq \in SQ : ~W!WR(bq, sq) /\ Len(SelectSeq(bq, KpX)) = Len(sq)

VARIABLE x
Init == x = 0
Next == UNCHANGED x
====
