----------------------- MODULE FlightWordCertificate -----------------------
\* LLP 0134: one producer-word certificate across the ordinary Promise,
\* definition, registry symbol, iterator and debug families of one response.
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS NP, NB, NL, NS, NI, ND, EmptyBin, Terminal, Pinned,
          CallsA, CallsB, Fault

VARIABLES next, seen, idOf, mat, walked, xStartQ, itemsQ, termQ, diags,
          regQ, impQ, mainW, dbgW, rcvM, eof,
          inst, rcvd, refOf, ready, stuck, dem, obs,
          xStart, xItems, xTerm, front, calls, out

prod == <<next, seen, idOf, mat, walked, xStartQ, itemsQ, termQ, diags,
          regQ, impQ, mainW, dbgW>>
client == <<rcvM, eof, inst, rcvd, refOf, ready, stuck, dem, obs,
            xStart, xItems, xTerm, front, calls, out>>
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
Max(a, b) == IF a >= b THEN a ELSE b
IsDef(i) == i[1] \in {"B", "L"}
IsSym(i) == i[1] = "S"
IsBin(r) == r.who[1] = "B"
IsText(r) == r.who[1] = "L"

\* Byte lengths of length rows. Long text stands for at least 1024 units.
DefLen(i) == IF i[1] = "B" THEN (IF EmptyBin /\ i[2] = 1 THEN 0 ELSE 1) ELSE 2
NoLen == -1
Row(k, w, id, len, ref) == [kind |-> k, who |-> w, id |-> id, len |-> len, ref |-> ref]
Rows(s, k, ids) ==
  [j \in 1 .. Len(s) |-> Row(k, s[j], ids[s[j]], IF k = "def" THEN DefLen(s[j]) ELSE NoLen, None)]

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
      dRows == Rows(SelectSeq(ord, IsDef), "def", ids)
  IN /\ seen' = seen \cup vs
     /\ next' = next + Cardinality(new)
     /\ idOf' = ids
     /\ mat' = IF O \in vs /\ mat = None THEN w ELSE mat
     /\ walked' = walked \cup {w}
     \* Fresh definitions precede the first referring model in the regular
     \* FIFO. Symbols go to the import queue.
     /\ regQ' = CASE Fault = "defafter" -> regQ \o <<model>> \o dRows
                  [] Fault = "latetext" ->
                       regQ \o SelectSeq(dRows, IsBin) \o <<model>>
                            \o SelectSeq(dRows, IsText)
                  [] OTHER -> regQ \o dRows \o <<model>>
     /\ impQ' = impQ \o Rows(SelectSeq(ord, IsSym), "sym", ids)

ProdOnly == UNCHANGED client

WalkRoot ==
  /\ walked = {}
  /\ Walk(Root, RootVisits)
  /\ UNCHANGED <<xStartQ, itemsQ, termQ, diags, mainW, dbgW>> /\ ProdOnly

\* The settlement order is the producer's free choice. The first walk to
\* reach "o" materializes it and later walks refer to it.
WalkPromise(p) ==
  /\ Root \in walked
  /\ <<"P", p>> \notin walked
  /\ Walk(<<"P", p>>, PromiseVisits)
  /\ UNCHANGED <<xStartQ, itemsQ, termQ, diags, mainW, dbgW>> /\ ProdOnly

XId == idOf[<<"X", 1>>]

IterStart ==
  /\ Iter /\ Root \in walked /\ ~xStartQ
  /\ xStartQ' = TRUE
  /\ regQ' = Append(regQ, Row("start", <<"X", 1>>, XId, NoLen, None))
  /\ UNCHANGED <<next, seen, idOf, mat, walked, itemsQ, termQ, diags, impQ,
                 mainW, dbgW>> /\ ProdOnly

\* Items reuse the handle ID with their own ordinals.
IterItem ==
  /\ xStartQ /\ itemsQ < NI
  /\ itemsQ' = itemsQ + 1
  /\ regQ' = Append(regQ, Row("item", <<"I", itemsQ + 1>>, XId, NoLen, None))
  /\ UNCHANGED <<next, seen, idOf, mat, walked, xStartQ, termQ, diags, impQ,
                 mainW, dbgW>> /\ ProdOnly

