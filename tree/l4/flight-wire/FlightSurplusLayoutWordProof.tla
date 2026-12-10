---------------------- MODULE FlightSurplusLayoutWordProof ----------------------
\* LLP 0176 B6: a checked TLAPS proof that the entry word of the item layout
\* of FlightItemLayout, for every item count, every record width, every
\* writer kind and every number of return definitions, is a run of the
\* abstract job producer of FlightSurplusWordProof (LLP 0178). Each prefix
\* is a producer state and each entry is one producer step. The row map is
\* the certificate row map of the live producers over abstract IDs and
\* units. No live producer module is loaded. Checked by
\* scripts/check-proofs.mjs.
EXTENDS FlightSurplusWordProof

CONSTANTS
  PW(_),    \* the definitions of record item a; P(a) of the live producers
  RetP,     \* the return definitions
  U,        \* the ID of the writer row
  DefId(_), \* the ID of the item definition at entry k
  Units(_)  \* the pending units of the item row or definition at entry k

ItemWidth(a) == IF a \in Recs THEN PW(a) + 1 ELSE 1
LP == INSTANCE FlightItemLayoutProof WITH N <- M, Width <- ItemWidth

Row(id, k, refs, job, u) == [id |-> id, k |-> k, refs |-> refs, job |-> job, u |-> u]
Stream == 1
RObj == M + 1
EStart(a) == LP!EStart(a)
ELast(a) == LP!ELast(a)
ItemOf(k) == LP!ItemOf(k)
RetStart == EStart(M + 1)
Writer == RetStart + RetP
Done == IF Ret = "none" THEN Writer ELSE Writer + 1
IsItemEntry(k) == k \in 3 .. RetStart - 1
IsOwner(k) == IsItemEntry(k) /\ ItemOf(k) \in Recs /\ k = ELast(ItemOf(k))
IsRetDef(k) == k \in RetStart .. Writer - 1
RetId(k) == U + k - RetStart + 1
RetIdSet == {U + j : j \in 1 .. RetP}
CRefs == IF Ret = "none" THEN {} ELSE {U}

\* The hypotheses: the client constants, a record of at least one
\* definition, return definitions exactly for the record and text writers,
\* natural IDs and units, and the writer references of the entry rows.
LayoutWordConsts ==
  /\ ClientConsts
  /\ \A a \in Recs : PW(a) \in Nat /\ PW(a) >= 1
  /\ RetP \in Nat /\ (RetP = 0) = (Ret \in {"none", "plain"})
  /\ Ret = "ref" => RefHasDefs
  /\ U \in Nat /\ \A k \in Nat : DefId(k) \in Nat /\ Units(k) \in Nat
  /\ WR = RetIdSet /\ CR = CRefs

\* The row of entry k, and the entry word with its producer state after n
\* entries: the next job ordinal, W pushed, and C pushed.
EntryRow(k) ==
  IF k = 1 THEN Row(Stream, "X", {}, 0, 1)
  ELSE IF k = 2 THEN Row(0, "M0", {}, 0, 1)
  ELSE IF IsRetDef(k) THEN Row(RetId(k), "T", {}, RObj, 2)
  ELSE IF k = Writer /\ Ret # "none" THEN Row(U, "W", RetIdSet, RObj, 1)
  ELSE IF k = Done THEN Row(Stream, "C", CRefs, RObj, 1)
  ELSE IF ~IsItemEntry(k) THEN Row(0, "bad", {}, 0, 0)
  ELSE IF ItemOf(k) \notin Recs THEN Row(Stream, "V", {}, ItemOf(k), Units(k))
  ELSE IF IsOwner(k)
    THEN Row(Stream, "Y", {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1}, ItemOf(k), Units(k))
    ELSE Row(DefId(k), "T", {}, ItemOf(k), Units(k))
EW == [k \in 1 .. Done |-> EntryRow(k)]
ItAt(n) ==
  IF n >= RetStart THEN M + 1
  ELSE IF n < 3 THEN 1
  ELSE IF n = ELast(ItemOf(n)) THEN ItemOf(n) + 1
  ELSE ItemOf(n)
