-------------------------- MODULE FlightMultiHandle --------------------------
\* LLP 0156: several single-shot iterator fields of one Flight root. One
\* shared ID counter, one shared pending counter and one regular FIFO; one
\* controller, one cursor and one reader per handle. Abstract model only. The
\* omissions are listed in LLP 0156 B8.
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS Profile

ASSUME Profile \in {"main", "alt", "zero"}

\* The author, fixed before scheduling. An item is a record with one long
\* field ("rec", one definition), a direct text ("text") or a direct empty
\* text ("empty"). A return is undefined, a scalar (writer row only), a
\* record with one long field or a long text (writer row and definition).
NH == CASE Profile = "main" -> 2 [] Profile = "alt" -> 3 [] OTHER -> 2
Handles == 1 .. NH
Plan(h) ==
  CASE Profile = "main" -> IF h = 1 THEN <<"rec", "empty">> ELSE <<"text">>
    [] Profile = "alt" -> IF h = 1 THEN <<"rec">> ELSE IF h = 2 THEN <<>> ELSE <<"empty">>
    [] OTHER -> <<>>
RetOf(h) ==
  CASE Profile = "main" -> IF h = 1 THEN "rec" ELSE "scalar"
    [] Profile = "alt" -> IF h = 2 THEN "long" ELSE "undef"
    [] OTHER -> "undef"
\* One reader per handle with a fixed number of no-argument calls; calls
\* past the terminal ordinal are surplus.
Calls(h) ==
  CASE Profile = "main" -> IF h = 1 THEN 4 ELSE 3
    [] Profile = "alt" -> IF h = 1 THEN 3 ELSE 2
    [] OTHER -> IF h = 1 THEN 0 ELSE 2
N(h) == Len(Plan(h))
T(h) == N(h) + 1

RetDefs(h) == IF RetOf(h) \in {"rec", "long"} THEN 1 ELSE 0
RetTask(h) == IF RetOf(h) = "undef" THEN 0 ELSE 1
ItemDefs(h) == Cardinality({k \in 1 .. N(h) : Plan(h)[k] = "rec"})
\* The certificate total of reservations after the root (ID 0).
A == NH + (LET S[i \in 0 .. NH] == IF i = 0 THEN 0
                                 ELSE S[i - 1] + ItemDefs(i) + RetTask(i) + RetDefs(i)
           IN S[NH])

\* Outcome tags of the certified observation.
Pend == <<"pend", 0, 0>>
Done == <<"done", 0, 0>>
Item(h, k) == <<"item", h, k>>
Ret(h) == <<"ret", h, 0>>
Cert(h, k) == IF k <= N(h) THEN Item(h, k) ELSE IF k = T(h) THEN Ret(h) ELSE Done

VARIABLES rootDone, sid, pos, nextId, pend, regQ, wire, closed,
          rcv, inst, started, rootSeen, buf, wi, latched, ri, calls, sel

prod == <<rootDone, sid, pos, nextId, pend, regQ, wire, closed>>
client == <<rcv, inst, started, rootSeen, buf, wi, latched, ri, calls, sel>>
vars == <<prod, client>>

\* A row is a newline row ("line") or a length pair ("pair", "emptypair").
Row(k, h, id, ord, refs, form) ==
  [kind |-> k, h |-> h, id |-> id, ord |-> ord, refs |-> refs, form |-> form]
\* Pending units debited when a row is written: a length pair counts two.
Units(r) == IF r.form = "line" THEN 1 ELSE 2

\* The root walk visits the fields in order. Each visit creates the stream
\* task (one ID and its stop unit) and queues its start row; the root model
\* that reads every handle follows (ReactFlightServer.js:2006-2030).
RootWalk ==
  /\ ~rootDone
  /\ rootDone' = TRUE
  /\ sid' = [h \in Handles |-> h]
  /\ nextId' = NH + 1
  /\ pend' = 1 + 2 * NH
  /\ regQ' = [h \in Handles |-> Row("start", h, h, 0, {}, "line")]
             \o <<Row("root", 0, 0, 0, Handles, "line")>>
  /\ UNCHANGED <<pos, wire, closed>> /\ UNCHANGED client