\* The terminal uses the unit reserved with the handle, not a new ID. Under
\* the LLP 0130 B6 capacity premise E follows the regular suffix.
IterTerm ==
  /\ xStartQ /\ ~termQ
  /\ itemsQ = NI \/ Fault = "termearly"
  /\ termQ' = TRUE
  /\ regQ' = Append(regQ, Row("term", <<"T", 0>>, XId, NoLen, None))
  /\ UNCHANGED <<next, seen, idOf, mat, walked, xStartQ, itemsQ, diags, impQ,
                 mainW, dbgW>> /\ ProdOnly

\* A debug outline reserves from the same counter on its own endpoint.
Diag ==
  /\ Root \in walked /\ diags < ND
  /\ diags' = diags + 1
  /\ next' = next + 1
  /\ dbgW' = Append(dbgW, Row("diag", <<"D", diags + 1>>, next, NoLen, None))
  /\ UNCHANGED <<seen, idOf, mat, walked, xStartQ, itemsQ, termQ, regQ, impQ,
                 mainW>> /\ ProdOnly

\* Each queue keeps FIFO order. Either head may be submitted next. This
\* over-approximates the import loop break of ReactFlightServer.js:8050,
\* after which the regular loop at :8148 still writes.
FlushImp ==
  /\ impQ # <<>>
  /\ mainW' = Append(mainW, Head(impQ)) /\ impQ' = Tail(impQ)
  /\ UNCHANGED <<next, seen, idOf, mat, walked, xStartQ, itemsQ, termQ, diags,
                 regQ, dbgW>> /\ ProdOnly

FlushReg ==
  /\ regQ # <<>>
  /\ mainW' = Append(mainW, Head(regQ)) /\ regQ' = Tail(regQ)
  /\ UNCHANGED <<next, seen, idOf, mat, walked, xStartQ, itemsQ, termQ, diags,
                 impQ, dbgW>> /\ ProdOnly

ProducerDone ==
  /\ walked = Owners
  /\ (Iter => xStartQ /\ itemsQ = NI /\ termQ)
  /\ diags = ND

Closed == ProducerDone /\ regQ = <<>> /\ impQ = <<>>

\* Client. A model or definition row dispatches once, in word order.
Calls0 == [r \in Readers |-> [k \in 1 .. Calls(r) |-> Unset]]

\* The certified outcome of reader call k, chosen from the author only.
CertCall(k) ==
  IF k <= NI THEN <<"item", k>>
  ELSE IF k = T THEN (IF Terminal = "return" THEN Ret ELSE Rej)
  ELSE Done

\* The pinned outcome a call k obtains once its slot is determined, or Pend.
Settle(k, items, term, f) ==
  IF k <= items THEN <<"item", k>>
  ELSE IF ~term THEN Pend
  ELSE IF k = T THEN (IF Terminal = "return" THEN Ret ELSE Rej)
  ELSE IF Terminal = "reject" /\ k <= f THEN Rej
  ELSE Done

Resolve(o, items, term, f) ==
  [r \in Readers |-> [k \in 1 .. Calls(r) |->
     IF o[r][k] = Pend THEN Settle(k, items, term, f) ELSE o[r][k]]]

SymDeps(w, ref) == Direct(w) \cup (IF ref = w THEN Syms ELSE {})
Deps(w) == /\ Direct(w) \subseteq inst
           /\ IF refOf[w] = w THEN Leaves \subseteq inst
              ELSE IF refOf[w] = None THEN TRUE
              ELSE refOf[w] \in ready

