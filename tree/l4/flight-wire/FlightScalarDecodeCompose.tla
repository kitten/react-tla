------------------- MODULE FlightScalarDecodeCompose -------------------
\* LLP 0172: the production client decoder at React f732f2ad70f3 refines
\* the abstract delivery steps of LLP 0165. The client processing of one
\* whole import row refines DeliverImp, of one whole regular row refines
\* DeliverReg, and a consumer read is a stutter. The wake of a pending
\* symbol chunk is the audited statement projection of LLP 0170, used
\* through INSTANCE, not a copy. Init is every state of a local universe
\* that satisfies ClientWF, not only reachable states. The projection and
\* its premises are in LLP 0172 B1-B2. Producer flush order and byte
\* framing are not modelled.
EXTENDS Integers, Sequences, FiniteSets, TLC

CONSTANT Pool  \* contents: text values and registry symbol keys

VARIABLES lab, cpc, fe, cs, crow, cval, obj, refs, fn, hval, hdeps, iq, rq,
          rid, own, prow, cap, pi, pv, hcur, after, a0,
          rpc, rsst, ri, wl, okind, oext, wfill, wost, woval, wrelAt, wrelOK, wnrel
client == <<cs, crow, cval, obj, refs, fn, hval, hdeps>>
locals == <<rid, own, prow, cap, pi, pv, hcur, after>>
wake == <<rpc, rsst, ri, wl, okind, oext, wfill, wost, woval, wrelAt, wrelOK, wnrel>>
vars == <<lab, cpc, fe, client, iq, rq, locals, a0, wake>>

Ids == 0 .. 3
Root == 0           \* the root model row
Pid == 1            \* the Promise task ID of the one Promise field
SymIds == {2, 3}    \* symbol row IDs (premise D1)

\* The abstract response with one scalar field and one Promise field.
A == INSTANCE FlightScalarIndependence
       WITH NF <- 1, NP <- 1, NC <- 1, Fault <- "none",
            In1 <- 0, In2 <- 0, h <- 0, st1 <- 0, st2 <- 0
\* The audited wake of LLP 0170. The handler fields hv and deps are the
\* client handler fields of each owner chunk. The other variables are the
\* locals of one wake.
R == INSTANCE FlightRefRelease
       WITH Owners <- Ids, N <- 2, pc <- rpc, sst <- rsst, i <- ri, L <- wl,
            kind <- okind, ext0 <- oext, fill <- wfill, hv <- hval,
            deps <- hdeps, ost <- wost, oval <- woval, relAt <- wrelAt,
            relOK <- wrelOK, nrel <- wnrel

F == <<"f", 1>>
P == <<"p", 1>>

\* Client values. The root object's fields are in obj. A Promise field
\* holds the chunk of its Promise ID (:3094).
None == [k |-> "none", c |-> 0]
NullV == A!NullV
TextV(c) == [k |-> "text", c |-> c]
SymV(c) == [k |-> "sym", c |-> c]
ChunkV(i) == [k |-> "chunk", c |-> i]
ObjV == [k |-> "obj", c |-> 0]
InlV == {NullV} \cup {TextV(c) : c \in Pool}
SymVs == {SymV(c) : c \in Pool}
ObjNone == [s \in {F, P} |-> None]

\* JSON tokens of a row, as the producer encodes them (LLP 0169 B1,
\* LLP 0168 B1): a plain string, null, '$' + hex, '$@' + hex, '$S' + key.
Txt(c) == <<"s", c>>
JNull == <<"null", 0>>
Ref(i) == <<"$", i>>
PRef(i) == <<"$@", i>>
SDef(c) == <<"$S", c>>
Enc(t) == CASE t.t = "val" /\ t.k = "text" -> Txt(t.c)
            [] t.t = "val" -> JNull
            [] t.t = "ref" -> Ref(t.id)
            [] OTHER -> PRef(t.id)
