-------------------------- MODULE FlightSurplusNext --------------------------
\* LLP 0155 B10: the controller and the single reader of startAsyncIterable
\* for the record yield families of LLPs 0150-0154, with successful surplus
\* calls. The rows are an abstract word that meets premise P1: the M item
\* rows in order, the return writer row U (if any) at any point before C,
\* then C. The program is any finite program of at most K next() calls and
\* then() attachments, made between client steps or inside a wake. A wake
\* is the listener run of a controller write. The controller step finishes
\* when the wake ends, as in the pinned source; no program code runs between
\* the microsteps of close outside a wake. Indexes are 0-based; cell c is
\* buf[c + 1]. A TLC pass covers only its configured profiles.
EXTENDS Integers, Sequences

CONSTANTS
  M,           \* items; the terminal ordinal is M + 1
  Recs,        \* the record items; the other items are texts
  Ret,         \* "none" (LLPs 0150-0151), "plain" (0152), "ref" (0153), "text" (0154)
  RefHasDefs,  \* whether a record writer reads return definitions
  K,           \* bound on the next() calls of the program
  WitnessKind  \* "off", or the witness that ExcludeWitness excludes
ASSUME SurplusConsts == M \in Nat /\ Recs \subseteq 1 .. M /\ Ret \in {"none", "plain", "ref", "text"} /\ K \in Nat /\ RefHasDefs \in BOOLEAN

VARIABLES
  buf,    \* cells: [st, pay, lis, by, rd, obj, wr]
  wi,     \* write index of the controller
  cr,     \* read index (cursor) of the iterator
  closed, \* the latch of close
  rows,   \* item rows dispatched
  uSt,    \* the return writer chunk U: "none", "resolved" or "init"
  sites,  \* the result of each call, by program ordinal:
          \* [cell, early, during, wc (the woken cell, or -1), fin, obj]
  objs,   \* objects made
  wake,   \* the cell whose listeners run, or -1
  bump,   \* the write index moves when the wake ends
  uObj    \* the object that the initialization of U makes, or 0
vars == <<buf, wi, cr, closed, rows, uSt, sites, objs, wake, bump, uObj>>

None == <<"none", 0>>
Term == <<"term", 0>>
Undef == <<"undef", 0>>
Item(i) == <<"item", i>>
UChunk == <<"U", 0>>
Min(a, b) == IF a < b THEN a ELSE b
Max(a, b) == IF a < b THEN b ELSE a

\* The payload that the source writes at cell c.
Expected(c) == IF c < M THEN Item(c + 1) ELSE IF c = M THEN Term ELSE Undef
\* The chunks that the parse of a payload reads. The record writer of
\* LLP 0153 reads its return definitions; the text writer of LLP 0154 reads
\* its one text chunk.
Reads(p) ==
  CASE p[1] = "item" -> IF p[2] \in Recs THEN {<<"def", p[2]>>} ELSE {}
    [] p[1] = "term" -> CASE Ret = "none" -> {}
                          [] Ret = "plain" -> {UChunk}
                          [] Ret = "text" -> {UChunk, <<"tdef", 0>>}
                          [] OTHER -> IF RefHasDefs THEN {UChunk, <<"rdef", 0>>} ELSE {UChunk}
    [] OTHER -> {}
IsText(p) == p[1] = "item" /\ p[2] \notin Recs
ReadsU(p) == UChunk \in Reads(p)
\* Only the record writer makes an object when U initializes. The plain and
\* text writers give a value that is not an object.
MakesObj == Ret = "ref"
\* The objects made by the initialization of payload p: its result object,
\* and the object of U the first time that the record writer initializes.
NewObjs(p) == IF ReadsU(p) /\ uSt = "resolved" /\ MakesObj THEN 2 ELSE 1
InitU(p) ==
  /\ uSt' = IF ReadsU(p) THEN "init" ELSE uSt
  /\ uObj' = IF ReadsU(p) /\ uSt = "resolved" /\ MakesObj THEN objs + 2 ELSE uObj

Inited(cel) == [cel EXCEPT !.st = "init", !.rd = Reads(cel.pay), !.obj = objs + 1]

