-------------------- MODULE FlightDefinitionPublication --------------------
\* LLP 0177: fresh own-slot text and binary definitions of ordinary walks
\* are pushed before every regular row that names them, and the client
\* installs each one before any lookup of its ID. The live operators follow
\* the pinned server walk, the regular queue and the client chunk table.
\* Init is every state of a local universe that satisfies the inductive
\* invariant, not only reachable states. LLP 0177 B4 maps a step violation
\* at any size into this universe.
EXTENDS Naturals, Sequences, FiniteSets

CONSTANT MaxNext

VARIABLES next, tasks, defs, open, held, rq, w, inst, pend, orphan, parsed
vars == <<next, tasks, defs, open, held, rq, w, inst, pend, orphan, parsed>>

\* A row is an atomic definition pair or a model row. refs are the fresh
\* definition IDs that its JSON names. c is client completion.
DefRow(d) == [k |-> "def", id |-> d, refs |-> {}, c |-> FALSE]
ModelRow(t, r) == [k |-> "model", id |-> t, refs |-> r, c |-> FALSE]
Refs(t) == {x[2] : x \in {y \in held : y[1] = t}}

\* ---- Live operators ----

\* createTask: the task takes the next request ID and starts a walk.
CreateTask ==
  /\ tasks' = tasks \cup {next}
  /\ open' = open \cup {next}
  /\ next' = next + 1
  /\ UNCHANGED <<defs, held, rq, w, inst, pend, orphan, parsed>>

\* serializeTypedArray or serializeLargeTextString inside walk t: a fresh ID,
\* the atomic pair on the regular queue, then the reference to the walk.
QueueDefinition(t) ==
  /\ t \in open
  /\ defs' = defs \cup {next}
  /\ rq' = Append(rq, DefRow(next))
  /\ held' = held \cup {<<t, next>>}
  /\ next' = next + 1
  /\ UNCHANGED <<tasks, open, w, inst, pend, orphan, parsed>>

\* The walk returns: its JSON, with every reference it holds, is one row.
PushModel(t) ==
  /\ t \in open
  /\ rq' = Append(rq, ModelRow(t, Refs(t)))
  /\ open' = open \ {t}
  /\ held' = {x \in held : x[1] # t}
  /\ UNCHANGED <<next, tasks, defs, w, inst, pend, orphan, parsed>>

\* The walk suspends: its JSON is dropped. Its pushed pairs stay queued.
Suspend(t) ==
  /\ t \in open
  /\ held' = {x \in held : x[1] # t}
  /\ UNCHANGED <<next, tasks, defs, open, rq, w, inst, pend, orphan, parsed>>

\* flushCompletedChunks hands a prefix of the regular queue to the wire.
Flush(n) ==
  /\ n \in 1 .. Len(rq)
  /\ w' = w \o SubSeq(rq, 1, n) /\ rq' = SubSeq(rq, n + 1, Len(rq))
  /\ UNCHANGED <<next, tasks, defs, open, held, inst, pend, orphan, parsed>>

\* The client completes the first incomplete row of the word. This order is
\* the premise from FIFO transport and LLP 0175 B4 or LLP 0146 B5.
\* resolveText and resolveBuffer release a pending entry and set a new one.
Complete(p) ==
  /\ p \in 1 .. Len(w) /\ ~w[p].c
  /\ \A q \in 1 .. p - 1 : w[q].c
  /\ w' = [w EXCEPT ![p].c = TRUE]
  /\ IF w[p].k = "def"
     THEN /\ inst' = inst \cup {w[p].id}
          /\ orphan' = IF w[p].id \in pend THEN orphan \cup {w[p].id} ELSE orphan
          /\ pend' = pend \ {w[p].id}
     ELSE UNCHANGED <<inst, pend, orphan>>
  /\ UNCHANGED <<next, tasks, defs, open, held, rq, parsed>>