\* A row is a sequence of <<key, token>>. The root row keys are the slots
\* in field order. A value row is parsed with the wrapper key '' (:6507).
TokAt(r, s) == (CHOOSE e \in r.toks : e[1] = s)[2]
EncRow(r) == IF r.id = Root THEN <<<<F, Enc(TokAt(r, F))>>, <<P, Enc(TokAt(r, P))>>>>
             ELSE <<<<"", Enc(TokAt(r, P))>>>>
SymRowJ(c) == <<<<"", SDef(c)>>>>
Range(q) == {q[j] : j \in DOMAIN q}
JtOf(i, key) == (CHOOSE e \in Range(crow[i]) : e[1] = key)[2]

\* Whether the reference key is ''. A root field key is '' when fe holds.
KeyE(h) == IF h = Root THEN fe ELSE TRUE
OwnSlot(h) == IF h = Root THEN F ELSE P

\* ---- Refinement mapping ----
\* A symbol is installed once its row has been processed: the chunk holds
\* the unparsed row or the parsed symbol.
Installed(i) == i \in SymIds /\ cs[i] \in {"resolved", "init"}
KeyOf(i) == IF cs[i] = "resolved" THEN crow[i][1][2][2] ELSE cval[i].c
DecOf(v) == IF v.k \in {"text", "sym", "null"} THEN A!Dec(v.k, v.c, A!NoA) ELSE A!Unread
\* An unparsed row maps to the value that its parse gives now. A
\* reference to a symbol that is not installed would wait.
VDec(t) == CASE t[1] = "s" -> A!Dec("text", t[2], A!NoA)
             [] t[1] = "null" -> A!Dec("null", 0, A!NoA)
             [] t[1] = "$" -> IF Installed(t[2]) THEN A!Dec("sym", KeyOf(t[2]), A!NoA)
                              ELSE A!Dec("null", 0, A!NoA)
             [] OTHER -> A!Unread
VWaits(s, t) == IF t[1] = "$" /\ ~Installed(t[2]) THEN {<<s, t[2]>>} ELSE {}
HvV(h) == IF hval[h] = "null" THEN NullV ELSE None
DecF == CASE cs[Root] = "resolved" -> VDec(JtOf(Root, F))
          [] cs[Root] \in {"blocked", "init"} -> DecOf(obj[F])
          [] OTHER -> A!Unread
DecP == CASE cs[Pid] = "resolved" -> VDec(JtOf(Pid, ""))
          [] cs[Pid] = "blocked" -> DecOf(HvV(Pid))
          [] cs[Pid] = "init" -> DecOf(cval[Pid])
          [] OTHER -> A!Unread
Waits == (UNION {{<<OwnSlot(r.h), i>> : r \in Range(refs[i])} : i \in SymIds})
         \cup (IF cs[Root] = "resolved" THEN VWaits(F, JtOf(Root, F)) ELSE {})
         \cup (IF cs[Pid] = "resolved" THEN VWaits(P, JtOf(Pid, "")) ELSE {})
\* The producer fields are fixed after the walk (LLP 0172 B4 item 1).
AbsCl ==
  [A!Init0 EXCEPT !.cur = 3, !.walked = TRUE, !.next = 4, !.wr = {},
     !.pid = [s \in A!PSlots |-> Pid], !.settled = {1},
     !.regQ = rq, !.impQ = iq,
     !.imps = {<<i, KeyOf(i)>> : i \in {j \in SymIds : Installed(j)}},
     !.dec = [s \in A!Slots |-> IF s = F THEN DecF ELSE DecP],
     !.waits = Waits]
In0 == [s \in A!Slots |-> NullV]

