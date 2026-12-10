------------------------- MODULE FlightSurplusClient -------------------------
\* LLP 0155 B11: the client of FlightSurplusNext over the dispatched rows of
\* a producer model, for reuse by a composition. The boundary is drows: the
\* certificate rows (FlightYieldJobs Row) that the client has dispatched, in
\* order. Only the composition appends to drows, and each append is one
\* client dispatch step. A cell keeps the row written into it and the chunk
\* IDs that its parse read; the payload of FlightSurplusNext is derived from
\* the row. The client reads no producer state. SN maps this state to
\* FlightSurplusNext.
EXTENDS Integers, Sequences

CONSTANTS
  M,     \* item rows at the stream ID
  Recs,  \* the record items, as item ordinals
  Ret,   \* "none", "plain", "ref" or "text", as in FlightSurplusNext
  RefHasDefs,  \* whether a record writer reads return definitions
  K,     \* bound on the next() calls of the program
  WitnessKind \* as in FlightSurplusNext

VARIABLES
  drows,  \* the dispatched certificate rows (the environment)
  qbuf,   \* cells: [st, row, lis, by, rd (chunk IDs read), obj, wr]
  qwi,    \* write index of the controller
  qcr,    \* read index of the iterator
  qlatch, \* the latch of close
  qsites, \* the result of each call, as in FlightSurplusNext
  qobjs,  \* objects made
  qwake,  \* the cell whose listeners run, or -1
  qbump,  \* the write index moves when the wake ends
  qdefs,  \* definition chunk IDs initialized by their rows
  qwst,   \* the writer chunk: "none", "resolved" or "init"
  qwrefs, \* the chunk IDs that the writer row refers to
  qroot,  \* the root model row is dispatched: the program holds the iterator
  qbad,   \* a parse before its chunks, a definition twice or a row out of the word
  qwobj   \* the object that the initialization of the writer chunk makes, or 0
qvars == <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
           qroot, qbad, qwobj>>

NoRow == [id |-> 0, k |-> "none", refs |-> {}, job |-> 0, u |-> 0]
UndefRow == [id |-> 0, k |-> "undef", refs |-> {}, job |-> 0, u |-> 0]
Pending(by) == [st |-> "pending", row |-> NoRow, lis |-> FALSE, by |-> by, rd |-> {},
                obj |-> 0, wr |-> 0]

\* The chunk IDs that the parse of row r reads: a record yield its
\* definitions, C the writer chunk and the writer's references.
RdOf(r) ==
  CASE r.k = "Y" -> r.refs
    [] r.k = "C" -> IF r.refs = {} THEN {} ELSE r.refs \cup qwrefs
    [] OTHER -> {}
\* Initialize a cell, with the effect of its parse on the writer chunk and
\* on qbad: the chunks it reads must be initialized or resolved. Only C
\* reads the writer chunk and its references. The record writer ("ref")
\* makes one object the first time; the plain and text writers make none.
InitCell(cel) ==
  [cel EXCEPT !.st = "init", !.rd = RdOf(cel.row), !.obj = qobjs + 1]
WObj(r) == r.k = "C" /\ r.refs # {} /\ qwst = "resolved" /\ Ret = "ref"
NewObjs(r) == IF WObj(r) THEN 2 ELSE 1
Parse(r) ==
  /\ qwst' = IF r.k = "C" /\ r.refs # {} /\ qwst = "resolved" THEN "init" ELSE qwst
  /\ qwobj' = IF WObj(r) THEN qobjs + 2 ELSE qwobj
  /\ qbad' = (qbad \/ (r.k = "Y" /\ ~(r.refs \subseteq qdefs))
                   \/ (r.k = "C" /\ r.refs # {}
                       /\ (qwst = "none" \/ ~(qwrefs \subseteq qdefs))))

