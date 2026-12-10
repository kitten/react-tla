---- MODULE WireCut ----
EXTENDS WireMatch

\* K4 cut admission for the LLP 0173 B11 deletion, over the live runs Bg
\* and Sm of WireMatch. K4Cut is a Bg import write that reports
\* backpressure on a removed key while a kept import is still queued.
\* - K4CutEnter: Sm stands still and keeps the relation. Bg is in its
\*   regular phase with the latch false. Sm still owes an import of its
\*   flush, and that import is the renamed kept import that the Bg latch
\*   skipped.
\* - SOwesKeep: Sm leaves that state only by writing the import.
\* - SmAloneBreaks: Sm cannot write it while Bg adds no kept wire entry.
\* - LatchOneReg: Bg writes at most one regular row, R, in this flush.
\* - K4MustCut: when Bg writes R while Sm owes an import, no Sm step and no
\*   stutter keeps the relation. So the product must cut there.
\* - K4Witness: a kept set that keeps the backpressure key whenever a kept
\*   import is still queued (K4W, the K4 of the 2404833 B12 witness) has
\*   no K4Cut step. That write is matched with the renamed skipped set.
\* WireCutOwe proves SOwesKeep, SmAloneBreaks and K4MustCut.
\* Premises, not derived here: PhL (the producers are in lockstep before
\* the write) and bjob # "none". These are step lemmas: no run of the
\* product, no reachability of a cut in it, and no follower totality.

WWC == INSTANCE WireCount WITH Kp <- LAMBDA e : e.tag = "reg" \/ e.json[1][2][2] \in KK,
                               Mt <- LAMBDA e, d : d.tag = e.tag /\ (e.tag = "imp" => d.json = e.json)
WPC == INSTANCE WireCount WITH Kp <- LAMBDA r : r.ref[2] \in KK,
                               Mt <- LAMBDA r, s : s.ref = r.ref /\ s.id = sg[r.id]

KeptIn(q) == \E k \in DOMAIN q : q[k].ref[2] \in KK
\* Removed backpressure with kept imports remaining.
K4Cut ==
  /\ B!FlushImp /\ bncap' = FALSE
  /\ Head(bimp).ref[2] \notin KK /\ KeptIn(Tail(bimp))
\* Sm is in the import loop of a flush with an import to write.
SOwes == scpc = "idle" /\ sph = "imp" /\ sfd /\ sjob # "none" /\ simp # <<>>
\* The producers are in lockstep (premise).
PhL == sph = bph /\ sfd = bfd /\ scpc = bcpc /\ sjob = bjob
\* K4 of the witness: a removed import does not report backpressure while
\* a kept import is still queued.
K4W == B!FlushImp /\ bncap' = FALSE /\ KeptIn(Tail(bimp)) => Head(bimp).ref[2] \in KK

---- \* Facts

USE Inst

LEMMA WWBridge ==
  ASSUME NEW a, NEW b
  PROVE  /\ WW!WR(a, b) <=> WWC!WR(a, b)
         /\ Sq(a) <=> WWC!IsSeq(a)
BY DEF WW!WR, WWC!WR, WW!PW, WWC!PW, WW!Idx, WWC!Idx, WW!KIdx, WWC!KIdx, WW!Inc, WWC!Inc,
       Sq, WWC!IsSeq

LEMMA WPBridge ==
  ASSUME NEW a, NEW b
  PROVE  /\ WP!WR(a, b) <=> WPC!WR(a, b)
         /\ Sq(a) <=> WPC!IsSeq(a)
         /\ WPC!KIdx(a) = {j \in 1 .. Len(a) : a[j].ref[2] \in KK}
BY DEF WP!WR, WPC!WR, WP!PW, WPC!PW, WP!Idx, WPC!Idx, WP!KIdx, WPC!KIdx, WP!Inc, WPC!Inc,
       Sq, WPC!IsSeq

\* The equal-length consequence of WWC!WRCard.
LEMMA WWLen ==
  ASSUME NEW bq, NEW s1, NEW s2, Sq(bq), Sq(s1), Sq(s2), WW!WR(bq, s1), WW!WR(bq, s2)
  PROVE  Len(s1) = Len(s2)
BY WWBridge, WWC!WRCard

\* A Sm step moves its wire by a flush write, by BeginRow, or not at all.
LEMMA SmWire ==
  ASSUME Sm!Next \/ UNCHANGED Sm!vars
  PROVE  Sm!FlushImp \/ Sm!FlushReg \/ Sm!BeginRow \/ swire' = swire