\* ---- Client well-formedness (LLP 0172 B2 W1-W5) ----
NListed(h) == Cardinality(UNION {{<<i, j>> : j \in {k \in DOMAIN refs[i] : refs[i][k].h = h}} : i \in SymIds})
RowIds(q) == {q[j].id : j \in DOMAIN q}
ClientWF ==
  \* W1 ID kinds, sym chunks
  /\ \A i \in SymIds : fn[i] = FALSE /\ cs[i] # "blocked" /\ hdeps[i] = 0 /\ hval[i] = "obj"
  /\ \A i \in Ids : refs[i] # <<>> => i \in SymIds /\ cs[i] = "pending"
  /\ \A i \in Ids : (crow[i] # <<>>) = (cs[i] = "resolved")
  /\ \A i \in Ids : (cval[i] # None) = (cs[i] = "init")
  \* W2 references and owners
  /\ \A i \in SymIds : \A j \in DOMAIN refs[i] :
       LET r == refs[i][j]
       IN /\ r.h \in {Root, Pid} /\ cs[r.h] = "blocked" /\ r.e = KeyE(r.h)
          /\ r.h = Root => obj[F] = NullV
  /\ \A h \in {Root, Pid} :
       /\ NListed(h) <= 1
       /\ (cs[h] = "blocked") = (hdeps[h] > 0)
  /\ hdeps[Pid] = NListed(Pid)
  /\ hdeps[Root] \in NListed(Root) .. NListed(Root) + 1
  /\ hval[Root] = "obj"
  /\ hval[Pid] = IF cs[Pid] = "blocked" THEN "null" ELSE "obj"
  \* W3 function listeners
  /\ fn[Pid] => cs[Root] = "init"
  /\ \A h \in {Root, Pid} : fn[h] => cs[h] \in {"pending", "blocked"}
  \* W4 the parsed root
  /\ IF cs[Root] \in {"blocked", "init"}
     THEN obj[P] = ChunkV(Pid) /\ cs[Pid] # "none"
     ELSE obj = ObjNone
  \* W5 queued rows: one row per ID, root row first, chunk not resolved
  /\ RowIds(iq) \subseteq SymIds /\ Cardinality(RowIds(iq)) = Len(iq)
  /\ RowIds(rq) \subseteq {Root, Pid} /\ Cardinality(RowIds(rq)) = Len(rq)
  /\ \A j \in DOMAIN rq : j > 1 => rq[j].id # Root
  /\ \A i \in RowIds(iq) \cup RowIds(rq) : cs[i] \in {"none", "pending"}

\* ---- Local universe (LLP 0172 B4) ----
\* A step reads one symbol ID, S1. S2 is only an unrelated queued import
\* row (LLP 0172 B4 item 3).
S1 == 2
S2 == 3
JF == {Txt(c) : c \in Pool} \cup {JNull, Ref(S1)}
AT == {A!Tok("val", "text", c, 0) : c \in Pool} \cup {A!Tok("val", "null", 0, 0)}
      \cup {A!Tok("ref", "sym", 0, S1)}
RootRows == {A!Row("model", Root, {<<F, t>>, <<P, A!Tok("prom", "none", 0, Pid)>>}, 0) : t \in AT}
PRows == {A!Row("model", Pid, {<<P, t>>}, 0) : t \in AT}
ImpRows(i) == {A!Row("imp", i, {}, c) : c \in Pool}
Seq01(S) == {<<>>} \cup {<<x>> : x \in S}
RQs == {<<r>> \o t : r \in RootRows, t \in Seq01(PRows)} \cup {<<r>> : r \in PRows}
IQs == {<<r>> \o t : r \in ImpRows(S1), t \in Seq01(ImpRows(S2))}
CS == {"none", "pending", "resolved", "blocked", "init"}
RefOf(h) == [h |-> h, e |-> KeyE(h)]
RefLists == {<<RefOf(Root)>>, <<RefOf(Pid)>>,
             <<RefOf(Root), RefOf(Pid)>>, <<RefOf(Pid), RefOf(Root)>>}
RowChoices(i, s) ==
  IF s # "resolved" THEN {<<>>}
  ELSE CASE i = Root -> {<<<<F, t>>, <<P, PRef(Pid)>>>> : t \in JF}
         [] i = Pid -> {<<<<"", t>>>> : t \in JF}
         [] OTHER -> {SymRowJ(c) : c \in Pool}
ValChoices(i, s) ==
  IF s # "init" THEN {None}
  ELSE CASE i = Root -> {ObjV} [] i = Pid -> InlV \cup SymVs [] OTHER -> SymVs

Init ==
  /\ lab \in {"imp", "reg", "read0", "readP"}
  /\ fe \in BOOLEAN
  \* Choices are pruned by W1-W5 as they are made; ClientWF is the filter.
  /\ \E c0, c1 \in CS, c2 \in CS \ {"blocked"} :
       /\ c1 = "blocked" => c2 = "pending"
       /\ lab = "readP" => c0 = "init"
       /\ c0 \in {"blocked", "init"} => c1 # "none"
       /\ cs = [i \in Ids |-> CASE i = 0 -> c0 [] i = 1 -> c1 [] i = 2 -> c2 [] OTHER -> "none"]
  /\ iq \in IF lab = "imp" THEN {q \in IQs : cs[S1] \in {"none", "pending"}} ELSE {<<>>}
  /\ rq \in IF lab = "reg" THEN {q \in RQs : \A j \in DOMAIN q : cs[q[j].id] \in {"none", "pending"}}
           ELSE {<<>>}
  /\ \E r0 \in RowChoices(0, cs[0]), r1 \in RowChoices(1, cs[1]), r2 \in RowChoices(2, cs[2]) :
       crow = [i \in Ids |-> CASE i = 0 -> r0 [] i = 1 -> r1 [] i = 2 -> r2 [] OTHER -> <<>>]
  /\ \E v1 \in ValChoices(1, cs[1]), v2 \in ValChoices(2, cs[2]) :
       cval = [i \in Ids |-> CASE i = 0 -> IF cs[0] = "init" THEN ObjV ELSE None
                               [] i = 1 -> v1 [] i = 2 -> v2 [] OTHER -> None]
  /\ obj \in IF cs[Root] \in {"blocked", "init"}
             THEN {[s \in {F, P} |-> IF s = P THEN ChunkV(Pid) ELSE v] : v \in InlV \cup SymVs}
             ELSE {ObjNone}
  /\ \E l2 \in IF cs[2] = "pending" THEN RefLists ELSE {<<>>} :
       /\ \A j \in DOMAIN l2 : cs[l2[j].h] = "blocked" /\ (l2[j].h = Root => obj[F] = NullV)
       /\ cs[Pid] = "blocked" => \E j \in DOMAIN l2 : l2[j].h = Pid
       /\ refs = [i \in Ids |-> IF i = 2 THEN l2 ELSE <<>>]
  /\ \E f0 \in IF cs[0] \in {"pending", "blocked"} THEN BOOLEAN ELSE {FALSE},
       f1 \in IF cs[1] \in {"pending", "blocked"} /\ cs[0] = "init" THEN BOOLEAN ELSE {FALSE} :
       fn = [i \in Ids |-> CASE i = 0 -> f0 [] i = 1 -> f1 [] OTHER -> FALSE]
  /\ hval = [i \in Ids |-> IF i = Pid /\ cs[i] = "blocked" THEN "null" ELSE "obj"]
  /\ \E d0 \in IF cs[0] = "blocked" THEN 1 .. 2 ELSE {0} :
       hdeps = [i \in Ids |-> CASE i = 0 -> d0 [] i = 1 -> IF cs[1] = "blocked" THEN 1 ELSE 0
                                [] OTHER -> 0]
  /\ ClientWF
  /\ A!WellFormedSt(AbsCl)
  /\ cpc = "start"
  /\ rid = IF lab = "imp" THEN Head(iq).id ELSE IF lab = "reg" THEN Head(rq).id
           ELSE IF lab = "read0" THEN Root ELSE Pid
  /\ own = 0 /\ prow = <<>> /\ cap = FALSE /\ pi = 1 /\ pv = <<None, None>>
  /\ hcur = FALSE /\ after = "none"
  /\ rpc = "idle" /\ rsst = "none" /\ ri = 0 /\ wl = <<>>
  /\ okind = [h \in Ids |-> "obj"] /\ oext = [h \in Ids |-> 0]
  /\ wfill = <<>> /\ wost = [h \in Ids |-> "blocked"] /\ woval = [h \in Ids |-> "null"]
  /\ wrelAt = [h \in Ids |-> 0] /\ wrelOK = [h \in Ids |-> TRUE] /\ wnrel = [h \in Ids |-> 0]
  /\ a0 = AbsCl

\* ---- Row entry: processFullStringRow (:6001) default case -> resolveModel ----
\* :3745 chunks.get(id). A missing chunk gets the row unparsed
\* (:3747-3754). Otherwise resolveModelChunk (:3759).
Row == IF lab = "imp" THEN SymRowJ(Head(iq).key) ELSE EncRow(Head(rq))
Pop == /\ iq' = IF lab = "imp" THEN Tail(iq) ELSE iq
       /\ rq' = IF lab = "reg" THEN Tail(rq) ELSE rq
E3745 ==
  /\ cpc = "start" /\ lab \in {"imp", "reg"}
  /\ Pop
  /\ IF cs[rid] = "none"
     THEN /\ cs' = [cs EXCEPT ![rid] = "resolved"] /\ crow' = [crow EXCEPT ![rid] = Row]
          /\ cpc' = "ret"
          /\ UNCHANGED <<prow, wake>>
     ELSE IF lab = "imp"
     \* :3759 -> :1014 resolveModelChunk: the LLP 0170 wake. Load its
     \* locals from the chunk's wait list and the owner handlers.
     THEN /\ cpc' = "wake" /\ prow' = Row
          /\ rpc' = "L1019" /\ rsst' = cs[rid] /\ ri' = 0 /\ wl' = refs[rid]
          /\ okind' = [h \in Ids |-> IF hval[h] = "null" THEN "root" ELSE "obj"]
          /\ oext' = [h \in Ids |-> hdeps[h] - R!Cnt(refs[rid], h)]
          /\ wfill' = [j \in DOMAIN refs[rid] |-> R!Null]
          /\ wost' = [h \in Ids |-> "blocked"] /\ woval' = [h \in Ids |-> R!Null]
          /\ wrelAt' = [h \in Ids |-> 0] /\ wrelOK' = [h \in Ids |-> TRUE]
          /\ wnrel' = [h \in Ids |-> 0]
          /\ UNCHANGED <<cs, crow>>
     ELSE /\ cpc' = "D1019" /\ prow' = Row
          /\ UNCHANGED <<cs, crow, wake>>
  /\ UNCHANGED <<lab, fe, cval, obj, refs, fn, hval, hdeps, rid, own, cap, pi, pv, hcur, after, a0>>

\* ---- Import row: the LLP 0170 statements, then the return ----
WakeStep == /\ cpc = "wake"
            /\ \/ R!L1019 \/ R!L1028 \/ R!L1034 \/ R!L1040 \/ R!L729
               \/ R!L2215 \/ R!L2226 \/ R!L2273 \/ R!L2045 \/ R!L2016
            /\ UNCHANGED <<lab, cpc, fe, cs, crow, cval, obj, refs, fn, iq, rq, locals, a0>>
\* The wake has returned. The symbol chunk holds its row, or the symbol if
\* it had listeners (:1027-1038). Each filled root slot holds the symbol
\* (:2221). A released owner chunk is INITIALIZED with oval (:2016-2032).
\* Its function listeners are called in the nested wake (:2032) and leave
\* the list (premise P7). Its handler is unreachable afterwards.
OvalV(x, c) == CASE x = R!Sym -> SymV(c) [] x = R!Obj -> ObjV [] OTHER -> NullV
WakeRet ==
  /\ cpc = "wake" /\ rpc = "done"
  /\ LET c == prow[1][2][2]
         rel(h) == h \in {Root, Pid} /\ wost[h] = "init"
     IN /\ cs' = [j \in Ids |-> IF j = rid THEN (IF rsst = "init" THEN "init" ELSE "resolved")
                                ELSE IF rel(j) THEN "init" ELSE cs[j]]
        /\ crow' = [crow EXCEPT ![rid] = IF rsst = "init" THEN <<>> ELSE prow]
        /\ cval' = [j \in Ids |-> IF j = rid /\ rsst = "init" THEN SymV(c)
                                  ELSE IF rel(j) THEN OvalV(woval[j], c) ELSE cval[j]]
        /\ obj' = IF \E j \in DOMAIN wl : wl[j].h = Root /\ wfill[j] = R!Sym
                  THEN [obj EXCEPT ![F] = SymV(c)] ELSE obj
        /\ refs' = [refs EXCEPT ![rid] = <<>>]
        /\ fn' = [j \in Ids |-> IF rel(j) THEN FALSE ELSE fn[j]]
        /\ hval' = [j \in Ids |-> IF rel(j) THEN "obj" ELSE hval[j]]
  /\ cpc' = "ret"
  /\ UNCHANGED <<lab, fe, hdeps, iq, rq, locals, a0, wake>>

