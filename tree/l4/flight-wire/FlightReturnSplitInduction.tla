---------------------- MODULE FlightReturnSplitInduction ----------------------
\* LLP 0152 B12: the strengthened invariant SInd of
\* FlightReturnSplitCertificate. The proof that RInit and every SNext action
\* keep SInd is the case analysis of LLP 0152 B12, for every admitted
\* profile. This module only checks one step at fixed profiles: StepInit is
\* the initial state and every state of a finite type domain that satisfies
\* SInd, reachable or not, and StepNext takes one SNext step from it. A pass
\* is a bounded check, not the proof and not a Q60 bound.
EXTENDS FlightReturnSplitCertificate

VARIABLE stepped \* FALSE before the one checked step, TRUE after it

\* The authored job word: the rows that the first a - 1 jobs push.
ItemJob(i) ==
  IF IsRec(i) THEN Pairs(i, 2 + PBefore(i)) \o <<Row(S, "Y", Ids(i, 2 + PBefore(i)), i, 1)>>
  ELSE <<Row(S, "V", {}, i, 2)>>
RetJob == <<Row(U, "W", {}, NItems + 1, 1), Row(S, "C", {U}, NItems + 1, 1)>>
RECURSIVE Word(_)
Word(a) ==
  IF a <= 1 THEN <<Row(S, "X", {}, 0, 1), Row(0, "M0", {}, 0, 1)>>
  ELSE Word(a - 1) \o (IF a - 1 <= NItems THEN ItemJob(a - 1) ELSE RetJob)

DefRead(d) == \E j \in 1 .. rd : wire[j].k = "T" /\ wire[j].id = d
CellRows == Cardinality({j \in 1 .. rd : wire[j].k \in {"V", "Y"}})
CellRefs(c) == IF IsRec(c) THEN Ids(c, 2 + PBefore(c)) ELSE {}

CellStates == {"pending", "resolved", "init"}
CellType == [st : CellStates, refs : SUBSET (2 .. MaxId), rec : 0 .. NItems + 1,
             val : Nat, lis : BOOLEAN]
TcType == [st : {"none", "pending", "resolved", "init"}, rec : 0 .. NItems + 1, lis : BOOLEAN]

\* The auxiliary invariants A1-A6 of LLP 0152 B12.
\* A1: the rows pushed are the authored word, cut once between the wire and
\* the queue; nid, dd and the debt follow, and the server completion is a
\* zero debt.
AuxWord ==
  /\ it \in 1 .. NItems + 2
  /\ wire \o q = Word(it)
  /\ nid = 2 + PBefore(it) + (IF it > NItems + 1 THEN 1 ELSE 0)
  /\ dd = {0}
  /\ debt = Units(q) + (IF it > NItems + 1 THEN 0 ELSE 1)
  /\ closed = (debt = 0)