<1>1. CASE Sm!Sched BY <1>1 DEF Sm!Sched, Sm!joinV
<1>2. CASE Sm!BeginWalk BY <1>2 DEF Sm!BeginWalk, Sm!Begin, Sm!joinV
<1>3. CASE Sm!CallerStep BY <1>3 DEF Sm!CallerStep, Sm!joinV
<1>4. CASE Sm!EndWalk BY <1>4 DEF Sm!EndWalk, Sm!joinV
<1>5. CASE Sm!ClientStep BY <1>5 DEF Sm!ClientStep, Sm!joinV
<1>6. CASE Sm!EndClient BY <1>6 DEF Sm!EndClient, Sm!joinV
<1>7. CASE Sm!BeginRead BY <1>7 DEF Sm!BeginRead
<1>8. CASE Sm!Finished \/ UNCHANGED Sm!vars BY <1>8 DEF Sm!Finished, Sm!vars, Sm!joinV
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8
            DEF Sm!Next, Sm!Producer, Sm!Client

---- \* Entering the cut

THEOREM K4CutEnter ==
  ASSUME Ty, WRel, WRelP, IKq, IKp, PhL, bjob # "none", K4Cut, UNCHANGED Sm!vars
  PROVE  /\ WRel' /\ WRelP' /\ IKq' /\ IKp'
         /\ bph' = "reg" /\ bncap' = FALSE /\ SOwes'
         /\ Head(simp').ref[2] \in KK
         /\ \E x \in bskip' \cap KI : Head(simp').id = sg[x]
<1>. DEFINE tb == Tail(bimp)
<1>0. Sq(bimp) /\ Sq(simp) BY DEF Ty
<1>1. WRel' /\ WRelP' /\ IKq' /\ IKp' BY FlushImpRemoved DEF K4Cut
<1>2. /\ bcpc = "idle" /\ bph = "imp" /\ bfd /\ bimp # <<>>
      /\ bph' = "reg" /\ bskip' = {tb[k].id : k \in DOMAIN tb}
  BY DEF K4Cut, B!FlushImp, B!Results
<1>3. /\ simp' = simp /\ sph' = sph /\ sfd' = sfd /\ scpc' = scpc /\ sjob' = sjob
  BY DEF Sm!vars, Sm!callerV, Sm!schedV
<1>4. /\ Sq(tb) /\ DOMAIN tb = 1 .. Len(tb) /\ WP!WR(tb, simp)
  BY <1>0, <1>2, QEnds, SqIs, WP!SeqFacts, WP!WRHeadD DEF WRelP, K4Cut
<1>5. WPC!KIdx(tb) # {} BY <1>4, WPBridge DEF K4Cut, KeptIn
<1>6. /\ simp # <<>>
      /\ \E i \in WPC!KIdx(tb) : Head(simp).ref = tb[i].ref /\ Head(simp).id = sg[tb[i].id]
  BY <1>0, <1>4, <1>5, WPBridge, WPC!WRHeadOf
<1>7. \A k \in DOMAIN tb : IKr(tb[k]) BY <1>0, <1>2, IKrTail DEF IKp
<1>8. \E x \in bskip' \cap KI : Head(simp).id = sg[x] /\ Head(simp).ref[2] \in KK
  BY <1>2, <1>4, <1>6, <1>7, WPBridge DEF IKr
<1>. QED BY <1>1, <1>2, <1>3, <1>6, <1>8 DEF SOwes, PhL, K4Cut

---- \* The regular write

\* With the latch false, a regular write keeps it false and ends the flush.
THEOREM LatchOneReg ==
  ASSUME bncap = FALSE, B!FlushReg
  PROVE  bncap' = FALSE /\ bph' = "end"
BY DEF B!FlushReg, B!Results

---- \* The witness keeps the backpressure key

THEOREM K4Witness ==
  ASSUME Ty, WRel, WRelP, IKq, IKp, K4W, B!FlushImp, bncap' = FALSE, KeptIn(Tail(bimp)),
         Sm!FlushImp, sncap' = FALSE
  PROVE  /\ ~K4Cut
         /\ WRel' /\ WRelP' /\ IKq' /\ IKp'
         /\ sskip' = {sg[x] : x \in bskip' \cap KI}
         /\ bph' = "reg" /\ sph' = "reg"
<1>1. Head(bimp).ref[2] \in KK BY DEF K4W
<1>2. bph' = "reg" /\ sph' = "reg" BY DEF B!FlushImp, B!Results, Sm!FlushImp, Sm!Results
<1>. QED BY <1>1, <1>2, FlushImpKept DEF K4Cut

====
