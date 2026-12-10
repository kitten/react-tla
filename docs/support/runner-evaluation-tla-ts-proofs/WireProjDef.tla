---- MODULE WireProjDef ----
EXTENDS Integers, Sequences

\* Kept projection of one FIFO onto another (LLP 0173 B11 deletion). sq is
\* the kept entries of bq in order, each related by Mt to its source: f maps
\* the positions of sq increasingly onto the kept positions of bq. Kp and Mt
\* are parameters, so one instance serves each queue of a run pair or the
\* tags of one run's wire against its row queue.
CONSTANTS Kp(_), Mt(_, _)

Idx(q) == 1 .. Len(q)
KIdx(q) == {j \in Idx(q) : Kp(q[j])}
Inc(f, n) == \A i, j \in 1 .. n : i < j => f[i] < f[j]
PW(bq, sq, f) ==
  /\ f \in [Idx(sq) -> Idx(bq)]
  /\ Inc(f, Len(sq))
  /\ {f[j] : j \in Idx(sq)} = KIdx(bq)
  /\ \A j \in Idx(sq) : Mt(bq[f[j]], sq[j])
WR(bq, sq) == \E f \in [Idx(sq) -> Idx(bq)] : PW(bq, sq, f)
IsSeq(q) == q \in Seq({q[j] : j \in DOMAIN q})

====
