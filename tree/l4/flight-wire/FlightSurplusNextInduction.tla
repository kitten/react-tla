---------------------- MODULE FlightSurplusNextInduction ----------------------
\* LLP 0155 B13: the strengthened invariant SurplusInd of FlightSurplusNext.
\* The proof that Init and every Next action keep SurplusInd, and that
\* SurplusInd gives the B10 safety laws, is the case analysis of LLP 0155
\* B13, for every M, Recs, Ret and K. This module only checks one step at
\* fixed profiles: StepInit is the initial state and every state of a
\* finite type domain that satisfies SurplusInd, reachable or not, and
\* StepNext takes one Next step from it. A pass is a bounded check, not the
\* proof and not a Q60 bound.
EXTENDS FlightSurplusNext, FiniteSets

VARIABLE stepped \* FALSE before the one checked step, TRUE after it

\* The effective write index: the write index with the owed move of a row
\* or terminal wake.
EffW == wi + (IF bump THEN 1 ELSE 0)

Payloads == {None, Term, Undef} \cup {Item(i) : i \in 1 .. M}
Chunks == {UChunk, <<"rdef", 0>>, <<"tdef", 0>>} \cup {<<"def", i>> : i \in 1 .. M}
CellStates == {"pending", "resolved", "init"}
Bys == {"row", "close", "loop", "early", "late"}
CellType == [st : CellStates, pay : Payloads, lis : BOOLEAN, by : Bys, rd : SUBSET Chunks,
             obj : Nat, wr : Nat]
SiteType == [cell : Int, early : BOOLEAN, during : BOOLEAN, wc : Int, fin : BOOLEAN, obj : Nat]

\* J0: the type.
IndType ==
  /\ buf \in Seq(CellType) /\ sites \in Seq(SiteType)
  /\ wi \in Nat /\ cr \in Nat /\ rows \in 0 .. M /\ objs \in Nat /\ uObj \in Nat
  /\ closed \in BOOLEAN /\ bump \in BOOLEAN
  /\ uSt \in {"none", "resolved", "init"}
  /\ wake \in Int /\ wake >= -1

\* J1: the indexes, for buffer length l and n calls. While open the
\* effective write index counts the item rows; from the latch every item
\* row is in, the terminal is written and the buffer length is fixed.
IndexShape(l, n) ==
  /\ EffW <= l /\ cr <= n
  /\ ~closed => EffW = rows /\ cr = n /\ l = Max(EffW, cr)
  /\ closed => rows = M /\ M + 1 <= EffW /\ l = Max(M + 1, cr) /\ cr = Min(n, l)

\* J2: the wake. A wake runs on an initialized cell with a listener; a row
\* or terminal wake owes the move, a loop wake does not.
WakeShape(l) ==
  /\ wake = -1 => ~bump
  /\ wake # -1 =>
       /\ wake < l
       /\ bump => wake = wi /\ wake <= M
       /\ ~bump => closed /\ wake = wi - 1 /\ wake > M

\* J3: a cell c. The cells before the effective write index are written
\* once with the payload of their index; the others are pending
\* reservations. A cell initializes with the reads of its payload and a
\* new object. A written text cell is initialized; a resolved cell has no
\* listener; the step tag fits the index.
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