\* ---- Regular row: resolveModelChunk (:1014) ----
\* :1019 the chunk is PENDING. Any other status is the stream path, which
\* the universe excludes (W5); a state stuck here is a deadlock.
D1019 == /\ cpc = "D1019" /\ cs[rid] = "pending"
         /\ cpc' = "D1028"
         /\ UNCHANGED <<lab, fe, client, iq, rq, locals, a0, wake>>
\* :1027-1033 capture the listeners and store the row. :1034 parse now
\* only if there were listeners. On a root or Promise chunk they are
\* function listeners (W1).
D1028 == /\ cpc = "D1028"
         /\ cap' = fn[rid] /\ fn' = [fn EXCEPT ![rid] = FALSE]
         /\ cs' = [cs EXCEPT ![rid] = "resolved"] /\ crow' = [crow EXCEPT ![rid] = prow]
         /\ IF fn[rid] THEN cpc' = "P1344" /\ own' = rid /\ after' = "D1040"
            ELSE cpc' = "ret" /\ UNCHANGED <<own, after>>
         /\ UNCHANGED <<lab, fe, cval, obj, refs, hval, hdeps, iq, rq, rid, prow, pi, pv, hcur, a0, wake>>
\* :1040 wakeChunkIfInitialized (:785). INITIALIZED: wakeChunk calls the
\* function listeners (premise P7). BLOCKED: :795-835 find no reference
\* and put the listeners back.
D1040 == /\ cpc = "D1040"
         /\ fn' = [fn EXCEPT ![own] = IF cs[own] = "blocked" THEN cap ELSE FALSE]
         /\ cpc' = "ret"
         /\ UNCHANGED <<lab, fe, cs, crow, cval, obj, refs, hval, hdeps, iq, rq, locals, a0, wake>>

