------------------------- MODULE FlightRefRelease -------------------------
\* LLP 0170: one statement-level projection of the production client wake
\* of a pending registry symbol chunk at React f732f2ad70f3. A symbol row
\* resolves the chunk (resolveModelChunk), and wakeChunk fulfils each
\* reference on its wait list (fulfillReference). Each reference fills
\* one slot and takes one dependency from its owner handler. The owner
\* chunk is released (initializeChunkIfUnblocked) only when its count
\* reaches zero. Init is every admitted start state of a local universe,
\* not only reachable states. Premises are in LLP 0170 B2.
EXTENDS Integers, Sequences, FiniteSets, TLC

CONSTANTS Owners, \* owner handlers, as model values
          N       \* longest wait list

VARIABLES pc, sst, i, L, kind, ext0, fill, hv, deps, ost, oval, relAt, relOK, nrel
vars == <<pc, sst, i, L, kind, ext0, fill, hv, deps, ost, oval, relAt, relOK, nrel>>

Null == "null"
Sym  == "sym"  \* Symbol.for(name) of the row (premise P1)
Obj  == "obj"  \* the object that an ordinary owner parse returned

\* A reference: its owner handler and whether its key is ''. Its slot is
\* its list position, because each reference is a distinct object at a
\* distinct (parentObject, key) (premise P3).
Refs == [h : Owners, e : BOOLEAN]
Lists == UNION {[1 .. n -> Refs] : n \in 0 .. N}
Pos(q, h) == {j \in DOMAIN q : q[j].h = h}
Cnt(q, h) == Cardinality(Pos(q, h))
Last(q, h) == IF Pos(q, h) = {} THEN 0
              ELSE CHOOSE j \in Pos(q, h) : \A k \in Pos(q, h) : k <= j

\* Owner kinds after the owner parse completed (premise P2). A root owner
\* is a model whose root is the reference: its handler.value is the stale
\* null and it has exactly this one reference, with key ''. An ordinary
\* owner has a non-null handler.value and any number of slots; its key
\* can also be '' (a nested field named '').
Admitted(q, k, x) ==
  \A h \in Owners :
    k[h] = "root" => /\ Cnt(q, h) = 1
                     /\ \A j \in Pos(q, h) : q[j].e
                     /\ x[h] = 0

Init ==
  /\ L \in Lists
  /\ kind \in [Owners -> {"root", "obj"}]
  /\ ext0 \in [Owners -> 0 .. 1]
  /\ Admitted(L, kind, ext0)
  /\ hv = [h \in Owners |-> IF kind[h] = "root" THEN Null ELSE Obj]
  /\ deps = [h \in Owners |-> ext0[h] + Cnt(L, h)]
  /\ ost = [h \in Owners |-> "blocked"]
  /\ oval = [h \in Owners |-> Null]
  /\ fill = [j \in DOMAIN L |-> Null]
  /\ relAt = [h \in Owners |-> 0]
  /\ relOK = [h \in Owners |-> TRUE]
  /\ nrel = [h \in Owners |-> 0]
  /\ sst = "pending"
  /\ i = 0
  /\ pc = "L1019"

Fixed == <<L, kind, ext0>>
\* :730 listeners[i]: the loop visits the list in order.
Item(j) == j
Own == <<hv, deps, ost, oval, relAt, relOK, nrel>>

\* ReactFlightClient.js:1019 the chunk is PENDING, so it resolves.
L1019 == /\ pc = "L1019"
         /\ sst = "pending"
         /\ pc' = "L1028"
         /\ UNCHANGED <<sst, i, fill, Fixed, Own>>
\* :1027-1033 capture chunk.value as the wait list L, set RESOLVED_MODEL.
\* releasePendingChunk (:578) acts only in DEV.
L1028 == /\ pc = "L1028"
         /\ sst' = "resolved"
         /\ pc' = "L1034"
         /\ UNCHANGED <<i, fill, Fixed, Own>>
\* :1034-1038 a non-null list runs initializeModelChunk (:1337). The
\* symbol row parses to Symbol.for(name) (:3113) with no handler, so
\* completeChunkInitialization (:1232) reaches initializeBlockedChunk
\* (:2016) with chunk.value null: INITIALIZED, no wake (premise P1).
L1034 == /\ pc = "L1034"
         /\ IF Len(L) = 0
            THEN pc' = "done" /\ UNCHANGED sst
            ELSE pc' = "L1040" /\ sst' = "init"
         /\ UNCHANGED <<i, fill, Fixed, Own>>
