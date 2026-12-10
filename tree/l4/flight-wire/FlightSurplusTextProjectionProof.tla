-------------------- MODULE FlightSurplusTextProjectionProof --------------------
\* LLP 0176 B9: the dependency slice of DSpec and text CSpec, with the
\* B9 flush core in place of FlightIteratorHintsFlush. The live count
\* assumption is a hypothesis of LiveDone, not an axiom of this slice.
EXTENDS FlightTransportBindingProof, FlightYieldJobs

CONSTANTS
  Want,   \* next() calls of the consumer program, for ordinals 1 .. Want
  RetP,   \* long text fields of r
  RetText \* r is a long text string (LLP 0154), not a record

U == 2 + PTotal
\* The layout, the definition IDs and the certificate rows are those of
\* FlightSurplusEntryRows (LLP 0176 B6). FlightItemLayoutProof proves the
\* layout facts.
ER == INSTANCE FlightSurplusEntryRows WITH
        M <- NItems, Recs <- {a \in 1 .. NItems : IsRec(a)},
        Ret <- IF RetText THEN "text" ELSE "ref", PW <- P, RetP <- RetP, U <- U,
        Units <- LAMBDA k : Len(Chunks(k))
EStart(a) == ER!EStart(a)
ELast(a) == ER!ELast(a)
RetStart == ER!RetStart
Writer == ER!Writer
Done == ER!Done
QNReg == Done
IsItemEntry(k) == k \in 3 .. RetStart - 1
ItemOf(k) == ER!ItemOf(k)
IsOwner(k) == IsItemEntry(k) /\ IsRec(ItemOf(k)) /\ k = ELast(ItemOf(k))
IsRetDef(k) == k \in RetStart .. Writer - 1
QRPair == {k \in 3 .. RetStart - 1 : ~IsOwner(k)} \cup (RetStart .. Writer - 1)
Spans == {<<EStart(a), ELast(a)>> : a \in {a \in 1 .. NItems : IsRec(a)}}

\* Every job of several entries: the blocks, and the done job.
RetJob == <<RetStart, Done>>
Jobs == Spans \cup {RetJob}

InBlock == \E b \in Spans : b[1] <= reg /\ reg < b[2]
InRet == RetStart <= reg /\ reg < Done
\* Some job has pushed a strict nonempty prefix of its entries.
InJob == InBlock \/ InRet

RObj == NItems + 1
IsItemDef(k) == IsItemEntry(k) /\ k \in QRPair /\ IsRec(ItemOf(k))
IsText(k) == IsItemEntry(k) /\ k \in QRPair /\ ~IsRec(ItemOf(k))
\* DefIds and CRowF are tables of ER!DefId and ER!EntryRow on the entries,
\* so the checker computes each value once.
DefIds == [k \in 1 .. Done |-> ER!DefId(k)]
DefId(k) == IF k \in 1 .. Done THEN DefIds[k] ELSE ER!DefId(k)
RetId(k) == ER!RetId(k)
RetIdSet == ER!RetIdSet
CRowF == [k \in 1 .. Done |-> ER!EntryRow(k)]
CRow(k) == IF k \in 1 .. Done THEN CRowF[k] ELSE ER!EntryRow(k)
CRows(s) == [j \in 1 .. Len(s) |-> CRow(s[j])]

VARIABLES
  cl,    \* client cells: [st, row (the entry read into it, or 0), val, lis]
  cw,    \* write index of the controller
  cr,    \* read index of the consumer
  alloc, \* objects the client has made
  chk,   \* definition entries the client has initialized, items and return
  cbad,  \* a record cell or chunk U initialized before one of its
         \* definitions, or a definition entry read twice
  wst,   \* client chunk of the writer ID: "none", "resolved", "init", "missing"
  tobj   \* the object of chunk U and of the terminal value; 0 before
cvars == <<cl, cw, cr, alloc, chk, cbad, wst, tobj>>
dvars == <<vars, cvars>>