\* A controller write of payload p at cell c: appended when c is the buffer
\* length, else into the reserved cell. A cell with a resolve listener, or
\* a text, initializes at once; a listener makes a wake.
Fill(c, p, by) ==
  LET old == IF c < Len(buf) THEN buf[c + 1]
             ELSE [st |-> "pending", pay |-> None, lis |-> FALSE, by |-> by,
                   rd |-> {}, obj |-> 0, wr |-> 0]
      w == [old EXCEPT !.pay = p, !.wr = @ + 1, !.st = "resolved"]
      eager == old.lis \/ IsText(p)
      new == IF eager THEN Inited(w) ELSE w
  IN /\ buf' = IF c < Len(buf) THEN [buf EXCEPT ![c + 1] = new] ELSE Append(buf, new)
     /\ objs' = IF eager THEN objs + NewObjs(p) ELSE objs
     /\ IF eager THEN InitU(p) ELSE UNCHANGED <<uSt, uObj>>
     /\ wake' = IF old.lis THEN c ELSE -1

\* A row or the terminal write moves the write index after the write.
After == IF wake' = -1 THEN wi' = wi + 1 /\ bump' = FALSE ELSE wi' = wi /\ bump' = TRUE

Init ==
  /\ buf = <<>> /\ wi = 0 /\ cr = 0 /\ closed = FALSE /\ rows = 0
  /\ uSt = "none" /\ sites = <<>> /\ objs = 0 /\ wake = -1 /\ bump = FALSE /\ uObj = 0

\* Program code runs between client steps or inside a wake. From the latch
\* until the close loop ends, close runs with no program code outside a
\* wake.
ProgramRuns == wake # -1 \/ ~closed \/ wi = Len(buf)
\* Close has finished: the latch is set, no wake runs and the loop is done.
Finished == closed /\ wake = -1 /\ wi = Len(buf)
Site(cell, obj) == [cell |-> cell, early |-> ~closed, during |-> wake # -1, wc |-> wake,
                    fin |-> Finished, obj |-> obj]

\* enqueueValue or enqueueModel for the next item row.
Row ==
  /\ ~closed /\ wake = -1 /\ rows < M
  /\ rows' = rows + 1
  /\ Fill(wi, Item(rows + 1), "row")
  /\ After
  /\ UNCHANGED <<cr, closed, sites>>

\* The return writer row of LLPs 0152-0154, before C.
URow ==
  /\ Ret # "none" /\ uSt = "none" /\ ~closed /\ wake = -1
  /\ uSt' = "resolved"
  /\ UNCHANGED <<buf, wi, cr, closed, rows, sites, objs, wake, bump, uObj>>

\* close: the latch, then the terminal write at the write index M. No
\* program code runs between the two.
Close ==
  /\ ~closed /\ wake = -1 /\ rows = M /\ (Ret = "none" \/ uSt # "none")
  /\ closed' = TRUE
  /\ Fill(wi, Term, "close")
  /\ After
  /\ UNCHANGED <<cr, rows, sites>>

\* One turn of the close loop: the write index moves, then the passed cell
\* resolves to done with undefined.
Loop ==
  /\ closed /\ wake = -1 /\ wi < Len(buf)
  /\ wi' = wi + 1
  /\ Fill(wi, Undef, "loop")
  /\ bump' = FALSE
  /\ UNCHANGED <<cr, closed, rows, sites>>

EndWake ==
  /\ wake # -1
  /\ wake' = -1 /\ bump' = FALSE
  /\ wi' = IF bump THEN wi + 1 ELSE wi
  /\ UNCHANGED <<buf, cr, closed, rows, uSt, sites, objs, uObj>>

\* next(): a read of cell cr, a reservation while open, or the fast path.
Call ==
  /\ Len(sites) < K /\ ProgramRuns
  /\ IF cr = Len(buf)
       THEN IF closed \* latched
              THEN /\ sites' = Append(sites, Site(-1, objs + 1))
                   /\ objs' = objs + 1 \* fast path object
                   /\ cr' = cr \* fast path: no cursor advance
                   /\ UNCHANGED buf
              ELSE /\ buf' = Append(buf, [st |-> "pending", pay |-> None, lis |-> FALSE,
                                          by |-> IF closed THEN "late" ELSE "early",
                                          rd |-> {}, obj |-> 0, wr |-> 0])
                   /\ sites' = Append(sites, Site(cr, 0))
                   /\ cr' = cr + 1
                   /\ UNCHANGED objs
       ELSE /\ sites' = Append(sites, Site(cr, 0))
            /\ cr' = cr + 1
            /\ UNCHANGED <<buf, objs>>
  /\ UNCHANGED <<wi, closed, rows, uSt, wake, bump, uObj>>

