------------------------ MODULE FlightInlineDateRun ------------------------
\* React pin f732f2ad70f3334c7631b4cf7da413b0471521ea
\* LLP 0166: one run of the abstract MB1YT steps of LLP 0158 B15, production,
\* main-only, one single-shot field and its one reader. Item slots hold
\* null, a valid singly held Date ("D") or a fresh benign Blob ("B").
\* Shared server state is explicit: the ID counter, pending units, the
\* frame scratch serializedSize, the pinged list and one FIFO queue. The
\* client has the cells, the Blob chunks, the reader and the parse frame.
\* The run is a superset of the source schedules: steps of different owners
\* interleave freely subject to the frame locks and O1-O4 of LLP 0158 B3.
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS N, S, W

\* kind is the fixed input. st is the whole run state.
VARIABLES kind, st

Items == 1 .. N
Slots == 1 .. S
Sites == Items \X Slots
Kinds == {"null", "D", "B"}
NoSite == <<0, 0>>
\* Extra serializedSize charge of a Date text over null; the key charge is 1.
DText == 2

Mk(k, x) == [k |-> k, x |-> x]
Val(k, x) == [k |-> k, x |-> x]
NoPay == [s \in Slots |-> Mk("unset", 0)]
NoVal == [s \in Slots |-> Val("unset", 0)]
Row(r, m, p, b, id) == [r |-> r, m |-> m, p |-> p, b |-> b, id |-> id]
ItemRow(m, p) == Row("item", m, p, NoSite, 0)
CRow == Row("C", 0, NoPay, NoSite, 0)
DefRow(b, id) == Row("def", 0, NoPay, b, id)
BmRow(b, id) == Row("bm", 0, NoPay, b, id)

\* IDs 0 and 1 are the root and the stream of the field. pend counts the
\* unit of C, which the done job queues with no new unit.
Init0 == [job |-> 1, cur |-> 0, ss |-> 0, pay |-> NoPay, nid |-> 2, pend |-> 1,
          bs |-> [b \in Sites |-> "none"], rd |-> [b \in Sites |-> 0],
          bid |-> [b \in Sites |-> 0], pinged |-> <<>>, q |-> <<>>, w |-> <<>>,
          closed |-> FALSE, eof |-> FALSE, terminal |-> FALSE,
          firstDef |-> [b \in Sites |-> 0], defs |-> [b \in Sites |-> <<>>],
          calls |-> 0, cs |-> [m \in Items |-> "none"],
          rec |-> [m \in Items |-> NoPay], val |-> [m \in Items |-> NoVal],
          deps |-> [m \in Items |-> 0], wait |-> [b \in Sites |-> FALSE],
          cb |-> [b \in Sites |-> FALSE], latch |-> FALSE, pi |-> 0, pc |-> 1,
          np |-> [m \in Items |-> 0]]

\* ---- Server. cur > 0 is the open frame of item job st.job (O1). ----

Open ==
  /\ st.cur = 0
  /\ st.job \in Items
  /\ st' = [st EXCEPT !.cur = 1, !.pay = NoPay]

\* One slot of the item walk (LLP 0158 B15 server items 2-4). A Date
\* charges the frame scratch and leaves a marker. A Blob takes the next ID
\* and one unit, and starts its reads.
WalkNull == [st EXCEPT !.ss = @ + 1, !.pay[st.cur] = Mk("null", 0), !.cur = @ + 1]
WalkDate == [st EXCEPT !.ss = @ + 1 + DText, !.pay[st.cur] = Mk("D", 0), !.cur = @ + 1]
WalkBlob(b) ==
  [st EXCEPT !.ss = @ + 1, !.pay[st.cur] = Mk("B", st.nid), !.nid = @ + 1,
             !.pend = @ + 1, !.bs[b] = "read", !.bid[b] = st.nid, !.cur = @ + 1]
Walk ==
  /\ st.cur \in Slots
  /\ LET b == <<st.job, st.cur>> IN
       st' = CASE kind[b] = "D" -> WalkDate
               [] kind[b] = "B" -> WalkBlob(b)
               [] OTHER -> WalkNull

\* The item row is one block. The frame restores serializedSize on exit.
Emit ==
  /\ st.cur = S + 1
  /\ st' = [st EXCEPT !.q = Append(@, ItemRow(st.job, st.pay)), !.pend = @ + 1,
                      !.ss = 0, !.cur = 0, !.job = @ + 1, !.pay = NoPay]

Done ==
  /\ st.cur = 0
  /\ st.job = N + 1
  /\ st' = [st EXCEPT !.q = Append(@, CRow), !.job = N + 2]

\* Host read steps and the done ping of one Blob (LLP 0158 B2-B3).
Read(b) ==
  /\ st.cur = 0
  /\ st.bs[b] = "read"
  /\ st.rd[b] < W
  /\ st' = [st EXCEPT !.rd[b] = @ + 1]

Ping(b) ==
  /\ st.cur = 0
  /\ st.bs[b] = "read"
  /\ st.rd[b] = W
  /\ st' = [st EXCEPT !.bs[b] = "pinged", !.pinged = Append(@, b)]

\* One Blob retry pushes its whole input block (O1, O2).
Retry ==
  /\ st.cur = 0
  /\ st.pinged # <<>>
  /\ LET b == Head(st.pinged)
         defs == [i \in 1 .. W |-> DefRow(b, st.nid + i - 1)]
     IN st' = [st EXCEPT !.q = (@ \o defs) \o <<BmRow(b, st.bid[b])>>,
                         !.nid = @ + W, !.pend = @ + W, !.bs[b] = "retried",
                         !.pinged = Tail(@), !.firstDef[b] = st.nid]

