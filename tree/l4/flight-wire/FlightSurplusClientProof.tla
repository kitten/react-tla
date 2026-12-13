------------------------ MODULE FlightSurplusClientProof ------------------------
\* LLP 0176: a checked TLAPS proof, for every M, Recs, Ret and K that meet
\* SurplusConsts of FlightSurplusNext, that FlightSurplusClient over any
\* dispatched row word that meets WordNext refines Spec of FlightSurplusNext
\* under the live mapping SN. The word is an environment premise: no producer
\* model supplies it here. Checked by the historical TLAPS runner with the
\* prover of the pinned tla-ts.
EXTENDS FlightSurplusClient, TLAPS

\* SurplusConsts of FlightSurplusNext, as a theorem hypothesis.
ClientConsts ==
  M \in Nat /\ Recs \subseteq 1 .. M /\ Ret \in {"none", "plain", "ref", "text"} /\ K \in Nat /\ RefHasDefs \in BOOLEAN

RowT == [id : Nat, k : STRING, refs : SUBSET Nat, job : Nat, u : Nat]
QCellT == [st : {"pending", "resolved", "init"}, row : RowT, lis : BOOLEAN, by : STRING,
           rd : SUBSET Nat, obj : Nat, wr : Nat]
QSiteT == [cell : Int, early : BOOLEAN, during : BOOLEAN, wc : Int, fin : BOOLEAN, obj : Nat]

HasK(s, kind) == \E i \in 1 .. Len(s) : s[i].k = kind
\* The writer references that C does not name are read as the return
\* definitions for a record with definitions, or the text chunk for text.
WRefsOKIn(s, r) ==
  \A i \in 1 .. Len(s) : s[i].k = "W" => ((s[i].refs \ r.refs # {}) <=> (Ret = "text" \/ (Ret = "ref" /\ RefHasDefs)))

RowOKIn(s, r) ==
  /\ r.k \in {"none", "undef", "V", "Y", "C"}
  /\ r.k \in {"V", "Y"} =>
       r.job \in 1 .. M /\ (r.k = "Y") = (r.job \in Recs) /\ (r.k = "Y" => r.refs # {})
  /\ r.k = "C" => (r.refs # {}) = (Ret # "none") /\ WRefsOKIn(s, r) /\ HasK(s, "C")

TypeC ==
  /\ drows \in Seq(RowT) /\ qbuf \in Seq(QCellT) /\ qsites \in Seq(QSiteT)
  /\ qwi \in Nat /\ qcr \in Nat /\ qobjs \in Nat /\ qwobj \in Nat /\ qwake \in Int
  /\ qlatch \in BOOLEAN /\ qbump \in BOOLEAN /\ qroot \in BOOLEAN /\ qbad \in BOOLEAN
  /\ qwst \in {"none", "resolved", "init"} /\ qwrefs \subseteq Nat /\ qdefs \subseteq Nat
ShapeC ==
  /\ qcr <= Len(qbuf)
  /\ \A j \in 1 .. Len(qsites) : qsites[j].cell \in -1 .. Len(qbuf) - 1
WordC ==
  /\ qlatch <=> HasK(drows, "C")
  /\ (qwst = "none") <=> ~HasK(drows, "W")
  /\ qwst = "init" => HasK(drows, "C")
  /\ Ret = "none" => ~HasK(drows, "W")
  /\ HasK(drows, "C") /\ Ret # "none" => HasK(drows, "W")
  /\ \A i \in 1 .. Len(drows) : drows[i].k = "W" => drows[i].refs = qwrefs
CellsC == \A i \in 1 .. Len(qbuf) : RowOKIn(drows, qbuf[i].row)
EffWC == qwi + (IF qbump THEN 1 ELSE 0)
FreshC ==
  /\ qwake = -1 => ~qbump
  /\ EffWC <= Len(qbuf)
  /\ \A i \in 1 .. Len(qbuf) : qbuf[i].st = "pending" => qbuf[i].rd = {}
  /\ \A i \in 1 .. Len(qbuf) : i > EffWC => qbuf[i].st = "pending"
ClientInv == TypeC /\ ShapeC /\ WordC /\ CellsC /\ FreshC

SCell(x) == [st |-> x.st, pay |-> Pay(x.row), lis |-> x.lis, by |-> x.by, rd |-> Rd(x),
             obj |-> x.obj, wr |-> x.wr]
SBufOf(b) == [i \in 1 .. Len(b) |-> SCell(b[i])]

LEMMA SBufDef == SBuf = SBufOf(qbuf) /\ SBuf' = SBufOf(qbuf')
<1>1 SBuf = SBufOf(qbuf) BY DEF SBuf, SBufOf, SCell
<1>2 SBuf' = SBufOf(qbuf') BY DEF SBuf, SBufOf, SCell
<1> QED BY <1>1, <1>2

SCellT == {SCell(x) : x \in QCellT}

LEMMA SBufType == ASSUME NEW b \in Seq(QCellT) PROVE SBufOf(b) \in Seq(SCellT)
<1>1 SBufOf(b) \in [1 .. Len(b) -> SCellT] BY DEF SBufOf, SCellT
<1> QED BY <1>1

LEMMA SBufAppend == ASSUME NEW b \in Seq(QCellT), NEW x \in QCellT
  PROVE SBufOf(Append(b, x)) = Append(SBufOf(b), SCell(x))
<1>1 SBufOf(b) \in Seq(SCellT) /\ SCell(x) \in SCellT BY SBufType DEF SCellT
<1>2 Append(b, x) \in Seq(QCellT) OBVIOUS
<1>3 DOMAIN SBufOf(Append(b, x)) = 1 .. Len(b) + 1 BY <1>2 DEF SBufOf
<1>4 DOMAIN Append(SBufOf(b), SCell(x)) = 1 .. Len(b) + 1 /\ Len(SBufOf(b)) = Len(b)
  BY <1>1 DEF SBufOf
<1>5 \A i \in 1 .. Len(b) + 1 : SBufOf(Append(b, x))[i] = Append(SBufOf(b), SCell(x))[i]
  BY <1>1, <1>4 DEF SBufOf
<1>6 /\ SBufOf(Append(b, x)) \in [1 .. Len(b) + 1 -> SCellT]
     /\ Append(SBufOf(b), SCell(x)) \in [1 .. Len(b) + 1 -> SCellT]
  BY <1>1, <1>2, <1>4 DEF SBufOf, SCellT
<1> QED BY <1>5, <1>6

LEMMA SBufExcept == ASSUME NEW b \in Seq(QCellT), NEW i \in 1 .. Len(b), NEW x
  PROVE SBufOf([b EXCEPT ![i] = x]) = [SBufOf(b) EXCEPT ![i] = SCell(x)]
  BY DEF SBufOf

ItemsOf(s) == Len(SelectSeq(s, IsItemRow))

LEMMA SRowsDef == SRows = ItemsOf(drows) /\ SRows' = ItemsOf(drows')
<1>1 SRows = ItemsOf(drows) BY DEF SRows, ItemsOf
<1>2 SRows' = ItemsOf(drows') BY DEF SRows, ItemsOf
<1> QED BY <1>1, <1>2

LEMMA ItemsAppend == ASSUME NEW s \in Seq(RowT), NEW r \in RowT
  PROVE ItemsOf(Append(s, r)) = ItemsOf(s) + (IF IsItemRow(r) THEN 1 ELSE 0)
<1>1 SelectSeq(Append(s, r), IsItemRow) =
       IF IsItemRow(r) THEN Append(SelectSeq(s, IsItemRow), r) ELSE SelectSeq(s, IsItemRow)
  OBVIOUS
<1>2 SelectSeq(s, IsItemRow) \in Seq(RowT) OBVIOUS
<1> QED BY <1>1, <1>2 DEF ItemsOf, IsItemRow