\* J4: call k. The calls up to the cursor read the cell of their ordinal
\* minus one; the later calls took the fast path with a new object. A read
\* past M + 1 was made before the latch. A call records the wake that ran,
\* if any, and the close laws of the call at its time.
SiteOK(k, s) ==
  /\ IF k <= cr THEN s.cell = k - 1 /\ s.obj = 0
     ELSE s.cell = -1 /\ ~s.early /\ s.obj \in 1 .. objs
  /\ k <= cr /\ k >= M + 2 => s.early
  /\ s.during = (s.wc # -1)
  /\ s.early => ~s.fin /\ s.wc < M
  /\ ~s.early => (s.during /\ s.wc >= M /\ ~s.fin) \/ (~s.during /\ s.fin)

\* J5: the return writer. U is resolved before the latch, and initialized
\* exactly when the terminal cell is; the record writer's object is the one
\* after the result object of the terminal cell.
WriterPhase ==
  /\ Ret = "none" => uSt = "none"
  /\ Ret # "none" /\ closed => uSt # "none"
WriterShape ==
  /\ WriterPhase
  /\ (uSt = "init") = (Ret # "none" /\ Len(buf) > M /\ buf[M + 1].st = "init")
  /\ uObj = IF Ret = "ref" /\ uSt = "init" THEN buf[M + 1].obj + 1 ELSE 0
  /\ uObj <= objs

\* J6: the objects made are distinct, and objs counts them.
ObjectShape ==
  LET os == [i \in 1 .. Len(buf) |-> buf[i].obj] \o [k \in 1 .. Len(sites) |-> sites[k].obj]
            \o <<uObj>>
      made == {i \in 1 .. Len(os) : os[i] # 0}
  IN /\ \A i, j \in made : i # j => os[i] # os[j]
     /\ \A i \in made : os[i] <= objs
     /\ objs = Cardinality(made)

(* The strengthened invariant: J0-J6 of LLP 0155 B13.
   @ref LLP 0155#b13 *)
SurplusInd ==
  /\ IndType
  /\ IndexShape(Len(buf), Len(sites))
  /\ WakeShape(Len(buf))
  /\ \A c \in 0 .. Len(buf) - 1 : CellOK(c, buf[c + 1])
  /\ \A k \in 1 .. Len(sites) : SiteOK(k, sites[k])
  /\ WriterShape
  /\ ObjectShape

(* The ten safety laws of B10, without the witness device ExcludeWitness.
   @ref LLP 0155#b13 *)
SafetyLaws ==
  /\ CursorLaw /\ SharpCursor /\ SurplusSplit /\ OutcomeLaw /\ OnlyTerminalReadsWriter
  /\ DistinctSites /\ WriterObject /\ WriteOnce /\ WakeReady /\ CloseMicrostep

\* The finite domain of the step check: at most K calls, a buffer of at most
\* Lmax cells and at most MaxObj objects, the most that a profile makes.
Lmax == Max(M + 1, K)
MaxObj == Lmax + Max(K - M - 1, 0) + 1
\* Each field is drawn from its domain filtered by the conjunct of CellOK
\* that fixes it; CellSeqs filters by CellOK again.
CellDom(c) ==
  LET w == c < EffW
      p == IF w THEN Expected(c) ELSE None
  IN UNION {[st : {s}, pay : {q \in Payloads : q = p},
             lis : {b \in BOOLEAN : s = "resolved" => ~b},
             by : {b \in Bys : w \/ b = "early"},
             rd : {r \in SUBSET Chunks : r = IF s = "init" THEN Reads(p) ELSE {}},
             obj : IF s = "init" THEN 1 .. objs ELSE {0},
             wr : {v \in 0 .. 2 : v = IF w THEN 1 ELSE 0}] :
            s \in {t \in CellStates : IF w THEN t # "pending" ELSE t = "pending"}}
\* Distinct objects, filtered as each cell or call is added (ObjectShape).
Objs(s) == {s[i].obj : i \in 1 .. Len(s)}
Fresh(o, used) == o = 0 \/ o \notin used
RECURSIVE CellSeqs(_)
CellSeqs(n) ==
  IF n = 0 THEN {<<>>}
  ELSE UNION {{Append(s, x) : x \in {y \in CellDom(n - 1) : CellOK(n - 1, y) /\ Fresh(y.obj, Objs(s))}} :
              s \in CellSeqs(n - 1)}
SiteDom(k) ==
  [cell : {d \in {k - 1, -1} : d = IF k <= cr THEN k - 1 ELSE -1}, early : BOOLEAN,
   during : BOOLEAN, wc : -1 .. Lmax - 1, fin : BOOLEAN,
   obj : IF k <= cr THEN {0} ELSE 1 .. objs]
RECURSIVE SiteSeqs(_)
SiteSeqs(n) ==
  IF n = 0 THEN {<<>>}
  ELSE UNION {{Append(s, x) : x \in {y \in SiteDom(n) : SiteOK(n, y) /\ Fresh(y.obj, Objs(buf) \cup Objs(s))}} :
              s \in SiteSeqs(n - 1)}

\* Every state of the finite domain that satisfies SurplusInd. Each filter
\* is a conjunct of SurplusInd, so the set is SurplusInd on the domain,
\* reachable or not.
IndState ==
  /\ closed \in BOOLEAN
  /\ rows \in 0 .. M
  /\ bump \in BOOLEAN
  /\ wi \in 0 .. Lmax
  /\ cr \in 0 .. K
  /\ \E l \in 0 .. Lmax, n \in 0 .. K :
       /\ IndexShape(l, n)
       /\ wake \in -1 .. Lmax - 1
       /\ WakeShape(l)
       /\ uSt \in {"none", "resolved", "init"}
       /\ WriterPhase
       /\ objs \in 0 .. MaxObj
       /\ buf \in CellSeqs(l)
       /\ sites \in SiteSeqs(n)
  /\ uObj \in 0 .. MaxObj
  /\ WriterShape
  /\ SurplusInd

StepInit == stepped = FALSE /\ (Init \/ IndState)
StepNext == ~stepped /\ stepped' = TRUE /\ Next
StepSpec == StepInit /\ [][StepNext]_<<vars, stepped>>
\* Spec with the unused flag, for the reachable-state regression of SurplusInd.
ReachSpec == Init /\ stepped = FALSE /\ [][Next /\ UNCHANGED stepped]_<<vars, stepped>>
=============================================================================