RecvM ==
  /\ rcvM < Len(mainW)
  /\ LET r == mainW[rcvM + 1] IN
     /\ rcvM' = rcvM + 1
     /\ inst' = IF r.kind \in {"def", "sym"} THEN inst \cup {r.who} ELSE inst
     /\ rcvd' = IF r.kind = "model" THEN rcvd \cup {r.who} ELSE rcvd
     /\ refOf' = IF r.kind = "model" THEN [refOf EXCEPT ![r.who] = r.ref] ELSE refOf
     \* The faulty client waits only on symbols installed before the model.
     /\ stuck' = IF r.kind = "model" /\ Fault = "nolate"
                    /\ ~(SymDeps(r.who, r.ref) \subseteq inst)
                 THEN stuck \cup {r.who} ELSE stuck
     /\ xStart' = (xStart \/ r.kind = "start")
     /\ xItems' = IF r.kind = "item" THEN xItems + 1 ELSE xItems
     /\ xTerm' = (xTerm \/ r.kind = "term")
     \* The error latch freezes the reservation frontier (LLP 0130 B7).
     /\ front' = IF r.kind = "term" /\ Terminal = "reject"
                 THEN IF Pinned THEN Max(T, Max(calls["A"], calls["B"])) ELSE T
                 ELSE front
     /\ out' = IF r.kind \in {"item", "term"}
               THEN Resolve(out, xItems', xTerm', front')
               ELSE out
     /\ UNCHANGED <<eof, ready, dem, obs, calls>>
  /\ UNCHANGED prod

\* Normal end after the whole main word. It supplies no row or grant.
Eof ==
  /\ Closed /\ rcvM = Len(mainW) /\ ~eof
  /\ eof' = TRUE
  /\ ready' = IF Fault = "eofgrant" THEN rcvd ELSE ready
  /\ UNCHANGED <<rcvM, inst, rcvd, refOf, stuck, dem, obs,
                 xStart, xItems, xTerm, front, calls, out>>
  /\ UNCHANGED prod

Demand(w) ==
  /\ w \notin dem
  /\ dem' = dem \cup {w}
  /\ UNCHANGED <<rcvM, eof, inst, rcvd, refOf, ready, stuck, obs,
                 xStart, xItems, xTerm, front, calls, out>>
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
                 xStart, xItems, xTerm, front, calls, out>>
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
                 xStart, xItems, xTerm, front, calls>>
  /\ UNCHANGED <<out>>
  /\ UNCHANGED prod

\* Each reader numbers its own calls on the retained handle, early or late.
Call(r) ==
  /\ obs[Root].set /\ xStart /\ calls[r] < Calls(r)
  /\ calls' = [calls EXCEPT ![r] = calls[r] + 1]
  /\ out' = [out EXCEPT ![r][calls[r] + 1] =
               Settle(calls[r] + 1, xItems, xTerm, front)]
  /\ UNCHANGED <<rcvM, eof, inst, rcvd, refOf, ready, stuck, dem, obs,
                 xStart, xItems, xTerm, front>>
  /\ UNCHANGED prod

Init ==
  /\ next = 1 /\ seen = {} /\ idOf = [i \in Reservable |-> -1] /\ mat = None
  /\ walked = {} /\ xStartQ = FALSE /\ itemsQ = 0 /\ termQ = FALSE /\ diags = 0
  /\ regQ = <<>> /\ impQ = <<>> /\ mainW = <<>> /\ dbgW = <<>>
  /\ rcvM = 0 /\ eof = FALSE
  /\ inst = {} /\ rcvd = {} /\ refOf = [w \in Owners |-> Unset]
  /\ ready = {} /\ stuck = {} /\ dem = {} /\ obs = [w \in Owners |-> NoObs]
  /\ xStart = FALSE /\ xItems = 0 /\ xTerm = FALSE /\ front = 0
  /\ calls = [r \in Readers |-> 0] /\ out = Calls0

Producer == WalkRoot \/ (\E p \in Promises : WalkPromise(p))
            \/ IterStart \/ IterItem \/ IterTerm \/ Diag \/ FlushImp \/ FlushReg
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
DefRow(k, i) == mainW[k].kind \in {"def", "sym"} /\ mainW[k].who = i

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

\* @ref LLP 0134#b3
InstallBeforeRead ==
  \A k \in 1 .. Len(mainW) : MatRow(k) =>
    \A i \in Defs : \E m \in 1 .. (k - 1) : DefRow(m, i)

\* @ref LLP 0134#b3
GrantSound == \A w \in ready : w \in rcvd /\ Deps(w)

\* @ref LLP 0134#b4
NoEofGrant == [][eof' # eof => UNCHANGED <<ready, obs, out, inst, rcvd>>]_vars

\* @ref LLP 0134#b4
TerminalOwned ==
  /\ xTerm => xItems = NI
  /\ \A r \in Readers : \A k \in 1 .. Calls(r) :
       /\ (out[r][k] \in {Ret} => k = T)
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