\* ---- Consumer read: getRoot (:546) or the Promise field, then ----
\* reactPromiseThen (:325). A RESOLVED_MODEL chunk is parsed first.
T325 == /\ cpc = "start" /\ lab \in {"read0", "readP"}
        /\ IF cs[rid] = "none"
           THEN cs' = [cs EXCEPT ![rid] = "pending"] /\ cpc' = "T370" /\ UNCHANGED <<crow, own, after, prow>>
           ELSE IF cs[rid] = "resolved"
           THEN cpc' = "P1344" /\ own' = rid /\ after' = "T370" /\ prow' = crow[rid]
                /\ UNCHANGED <<cs, crow>>
           ELSE cpc' = "T370" /\ UNCHANGED <<cs, crow, own, after, prow>>
        /\ UNCHANGED <<lab, fe, cval, obj, refs, fn, hval, hdeps, iq, rq, rid, cap, pi, pv, hcur, a0, wake>>
\* :366-389 INITIALIZED calls resolve (premise P7). PENDING or BLOCKED
\* queues the function listener.
T370 == /\ cpc = "T370"
        /\ fn' = [fn EXCEPT ![rid] = IF cs[rid] = "init" THEN @ ELSE TRUE]
        /\ cpc' = "ret"
        /\ UNCHANGED <<lab, fe, cs, crow, cval, obj, refs, hval, hdeps, iq, rq, locals, a0, wake>>