\* Any flush cut writes the queue in order (O4, FT5).
Flush ==
  /\ st.cur = 0
  /\ st.q # <<>>
  /\ st' = [st EXCEPT !.w = Append(@, Head(st.q)), !.q = Tail(@), !.pend = @ - 1]

Close ==
  /\ st.cur = 0
  /\ ~st.closed
  /\ st.pend = 0
  /\ st' = [st EXCEPT !.closed = TRUE]

\* EOF only records receipt. It cannot release an item or terminal cell.
ReceiveEOF ==
  /\ st.pi = 0
  /\ st.closed /\ st.w = <<>> /\ ~st.eof
  /\ st' = [st EXCEPT !.eof = TRUE]

\* ---- Client. pi > 0 is an open parse of cell pi. ----

\* The row at b resolves its chunk and fulfills the one reference of its
\* marker, writing only that slot (LLP 0158 B6 case 2, B15 client item 5).
Wake(s, b) ==
  IF s.wait[b]
  THEN [s EXCEPT !.cb[b] = TRUE, !.wait[b] = FALSE,
                 !.val[b[1]][b[2]] = Val("Blob", 0), !.deps[b[1]] = @ - 1,
                 !.cs[b[1]] = IF s.deps[b[1]] = 1 /\ s.cs[b[1]] = "blocked"
                              THEN "done" ELSE @]
  ELSE [s EXCEPT !.cb[b] = TRUE]

Dispatch ==
  /\ st.pi = 0
  /\ st.w # <<>>
  /\ LET r == Head(st.w)
         s1 == [st EXCEPT !.w = Tail(@)]
     IN st' = CASE r.r = "item" ->
                     IF s1.cs[r.m] = "sub"
                     THEN [s1 EXCEPT !.rec[r.m] = r.p, !.cs[r.m] = "recipe",
                                     !.pi = r.m, !.pc = 1, !.np[r.m] = @ + 1]
                     ELSE [s1 EXCEPT !.rec[r.m] = r.p, !.cs[r.m] = "recipe"]
                [] r.r = "bm" -> Wake(s1, r.b)
                [] r.r = "C" -> [s1 EXCEPT !.latch = TRUE, !.terminal = st.calls = N + 1]
                [] OTHER -> [s1 EXCEPT !.defs[r.b] = Append(@, r.id)]

\* Call c parses a cell with a recipe at once, and otherwise subscribes so
\* that the fill parses it. Call N + 1 is the terminal.
Call ==
  /\ st.pi = 0
  /\ st.calls < N + 1
  /\ LET c == st.calls + 1 IN
       st' = IF c > N THEN [st EXCEPT !.calls = c, !.terminal = st.latch]
             ELSE IF st.cs[c] = "recipe"
                  THEN [st EXCEPT !.calls = c, !.pi = c, !.pc = 1, !.np[c] = @ + 1]
                  ELSE [st EXCEPT !.calls = c, !.cs[c] = "sub"]

\* One slot of the parse (LLP 0158 B15 client items 2 and 4). Case D makes
\* a new Date with no lookup. $B finds a ready chunk or waits on it.
ParseDate(m, s) == [st EXCEPT !.val[m][s] = Val("Date", st.np[m]), !.pc = @ + 1]
ParseBlob(m, s) ==
  IF st.cb[<<m, s>>]
  THEN [st EXCEPT !.val[m][s] = Val("Blob", 0), !.pc = @ + 1]
  ELSE [st EXCEPT !.val[m][s] = Val("null", 0), !.deps[m] = @ + 1,
                  !.wait[<<m, s>>] = TRUE, !.pc = @ + 1]
Parse ==
  /\ st.pi # 0
  /\ st.pc \in Slots
  /\ LET m == st.pi
         s == st.pc
     IN st' = CASE st.rec[m][s].k = "D" -> ParseDate(m, s)
                [] st.rec[m][s].k = "B" -> ParseBlob(m, s)
                [] OTHER -> [st EXCEPT !.val[m][s] = Val("null", 0), !.pc = @ + 1]

ParseEnd ==
  /\ st.pi # 0
  /\ st.pc = S + 1
  /\ st' = [st EXCEPT !.cs[st.pi] = IF st.deps[st.pi] = 0 THEN "done" ELSE "blocked",
                      !.pi = 0]

\* ---- Schedule choices. Each action is deterministic in its parameter. ----

Plain == {"open", "walk", "emit", "done", "retry", "flush", "close",
          "dispatch", "call", "parse", "parseEnd"}
Params == [a : Plain, b : {NoSite}] \cup [a : {"read", "ping"}, b : Sites]

Step(p) ==
  CASE p.a = "open" -> Open
    [] p.a = "walk" -> Walk
    [] p.a = "emit" -> Emit
    [] p.a = "done" -> Done
    [] p.a = "read" -> Read(p.b)
    [] p.a = "ping" -> Ping(p.b)
    [] p.a = "retry" -> Retry
    [] p.a = "flush" -> Flush
    [] p.a = "close" -> Close
    [] p.a = "dispatch" -> Dispatch
    [] p.a = "call" -> Call
    [] p.a = "parse" -> Parse
    [] p.a = "parseEnd" -> ParseEnd
=============================================================================