\* A controller write of row r at cell c, as Fill of FlightSurplusNext.
Fill(c, r, by) ==
  LET old == IF c < Len(qbuf) THEN qbuf[c + 1] ELSE Pending(by)
      w == [old EXCEPT !.row = r, !.wr = @ + 1, !.st = "resolved"]
      eager == old.lis \/ r.k = "V"
      new == IF eager THEN InitCell(w) ELSE w
  IN /\ qbuf' = IF c < Len(qbuf) THEN [qbuf EXCEPT ![c + 1] = new] ELSE Append(qbuf, new)
     /\ qobjs' = IF eager THEN qobjs + NewObjs(r) ELSE qobjs
     /\ IF eager THEN Parse(r) ELSE UNCHANGED <<qwst, qbad, qwobj>>
     /\ qwake' = IF old.lis THEN c ELSE -1
After ==
  IF qwake' = -1 THEN qwi' = qwi + 1 /\ qbump' = FALSE ELSE qwi' = qwi /\ qbump' = TRUE

QInit ==
  /\ qbuf = <<>> /\ qwi = 0 /\ qcr = 0 /\ qlatch = FALSE /\ qsites = <<>> /\ qobjs = 0
  /\ qwake = -1 /\ qbump = FALSE /\ qdefs = {} /\ qwst = "none" /\ qwrefs = {}
  /\ qroot = FALSE /\ qbad = FALSE /\ qwobj = 0

\* No client step runs: no wake, and close is not inside its loop. Input
\* is dispatched only then (P4).
Idle == qwake = -1 /\ ~(qlatch /\ qwi < Len(qbuf))

\* The dispatch of row r, the new last row of drows. The start row makes
\* the stream; the root model row gives the iterator to the program. A
\* definition row initializes its chunk. An item row is enqueueValue or
\* enqueueModel, the writer row resolves chunk U, and C is close: the latch
\* and the terminal write, with no program code between them.
Dispatch(r) ==
  CASE r.k = "X" -> UNCHANGED qvars
    [] r.k = "M0" ->
         /\ qroot' = TRUE
         /\ UNCHANGED <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst,
                        qwrefs, qbad, qwobj>>
    [] r.k = "T" ->
         /\ qdefs' = qdefs \cup {r.id} /\ qbad' = (qbad \/ r.id \in qdefs)
         /\ UNCHANGED <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qwst, qwrefs,
                        qroot, qwobj>>
    [] r.k \in {"V", "Y"} ->
         /\ Fill(qwi, r, "row") /\ After
         /\ UNCHANGED <<qcr, qlatch, qsites, qdefs, qwrefs, qroot>>
    [] r.k = "W" ->
         /\ qwst' = "resolved" /\ qwrefs' = r.refs
         /\ qbad' = (qbad \/ qwst # "none")
         /\ UNCHANGED <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qroot,
                        qwobj>>
    [] r.k = "C" ->
         /\ qlatch' = TRUE
         /\ Fill(qwi, r, "close") /\ After
         /\ UNCHANGED <<qcr, qsites, qdefs, qwrefs, qroot>>
    [] OTHER ->
         /\ qbad' = TRUE
         /\ UNCHANGED <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst,
                        qwrefs, qroot, qwobj>>

