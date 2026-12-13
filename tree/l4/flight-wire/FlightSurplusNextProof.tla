--------------------- MODULE FlightSurplusNextProof ---------------------
\* LLP 0155 B13: a checked TLAPS proof, for every M, Recs, Ret and K that
\* meet SurplusConsts, that the ten safety laws of B10 hold in every state of
\* Spec of the live module FlightSurplusNext. SurplusIndP is SurplusInd of
\* FlightSurplusNextInduction with the count clause of J6 left out: the
\* objects stay distinct and at most objs. No law reads the count. Checked
\* by the historical TLAPS runner with the prover of the pinned tla-ts.
EXTENDS FlightSurplusNext, TLAPS

EffW == wi + (IF bump THEN 1 ELSE 0)
Payloads == {None, Term, Undef} \cup {Item(i) : i \in 1 .. M}
Chunks == {UChunk, <<"rdef", 0>>, <<"tdef", 0>>} \cup {<<"def", i>> : i \in 1 .. M}
CellStates == {"pending", "resolved", "init"}
Bys == {"row", "close", "loop", "early", "late"}
CellType == [st : CellStates, pay : Payloads, lis : BOOLEAN, by : Bys, rd : SUBSET Chunks,
             obj : Nat, wr : Nat]
SiteType == [cell : Int, early : BOOLEAN, during : BOOLEAN, wc : Int, fin : BOOLEAN, obj : Nat]

IndType ==
  /\ buf \in Seq(CellType) /\ sites \in Seq(SiteType)
  /\ wi \in Nat /\ cr \in Nat /\ rows \in 0 .. M /\ objs \in Nat /\ uObj \in Nat
  /\ closed \in BOOLEAN /\ bump \in BOOLEAN
  /\ uSt \in {"none", "resolved", "init"}
  /\ wake \in Int /\ wake >= -1

IndexShape ==
  LET l == Len(buf) n == Len(sites) IN
  /\ EffW <= l /\ cr <= n
  /\ ~closed => EffW = rows /\ cr = n /\ l = Max(EffW, cr)
  /\ closed => rows = M /\ M + 1 <= EffW /\ l = Max(M + 1, cr) /\ cr = Min(n, l)

WakeShape ==
  /\ wake = -1 => ~bump
  /\ wake # -1 =>
       /\ wake < Len(buf)
       /\ bump => wake = wi /\ wake <= M
       /\ ~bump => closed /\ wake = wi - 1 /\ wake > M

CellOK(c, x) ==
  /\ IF c < EffW
       THEN x.wr = 1 /\ x.pay = Expected(c) /\ x.st \in {"resolved", "init"}
       ELSE x.wr = 0 /\ x.pay = None /\ x.st = "pending" /\ x.by = "early"
  /\ IF x.st = "init" THEN x.rd = Reads(x.pay) /\ x.obj \in 1 .. objs
     ELSE x.rd = {} /\ x.obj = 0
  /\ x.st = "resolved" => ~x.lis
  /\ IsText(x.pay) => x.st = "init"
  /\ x.by \in (IF c < M THEN {"row", "early"} ELSE IF c = M THEN {"close", "early"} ELSE {"early"})
  /\ wake = c => x.st = "init" /\ x.lis
Cells == \A c \in 0 .. Len(buf) - 1 : CellOK(c, buf[c + 1])

