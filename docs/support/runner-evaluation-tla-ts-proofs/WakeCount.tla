---- MODULE WakeCount ----
EXTENDS FlightScalarDecodeCompose, FiniteSetTheorems

LEMMA CardInst == \A X : R!Cardinality(X) = Cardinality(X)
  BY DEF R!Cardinality, Cardinality

\* Each owner is listed at most once in an admitted symbol wait list.
LEMMA CntListed ==
  ASSUME NEW l \in RefLists \cup {<<>>}, NEW h
  PROVE  /\ R!Cnt(l, h) \in 0 .. 1
         /\ R!Cnt(l, h) = 1 => \E j \in DOMAIN l : l[j].h = h
<1>1. R!Pos(l, h) = {} \/ \E j \in DOMAIN l : R!Pos(l, h) = {j} /\ l[j].h = h
  <2>1. CASE l = <<>> BY <2>1 DEF R!Pos
  <2>2. CASE l = <<RefOf(Root)>> BY <2>2 DEF R!Pos, RefOf
  <2>3. CASE l = <<RefOf(Pid)>> BY <2>3 DEF R!Pos, RefOf
  <2>4. CASE l = <<RefOf(Root), RefOf(Pid)>> BY <2>4 DEF R!Pos, RefOf, Root, Pid
  <2>5. CASE l = <<RefOf(Pid), RefOf(Root)>> BY <2>5 DEF R!Pos, RefOf, Root, Pid
  <2>. QED BY <2>1, <2>2, <2>3, <2>4, <2>5 DEF RefLists
<1>. QED BY <1>1, CardInst, FS_EmptySet, FS_Singleton DEF R!Cnt

\* The wake handoff of an import row (LLP 0172 B3 WakeAdmitted, first
\* conjunct, counting part): every owner keeps a nonnegative outside
\* count and its count is the outside count plus its listed references.
THEOREM WakeStartCount ==
  ASSUME Init, E3745, lab = "imp", cs[rid] # "none"
  PROVE  \A h \in Ids : oext'[h] >= 0 /\ hdeps'[h] = oext'[h] + R!Cnt(wl', h)
<1>1. rid = S1 /\ cs[S1] = "pending"
  BY DEF Init, IQs, ImpRows, Seq01, A!Row, S1, Ids
<1>2. /\ refs[S1] \in RefLists \cup {<<>>}
      /\ \A j \in DOMAIN refs[S1] : cs[refs[S1][j].h] = "blocked"
  BY <1>1 DEF Init, S1, Ids
<1>3. \A h \in Ids : /\ hdeps[h] \in Nat
                     /\ cs[h] = "blocked" => hdeps[h] >= 1
  BY DEF Init, Ids
<1>4. /\ oext' = [h \in Ids |-> hdeps[h] - R!Cnt(refs[rid], h)]
      /\ wl' = refs[rid] /\ hdeps' = hdeps
  BY <1>1 DEF E3745
<1>. SUFFICES ASSUME NEW h \in Ids
              PROVE  hdeps[h] - R!Cnt(refs[S1], h) >= 0
  BY <1>1, <1>2, <1>3, <1>4, CntListed
<1>5. R!Cnt(refs[S1], h) \in 0 .. 1 BY <1>2, CntListed
<1>6. CASE R!Cnt(refs[S1], h) = 1
  <2>1. cs[h] = "blocked" BY <1>2, <1>6, CntListed
  <2>. QED BY <2>1, <1>3, <1>6
<1>. QED BY <1>3, <1>5, <1>6
====
