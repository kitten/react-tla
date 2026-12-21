------------------------- MODULE FlightSurplusWordProof -------------------------
\* LLP 0178: a checked TLAPS proof that one abstract job producer, for every
\* writer kind, pushes a row word whose every dispatched prefix step meets
\* WordNext of FlightSurplusClientProof (LLP 0176 B1). The client dispatches
\* the next pushed row only when Idle. So the composition refines CSpec and,
\* by ClientRefines, Spec of FlightSurplusNext under SN. No live producer
\* model is loaded: the link from the producer models to this producer is
\* open (LLP 0178 B4). Checked by the historical TLAPS runner.
EXTENDS FlightSurplusClientProof

CONSTANTS
  WR, \* the references of the writer row W
  CR  \* the references of C

\* The writer references of each kind: none has no W and an empty C; plain
\* has a W with no reference that C does not name. Text and records
\* with return definitions have references not named by C.
WriterConsts ==
  /\ WR \subseteq Nat /\ CR \subseteq Nat
  /\ (CR # {}) = (Ret # "none")
  /\ Ret # "none" => ((WR \ CR # {}) = (Ret = "text" \/ (Ret = "ref" /\ RefHasDefs)))

VARIABLES
  pw,    \* the rows that the producer has pushed, in push order
  pit,   \* the ordinal of the next item job; M + 1 is the done job
  pwd,   \* the done job has pushed W
  pdone  \* the done job has pushed C
pvars == <<pw, pit, pwd, pdone>>
allvars == <<pvars, cvars>>

\* WordNext with drows replaced by the prefix s.
WordNextOn(s, r) ==
  /\ r.k \in {"V", "Y"} =>
       /\ ~HasK(s, "C") /\ ItemsOf(s) < M /\ r.job = ItemsOf(s) + 1
       /\ (r.k = "Y") = (r.job \in Recs) /\ (r.k = "Y" => r.refs # {})
  /\ r.k = "W" => Ret # "none" /\ ~HasK(s, "W") /\ ~HasK(s, "C")
  /\ r.k = "C" =>
       /\ ~HasK(s, "C") /\ ItemsOf(s) = M /\ (Ret # "none" => HasK(s, "W"))
       /\ (r.refs # {}) = (Ret # "none") /\ WRefsOKIn(s, r)

\* Every row of pw meets WordNext over the rows pushed before it.
Cert(s) == \A n \in 0 .. Len(s) - 1 : WordNextOn(SubSeq(s, 1, n), s[n + 1])

\* The invariant over a pushed word s, a job ordinal it, the W and C flags
\* wd and dn, and a dispatched word d.
InvOf(s, it, wd, dn, d) ==
  /\ s \in Seq(RowT) /\ d \in Seq(RowT) /\ it \in 1 .. M + 1
  /\ wd \in BOOLEAN /\ dn \in BOOLEAN
  /\ ItemsOf(s) = it - 1
  /\ (HasK(s, "W") <=> wd) /\ (HasK(s, "C") <=> dn)
  /\ wd => Ret # "none" /\ it = M + 1
  /\ dn => it = M + 1 /\ (Ret # "none" => wd)
  /\ \A i \in 1 .. Len(s) : s[i].k = "W" => s[i].refs = WR
  /\ Len(d) <= Len(s) /\ d = SubSeq(s, 1, Len(d))
  /\ Cert(s)
PInv == InvOf(pw, pit, pwd, pdone, drows)

FreeRow(r) == r.k \notin {"V", "Y", "W", "C"}

(* The abstract job producer of LLP 0178 B1. A free row is a start, root
   model, definition, hint or other row. Item job pit pushes one item row
   with ordinal pit, Y exactly for a record and with its definitions. The
   done job pushes W with WR for a writer, then C with CR.
   @ref LLP 0178#b1 *)
PInit == pw = <<>> /\ pit = 1 /\ pwd = FALSE /\ pdone = FALSE
PFree ==
  /\ \E r \in RowT : FreeRow(r) /\ pw' = Append(pw, r)
  /\ UNCHANGED <<pit, pwd, pdone>>
PItem ==
  /\ pit <= M
  /\ \E r \in RowT :
       /\ r.k \in {"V", "Y"} /\ r.job = pit
       /\ (r.k = "Y") = (pit \in Recs)
       /\ (r.k = "Y" => r.refs # {})
       /\ pw' = Append(pw, r)
  /\ pit' = pit + 1
  /\ UNCHANGED <<pwd, pdone>>
PWriter ==
  /\ Ret # "none" /\ pit = M + 1 /\ ~pwd
  /\ \E r \in RowT : r.k = "W" /\ r.refs = WR /\ pw' = Append(pw, r)
  /\ pwd' = TRUE
  /\ UNCHANGED <<pit, pdone>>
PClose ==
  /\ pit = M + 1 /\ ~pdone /\ (Ret # "none" => pwd)
  /\ \E r \in RowT : r.k = "C" /\ r.refs = CR /\ pw' = Append(pw, r)
  /\ pdone' = TRUE
  /\ UNCHANGED <<pit, pwd>>
Producer == PFree \/ PItem \/ PWriter \/ PClose

\* The client dispatches the next pushed row, in push order, only when Idle.
DispatchPushedRow ==
  /\ Idle /\ Len(drows) < Len(pw)
  /\ drows' = Append(drows, pw[Len(drows) + 1])
  /\ DispatchStep
  /\ UNCHANGED pvars
PCInit == PInit /\ CInit
PCNext == (Producer /\ UNCHANGED cvars) \/ DispatchPushedRow \/ (ClientNext /\ UNCHANGED <<drows, pvars>>)
PCSpec == PCInit /\ [][PCNext]_allvars

THEOREM PInitR == ASSUME ClientConsts, PCInit PROVE PInv /\ CInit
<1>1 ItemsOf(<<>>) = 0 BY DEF ItemsOf
<1>2 ~HasK(<<>>, "W") /\ ~HasK(<<>>, "C") /\ Cert(<<>>) BY DEF HasK, Cert
<1>3 /\ <<>> \in Seq(RowT) /\ 1 \in 1 .. M + 1 /\ Len(<<>>) <= Len(<<>>)
     /\ <<>> = SubSeq(<<>>, 1, Len(<<>>)) /\ ItemsOf(<<>>) = 1 - 1
  BY <1>1 DEF ClientConsts
<1>4 \A i \in 1 .. Len(<<>>) : <<>>[i].k = "W" => <<>>[i].refs = WR OBVIOUS
<1>5 InvOf(<<>>, 1, FALSE, FALSE, <<>>) BY <1>2, <1>3, <1>4 DEF InvOf
<1> QED BY <1>5 DEF PCInit, PInit, CInit, PInv

LEMMA ItemsNat == ASSUME NEW s \in Seq(RowT) PROVE ItemsOf(s) \in Nat
<1>1 SelectSeq(s, IsItemRow) \in Seq(RowT) OBVIOUS
<1> QED BY <1>1 DEF ItemsOf

LEMMA HasKAppend == ASSUME NEW s \in Seq(RowT), NEW r \in RowT, NEW kd
  PROVE HasK(Append(s, r), kd) <=> (HasK(s, kd) \/ r.k = kd)
<1>1 HasK(s, kd) => HasK(Append(s, r), kd) BY DEF HasK
<1>2 r.k = kd => HasK(Append(s, r), kd) BY DEF HasK
<1>3 HasK(Append(s, r), kd) => HasK(s, kd) \/ r.k = kd
  <2> SUFFICES ASSUME NEW i \in 1 .. Len(s) + 1, Append(s, r)[i].k = kd
               PROVE HasK(s, kd) \/ r.k = kd
    BY DEF HasK
  <2>1 CASE i = Len(s) + 1 BY <2>1
  <2>2 CASE i # Len(s) + 1 BY <2>2 DEF HasK
  <2> QED BY <2>1, <2>2
<1> QED BY <1>1, <1>2, <1>3

LEMMA SubSeqAppend == ASSUME NEW s \in Seq(RowT), NEW r \in RowT, NEW n \in 0 .. Len(s)
  PROVE SubSeq(Append(s, r), 1, n) = SubSeq(s, 1, n) /\ SubSeq(s, 1, n) \in Seq(RowT)
  OBVIOUS

LEMMA SubSeqAll == ASSUME NEW s \in Seq(RowT) PROVE SubSeq(s, 1, Len(s)) = s
  OBVIOUS

LEMMA SubSeqNext == ASSUME NEW s \in Seq(RowT), NEW n \in 0 .. Len(s) - 1
  PROVE Append(SubSeq(s, 1, n), s[n + 1]) = SubSeq(s, 1, n + 1)
  OBVIOUS

\* An append keeps the certificate of the old rows; the new row needs
\* WordNext over all of them.
LEMMA AppendCert == ASSUME NEW s \in Seq(RowT), NEW r \in RowT, Cert(s), WordNextOn(s, r)
  PROVE Cert(Append(s, r))
<1> SUFFICES ASSUME NEW n \in 0 .. Len(Append(s, r)) - 1
      PROVE WordNextOn(SubSeq(Append(s, r), 1, n), Append(s, r)[n + 1])
  BY DEF Cert
<1>1 CASE n < Len(s)
  <2>1 SubSeq(Append(s, r), 1, n) = SubSeq(s, 1, n) /\ Append(s, r)[n + 1] = s[n + 1]
    BY <1>1, SubSeqAppend
  <2> QED BY <1>1, <2>1 DEF Cert
<1>2 CASE n = Len(s)
  <2>1 SubSeq(Append(s, r), 1, n) = s /\ Append(s, r)[n + 1] = r BY <1>2, SubSeqAppend, SubSeqAll
  <2> QED BY <2>1
<1> QED BY <1>1, <1>2

\* One append of r to s with the new ordinal and flags: the facts that each
\* kind of row must supply.
LEMMA PushStep == ASSUME ClientConsts, NEW s, NEW it, NEW wd, NEW dn, NEW d,
                         InvOf(s, it, wd, dn, d), NEW r \in RowT, WordNextOn(s, r),
                         NEW it2 \in 1 .. M + 1, NEW wd2 \in BOOLEAN, NEW dn2 \in BOOLEAN,
                         ItemsOf(Append(s, r)) = it2 - 1,
                         (HasK(Append(s, r), "W") <=> wd2), (HasK(Append(s, r), "C") <=> dn2),
                         wd2 => Ret # "none" /\ it2 = M + 1,
                         dn2 => it2 = M + 1 /\ (Ret # "none" => wd2),
                         r.k = "W" => r.refs = WR
  PROVE InvOf(Append(s, r), it2, wd2, dn2, d)
<1>T s \in Seq(RowT) /\ d \in Seq(RowT) /\ Cert(s) /\ Len(d) <= Len(s) /\ d = SubSeq(s, 1, Len(d))
     /\ \A i \in 1 .. Len(s) : s[i].k = "W" => s[i].refs = WR
  BY DEF InvOf
<1>1 Append(s, r) \in Seq(RowT) /\ Len(Append(s, r)) = Len(s) + 1 BY <1>T
<1>2 \A i \in 1 .. Len(Append(s, r)) : Append(s, r)[i].k = "W" => Append(s, r)[i].refs = WR
  BY <1>T
<1>3 SubSeq(Append(s, r), 1, Len(d)) = SubSeq(s, 1, Len(d)) BY <1>T, SubSeqAppend
<1>4 Cert(Append(s, r)) BY <1>T, AppendCert
<1> QED BY <1>T, <1>1, <1>2, <1>3, <1>4 DEF InvOf

LEMMA FreeStep == ASSUME ClientConsts, NEW s, NEW it, NEW wd, NEW dn, NEW d,
                         InvOf(s, it, wd, dn, d), NEW r \in RowT, FreeRow(r)
  PROVE InvOf(Append(s, r), it, wd, dn, d)
<1>T /\ s \in Seq(RowT) /\ ItemsOf(s) = it - 1 /\ (HasK(s, "W") <=> wd) /\ (HasK(s, "C") <=> dn)
     /\ wd \in BOOLEAN /\ dn \in BOOLEAN
  BY DEF InvOf
<1>0 r.k # "W" /\ r.k # "C" /\ ~IsItemRow(r) BY DEF FreeRow, IsItemRow
<1>1 WordNextOn(s, r) BY DEF WordNextOn, FreeRow
<1>2 ItemsOf(Append(s, r)) = ItemsOf(s)
  <2>1 ItemsOf(Append(s, r)) = ItemsOf(s) + (IF IsItemRow(r) THEN 1 ELSE 0) BY <1>T, ItemsAppend
  <2>2 ItemsOf(s) \in Nat BY <1>T, ItemsNat
  <2> QED BY <1>0, <2>1, <2>2
<1>3 (HasK(Append(s, r), "W") <=> wd) /\ (HasK(Append(s, r), "C") <=> dn)
  <2>1 HasK(Append(s, r), "W") <=> HasK(s, "W") BY <1>T, <1>0, HasKAppend
  <2>2 HasK(Append(s, r), "C") <=> HasK(s, "C") BY <1>T, <1>0, HasKAppend
  <2>3 HasK(Append(s, r), "W") \in BOOLEAN /\ HasK(Append(s, r), "C") \in BOOLEAN BY DEF HasK
  <2> QED BY <1>T, <2>1, <2>2, <2>3
<1> QED BY <1>T, <1>1, <1>2, <1>3, PushStep DEF InvOf, FreeRow

LEMMA ItemStep == ASSUME ClientConsts, NEW s, NEW it, NEW wd, NEW dn, NEW d,
                         InvOf(s, it, wd, dn, d), NEW r \in RowT,
                         r.k \in {"V", "Y"}, r.job = it, (r.k = "Y") = (it \in Recs),
                         r.k = "Y" => r.refs # {}, it <= M
  PROVE InvOf(Append(s, r), it + 1, wd, dn, d)
<1>T /\ s \in Seq(RowT) /\ it \in 1 .. M + 1 /\ M \in Nat /\ ItemsOf(s) = it - 1
     /\ (HasK(s, "W") <=> wd) /\ (HasK(s, "C") <=> dn) /\ (wd => it = M + 1) /\ (dn => it = M + 1)
     /\ wd \in BOOLEAN /\ dn \in BOOLEAN
  BY DEF InvOf, ClientConsts
<1>1 ~HasK(s, "C") /\ ~HasK(s, "W") BY <1>T
<1>2 WordNextOn(s, r) BY <1>T, <1>1 DEF WordNextOn
<1>3 ItemsOf(Append(s, r)) = ItemsOf(s) + 1 BY <1>T, ItemsAppend DEF IsItemRow
<1>4 (HasK(Append(s, r), "W") <=> wd) /\ (HasK(Append(s, r), "C") <=> dn) BY <1>T, HasKAppend
<1>5 it + 1 \in 1 .. M + 1 /\ ~wd /\ ~dn BY <1>T, <1>1
<1> QED BY <1>T, <1>2, <1>3, <1>4, <1>5, PushStep

LEMMA WriterStep == ASSUME ClientConsts, NEW s, NEW it, NEW wd, NEW dn, NEW d,
                           InvOf(s, it, wd, dn, d), NEW r \in RowT, r.k = "W", r.refs = WR,
                           Ret # "none", it = M + 1, ~wd
  PROVE InvOf(Append(s, r), it, TRUE, dn, d)
<1>T /\ s \in Seq(RowT) /\ it \in 1 .. M + 1 /\ ItemsOf(s) = it - 1
     /\ (HasK(s, "W") <=> wd) /\ (HasK(s, "C") <=> dn) /\ (dn => (Ret # "none" => wd))
     /\ dn \in BOOLEAN
  BY DEF InvOf
<1>1 ~HasK(s, "W") /\ ~HasK(s, "C") BY <1>T
<1>2 WordNextOn(s, r) BY <1>1 DEF WordNextOn
<1>3 ItemsOf(Append(s, r)) = ItemsOf(s) BY <1>T, ItemsAppend DEF IsItemRow
<1>4 HasK(Append(s, r), "W") /\ (HasK(Append(s, r), "C") <=> dn) BY <1>T, HasKAppend
<1> QED BY <1>T, <1>2, <1>3, <1>4, PushStep

LEMMA CloseStep == ASSUME ClientConsts, WriterConsts, NEW s, NEW it, NEW wd, NEW dn, NEW d,
                          InvOf(s, it, wd, dn, d), NEW r \in RowT, r.k = "C", r.refs = CR,
                          it = M + 1, ~dn, Ret # "none" => wd
  PROVE InvOf(Append(s, r), it, wd, TRUE, d)
<1>T /\ s \in Seq(RowT) /\ it \in 1 .. M + 1 /\ M \in Nat /\ ItemsOf(s) = it - 1
     /\ (HasK(s, "W") <=> wd) /\ (HasK(s, "C") <=> dn) /\ (wd => Ret # "none")
     /\ wd \in BOOLEAN
     /\ \A i \in 1 .. Len(s) : s[i].k = "W" => s[i].refs = WR
  BY DEF InvOf, ClientConsts
<1>1 ~HasK(s, "C") /\ ItemsOf(s) = M /\ (Ret # "none" => HasK(s, "W")) BY <1>T
<1>2 WRefsOKIn(s, r)
  <2> SUFFICES ASSUME NEW i \in 1 .. Len(s), s[i].k = "W"
        PROVE (s[i].refs \ r.refs # {}) <=> (Ret = "text" \/ (Ret = "ref" /\ RefHasDefs))
    BY DEF WRefsOKIn
  <2>1 HasK(s, "W") BY DEF HasK
  <2>2 Ret # "none" /\ s[i].refs = WR BY <1>T, <2>1
  <2> QED BY <2>2 DEF WriterConsts
<1>3 WordNextOn(s, r) BY <1>1, <1>2 DEF WordNextOn, WriterConsts
<1>4 ItemsOf(Append(s, r)) = ItemsOf(s) BY <1>T, ItemsAppend DEF IsItemRow
<1>5 (HasK(Append(s, r), "W") <=> wd) /\ HasK(Append(s, r), "C") BY <1>T, HasKAppend
<1> QED BY <1>T, <1>3, <1>4, <1>5, PushStep

\* A dispatch of the next pushed row keeps the invariant, and the row meets
\* WordNext over the dispatched prefix.
LEMMA DispatchNext == ASSUME NEW s, NEW it, NEW wd, NEW dn, NEW d, InvOf(s, it, wd, dn, d),
                             Len(d) < Len(s)
  PROVE /\ s[Len(d) + 1] \in RowT /\ WordNextOn(d, s[Len(d) + 1])
        /\ InvOf(s, it, wd, dn, Append(d, s[Len(d) + 1]))
<1>T s \in Seq(RowT) /\ d \in Seq(RowT) /\ Cert(s) /\ d = SubSeq(s, 1, Len(d)) BY DEF InvOf
<1>0 Len(d) \in 0 .. Len(s) - 1 BY <1>T
<1>1 s[Len(d) + 1] \in RowT BY <1>T, <1>0
<1>2 WordNextOn(d, s[Len(d) + 1]) BY <1>T, <1>0 DEF Cert
<1>3 Append(d, s[Len(d) + 1]) = SubSeq(s, 1, Len(d) + 1) BY <1>T, <1>0, SubSeqNext
<1>4 Append(d, s[Len(d) + 1]) \in Seq(RowT) /\ Len(Append(d, s[Len(d) + 1])) = Len(d) + 1
     /\ Len(d) + 1 <= Len(s)
  BY <1>T, <1>0, <1>1
<1> QED BY <1>1, <1>2, <1>3, <1>4 DEF InvOf

THEOREM FreeR == ASSUME ClientConsts, PInv, PFree, UNCHANGED cvars PROVE PInv'
<1>1 drows' = drows BY DEF cvars
<1> QED BY <1>1, FreeStep DEF PFree, PInv

THEOREM ItemR == ASSUME ClientConsts, PInv, PItem, UNCHANGED cvars PROVE PInv'
<1>1 drows' = drows BY DEF cvars
<1> QED BY <1>1, ItemStep DEF PItem, PInv

THEOREM WriterR == ASSUME ClientConsts, PInv, PWriter, UNCHANGED cvars PROVE PInv'
<1>1 drows' = drows BY DEF cvars
<1> QED BY <1>1, WriterStep DEF PWriter, PInv

THEOREM CloseR == ASSUME ClientConsts, WriterConsts, PInv, PClose, UNCHANGED cvars PROVE PInv'
<1>1 drows' = drows BY DEF cvars
<1> QED BY <1>1, CloseStep DEF PClose, PInv

\* A dispatch is Input of FlightSurplusClientProof.
THEOREM DispatchR == ASSUME ClientConsts, PInv, DispatchPushedRow PROVE PInv' /\ Input
<1>0 InvOf(pw, pit, pwd, pdone, drows) /\ Len(drows) < Len(pw) BY DEF PInv, DispatchPushedRow
<1>1 /\ pw[Len(drows) + 1] \in RowT /\ WordNextOn(drows, pw[Len(drows) + 1])
     /\ InvOf(pw, pit, pwd, pdone, Append(drows, pw[Len(drows) + 1]))
  BY <1>0, DispatchNext
<1>2 WordNext(pw[Len(drows) + 1])
  <2>1 SRows = ItemsOf(drows) BY SRowsDef
  <2> QED BY <1>1, <2>1 DEF WordNext, WordNextOn
<1>3 Input BY <1>1, <1>2 DEF DispatchPushedRow, Input
<1>4 PInv' BY <1>1 DEF DispatchPushedRow, PInv, pvars
<1> QED BY <1>3, <1>4

THEOREM ClientStepR == ASSUME PInv, UNCHANGED <<drows, pvars>> PROVE PInv'
  BY DEF PInv, pvars

THEOREM PStepR == ASSUME ClientConsts, WriterConsts, PInv, [PCNext]_allvars
  PROVE PInv' /\ [CNext]_cvars
<1>1 CASE PFree /\ UNCHANGED cvars BY <1>1, FreeR
<1>2 CASE PItem /\ UNCHANGED cvars BY <1>2, ItemR
<1>3 CASE PWriter /\ UNCHANGED cvars BY <1>3, WriterR
<1>4 CASE PClose /\ UNCHANGED cvars BY <1>4, CloseR
<1>5 CASE DispatchPushedRow BY <1>5, DispatchR DEF CNext
<1>6 CASE ClientNext /\ UNCHANGED <<drows, pvars>> BY <1>6, ClientStepR DEF CNext
<1>7 CASE UNCHANGED allvars
  <2>1 UNCHANGED <<drows, pvars>> /\ UNCHANGED cvars BY <1>7 DEF allvars, cvars
  <2> QED BY <2>1, ClientStepR
<1> QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7 DEF PCNext, Producer

(* The abstract job producer, composed with the client by idle dispatch in
   push order, refines CSpec of FlightSurplusClientProof and so Spec of
   FlightSurplusNext under SN, for every constant that meets SurplusConsts
   and every writer reference pair that meets WriterConsts.
   @ref LLP 0178#b2 *)
THEOREM ProducerRefines == ASSUME ClientConsts, WriterConsts PROVE PCSpec => SN!Spec
<1>1 PCInit => PInv /\ CInit BY PInitR
<1>2 PInv /\ [PCNext]_allvars => PInv' /\ [CNext]_cvars BY PStepR
<1>3 PCSpec => CSpec BY <1>1, <1>2, PTL DEF PCSpec, CSpec
<1> QED BY <1>3, ClientRefines

=============================================================================