\* ---- initializeModelChunk (:1337) of chunk own ----
\* :1344 beginChunkInitialization (:1201): BLOCKED, value null, no handler.
P1344 == /\ cpc = "P1344"
         /\ cs' = [cs EXCEPT ![own] = "blocked"] /\ crow' = [crow EXCEPT ![own] = <<>>]
         /\ hcur' = FALSE /\ pi' = 1 /\ pv' = <<None, None>>
         /\ cpc' = "P6542"
         /\ UNCHANGED <<lab, fe, cval, obj, refs, fn, hval, hdeps, iq, rq, rid, own, prow, cap, after, a0, wake>>
\* :1347 parseModel -> :6515 reviveModel, one field per step in key order
\* (:6542-6552). An inline value is itself (:6521-6528). '$@' + hex is
\* getChunk of the Promise ID (:3082-3094). '$' + hex goes to
\* getOutlinedModel (:3367). After the last field, complete (:1348).
P6542 ==
  /\ cpc = "P6542"
  /\ IF pi > Len(prow)
     THEN cpc' = "P1237" /\ UNCHANGED <<cs, pv, pi>>
     ELSE LET t == prow[pi][2]
          IN CASE t[1] = "s" ->
                    /\ pv' = [pv EXCEPT ![pi] = TextV(t[2])]
                    /\ pi' = pi + 1
                    /\ cpc' = "P6542"
                    /\ UNCHANGED cs
               [] t[1] = "null" ->
                    /\ pv' = [pv EXCEPT ![pi] = NullV]
                    /\ pi' = pi + 1
                    /\ cpc' = "P6542"
                    /\ UNCHANGED cs
               [] t[1] = "$@" ->
                    /\ cs' = [cs EXCEPT ![t[2]] = IF @ = "none" THEN "pending" ELSE @]
                    /\ pv' = [pv EXCEPT ![pi] = ChunkV(t[2])]
                    /\ pi' = pi + 1
                    /\ cpc' = "P6542"
               [] OTHER ->
                    /\ cpc' = "P2672"
                    /\ UNCHANGED <<cs, pv, pi>>
  /\ UNCHANGED <<lab, fe, crow, cval, obj, refs, fn, hval, hdeps, iq, rq, rid, own, prow, cap, hcur, after, a0, wake>>