\* One progress reaction of handle h is one job: it reserves from the shared
\* counter and pushes its whole block before any other job runs.
React(h) ==
  /\ rootDone /\ pos[h] <= N(h)
  /\ pos' = [pos EXCEPT ![h] = pos[h] + 1]
  /\ IF pos[h] < N(h)
     THEN LET k == pos[h] + 1
              kind == Plan(h)[k]
          IN IF kind = "rec"
             THEN /\ nextId' = nextId + 1
                  /\ pend' = pend + 3
                  /\ regQ' = regQ \o <<Row("def", h, nextId, 0, {}, "pair"),
                                       Row("item", h, sid[h], k, {nextId}, "line")>>
             ELSE /\ UNCHANGED nextId
                  /\ pend' = pend + 2
                  /\ regQ' = Append(regQ, Row("item", h, sid[h], k, {},
                                              IF kind = "empty" THEN "emptypair" ELSE "pair"))
     \* The done reaction: undefined queues C alone; otherwise an outline
     \* task at u, its definition at u + 1 if any, the writer row and C.
     ELSE LET u == nextId
              term == Row("term", h, sid[h], T(h), IF RetOf(h) = "undef" THEN {} ELSE {u}, "line")
          IN CASE RetOf(h) = "undef" ->
                    /\ UNCHANGED <<nextId, pend>> /\ regQ' = Append(regQ, term)
               [] RetOf(h) = "scalar" ->
                    /\ nextId' = nextId + 1 /\ pend' = pend + 1
                    /\ regQ' = regQ \o <<Row("writer", h, u, 0, {}, "line"), term>>
               [] OTHER ->
                    /\ nextId' = nextId + 2 /\ pend' = pend + 3
                    /\ regQ' = regQ \o <<Row("def", h, u + 1, 0, {}, "pair"),
                                         Row("writer", h, u, 0, {u + 1}, "line"), term>>
  /\ UNCHANGED <<rootDone, sid, wire, closed>> /\ UNCHANGED client

\* One step accepts a whole queue head. B5 supplies the source argument
\* for projecting flush cuts and drain onto head writes. Zero debt latches
\* the abstract close bit at this write.
Write ==
  /\ regQ # <<>>
  /\ wire' = Append(wire, Head(regQ))
  /\ regQ' = Tail(regQ)
  /\ pend' = pend - Units(Head(regQ))
  /\ closed' = (closed \/ pend' = 0)
  /\ UNCHANGED <<rootDone, sid, pos, nextId>> /\ UNCHANGED client

\* Client. Rows dispatch once, in word order. A start row installs the
\* controller of its own ID; items and C route by row ID to that controller.
HandleOf(id) == CHOOSE h \in Handles : sid[h] = id

Fill(b, w, v) == IF w = Len(b) THEN Append(b, v) ELSE [b EXCEPT ![w + 1] = v]
CloseLoop(b, w) == [j \in 1 .. Len(b) |-> IF j > w THEN Done ELSE b[j]]

Dispatch ==
  /\ rcv < Len(wire)
  /\ LET r == wire[rcv + 1] IN
     /\ rcv' = rcv + 1
     /\ inst' = IF r.kind \in {"def", "writer"} THEN inst \cup {r.id} ELSE inst
     /\ started' = IF r.kind = "start" THEN started \cup {r.h} ELSE started
     /\ rootSeen' = (rootSeen \/ r.kind = "root")
     /\ IF r.kind \in {"item", "term"}
        THEN LET h == HandleOf(r.id)
                 v == IF r.kind = "item" THEN Item(h, r.ord) ELSE Ret(h)
                 b1 == Fill(buf[h], wi[h], v)
             IN /\ buf' = [buf EXCEPT ![h] = IF r.kind = "term" THEN CloseLoop(b1, wi[h] + 1) ELSE b1]
                /\ wi' = [wi EXCEPT ![h] = IF r.kind = "term" THEN Len(buf'[h]) ELSE wi[h] + 1]
                /\ latched' = IF r.kind = "term" THEN latched \cup {h} ELSE latched
        ELSE UNCHANGED <<buf, wi, latched>>
     /\ UNCHANGED <<ri, calls, sel>>
  /\ UNCHANGED prod