\* The client step of a composition step: the dispatch of the one row that
\* the step appends to drows, or no client change. The composition makes
\* every input step wait for Idle.
DispatchStep ==
  IF Len(drows') = Len(drows) + 1 THEN Dispatch(drows'[Len(drows')]) ELSE UNCHANGED qvars

\* The program steps change no environment state. Program code runs
\* between client steps or inside a wake, never between the microsteps of
\* close, and only once it holds the iterator.
ProgramRuns == qroot /\ (qwake # -1 \/ ~qlatch \/ qwi = Len(qbuf))
Finished == qlatch /\ qwake = -1 /\ qwi = Len(qbuf)
Site(cell, obj) == [cell |-> cell, early |-> ~qlatch, during |-> qwake # -1, wc |-> qwake,
                    fin |-> Finished, obj |-> obj]

\* One turn of the close loop, as Loop of FlightSurplusNext.
QLoop ==
  /\ qlatch /\ qwake = -1 /\ qwi < Len(qbuf)
  /\ qwi' = qwi + 1
  /\ Fill(qwi, UndefRow, "loop")
  /\ qbump' = FALSE
  /\ UNCHANGED <<qcr, qlatch, qsites, qdefs, qwrefs, qroot>>

QEndWake ==
  /\ qwake # -1
  /\ qwake' = -1 /\ qbump' = FALSE
  /\ qwi' = IF qbump THEN qwi + 1 ELSE qwi
  /\ UNCHANGED <<qbuf, qcr, qlatch, qsites, qobjs, qdefs, qwst, qwrefs, qroot, qbad, qwobj>>

\* next(): a read of cell qcr, a reservation while open, or the fast path.
QCall ==
  /\ Len(qsites) < K /\ ProgramRuns
  /\ IF qcr = Len(qbuf)
       THEN IF qlatch
              THEN /\ qsites' = Append(qsites, Site(-1, qobjs + 1))
                   /\ qobjs' = qobjs + 1
                   /\ UNCHANGED <<qbuf, qcr>>
              ELSE /\ qbuf' = Append(qbuf, Pending("early"))
                   /\ qsites' = Append(qsites, Site(qcr, 0))
                   /\ qcr' = qcr + 1
                   /\ UNCHANGED qobjs
       ELSE /\ qsites' = Append(qsites, Site(qcr, 0))
            /\ qcr' = qcr + 1
            /\ UNCHANGED <<qbuf, qobjs>>
  /\ UNCHANGED <<qwi, qlatch, qwake, qbump, qdefs, qwst, qwrefs, qroot, qbad, qwobj>>

\* then() with a resolve function on the cell of call k.
QThen(k) ==
  /\ ProgramRuns /\ qsites[k].cell # -1
  /\ LET c == qsites[k].cell IN
       \/ /\ qbuf[c + 1].st = "pending" /\ ~qbuf[c + 1].lis
          /\ qbuf' = [qbuf EXCEPT ![c + 1].lis = TRUE]
          /\ UNCHANGED <<qobjs, qwst, qbad, qwobj>>
       \/ /\ qbuf[c + 1].st = "resolved"
          /\ qbuf' = [qbuf EXCEPT ![c + 1] = InitCell(@)]
          /\ qobjs' = qobjs + NewObjs(qbuf[c + 1].row)
          /\ Parse(qbuf[c + 1].row)
  /\ UNCHANGED <<qwi, qcr, qlatch, qsites, qwake, qbump, qdefs, qwrefs, qroot>>

\* The program and the controller steps that need no input.
ClientNext == QLoop \/ QEndWake \/ QCall \/ \E k \in 1 .. Len(qsites) : QThen(k)

\* The mapping to FlightSurplusNext. A payload is derived from the row; the
\* read set from the chunk IDs read, with the writer references as the
\* return definitions ("ref") or the text chunk ("text"); the dispatched
\* item rows are counted in drows, not in the client.
Pay(r) ==
  CASE r.k \in {"V", "Y"} -> <<"item", r.job>>
    [] r.k = "C" -> <<"term", 0>>
    [] r.k = "undef" -> <<"undef", 0>>
    [] OTHER -> <<"none", 0>>
Rd(cel) ==
  CASE cel.row.k = "Y" -> IF cel.rd = {} THEN {} ELSE {<<"def", cel.row.job>>}
    [] cel.row.k = "C" ->
         (IF cel.row.refs \cap cel.rd = {} THEN {} ELSE {<<"U", 0>>})
         \cup (IF cel.rd \ cel.row.refs = {} THEN {}
               ELSE {<<IF Ret = "text" THEN "tdef" ELSE "rdef", 0>>})
    [] OTHER -> {}
SBuf == [i \in 1 .. Len(qbuf) |->
           [st |-> qbuf[i].st, pay |-> Pay(qbuf[i].row), lis |-> qbuf[i].lis,
            by |-> qbuf[i].by, rd |-> Rd(qbuf[i]), obj |-> qbuf[i].obj, wr |-> qbuf[i].wr]]
IsItemRow(r) == r.k \in {"V", "Y"}
SRows == Len(SelectSeq(drows, IsItemRow))
SUSt == IF Ret = "none" THEN "none" ELSE qwst

SN == INSTANCE FlightSurplusNext WITH
        buf <- SBuf, wi <- qwi, cr <- qcr, closed <- qlatch, rows <- SRows, uSt <- SUSt,
        sites <- qsites, objs <- qobjs, wake <- qwake, bump <- qbump, uObj <- qwobj
=============================================================================