WdAt(n) == Ret # "none" /\ n >= Writer
DnAt(n) == n >= Done

THEOREM LayC == ASSUME LayoutWordConsts PROVE LP!LayoutConsts
BY DEF LayoutWordConsts, ClientConsts, LP!LayoutConsts, ItemWidth

LEMMA Shape == ASSUME LayoutWordConsts
  PROVE /\ M \in Nat /\ RetStart \in Nat /\ RetStart >= 3 /\ EStart(1) = 3
        /\ Writer \in Nat /\ RetStart <= Writer /\ Done \in Nat /\ Writer <= Done
        /\ (Ret = "none" => Done = RetStart) /\ (Ret # "none" => Done = Writer + 1)
        /\ \A a \in 1 .. M : EStart(a) \in Nat /\ EStart(a) >= 3
        /\ \A a \in 1 .. M : EStart(a + 1) = EStart(a) + ItemWidth(a)
        /\ \A a \in 1 .. M : ItemWidth(a) \in Nat /\ ItemWidth(a) >= 1
        /\ (M = 0 => RetStart = 3)
<1>1 LP!LayoutConsts BY LayC
<1>2 \A a \in 1 .. M + 1 : LP!EStart(a) \in Nat /\ LP!EStart(a) >= 3 BY <1>1, LP!EStartNat
<1>3 LP!EStart(1) = 3 /\ \A a \in 1 .. M : LP!EStart(a + 1) = LP!EStart(a) + ItemWidth(a)
  BY <1>1, LP!EStartStep
<1>4 M \in Nat /\ RetP \in Nat /\ Ret \in {"none", "plain", "ref", "text"}
  BY DEF LayoutWordConsts, ClientConsts
<1>5 Ret = "none" => RetP = 0 BY DEF LayoutWordConsts
<1>6 \A a \in 1 .. M : ItemWidth(a) \in Nat /\ ItemWidth(a) >= 1 BY <1>1 DEF LP!LayoutConsts
<1> QED BY <1>2, <1>3, <1>4, <1>5, <1>6 DEF RetStart, Writer, Done, EStart

\* Each item entry lies in the block of its item.
LEMMA InBlock == ASSUME LayoutWordConsts, NEW k \in 3 .. RetStart - 1
  PROVE ItemOf(k) \in 1 .. M /\ EStart(ItemOf(k)) <= k /\ k <= ELast(ItemOf(k))
<1>1 LP!LayoutLaws BY LayC, LP!Layout
<1> QED BY <1>1 DEF LP!LayoutLaws, ItemOf, EStart, ELast, RetStart

LEMMA OfBlock == ASSUME LayoutWordConsts, NEW a \in 1 .. M, NEW k \in EStart(a) .. ELast(a)
  PROVE ItemOf(k) = a
BY LayC, LP!ItemOfBlock DEF ItemOf, EStart, ELast

LEMMA ELastDef == ASSUME LayoutWordConsts, NEW a \in 1 .. M
  PROVE ELast(a) = EStart(a) + ItemWidth(a) - 1 /\ EStart(a) <= ELast(a)
<1>1 ELast(a) = EStart(a + 1) - 1 BY DEF ELast, EStart, LP!ELast
<1> QED BY <1>1, Shape

\* The job ordinal before an item entry is its item.
LEMMA ItBefore == ASSUME LayoutWordConsts, NEW k \in 3 .. RetStart - 1
  PROVE ItAt(k - 1) = ItemOf(k)
<1> DEFINE a == ItemOf(k)
<1>1 a \in 1 .. M /\ EStart(a) <= k /\ k <= ELast(a) BY InBlock
<1>2 CASE k = EStart(a) /\ a = 1
  <2>1 k = 3 BY <1>2, <1>1, Shape
  <2> QED BY <2>1, <1>1, <1>2, Shape DEF ItAt
<1>3 CASE k = EStart(a) /\ a # 1
  <2> DEFINE b == a - 1
  <2>1 b \in 1 .. M /\ b + 1 = a BY <1>1, <1>3, Shape
  <2>2 ELast(b) = k - 1 /\ EStart(b) <= ELast(b) /\ EStart(b) >= 3
    BY <2>1, <1>3, Shape, ELastDef
  <2>3 ItemOf(k - 1) = b BY <2>1, <2>2, OfBlock
  <2>4 k - 1 >= 3 BY <2>1, <2>2, Shape
  <2>5 k - 1 < RetStart BY Shape
  <2> QED BY <2>1, <2>2, <2>3, <2>4, <2>5, Shape DEF ItAt
<1>4 CASE k # EStart(a)
  <2>0 ELast(a) = EStart(a) + ItemWidth(a) - 1 BY <1>1, ELastDef
  <2>1 k - 1 \in EStart(a) .. ELast(a) /\ k - 1 # ELast(a) BY <1>1, <1>4, <2>0, Shape
  <2>2 ItemOf(k - 1) = a BY <1>1, <2>1, OfBlock
  <2>3 k - 1 >= 3 /\ k - 1 < RetStart BY <1>1, <2>1, Shape
  <2> QED BY <2>0, <2>1, <2>2, <2>3, <1>1, Shape DEF ItAt
<1> QED BY <1>2, <1>3, <1>4

\* After the item entries the next job is the done job.
LEMMA ItEnd == ASSUME LayoutWordConsts, NEW n \in Nat, n >= RetStart - 1 PROVE ItAt(n) = M + 1
<1>1 CASE n >= RetStart BY <1>1 DEF ItAt
<1>2 CASE n = RetStart - 1 /\ M = 0 BY <1>2, Shape DEF ItAt
<1>3 CASE n = RetStart - 1 /\ M # 0
  <2>1 M \in 1 .. M /\ ELast(M) = n BY <1>3, Shape DEF ELast, EStart, LP!ELast, RetStart
  <2>2 EStart(M) <= ELast(M) BY <2>1, ELastDef
  <2>3 ItemOf(n) = M BY <2>1, <2>2, OfBlock
  <2>4 n >= 3 /\ n < RetStart BY <1>3, <2>1, <2>2, Shape
  <2> QED BY <2>1, <2>3, <2>4 DEF ItAt
<1> QED BY <1>1, <1>2, <1>3, Shape

LEMMA RowType == ASSUME LayoutWordConsts, NEW k \in 1 .. Done PROVE EntryRow(k) \in RowT
<1>T U \in Nat /\ RetP \in Nat /\ \A j \in Nat : DefId(j) \in Nat /\ Units(j) \in Nat
  BY DEF LayoutWordConsts
<1>R \A id \in Nat, kd \in STRING, rf \in SUBSET Nat, j \in Nat, u \in Nat :
       Row(id, kd, rf, j, u) \in RowT
  BY DEF Row, RowT
<1>1 CASE k \in {1, 2} BY <1>1, <1>R DEF EntryRow, Stream
<1>2 CASE k \notin {1, 2} /\ IsRetDef(k)
  <2>1 RetId(k) \in Nat BY <1>2, <1>T, Shape DEF IsRetDef, RetId
  <2>2 RObj \in Nat BY Shape DEF RObj
  <2> QED BY <1>2, <2>1, <2>2, <1>R DEF EntryRow
<1>3 CASE k \notin {1, 2} /\ ~IsRetDef(k) /\ ((k = Writer /\ Ret # "none") \/ k = Done)
  <2>1 RetIdSet \subseteq Nat /\ CRefs \subseteq Nat BY <1>T DEF RetIdSet, CRefs
  <2>2 RObj \in Nat /\ Stream \in Nat BY Shape DEF RObj, Stream
  <2> QED BY <1>3, <2>1, <2>2, <1>R, <1>T DEF EntryRow
<1>4 CASE k \notin {1, 2} /\ ~IsRetDef(k) /\ ~(k = Writer /\ Ret # "none") /\ k # Done
          /\ ~IsItemEntry(k)
  BY <1>4, <1>R DEF EntryRow
<1>5 CASE k \notin {1, 2} /\ ~IsRetDef(k) /\ ~(k = Writer /\ Ret # "none") /\ k # Done
          /\ IsItemEntry(k)
  <2>1 ItemOf(k) \in 1 .. M /\ EStart(ItemOf(k)) \in Nat BY <1>5, InBlock, Shape DEF IsItemEntry
  <2>2 {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1} \subseteq Nat BY <2>1, <1>T
  <2>3 Units(k) \in Nat /\ DefId(k) \in Nat /\ ItemOf(k) \in Nat /\ Stream \in Nat
    BY <1>T, <2>1, Shape DEF Stream
  <2> QED BY <1>5, <1>R, <2>2, <2>3 DEF EntryRow
<1> QED BY <1>1, <1>2, <1>3, <1>4, <1>5

LEMMA WordType == ASSUME LayoutWordConsts PROVE EW \in Seq(RowT) /\ Len(EW) = Done
<1>1 \A k \in 1 .. Done : EntryRow(k) \in RowT BY RowType
<1>2 Done \in Nat BY Shape
<1> QED BY <1>1, <1>2 DEF EW

LEMMA Consts == ASSUME LayoutWordConsts PROVE WriterConsts
<1>T /\ U \in Nat /\ RetP \in Nat /\ (RetP = 0) = (Ret \in {"none", "plain"})
     /\ (Ret = "ref" => RefHasDefs)
     /\ WR = RetIdSet /\ CR = CRefs /\ Ret \in {"none", "plain", "ref", "text"}
  BY DEF LayoutWordConsts, ClientConsts
<1>1 WR \subseteq Nat /\ CR \subseteq Nat BY <1>T DEF RetIdSet, CRefs
<1>2 (CR # {}) = (Ret # "none") BY <1>T DEF CRefs
<1>3 Ret # "none" => ((WR \ CR # {}) = (Ret = "text" \/ (Ret = "ref" /\ RefHasDefs)))
  <2> SUFFICES ASSUME Ret # "none" PROVE (WR \ CR # {}) = (Ret = "text" \/ (Ret = "ref" /\ RefHasDefs)) OBVIOUS
  <2>1 CR = {U} BY <1>T DEF CRefs
  <2>2 \A j \in 1 .. RetP : U + j # U BY <1>T
  <2>3 RetP # 0 => U + 1 \in WR \ CR BY <1>T, <2>1, <2>2 DEF RetIdSet
  <2>4 RetP = 0 => WR = {} BY <1>T DEF RetIdSet
  <2> QED BY <1>T, <2>3, <2>4
<1> QED BY <1>1, <1>2, <1>3 DEF WriterConsts

\* One entry step: the prefix of n entries is a producer state, so the
\* prefix of n + 1 entries is one.
PrefixOK(n) == InvOf(SubSeq(EW, 1, n), ItAt(n), WdAt(n), DnAt(n), <<>>)

LEMMA EntryStep == ASSUME LayoutWordConsts, NEW n \in Nat, n + 1 <= Done, PrefixOK(n)
  PROVE PrefixOK(n + 1)
<1>K ClientConsts /\ WriterConsts BY Consts DEF LayoutWordConsts
<1>W EW \in Seq(RowT) /\ Len(EW) = Done BY WordType
<1> DEFINE k == n + 1
           s == SubSeq(EW, 1, n)
           r == EW[k]
<1>0 /\ SubSeq(EW, 1, k) = Append(s, r) /\ r = EntryRow(k) /\ r \in RowT
     /\ InvOf(s, ItAt(n), WdAt(n), DnAt(n), <<>>) /\ k \in 1 .. Done
  BY <1>W, Shape, SubSeqNext, RowType DEF PrefixOK, EW
<1> SUFFICES InvOf(Append(s, r), ItAt(k), WdAt(k), DnAt(k), <<>>) BY <1>0 DEF PrefixOK
<1>T /\ RetP \in Nat /\ (Ret = "none" => RetP = 0) /\ WR = RetIdSet /\ CR = CRefs
     /\ \A a \in Recs : PW(a) \in Nat /\ PW(a) >= 1
  BY DEF LayoutWordConsts
<1>1 CASE k \in {1, 2}
  <2>1 FreeRow(r) BY <1>0, <1>1 DEF EntryRow, Row, FreeRow
  <2>2 ItAt(k) = ItAt(n) /\ WdAt(k) = WdAt(n) /\ DnAt(k) = DnAt(n) BY <1>1, Shape DEF ItAt, WdAt, DnAt
  <2> QED BY <1>K, <1>0, <2>1, <2>2, FreeStep
<1>2 CASE k \in 3 .. RetStart - 1
  <2> DEFINE a == ItemOf(k)
  <2>B a \in 1 .. M /\ EStart(a) <= k /\ k <= ELast(a) BY <1>2, InBlock
  <2>0 ItAt(n) = a BY <1>2, ItBefore
  <2>F WdAt(k) = WdAt(n) /\ DnAt(k) = DnAt(n) /\ ~WdAt(n) /\ ~DnAt(n) BY <1>2, Shape DEF WdAt, DnAt
  <2>N ~IsRetDef(k) /\ ~(k = Writer) /\ ~(k = Done) /\ k # 1 /\ k # 2 /\ IsItemEntry(k)
    BY <1>2, Shape DEF IsRetDef, IsItemEntry
  <2>1 CASE a \notin Recs
    <3>2 ItemWidth(a) = 1 BY <2>1 DEF ItemWidth
    <3>3 k = ELast(a) BY <2>B, <3>2, ELastDef, Shape
    <3>4 ItAt(k) = a + 1 BY <1>2, <3>3, Shape DEF ItAt
    <3>5 r.k = "V" /\ r.job = a /\ ~(a \in Recs) BY <1>0, <2>N, <2>1 DEF EntryRow, Row
    <3>6 a <= M /\ a = ItAt(n) BY <2>B, <2>0
    <3>7 (r.k = "Y") = (ItAt(n) \in Recs) /\ r.k \in {"V", "Y"} /\ r.job = ItAt(n)
      /\ (r.k = "Y" => r.refs # {}) BY <3>5, <3>6
    <3>8 InvOf(Append(s, r), ItAt(n) + 1, WdAt(n), DnAt(n), <<>>)
      BY <1>K, <1>0, <3>6, <3>7, ItemStep
    <3> QED BY <3>8, <3>4, <3>6, <2>F
  <2>9 CASE a \in Recs /\ k = ELast(a)
    <3>2 ItemWidth(a) = PW(a) + 1 /\ PW(a) >= 1 BY <2>9, <1>T DEF ItemWidth
    <3>1 ELast(a) = EStart(a) + ItemWidth(a) - 1 /\ EStart(a) \in Nat BY <2>B, ELastDef, Shape
    <3>3 EStart(a) <= k - 1 BY <2>9, <3>1, <3>2, <1>T
    <3>4 IsOwner(k) BY <1>2, <2>9 DEF IsOwner, IsItemEntry
    <3>5 r.k = "Y" /\ r.job = a /\ r.refs = {DefId(m) : m \in EStart(a) .. k - 1}
      BY <1>0, <2>N, <2>9, <3>4 DEF EntryRow, Row
    <3>6 r.refs # {} BY <3>5, <3>3
    <3>7 a <= M /\ a = ItAt(n) BY <2>B, <2>0
    <3>8 InvOf(Append(s, r), ItAt(n) + 1, WdAt(n), DnAt(n), <<>>)
      BY <1>K, <1>0, <3>5, <3>6, <3>7, <2>9, ItemStep
    <3>10 ItAt(k) = a + 1 BY <1>2, <2>9, Shape DEF ItAt
    <3> QED BY <3>8, <3>10, <3>7, <2>F
  <2>11 CASE a \in Recs /\ k # ELast(a)
    <3>2 ~IsOwner(k) BY <2>11 DEF IsOwner
    <3>3 r.k = "T" BY <1>0, <2>N, <2>11, <3>2 DEF EntryRow, Row
    <3>4 FreeRow(r) BY <3>3 DEF FreeRow
    <3>5 ItAt(k) = a BY <1>2, <2>11, Shape DEF ItAt
    <3> QED BY <1>K, <1>0, <2>0, <3>4, <3>5, <2>F, FreeStep
  <2> QED BY <2>1, <2>9, <2>11
<1>3 CASE k \in RetStart .. Writer - 1
  <2>1 r.k = "T" BY <1>0, <1>3, Shape DEF EntryRow, Row, IsRetDef
  <2>2 ItAt(n) = M + 1 /\ ItAt(k) = M + 1 BY <1>3, Shape, ItEnd
  <2>3 WdAt(k) = WdAt(n) /\ DnAt(k) = DnAt(n) BY <1>3, Shape DEF WdAt, DnAt
  <2> QED BY <1>K, <1>0, <2>1, <2>2, <2>3, FreeStep DEF FreeRow
<1>4 CASE k = Writer /\ Ret # "none"
  <2>1 r.k = "W" /\ r.refs = WR BY <1>0, <1>4, Shape, <1>T DEF EntryRow, Row, IsRetDef
  <2>2 ItAt(n) = M + 1 /\ ItAt(k) = M + 1 BY <1>4, Shape, ItEnd
  <2>3 ~WdAt(n) /\ WdAt(k) /\ DnAt(k) = DnAt(n) BY <1>4, Shape DEF WdAt, DnAt
  <2> QED BY <1>K, <1>0, <1>4, <2>1, <2>2, <2>3, WriterStep
<1>5 CASE k = Done
  <2>0 ~IsRetDef(k) /\ ~(k = Writer /\ Ret # "none") BY <1>5, Shape DEF IsRetDef
  <2>1 r.k = "C" /\ r.refs = CR BY <1>0, <1>5, <2>0, Shape, <1>T DEF EntryRow, Row
  <2>2 ItAt(n) = M + 1 /\ ItAt(k) = M + 1 BY <1>5, Shape, ItEnd
  <2>3 ~DnAt(n) /\ DnAt(k) /\ WdAt(k) = WdAt(n) /\ (Ret # "none" => WdAt(n))
    BY <1>5, Shape DEF WdAt, DnAt
  <2> QED BY <1>K, <1>0, <2>1, <2>2, <2>3, CloseStep
<1> QED BY <1>0, <1>1, <1>2, <1>3, <1>4, <1>5, Shape

LEMMA EmptyOK == ASSUME LayoutWordConsts PROVE PrefixOK(0)
<1>W EW \in Seq(RowT) BY WordType
<1>1 SubSeq(EW, 1, 0) = <<>> BY <1>W
<1>2 ItAt(0) = 1 /\ WdAt(0) = FALSE /\ DnAt(0) = FALSE BY Shape DEF ItAt, WdAt, DnAt
<1>3 ItemsOf(<<>>) = 0 BY DEF ItemsOf
<1>4 ~HasK(<<>>, "W") /\ ~HasK(<<>>, "C") /\ Cert(<<>>) BY DEF HasK, Cert
<1>5 InvOf(<<>>, 1, FALSE, FALSE, <<>>) BY <1>3, <1>4, Shape DEF InvOf
<1> QED BY <1>1, <1>2, <1>5 DEF PrefixOK

THEOREM LayoutWord == ASSUME LayoutWordConsts PROVE WriterConsts /\ \A n \in 0 .. Done : PrefixOK(n)
<1> DEFINE Q(n) == n <= Done => PrefixOK(n)
<1>1 Q(0) BY EmptyOK
<1>2 \A n \in Nat : Q(n) => Q(n + 1)
  <2> SUFFICES ASSUME NEW n \in Nat, Q(n), n + 1 <= Done PROVE PrefixOK(n + 1) OBVIOUS
  <2>1 PrefixOK(n) BY Shape
  <2> QED BY <2>1, EntryStep
<1>3 \A n \in Nat : Q(n)
  <2> HIDE DEF Q
  <2> QED BY <1>1, <1>2, IsaM("(intro natInduct, auto)")
<1> QED BY <1>3, Shape, Consts
=============================================================================