\* A reader calls its own handle once the root is observed. At the open
\* boundary the call reserves a pending slot; after the latch it takes the
\* fast path (selection 0) and does not advance its cursor.
Call(h) ==
  /\ rootSeen /\ calls[h] < Calls(h)
  /\ calls' = [calls EXCEPT ![h] = calls[h] + 1]
  /\ LET fast == ri[h] = Len(buf[h]) /\ h \in latched
         grow == ri[h] = Len(buf[h]) /\ h \notin latched
     IN /\ sel' = [sel EXCEPT ![h] = Append(sel[h], IF fast THEN 0 ELSE ri[h] + 1)]
        /\ ri' = IF fast THEN ri ELSE [ri EXCEPT ![h] = ri[h] + 1]
        /\ buf' = IF grow THEN [buf EXCEPT ![h] = Append(buf[h], Pend)] ELSE buf
  /\ UNCHANGED <<rcv, inst, started, rootSeen, wi, latched>>
  /\ UNCHANGED prod

Init ==
  /\ rootDone = FALSE /\ sid = [h \in Handles |-> -1] /\ pos = [h \in Handles |-> 0]
  /\ nextId = 1 /\ pend = 1 /\ regQ = <<>> /\ wire = <<>> /\ closed = FALSE
  /\ rcv = 0 /\ inst = {} /\ started = {} /\ rootSeen = FALSE
  /\ buf = [h \in Handles |-> <<>>] /\ wi = [h \in Handles |-> 0]
  /\ latched = {} /\ ri = [h \in Handles |-> 0]
  /\ calls = [h \in Handles |-> 0] /\ sel = [h \in Handles |-> <<>>]

Producer == RootWalk \/ (\E h \in Handles : React(h)) \/ Write
Consumer == Dispatch \/ (\E h \in Handles : Call(h))
Next == Producer \/ Consumer

\* Producer fairness covers the aggregate action. The bounded root walk,
\* reactions and writes leave only finitely many producer advances.
Fairness == WF_vars(Producer) /\ WF_vars(Dispatch) /\ \A h \in Handles : WF_vars(Call(h))
SafetySpec == Init /\ [][Next]_vars
Spec == SafetySpec /\ Fairness

\* A selection outside the buffer is no slot of this handle.
Outcome(h, k) == IF sel[h][k] = 0 THEN Done
                 ELSE IF sel[h][k] <= Len(buf[h]) THEN buf[h][sel[h][k]]
                 ELSE <<"none", h, k>>
Completed ==
  /\ \A h \in Handles : calls[h] = Calls(h) /\ \A k \in 1 .. Calls(h) : Outcome(h, k) # Pend
RowsOf(s) == {s[k] : k \in 1 .. Len(s)}
Allocated == {r.id : r \in {x \in RowsOf(regQ) \cup RowsOf(wire) : x.kind \in {"def", "writer", "start"}}}
Installer(k, i) == wire[k].kind \in {"def", "writer", "start"} /\ wire[k].id = i
Owed(h) == pos[h] <= N(h)