(* The word premise on the dispatched rows (LLP 0176 B1): the row r that a
   dispatch appends to drows. Item rows come in order while open, one
   writer row before C when there is a writer, and C once after M items.
   Other rows are free. Input waits for Idle (P4).
   @ref LLP 0176#b1 *)
WordNext(r) ==
  /\ r.k \in {"V", "Y"} =>
       /\ ~HasK(drows, "C") /\ SRows < M /\ r.job = SRows + 1
       /\ (r.k = "Y") = (r.job \in Recs) /\ (r.k = "Y" => r.refs # {})
  /\ r.k = "W" => Ret # "none" /\ ~HasK(drows, "W") /\ ~HasK(drows, "C")
  /\ r.k = "C" =>
       /\ ~HasK(drows, "C") /\ SRows = M /\ (Ret # "none" => HasK(drows, "W"))
       /\ (r.refs # {}) = (Ret # "none") /\ WRefsOKIn(drows, r)

Input == Idle /\ \E r \in RowT : WordNext(r) /\ drows' = Append(drows, r) /\ DispatchStep
CInit == drows = <<>> /\ QInit
CNext == Input \/ (ClientNext /\ UNCHANGED drows)
cvars == <<drows, qvars>>
CSpec == CInit /\ [][CNext]_cvars

THEOREM InitR == ASSUME ClientConsts, CInit PROVE ClientInv /\ SN!Init
<1>1 ClientInv BY DEF CInit, QInit, ClientInv, TypeC, ShapeC, WordC, CellsC, FreshC, EffWC, HasK
<1>2 SN!Init BY DEF CInit, QInit, SN!Init, SBuf, SRows, SUSt
<1> QED BY <1>1, <1>2

THEOREM EndWakeR == ASSUME ClientConsts, ClientInv, QEndWake, UNCHANGED drows
  PROVE ClientInv' /\ SN!EndWake
<1>1 ClientInv' BY DEF QEndWake, ClientInv, TypeC, ShapeC, WordC, CellsC, FreshC, EffWC
<1>2 SBuf' = SBuf BY DEF QEndWake, SBuf
<1>2a SRows' = SRows BY SRowsDef
<1>2b SUSt' = SUSt BY DEF QEndWake, SUSt
<1>3 SN!EndWake BY <1>2, <1>2a, <1>2b DEF QEndWake, SN!EndWake
<1> QED BY <1>1, <1>3

LEMMA SBufLen == ASSUME NEW b \in Seq(QCellT)
  PROVE Len(SBufOf(b)) = Len(b) /\ \A i \in 1 .. Len(b) : SBufOf(b)[i] = SCell(b[i])
<1>1 SBufOf(b) \in Seq(SCellT) BY SBufType
<1> QED BY <1>1 DEF SBufOf

THEOREM CallR == ASSUME ClientConsts, ClientInv, QCall, UNCHANGED drows
  PROVE ClientInv' /\ SN!Call
<1>T TypeC /\ ShapeC /\ WordC /\ CellsC /\ FreshC BY DEF ClientInv
<1>0 /\ SBuf = SBufOf(qbuf) /\ SBuf' = SBufOf(qbuf') /\ Len(SBuf) = Len(qbuf)
     /\ SRows' = SRows /\ SUSt' = SUSt
  BY <1>T, SBufDef, SRowsDef, SBufLen DEF QCall, SUSt, TypeC
<1>R /\ SN!ProgramRuns /\ Len(qsites) < K
     /\ Site(-1, qobjs + 1) = SN!Site(-1, qobjs + 1) /\ Site(qcr, 0) = SN!Site(qcr, 0)
  BY <1>0 DEF QCall, ProgramRuns, SN!ProgramRuns, Site, SN!Site, Finished, SN!Finished
<1>1 Pending("early") \in QCellT BY DEF Pending, QCellT, NoRow, RowT
<1>2 SCell(Pending("early")) = [st |-> "pending", pay |-> SN!None, lis |-> FALSE, by |-> "early",
                                 rd |-> {}, obj |-> 0, wr |-> 0]
  BY DEF SCell, Pending, Pay, Rd, NoRow, SN!None
<1>S Site(-1, qobjs + 1) \in QSiteT /\ Site(qcr, 0) \in QSiteT
  <2>1 qlatch \in BOOLEAN /\ qwake \in Int /\ qobjs \in Nat /\ qcr \in Nat /\ Finished \in BOOLEAN
    BY <1>T DEF TypeC, Finished
  <2> QED BY <2>1 DEF Site, QSiteT
<1>3 CASE qcr = Len(qbuf) /\ qlatch
  <2>1 /\ qbuf' = qbuf /\ qcr' = qcr /\ qsites' = Append(qsites, Site(-1, qobjs + 1))
       /\ qobjs' = qobjs + 1
       /\ UNCHANGED <<qwi, qlatch, qwake, qbump, qdefs, qwst, qwrefs, qroot, qbad, qwobj>>
    BY <1>3 DEF QCall
  <2>2 ClientInv'
    <3>1 TypeC' BY <1>T, <1>S, <2>1 DEF TypeC
    <3>2 ShapeC'
      <4>1 \A j \in 1 .. Len(qsites') : qsites'[j].cell \in -1 .. Len(qbuf) - 1
        BY <1>T, <1>S, <2>1 DEF ShapeC, TypeC, Site
      <4> QED BY <4>1, <1>T, <2>1 DEF ShapeC
    <3>3 WordC' /\ CellsC' /\ FreshC' BY <1>T, <2>1 DEF WordC, CellsC, FreshC, EffWC
    <3> QED BY <3>1, <3>2, <3>3 DEF ClientInv
  <2>3 SN!Call BY <1>0, <1>R, <1>3, <2>1 DEF SN!Call
  <2> QED BY <2>2, <2>3
<1>4 CASE qcr = Len(qbuf) /\ ~qlatch
  <2>1 /\ qbuf' = Append(qbuf, Pending("early")) /\ qcr' = qcr + 1
       /\ qsites' = Append(qsites, Site(qcr, 0)) /\ qobjs' = qobjs
       /\ UNCHANGED <<qwi, qlatch, qwake, qbump, qdefs, qwst, qwrefs, qroot, qbad, qwobj>>
    BY <1>4 DEF QCall
  <2>2 SBuf' = Append(SBuf, SCell(Pending("early"))) BY <1>T, <1>0, <1>1, <2>1, SBufAppend DEF TypeC
  <2>3 ClientInv'
    <3>1 qbuf' \in Seq(QCellT) /\ Len(qbuf') = Len(qbuf) + 1 BY <1>T, <1>1, <2>1 DEF TypeC
    <3>2 RowOKIn(drows, NoRow) BY DEF RowOKIn, NoRow
    <3>3 CellsC' BY <1>T, <3>1, <3>2, <2>1 DEF CellsC, Pending, TypeC
    <3>4 TypeC' BY <1>T, <1>S, <2>1, <3>1 DEF TypeC
    <3>5 ShapeC'
      <4>1 \A j \in 1 .. Len(qsites') : qsites'[j].cell \in -1 .. Len(qbuf') - 1
        BY <1>T, <1>S, <2>1, <3>1 DEF ShapeC, TypeC, Site
      <4> QED BY <4>1, <1>T, <1>4, <2>1, <3>1 DEF ShapeC, TypeC
    <3>6 WordC' BY <1>T, <2>1 DEF WordC
    <3>7 FreshC'
      <4>1 /\ Pending("early").st = "pending" /\ Pending("early").rd = {}
           /\ qbuf'[Len(qbuf) + 1] = Pending("early")
           /\ \A i \in 1 .. Len(qbuf) : qbuf'[i] = qbuf[i]
        BY <1>T, <2>1 DEF Pending, TypeC
      <4> QED BY <1>T, <2>1, <3>1, <4>1 DEF FreshC, EffWC, TypeC
    <3> QED BY <3>3, <3>4, <3>5, <3>6, <3>7 DEF ClientInv
  <2>4 SN!Call BY <1>0, <1>R, <1>2, <1>4, <2>1, <2>2 DEF SN!Call
  <2> QED BY <2>3, <2>4
<1>5 CASE qcr # Len(qbuf)
  <2>1 /\ qbuf' = qbuf /\ qcr' = qcr + 1 /\ qsites' = Append(qsites, Site(qcr, 0)) /\ qobjs' = qobjs
       /\ UNCHANGED <<qwi, qlatch, qwake, qbump, qdefs, qwst, qwrefs, qroot, qbad, qwobj>>
       /\ qcr < Len(qbuf)
    BY <1>5, <1>T DEF QCall, ShapeC
  <2>2 ClientInv'
    <3>1 TypeC' BY <1>T, <1>S, <2>1 DEF TypeC
    <3>2 ShapeC'
      <4>1 \A j \in 1 .. Len(qsites') : qsites'[j].cell \in -1 .. Len(qbuf) - 1
        BY <1>T, <1>S, <2>1 DEF ShapeC, TypeC, Site
      <4> QED BY <4>1, <1>T, <2>1 DEF ShapeC, TypeC
    <3>3 WordC' /\ CellsC' /\ FreshC' BY <1>T, <2>1 DEF WordC, CellsC, FreshC, EffWC
    <3> QED BY <3>1, <3>2, <3>3 DEF ClientInv
  <2>3 SN!Call BY <1>0, <1>R, <1>5, <2>1 DEF SN!Call
  <2> QED BY <2>2, <2>3
<1> QED BY <1>3, <1>4, <1>5

\* The client write of row r at qwi maps to the write of Pay(r) at wi.
LEMMA FillR == ASSUME ClientConsts, ClientInv, NEW r \in RowT, NEW by \in STRING,
    (r.k = "V") = SN!IsText(Pay(r)),
    Rd([row |-> r, rd |-> RdOf(r)]) = SN!Reads(Pay(r)),
    NewObjs(r) = SN!NewObjs(Pay(r)),
    Parse(r) => SN!InitU(Pay(r)),
    qwake = -1,
    Fill(qwi, r, by)
  PROVE /\ SN!Fill(qwi, Pay(r), by)
        /\ qbuf' \in Seq(QCellT)
        /\ Len(qbuf') = IF qwi < Len(qbuf) THEN Len(qbuf) ELSE Len(qbuf) + 1
        /\ qbuf'[qwi + 1].row = r /\ qbuf'[qwi + 1].st # "pending"
        /\ qwake' = -1 \/ qwake' = qwi
        /\ \A i \in 1 .. Len(qbuf) : i # qwi + 1 => qbuf'[i] = qbuf[i]
        /\ qobjs' \in Nat /\ qwake' \in Int /\ qwst' \in {"none", "resolved", "init"} /\ qwobj' \in Nat
        /\ qbad' \in BOOLEAN
<1>T TypeC /\ FreshC BY DEF ClientInv
<1>0 /\ SBuf = SBufOf(qbuf) /\ SBuf' = SBufOf(qbuf') /\ Len(SBuf) = Len(qbuf)
     /\ \A i \in 1 .. Len(qbuf) : SBuf[i] = SCell(qbuf[i])
  BY <1>T, SBufDef, SBufLen DEF TypeC
<1>W ~qbump /\ qwi <= Len(qbuf) BY <1>T DEF FreshC, EffWC, TypeC
<1> DEFINE c == qwi
           old == IF c < Len(qbuf) THEN qbuf[c + 1] ELSE Pending(by)
           w == [old EXCEPT !.row = r, !.wr = @ + 1, !.st = "resolved"]
           eager == old.lis \/ r.k = "V"
           new == IF eager THEN InitCell(w) ELSE w
           sold == IF c < Len(SBuf) THEN SBuf[c + 1]
                   ELSE [st |-> "pending", pay |-> SN!None, lis |-> FALSE, by |-> by,
                         rd |-> {}, obj |-> 0, wr |-> 0]
           sw == [sold EXCEPT !.pay = Pay(r), !.wr = @ + 1, !.st = "resolved"]
           seager == sold.lis \/ SN!IsText(Pay(r))
           snew == IF seager
                   THEN [sw EXCEPT !.st = "init", !.rd = SN!Reads(sw.pay), !.obj = qobjs + 1]
                   ELSE sw
<1>1 old \in QCellT /\ c \in Nat /\ old.st = "pending" /\ old.rd = {}
  <2>1 Pending(by) \in QCellT BY DEF Pending, QCellT, NoRow, RowT
  <2>2 CASE c < Len(qbuf)
    <3>1 c + 1 \in 1 .. Len(qbuf) /\ c + 1 > EffWC BY <1>T, <1>W, <2>2 DEF TypeC, EffWC
    <3> QED BY <1>T, <3>1, <2>2 DEF TypeC, FreshC
  <2>3 CASE ~(c < Len(qbuf)) BY <1>T, <2>1, <2>3 DEF TypeC, Pending
  <2> QED BY <2>2, <2>3
<1>2 SCell(old) = sold
  <2>1 CASE c < Len(qbuf) BY <1>0, <1>T, <2>1 DEF TypeC
  <2>2 CASE ~(c < Len(qbuf)) BY <1>0, <2>2 DEF SCell, Pending, Pay, Rd, NoRow, SN!None
  <2> QED BY <2>1, <2>2
<1>3 w \in QCellT /\ SCell(w) = sw /\ (eager = seager)
  <2>1 w \in QCellT /\ w.rd = {} /\ w.row = r /\ w.lis = old.lis BY <1>1 DEF QCellT
  <2>2 Rd(w) = {} /\ Rd(old) = {} BY <2>1, <1>1 DEF Rd
  <2>3 sold.lis = old.lis /\ sold.rd = {} BY <1>2, <2>2 DEF SCell
  <2>4 SCell(w) = sw BY <1>1, <1>2, <2>1, <2>2, <2>3 DEF SCell, QCellT
  <2> QED BY <2>1, <2>3, <2>4
<1>4 new \in QCellT /\ SCell(new) = snew
  <2>1 InitCell(w) \in QCellT BY <1>3, <1>T DEF InitCell, RdOf, QCellT, RowT, TypeC
  <2>2 SCell(InitCell(w)) = [sw EXCEPT !.st = "init", !.rd = SN!Reads(sw.pay), !.obj = qobjs + 1]
    <3>1 Rd(InitCell(w)) = Rd([row |-> r, rd |-> RdOf(r)]) BY <1>3 DEF InitCell, Rd, QCellT
    <3> QED BY <1>3, <3>1 DEF SCell, InitCell, QCellT
  <2> QED BY <1>3, <2>1, <2>2
<1>5 /\ qbuf' = IF c < Len(qbuf) THEN [qbuf EXCEPT ![c + 1] = new] ELSE Append(qbuf, new)
     /\ qobjs' = IF eager THEN qobjs + NewObjs(r) ELSE qobjs
     /\ IF eager THEN Parse(r) ELSE UNCHANGED <<qwst, qbad, qwobj>>
     /\ qwake' = IF old.lis THEN c ELSE -1
  BY DEF Fill
<1>6 SBuf' = IF c < Len(SBuf) THEN [SBuf EXCEPT ![c + 1] = snew] ELSE Append(SBuf, snew)
  <2>1 CASE c < Len(qbuf) BY <1>0, <1>4, <1>5, <1>T, <2>1, SBufExcept DEF TypeC
  <2>2 CASE ~(c < Len(qbuf)) BY <1>0, <1>4, <1>5, <1>T, <2>2, SBufAppend DEF TypeC
  <2> QED BY <2>1, <2>2
<1>7 SN!Fill(qwi, Pay(r), by)
  <2>2 seager => SN!InitU(Pay(r)) BY <1>3, <1>5
  <2>3 ~seager => SUSt' = SUSt /\ qwobj' = qwobj BY <1>3, <1>5 DEF SUSt
  <2>4 qobjs' = IF seager THEN qobjs + SN!NewObjs(Pay(r)) ELSE qobjs BY <1>3, <1>5
  <2>5 qwake' = IF sold.lis THEN c ELSE -1 BY <1>3, <1>5, <1>2 DEF SCell
  <2> QED BY <1>6, <2>2, <2>3, <2>4, <2>5 DEF SN!Fill, SN!Inited
<1>8 /\ qbuf' \in Seq(QCellT)
     /\ Len(qbuf') = IF qwi < Len(qbuf) THEN Len(qbuf) ELSE Len(qbuf) + 1
     /\ qbuf'[qwi + 1] = new /\ new.row = r
     /\ \A i \in 1 .. Len(qbuf) : i # qwi + 1 => qbuf'[i] = qbuf[i]
  <2>0 qbuf \in Seq(QCellT) BY <1>T DEF TypeC
  <2>1 new.row = r
    <3>1 w.row = r BY <1>1 DEF QCellT
    <3>2 InitCell(w).row = r BY <3>1, <1>3 DEF InitCell, QCellT
    <3> QED BY <3>1, <3>2
  <2>2 CASE c < Len(qbuf)
    <3>1 qbuf' = [qbuf EXCEPT ![c + 1] = new] BY <2>2, <1>5
    <3>2 c + 1 \in 1 .. Len(qbuf) BY <2>0, <2>2, <1>1
    <3> QED BY <2>0, <2>1, <2>2, <3>1, <3>2, <1>4
  <2>3 CASE ~(c < Len(qbuf))
    <3>1 c = Len(qbuf) BY <2>3, <1>W, <1>1
    <3>2 qbuf' = Append(qbuf, new) BY <2>3, <1>5
    <3> QED BY <2>0, <2>1, <2>3, <3>1, <3>2, <1>4
  <2> QED BY <2>1, <2>2, <2>3
<1>9 /\ qobjs' \in Nat /\ qwake' \in Int /\ qwst' \in {"none", "resolved", "init"} /\ qwobj' \in Nat
     /\ qbad' \in BOOLEAN
  <2>1 NewObjs(r) \in {1, 2} BY DEF NewObjs
  <2> QED BY <1>T, <1>5, <2>1 DEF TypeC, Parse
<1>10 new.st # "pending" BY <1>3, <1>1 DEF InitCell, QCellT
<1>11 qwake' = -1 \/ qwake' = qwi BY <1>5
<1> QED BY <1>7, <1>8, <1>9, <1>10, <1>11

LEMMA FreshAfter == ASSUME ClientInv, qbuf' \in Seq(QCellT), Len(qbuf') >= Len(qbuf),
    qwi \in Nat, qwi < Len(qbuf'), qbuf'[qwi + 1].st # "pending",
    \A i \in 1 .. Len(qbuf) : i # qwi + 1 => qbuf'[i] = qbuf[i],
    Len(qbuf') <= Len(qbuf) \/ (Len(qbuf') = Len(qbuf) + 1 /\ qwi = Len(qbuf)),
    qwi + (IF qbump THEN 1 ELSE 0) = qwi, qwi' + (IF qbump' THEN 1 ELSE 0) = qwi + 1,
    qwake' = -1 => ~qbump'
  PROVE FreshC'
<1>T TypeC /\ FreshC BY DEF ClientInv
<1>1 EffWC' <= Len(qbuf') BY DEF EffWC
<1>2 \A i \in 1 .. Len(qbuf') : qbuf'[i].st = "pending" => qbuf'[i].rd = {}
  <2> SUFFICES ASSUME NEW i \in 1 .. Len(qbuf'), qbuf'[i].st = "pending" PROVE qbuf'[i].rd = {}
    OBVIOUS
  <2>1 i # qwi + 1 OBVIOUS
  <2>2 i \in 1 .. Len(qbuf) BY <2>1, <1>T DEF TypeC
  <2>3 qbuf'[i] = qbuf[i] BY <2>1, <2>2
  <2> QED BY <2>2, <2>3, <1>T DEF FreshC
<1>3 \A i \in 1 .. Len(qbuf') : i > EffWC' => qbuf'[i].st = "pending"
  <2> SUFFICES ASSUME NEW i \in 1 .. Len(qbuf'), i > EffWC' PROVE qbuf'[i].st = "pending"
    OBVIOUS
  <2>1 i > qwi + 1 BY DEF EffWC
  <2>2 i \in 1 .. Len(qbuf) BY <2>1, <1>T DEF TypeC
  <2>3 qbuf'[i] = qbuf[i] BY <2>1, <2>2
  <2>4 i > EffWC BY <2>1 DEF EffWC
  <2> QED BY <2>2, <2>3, <2>4, <1>T DEF FreshC
<1> QED BY <1>1, <1>2, <1>3 DEF FreshC

THEOREM LoopR == ASSUME ClientConsts, ClientInv, QLoop, UNCHANGED drows
  PROVE ClientInv' /\ SN!Loop
<1>T TypeC /\ ShapeC /\ WordC /\ CellsC /\ FreshC BY DEF ClientInv
<1>G /\ qlatch /\ qwake = -1 /\ qwi < Len(qbuf) /\ qwi' = qwi + 1 /\ qbump' = FALSE
     /\ Fill(qwi, UndefRow, "loop")
     /\ UNCHANGED <<qcr, qlatch, qsites, qdefs, qwrefs, qroot>>
  BY DEF QLoop
<1>1 /\ UndefRow \in RowT /\ UndefRow.k = "undef"
     /\ (UndefRow.k = "V") = SN!IsText(Pay(UndefRow))
     /\ Rd([row |-> UndefRow, rd |-> RdOf(UndefRow)]) = SN!Reads(Pay(UndefRow))
     /\ Pay(UndefRow) = SN!Undef
  BY DEF UndefRow, RowT, Pay, Rd, RdOf, SN!IsText, SN!Reads, SN!Undef
<1>2 NewObjs(UndefRow) = SN!NewObjs(Pay(UndefRow))
  BY <1>1 DEF NewObjs, WObj, UndefRow, SN!NewObjs, SN!ReadsU, SN!Reads, SN!Undef, SN!UChunk
<1>3 Parse(UndefRow) => SN!InitU(Pay(UndefRow)) /\ qwst' = qwst /\ qwobj' = qwobj
  BY <1>1 DEF Parse, WObj, UndefRow, SN!InitU, SN!ReadsU, SN!Reads, SN!Undef, SN!UChunk, SUSt
<1>4 /\ SN!Fill(qwi, Pay(UndefRow), "loop")
     /\ qbuf' \in Seq(QCellT)
     /\ Len(qbuf') = IF qwi < Len(qbuf) THEN Len(qbuf) ELSE Len(qbuf) + 1
     /\ qbuf'[qwi + 1].row = UndefRow /\ qbuf'[qwi + 1].st # "pending"
     /\ qwake' = -1 \/ qwake' = qwi
     /\ \A i \in 1 .. Len(qbuf) : i # qwi + 1 => qbuf'[i] = qbuf[i]
     /\ qobjs' \in Nat /\ qwake' \in Int /\ qwst' \in {"none", "resolved", "init"} /\ qwobj' \in Nat
     /\ qbad' \in BOOLEAN
  BY <1>G, <1>1, <1>2, <1>3, FillR
<1>5 qwst' = qwst /\ qwobj' = qwobj BY <1>3, <1>G DEF Fill
<1>6 SN!Loop
  <2>1 SBuf' = SBufOf(qbuf') /\ SBuf = SBufOf(qbuf) /\ Len(SBuf) = Len(qbuf)
    BY <1>T, SBufDef, SBufLen DEF TypeC
  <2>2 SRows' = SRows /\ SUSt' = SUSt BY <1>5, SRowsDef DEF SUSt
  <2> QED BY <1>G, <1>1, <1>4, <2>1, <2>2 DEF SN!Loop
<1>7 ClientInv'
  <2>1 TypeC' BY <1>T, <1>G, <1>4 DEF TypeC
  <2>2 ShapeC' BY <1>T, <1>G, <1>4 DEF ShapeC, TypeC
  <2>3 WordC' BY <1>T, <1>G, <1>5 DEF WordC
  <2>4 CellsC'
    <3>1 RowOKIn(drows, UndefRow) BY <1>1 DEF RowOKIn
    <3> QED BY <1>T, <1>G, <1>4, <3>1 DEF CellsC, TypeC
  <2>5 FreshC'
    <3>1 qbump = FALSE BY <1>T, <1>G DEF FreshC, TypeC
    <3> QED BY <1>T, <1>G, <1>4, <3>1, FreshAfter DEF TypeC
  <2> QED BY <2>1, <2>2, <2>3, <2>4, <2>5 DEF ClientInv
<1> QED BY <1>6, <1>7

\* The facts of a row that the client writes or initializes, given the
\* state of the writer chunk.
CFacts(r) ==
  r.k = "C" =>
    /\ (r.refs # {}) = (Ret # "none")
    /\ Ret # "none" => qwst # "none" /\ ((qwrefs \ r.refs # {}) = (Ret = "text" \/ (Ret = "ref" /\ RefHasDefs)))
RowShape(r) ==
  /\ r.k \in {"none", "undef", "V", "Y", "C"}
  /\ r.k \in {"V", "Y"} =>
       r.job \in 1 .. M /\ (r.k = "Y") = (r.job \in Recs) /\ (r.k = "Y" => r.refs # {})

LEMMA RowFacts == ASSUME ClientConsts, TypeC, NEW r \in RowT, RowShape(r), CFacts(r)
  PROVE /\ (r.k = "V") = SN!IsText(Pay(r))
        /\ Rd([row |-> r, rd |-> RdOf(r)]) = SN!Reads(Pay(r))
        /\ NewObjs(r) = SN!NewObjs(Pay(r))
        /\ Parse(r) => SN!InitU(Pay(r))
<1>1 CASE r.k \in {"none", "undef"}
  <2>1 /\ Pay(r) \in {SN!None, SN!Undef} /\ ~SN!ReadsU(Pay(r)) /\ SN!Reads(Pay(r)) = {}
       /\ ~SN!IsText(Pay(r))
    BY <1>1 DEF Pay, SN!None, SN!Undef, SN!ReadsU, SN!Reads, SN!IsText
  <2>2 (r.k = "V") = SN!IsText(Pay(r)) BY <1>1 DEF SN!IsText, Pay, SN!None, SN!Undef
  <2>3 Rd([row |-> r, rd |-> RdOf(r)]) = SN!Reads(Pay(r)) BY <1>1, <2>1 DEF Rd, RdOf
  <2>4 NewObjs(r) = SN!NewObjs(Pay(r)) BY <1>1, <2>1 DEF NewObjs, WObj, SN!NewObjs
  <2>5 Parse(r) => SN!InitU(Pay(r)) BY <1>1, <2>1 DEF Parse, SN!InitU, SUSt, WObj
  <2> QED BY <2>2, <2>3, <2>4, <2>5
<1>2 CASE r.k \in {"V", "Y"}
  <2>1 Pay(r) = SN!Item(r.job) /\ ~SN!ReadsU(Pay(r))
       /\ SN!Reads(Pay(r)) = (IF r.job \in Recs THEN {<<"def", r.job>>} ELSE {})
       /\ SN!IsText(Pay(r)) = (r.job \notin Recs)
    BY <1>2 DEF Pay, SN!Item, SN!ReadsU, SN!Reads, SN!IsText, SN!UChunk
  <2>2 Rd([row |-> r, rd |-> RdOf(r)]) = SN!Reads(Pay(r)) BY <1>2, <2>1 DEF Rd, RdOf, RowShape
  <2> QED BY <1>2, <2>1, <2>2 DEF RowShape, NewObjs, WObj, SN!NewObjs, Parse, SN!InitU, SUSt
<1>3 CASE r.k = "C"
  <2>1 Pay(r) = SN!Term /\ ~SN!IsText(Pay(r)) /\ SN!ReadsU(Pay(r)) = (Ret # "none")
    BY <1>3, ClientConsts DEF Pay, SN!Term, SN!IsText, SN!ReadsU, SN!Reads, SN!UChunk, ClientConsts
  <2>2 Rd([row |-> r, rd |-> RdOf(r)]) = SN!Reads(Pay(r))
    <3>1 CASE Ret = "none" BY <1>3, <2>1, <3>1 DEF Rd, RdOf, CFacts, SN!Reads, SN!Term
    <3>2 CASE Ret = "plain" BY <1>3, <2>1, <3>2 DEF Rd, RdOf, CFacts, SN!Reads, SN!Term, SN!UChunk
    <3>3 CASE Ret = "text"
      <4>1 r.refs # {} /\ qwrefs \ r.refs # {} BY <1>3, <3>3 DEF CFacts
      <4>2 RdOf(r) = r.refs \cup qwrefs BY <1>3, <4>1 DEF RdOf
      <4>3 r.refs \cap RdOf(r) # {} /\ RdOf(r) \ r.refs # {} BY <4>1, <4>2
      <4>4 Rd([row |-> r, rd |-> RdOf(r)]) = {<<"U", 0>>} \cup {<<"tdef", 0>>} BY <1>3, <3>3, <4>3 DEF Rd
      <4>5 SN!Reads(Pay(r)) = {<<"U", 0>>, <<"tdef", 0>>} BY <2>1, <3>3 DEF SN!Reads, SN!Term, SN!UChunk
      <4> QED BY <4>4, <4>5
    <3>4 CASE Ret = "ref" /\ RefHasDefs
      <4>1 r.refs # {} /\ qwrefs \ r.refs # {} BY <1>3, <3>4 DEF CFacts
      <4>2 RdOf(r) = r.refs \cup qwrefs BY <1>3, <4>1 DEF RdOf
      <4>3 r.refs \cap RdOf(r) # {} /\ RdOf(r) \ r.refs # {} BY <4>1, <4>2
      <4>4 Rd([row |-> r, rd |-> RdOf(r)]) = {<<"U", 0>>} \cup {<<"rdef", 0>>} BY <1>3, <3>4, <4>3 DEF Rd
      <4>5 SN!Reads(Pay(r)) = {<<"U", 0>>, <<"rdef", 0>>} BY <2>1, <3>4 DEF SN!Reads, SN!Term, SN!UChunk
      <4> QED BY <4>4, <4>5
    <3>5 CASE Ret = "ref" /\ ~RefHasDefs
      BY <1>3, <2>1, <3>5 DEF Rd, RdOf, CFacts, SN!Reads, SN!Term, SN!UChunk
    <3> QED BY <3>1, <3>2, <3>3, <3>4, <3>5 DEF ClientConsts
  <2>3 NewObjs(r) = SN!NewObjs(Pay(r))
    BY <1>3, <2>1 DEF CFacts, NewObjs, WObj, SN!NewObjs, SN!MakesObj, SUSt
  <2>4 Parse(r) => SN!InitU(Pay(r))
    <3>1 CASE Ret = "none" BY <1>3, <2>1, <3>1 DEF CFacts, Parse, WObj, SN!InitU, SN!MakesObj, SUSt
    <3>2 CASE Ret # "none"
      BY <1>3, <2>1, <3>2 DEF CFacts, Parse, WObj, SN!InitU, SN!MakesObj, SUSt, TypeC
    <3> QED BY <3>1, <3>2
  <2>5 (r.k = "V") = SN!IsText(Pay(r)) BY <1>3 DEF SN!IsText, Pay, SN!Term
  <2> QED BY <2>5, <2>2, <2>3, <2>4
<1> QED BY <1>1, <1>2, <1>3 DEF RowShape

LEMMA WriterRefs == ASSUME TypeC, WordC, NEW r, HasK(drows, "W"), WRefsOKIn(drows, r)
  PROVE (qwrefs \ r.refs # {}) = (Ret = "text" \/ (Ret = "ref" /\ RefHasDefs))
<1>1 \E i \in 1 .. Len(drows) : drows[i].k = "W" BY DEF HasK
<1>2 \A i \in 1 .. Len(drows) :
       drows[i].k = "W" => drows[i].refs = qwrefs /\ ((drows[i].refs \ r.refs # {}) <=> (Ret = "text" \/ (Ret = "ref" /\ RefHasDefs)))
  BY DEF WordC, WRefsOKIn
<1> QED BY <1>1, <1>2

LEMMA CellFacts == ASSUME ClientConsts, ClientInv, NEW r \in RowT, RowOKIn(drows, r)
  PROVE RowShape(r) /\ CFacts(r)
<1>T TypeC /\ WordC BY DEF ClientInv
<1>1 RowShape(r) BY DEF RowOKIn, RowShape
<1>2 CFacts(r)
  <2> SUFFICES ASSUME r.k = "C" PROVE CFacts(r) BY DEF CFacts
  <2>1 (r.refs # {}) = (Ret # "none") /\ WRefsOKIn(drows, r) /\ HasK(drows, "C") BY DEF RowOKIn
  <2>2 CASE Ret # "none"
    <3>1 HasK(drows, "W") BY <1>T, <2>1, <2>2 DEF WordC
    <3>2 qwst # "none" BY <1>T, <3>1 DEF WordC
    <3>5 (qwrefs \ r.refs # {}) = (Ret = "text" \/ (Ret = "ref" /\ RefHasDefs)) BY <1>T, <2>1, <2>2, <3>1, WriterRefs
    <3> QED BY <2>1, <3>2, <3>5 DEF CFacts
  <2>3 CASE Ret = "none" BY <2>1, <2>3 DEF CFacts
  <2> QED BY <2>2, <2>3
<1> QED BY <1>1, <1>2

THEOREM ThenR == ASSUME ClientConsts, ClientInv, NEW k \in 1 .. Len(qsites), QThen(k),
                        UNCHANGED drows
  PROVE ClientInv' /\ SN!Then(k)
<1>T TypeC /\ ShapeC /\ WordC /\ CellsC /\ FreshC BY DEF ClientInv
<1> DEFINE c == qsites[k].cell
           x == qbuf[c + 1]
<1>0 /\ SBuf = SBufOf(qbuf) /\ SBuf' = SBufOf(qbuf') /\ Len(SBuf) = Len(qbuf)
     /\ SRows' = SRows
  BY <1>T, SBufDef, SBufLen, SRowsDef DEF TypeC
<1>1 /\ ProgramRuns /\ c # -1 /\ c \in 0 .. Len(qbuf) - 1 /\ x \in QCellT /\ SBuf[c + 1] = SCell(x)
     /\ SN!ProgramRuns /\ UNCHANGED <<qwi, qcr, qlatch, qsites, qwake, qbump, qdefs, qwrefs, qroot>>
  <2>1 /\ ProgramRuns /\ c # -1
       /\ UNCHANGED <<qwi, qcr, qlatch, qsites, qwake, qbump, qdefs, qwrefs, qroot>>
    BY DEF QThen
  <2>2 c \in 0 .. Len(qbuf) - 1 BY <2>1, <1>T DEF ShapeC
  <2>3 x \in QCellT /\ SBuf[c + 1] = SCell(x) BY <2>2, <1>T, SBufLen, SBufDef DEF TypeC
  <2>4 SN!ProgramRuns BY <2>1, <1>0 DEF ProgramRuns, SN!ProgramRuns
  <2> QED BY <2>1, <2>2, <2>3, <2>4
<1>2 CASE x.st = "pending" /\ ~x.lis /\ qbuf' = [qbuf EXCEPT ![c + 1].lis = TRUE]
          /\ UNCHANGED <<qobjs, qwst, qbad, qwobj>>
  <2> DEFINE y == [x EXCEPT !.lis = TRUE]
  <2>1 /\ qbuf' = [qbuf EXCEPT ![c + 1] = y] /\ y \in QCellT /\ y.st = "pending"
       /\ y.rd = x.rd /\ y.row = x.row
    BY <1>2, <1>1 DEF QCellT
  <2>2 SCell(y) = [SCell(x) EXCEPT !.lis = TRUE] BY <1>1, <2>1 DEF SCell, Rd, QCellT
  <2>3 SBuf' = [SBuf EXCEPT ![c + 1].lis = TRUE]
    <3>1 SBuf' = [SBuf EXCEPT ![c + 1] = SCell(y)] BY <1>0, <1>1, <1>T, <2>1, SBufExcept DEF TypeC
    <3> QED BY <3>1, <2>2, <1>1
  <2>4 SN!Then(k)
    <3>1 SBuf[c + 1].st = "pending" /\ ~SBuf[c + 1].lis BY <1>1, <1>2 DEF SCell
    <3>2 SUSt' = SUSt BY <1>2 DEF SUSt
    <3> QED BY <1>0, <1>1, <1>2, <2>3, <3>1, <3>2 DEF SN!Then
  <2>5 ClientInv'
    <3>0 \A i \in 1 .. Len(qbuf) : i # c + 1 => qbuf'[i] = qbuf[i] BY <2>1, <1>T DEF TypeC
    <3>1 TypeC' /\ Len(qbuf') = Len(qbuf) BY <1>T, <1>1, <1>2, <2>1 DEF TypeC
    <3>2 ShapeC' BY <1>T, <1>1, <3>1 DEF ShapeC
    <3>3 WordC' BY <1>T, <1>1, <1>2 DEF WordC
    <3>4 CellsC'
      <4> SUFFICES ASSUME NEW i \in 1 .. Len(qbuf') PROVE RowOKIn(drows, qbuf'[i].row)
        BY <1>2 DEF CellsC
      <4>1 CASE i = c + 1 BY <4>1, <2>1, <1>1, <1>T, <3>1 DEF CellsC, TypeC
      <4>2 CASE i # c + 1 BY <4>2, <3>0, <3>1, <1>T DEF CellsC
      <4> QED BY <4>1, <4>2
    <3>5 FreshC'
      <4>1 \A i \in 1 .. Len(qbuf') : qbuf'[i].st = "pending" => qbuf'[i].rd = {}
        <5> SUFFICES ASSUME NEW i \in 1 .. Len(qbuf'), qbuf'[i].st = "pending" PROVE qbuf'[i].rd = {}
          OBVIOUS
        <5>1 CASE i = c + 1
          <6>1 c + 1 \in 1 .. Len(qbuf) BY <1>1, <1>T DEF TypeC
          <6>2 x.rd = {} BY <6>1, <1>2, <1>T DEF FreshC
          <6>3 qbuf'[i] = y BY <5>1, <2>1, <6>1, <1>T DEF TypeC
          <6> QED BY <6>2, <6>3, <2>1
        <5>2 CASE i # c + 1 BY <5>2, <3>0, <3>1, <1>T DEF FreshC
        <5> QED BY <5>1, <5>2
      <4>2 \A i \in 1 .. Len(qbuf') : i > EffWC' => qbuf'[i].st = "pending"
        <5> SUFFICES ASSUME NEW i \in 1 .. Len(qbuf'), i > EffWC' PROVE qbuf'[i].st = "pending"
          OBVIOUS
        <5>1 CASE i = c + 1 BY <5>1, <2>1, <1>1, <1>2, <1>T, <3>1 DEF FreshC, TypeC
        <5>2 CASE i # c + 1 BY <5>2, <3>0, <3>1, <1>1, <1>T DEF FreshC, EffWC
        <5> QED BY <5>1, <5>2
      <4> QED BY <4>1, <4>2, <1>T, <1>1, <3>1 DEF FreshC, EffWC
    <3> QED BY <3>1, <3>2, <3>3, <3>4, <3>5 DEF ClientInv
  <2> QED BY <2>4, <2>5
<1>3 CASE x.st = "resolved" /\ qbuf' = [qbuf EXCEPT ![c + 1] = InitCell(@)]
          /\ qobjs' = qobjs + NewObjs(x.row) /\ Parse(x.row)
  <2> DEFINE r == x.row
             y == InitCell(x)
  <2>0 r \in RowT /\ RowOKIn(drows, r)
    <3>1 c + 1 \in 1 .. Len(qbuf) BY <1>1, <1>T DEF TypeC
    <3> QED BY <3>1, <1>1, <1>T DEF CellsC, QCellT
  <2>a RowShape(r) /\ CFacts(r) BY <2>0, CellFacts DEF ClientInv
  <2>b /\ Rd([row |-> r, rd |-> RdOf(r)]) = SN!Reads(Pay(r))
       /\ NewObjs(r) = SN!NewObjs(Pay(r))
       /\ SN!InitU(Pay(r))
    BY <2>0, <2>a, <1>3, <1>T, RowFacts
  <2>1 qbuf' = [qbuf EXCEPT ![c + 1] = y] /\ y \in QCellT /\ y.st = "init" /\ y.row = r
    BY <1>3, <1>1, <1>T DEF InitCell, RdOf, QCellT, RowT, TypeC
  <2>2 SCell(y) = [SCell(x) EXCEPT !.st = "init", !.rd = SN!Reads(SCell(x).pay), !.obj = qobjs + 1]
    <3>1 Rd(y) = Rd([row |-> r, rd |-> RdOf(r)]) BY <1>1 DEF InitCell, Rd, QCellT
    <3> QED BY <1>1, <2>b, <3>1 DEF SCell, InitCell, QCellT
  <2>3 SBuf' = [SBuf EXCEPT ![c + 1] = SN!Inited(SBuf[c + 1])]
    <3>1 SBuf' = [SBuf EXCEPT ![c + 1] = SCell(y)] BY <1>0, <1>1, <1>T, <2>1, SBufExcept DEF TypeC
    <3> QED BY <3>1, <2>2, <1>1 DEF SN!Inited
  <2>4 SN!Then(k)
    <3>1 SBuf[c + 1].st = "resolved" /\ SBuf[c + 1].pay = Pay(r) BY <1>1, <1>3 DEF SCell
    <3> QED BY <1>0, <1>1, <2>b, <2>3, <3>1, <1>3 DEF SN!Then
  <2>5 ClientInv'
    <3>0 \A i \in 1 .. Len(qbuf) : i # c + 1 => qbuf'[i] = qbuf[i] BY <2>1, <1>T DEF TypeC
    <3>a qwst' \in {"none", "resolved", "init"} /\ qwobj' \in Nat /\ qbad' \in BOOLEAN
         /\ qwst' = (IF r.k = "C" /\ r.refs # {} /\ qwst = "resolved" THEN "init" ELSE qwst)
      BY <1>3, <1>T DEF Parse, TypeC
    <3>1 TypeC' /\ Len(qbuf') = Len(qbuf)
      <4>1 NewObjs(r) \in {1, 2} BY DEF NewObjs
      <4> QED BY <1>T, <1>1, <1>3, <2>1, <3>a, <4>1 DEF TypeC
    <3>2 ShapeC' BY <1>T, <1>1, <3>1 DEF ShapeC
    <3>3 WordC'
      <4>1 r.k = "C" => HasK(drows, "C") BY <2>0 DEF RowOKIn
      <4> QED BY <1>T, <1>1, <3>a, <4>1 DEF WordC
    <3>4 CellsC'
      <4> SUFFICES ASSUME NEW i \in 1 .. Len(qbuf') PROVE RowOKIn(drows, qbuf'[i].row)
        BY <1>1 DEF CellsC
      <4>1 CASE i = c + 1 BY <4>1, <2>0, <2>1, <1>1, <1>T, <3>1 DEF TypeC
      <4>2 CASE i # c + 1 BY <4>2, <3>0, <3>1, <1>T DEF CellsC
      <4> QED BY <4>1, <4>2
    <3>5 FreshC'
      <4>0 ~(c + 1 > EffWC) BY <1>T, <1>1, <1>3 DEF FreshC, TypeC
      <4>1 \A i \in 1 .. Len(qbuf') : qbuf'[i].st = "pending" => qbuf'[i].rd = {}
        <5> SUFFICES ASSUME NEW i \in 1 .. Len(qbuf'), qbuf'[i].st = "pending" PROVE qbuf'[i].rd = {}
          OBVIOUS
        <5>1 CASE i = c + 1 BY <5>1, <2>1, <1>1, <1>T, <3>1 DEF TypeC
        <5>2 CASE i # c + 1 BY <5>2, <3>0, <3>1, <1>T DEF FreshC
        <5> QED BY <5>1, <5>2
      <4>2 \A i \in 1 .. Len(qbuf') : i > EffWC' => qbuf'[i].st = "pending"
        <5> SUFFICES ASSUME NEW i \in 1 .. Len(qbuf'), i > EffWC' PROVE qbuf'[i].st = "pending"
          OBVIOUS
        <5>1 i # c + 1 BY <4>0, <1>1 DEF EffWC
        <5> QED BY <5>1, <3>0, <3>1, <1>1, <1>T DEF FreshC, EffWC
      <4> QED BY <4>1, <4>2, <1>T, <1>1, <3>1 DEF FreshC, EffWC
    <3> QED BY <3>1, <3>2, <3>3, <3>4, <3>5 DEF ClientInv
  <2> QED BY <2>4, <2>5
<1> QED BY <1>2, <1>3 DEF QThen

LEMMA SRowsNat == ASSUME drows \in Seq(RowT) PROVE SRows \in Nat
<1>1 SelectSeq(drows, IsItemRow) \in Seq(RowT) OBVIOUS
<1> QED BY <1>1, SRowsDef DEF ItemsOf

LEMMA DrowsAppend == ASSUME TypeC, NEW r \in RowT, drows' = Append(drows, r)
  PROVE /\ drows' \in Seq(RowT) /\ Len(drows') = Len(drows) + 1 /\ drows'[Len(drows')] = r
        /\ \A kind : HasK(drows', kind) <=> (HasK(drows, kind) \/ r.k = kind)
        /\ \A i \in 1 .. Len(drows) : drows'[i] = drows[i]
        /\ SRows' = SRows + (IF IsItemRow(r) THEN 1 ELSE 0)
        /\ r.k # "W" => \A x \in RowT : WRefsOKIn(drows', x) <=> WRefsOKIn(drows, x)
<1>0 drows \in Seq(RowT) BY DEF TypeC
<1>1 drows' \in Seq(RowT) /\ Len(drows') = Len(drows) + 1 /\ drows'[Len(drows')] = r
     /\ \A i \in 1 .. Len(drows) : drows'[i] = drows[i]
  BY <1>0
<1>2 \A kind : HasK(drows', kind) <=> (HasK(drows, kind) \/ r.k = kind)
  <2> SUFFICES ASSUME NEW kind PROVE HasK(drows', kind) <=> (HasK(drows, kind) \/ r.k = kind)
    OBVIOUS
  <2>1 HasK(drows, kind) => HasK(drows', kind) BY <1>0, <1>1 DEF HasK
  <2>2 r.k = kind => HasK(drows', kind) BY <1>0, <1>1 DEF HasK
  <2>3 HasK(drows', kind) => HasK(drows, kind) \/ r.k = kind
    <3> SUFFICES ASSUME NEW i \in 1 .. Len(drows'), drows'[i].k = kind
                 PROVE HasK(drows, kind) \/ r.k = kind
      BY DEF HasK
    <3>1 CASE i = Len(drows') BY <1>1, <3>1
    <3>2 CASE i # Len(drows') BY <1>0, <1>1, <3>2 DEF HasK
    <3> QED BY <3>1, <3>2
  <2> QED BY <2>1, <2>2, <2>3
<1>3 SRows' = SRows + (IF IsItemRow(r) THEN 1 ELSE 0) BY <1>0, SRowsDef, ItemsAppend
<1>4 r.k # "W" => \A x \in RowT : WRefsOKIn(drows', x) <=> WRefsOKIn(drows, x)
  <2> SUFFICES ASSUME r.k # "W", NEW x \in RowT PROVE WRefsOKIn(drows', x) <=> WRefsOKIn(drows, x)
    OBVIOUS
  <2>1 WRefsOKIn(drows, x) => WRefsOKIn(drows', x)
    <3> SUFFICES ASSUME WRefsOKIn(drows, x), NEW i \in 1 .. Len(drows'), drows'[i].k = "W"
                 PROVE (drows'[i].refs \ x.refs # {}) <=> (Ret = "text" \/ (Ret = "ref" /\ RefHasDefs))
      BY DEF WRefsOKIn
    <3>1 i # Len(drows') BY <1>1
    <3> QED BY <3>1, <1>0, <1>1 DEF WRefsOKIn
  <2>2 WRefsOKIn(drows', x) => WRefsOKIn(drows, x) BY <1>0, <1>1 DEF WRefsOKIn
  <2> QED BY <2>1, <2>2
<1> QED BY <1>1, <1>2, <1>3, <1>4

LEMMA RowOKMono == ASSUME TypeC, NEW r \in RowT, drows' = Append(drows, r),
    r.k = "W" => ~HasK(drows, "C"), NEW x \in RowT, RowOKIn(drows, x)
  PROVE RowOKIn(drows', x)
<1>1 x.k = "C" => HasK(drows', "C") BY DrowsAppend DEF RowOKIn
<1>2 x.k = "C" => WRefsOKIn(drows', x)
  <2>1 x.k = "C" => r.k # "W" BY DEF RowOKIn
  <2> QED BY <2>1, DrowsAppend DEF RowOKIn
<1> QED BY <1>1, <1>2 DEF RowOKIn

\* A dispatch of a row that is not an item, the writer row or C: the
\* client changes only qroot, qdefs and qbad.
LEMMA OtherDispatch == ASSUME TypeC, NEW r \in RowT, r.k \notin {"V", "Y", "W", "C"}, Dispatch(r)
  PROVE /\ UNCHANGED <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qwst, qwrefs, qwobj>>
        /\ qroot' \in BOOLEAN /\ qbad' \in BOOLEAN /\ qdefs' \subseteq Nat
<1>1 CASE r.k = "X" BY <1>1 DEF Dispatch, TypeC, qvars
<1>2 CASE r.k = "M0" BY <1>2 DEF Dispatch, TypeC
<1>3 CASE r.k = "T" BY <1>3 DEF Dispatch, TypeC, RowT
<1>4 CASE r.k \notin {"X", "M0", "T"} BY <1>4 DEF Dispatch, TypeC
<1> QED BY <1>1, <1>2, <1>3, <1>4

THEOREM InputR == ASSUME ClientConsts, ClientInv, Idle, NEW r \in RowT, WordNext(r),
    drows' = Append(drows, r), DispatchStep
  PROVE ClientInv' /\ [SN!Next]_SN!vars
<1>T TypeC /\ ShapeC /\ WordC /\ CellsC /\ FreshC BY DEF ClientInv
<1>D /\ drows' \in Seq(RowT) /\ Len(drows') = Len(drows) + 1 /\ drows'[Len(drows')] = r
     /\ \A kind : HasK(drows', kind) <=> (HasK(drows, kind) \/ r.k = kind)
     /\ \A i \in 1 .. Len(drows) : drows'[i] = drows[i]
     /\ SRows' = SRows + (IF IsItemRow(r) THEN 1 ELSE 0)
     /\ r.k # "W" => \A x \in RowT : WRefsOKIn(drows', x) <=> WRefsOKIn(drows, x)
  BY <1>T, DrowsAppend
<1>0 Dispatch(r) BY <1>D DEF DispatchStep
<1>I qwake = -1 /\ ~qbump /\ ~(qlatch /\ qwi < Len(qbuf)) BY <1>T DEF Idle, FreshC, TypeC
<1>B /\ SBuf = SBufOf(qbuf) /\ SBuf' = SBufOf(qbuf') /\ Len(SBuf) = Len(qbuf)
  BY <1>T, SBufDef, SBufLen DEF TypeC
<1>K SRows \in Nat /\ M \in Nat BY <1>T, SRowsNat DEF TypeC, ClientConsts
<1>M \A x \in RowT : RowOKIn(drows, x) => RowOKIn(drows', x)
  <2>1 r.k = "W" => ~HasK(drows, "C") BY DEF WordNext
  <2> QED BY <1>T, <2>1, RowOKMono
<1>1 CASE r.k \notin {"V", "Y", "W", "C"}
  <2>1 /\ UNCHANGED <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qwst, qwrefs, qwobj>>
       /\ qroot' \in BOOLEAN /\ qbad' \in BOOLEAN /\ qdefs' \subseteq Nat
    BY <1>0, <1>1, <1>T, OtherDispatch
  <2>2 SRows' = SRows BY <1>D, <1>1, <1>K DEF IsItemRow
  <2>3 UNCHANGED SN!vars BY <1>B, <2>1, <2>2 DEF SN!vars, SUSt
  <2>4 ClientInv'
    <3>1 TypeC' BY <1>T, <1>D, <2>1 DEF TypeC
    <3>2 ShapeC' BY <1>T, <2>1 DEF ShapeC
    <3>3 WordC'
      <4>1 (HasK(drows', "C") <=> HasK(drows, "C")) /\ (HasK(drows', "W") <=> HasK(drows, "W"))
        BY <1>D, <1>1
      <4>2 \A i \in 1 .. Len(drows') : drows'[i].k = "W" => drows'[i].refs = qwrefs'
        BY <1>T, <1>D, <1>1, <2>1 DEF WordC, TypeC
      <4> QED BY <1>T, <2>1, <4>1, <4>2 DEF WordC
    <3>4 CellsC' BY <1>T, <1>M, <2>1 DEF CellsC, TypeC, QCellT
    <3>5 FreshC' BY <1>T, <2>1 DEF FreshC, EffWC
    <3> QED BY <3>1, <3>2, <3>3, <3>4, <3>5 DEF ClientInv
  <2> QED BY <2>3, <2>4
<1>2 CASE r.k = "W"
  <2>0 Ret # "none" /\ ~HasK(drows, "W") /\ ~HasK(drows, "C") BY <1>2 DEF WordNext
  <2>1 /\ qwst' = "resolved" /\ qwrefs' = r.refs /\ qbad' \in BOOLEAN
       /\ UNCHANGED <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qroot, qwobj>>
    BY <1>0, <1>2, <1>T DEF Dispatch, TypeC
  <2>2 SRows' = SRows BY <1>D, <1>2, <1>K DEF IsItemRow
  <2>3 SN!URow
    <3>1 SUSt = "none" /\ SUSt' = "resolved" BY <1>T, <2>0, <2>1 DEF WordC, SUSt
    <3>2 ~qlatch BY <1>T, <2>0 DEF WordC
    <3> QED BY <1>B, <1>I, <2>0, <2>1, <2>2, <3>1, <3>2 DEF SN!URow
  <2>4 ClientInv'
    <3>1 TypeC' BY <1>T, <1>D, <2>1 DEF TypeC, RowT
    <3>2 ShapeC' BY <1>T, <2>1 DEF ShapeC
    <3>3 WordC'
      <4>1 ~HasK(drows', "C") /\ HasK(drows', "W") BY <1>D, <1>2, <2>0
      <4>2 \A i \in 1 .. Len(drows') : drows'[i].k = "W" => drows'[i].refs = qwrefs'
        <5> SUFFICES ASSUME NEW i \in 1 .. Len(drows'), drows'[i].k = "W" PROVE drows'[i].refs = qwrefs'
          OBVIOUS
        <5>1 CASE i = Len(drows') BY <5>1, <1>D, <2>1
        <5>2 CASE i # Len(drows')
          <6>1 i \in 1 .. Len(drows) /\ drows'[i] = drows[i] BY <5>2, <1>D, <1>T DEF TypeC
          <6> QED BY <6>1, <2>0 DEF HasK
        <5> QED BY <5>1, <5>2
      <4> QED BY <1>T, <2>0, <2>1, <4>1, <4>2 DEF WordC
    <3>4 CellsC' BY <1>T, <1>M, <2>1 DEF CellsC, TypeC, QCellT
    <3>5 FreshC' BY <1>T, <2>1 DEF FreshC, EffWC
    <3> QED BY <3>1, <3>2, <3>3, <3>4, <3>5 DEF ClientInv
  <2> QED BY <2>3, <2>4 DEF SN!Next
<1>3 CASE r.k \in {"V", "Y"}
  <2>0 /\ ~HasK(drows, "C") /\ SRows < M /\ r.job = SRows + 1
       /\ (r.k = "Y") = (r.job \in Recs) /\ (r.k = "Y" => r.refs # {})
    BY <1>3 DEF WordNext
  <2>a SRows \in Nat /\ M \in Nat BY <1>K
  <2>b RowShape(r) /\ CFacts(r) BY <1>3, <2>0, <2>a DEF RowShape, CFacts
  <2>c /\ (r.k = "V") = SN!IsText(Pay(r))
       /\ Rd([row |-> r, rd |-> RdOf(r)]) = SN!Reads(Pay(r))
       /\ NewObjs(r) = SN!NewObjs(Pay(r))
       /\ Parse(r) => SN!InitU(Pay(r))
    BY <1>T, <2>b, RowFacts
  <2>1 /\ Fill(qwi, r, "row") /\ After
       /\ UNCHANGED <<qcr, qlatch, qsites, qdefs, qwrefs, qroot>>
    BY <1>0, <1>3 DEF Dispatch
  <2>2 /\ SN!Fill(qwi, Pay(r), "row")
       /\ qbuf' \in Seq(QCellT)
       /\ Len(qbuf') = IF qwi < Len(qbuf) THEN Len(qbuf) ELSE Len(qbuf) + 1
       /\ qbuf'[qwi + 1].row = r /\ qbuf'[qwi + 1].st # "pending"
       /\ qwake' = -1 \/ qwake' = qwi
       /\ \A i \in 1 .. Len(qbuf) : i # qwi + 1 => qbuf'[i] = qbuf[i]
       /\ qobjs' \in Nat /\ qwake' \in Int /\ qwst' \in {"none", "resolved", "init"} /\ qwobj' \in Nat
       /\ qbad' \in BOOLEAN
    BY <2>1, <2>c, <1>I, FillR DEF RowT
  <2>3 qwst' = qwst /\ qwobj' = qwobj BY <2>1, <1>3 DEF Fill, Parse, WObj
  <2>4 SN!Row
    <3>1 Pay(r) = SN!Item(SRows + 1) BY <1>3, <2>0 DEF Pay, SN!Item
    <3>2 SRows' = SRows + 1 BY <1>D, <1>3, <1>K DEF IsItemRow
    <3>3 ~qlatch BY <1>T, <2>0 DEF WordC
    <3> QED BY <1>I, <2>0, <2>1, <2>2, <3>1, <3>2, <3>3 DEF SN!Row, After, SN!After
  <2>5 ClientInv'
    <3>W qwi \in Nat /\ qwi <= Len(qbuf) BY <1>T, <1>I DEF FreshC, EffWC, TypeC
    <3>A /\ qwi' + (IF qbump' THEN 1 ELSE 0) = qwi + 1 /\ (qwake' = -1 => ~qbump')
         /\ qwi' \in Nat /\ qbump' \in BOOLEAN
      BY <2>1, <2>2, <3>W DEF After
    <3>1 TypeC' BY <1>T, <1>D, <2>1, <2>2, <3>A DEF TypeC
    <3>2 ShapeC' BY <1>T, <2>1, <2>2, <3>W DEF ShapeC, TypeC
    <3>3 WordC'
      <4>1 (HasK(drows', "C") <=> HasK(drows, "C")) /\ (HasK(drows', "W") <=> HasK(drows, "W"))
        BY <1>D, <1>3
      <4>2 \A i \in 1 .. Len(drows') : drows'[i].k = "W" => drows'[i].refs = qwrefs'
        BY <1>T, <1>D, <1>3, <2>1 DEF WordC, TypeC
      <4> QED BY <1>T, <2>1, <2>3, <4>1, <4>2 DEF WordC
    <3>4 CellsC'
      <4> SUFFICES ASSUME NEW i \in 1 .. Len(qbuf') PROVE RowOKIn(drows', qbuf'[i].row)
        BY DEF CellsC
      <4>1 CASE i = qwi + 1 BY <4>1, <2>0, <2>2, <1>3, <1>K DEF RowOKIn
      <4>2 CASE i # qwi + 1
        <5>1 i \in 1 .. Len(qbuf) BY <4>2, <2>2, <3>W, <1>T DEF TypeC
        <5> QED BY <5>1, <4>2, <2>2, <1>M, <1>T DEF CellsC, TypeC, QCellT
      <4> QED BY <4>1, <4>2
    <3>5 FreshC'
      <4>1 Len(qbuf') <= Len(qbuf) \/ (Len(qbuf') = Len(qbuf) + 1 /\ qwi = Len(qbuf))
        BY <2>2, <3>W, <1>T DEF TypeC
      <4> QED BY <1>I, <2>2, <3>W, <3>A, <4>1, FreshAfter DEF TypeC
    <3> QED BY <3>1, <3>2, <3>3, <3>4, <3>5 DEF ClientInv
  <2> QED BY <2>4, <2>5 DEF SN!Next
<1>4 CASE r.k = "C"
  <2>0 /\ ~HasK(drows, "C") /\ SRows = M /\ (Ret # "none" => HasK(drows, "W"))
       /\ (r.refs # {}) = (Ret # "none") /\ WRefsOKIn(drows, r)
    BY <1>4 DEF WordNext
  <2>w Ret # "none" => qwst = "resolved"
    BY <1>T, <2>0 DEF WordC, TypeC
  <2>b RowShape(r) /\ CFacts(r)
    <3>1 RowShape(r) BY <1>4 DEF RowShape
    <3>2 CFacts(r)
      <4> SUFFICES ASSUME Ret # "none" PROVE (qwrefs \ r.refs # {}) = (Ret = "text" \/ (Ret = "ref" /\ RefHasDefs))
        BY <2>0, <2>w DEF CFacts
      <4> QED BY <1>T, <2>0, WriterRefs
    <3> QED BY <3>1, <3>2
  <2>c /\ (r.k = "V") = SN!IsText(Pay(r))
       /\ Rd([row |-> r, rd |-> RdOf(r)]) = SN!Reads(Pay(r))
       /\ NewObjs(r) = SN!NewObjs(Pay(r))
       /\ Parse(r) => SN!InitU(Pay(r))
    BY <1>T, <2>b, RowFacts
  <2>1 /\ qlatch' = TRUE /\ Fill(qwi, r, "close") /\ After
       /\ UNCHANGED <<qcr, qsites, qdefs, qwrefs, qroot>>
    BY <1>0, <1>4 DEF Dispatch
  <2>2 /\ SN!Fill(qwi, Pay(r), "close")
       /\ qbuf' \in Seq(QCellT)
       /\ Len(qbuf') = IF qwi < Len(qbuf) THEN Len(qbuf) ELSE Len(qbuf) + 1
       /\ qbuf'[qwi + 1].row = r /\ qbuf'[qwi + 1].st # "pending"
       /\ qwake' = -1 \/ qwake' = qwi
       /\ \A i \in 1 .. Len(qbuf) : i # qwi + 1 => qbuf'[i] = qbuf[i]
       /\ qobjs' \in Nat /\ qwake' \in Int /\ qwst' \in {"none", "resolved", "init"} /\ qwobj' \in Nat
       /\ qbad' \in BOOLEAN
    BY <2>1, <2>c, <1>I, FillR DEF RowT
  <2>3 qwst' \in {qwst, "init"} /\ (qwst' = "init" => qwst # "none")
    BY <2>1, <1>4 DEF Fill, Parse
  <2>4 SN!Close
    <3>1 Pay(r) = SN!Term BY <1>4 DEF Pay, SN!Term
    <3>2 SRows' = SRows BY <1>D, <1>4, <1>K DEF IsItemRow
    <3>3 ~qlatch BY <1>T, <2>0 DEF WordC
    <3>4 Ret = "none" \/ SUSt # "none" BY <2>w DEF SUSt
    <3> QED BY <1>I, <2>0, <2>1, <2>2, <3>1, <3>2, <3>3, <3>4 DEF SN!Close, After, SN!After
  <2>5 ClientInv'
    <3>W qwi \in Nat /\ qwi <= Len(qbuf) BY <1>T, <1>I DEF FreshC, EffWC, TypeC
    <3>A /\ qwi' + (IF qbump' THEN 1 ELSE 0) = qwi + 1 /\ (qwake' = -1 => ~qbump')
         /\ qwi' \in Nat /\ qbump' \in BOOLEAN
      BY <2>1, <2>2, <3>W DEF After
    <3>1 TypeC' BY <1>T, <1>D, <2>1, <2>2, <3>A DEF TypeC
    <3>2 ShapeC' BY <1>T, <2>1, <2>2, <3>W DEF ShapeC, TypeC
    <3>3 WordC'
      <4>1 HasK(drows', "C") /\ (HasK(drows', "W") <=> HasK(drows, "W"))
        BY <1>D, <1>4
      <4>2 \A i \in 1 .. Len(drows') : drows'[i].k = "W" => drows'[i].refs = qwrefs'
        BY <1>T, <1>D, <1>4, <2>1 DEF WordC, TypeC
      <4>3 (qwst' = "none") <=> ~HasK(drows', "W")
        <5>1 CASE Ret # "none" BY <5>1, <2>w, <2>3, <2>0, <4>1
        <5>2 CASE Ret = "none" BY <5>2, <2>1, <1>4, <2>0, <4>1, <1>T DEF Fill, Parse, WordC
        <5> QED BY <5>1, <5>2
      <4> QED BY <1>T, <2>0, <2>1, <4>1, <4>2, <4>3 DEF WordC
    <3>4 CellsC'
      <4> SUFFICES ASSUME NEW i \in 1 .. Len(qbuf') PROVE RowOKIn(drows', qbuf'[i].row)
        BY DEF CellsC
      <4>1 CASE i = qwi + 1
        <5>1 WRefsOKIn(drows', r) BY <2>0, <1>D, <1>4
        <5> QED BY <4>1, <2>0, <2>2, <1>4, <1>D, <5>1 DEF RowOKIn
      <4>2 CASE i # qwi + 1
        <5>1 i \in 1 .. Len(qbuf) BY <4>2, <2>2, <3>W, <1>T DEF TypeC
        <5> QED BY <5>1, <4>2, <2>2, <1>M, <1>T DEF CellsC, TypeC, QCellT
      <4> QED BY <4>1, <4>2
    <3>5 FreshC'
      <4>1 Len(qbuf') <= Len(qbuf) \/ (Len(qbuf') = Len(qbuf) + 1 /\ qwi = Len(qbuf))
        BY <2>2, <3>W, <1>T DEF TypeC
      <4> QED BY <1>I, <2>2, <3>W, <3>A, <4>1, FreshAfter DEF TypeC
    <3> QED BY <3>1, <3>2, <3>3, <3>4, <3>5 DEF ClientInv
  <2> QED BY <2>4, <2>5 DEF SN!Next
<1> QED BY <1>1, <1>2, <1>3, <1>4

THEOREM StutterR == ASSUME ClientInv, UNCHANGED cvars PROVE ClientInv' /\ UNCHANGED SN!vars
<1>1 ClientInv' BY DEF ClientInv, TypeC, ShapeC, WordC, CellsC, FreshC, EffWC, cvars, qvars, RowOKIn,
                       WRefsOKIn, HasK
<1>2 SBuf' = SBuf BY DEF cvars, qvars, SBuf
<1>3 SRows' = SRows BY SRowsDef DEF cvars
<1> QED BY <1>1, <1>2, <1>3 DEF cvars, qvars, SN!vars, SUSt

THEOREM StepR == ASSUME ClientConsts, ClientInv, [CNext]_cvars
  PROVE ClientInv' /\ [SN!Next]_SN!vars
<1>1 CASE Input
  <2>1 ASSUME NEW r \in RowT, Idle, WordNext(r), drows' = Append(drows, r), DispatchStep
       PROVE ClientInv' /\ [SN!Next]_SN!vars
    BY <2>1, InputR
  <2> QED BY <1>1, <2>1 DEF Input
<1>2 CASE QLoop /\ UNCHANGED drows BY <1>2, LoopR DEF SN!Next
<1>3 CASE QEndWake /\ UNCHANGED drows BY <1>3, EndWakeR DEF SN!Next
<1>4 CASE QCall /\ UNCHANGED drows BY <1>4, CallR DEF SN!Next
<1>5 CASE \E k \in 1 .. Len(qsites) : QThen(k) /\ UNCHANGED drows
  <2>1 ASSUME NEW k \in 1 .. Len(qsites), QThen(k), UNCHANGED drows
       PROVE ClientInv' /\ [SN!Next]_SN!vars
    BY <2>1, ThenR DEF SN!Next
  <2> QED BY <1>5, <2>1
<1>6 CASE UNCHANGED cvars BY <1>6, StutterR
<1> QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6 DEF CNext, ClientNext

(* The client over any dispatched word that meets WordNext refines
   FlightSurplusNext under SN, for every constant that meets
   SurplusConsts.
   @ref LLP 0176#b2 *)
THEOREM ClientRefines == ASSUME ClientConsts PROVE CSpec => SN!Spec
<1>1 CInit => ClientInv /\ SN!Init BY InitR
<1>2 ClientInv /\ [CNext]_cvars => ClientInv' /\ [SN!Next]_SN!vars BY StepR
<1> QED BY <1>1, <1>2, PTL DEF CSpec, SN!Spec

=============================================================================