\* :2672 getChunk (:1966): a missing chunk is created PENDING.
P2672 == /\ cpc = "P2672"
         /\ LET i == prow[pi][2][2]
            IN cs' = [cs EXCEPT ![i] = IF @ = "none" THEN "pending" ELSE @]
         /\ cpc' = "P2695"
         /\ UNCHANGED <<lab, fe, crow, cval, obj, refs, fn, hval, hdeps, iq, rq, locals, a0, wake>>
\* :2695-2698 a RESOLVED_MODEL symbol chunk is initialized: its parse
\* returns Symbol.for(key) (:3113) with no handler and no listeners
\* (LLP 0170 P1). initializingHandler is restored (:1354). :2704-2705
\* INITIALIZED -> :2821 createModel returns the value. :2836-2847 PENDING
\* -> waitForReference.
P2695 == /\ cpc = "P2695"
         /\ LET i == prow[pi][2][2]
            IN CASE cs[i] = "resolved" ->
                      /\ cs' = [cs EXCEPT ![i] = "init"] /\ crow' = [crow EXCEPT ![i] = <<>>]
                      /\ cval' = [cval EXCEPT ![i] = SymV(crow[i][1][2][2])]
                      /\ cpc' = "P2821"
                 [] cs[i] = "init" -> cpc' = "P2821" /\ UNCHANGED <<cs, crow, cval>>
                 [] cs[i] = "pending" -> cpc' = "P2357" /\ UNCHANGED <<cs, crow, cval>>
         /\ UNCHANGED <<lab, fe, obj, refs, fn, hval, hdeps, iq, rq, locals, a0, wake>>
