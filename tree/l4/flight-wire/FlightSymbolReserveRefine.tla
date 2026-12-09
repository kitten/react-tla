------------------- MODULE FlightSymbolReserveRefine -------------------
\* LLP 0168: one statement-level projection of the production registry
\* symbol branch of renderModelDestructive at React f732f2ad70f3 refines the
\* abstract symbol visit of LLP 0165 (Reserve with VisitTok). Init is every
\* state of a local universe, not only reachable states. The projection
\* and its premises are in LLP 0168 B1-B2. This is not a whole-source
\* refinement.
EXTENDS Integers, Sequences, TLC

CONSTANT Pool  \* registry symbol keys, as model values

VARIABLES pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0
vars == <<pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0>>

\* Only constant operators of the abstract model are used.
A == INSTANCE FlightScalarIndependence
       WITH NF <- 0, NP <- 0, NC <- 1, Fault <- "none",
            In1 <- 0, In2 <- 0, h <- 0, st1 <- 0, st2 <- 0

\* A symbol value. Symbol.for(k) is the one registry symbol with
\* description k (premise P1 of LLP 0168 B2).
Sym(k) == [d |-> k, reg |-> TRUE]
SymFor(k) == Sym(k)
Undef == -1  \* undefined; not an ID
\* serializeByValueID (ReactFlightServer.js:4015-4017): '$' + id.toString(16).
\* Hex text is projected to the ID (premise P3).
ById(i) == <<"$", i>>
\* encodeReferenceRow(id, serializeSymbolReference(name))
\* (:4103-4106, :4039-4041): id hex, ':', JSON of '$S' + name.
SymRow(i, k) == [id |-> i, ref |-> <<"$S", k>>]

\* Refinement mapping to the fields that the abstract visit reads and
\* writes. Other abstract fields stay at Init0 and are not compared.
AbsSt(w, n, q) ==
  [A!Init0 EXCEPT
     !.next = n,
     !.wr = {<<s.d, w[s]>> : s \in DOMAIN w},
     !.impQ = [i \in 1 .. Len(q) |->
                 A!Row("imp", q[i].id, {}, IF q[i].ref[1] = "$S" THEN q[i].ref[2] ELSE Undef)]]
AbsTok(r) == IF r[1] = "$" THEN A!Tok("ref", "sym", 0, r[2]) ELSE Undef

\* Local universe (LLP 0168 B3): two keys, IDs 0 .. 4, a counter whose
\* successor stays in that range, a written map over both keys, and an
\* import queue of length at most 1. No well-formedness is assumed.
Ids == 0 .. 4
Syms == {Sym(k) : k \in Pool}
Maps == UNION {[D -> Ids] : D \in SUBSET Syms}
Queues == {<<>>} \cup {<<SymRow(i, k)>> : i \in Ids, k \in Pool}

Init ==
  /\ v \in Syms
  /\ ws \in Maps
  /\ nci \in 0 .. 3
  /\ pend \in 0 .. 1
  /\ imp \in Queues
  /\ pc = "L5352"
  /\ eid = Undef /\ sid = Undef /\ name = Undef /\ ret = Undef
  /\ a0 = AbsSt(ws, nci, imp)
  /\ p0 = pend

\* One action per source statement of ReactFlightServer.js. The block
\* calls no user code and does not yield (premise P2).
\* :5351-5352 writtenSymbols.get(value)
L5352 == /\ pc = "L5352"
         /\ eid' = IF v \in DOMAIN ws THEN ws[v] ELSE Undef
         /\ pc' = "L5353"
         /\ UNCHANGED <<ws, nci, pend, imp, v, sid, name, ret, a0, p0>>
\* :5353-5355 a hit returns serializeByValueID(existingId)
L5353 == /\ pc = "L5353"
         /\ IF eid # Undef
            THEN pc' = "ret" /\ ret' = ById(eid)
            ELSE pc' = "L5357" /\ UNCHANGED ret
         /\ UNCHANGED <<ws, nci, pend, imp, v, eid, sid, name, a0, p0>>
\* :5357 name = value.description
L5357 == /\ pc = "L5357"
         /\ name' = v.d
         /\ pc' = "L5359"
         /\ UNCHANGED <<ws, nci, pend, imp, v, eid, sid, ret, a0, p0>>
\* :5359-5367 a non-registry symbol throws
L5359 == /\ pc = "L5359"
         /\ pc' = IF SymFor(name) # v THEN "throw" ELSE "L5369"
         /\ UNCHANGED <<ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0>>
\* :5369 request.pendingChunks++
L5369 == /\ pc = "L5369"
         /\ pend' = pend + 1
         /\ pc' = "L5370"
         /\ UNCHANGED <<ws, nci, imp, v, eid, sid, name, ret, a0, p0>>
\* :5370 symbolId = request.nextChunkId++
L5370 == /\ pc = "L5370"
         /\ sid' = nci
         /\ nci' = nci + 1
         /\ pc' = "L5371"
         /\ UNCHANGED <<ws, pend, imp, v, eid, name, ret, a0, p0>>
\* :5371 emitSymbolChunk (:6203-6206) -> queueImportRow (:5580-5582)
\* pushes the row on completedImportChunks. teeWireRow (:1000) returns
\* with no tee (premise P4).
L5371 == /\ pc = "L5371"
         /\ imp' = Append(imp, SymRow(sid, name))
         /\ pc' = "L5373"
         /\ UNCHANGED <<ws, nci, pend, v, eid, sid, name, ret, a0, p0>>
\* :5373 writtenSymbols.set(value, symbolId)
L5373 == /\ pc = "L5373"
         /\ ws' = [s \in DOMAIN ws \cup {v} |-> IF s = v THEN sid ELSE ws[s]]
         /\ pc' = "L5374"
         /\ UNCHANGED <<nci, pend, imp, v, eid, sid, name, ret, a0, p0>>
\* :5374 return serializeByValueID(symbolId)
L5374 == /\ pc = "L5374"
         /\ ret' = ById(sid)
         /\ pc' = "ret"
         /\ UNCHANGED <<ws, nci, pend, imp, v, eid, sid, name, a0, p0>>
\* The block has returned. A state that is stuck before this is a deadlock.
Returned == pc = "ret" /\ UNCHANGED vars

Next == L5352 \/ L5353 \/ L5357 \/ L5359 \/ L5369 \/ L5370 \/ L5371 \/ L5373 \/ L5374 \/ Returned

Spec == Init /\ [][Next]_vars

\* The completed block is the abstract visit of a symbol field with key
\* v.d, from the mapped start state: the same written map, counter and
\* import queue, and the same reference token. pendingChunks counts each
\* queued import row. No admitted symbol reaches the throw.
\* @ref LLP 0168#b3
SymbolStepRefines ==
  /\ pc # "throw"
  /\ pc = "ret" =>
       LET c == [k |-> "sym", c |-> v.d]
       IN /\ AbsSt(ws, nci, imp) = A!Reserve(a0, c)
          /\ AbsTok(ret) = A!VisitTok(a0, c)
          /\ pend - p0 = Len(imp) - Len(a0.impQ)
=============================================================================
