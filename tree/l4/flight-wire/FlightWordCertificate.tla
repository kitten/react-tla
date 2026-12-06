----------------------- MODULE FlightWordCertificate -----------------------
\* LLP 0134: one producer-word certificate across the ordinary Promise,
\* definition, registry symbol, iterator and debug families of one response.
\* Abstract model only. The model omissions are listed in LLP 0134 Model.
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS NP, NB, NL, NS, NI, ND, EmptyBin, Terminal, Repeat, Accepting,
          CallsA, CallsB, Fault

\* The call program is fixed before scheduling. A single-shot handle has one
\* cursor, so only reader A calls it. A rejecting X is admitted only with no
\* call beyond the terminal ordinal: surplus calls on it are outside this model.
ASSUME /\ Terminal \in {"none", "return", "reject"}
       /\ Terminal = "none" => NI = 0 /\ CallsA = 0 /\ CallsB = 0
       /\ ~Repeat => CallsB = 0 /\ Terminal # "reject"
       /\ Terminal = "reject" => CallsA <= NI + 1 /\ CallsB <= NI + 1

VARIABLES next, seen, idOf, mat, walked, xStartQ, itemsQ, termQ, diags,
          regQ, impQ, errQ, mainW, dbgW, rcvM, eof,
          inst, rcvd, refOf, ready, stuck, dem, obs,
          xItems, xTerm, calls, out

prod == <<next, seen, idOf, mat, walked, xStartQ, itemsQ, termQ, diags,
          regQ, impQ, errQ, mainW, dbgW>>
client == <<rcvM, eof, inst, rcvd, refOf, ready, stuck, dem, obs,
            xItems, xTerm, calls, out>>
vars == <<prod, client>>

\* Sentinels and outcome tags share the tuple type of owner names.
Root == <<"R", 0>>
O == <<"O", 0>>
None == <<"N", 0>>
Unset == <<"U", 0>>
Pend == <<"pend", 0>>
Ret == <<"ret", 0>>
Rej == <<"rej", 0>>
Done == <<"done", 0>>
NoObs == [set |-> FALSE, handles |-> {}, tok |-> None, leaves |-> {}]
\* The authored certificate is fixed before any schedule. One shared
\* container "o" holds every leaf. Each Promise fulfillment reaches it, or
\* the root does when there is no Promise.
Promises == 1 .. NP
PIds == {<<"P", p>> : p \in Promises}
Defs == {<<"B", j>> : j \in 1 .. NB} \cup {<<"L", j>> : j \in 1 .. NL}
Syms == {<<"S", j>> : j \in 1 .. NS}
Leaves == Defs \cup Syms
Iter == Terminal # "none"
XIds == IF Iter THEN {<<"X", 1>>} ELSE {}
Reservable == PIds \cup XIds \cup Leaves
A == Cardinality(Reservable) + ND
Owners == {Root} \cup PIds
Holders == IF NP = 0 THEN {Root} ELSE PIds
Readers == {"A", "B"}
Calls(r) == IF r = "A" THEN CallsA ELSE CallsB
T == NI + 1
MaxLen == 2

\* Fixed traversal rank within one walk: handles, then leaves in field order.
Rank(i) == CASE i[1] = "P" -> i[2]
             [] i[1] = "X" -> NP + 1
             [] i[1] = "B" -> NP + 1 + i[2]
             [] i[1] = "L" -> NP + 1 + NB + i[2]
             [] OTHER -> NP + 1 + NB + NL + i[2]
Pos(S, i) == Cardinality({j \in S : Rank(j) < Rank(i)})
Sorted(S) == [k \in 1 .. Cardinality(S) |-> CHOOSE i \in S : Pos(S, i) = k - 1]
IsDef(i) == i[1] \in {"B", "L"}
IsSym(i) == i[1] = "S"
IsRegular(i) == IsDef(i) \/ i[1] = "X"
IsText(r) == r.who[1] = "L"
NotText(r) == ~IsText(r)
IsStart(r) == r.kind = "start"
NotStart(r) == ~IsStart(r)

\* Byte lengths of length rows. Long text stands for at least 1024 units.
DefLen(i) == IF i[1] = "B" THEN (IF EmptyBin /\ i[2] = 1 THEN 0 ELSE 1) ELSE 2
NoLen == -1
Row(k, w, id, len, ref) == [kind |-> k, who |-> w, id |-> id, len |-> len, ref |-> ref]
\* A handle visit queues the stream start row, ReactFlightServer.js:2006-2030.
RowFor(i, ids) ==
  IF i[1] = "X" THEN Row("start", i, ids[i], NoLen, None)
  ELSE Row("def", i, ids[i], DefLen(i), None)