\* :2821 map is createModel (:2974); the key is not 'then'.
P2821 == /\ cpc = "P2821"
         /\ pv' = [pv EXCEPT ![pi] = cval[prow[pi][2][2]]] /\ pi' = pi + 1
         /\ cpc' = "P6542"
         /\ UNCHANGED <<lab, fe, client, iq, rq, rid, own, prow, cap, hcur, after, a0, wake>>
\* :2357-2370 the handler of this parse takes one dependency.
\* :2372-2393 the reference is appended to the chunk's listeners.
\* :2396 the placeholder is null.
P2357 == /\ cpc = "P2357"
         /\ LET i == prow[pi][2][2]
            IN /\ refs' = [refs EXCEPT ![i] = Append(@, [h |-> own, e |-> KeyE(own)])]
               /\ hdeps' = [hdeps EXCEPT ![own] = IF hcur THEN @ + 1 ELSE 1]
               /\ hval' = [hval EXCEPT ![own] = IF hcur THEN @ ELSE "null"]
         /\ hcur' = TRUE
         /\ pv' = [pv EXCEPT ![pi] = NullV] /\ pi' = pi + 1
         /\ cpc' = "P6542"
         /\ UNCHANGED <<lab, fe, cs, crow, cval, obj, fn, iq, rq, rid, own, prow, cap, after, a0, wake>>
\* :1348 completeChunkInitialization (:1232). :1255-1256 a handler takes
\* the value and the chunk. :1259-1262 the chunk has no listeners: no
\* parse points back at it. :1328 it stays BLOCKED while the handler has
\* dependencies. :1334 initializeBlockedChunk (:2016) otherwise.
P1237 ==
  /\ cpc = "P1237"
  /\ LET isRoot == own = Root
         blocked == hcur /\ hdeps[own] > 0
     IN /\ hval' = IF hcur THEN [hval EXCEPT ![own] = IF isRoot THEN "obj"
                                                     ELSE IF pv[1] = NullV THEN "null" ELSE "obj"]
                   ELSE hval
        /\ obj' = IF isRoot THEN [s \in {F, P} |-> IF s = F THEN pv[1] ELSE pv[2]] ELSE obj
        /\ cs' = IF blocked THEN cs ELSE [cs EXCEPT ![own] = "init"]
        /\ cval' = IF blocked THEN cval
                   ELSE [cval EXCEPT ![own] = IF isRoot THEN ObjV ELSE pv[1]]
  /\ cpc' = after
  /\ UNCHANGED <<lab, fe, crow, refs, fn, hdeps, iq, rq, locals, a0, wake>>

Returned == cpc = "ret" /\ UNCHANGED vars

Next == E3745 \/ WakeStep \/ WakeRet \/ D1019 \/ D1028 \/ D1040 \/ T325 \/ T370
        \/ P1344 \/ P6542 \/ P2672 \/ P2695 \/ P2821 \/ P2357 \/ P1237 \/ Returned

Spec == Init /\ [][Next]_vars

\* The completed client step is the abstract step from the mapped start
\* state, by the LLP 0165 operators: DeliverImp for an import row,
\* DeliverReg for a regular row, and no change for a read. ClientWF holds
\* again, so the next step starts in the universe.
\* @ref LLP 0172#b3
DecodeRefines ==
  cpc = "ret" =>
    /\ ClientWF
    /\ CASE lab = "imp" -> AbsCl = A!DeliverImp(a0)
         [] lab = "reg" -> AbsCl = A!DeliverReg(a0, In0)
         [] OTHER -> AbsCl = a0

\* The wake starts in an admitted LLP 0170 state and satisfies its lemma
\* at every step.
\* @ref LLP 0172#b3
WakeAdmitted ==
  /\ cpc = "wake" /\ rpc = "L1019" =>
       /\ R!Admitted(wl, okind, oext)
       /\ \A h \in Ids : oext[h] >= 0 /\ hdeps[h] = oext[h] + R!Cnt(wl, h)
       /\ \A j \in DOMAIN wl : cs[wl[j].h] = "blocked"
  /\ cpc = "wake" => R!RefReleaseLemma
=============================================================================
