------------------------ MODULE FlightInlineDateStep ------------------------
\* React pin f732f2ad70f3334c7631b4cf7da413b0471521ea
\* LLP 0166 B3: the inductive step of Couple, EnabledAgree and FrameJob.
\* Init is every state of a local universe that satisfies FrameJob, with
\* b = Erase(st), not only reachable states. Each schedule choice gets the
\* fields that its action reads or writes. One lockstep step follows, and
\* the three properties are checked after it. LLP 0166 B3 gives the
\* argument that a violation at any size maps into this universe.
EXTENDS FlightInlineDateCompose

VARIABLES act, steps

K0 == [x \in Sites |-> "null"]
S0 == Init0
Small == 0 .. 2
Ids == 2 .. 3
MkSet == {Mk("unset", 0), Mk("null", 0), Mk("D", 0), Mk("B", 2), Mk("B", 3)}
Pays == [Slots -> MkSet]
Vals == [Slots -> {Val("unset", 0), Val("null", 0), Val("Date", 1), Val("Date", 2), Val("Blob", 0)}]
ItemRows == {ItemRow(m, p) : m \in Items, p \in Pays}
RowSet == ItemRows \cup {CRow} \cup {DefRow(x, i) : x \in Sites, i \in Ids}
          \cup {BmRow(x, i) : x \in Sites, i \in Ids}
ShortQueues == {<<>>} \cup {<<r>> : r \in RowSet}
Pinged1 == {<<>>} \cup {<<x>> : x \in Sites}
CellStates == {"none", "sub", "recipe", "blocked", "done"}
BlobStates == {"none", "read", "pinged", "retried"}

Dom(a, y) ==
  CASE a = "open" ->
         {<<K0, [S0 EXCEPT !.job = j, !.cur = c, !.pay = p]>> :
            j \in 1 .. N + 2, c \in 0 .. S + 1, p \in Pays}
    [] a = "walk" ->
         {<<k, [S0 EXCEPT !.job = j, !.cur = c, !.ss = x, !.pay = p, !.nid = n, !.pend = e]>> :
            k \in [Sites -> Kinds], j \in 1 .. N + 2, c \in 0 .. S + 1, x \in 0 .. 4,
            p \in Pays, n \in Ids, e \in Small}
    [] a = "emit" ->
         {<<K0, [S0 EXCEPT !.job = j, !.cur = c, !.ss = x, !.pay = p, !.q = qq, !.pend = e]>> :
            j \in 1 .. N + 2, c \in 0 .. S + 1, x \in 0 .. 4, p \in Pays, qq \in ShortQueues, e \in Small}
    [] a = "done" ->
         {<<K0, [S0 EXCEPT !.job = j, !.cur = c, !.q = qq]>> :
            j \in 1 .. N + 2, c \in 0 .. S + 1, qq \in ShortQueues}
    [] a \in {"read", "ping"} ->
         {<<K0, [S0 EXCEPT !.cur = c, !.bs = v, !.rd = r, !.pinged = g]>> :
            c \in 0 .. S + 1, v \in [Sites -> BlobStates], r \in [Sites -> 0 .. W],
            g \in Pinged1}
    [] a = "retry" ->
         {<<K0, [S0 EXCEPT !.cur = c, !.pinged = g, !.bid = i, !.nid = n, !.q = qq, !.pend = e]>> :
            c \in 0 .. S + 1, g \in Pinged1, i \in [Sites -> Ids], n \in Ids,
            qq \in ShortQueues, e \in Small}
    [] a = "flush" ->
         {<<K0, [S0 EXCEPT !.cur = c, !.q = qq, !.w = ww, !.pend = e]>> :
            c \in 0 .. S + 1, qq \in ShortQueues, ww \in ShortQueues, e \in Small}
    [] a = "close" ->
         {<<K0, [S0 EXCEPT !.cur = c, !.closed = z, !.pend = e]>> :
            c \in 0 .. S + 1, z \in BOOLEAN, e \in Small}
    [] a = "dispatch" ->
         {<<K0, [S0 EXCEPT !.w = ww, !.pi = i, !.cs = v, !.rec = r, !.np = u]>> :
            ww \in {<<>>} \cup {<<x>> : x \in ItemRows}, i \in 0 .. N,
            v \in [Items -> CellStates], r \in [Items -> Pays], u \in [Items -> 0 .. 1]}
         \cup
         {<<K0, [S0 EXCEPT !.w = ww, !.pi = i, !.cs = v, !.val = l, !.deps = d,
                           !.wait = z, !.cb = h]>> :
            ww \in {<<BmRow(x, 2)>> : x \in Sites}, i \in 0 .. N,
            v \in [Items -> CellStates], l \in [Items -> Vals], d \in [Items -> Small],
            z \in [Sites -> BOOLEAN], h \in [Sites -> BOOLEAN]}
         \cup
         {<<K0, [S0 EXCEPT !.w = ww, !.pi = i, !.latch = z]>> :
            ww \in {<<CRow>>} \cup {<<DefRow(x, 2)>> : x \in Sites}, i \in 0 .. N,
            z \in BOOLEAN}
    [] a = "call" ->
         {<<K0, [S0 EXCEPT !.pi = i, !.calls = c, !.cs = v, !.np = u]>> :
            i \in 0 .. N, c \in 0 .. N + 1, v \in [Items -> CellStates],
            u \in [Items -> 0 .. 1]}
    [] a = "parse" ->
         {<<K0, [S0 EXCEPT !.pi = i, !.pc = c, !.rec = r, !.cb = h, !.val = l,
                           !.deps = d, !.wait = z, !.np = u]>> :
            i \in 0 .. N, c \in 1 .. S + 1, r \in [Items -> Pays],
            h \in [Sites -> BOOLEAN], l \in [Items -> Vals], d \in [Items -> Small],
            z \in [Sites -> BOOLEAN], u \in [Items -> 0 .. 1]}
    [] a = "parseEnd" ->
         {<<K0, [S0 EXCEPT !.pi = i, !.pc = c, !.deps = d, !.cs = v]>> :
            i \in 0 .. N, c \in 1 .. S + 1, d \in [Items -> Small],
            v \in [Items -> CellStates]}

StepInit ==
  /\ act \in Params
  /\ \E d \in Dom(act.a, act.b) : kind = d[1] /\ st = d[2]
  /\ FrameJob
  /\ b = Erase(st)
  /\ steps = 0

StepNext ==
  /\ steps = 0
  /\ T!Step(act) /\ Base!Step(act)
  /\ UNCHANGED <<kind, act>>
  /\ steps' = 1

StepSpec == StepInit /\ [][StepNext]_<<kind, st, b, act, steps>>

\* Couple after one step from any universe state.
\* @ref LLP 0166#b3
StepCouple == Couple

\* Guard agreement at any universe state and after one step.
\* @ref LLP 0166#b3
StepEnabledAgree ==
  /\ SameGuards
  /\ (steps = 0 /\ ENABLED T!Step(act) => ENABLED StepNext)

\* FrameJob after one step from any universe state.
\* @ref LLP 0166#b3
StepFrameJob == FrameJob
=============================================================================