RegRows(s, ids) == [j \in 1 .. Len(s) |-> RowFor(s[j], ids)]
SymRows(s, ids) == [j \in 1 .. Len(s) |-> Row("sym", s[j], ids[s[j]], NoLen, None)]

\* The root also holds every registry symbol in its own field, so a later
\* walk through "o" meets each symbol again.
Direct(w) == IF w = Root THEN Syms ELSE {}
RootVisits == PIds \cup XIds \cup Syms \cup (IF NP = 0 THEN {O} \cup Leaves ELSE {})
PromiseVisits == IF O \in seen /\ Fault # "copy" THEN {} ELSE {O} \cup Leaves

\* A first visit advances the request counter once. A repeated registry
\* symbol reuses its written ID and a registered container is referred to
\* as a whole, so neither reserves.
FirstVisits(vs) ==
  ((vs \cap Reservable) \ seen)
  \cup (IF Fault = "resymbol" THEN vs \cap Syms \cap seen ELSE {})

Walk(w, vs) ==
  LET new == FirstVisits(vs)
      ord == Sorted(new)
      ids == [i \in Reservable |->
                IF i \in new
                THEN IF Fault = "collide" THEN next ELSE next + Pos(new, i)
                ELSE idOf[i]]
      ref == IF O \in vs THEN w ELSE IF w \in Holders THEN mat ELSE None
      model == Row("model", w, IF w = Root THEN 0 ELSE ids[w], NoLen, ref)
      wRows == RegRows(SelectSeq(ord, IsRegular), ids)
  IN /\ seen' = seen \cup vs
     /\ next' = next + Cardinality(new)
     /\ idOf' = ids
     /\ mat' = IF O \in vs /\ mat = None THEN w ELSE mat
     /\ walked' = walked \cup {w}
     /\ xStartQ' = (xStartQ \/ XIds \cap new # {})
     \* The start row and fresh definitions precede the model that reads
     \* them in the regular FIFO. Symbols go to the import queue.
     /\ regQ' = CASE Fault = "defafter" -> regQ \o <<model>> \o wRows
                  [] Fault = "latetext" ->
                       regQ \o SelectSeq(wRows, NotText) \o <<model>>
                            \o SelectSeq(wRows, IsText)
                  [] Fault = "startlate" ->
                       regQ \o SelectSeq(wRows, NotStart) \o <<model>>
                            \o SelectSeq(wRows, IsStart)
                  [] OTHER -> regQ \o wRows \o <<model>>
     /\ impQ' = impQ \o SymRows(SelectSeq(ord, IsSym), ids)

ProdOnly == UNCHANGED client

WalkRoot ==
  /\ walked = {}
  /\ Walk(Root, RootVisits)
  /\ UNCHANGED <<itemsQ, termQ, diags, errQ, mainW, dbgW>> /\ ProdOnly

\* The settlement order is the producer's free choice. The first walk to
\* reach "o" materializes it and later walks refer to it.
WalkPromise(p) ==
  /\ Root \in walked
  /\ <<"P", p>> \notin walked
  /\ Walk(<<"P", p>>, PromiseVisits)
  /\ UNCHANGED <<itemsQ, termQ, diags, errQ, mainW, dbgW>> /\ ProdOnly

XId == idOf[<<"X", 1>>]

\* Items reuse the handle ID with their own ordinals. The first progress
\* callback follows the root walk.
IterItem ==
  /\ xStartQ /\ itemsQ < NI
  /\ itemsQ' = itemsQ + 1
  /\ regQ' = Append(regQ, Row("item", <<"I", itemsQ + 1>>, XId, NoLen, None))
  /\ UNCHANGED <<next, seen, idOf, mat, walked, xStartQ, termQ, diags, impQ,
                 errQ, mainW, dbgW>> /\ ProdOnly

\* The terminal uses the unit reserved with the handle, not a new ID. A
\* return is a regular row. The rejection E is an error-queue row.
IterTerm ==
  /\ xStartQ /\ ~termQ
  /\ itemsQ = NI \/ Fault = "termearly"
  /\ termQ' = TRUE
  /\ LET r == Row("term", <<"T", 0>>, XId, NoLen, None) IN
       IF Terminal = "reject"
       THEN errQ' = Append(errQ, r) /\ UNCHANGED regQ
       ELSE regQ' = Append(regQ, r) /\ UNCHANGED errQ
  /\ UNCHANGED <<next, seen, idOf, mat, walked, xStartQ, itemsQ, diags, impQ,
                 mainW, dbgW>> /\ ProdOnly

