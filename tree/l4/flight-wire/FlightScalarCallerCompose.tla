------------------- MODULE FlightScalarCallerCompose -------------------
\* LLP 0169: the callers of the scalar visit at React f732f2ad70f3. One
\* iteration of the root resolveModel loop refines the abstract Walk, and
\* one Promise task retry refines the abstract Settle, of LLP 0165. The
\* symbol visit inside each caller is the audited statement projection of
\* LLP 0168, used through INSTANCE, not a copy. Init is every state of a
\* local universe, not only reachable states. The caller projection and its
\* premises are in LLP 0169 B1-B2. This is not a whole-source refinement.
EXTENDS Integers, Sequences, TLC

CONSTANT Pool  \* contents: registry symbol keys and text values
\* The root shape. The configuration and Init take NF = 1, NP = 1; the
\* LLP 0173 B9 join instantiates NF = 2, NP = 0.
CONSTANTS NF, NP

VARIABLES lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
          pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0
callerVars == <<lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok>>
symVars == <<pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0>>
vars == <<callerVars, symVars>>

\* The abstract producer with NF scalar fields and NP Promise fields.
A == INSTANCE FlightScalarIndependence
       WITH NC <- 1, Fault <- "none",
            In1 <- 0, In2 <- 0, h <- 0, st1 <- 0, st2 <- 0
\* The audited symbol branch of LLP 0168. Its variables are the request
\* fields ws, nci, pend and imp and the branch locals of this module.
B == INSTANCE FlightSymbolReserveRefine

F == <<"f", 1>>
P == <<"p", 1>>
Undef == B!Undef
Ids == B!Ids
NullV == A!NullV
SymVals == {[k |-> "sym", c |-> k] : k \in Pool}
InlVals == {NullV} \cup {[k |-> "text", c |-> k] : k \in Pool}
AVals == SymVals \cup InlVals
NullIn == [s \in A!Slots |-> NullV]

\* Concrete tokens. "$" + hex is B!ById (:4015). serializePromiseID
\* (:4023) is "$@" + hex. An inline scalar encodes its kind and content
\* (premise C4).
PromId(i) == <<"$@", i>>
Inl(x) == <<"v", x.k, x.c>>
TokC == {B!ById(i) : i \in Ids} \cup {PromId(i) : i \in Ids} \cup {Inl(x) : x \in InlVals}
AbsTok(t) ==
  CASE t[1] = "$" -> B!AbsTok(t)
    [] t[1] = "$@" -> A!Tok("prom", "none", 0, t[2])
    [] OTHER -> A!Tok("val", t[2], t[3], 0)

\* completedRegularChunks rows. The root row is a JSON object of resolved
\* keys. A retry row of a scalar is one JSON value; the client resolves the
\* Promise at its ID, so the row's slot is the Promise slot of that ID.
ObjRow(i, S) == [id |-> i, obj |-> TRUE, toks |-> S]
ValRow(i, t) == [id |-> i, obj |-> FALSE, toks |-> {<<"", t>>}]
SlotOf(i) == IF \E s \in A!PSlots : ptask[s] = i
             THEN CHOOSE s \in A!PSlots : ptask[s] = i ELSE <<"none", 0>>
AbsToks(S) == {<<e[1], AbsTok(e[2])>> : e \in S}
AbsRow(r) == A!Row("model", r.id,
                   IF r.obj THEN AbsToks(r.toks)
                   ELSE {<<SlotOf(r.id), AbsTok(e[2])>> : e \in r.toks}, 0)

\* Refinement mapping. next, wr and impQ are the LLP 0168 mapping. While
\* the root task runs, its unfinished row is the head of regQ.
AbsC ==
  LET b == B!AbsSt(ws, nci, imp)
  IN [A!Init0 EXCEPT
        !.cur = rcur, !.walked = rdone,
        !.next = b.next, !.wr = b.wr, !.impQ = b.impQ,
        !.pid = [s \in A!PSlots |-> IF ptask[s] = Undef THEN 0 ELSE ptask[s]],
        !.settled = {j \in 1 .. NP : done[<<"p", j>>]},
        !.regQ = (IF rdone THEN <<>> ELSE <<A!Row("model", rid, AbsToks(rtoks), 0)>>)
                 \o [i \in 1 .. Len(reg) |-> AbsRow(reg[i])]]

\* Local universe (LLP 0169 B4). Each label varies the fields that its
\* statements or the mapping read. Other fields have one value.
Before(k) == {A!Order[j] : j \in 1 .. k - 1}
AsSet(f) == {<<x, f[x]>> : x \in DOMAIN f}
RootToks(k) == {AsSet(f) : f \in [Before(k) -> TokC]}
RegU == {<<>>, <<ObjRow(0, {})>>}
NoMap == [s \in {} |-> 0]
Labels == {"create", "walk", "settle"}