\* :1040 wakeChunkIfInitialized (:785), case INITIALIZED: wakeChunk (:723).
L1040 == /\ pc = "L1040"
         /\ sst = "init"
         /\ i' = 1
         /\ pc' = "L729"
         /\ UNCHANGED <<sst, fill, Fixed, Own>>
\* :729-734 the loop over the captured list. Every listener is a
\* reference (premise P4), so each goes to fulfillReference (:2083).
L729 == /\ pc = "L729"
        /\ IF i <= Len(L) THEN pc' = "L2215" ELSE pc' = "done"
        /\ UNCHANGED <<sst, i, fill, Fixed, Own>>
\* :2089-2221 the path is empty, the value is a symbol, not a Lazy, and
\* createModel returns it. The key is not __proto__ and the parent is
\* not an element tuple (premise P3), so parentObject[key] = value.
L2215 == /\ pc = "L2215"
         /\ fill' = [fill EXCEPT ![Item(i)] = Sym]
         /\ pc' = "L2226"
         /\ UNCHANGED <<sst, i, Fixed, Own>>
\* :2226-2228 the empty-key update of a stale null handler.value.
L2226 == /\ pc = "L2226"
         /\ LET h == L[Item(i)].h IN
              hv' = IF L[Item(i)].e /\ hv[h] = Null THEN [hv EXCEPT ![h] = Sym] ELSE hv
         /\ pc' = "L2273"
         /\ UNCHANGED <<sst, i, fill, Fixed, deps, ost, oval, relAt, relOK, nrel>>
\* :2273 handler.deps--.
L2273 == /\ pc = "L2273"
         /\ deps' = [deps EXCEPT ![L[Item(i)].h] = @ - 1]
         /\ pc' = "L2045"
         /\ UNCHANGED <<sst, i, fill, Fixed, hv, ost, oval, relAt, relOK, nrel>>
\* :2274 initializeChunkIfUnblocked (:2041). handler.errored is false
\* and handler.chunk is set (premise P2). Release only at zero and only
\* a BLOCKED chunk.
L2045 == /\ pc = "L2045"
         /\ LET h == L[Item(i)].h IN
              IF deps[h] = 0 /\ ost[h] = "blocked"
              THEN pc' = "L2016" /\ UNCHANGED i
              ELSE pc' = "L729" /\ i' = i + 1
         /\ UNCHANGED <<sst, fill, Fixed, Own>>
\* :2061 initializeBlockedChunk (:2016-2032) with handler.value. The
\* wake of the owner chunk's own list is not modelled (premise P5).
\* relOK records whether every listed slot of the owner is filled.
L2016 == /\ pc = "L2016"
         /\ LET h == L[Item(i)].h IN
              /\ ost' = [ost EXCEPT ![h] = "init"]
              /\ oval' = [oval EXCEPT ![h] = hv[h]]
              /\ relAt' = [relAt EXCEPT ![h] = Item(i)]
              /\ relOK' = [relOK EXCEPT ![h] = \A j \in Pos(L, h) : fill[j] = Sym]
              /\ nrel' = [nrel EXCEPT ![h] = @ + 1]
         /\ i' = i + 1
         /\ pc' = "L729"
         /\ UNCHANGED <<sst, fill, Fixed, hv, deps>>
Done == pc = "done" /\ UNCHANGED vars

Next == L1019 \/ L1028 \/ L1034 \/ L1040 \/ L729 \/ L2215 \/ L2226
        \/ L2273 \/ L2045 \/ L2016 \/ Done

Spec == Init /\ [][Next]_vars

\* The release lemma. At every step: each owner is released at most
\* once, only at zero dependencies, only at the position of its last
\* listed reference, and only after every listed slot of it is filled;
\* no count falls below the dependencies outside the list. When the
\* wake returns: every slot holds the symbol, each owner lost exactly
\* its listed references, an owner is released iff it was listed and
\* had no other dependency, a root owner is released with the symbol
\* and an ordinary owner with its own object.
\* @ref LLP 0170#b3
RefReleaseLemma ==
  /\ \A h \in Owners :
       /\ nrel[h] <= 1
       /\ deps[h] >= ext0[h]
       /\ ost[h] = "init" => /\ deps[h] = 0 /\ relOK[h]
                            /\ relAt[h] = Last(L, h)
  /\ pc = "done" =>
       /\ \A j \in DOMAIN L : fill[j] = Sym
       /\ \A h \in Owners :
            /\ deps[h] = ext0[h]
            /\ (ost[h] = "init") = (Cnt(L, h) > 0 /\ ext0[h] = 0)
            /\ ost[h] = "init" =>
                 oval[h] = IF kind[h] = "root" THEN Sym ELSE Obj
=============================================================================