\* then() with a resolve function on the cell of call k: a listener on a
\* pending cell, or the lazy initialization of a resolved cell. A then() on
\* a settled site only notifies and changes no client state.
Then(k) ==
  /\ ProgramRuns /\ sites[k].cell # -1
  /\ LET c == sites[k].cell IN
       \/ /\ buf[c + 1].st = "pending" /\ ~buf[c + 1].lis
          /\ buf' = [buf EXCEPT ![c + 1].lis = TRUE]
          /\ UNCHANGED <<objs, uSt, uObj>>
       \/ /\ buf[c + 1].st = "resolved"
          /\ buf' = [buf EXCEPT ![c + 1] = Inited(@)]
          /\ objs' = objs + NewObjs(buf[c + 1].pay)
          /\ InitU(buf[c + 1].pay)
  /\ UNCHANGED <<wi, cr, closed, rows, sites, wake, bump>>

Next ==
  \/ Row \/ URow \/ Close \/ Loop \/ EndWake \/ Call
  \/ \E k \in 1 .. Len(sites) : Then(k)
Spec == Init /\ [][Next]_vars

Out(k) ==
  IF sites[k].cell = -1 THEN Undef
  ELSE IF buf[sites[k].cell + 1].st = "init" THEN buf[sites[k].cell + 1].pay ELSE None