Init ==
  /\ lab \in Labels
  /\ pc = "idle" /\ v = Undef /\ eid = Undef /\ sid = Undef /\ name = Undef /\ ret = Undef
  /\ tid = Undef /\ tok = Undef
  /\ CASE lab = "create" ->
          \* :862-863 a new request; :951 creates the root task.
          /\ in = NullIn /\ nci = 0 /\ pend = 0 /\ ws = NoMap /\ imp = <<>>
          /\ rcur = 1 /\ rtoks = {} /\ rid = Undef /\ rdone = FALSE
          /\ ptask = [s \in A!PSlots |-> Undef] /\ done = [s \in A!PSlots |-> FALSE]
          /\ reg = <<>> /\ cpc = "C3468"
       [] lab = "walk" ->
          \* rcur = 1: the scalar field; 2: the Promise field; 3: the end.
          /\ rcur \in 1 .. 3
          /\ in \in IF rcur = 1 THEN {[NullIn EXCEPT ![F] = x] : x \in AVals} ELSE {NullIn}
          /\ rtoks \in RootToks(rcur)
          /\ rid \in IF rcur = 3 THEN Ids ELSE {0}
          /\ rdone = FALSE
          /\ nci \in 0 .. 3 /\ pend = 0
          /\ ws \in IF rcur = 1 THEN B!Maps ELSE {NoMap}
          /\ imp \in IF rcur = 1 THEN B!Queues ELSE {<<>>}
          /\ ptask \in IF rcur = 1 THEN {[s \in A!PSlots |-> Undef]} ELSE [A!PSlots -> Ids \cup {Undef}]
          /\ done = [s \in A!PSlots |-> FALSE]
          \* Premise C3: no regular row precedes the root row.
          /\ reg = <<>>
          /\ cpc = "R3668"
       [] lab = "settle" ->
          /\ in \in {[NullIn EXCEPT ![P] = x] : x \in AVals}
          /\ rcur = 3 /\ rtoks = {} /\ rid = 0 /\ rdone = TRUE
          /\ nci \in 0 .. 3 /\ pend = 0
          /\ ws \in B!Maps /\ imp \in B!Queues
          /\ ptask \in [A!PSlots -> Ids]
          /\ done \in [A!PSlots -> BOOLEAN]
          /\ reg \in RegU
          /\ cpc = "T7733"
  /\ a0 = AbsC
  /\ p0 = pend

\* Enter the LLP 0168 branch at :5350 with the registry symbol of key c.
Enter(c) == /\ cpc' = "sym" /\ pc' = "L5352" /\ v' = B!Sym(c)
            /\ UNCHANGED <<eid, sid, name, ret, tok>>

\* ---- Root task: createTask (:951) ----
\* :3468 createTask takes request.nextChunkId++.
C3468 == /\ cpc = "C3468"
         /\ tid' = nci /\ nci' = nci + 1 /\ cpc' = "C3504"
         /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tok>>
         /\ UNCHANGED <<pc, ws, pend, imp, v, eid, sid, name, ret, a0, p0>>
\* :3504 request.pendingChunks++. The task holds its ID.
C3504 == /\ cpc = "C3504"
         /\ pend' = pend + 1 /\ rid' = tid /\ cpc' = "ret"
         /\ UNCHANGED <<lab, in, rcur, rtoks, rdone, ptask, done, reg, tid, tok>>
         /\ UNCHANGED <<pc, ws, nci, imp, v, eid, sid, name, ret, a0, p0>>

\* ---- Root walk: one iteration of the resolveModel key loop ----
\* :3668-3676 the next own key, in slot order (premise C1). :3572 the value
\* has no toJSON. :3634 renderModel -> :4636 renderModelDestructive, which
\* dispatches on the value: a Promise (:5000), a symbol (:5350) or an
\* inline scalar (premise C4). After the last key the loop ends (:3690).
R3668 ==
  /\ cpc = "R3668"
  /\ IF rcur > NF + NP
     THEN /\ cpc' = "E7687"
          /\ UNCHANGED <<pc, v, eid, sid, name, ret, tok>>
     ELSE LET s == A!Order[rcur]
          IN CASE s[1] = "p" ->
                    /\ cpc' = "T3468"
                    /\ UNCHANGED <<pc, v, eid, sid, name, ret, tok>>
               [] in[s].k = "sym" -> Enter(in[s].c)
               [] OTHER ->
                    /\ cpc' = "R3686" /\ tok' = Inl(in[s])
                    /\ UNCHANGED <<pc, v, eid, sid, name, ret>>
  /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tid>>
  /\ UNCHANGED <<ws, nci, pend, imp, a0, p0>>
\* A Promise field: :5029 serializeThenable -> :1706 createThenableTask ->
\* :3454 createTask, :3468 request.nextChunkId++. This reservation is not
\* a symbol reservation; it shares the counter.
T3468 == /\ cpc = "T3468"
         /\ tid' = nci /\ nci' = nci + 1 /\ cpc' = "T3504"
         /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tok>>
         /\ UNCHANGED <<pc, ws, pend, imp, v, eid, sid, name, ret, a0, p0>>
\* :3504 request.pendingChunks++. The new task is the Promise's task.
T3504 == /\ cpc = "T3504"
         /\ pend' = pend + 1
         /\ ptask' = [ptask EXCEPT ![A!Order[rcur]] = tid]
         /\ cpc' = "T5031"
         /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, done, reg, tid, tok>>
         /\ UNCHANGED <<pc, ws, nci, imp, v, eid, sid, name, ret, a0, p0>>