DInit ==
  /\ Init
  /\ cl = <<>> /\ cw = 0 /\ cr = 0 /\ alloc = 0 /\ chk = {} /\ cbad = FALSE
  /\ wst = "none" /\ tobj = 0

IsDef(k) == IsItemDef(k) \/ IsRetDef(k)
OwnDefs(k) == EStart(ItemOf(k)) .. k - 1
ReadyC(k) == OwnDefs(k) \subseteq chk
RetDefs == RetStart .. Writer - 1
Fresh == alloc + 1
\* The terminal cell initializes: it parses "$U" and reads chunk U. A
\* resolved chunk U reads the return definitions and makes one new object,
\* or, with RetText, gives the string of its one text chunk.
Settle ==
  IF wst = "resolved" /\ RetText
    THEN /\ wst' = "init" /\ UNCHANGED <<alloc, tobj>>
         /\ cbad' = (cbad \/ ~(RetDefs \subseteq chk))
  ELSE IF wst = "resolved"
    THEN /\ wst' = "init" /\ alloc' = Fresh /\ tobj' = Fresh
         /\ cbad' = (cbad \/ ~(RetDefs \subseteq chk))
    ELSE IF wst = "init" THEN UNCHANGED <<wst, alloc, tobj, cbad>>
    ELSE wst' = "missing" /\ UNCHANGED <<alloc, tobj, cbad>>

\* Write a resolved cell at the write index: into a reserved cell with no
\* listener, or as a new cell.
Resolve(k) ==
  IF cw < Len(cl) THEN [cl EXCEPT ![cw + 1].st = "resolved", ![cw + 1].row = k]
  ELSE Append(cl, [st |-> "resolved", row |-> k, val |-> 0, lis |-> FALSE])
\* A reserved cell with a listener at the write index.
Waiting == cw < Len(cl) /\ cl[cw + 1].lis

\* The client reads regular entry k.
Absorb(k) ==
  CASE IsDef(k) ->
         /\ chk' = chk \cup {k} /\ cbad' = (cbad \/ k \in chk)
         /\ UNCHANGED <<cl, cw, cr, alloc, wst, tobj>>
    [] IsText(k) ->
         /\ cl' = IF cw < Len(cl)
                    THEN [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k]
                    ELSE Append(cl, [st |-> "init", row |-> k, val |-> 0, lis |-> FALSE])
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, alloc, chk, cbad, wst, tobj>>
    [] IsOwner(k) ->
         /\ IF Waiting
              THEN /\ cl' = [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k,
                                       ![cw + 1].val = Fresh]
                   /\ alloc' = Fresh
                   /\ cbad' = (cbad \/ ~ReadyC(k))
              ELSE /\ cl' = Resolve(k)
                   /\ UNCHANGED <<alloc, cbad>>
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, chk, wst, tobj>>
    \* resolveModel: a new resolved chunk at U with no listener.
    [] k = Writer ->
         /\ wst' = IF wst = "none" THEN "resolved" ELSE wst
         /\ UNCHANGED <<cl, cw, cr, alloc, chk, cbad, tobj>>
    \* close("$U"): the terminal cell at the write index, resolved, or the
    \* reserved cell, which its waiting reader initializes at once.
    [] k = Done ->
         /\ IF Waiting
              THEN /\ cl' = [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k]
                   /\ Settle
              ELSE /\ cl' = Resolve(k)
                   /\ UNCHANGED <<wst, alloc, tobj, cbad>>
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, chk>>
    [] OTHER -> UNCHANGED cvars