(* The program ordinal and the cursor: equal while open, and from the
   latch the cursor is the smaller of the ordinal and the fixed buffer
   length, so a fast-path call does not move the cursor. While open the
   buffer length is the larger of the effective write index and the
   cursor, and every cell past the effective write index is a pending
   reservation.
   @ref LLP 0155#b10 *)
CursorLaw ==
  /\ cr <= Len(buf) /\ cr <= Len(sites)
  /\ ~closed => cr = Len(sites)
  /\ closed => cr = Min(Len(sites), Len(buf))
  /\ ~closed =>
       LET w == wi + (IF bump THEN 1 ELSE 0) IN
       /\ Len(buf) = Max(w, cr)
       /\ \A c \in w .. Len(buf) - 1 : buf[c + 1].st = "pending"

(* From the latch the buffer holds the terminal, a cursor at M + 1 or more
   equals the buffer length, and a cursor at M or less is below it.
   @ref LLP 0155#b10 *)
SharpCursor ==
  closed =>
    /\ Len(buf) >= M + 1
    /\ cr >= M + 1 => cr = Len(buf)
    /\ cr <= M => cr < Len(buf)

(* Every cell past M was reserved by a call before the latch, and that
   call has the ordinal of the cell. A surplus call after the latch takes
   the fast path.
   @ref LLP 0155#b10 *)
SurplusSplit ==
  /\ \A c \in M + 1 .. Len(buf) - 1 : buf[c + 1].by = "early"
  /\ \A k \in 1 .. Len(sites) :
       k >= M + 2 =>
         IF sites[k].early THEN sites[k].cell = k - 1 ELSE sites[k].cell = -1

(* Each cell holds the payload of its index or none, a call off the fast
   path gets the cell of its ordinal minus one, a fast-path call has an
   ordinal of at least M + 2, and each settled outcome is the outcome of
   its ordinal.
   @ref LLP 0155#b10 *)
OutcomeLaw ==
  /\ \A c \in 0 .. Len(buf) - 1 : buf[c + 1].pay \in {None, Expected(c)}
  /\ \A k \in 1 .. Len(sites) :
       /\ IF sites[k].cell = -1 THEN k >= M + 2 ELSE sites[k].cell = k - 1
       /\ Out(k) \in {None, Expected(k - 1)}

(* Only the terminal cell holds the terminal payload and reads the return
   writer, and only after its row; an item cell reads only its own
   definition, and a cell past M reads nothing.
   @ref LLP 0155#b10 *)
OnlyTerminalReadsWriter ==
  \A c \in 0 .. Len(buf) - 1 :
    /\ (UChunk \in buf[c + 1].rd \/ buf[c + 1].pay = Term) => c = M
    /\ UChunk \in buf[c + 1].rd => uSt = "init"
    /\ c < M => buf[c + 1].rd \subseteq {<<"def", c + 1>>}
    /\ c > M => buf[c + 1].rd = {}

(* Two calls never share a cell, and every object made is new: no surplus
   object is the object of U.
   @ref LLP 0155#b10 *)
DistinctSites ==
  LET os == [i \in 1 .. Len(buf) |-> buf[i].obj] \o [k \in 1 .. Len(sites) |-> sites[k].obj]
            \o <<uObj>>
  IN /\ \A j, k \in 1 .. Len(sites) :
          j # k /\ sites[j].cell # -1 => sites[j].cell # sites[k].cell
     /\ \A i, j \in 1 .. Len(os) : i # j /\ os[i] # 0 => os[i] # os[j]

(* Only the record writer makes an object for U, once, when the terminal
   cell initializes; the plain and text writers make none. The object of U
   is made with the result object of the terminal cell, and no cell past M
   or before M holds it.
   @ref LLP 0155#b10 *)
WriterObject ==
  /\ Ret # "ref" => uObj = 0
  /\ Ret = "ref" => ((uObj # 0) = (uSt = "init"))
  /\ uObj # 0 => Len(buf) > M /\ buf[M + 1].st = "init" /\ uObj = buf[M + 1].obj + 1

(* Each cell is written once, and exactly the cells before the write index
   are written, with the cell of an unfinished wake: the close loop
   resolves each reserved extra once, in index order.
   @ref LLP 0155#b10 *)
WriteOnce ==
  \A c \in 0 .. Len(buf) - 1 :
    /\ buf[c + 1].wr <= 1
    /\ (buf[c + 1].wr = 1) = (c < wi \/ (c = wi /\ bump /\ wake = c))

(* A wake runs the listeners of an initialized cell with a resolve
   listener. An item row or the terminal wakes the cell at the write index
   and moves the write index when the wake ends; the close loop wakes the
   extra that it has passed.
   @ref LLP 0155#b10 *)
WakeReady ==
  wake # -1 =>
    /\ wake < Len(buf) /\ buf[wake + 1].st = "init" /\ buf[wake + 1].lis
    /\ bump => wake = wi /\ wake <= M
    /\ ~bump => closed /\ wake = wi - 1 /\ wake > M

(* A call at or after the latch runs inside the wake of the terminal or of
   a reserved extra, or after close has finished; never between the
   microsteps of close.
   @ref LLP 0155#b10 *)
CloseMicrostep ==
  \A k \in 1 .. Len(sites) :
    ~sites[k].early =>
      \/ sites[k].during /\ sites[k].wc >= M /\ ~sites[k].fin
      \/ ~sites[k].during /\ sites[k].fin

\* Witnesses.
EarlyW == \E k \in 1 .. Len(sites) :
            /\ k >= M + 2 /\ sites[k].early
            /\ buf[sites[k].cell + 1].lis /\ buf[sites[k].cell + 1].st = "init"
TerminalW == Len(sites) >= M + 1 /\ ~sites[M + 1].early /\ Out(M + 1) = Term
\* The call itself records whether close had finished or which wake ran.
LateW == \E k \in 1 .. Len(sites) : sites[k].cell = -1 /\ sites[k].fin
ReentrantW == \E k \in 1 .. Len(sites) :
                sites[k].cell = -1 /\ sites[k].during /\ sites[k].wc = M
LoopWakeW == \E k \in 1 .. Len(sites) :
               sites[k].cell = -1 /\ sites[k].during /\ sites[k].wc > M

(* Each witness is reachable: a reserved extra woken by the close loop, a
   terminal call after the latch, a fast path made after close finished, a
   fast path from a listener of the terminal wake, and a fast path from a
   listener of a reserved extra that the loop wakes.
   @ref LLP 0155#b10 *)
ExcludeWitness ==
  CASE WitnessKind = "early" -> ~EarlyW
    [] WitnessKind = "terminal" -> ~TerminalW
    [] WitnessKind = "late" -> ~LateW
    [] WitnessKind = "reentrant" -> ~ReentrantW
    [] WitnessKind = "loopwake" -> ~LoopWakeW
    [] OTHER -> TRUE
=============================================================================