\* :5031 serializePromiseID(promiseId); :5035 return.
T5031 == /\ cpc = "T5031"
         /\ tok' = PromId(tid) /\ cpc' = "R3686"
         /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tid>>
         /\ UNCHANGED symVars
\* :3686 resolved[key] = resolvedValue; the loop moves to the next key.
R3686 == /\ cpc = "R3686"
         /\ rtoks' = rtoks \cup {<<A!Order[rcur], tok>>}
         /\ rcur' = rcur + 1 /\ cpc' = "ret"
         /\ UNCHANGED <<lab, in, rid, rdone, ptask, done, reg, tid, tok>>
         /\ UNCHANGED symVars
\* :7687-7688 stringify(resolved) and emitModelChunk(task.id, json) push
\* the root row on completedRegularChunks (:6214). No tee (premise C5).
E7687 == /\ cpc = "E7687"
         /\ reg' = Append(reg, ObjRow(rid, rtoks)) /\ cpc' = "E7821"
         /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, tid, tok>>
         /\ UNCHANGED symVars
\* :7821 task.status = COMPLETED for the root task.
E7821 == /\ cpc = "E7821"
         /\ rdone' = TRUE /\ cpc' = "ret"
         /\ UNCHANGED <<lab, in, rcur, rtoks, rid, ptask, done, reg, tid, tok>>
         /\ UNCHANGED symVars

\* ---- Promise task retry: retryTask (:7713) ----
\* :7733 a task that is not PENDING returns at once.
T7733 == /\ cpc = "T7733"
         /\ cpc' = IF done[P] THEN "ret" ELSE "T7763"
         /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok>>
         /\ UNCHANGED symVars
\* :7763 renderModelDestructive(request, task, emptyRoot, '', task.model).
\* task.model is the resolved value (:1709, premise C2).
T7763 == /\ cpc = "T7763"
         /\ IF in[P].k = "sym"
            THEN Enter(in[P].c)
            ELSE /\ cpc' = "T7817" /\ tok' = Inl(in[P])
                 /\ UNCHANGED <<pc, v, eid, sid, name, ret>>
         /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tid>>
         /\ UNCHANGED <<ws, nci, pend, imp, a0, p0>>
\* :7817-7818 the result is a string: stringify and emitModelChunk(task.id).
T7817 == /\ cpc = "T7817"
         /\ reg' = Append(reg, ValRow(ptask[P], tok)) /\ cpc' = "T7821"
         /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, tid, tok>>
         /\ UNCHANGED symVars
\* :7821 task.status = COMPLETED.
T7821 == /\ cpc = "T7821"
         /\ done' = [done EXCEPT ![P] = TRUE] /\ cpc' = "ret"
         /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, reg, tid, tok>>
         /\ UNCHANGED symVars

\* ---- The LLP 0168 branch, then the return to its caller ----
SymStep == /\ cpc = "sym"
           /\ \/ B!L5352 \/ B!L5353 \/ B!L5357 \/ B!L5359 \/ B!L5369
              \/ B!L5370 \/ B!L5371 \/ B!L5373 \/ B!L5374
           /\ UNCHANGED callerVars
\* :4636 / :7763 the branch's return value is the caller's token.
SymRet == /\ cpc = "sym" /\ pc = "ret"
          /\ tok' = ret /\ pc' = "idle"
          /\ cpc' = IF lab = "walk" THEN "R3686" ELSE "T7817"
          /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tid>>
          /\ UNCHANGED <<ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0>>

\* The caller step has returned. A state stuck before this is a deadlock.
Returned == cpc = "ret" /\ UNCHANGED vars

Next ==
  \/ C3468 \/ C3504
  \/ R3668 \/ T3468 \/ T3504 \/ T5031 \/ R3686 \/ E7687 \/ E7821
  \/ T7733 \/ T7763 \/ T7817 \/ T7821
  \/ SymStep \/ SymRet \/ Returned

Spec == Init /\ [][Next]_vars

\* The completed caller step is the abstract step from the mapped start
\* state, by the LLP 0165 operators: Init0 for the root task, Walk for one
\* root loop iteration and Settle for one Promise retry. A retry that the
\* abstract guard disables changes nothing. Each counter reservation, of a
\* Promise task or of a symbol, counts one pending chunk. No admitted
\* symbol reaches the throw.
\* @ref LLP 0169#b3
CallerRefines ==
  /\ pc # "throw"
  /\ cpc = "ret" =>
       CASE lab = "create" -> AbsC = A!Init0 /\ pend = 1
         [] lab = "walk" ->
              /\ A!Guard(a0, in, <<"walk", 0>>)
              /\ AbsC = A!Walk(a0, in)
              /\ pend - p0 = AbsC.next - a0.next
         [] OTHER ->
              /\ AbsC = IF A!Guard(a0, in, <<"settle", 1>>) THEN A!Settle(a0, in, 1) ELSE a0
              /\ pend - p0 = AbsC.next - a0.next
=============================================================================