SiteOK(k, s) ==
  /\ IF k <= cr THEN s.cell = k - 1 /\ s.obj = 0
     ELSE s.cell = -1 /\ ~s.early /\ s.obj \in 1 .. objs
  /\ k <= cr /\ k >= M + 2 => s.early
  /\ s.during = (s.wc # -1)
  /\ s.early => ~s.fin /\ s.wc < M
  /\ ~s.early => (s.during /\ s.wc >= M /\ ~s.fin) \/ (~s.during /\ s.fin)
Sites == \A k \in 1 .. Len(sites) : SiteOK(k, sites[k])

WriterPhase ==
  /\ Ret = "none" => uSt = "none"
  /\ Ret # "none" /\ closed => uSt # "none"
WriterShape ==
  /\ WriterPhase
  /\ (uSt = "init") = (Ret # "none" /\ Len(buf) > M /\ buf[M + 1].st = "init")
  /\ uObj = IF Ret = "ref" /\ uSt = "init" THEN buf[M + 1].obj + 1 ELSE 0
  /\ uObj <= objs

\* J6 without the count: the objects made are distinct.
ObjDistinct ==
  /\ \A i, j \in 1 .. Len(buf) : i # j /\ buf[i].obj # 0 => buf[i].obj # buf[j].obj
  /\ \A i, j \in 1 .. Len(sites) : i # j /\ sites[i].obj # 0 => sites[i].obj # sites[j].obj
  /\ \A i \in 1 .. Len(buf), j \in 1 .. Len(sites) : buf[i].obj # 0 => buf[i].obj # sites[j].obj
  /\ \A i \in 1 .. Len(buf) : uObj # 0 => buf[i].obj # uObj
  /\ \A j \in 1 .. Len(sites) : uObj # 0 => sites[j].obj # uObj

\* J0-J6 of LLP 0155 B13, without the count of J6.
SurplusIndP == IndType /\ IndexShape /\ WakeShape /\ Cells /\ Sites /\ WriterShape /\ ObjDistinct


ObjBound ==
  /\ \A i \in 1 .. Len(buf) : buf[i].obj \in 0 .. objs
  /\ \A j \in 1 .. Len(sites) : sites[j].obj \in 0 .. objs
  /\ uObj \in 0 .. objs

LEMMA ObjBoundL == SurplusIndP => ObjBound
<1> SUFFICES ASSUME SurplusIndP PROVE ObjBound
  OBVIOUS
<1>1 \A i \in 1 .. Len(buf) : buf[i].obj \in 0 .. objs
  <2> SUFFICES ASSUME NEW i \in 1 .. Len(buf) PROVE buf[i].obj \in 0 .. objs
    OBVIOUS
  <2>1 CellOK(i - 1, buf[i]) BY DEF SurplusIndP, Cells, IndType
  <2> QED BY <2>1 DEF CellOK, SurplusIndP, IndType
<1>2 \A j \in 1 .. Len(sites) : sites[j].obj \in 0 .. objs
  <2> SUFFICES ASSUME NEW j \in 1 .. Len(sites) PROVE sites[j].obj \in 0 .. objs
    OBVIOUS
  <2>1 SiteOK(j, sites[j]) BY DEF SurplusIndP, Sites
  <2> QED BY <2>1 DEF SiteOK, SurplusIndP, IndType
<1>3 uObj \in 0 .. objs BY DEF SurplusIndP, WriterShape, IndType
<1> QED BY <1>1, <1>2, <1>3 DEF ObjBound

(* The ten safety laws of B10, without the witness device ExcludeWitness.
   @ref LLP 0155#b13 *)
ProvedLaws ==
  /\ CursorLaw /\ SharpCursor /\ SurplusSplit /\ OutcomeLaw /\ OnlyTerminalReadsWriter
  /\ DistinctSites /\ WriterObject /\ WriteOnce /\ WakeReady /\ CloseMicrostep

THEOREM InitJ == Init => SurplusIndP
  BY SurplusConsts DEF Init, SurplusIndP, IndType, IndexShape, WakeShape, Cells, CellOK, Sites, SiteOK, WriterShape, WriterPhase, ObjDistinct, EffW, Max, Min

THEOREM URowJ == SurplusIndP /\ URow => SurplusIndP'
  BY SurplusConsts DEF URow, SurplusIndP, IndType, IndexShape, WakeShape, Cells, CellOK, Sites, SiteOK, WriterShape, WriterPhase, ObjDistinct, EffW, Max, Min

THEOREM EndWakeJ == SurplusIndP /\ EndWake => SurplusIndP'
  BY SurplusConsts DEF EndWake, SurplusIndP, IndType, IndexShape, WakeShape, Cells, CellOK, Sites, SiteOK, WriterShape, WriterPhase, ObjDistinct, EffW, Max, Min

THEOREM RowJ == SurplusIndP /\ Row => SurplusIndP'
<1> SUFFICES ASSUME SurplusIndP, Row PROVE SurplusIndP'
  OBVIOUS
<1> USE SurplusConsts
<1>0 /\ IndType /\ IndexShape /\ WakeShape /\ Cells /\ Sites /\ WriterShape /\ ObjDistinct
  BY DEF SurplusIndP
<1>T /\ buf \in Seq(CellType) /\ sites \in Seq(SiteType)
     /\ wi \in Nat /\ cr \in Nat /\ rows \in 0 .. M /\ objs \in Nat /\ uObj \in Nat
     /\ closed \in BOOLEAN /\ bump \in BOOLEAN /\ wake \in Int /\ wake >= -1 /\ M \in Nat
  BY <1>0 DEF IndType
<1> USE <1>T
<1> DEFINE c == wi
           p == Item(rows + 1)
           old == IF c < Len(buf) THEN buf[c + 1]
                  ELSE [st |-> "pending", pay |-> None, lis |-> FALSE, by |-> "row",
                        rd |-> {}, obj |-> 0, wr |-> 0]
           w == [old EXCEPT !.pay = p, !.wr = @ + 1, !.st = "resolved"]
           eager == old.lis \/ IsText(p)
           new == IF eager THEN [w EXCEPT !.st = "init", !.rd = Reads(w.pay), !.obj = objs + 1] ELSE w
<1>1 /\ ~closed /\ wake = -1 /\ rows < M /\ ~bump /\ EffW = wi /\ wi = rows
     /\ cr = Len(sites) /\ Len(buf) = Max(wi, cr) /\ wi <= Len(buf)
  BY <1>0 DEF Row, WakeShape, IndexShape, EffW
<1>2 /\ old \in CellType /\ old.st = "pending" /\ old.wr = 0 /\ old.pay = None /\ old.by \in {"row", "early"}
     /\ old.rd = {} /\ old.obj = 0 /\ old.lis \in BOOLEAN
  <2>1 CASE c < Len(buf)
    BY <2>1, <1>0, <1>1 DEF Cells, CellOK, CellType
  <2>2 CASE ~(c < Len(buf))
    BY <2>2 DEF CellType, Payloads, CellStates, Bys, None
  <2> QED BY <2>1, <2>2
<1>2a /\ ~ReadsU(p) /\ Reads(p) = (IF rows + 1 \in Recs THEN {<<"def", rows + 1>>} ELSE {})
      /\ Expected(c) = p /\ (IsText(p) <=> rows + 1 \notin Recs) /\ p \in Payloads
  <2>1 Reads(p) = IF rows + 1 \in Recs THEN {<<"def", rows + 1>>} ELSE {}
    BY DEF Reads, Item
  <2>2 ~ReadsU(p) BY <2>1 DEF ReadsU, UChunk
  <2>3 Expected(c) = p BY <1>1 DEF Expected
  <2>4 IsText(p) <=> rows + 1 \notin Recs BY DEF IsText, Item
  <2>5 p \in Payloads BY <1>1 DEF Payloads
  <2> QED BY <2>1, <2>2, <2>3, <2>4, <2>5
<1>3 /\ buf' = IF c < Len(buf) THEN [buf EXCEPT ![c + 1] = new] ELSE Append(buf, new)
     /\ objs' = IF eager THEN objs + 1 ELSE objs
     /\ uSt' = uSt /\ uObj' = uObj
     /\ wake' = IF old.lis THEN c ELSE -1
     /\ wi' = (IF old.lis THEN wi ELSE wi + 1) /\ bump' = old.lis
     /\ rows' = rows + 1
     /\ UNCHANGED <<cr, closed, sites>>
  BY <1>1, <1>2, <1>2a DEF Row, Fill, Inited, NewObjs, InitU, After
<1>4 /\ new.wr = 1 /\ new.pay = p /\ new.by = old.by /\ new.lis = old.lis
     /\ new.st = IF eager THEN "init" ELSE "resolved"
     /\ new.rd = (IF eager THEN Reads(p) ELSE {}) /\ new.obj = (IF eager THEN objs + 1 ELSE 0)
  BY <1>2 DEF CellType
<1>5 /\ Len(buf') = IF c < Len(buf) THEN Len(buf) ELSE Len(buf) + 1
     /\ EffW' = wi + 1
     /\ buf'[c + 1] = new
     /\ \A i \in 1 .. Len(buf) : i # c + 1 => buf'[i] = buf[i]
     /\ buf' \in Seq(CellType)
  <2>1 new \in CellType
    BY <1>2, <1>2a, <1>4 DEF CellType, Payloads, CellStates, Bys, Chunks, Item, Reads
  <2> QED BY <1>3, <1>1, <2>1 DEF EffW
<1>6 IndType'
  <2>1 buf' \in Seq(CellType) /\ sites' \in Seq(SiteType) BY <1>3, <1>5
  <2>2 wi' \in Nat /\ cr' \in Nat /\ rows' \in 0 .. M /\ objs' \in Nat /\ uObj' \in Nat
    BY <1>1, <1>3
  <2>3 closed' \in BOOLEAN /\ bump' \in BOOLEAN /\ uSt' \in {"none", "resolved", "init"}
    BY <1>0, <1>2, <1>3 DEF IndType
  <2>4 wake' \in Int /\ wake' >= -1 BY <1>3
  <2> QED BY <2>1, <2>2, <2>3, <2>4 DEF IndType
<1>7 IndexShape'
  BY <1>0, <1>1, <1>3, <1>5 DEF IndexShape, Max, Min
<1>8 WakeShape'
  BY <1>1, <1>3, <1>5 DEF WakeShape
<1>9 Cells'
  <2> SUFFICES ASSUME NEW d \in 0 .. Len(buf') - 1 PROVE CellOK(d, buf[d + 1])'
    BY DEF Cells
  <2>1 CASE d = c
    <3>1 d < EffW' /\ d < M BY <2>1, <1>1, <1>5
    <3> QED BY <3>1, <1>2, <1>2a, <1>3, <1>4, <1>5, <2>1 DEF CellOK
  <2>2 CASE d # c
    <3>0 d \in 0 .. Len(buf) - 1 BY <2>2, <1>5, <1>1
    <3>1 buf'[d + 1] = buf[d + 1] BY <3>0, <1>5, <2>2
    <3>2 CellOK(d, buf[d + 1]) BY <3>0, <1>0 DEF Cells
    <3>3 d < wi + 1 <=> d < wi BY <2>2, <1>1
    <3> QED BY <3>1, <3>2, <3>3, <1>1, <1>3, <1>5, <2>2 DEF CellOK, EffW
  <2> QED BY <2>1, <2>2
<1>10 Sites'
  BY <1>0, <1>3 DEF Sites, SiteOK
<1>11 WriterShape'
  <2>1 c < M BY <1>1
  <2>2 Len(buf') > M <=> Len(buf) > M BY <2>1, <1>5
  <2>3 Len(buf) > M => buf'[M + 1] = buf[M + 1] BY <2>1, <1>5
  <2> QED BY <1>0, <1>3, <2>2, <2>3 DEF WriterShape, WriterPhase
<1>12 ObjDistinct'
  <2>1 ObjBound BY ObjBoundL
  <2>3 buf'[c + 1].obj = IF eager THEN objs + 1 ELSE 0 BY <1>4, <1>5
  <2>4 \A i \in 1 .. Len(buf') : i # c + 1 => i \in 1 .. Len(buf) BY <1>5, <1>1
  <2> QED BY <1>0, <2>1, <2>3, <2>4, <1>1, <1>3, <1>5 DEF ObjDistinct, ObjBound
<1> QED BY <1>6, <1>7, <1>8, <1>9, <1>10, <1>11, <1>12 DEF SurplusIndP

THEOREM CloseJ == SurplusIndP /\ Close => SurplusIndP'
<1> SUFFICES ASSUME SurplusIndP, Close PROVE SurplusIndP'
  OBVIOUS
<1> USE SurplusConsts
<1>0 /\ IndType /\ IndexShape /\ WakeShape /\ Cells /\ Sites /\ WriterShape /\ ObjDistinct
  BY DEF SurplusIndP
<1>T /\ buf \in Seq(CellType) /\ sites \in Seq(SiteType)
     /\ wi \in Nat /\ cr \in Nat /\ rows \in 0 .. M /\ objs \in Nat /\ uObj \in Nat
     /\ closed \in BOOLEAN /\ bump \in BOOLEAN /\ wake \in Int /\ wake >= -1 /\ M \in Nat
     /\ uSt \in {"none", "resolved", "init"}
  BY <1>0 DEF IndType
<1> USE <1>T
<1> DEFINE c == wi
           p == Term
           old == IF c < Len(buf) THEN buf[c + 1]
                  ELSE [st |-> "pending", pay |-> None, lis |-> FALSE, by |-> "close",
                        rd |-> {}, obj |-> 0, wr |-> 0]
           w == [old EXCEPT !.pay = p, !.wr = @ + 1, !.st = "resolved"]
           eager == old.lis
           wu == eager /\ Ret # "none"
           wo == eager /\ Ret = "ref"
           new == IF eager THEN [w EXCEPT !.st = "init", !.rd = Reads(w.pay), !.obj = objs + 1] ELSE w
<1>1 /\ ~closed /\ wake = -1 /\ rows = M /\ ~bump /\ EffW = wi /\ wi = M
     /\ cr = Len(sites) /\ Len(buf) = Max(wi, cr) /\ wi <= Len(buf)
     /\ (Ret = "none" \/ uSt # "none")
  BY <1>0 DEF Close, WakeShape, IndexShape, EffW
<1>2 /\ old \in CellType /\ old.st = "pending" /\ old.wr = 0 /\ old.pay = None
     /\ old.by \in {"close", "early"}
     /\ old.rd = {} /\ old.obj = 0 /\ old.lis \in BOOLEAN
  <2>1 CASE c < Len(buf)
    BY <2>1, <1>0, <1>1 DEF Cells, CellOK, CellType
  <2>2 CASE ~(c < Len(buf))
    BY <2>2 DEF CellType, Payloads, CellStates, Bys, None
  <2> QED BY <2>1, <2>2
<1>2b uSt = (IF Ret = "none" THEN "none" ELSE "resolved") /\ uObj = 0
  <2>1 ~(Len(buf) > M /\ buf[M + 1].st = "init") BY <1>1, <1>2
  <2> QED BY <2>1, <1>1, <1>0 DEF WriterShape, WriterPhase
<1>2a /\ ReadsU(p) = (Ret # "none") /\ Expected(c) = p /\ ~IsText(p) /\ p \in Payloads
      /\ Reads(p) \subseteq Chunks
      /\ NewObjs(p) = (IF Ret = "ref" THEN 2 ELSE 1)
  <2>1 ReadsU(p) = (Ret # "none") BY DEF ReadsU, Reads, UChunk, Term
  <2>2 Expected(c) = p BY <1>1 DEF Expected
  <2>3 ~IsText(p) /\ p \in Payloads BY DEF IsText, Term, Payloads
  <2>4 Reads(p) \subseteq Chunks BY DEF Reads, Term, Chunks
  <2>5 NewObjs(p) = (IF Ret = "ref" THEN 2 ELSE 1) BY <2>1, <1>2b DEF NewObjs, MakesObj
  <2> QED BY <2>1, <2>2, <2>3, <2>4, <2>5
<1>3 /\ buf' = IF c < Len(buf) THEN [buf EXCEPT ![c + 1] = new] ELSE Append(buf, new)
     /\ objs' = objs + (IF eager THEN (IF Ret = "ref" THEN 2 ELSE 1) ELSE 0)
     /\ uSt' = (IF wu THEN "init" ELSE uSt)
     /\ uObj' = (IF wo THEN objs + 2 ELSE uObj)
     /\ wake' = (IF old.lis THEN c ELSE -1)
     /\ wi' = (IF old.lis THEN wi ELSE wi + 1) /\ bump' = old.lis
     /\ closed' = TRUE
     /\ UNCHANGED <<cr, rows, sites>>
  BY <1>1, <1>2, <1>2a, <1>2b DEF Close, Fill, Inited, InitU, After, MakesObj
<1>4 /\ new.wr = 1 /\ new.pay = p /\ new.by = old.by /\ new.lis = old.lis
     /\ new.st = (IF eager THEN "init" ELSE "resolved")
     /\ new.rd = (IF eager THEN Reads(p) ELSE {}) /\ new.obj = (IF eager THEN objs + 1 ELSE 0)
  BY <1>2 DEF CellType
<1>5 /\ Len(buf') = (IF c < Len(buf) THEN Len(buf) ELSE Len(buf) + 1)
     /\ EffW' = M + 1
     /\ buf'[c + 1] = new
     /\ \A i \in 1 .. Len(buf) : i # c + 1 => buf'[i] = buf[i]
     /\ buf' \in Seq(CellType)
  <2>1 new \in CellType
    BY <1>2, <1>2a, <1>4 DEF CellType, Payloads, CellStates, Bys
  <2> QED BY <1>3, <1>1, <2>1 DEF EffW
<1>6 IndType'
  <2>1 buf' \in Seq(CellType) /\ sites' \in Seq(SiteType) BY <1>3, <1>5
  <2>2 wi' \in Nat /\ cr' \in Nat /\ rows' \in 0 .. M /\ objs' \in Nat /\ uObj' \in Nat
    BY <1>1, <1>3
  <2>3 closed' \in BOOLEAN /\ bump' \in BOOLEAN /\ uSt' \in {"none", "resolved", "init"}
    BY <1>2, <1>3
  <2>4 wake' \in Int /\ wake' >= -1 BY <1>3
  <2> QED BY <2>1, <2>2, <2>3, <2>4 DEF IndType
<1>7 IndexShape'
  BY <1>0, <1>1, <1>3, <1>5 DEF IndexShape, Max, Min
<1>8 WakeShape'
  BY <1>1, <1>3, <1>5 DEF WakeShape
<1>9 Cells'
  <2> SUFFICES ASSUME NEW d \in 0 .. Len(buf') - 1 PROVE CellOK(d, buf[d + 1])'
    BY DEF Cells
  <2>1 CASE d = c
    <3>1 d < EffW' /\ d = M BY <2>1, <1>1, <1>5
    <3> QED BY <3>1, <1>2, <1>2a, <1>3, <1>4, <1>5, <2>1 DEF CellOK
  <2>2 CASE d # c
    <3>0 d \in 0 .. Len(buf) - 1 BY <2>2, <1>5, <1>1
    <3>1 buf'[d + 1] = buf[d + 1] BY <3>0, <1>5, <2>2
    <3>2 CellOK(d, buf[d + 1]) BY <3>0, <1>0 DEF Cells
    <3>3 d < M + 1 <=> d < M BY <2>2, <1>1
    <3>4 objs <= objs' BY <1>3
    <3> QED BY <3>1, <3>2, <3>3, <3>4, <1>1, <1>3, <1>5, <2>2 DEF CellOK, EffW
  <2> QED BY <2>1, <2>2
<1>10 Sites'
  <2>1 objs <= objs' BY <1>3
  <2> QED BY <2>1, <1>0, <1>3 DEF Sites, SiteOK
<1>11 WriterShape'
  <2>1 Len(buf') > M /\ buf'[M + 1] = new BY <1>1, <1>5
  <2>2 WriterPhase' BY <1>2b, <1>3 DEF WriterPhase
  <2>3 (uSt' = "init") = (Ret # "none" /\ Len(buf') > M /\ buf'[M + 1].st = "init")
    BY <2>1, <1>2b, <1>3, <1>4
  <2>4 uObj' = (IF Ret = "ref" /\ uSt' = "init" THEN buf'[M + 1].obj + 1 ELSE 0)
    BY <2>1, <1>2b, <1>3, <1>4
  <2>5 uObj' <= objs' BY <1>2b, <1>3
  <2> QED BY <2>2, <2>3, <2>4, <2>5 DEF WriterShape
<1>12 ObjDistinct'
  <2>1 ObjBound BY ObjBoundL
  <2>3 buf'[c + 1].obj = (IF eager THEN objs + 1 ELSE 0) BY <1>4, <1>5
  <2>4 \A i \in 1 .. Len(buf') : i # c + 1 => i \in 1 .. Len(buf) BY <1>5, <1>1
  <2>5 uObj' = 0 \/ uObj' = objs + 2 BY <1>2b, <1>3
  <2> QED BY <1>0, <2>1, <2>3, <2>4, <2>5, <1>1, <1>3, <1>5 DEF ObjDistinct, ObjBound
<1> QED BY <1>6, <1>7, <1>8, <1>9, <1>10, <1>11, <1>12 DEF SurplusIndP

THEOREM LoopJ == SurplusIndP /\ Loop => SurplusIndP'
<1> SUFFICES ASSUME SurplusIndP, Loop PROVE SurplusIndP'
  OBVIOUS
<1> USE SurplusConsts
<1>0 /\ IndType /\ IndexShape /\ WakeShape /\ Cells /\ Sites /\ WriterShape /\ ObjDistinct
  BY DEF SurplusIndP
<1>T /\ buf \in Seq(CellType) /\ sites \in Seq(SiteType)
     /\ wi \in Nat /\ cr \in Nat /\ rows \in 0 .. M /\ objs \in Nat /\ uObj \in Nat
     /\ closed \in BOOLEAN /\ bump \in BOOLEAN /\ wake \in Int /\ wake >= -1 /\ M \in Nat
  BY <1>0 DEF IndType
<1> USE <1>T
<1> DEFINE c == wi
           old == buf[c + 1]
           w == [old EXCEPT !.pay = Undef, !.wr = @ + 1, !.st = "resolved"]
           eager == old.lis
           new == IF eager THEN [w EXCEPT !.st = "init", !.rd = Reads(w.pay), !.obj = objs + 1] ELSE w
<1>1 /\ closed /\ wake = -1 /\ wi < Len(buf) /\ ~bump /\ EffW = wi
     /\ wi >= M + 1 /\ Len(buf) >= M + 1
  BY <1>0 DEF Loop, WakeShape, IndexShape, EffW, Max
<1>2 /\ old \in CellType /\ old.st = "pending" /\ old.wr = 0 /\ old.pay = None /\ old.by = "early"
     /\ old.rd = {} /\ old.obj = 0
  BY <1>0, <1>1 DEF Cells, CellOK, IndType
<1>3 /\ buf' = [buf EXCEPT ![c + 1] = new]
     /\ objs' = IF eager THEN objs + 1 ELSE objs
     /\ uSt' = uSt /\ uObj' = uObj
     /\ wake' = IF eager THEN c ELSE -1
     /\ wi' = wi + 1 /\ bump' = FALSE
     /\ UNCHANGED <<cr, closed, rows, sites>>
  BY <1>1, <1>2 DEF Loop, Fill, Inited, IsText, Undef, NewObjs, InitU, ReadsU, Reads, UChunk
<1>4 Reads(Undef) = {} /\ ~IsText(Undef) /\ Expected(c) = Undef
  BY <1>1 DEF Reads, Undef, IsText, Expected
<1>5 Len(buf') = Len(buf) /\ EffW' = wi + 1
  BY <1>3 DEF EffW
<1>6 IndType'
  BY <1>0, <1>2, <1>3, <1>4 DEF IndType, CellType, Payloads, CellStates, Undef
<1>7 IndexShape'
  BY <1>0, <1>1, <1>3, <1>5 DEF IndexShape, Max, Min
<1>8 WakeShape'
  BY <1>1, <1>3, <1>5
  DEF WakeShape
<1>9 Cells'
  <2> SUFFICES ASSUME NEW d \in 0 .. Len(buf) - 1 PROVE CellOK(d, buf[d + 1])'
    BY <1>5 DEF Cells
  <2>1 CASE d = c
    <3>1 buf'[d + 1] = new BY <2>1, <1>1, <1>3
    <3>2 /\ new.wr = 1 /\ new.pay = Undef /\ new.by = "early" /\ new.lis = old.lis
         /\ new.st = IF eager THEN "init" ELSE "resolved"
         /\ new.rd = {} /\ new.obj = IF eager THEN objs + 1 ELSE 0
      BY <1>2, <1>4 DEF CellType
    <3>3 d >= M + 1 /\ d < EffW' BY <2>1, <1>1, <1>5
    <3> QED BY <3>1, <3>2, <3>3, <1>3, <1>4, <2>1 DEF CellOK
  <2>2 CASE d # c
    <3>1 buf'[d + 1] = buf[d + 1] BY <1>3, <2>2
    <3>2 CellOK(d, buf[d + 1]) BY <1>0 DEF Cells
    <3>3 d < wi + 1 <=> d < wi BY <2>2, <1>1
    <3> QED BY <3>1, <3>2, <3>3, <1>1, <1>3, <2>2 DEF CellOK, EffW
  <2> QED BY <2>1, <2>2
<1>10 Sites'
  BY <1>0, <1>3 DEF Sites, SiteOK
<1>11 WriterShape'
  <2>1 c # M BY <1>1
  <2>2 buf'[M + 1] = buf[M + 1] BY <2>1, <1>1, <1>3
  <2> QED BY <1>0, <1>3, <1>5, <2>2 DEF WriterShape, WriterPhase
<1>12 ObjDistinct'
  <2>1 ObjBound BY ObjBoundL
  <2>2 \A i \in 1 .. Len(buf) : i # c + 1 => buf'[i] = buf[i] BY <1>3
  <2>3 buf'[c + 1].obj = IF eager THEN objs + 1 ELSE 0 BY <1>1, <1>2, <1>3 DEF CellType
  <2> QED BY <1>0, <2>1, <2>2, <2>3, <1>1, <1>3, <1>5 DEF ObjDistinct, ObjBound
<1> QED BY <1>6, <1>7, <1>8, <1>9, <1>10, <1>11, <1>12 DEF SurplusIndP

THEOREM CallJ == SurplusIndP /\ Call => SurplusIndP'
<1> SUFFICES ASSUME SurplusIndP, Call PROVE SurplusIndP'
  OBVIOUS
<1> USE SurplusConsts
<1>0 /\ IndType /\ IndexShape /\ WakeShape /\ Cells /\ Sites /\ WriterShape /\ ObjDistinct
  BY DEF SurplusIndP
<1>T /\ buf \in Seq(CellType) /\ sites \in Seq(SiteType)
     /\ wi \in Nat /\ cr \in Nat /\ rows \in 0 .. M /\ objs \in Nat /\ uObj \in Nat
     /\ closed \in BOOLEAN /\ bump \in BOOLEAN /\ wake \in Int /\ wake >= -1 /\ M \in Nat
     /\ uSt \in {"none", "resolved", "init"}
  BY <1>0 DEF IndType
<1> USE <1>T
<1> DEFINE n == Len(sites)
           L == Len(buf)
           k == n + 1
<1>1 /\ cr <= L /\ cr <= n /\ ProgramRuns
     /\ wi' = wi /\ closed' = closed /\ rows' = rows /\ uSt' = uSt /\ wake' = wake
     /\ bump' = bump /\ uObj' = uObj
     /\ (~closed => cr = n /\ L = Max(EffW, cr))
     /\ (closed => L = Max(M + 1, cr) /\ cr = Min(n, L) /\ EffW >= M + 1)
  BY <1>0 DEF Call, IndexShape, Max, Min
\* The wake clause of a call at or after the latch.
<1>W closed => ((wake # -1 /\ wake >= M /\ ~Finished) \/ (wake = -1 /\ Finished))
  BY <1>0, <1>1 DEF WakeShape, ProgramRuns, Finished, EffW
<1>E ~closed => (~Finished /\ wake < M)
  BY <1>0, <1>1 DEF WakeShape, Finished, EffW, IndexShape
<1>a CASE cr = L /\ closed
  <2>1 /\ sites' = Append(sites, Site(-1, objs + 1)) /\ objs' = objs + 1 /\ cr' = cr
       /\ buf' = buf
    BY <1>a DEF Call
  <2>2 /\ Site(-1, objs + 1) \in SiteType /\ Site(-1, objs + 1).cell = -1
       /\ Site(-1, objs + 1).obj = objs + 1 /\ ~Site(-1, objs + 1).early
       /\ Site(-1, objs + 1).during = (wake # -1) /\ Site(-1, objs + 1).wc = wake
       /\ Site(-1, objs + 1).fin = Finished
    BY <1>a DEF Site, SiteType, Finished
  <2>3 /\ Len(sites') = k /\ sites'[k] = Site(-1, objs + 1)
       /\ \A j \in 1 .. n : sites'[j] = sites[j]
       /\ sites' \in Seq(SiteType)
    BY <2>1, <2>2
  <2>4 IndType'
    <3>1 objs' \in Nat /\ cr' \in Nat /\ buf' \in Seq(CellType) BY <2>1
    <3>2 wi' \in Nat /\ rows' \in 0 .. M /\ uObj' \in Nat /\ closed' \in BOOLEAN /\ bump' \in BOOLEAN
         /\ uSt' \in {"none", "resolved", "init"} /\ wake' \in Int /\ wake' >= -1
      BY <1>1
    <3>3 sites' \in Seq(SiteType) BY <2>3
    <3> QED BY <3>1, <3>2, <3>3 DEF IndType
  <2>5 IndexShape' BY <2>1, <2>3, <1>a, <1>0, <1>1 DEF IndexShape, Max, Min, EffW
  <2>6 WakeShape' BY <2>1, <1>0, <1>1 DEF WakeShape
  <2>7 Cells'
    <3> SUFFICES ASSUME NEW d \in 0 .. Len(buf') - 1 PROVE CellOK(d, buf[d + 1])'
      BY DEF Cells
    <3>1 CellOK(d, buf[d + 1]) BY <2>1, <1>0 DEF Cells
    <3> QED BY <3>1, <2>1, <1>1 DEF CellOK, EffW
  <2>8 Sites'
    <3> SUFFICES ASSUME NEW j \in 1 .. Len(sites') PROVE SiteOK(j, sites[j])'
      BY DEF Sites
    <3>1 CASE j = k
      <4>1 k > cr BY <1>a, <1>1
      <4> QED BY <3>1, <4>1, <2>1, <2>2, <2>3, <1>W, <1>a DEF SiteOK
    <3>2 CASE j # k
      <4>1 j \in 1 .. n BY <3>2, <2>3
      <4>2 SiteOK(j, sites[j]) BY <4>1, <1>0 DEF Sites
      <4> QED BY <4>1, <4>2, <2>1, <2>3 DEF SiteOK
    <3> QED BY <3>1, <3>2
  <2>9 WriterShape' BY <2>1, <1>0, <1>1 DEF WriterShape, WriterPhase
  <2>10 ObjDistinct'
    <3>1 ObjBound BY ObjBoundL
    <3> QED BY <3>1, <2>1, <2>2, <2>3, <1>0, <1>1 DEF ObjDistinct, ObjBound
  <2> QED BY <2>4, <2>5, <2>6, <2>7, <2>8, <2>9, <2>10 DEF SurplusIndP
<1>b CASE cr = L /\ ~closed
  <2> DEFINE cel == [st |-> "pending", pay |-> None, lis |-> FALSE, by |-> "early",
                     rd |-> {}, obj |-> 0, wr |-> 0]
  <2>1 /\ buf' = Append(buf, cel) /\ sites' = Append(sites, Site(cr, 0))
       /\ cr' = cr + 1 /\ objs' = objs
    BY <1>b DEF Call
  <2>2 /\ Site(cr, 0) \in SiteType /\ Site(cr, 0).cell = cr /\ Site(cr, 0).obj = 0
       /\ Site(cr, 0).early /\ Site(cr, 0).during = (wake # -1) /\ Site(cr, 0).wc = wake
       /\ Site(cr, 0).fin = Finished
    BY <1>b DEF Site, SiteType, Finished
  <2>3 /\ Len(sites') = k /\ sites'[k] = Site(cr, 0)
       /\ \A j \in 1 .. n : sites'[j] = sites[j]
       /\ sites' \in Seq(SiteType)
       /\ cel \in CellType
       /\ Len(buf') = L + 1 /\ buf'[L + 1] = cel /\ \A i \in 1 .. L : buf'[i] = buf[i]
       /\ buf' \in Seq(CellType)
    BY <2>1, <2>2 DEF CellType, Payloads, CellStates, Bys, None
  <2>4 IndType' BY <2>1, <2>3, <1>0, <1>1 DEF IndType
  <2>5 IndexShape' BY <2>1, <2>3, <1>b, <1>0, <1>1 DEF IndexShape, Max, Min, EffW
  <2>6 WakeShape' BY <2>1, <2>3, <1>0, <1>1 DEF WakeShape
  <2>7 Cells'
    <3> SUFFICES ASSUME NEW d \in 0 .. Len(buf') - 1 PROVE CellOK(d, buf[d + 1])'
      BY DEF Cells
    <3>1 CASE d = L
      <4>1 d >= EffW /\ wake # d BY <3>1, <1>b, <1>1, <1>0 DEF WakeShape, Max
      <4>2 ~IsText(None) BY DEF IsText, None
      <4>3 EffW' = EffW BY <1>1 DEF EffW
      <4>4 buf'[d + 1] = cel BY <3>1, <2>3
      <4>5 ~(d < EffW') /\ wake' # d BY <4>1, <1>1 DEF EffW
      <4>6 cel.by \in (IF d < M THEN {"row", "early"} ELSE IF d = M THEN {"close", "early"} ELSE {"early"})
        OBVIOUS
      <4>7 cel.wr = 0 /\ cel.pay = None /\ cel.st = "pending" /\ cel.by = "early" /\ cel.rd = {} /\ cel.obj = 0
        OBVIOUS
      <4> QED BY <4>2, <4>4, <4>5, <4>6, <4>7 DEF CellOK
    <3>2 CASE d # L
      <4>1 d \in 0 .. L - 1 BY <3>2, <2>3
      <4>2 CellOK(d, buf[d + 1]) BY <4>1, <1>0 DEF Cells
      <4> QED BY <4>1, <4>2, <2>1, <2>3, <1>1 DEF CellOK, EffW
    <3> QED BY <3>1, <3>2
  <2>8 Sites'
    <3> SUFFICES ASSUME NEW j \in 1 .. Len(sites') PROVE SiteOK(j, sites[j])'
      BY DEF Sites
    <3>1 CASE j = k
      BY <3>1, <2>1, <2>2, <2>3, <1>E, <1>b, <1>1 DEF SiteOK
    <3>2 CASE j # k
      <4>1 j \in 1 .. n /\ j <= cr BY <3>2, <2>3, <1>b, <1>1
      <4>2 SiteOK(j, sites[j]) BY <4>1, <1>0 DEF Sites
      <4> QED BY <4>1, <4>2, <2>1, <2>3 DEF SiteOK
    <3> QED BY <3>1, <3>2
  <2>9 WriterShape'
    <3>1 Len(buf') > M /\ buf'[M + 1].st = "init" => Len(buf) > M /\ buf'[M + 1] = buf[M + 1]
      BY <2>3
    <3>2 Len(buf) > M => buf'[M + 1] = buf[M + 1] BY <2>3
    <3> QED BY <3>1, <3>2, <2>1, <1>0, <1>1 DEF WriterShape, WriterPhase
  <2>10 ObjDistinct'
    <3>1 ObjBound BY ObjBoundL
    <3> QED BY <3>1, <2>1, <2>2, <2>3, <1>0, <1>1 DEF ObjDistinct, ObjBound
  <2> QED BY <2>4, <2>5, <2>6, <2>7, <2>8, <2>9, <2>10 DEF SurplusIndP
<1>c CASE cr # L
  <2>1 /\ buf' = buf /\ sites' = Append(sites, Site(cr, 0))
       /\ cr' = cr + 1 /\ objs' = objs
    BY <1>c DEF Call
  <2>0 /\ cr = n /\ cr < L
       /\ (closed => L = M + 1)
    BY <1>c, <1>1 DEF Max, Min
  <2>2 /\ Site(cr, 0) \in SiteType /\ Site(cr, 0).cell = cr /\ Site(cr, 0).obj = 0
       /\ Site(cr, 0).early = ~closed /\ Site(cr, 0).during = (wake # -1) /\ Site(cr, 0).wc = wake
       /\ Site(cr, 0).fin = Finished
    BY DEF Site, SiteType, Finished
  <2>3 /\ Len(sites') = k /\ sites'[k] = Site(cr, 0)
       /\ \A j \in 1 .. n : sites'[j] = sites[j]
       /\ sites' \in Seq(SiteType)
    BY <2>1, <2>2
  <2>4 IndType' BY <2>1, <2>3, <1>0, <1>1 DEF IndType
  <2>5 IndexShape' BY <2>0, <2>1, <2>3, <1>0, <1>1 DEF IndexShape, Max, Min, EffW
  <2>6 WakeShape' BY <2>1, <1>0, <1>1 DEF WakeShape
  <2>7 Cells'
    <3> SUFFICES ASSUME NEW d \in 0 .. Len(buf') - 1 PROVE CellOK(d, buf[d + 1])'
      BY DEF Cells
    <3>1 CellOK(d, buf[d + 1]) BY <2>1, <1>0 DEF Cells
    <3> QED BY <3>1, <2>1, <1>1 DEF CellOK, EffW
  <2>8 Sites'
    <3> SUFFICES ASSUME NEW j \in 1 .. Len(sites') PROVE SiteOK(j, sites[j])'
      BY DEF Sites
    <3>1 CASE j = k
      <4>1 k <= cr' /\ (closed => k <= M + 1) BY <2>0, <2>1
      <4> QED BY <3>1, <4>1, <2>1, <2>2, <2>3, <1>E, <1>W, <1>1 DEF SiteOK
    <3>2 CASE j # k
      <4>1 j \in 1 .. n /\ j <= cr BY <3>2, <2>3, <2>0
      <4>2 SiteOK(j, sites[j]) BY <4>1, <1>0 DEF Sites
      <4> QED BY <4>1, <4>2, <2>1, <2>3 DEF SiteOK
    <3> QED BY <3>1, <3>2
  <2>9 WriterShape' BY <2>1, <1>0, <1>1 DEF WriterShape, WriterPhase
  <2>10 ObjDistinct'
    <3>1 ObjBound BY ObjBoundL
    <3> QED BY <3>1, <2>1, <2>2, <2>3, <1>0, <1>1 DEF ObjDistinct, ObjBound
  <2> QED BY <2>4, <2>5, <2>6, <2>7, <2>8, <2>9, <2>10 DEF SurplusIndP
<1> QED BY <1>a, <1>b, <1>c

THEOREM ThenJ == ASSUME SurplusIndP, NEW k \in 1 .. Len(sites), Then(k) PROVE SurplusIndP'
<1> USE SurplusConsts
<1>0 /\ IndType /\ IndexShape /\ WakeShape /\ Cells /\ Sites /\ WriterShape /\ ObjDistinct
  BY DEF SurplusIndP
<1>T /\ buf \in Seq(CellType) /\ sites \in Seq(SiteType)
     /\ wi \in Nat /\ cr \in Nat /\ rows \in 0 .. M /\ objs \in Nat /\ uObj \in Nat
     /\ closed \in BOOLEAN /\ bump \in BOOLEAN /\ wake \in Int /\ wake >= -1 /\ M \in Nat
     /\ uSt \in {"none", "resolved", "init"}
  BY <1>0 DEF IndType
<1> USE <1>T
<1> DEFINE c == sites[k].cell
           old == buf[c + 1]
<1>1 /\ c # -1 /\ k <= cr /\ c = k - 1 /\ c \in 0 .. Len(buf) - 1
     /\ old \in CellType /\ CellOK(c, old)
     /\ wi' = wi /\ cr' = cr /\ closed' = closed /\ rows' = rows /\ sites' = sites
     /\ wake' = wake /\ bump' = bump
  <2>1 c # -1 BY DEF Then
  <2>2 SiteOK(k, sites[k]) BY <1>0 DEF Sites
  <2>3 k <= cr /\ c = k - 1 BY <2>1, <2>2 DEF SiteOK
  <2>4 cr <= Len(buf) BY <1>0 DEF IndexShape, Max, Min
  <2>5 c \in 0 .. Len(buf) - 1 BY <2>3, <2>4
  <2>6 CellOK(c, old) BY <2>5, <1>0 DEF Cells
  <2> QED BY <2>1, <2>3, <2>5, <2>6 DEF Then
<1>a CASE old.st = "pending" /\ ~old.lis
  <2> DEFINE new == [old EXCEPT !.lis = TRUE]
  <2>1 /\ buf' = [buf EXCEPT ![c + 1] = new] /\ objs' = objs /\ uSt' = uSt /\ uObj' = uObj
    BY <1>a, <1>1 DEF Then
  <2>2 /\ new \in CellType /\ new.st = "pending" /\ new.lis
       /\ new.wr = old.wr /\ new.pay = old.pay /\ new.by = old.by /\ new.rd = old.rd /\ new.obj = old.obj
    BY <1>a, <1>1 DEF CellType
  <2>3 /\ Len(buf') = Len(buf) /\ buf'[c + 1] = new
       /\ \A i \in 1 .. Len(buf) : i # c + 1 => buf'[i] = buf[i]
       /\ buf' \in Seq(CellType)
    BY <2>1, <2>2, <1>1
  <2>4 wake # c BY <1>a, <1>1 DEF CellOK
  <2>5 IndType' BY <2>1, <2>3, <1>0, <1>1 DEF IndType
  <2>6 IndexShape' BY <2>3, <1>0, <1>1 DEF IndexShape, EffW
  <2>7 WakeShape' BY <2>3, <1>0, <1>1 DEF WakeShape
  <2>8 Cells'
    <3> SUFFICES ASSUME NEW d \in 0 .. Len(buf') - 1 PROVE CellOK(d, buf[d + 1])'
      BY DEF Cells
    <3>0 EffW' = EffW BY <1>1 DEF EffW
    <3>1 CASE d = c
      BY <3>0, <3>1, <2>1, <2>2, <2>3, <2>4, <1>1, <1>a DEF CellOK
    <3>2 CASE d # c
      <4>1 CellOK(d, buf[d + 1]) BY <2>3, <1>0 DEF Cells
      <4> QED BY <3>0, <4>1, <3>2, <2>1, <2>3, <1>1 DEF CellOK
    <3> QED BY <3>1, <3>2
  <2>9 Sites' BY <2>1, <1>0, <1>1 DEF Sites, SiteOK
  <2>10 WriterShape'
    <3>1 Len(buf) > M => buf'[M + 1].st = buf[M + 1].st /\ buf'[M + 1].obj = buf[M + 1].obj
      <4> SUFFICES ASSUME Len(buf) > M PROVE buf'[M + 1].st = buf[M + 1].st /\ buf'[M + 1].obj = buf[M + 1].obj
        OBVIOUS
      <4>1 CASE c = M BY <4>1, <2>2, <2>3, <1>a
      <4>2 CASE c # M BY <4>2, <2>3, <1>1
      <4> QED BY <4>1, <4>2
    <3> QED BY <3>1, <2>1, <2>3, <1>0, <1>1 DEF WriterShape, WriterPhase
  <2>11 ObjDistinct'
    <3>1 \A i \in 1 .. Len(buf) : buf'[i].obj = buf[i].obj BY <2>2, <2>3
    <3> QED BY <3>1, <2>1, <2>3, <1>0, <1>1 DEF ObjDistinct
  <2> QED BY <2>5, <2>6, <2>7, <2>8, <2>9, <2>10, <2>11 DEF SurplusIndP
<1>b CASE old.st = "resolved"
  <2> DEFINE new == [old EXCEPT !.st = "init", !.rd = Reads(old.pay), !.obj = objs + 1]
             isM == c = M /\ Ret # "none"
  <2>0 /\ c < EffW /\ old.pay = Expected(c) /\ ~old.lis /\ old.wr = 1 /\ old.rd = {} /\ old.obj = 0
       /\ wake # c
    BY <1>b, <1>1 DEF CellOK
  <2>R ReadsU(old.pay) <=> isM
    <3>1 CASE c < M BY <3>1, <2>0 DEF ReadsU, Reads, Expected, Item, UChunk
    <3>2 CASE c = M BY <3>2, <2>0 DEF ReadsU, Reads, Expected, Term, UChunk
    <3>3 CASE c > M
      <4>1 old.pay = Undef BY <3>3, <2>0, <1>1 DEF Expected
      <4>2 Reads(Undef) = {} BY DEF Reads, Undef
      <4> QED BY <4>1, <4>2, <3>3 DEF ReadsU
    <3> QED BY <3>1, <3>2, <3>3, <1>1
  <2>C c = M => closed /\ Len(buf) > M
    BY <2>0, <1>0, <1>1 DEF IndexShape, EffW, Max
  <2>U isM => uSt = "resolved" /\ uObj = 0
    BY <2>C, <1>b, <1>0, <1>1 DEF WriterShape, WriterPhase
  <2>1 /\ buf' = [buf EXCEPT ![c + 1] = new]
       /\ objs' = objs + (IF isM /\ Ret = "ref" THEN 2 ELSE 1)
       /\ uSt' = (IF isM THEN "init" ELSE uSt)
       /\ uObj' = (IF isM /\ Ret = "ref" THEN objs + 2 ELSE uObj)
    BY <1>b, <1>1, <2>R, <2>U DEF Then, Inited, NewObjs, InitU, MakesObj
  <2>2 /\ new \in CellType /\ new.st = "init" /\ new.lis = old.lis
       /\ new.wr = old.wr /\ new.pay = old.pay /\ new.by = old.by /\ new.rd = Reads(old.pay)
       /\ new.obj = objs + 1
    <3>1 old.pay \in Payloads /\ Reads(old.pay) \subseteq Chunks
      <4>1 old.pay \in Payloads BY <1>1 DEF CellType
      <4> QED BY <4>1 DEF Payloads, Reads, Chunks, Item, Term, Undef, None
    <3>2 objs + 1 \in Nat OBVIOUS
    <3>3 old.lis \in BOOLEAN /\ old.wr \in Nat /\ old.by \in Bys BY <1>1 DEF CellType
    <3>4 new = [st |-> "init", pay |-> old.pay, lis |-> old.lis, by |-> old.by,
                rd |-> Reads(old.pay), obj |-> objs + 1, wr |-> old.wr]
      BY <1>1 DEF CellType
    <3> QED BY <3>1, <3>2, <3>3, <3>4 DEF CellType, CellStates
  <2>3 /\ Len(buf') = Len(buf) /\ buf'[c + 1] = new
       /\ \A i \in 1 .. Len(buf) : i # c + 1 => buf'[i] = buf[i]
       /\ buf' \in Seq(CellType)
    BY <2>1, <2>2, <1>1
  <2>5 IndType'
    <3>1 objs' \in Nat /\ uObj' \in Nat /\ uSt' \in {"none", "resolved", "init"} BY <2>1
    <3> QED BY <3>1, <2>3, <1>0, <1>1 DEF IndType
  <2>6 IndexShape' BY <2>3, <1>0, <1>1 DEF IndexShape, EffW
  <2>7 WakeShape' BY <2>3, <1>0, <1>1 DEF WakeShape
  <2>O objs <= objs' BY <2>1
  <2>8 Cells'
    <3> SUFFICES ASSUME NEW d \in 0 .. Len(buf') - 1 PROVE CellOK(d, buf[d + 1])'
      BY DEF Cells
    <3>0 EffW' = EffW BY <1>1 DEF EffW
    <3>1 CASE d = c
      <4>1 ~IsText(old.pay) \/ TRUE OBVIOUS
      <4> QED BY <3>0, <3>1, <2>0, <2>1, <2>2, <2>3, <1>1, <1>b, <2>O DEF CellOK
    <3>2 CASE d # c
      <4>1 CellOK(d, buf[d + 1]) BY <2>3, <1>0 DEF Cells
      <4> QED BY <3>0, <4>1, <3>2, <2>1, <2>3, <1>1, <2>O DEF CellOK
    <3> QED BY <3>1, <3>2
  <2>9 Sites' BY <2>1, <2>O, <1>0, <1>1 DEF Sites, SiteOK
  <2>10 WriterShape'
    <3>1 CASE c = M
      <4>1 Len(buf') > M /\ buf'[M + 1] = new BY <3>1, <2>C, <2>3
      <4>2 WriterPhase' BY <2>1, <1>0, <1>1 DEF WriterShape, WriterPhase
      <4>3 Ret = "none" => uSt = "none" /\ uObj = 0 BY <1>0 DEF WriterShape, WriterPhase
      <4> QED BY <3>1, <4>1, <4>2, <4>3, <2>1, <2>2, <2>U DEF WriterShape
    <3>2 CASE c # M
      <4>1 Len(buf) > M => buf'[M + 1] = buf[M + 1] BY <3>2, <2>3, <1>1
      <4> QED BY <4>1, <3>2, <2>1, <2>3, <2>O, <1>0, <1>1 DEF WriterShape, WriterPhase
    <3> QED BY <3>1, <3>2
  <2>11 ObjDistinct'
    <3>1 ObjBound BY ObjBoundL
    <3>2 uObj' = uObj \/ uObj' = objs + 2 BY <2>1
    <3> QED BY <3>1, <3>2, <2>1, <2>2, <2>3, <2>0, <1>0, <1>1 DEF ObjDistinct, ObjBound
  <2> QED BY <2>5, <2>6, <2>7, <2>8, <2>9, <2>10, <2>11 DEF SurplusIndP
<1>c CASE ~(old.st = "pending" /\ ~old.lis) /\ old.st # "resolved"
  BY <1>c, <1>1 DEF Then
<1> QED BY <1>a, <1>b, <1>c

THEOREM LawsJ == SurplusIndP => /\ CursorLaw /\ SharpCursor /\ SurplusSplit /\ OutcomeLaw
                      /\ OnlyTerminalReadsWriter /\ DistinctSites /\ WriterObject
                      /\ WriteOnce /\ WakeReady /\ CloseMicrostep
<1> SUFFICES ASSUME SurplusIndP
             PROVE /\ CursorLaw /\ SharpCursor /\ SurplusSplit /\ OutcomeLaw
                   /\ OnlyTerminalReadsWriter /\ DistinctSites /\ WriterObject
                   /\ WriteOnce /\ WakeReady /\ CloseMicrostep
  OBVIOUS
<1> USE SurplusConsts
<1>0 /\ IndType /\ IndexShape /\ WakeShape /\ Cells /\ Sites /\ WriterShape /\ ObjDistinct
  BY DEF SurplusIndP
<1>T /\ buf \in Seq(CellType) /\ sites \in Seq(SiteType)
     /\ wi \in Nat /\ cr \in Nat /\ rows \in 0 .. M /\ objs \in Nat /\ uObj \in Nat
     /\ closed \in BOOLEAN /\ bump \in BOOLEAN /\ wake \in Int /\ wake >= -1 /\ M \in Nat
     /\ uSt \in {"none", "resolved", "init"}
  BY <1>0 DEF IndType
<1> USE <1>T
<1>C \A c \in 0 .. Len(buf) - 1 : CellOK(c, buf[c + 1]) BY <1>0 DEF Cells
<1>S \A k \in 1 .. Len(sites) : SiteOK(k, sites[k]) BY <1>0 DEF Sites
<1>X \A c \in 0 .. Len(buf) - 1 : buf[c + 1].st = "init" => c < EffW
  BY <1>C DEF CellOK
<1>1 CursorLaw
  <2>1 \A c \in EffW .. Len(buf) - 1 : buf[c + 1].st = "pending" BY <1>C DEF CellOK, EffW
  <2> QED BY <2>1, <1>0 DEF CursorLaw, IndexShape, EffW, Max, Min
<1>2 SharpCursor BY <1>0 DEF SharpCursor, IndexShape, Max, Min, EffW
<1>3 SurplusSplit
  <2>1 \A c \in M + 1 .. Len(buf) - 1 : buf[c + 1].by = "early" BY <1>C DEF CellOK
  <2>2 \A k \in 1 .. Len(sites) :
         k >= M + 2 => IF sites[k].early THEN sites[k].cell = k - 1 ELSE sites[k].cell = -1
    BY <1>S DEF SiteOK
  <2> QED BY <2>1, <2>2 DEF SurplusSplit
<1>4 OutcomeLaw
  <2>1 \A c \in 0 .. Len(buf) - 1 : buf[c + 1].pay \in {None, Expected(c)} BY <1>C DEF CellOK
  <2>2 \A k \in 1 .. Len(sites) : sites[k].cell = -1 => k >= M + 2
    <3> SUFFICES ASSUME NEW k \in 1 .. Len(sites), sites[k].cell = -1 PROVE k >= M + 2
      OBVIOUS
    <3>1 k > cr BY <1>S DEF SiteOK
    <3>2 closed /\ cr = Len(buf) /\ Len(buf) >= M + 1
      BY <3>1, <1>0 DEF IndexShape, Max, Min
    <3> QED BY <3>1, <3>2
  <2>3 \A k \in 1 .. Len(sites) : sites[k].cell # -1 => sites[k].cell = k - 1 /\ k <= cr
    BY <1>S DEF SiteOK
  <2>4 cr <= Len(buf) BY <1>0 DEF IndexShape, Max, Min
  <2>5 \A k \in 1 .. Len(sites) : Out(k) \in {None, Expected(k - 1)}
    <3> SUFFICES ASSUME NEW k \in 1 .. Len(sites) PROVE Out(k) \in {None, Expected(k - 1)}
      OBVIOUS
    <3>1 CASE sites[k].cell = -1
      <4>1 k - 1 > M BY <3>1, <2>2
      <4> QED BY <4>1, <3>1 DEF Out, Expected
    <3>2 CASE sites[k].cell # -1
      <4>1 sites[k].cell = k - 1 /\ k - 1 \in 0 .. Len(buf) - 1 BY <3>2, <2>3, <2>4
      <4> QED BY <4>1, <3>2, <2>1 DEF Out
    <3> QED BY <3>1, <3>2
  <2> QED BY <2>1, <2>2, <2>3, <2>5 DEF OutcomeLaw
<1>5 OnlyTerminalReadsWriter
  <2> SUFFICES ASSUME NEW c \in 0 .. Len(buf) - 1
               PROVE /\ (UChunk \in buf[c + 1].rd \/ buf[c + 1].pay = Term) => c = M
                     /\ UChunk \in buf[c + 1].rd => uSt = "init"
                     /\ c < M => buf[c + 1].rd \subseteq {<<"def", c + 1>>}
                     /\ c > M => buf[c + 1].rd = {}
    BY DEF OnlyTerminalReadsWriter
  <2>1 CellOK(c, buf[c + 1]) BY <1>C
  <2>2 buf[c + 1].pay \in {None, Expected(c)} BY <2>1 DEF CellOK
  <2>3 buf[c + 1].rd # {} => buf[c + 1].st = "init" /\ buf[c + 1].pay = Expected(c)
                             /\ buf[c + 1].rd = Reads(Expected(c))
    BY <2>1, <1>X DEF CellOK
  <2>4 CASE c < M
    <3>1 Expected(c) = Item(c + 1) BY <2>4 DEF Expected
    <3>2 Reads(Item(c + 1)) \subseteq {<<"def", c + 1>>} BY DEF Reads, Item
    <3>3 Item(c + 1) # Term /\ None # Term /\ ~(UChunk \in {<<"def", c + 1>>})
      BY DEF Item, Term, None, UChunk
    <3> QED BY <2>4, <2>2, <2>3, <3>1, <3>2, <3>3
  <2>5 CASE c > M
    <3>1 Expected(c) = Undef BY <2>5 DEF Expected
    <3>2 Reads(Undef) = {} BY DEF Reads, Undef
    <3>3 Undef # Term /\ None # Term BY DEF Undef, Term, None
    <3> QED BY <2>5, <2>2, <2>3, <3>1, <3>2, <3>3
  <2>6 CASE c = M
    <3>1 Expected(c) = Term BY <2>6 DEF Expected
    <3>2 UChunk \in Reads(Term) => Ret # "none" BY DEF Reads, Term, UChunk
    <3>3 Len(buf) > M BY <2>6
    <3> QED BY <2>6, <2>3, <3>1, <3>2, <3>3, <1>0 DEF WriterShape
  <2> QED BY <2>4, <2>5, <2>6
<1>6 DistinctSites
  <2> DEFINE os == [i \in 1 .. Len(buf) |-> buf[i].obj] \o [k \in 1 .. Len(sites) |-> sites[k].obj]
                   \o <<uObj>>
             lb == Len(buf)
             ls == Len(sites)
  <2>1 /\ Len(os) = lb + ls + 1
       /\ \A i \in 1 .. lb : os[i] = buf[i].obj
       /\ \A i \in lb + 1 .. lb + ls : os[i] = sites[i - lb].obj
       /\ os[lb + ls + 1] = uObj
    OBVIOUS
  <2>2 \A j, k \in 1 .. ls : j # k /\ sites[j].cell # -1 => sites[j].cell # sites[k].cell
    BY <1>S DEF SiteOK
  <2>3 \A i, j \in 1 .. Len(os) : i # j /\ os[i] # 0 => os[i] # os[j]
    <3> SUFFICES ASSUME NEW i \in 1 .. Len(os), NEW j \in 1 .. Len(os), i # j, os[i] # 0
                 PROVE os[i] # os[j]
      OBVIOUS
    <3>1 ObjBound BY ObjBoundL DEF SurplusIndP
    <3> QED BY <2>1, <3>1, <1>0 DEF ObjDistinct, ObjBound
  <2> QED BY <2>2, <2>3 DEF DistinctSites
<1>7 WriterObject
  <2>1 uSt = "init" => Len(buf) > M /\ buf[M + 1].st = "init" BY <1>0 DEF WriterShape
  <2>2 uSt = "init" => buf[M + 1].obj \in 1 .. objs
    BY <2>1, <1>C DEF CellOK
  <2> QED BY <2>1, <2>2, <1>0 DEF WriterObject, WriterShape
<1>8 WriteOnce
  <2> SUFFICES ASSUME NEW c \in 0 .. Len(buf) - 1
               PROVE /\ buf[c + 1].wr <= 1
                     /\ (buf[c + 1].wr = 1) = (c < wi \/ (c = wi /\ bump /\ wake = c))
    BY DEF WriteOnce
  <2>1 CellOK(c, buf[c + 1]) BY <1>C
  <2>2 (buf[c + 1].wr = 1) = (c < EffW) /\ buf[c + 1].wr \in {0, 1} BY <2>1 DEF CellOK
  <2>3 bump => wake = wi BY <1>0 DEF WakeShape
  <2> QED BY <2>2, <2>3 DEF EffW
<1>9 WakeReady
  <2> SUFFICES ASSUME wake # -1
               PROVE /\ wake < Len(buf) /\ buf[wake + 1].st = "init" /\ buf[wake + 1].lis
                     /\ bump => wake = wi /\ wake <= M
                     /\ ~bump => closed /\ wake = wi - 1 /\ wake > M
    BY DEF WakeReady
  <2>1 wake \in 0 .. Len(buf) - 1 BY <1>0 DEF WakeShape
  <2>2 CellOK(wake, buf[wake + 1]) BY <2>1, <1>C
  <2> QED BY <2>1, <2>2, <1>0 DEF WakeShape, CellOK
<1>10 CloseMicrostep BY <1>S DEF CloseMicrostep, SiteOK
<1> QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9, <1>10

THEOREM StutterJ == SurplusIndP /\ UNCHANGED vars => SurplusIndP'
  BY DEF vars, SurplusIndP, IndType, IndexShape, WakeShape, Cells, CellOK, Sites, SiteOK, WriterShape, WriterPhase, ObjDistinct, EffW, Max, Min

THEOREM StepJ == SurplusIndP /\ [Next]_vars => SurplusIndP'
<1> SUFFICES ASSUME SurplusIndP, [Next]_vars PROVE SurplusIndP'
  OBVIOUS
<1>1 CASE Row BY <1>1, RowJ
<1>2 CASE URow BY <1>2, URowJ
<1>3 CASE Close BY <1>3, CloseJ
<1>4 CASE Loop BY <1>4, LoopJ
<1>5 CASE EndWake BY <1>5, EndWakeJ
<1>6 CASE Call BY <1>6, CallJ
<1>7 CASE \E k \in 1 .. Len(sites) : Then(k) BY <1>7, ThenJ
<1>8 CASE UNCHANGED vars BY <1>8, StutterJ
<1> QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8 DEF Next

(* Every state of Spec satisfies the ten laws, for every admitted constant.
   @ref LLP 0155#b13 *)
THEOREM SafetyAlways == Spec => []ProvedLaws
<1>1 SurplusIndP => ProvedLaws BY LawsJ DEF ProvedLaws
<1> QED BY <1>1, InitJ, StepJ, PTL DEF Spec
=============================================================================