\* A2: a definition chunk is initialized exactly when its row was read.
AuxChunks == chunk = [d \in 2 .. MaxId |-> IF DefRead(d) THEN "init" ELSE "none"]
\* A3: the write index counts the cell rows read.
AuxWrite == wi = CellRows
\* A4: chunk U exists exactly when the writer row was read.
AuxWriter == (wch # "none") = WRead
\* A5: a written cell holds its ordinal and the definitions of its row; a
\* reserved cell holds no row.
AuxCell(c, x) ==
  IF c <= wi THEN x.rec = c /\ x.refs = CellRefs(c) ELSE x.rec = 0 /\ x.refs = {}
\* A6: a cell holds an object exactly when it is an initialized record
\* cell, and no object above objs.
AuxObject(c, x) == x.val <= objs /\ (x.val > 0) = (x.st = "init" /\ IsRec(c))
\* The type of the client state.
ClientType ==
  /\ rd \in 0 .. Len(wire)
  /\ wch \in {"none", "resolved", "init", "missing"}
  /\ ri \in 0 .. NItems + 1
  /\ tc \in TcType
  /\ objs \in Nat /\ bad \in BOOLEAN
  /\ cells \in Seq(CellType)

(* The strengthened invariant: the type, A1-A6, and the five split
   invariants SReservation, SDoneCell, SWriterReady, SDefsReady and
   SCellIdentity.
   @ref LLP 0152#b12 *)
SInd ==
  /\ AuxWord
  /\ ClientType
  /\ AuxChunks
  /\ AuxWrite
  /\ AuxWriter
  /\ \A c \in 1 .. Len(cells) : AuxCell(c, cells[c]) /\ AuxObject(c, cells[c])
  /\ SReservation
  /\ SDoneCell
  /\ SWriterReady
  /\ SDefsReady
  /\ SCellIdentity

(* SListenerLaw of the split certificate, on the checked step.
   @ref LLP 0152#b12 *)
SIndListenerLaw == [][ListenerStep]_rvars

\* The finite domain of the step check. MaxObj leaves room for more objects
\* than the profile makes.
MaxObj == NRec + 1
CellDom == [st : CellStates, refs : SUBSET (2 .. MaxId), rec : 0 .. NItems + 1,
            val : 0 .. MaxObj, lis : BOOLEAN]
\* A filter for one cell n: the per-cell conjuncts of SInd.
CellOK(n, x) ==
  /\ AuxCell(n, x) /\ AuxObject(n, x)
  /\ n > wi => x.st = "pending" /\ n <= ri
  /\ n <= wi /\ n > ri => ~x.lis /\ x.st = (IF IsRec(n) THEN "resolved" ELSE "init")
  /\ n <= wi /\ ~IsRec(n) => x.st = "init"
  /\ n <= wi => x.st \in {"resolved", "init"}
  /\ n <= wi /\ x.lis => x.st = "init"
RECURSIVE CellSeqs(_)
CellSeqs(n) ==
  IF n = 0 THEN {<<>>}
  ELSE {Append(s, x) : s \in CellSeqs(n - 1), x \in {y \in CellDom : CellOK(n, y)}}

\* Every state of the finite domain that satisfies SInd. The rows are drawn
\* as the cuts of Word(it), which are the values A1 allows; every other
\* variable is drawn from its domain. Each filter is a conjunct of SInd, so
\* the set is SInd on the domain, reachable or not.
IndState ==
  /\ it \in 1 .. NItems + 2
  /\ \E k \in 0 .. Len(Word(it)) :
       /\ wire = SubSeq(Word(it), 1, k)
       /\ q = SubSeq(Word(it), k + 1, Len(Word(it)))
  /\ nid \in 0 .. U + 1
  /\ dd \in SUBSET {0}
  /\ debt \in 0 .. Units(Word(NItems + 2)) + 1
  /\ closed \in BOOLEAN
  /\ AuxWord
  /\ rd \in 0 .. Len(wire)
  /\ chunk \in [2 .. MaxId -> {"none", "init"}]
  /\ AuxChunks
  /\ wi \in 0 .. NItems
  /\ AuxWrite
  /\ wch \in {"none", "resolved", "init", "missing"}
  /\ AuxWriter
  /\ ri \in 0 .. NItems + 1
  /\ tc \in TcType
  /\ SDoneCell
  /\ objs \in 0 .. MaxObj
  /\ bad \in BOOLEAN
  /\ SDefsReady
  /\ SWriterReady
  /\ cells \in UNION {CellSeqs(n) : n \in 0 .. NItems}
  /\ SInd

StepInit == stepped = FALSE /\ (RInit \/ IndState)
StepNext == ~stepped /\ stepped' = TRUE /\ SNext
StepSpec == StepInit /\ [][StepNext]_<<rvars, stepped>>
\* SSpec with the unused flag, for the reachable-state regression of SInd.
ReachSpec == RInit /\ stepped = FALSE /\ [][SNext /\ UNCHANGED stepped]_<<rvars, stepped>>
=============================================================================