\* Only Read appends to dec. Every other step leaves the client unchanged.
ClientStep ==
  IF Len(dec') = Len(dec) + 1 THEN Absorb(dec'[Len(dec')]) ELSE UNCHANGED cvars

\* The consumer calls next(): it reserves a cell with a listener past the
\* write index, or reads the written cell, initializing a resolved record to
\* a new object and the resolved terminal cell to the done result.
Consume ==
  /\ cr < Want
  /\ IF cr < Len(cl)
       THEN IF cl[cr + 1].st = "resolved" /\ cl[cr + 1].row = Done
              THEN /\ cl' = [cl EXCEPT ![cr + 1].st = "init"]
                   /\ Settle
            ELSE IF cl[cr + 1].st = "resolved"
              THEN /\ cl' = [cl EXCEPT ![cr + 1].st = "init", ![cr + 1].val = Fresh]
                   /\ alloc' = Fresh
                   /\ cbad' = (cbad \/ ~ReadyC(cl[cr + 1].row))
                   /\ UNCHANGED <<wst, tobj>>
              ELSE UNCHANGED <<cl, alloc, cbad, wst, tobj>>
       ELSE /\ cl' = Append(cl, [st |-> "pending", row |-> 0, val |-> 0, lis |-> TRUE])
            /\ UNCHANGED <<alloc, cbad, wst, tobj>>
  /\ cr' = cr + 1
  /\ UNCHANGED <<cw, chk>>

Lift(Act) == Act /\ ClientStep
JobNext == Next /\ (InJob => Push \/ Read)
DNext == Lift(JobNext) \/ (Consume /\ UNCHANGED vars)
DSpec == DInit /\ [][DNext]_dvars

CONSTANT Calls

VARIABLES qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
          qroot, qbad, qwobj
qvars == <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
           qroot, qbad, qwobj>>
zvars == <<dvars, qvars>>

RecItems == {i \in 1 .. NItems : IsRec(i)}

\* The writer kind of the client; a fault mutant names another.
WriterKind == "text"
\* The witness that ExcludeWitness excludes; each witness mutant names one.
CWitness == "off"
SC == INSTANCE FlightSurplusClient WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- WriterKind, RefHasDefs <- TRUE, K <- Calls,
        WitnessKind <- CWitness

CInit == DInit /\ SC!QInit
\* A producer, transport or decoder step of FlightRecordReturnDemand, with
\* its own client unchanged. A Read waits until no client step runs, and
\* the client dispatches the row that it appends.
CLift(Act) == Act /\ UNCHANGED cvars /\ (rd' # rd => SC!Idle) /\ SC!DispatchStep
CNext == CLift(JobNext) \/ (SC!ClientNext /\ UNCHANGED dvars)
CSpec == CInit /\ [][CNext]_zvars

\* Project both live step relations onto the B9 transport core.
THEOREM DemandInit == DInit => Init
BY DEF DInit

THEOREM DemandStep == DNext => [Next]_vars
BY DEF DNext, Lift, JobNext

THEOREM TextInit == CInit => Init
BY DemandInit DEF CInit

THEOREM TextStep == CNext => [Next]_vars
BY DEF CNext, CLift, JobNext, dvars

THEOREM TextCore == CSpec => Spec
<1>1 [CNext]_zvars => [Next]_vars BY TextStep DEF zvars, dvars
<1> QED BY TextInit, <1>1, PTL DEF CSpec, Spec

THEOREM TextBinding == CSpec => /\ [](TR!TOK(sub, NSub))
                                /\ [][TR!TStep(sub, sub', NSub, NSub')]_vars
BY TextCore, LiveBinding

THEOREM LiveDone == ASSUME NReg = QNReg /\ RPair = QRPair PROVE NReg = ER!Done
BY DEF QNReg, Done

THEOREM LiveUnits == \A k \in Nat : Len(Chunks(k)) \in Nat
<1> SUFFICES ASSUME NEW k \in Nat PROVE Len(Chunks(k)) \in Nat OBVIOUS
<1>1 Len(Chunks(k)) = (IF k \in RPair THEN 2 ELSE 1) BY DEF Chunks
<1> QED BY <1>1

=============================================================================