\* Parsing a completed model row looks up each named ID. getChunk creates a
\* pending entry for an ID with no entry.
Parse(p) ==
  /\ p \in 1 .. Len(w) /\ w[p].c /\ w[p].k = "model" /\ w[p].id \notin parsed
  /\ pend' = pend \cup (w[p].refs \ inst)
  /\ parsed' = parsed \cup {w[p].id}
  /\ UNCHANGED <<next, tasks, defs, open, held, rq, w, inst, orphan>>

Next ==
  \/ CreateTask
  \/ \E t \in open : QueueDefinition(t) \/ PushModel(t) \/ Suspend(t)
  \/ \E n \in 1 .. Len(rq) : Flush(n)
  \/ \E p \in 1 .. Len(w) : Complete(p) \/ Parse(p)

\* ---- Inductive invariant ----

W == w \o rq
Ids == 0 .. next - 1
DefAt(d, p) == W[p].k = "def" /\ W[p].id = d
Done(k) == {w[p].id : p \in {q \in 1 .. Len(w) : w[q].c /\ w[q].k = k}}

(* Every conjunct ranges over at most two IDs or rows of W.
   @ref LLP 0177#b2 *)
PushOrder ==
  /\ tasks \subseteq Ids /\ defs \subseteq Ids /\ tasks \cap defs = {}
  /\ open \subseteq tasks /\ held \subseteq open \X defs
  /\ \A p \in 1 .. Len(W) :
       \/ W[p].k = "def" /\ W[p].id \in defs /\ W[p].refs = {}
       \/ W[p].k = "model" /\ W[p].id \in tasks \ open /\ W[p].refs \subseteq defs
  /\ \A p, q \in 1 .. Len(W) : p # q => W[p].id # W[q].id
  /\ \A d \in defs : \E p \in 1 .. Len(W) : DefAt(d, p)
  /\ \A t \in tasks \ open : \E p \in 1 .. Len(W) : W[p].id = t
  /\ \A p \in 1 .. Len(W) : \A d \in W[p].refs : \E q \in 1 .. p - 1 : DefAt(d, q)

(* The client installs each definition into a new entry, and every lookup
   of a definition ID finds it installed.
   @ref LLP 0177#b2 *)
InstallBeforeLookup ==
  /\ \A p \in 1 .. Len(rq) : ~rq[p].c
  /\ \A p, q \in 1 .. Len(w) : p < q /\ w[q].c => w[p].c
  /\ inst = Done("def")
  /\ parsed \subseteq Done("model")
  /\ pend = {}
  /\ orphan = {}

\* ---- Universe ----

Orders(S) == {f \in [1 .. Cardinality(S) -> S] : \A i, j \in DOMAIN f : i # j => f[i] # f[j]}
Row(x, r, done) ==
  IF x \in defs THEN [DefRow(x) EXCEPT !.c = done]
  ELSE [ModelRow(x, r[x]) EXCEPT !.c = done]

\* Every state with at most MaxNext IDs that satisfies the invariant. A
\* finished task has its row in W, and a definition always has its row.
Universe ==
  /\ next \in 0 .. MaxNext
  /\ defs \in SUBSET Ids
  /\ tasks \in SUBSET (Ids \ defs)
  /\ open \in SUBSET tasks
  /\ held \in SUBSET (open \X defs)
  /\ \E r \in [tasks \ open -> SUBSET defs], o \in Orders(defs \cup (tasks \ open)) :
     \E cut \in 0 .. Len(o), done \in 0 .. Len(o) :
       /\ done <= cut
       /\ w = [i \in 1 .. cut |-> Row(o[i], r, i <= done)]
       /\ rq = [i \in 1 .. Len(o) - cut |-> Row(o[cut + i], r, FALSE)]
  /\ inst = Done("def") /\ pend = {} /\ orphan = {}
  /\ parsed \in SUBSET Done("model")
  /\ PushOrder

\* The pinned request: the root task holds ID 0 before any definition.
RealInit ==
  /\ next = 1 /\ tasks = {0} /\ open = {0} /\ defs = {} /\ held = {}
  /\ rq = <<>> /\ w = <<>> /\ inst = {} /\ pend = {} /\ orphan = {} /\ parsed = {}

Bounded == next <= MaxNext + 1

ASSUME MaxNext \in Nat
=============================================================================