\* A debug outline reserves from the same counter on its own endpoint.
Diag ==
  /\ Root \in walked /\ diags < ND
  /\ diags' = diags + 1
  /\ next' = next + 1
  /\ dbgW' = Append(dbgW, Row("diag", <<"D", diags + 1>>, next, NoLen, None))
  /\ UNCHANGED <<seen, idOf, mat, walked, xStartQ, itemsQ, termQ, regQ, impQ,
                 errQ, mainW>> /\ ProdOnly

\* Each queue keeps FIFO order. The import or regular head may be submitted
\* next. This over-approximates the import loop break of
\* ReactFlightServer.js:8050, after which the regular loop at :8148 still
\* writes.
FlushImp ==
  /\ impQ # <<>>
  /\ mainW' = Append(mainW, Head(impQ)) /\ impQ' = Tail(impQ)
  /\ UNCHANGED <<next, seen, idOf, mat, walked, xStartQ, itemsQ, termQ, diags,
                 regQ, errQ, dbgW>> /\ ProdOnly

FlushReg ==
  /\ regQ # <<>>
  /\ mainW' = Append(mainW, Head(regQ)) /\ regQ' = Tail(regQ)
  /\ UNCHANGED <<next, seen, idOf, mat, walked, xStartQ, itemsQ, termQ, diags,
                 impQ, errQ, dbgW>> /\ ProdOnly

\* The error loop at :8191 runs after the regular loop in the same flush. An
\* accepting writable never stops the regular loop, so E follows every
\* regular row queued before that flush. Without it a stopped regular suffix
\* can follow E.
FlushErr ==
  /\ errQ # <<>>
  /\ Accepting => regQ = <<>>
  /\ mainW' = Append(mainW, Head(errQ)) /\ errQ' = Tail(errQ)
  /\ UNCHANGED <<next, seen, idOf, mat, walked, xStartQ, itemsQ, termQ, diags,
                 regQ, impQ, dbgW>> /\ ProdOnly

ProducerDone ==
  /\ walked = Owners
  /\ (Iter => xStartQ /\ itemsQ = NI /\ termQ)
  /\ diags = ND

Closed == ProducerDone /\ regQ = <<>> /\ impQ = <<>> /\ errQ = <<>>

\* Client. A model or definition row dispatches once, in word order.
Calls0 == [r \in Readers |-> [k \in 1 .. Calls(r) |-> Unset]]

\* The certified outcome of reader call k, chosen from the author only.
CertCall(k) ==
  IF k <= NI THEN <<"item", k>>
  ELSE IF k = T THEN (IF Terminal = "return" THEN Ret ELSE Rej)
  ELSE Done

\* The outcome a call k obtains once its slot is determined, or Pend. A
\* surplus call after a return reads done (LLPs 0126 B4 and 0130 B5).
Settle(k, items, term) ==
  IF k <= items THEN <<"item", k>>
  ELSE IF ~term THEN Pend
  ELSE IF k = T THEN (IF Terminal = "return" THEN Ret ELSE Rej)
  ELSE Done

Resolve(o, items, term) ==
  [r \in Readers |-> [k \in 1 .. Calls(r) |->
     IF o[r][k] = Pend THEN Settle(k, items, term) ELSE o[r][k]]]

SymDeps(w, ref) == Direct(w) \cup (IF ref = w THEN Syms ELSE {})
\* The root reads its own symbols and the installed handle. A holder reads
\* every leaf it materializes, or waits on the materializing holder.
Deps(w) == /\ Direct(w) \subseteq inst
           /\ w = Root => XIds \subseteq inst
           /\ IF refOf[w] = w THEN Leaves \subseteq inst
              ELSE IF refOf[w] = None THEN TRUE
              ELSE refOf[w] \in ready