\* Compare installer row records and their allocated ID set. At the end
\* of production the counter must reach the certificate total.
\* @ref LLP 0156#b3
IdsFresh ==
  /\ \A r1, r2 \in RowsOf(regQ) \cup RowsOf(wire) :
       r1.kind \in {"def", "writer", "start"} /\ r2.kind \in {"def", "writer", "start"}
         /\ r1.id = r2.id => r1 = r2
  /\ rootDone => Allocated = 1 .. (nextId - 1)
  /\ nextId - 1 <= A
  /\ (\A h \in Handles : ~Owed(h)) /\ rootDone => nextId - 1 = A

\* Every reference of a row is installed by an earlier row of the word, and
\* the root follows every start row.
\* @ref LLP 0156#b4
InstallBeforeRead ==
  \A k \in 1 .. Len(wire) :
    \A i \in (IF wire[k].kind = "root" THEN {sid[h] : h \in Handles} ELSE wire[k].refs) :
      \E m \in 1 .. (k - 1) : Installer(m, i)

\* The same-ID rows of a handle are its items in authored order, then C.
\* @ref LLP 0156#b4
OrdinalOwned ==
  \A k \in 1 .. Len(wire) : wire[k].kind \in {"item", "term"} =>
    LET h == wire[k].h IN
    /\ wire[k].id = sid[h]
    /\ Cardinality({m \in 1 .. k : wire[m].kind \in {"item", "term"} /\ wire[m].id = sid[h]}) = wire[k].ord

\* Close implies no queued row and no producer job still owed. The
\* source argument in B5 accounts for each task's own stop unit.
\* @ref LLP 0156#b5
NoEarlyClose ==
  /\ pend >= 0
  /\ closed => regQ = <<>> /\ \A h \in Handles : ~Owed(h)

\* A written empty pair has a same-handle terminal still owed, queued
\* or already written later in the word.
\* @ref LLP 0156#b5
EmptySuccessor ==
  \A k \in 1 .. Len(wire) : wire[k].form = "emptypair" =>
    \/ Owed(wire[k].h)
    \/ \E r \in RowsOf(regQ) \cup {wire[m] : m \in (k + 1) .. Len(wire)} :
         r.kind = "term" /\ r.h = wire[k].h

\* Each call of a reader settles with the certified outcome of its own
\* handle at its own call ordinal, surplus calls included.
\* @ref LLP 0156#b6
CursorAgrees ==
  \A h \in Handles : \A k \in 1 .. calls[h] :
    Outcome(h, k) \in {Pend, Cert(h, k)}

\* @ref LLP 0156#b6
CompletedAgrees ==
  Completed => \A h \in Handles : \A k \in 1 .. Calls(h) : Outcome(h, k) = Cert(h, k)

\* @ref LLP 0156#b7
EventuallyCompletes == <>Completed

\* @ref LLP 0156#b40
TerminalAtClose ==
  \A h \in Handles :
    T(h) <= calls[h] =>
      /\ sel[h][T(h)] = T(h)
      /\ Outcome(h, T(h)) = IF h \in latched THEN Ret(h) ELSE Pend

\* @ref LLP 0156#b40
SurplusAtClose ==
  \A h \in Handles : \A k \in (T(h) + 1) .. calls[h] :
    IF sel[h][k] = 0
    THEN h \in latched /\ k > Len(buf[h]) /\ Outcome(h, k) = Done
    ELSE /\ sel[h][k] = k /\ k <= Len(buf[h])
         /\ Outcome(h, k) = IF h \in latched THEN Done ELSE Pend

\* Witnesses. A violation shows the abstract scenario is reachable in this
\* model, not that a concrete author and writable produce it.
NoInterleave ==
  \A k, m, j \in 1 .. Len(wire) :
    k < m /\ m < j /\ wire[k].kind = "item" /\ wire[j].kind \in {"item", "term"}
      /\ wire[k].h = wire[j].h => wire[m].h \in {0, wire[k].h}
NoReservedSurplus == \A h \in Handles : Len(buf[h]) <= T(h)
NoFastSurplus == \A h \in Handles : 0 \notin {sel[h][k] : k \in 1 .. calls[h]}
=============================================================================