RecvM ==
  /\ rcvM < Len(mainW)
  /\ LET r == mainW[rcvM + 1] IN
     /\ rcvM' = rcvM + 1
     /\ inst' = IF r.kind \in {"def", "sym", "start"} THEN inst \cup {r.who} ELSE inst
     /\ rcvd' = IF r.kind = "model" THEN rcvd \cup {r.who} ELSE rcvd
     /\ refOf' = IF r.kind = "model" THEN [refOf EXCEPT ![r.who] = r.ref] ELSE refOf
     \* The faulty client waits only on symbols installed before the model.
     /\ stuck' = IF r.kind = "model" /\ Fault = "nolate"
                    /\ ~(SymDeps(r.who, r.ref) \subseteq inst)
                 THEN stuck \cup {r.who} ELSE stuck
     /\ xItems' = IF r.kind = "item" THEN xItems + 1 ELSE xItems
     /\ xTerm' = (xTerm \/ r.kind = "term")
     /\ out' = IF r.kind \in {"item", "term"}
               THEN Resolve(out, xItems', xTerm')
               ELSE out
     /\ UNCHANGED <<eof, ready, dem, obs, calls>>
  /\ UNCHANGED prod

\* Normal end after the whole main word. It supplies no row or grant.
Eof ==
  /\ Closed /\ rcvM = Len(mainW) /\ ~eof
  /\ eof' = TRUE
  /\ ready' = IF Fault = "eofgrant" THEN rcvd ELSE ready
  /\ UNCHANGED <<rcvM, inst, rcvd, refOf, stuck, dem, obs,
                 xItems, xTerm, calls, out>>
  /\ UNCHANGED prod

Demand(w) ==
  /\ w \notin dem
  /\ dem' = dem \cup {w}
  /\ UNCHANGED <<rcvM, eof, inst, rcvd, refOf, ready, stuck, obs,
                 xItems, xTerm, calls, out>>
  /\ UNCHANGED prod

\* A grant needs the received recipe and every prerequisite. A late symbol
\* wakes its reader when it installs (ReactFlightClient.js:2328 and :2083).
Grant(w) ==
  /\ w \in rcvd \ ready
  /\ w \notin stuck
  /\ Deps(w) \/ Fault = "early"
  /\ w \in dem \/ \E v \in dem \cap rcvd : refOf[v] = w
  /\ ready' = ready \cup {w}
  /\ UNCHANGED <<rcvM, eof, inst, rcvd, refOf, stuck, dem, obs,
                 xItems, xTerm, calls, out>>
  /\ UNCHANGED prod

ObsOf(w) ==
  [set |-> TRUE,
   handles |-> IF w = Root THEN PIds \cup XIds ELSE {},
   tok |-> refOf[w],
   leaves |-> (IF refOf[w] = None THEN {} ELSE Leaves \cap inst) \cup (Direct(w) \cap inst)]

Observe(w) ==
  /\ w \in dem \cap ready /\ ~obs[w].set
  /\ obs' = [obs EXCEPT ![w] = ObsOf(w)]
  /\ UNCHANGED <<rcvM, eof, inst, rcvd, refOf, ready, stuck, dem,
                 xItems, xTerm, calls, out>>
  /\ UNCHANGED prod

\* Each reader numbers its own calls on the retained handle, early or late.
\* A single-shot handle has only reader A, so this is its one cursor.
Call(r) ==
  /\ obs[Root].set /\ Iter /\ calls[r] < Calls(r)
  /\ calls' = [calls EXCEPT ![r] = calls[r] + 1]
  /\ out' = [out EXCEPT ![r][calls[r] + 1] = Settle(calls[r] + 1, xItems, xTerm)]
  /\ UNCHANGED <<rcvM, eof, inst, rcvd, refOf, ready, stuck, dem, obs,
                 xItems, xTerm>>
  /\ UNCHANGED prod

Init ==
  /\ next = 1 /\ seen = {} /\ idOf = [i \in Reservable |-> -1] /\ mat = None
  /\ walked = {} /\ xStartQ = FALSE /\ itemsQ = 0 /\ termQ = FALSE /\ diags = 0
  /\ regQ = <<>> /\ impQ = <<>> /\ errQ = <<>> /\ mainW = <<>> /\ dbgW = <<>>
  /\ rcvM = 0 /\ eof = FALSE
  /\ inst = {} /\ rcvd = {} /\ refOf = [w \in Owners |-> Unset]
  /\ ready = {} /\ stuck = {} /\ dem = {} /\ obs = [w \in Owners |-> NoObs]
  /\ xItems = 0 /\ xTerm = FALSE
  /\ calls = [r \in Readers |-> 0] /\ out = Calls0

Producer == WalkRoot \/ (\E p \in Promises : WalkPromise(p))
            \/ IterItem \/ IterTerm \/ Diag \/ FlushImp \/ FlushReg \/ FlushErr
Consumer == RecvM \/ Eof
            \/ (\E w \in Owners : Demand(w) \/ Grant(w) \/ Observe(w))
            \/ (\E r \in Readers : Call(r))

Next == Producer \/ Consumer

\* Delivery, demand, grant and call service are premises, not source facts.
Fairness == WF_vars(Producer) /\ WF_vars(RecvM)
            /\ \A w \in Owners : WF_vars(Demand(w)) /\ WF_vars(Grant(w))
                                 /\ WF_vars(Observe(w))
            /\ \A r \in Readers : WF_vars(Call(r))

Spec == Init /\ [][Next]_vars /\ Fairness

Completed ==
  /\ \A w \in Owners : obs[w].set
  /\ \A r \in Readers : calls[r] = Calls(r)
                        /\ \A k \in 1 .. Calls(r) : out[r][k] # Pend

RowsOf(s) == {s[k] : k \in 1 .. Len(s)}
Reserved == {i \in Reservable : idOf[i] >= 0}
Classes == {{w \in Owners : obs[w].set /\ obs[w].tok = c} :
            c \in {obs[w].tok : w \in {v \in Owners : obs[v].set}} \ {None}}
CertHandles(w) == IF w = Root THEN PIds \cup XIds ELSE {}
CertLeaves(w) == (IF w \in Holders THEN Leaves ELSE {}) \cup Direct(w)
MatRow(k) == mainW[k].kind = "model" /\ mainW[k].ref = mainW[k].who
DefRow(k, i) == mainW[k].kind \in {"def", "sym", "start"} /\ mainW[k].who = i
RootRow(k) == mainW[k].kind = "model" /\ mainW[k].who = Root

\* @ref LLP 0134#b2
ReservationConserved ==
  /\ (next - 1) + Cardinality(Reservable \ seen) + (ND - diags) = A
  /\ next - 1 <= A

\* @ref LLP 0134#b2
FramingAdmitted ==
  /\ \A r \in RowsOf(mainW) \cup RowsOf(dbgW) : 0 <= r.id /\ r.id <= A /\ r.len <= MaxLen
  /\ \A i, j \in Reserved : i # j => idOf[i] # idOf[j]
  /\ \A r \in RowsOf(dbgW) : \A i \in Reserved : r.id # idOf[i]

\* @ref LLP 0134#b2
EmptySuccessor ==
  Closed => \A k \in 1 .. Len(mainW) :
              mainW[k].kind = "def" /\ mainW[k].len = 0 =>
                \E m \in (k + 1) .. Len(mainW) : MatRow(m)

\* Fresh definitions precede their materializing reader and the start row
\* precedes the root that reads the handle.
\* @ref LLP 0134#b3
InstallBeforeRead ==
  \A k \in 1 .. Len(mainW) :
    /\ MatRow(k) => \A i \in Defs : \E m \in 1 .. (k - 1) : DefRow(m, i)
    /\ RootRow(k) => \A i \in XIds : \E m \in 1 .. (k - 1) : DefRow(m, i)

\* @ref LLP 0134#b3
GrantSound == \A w \in ready : w \in rcvd /\ Deps(w)

\* @ref LLP 0134#b4
NoEofGrant == [][eof' # eof => UNCHANGED <<ready, obs, out, inst, rcvd>>]_vars

\* @ref LLP 0134#b4
TerminalOwned ==
  /\ xTerm => xItems = NI
  /\ \A r \in Readers : \A k \in 1 .. Calls(r) :
       /\ (out[r][k] \in {Ret, Rej} => k = T)
       /\ (\A j \in 1 .. NI : out[r][k] = <<"item", j>> => j = k)

\* @ref LLP 0134#b5
CompletedAgrees ==
  Completed =>
    /\ \A w \in Owners : obs[w].handles = CertHandles(w) /\ obs[w].leaves = CertLeaves(w)
    /\ Classes = {Holders}
    /\ \A r \in Readers : \A k \in 1 .. Calls(r) : out[r][k] = CertCall(k)

\* @ref LLP 0134#b6
EventuallyCompletes == <>Completed

\* Model witnesses. A violation shows the abstract scenario is reachable in
\* this model, not that a concrete author and writable produce it.
SymbolBeforeRead ==
  \A k \in 1 .. Len(mainW) : mainW[k].kind = "model" =>
    \A i \in SymDeps(mainW[k].who, mainW[k].ref) : \E m \in 1 .. (k - 1) : DefRow(m, i)
MaterializerFixed == NP >= 2 => mat \in {None, <<"P", 1>>}
NoEarlyCall == \A r \in Readers : calls[r] > 0 => xTerm
=============================================================================
