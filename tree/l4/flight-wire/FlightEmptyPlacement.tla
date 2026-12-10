------------------------ MODULE FlightEmptyPlacement ------------------------
\* LLP 0180: every zero-length binary length row on the regular queue has a
\* role (a fresh own-slot definition, or an item of an open object stream)
\* and an owner whose own later newline row follows it in the produced
\* word. The live operators follow the pinned server walk, stream progress
\* and the regular queue. Init is every state of a local universe that
\* satisfies the inductive invariant, not only reachable states. LLP 0180
\* B4 maps a step violation at any size into this universe.
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS MaxNext, MaxItems

VARIABLES next, tasks, open, defs, streams, sopen, iw, W
vars == <<next, tasks, open, defs, streams, sopen, iw, W>>

\* W is the regular queue in push order. LLP 0146 B5 gives the wire order
\* of these rows, so flushes do not change W. z marks a zero-length
\* length row. own is ghost: the owner of an empty definition, else id.
Rw(k, x) == [k |-> k, id |-> x, z |-> FALSE, own |-> x]
DefRow(d, z, o) == [k |-> "def", id |-> d, z |-> z, own |-> IF z THEN o ELSE d]
ItemRow(s, z) == [Rw("item", s) EXCEPT !.z = z]
Walkers == open \cup iw

\* ---- Live operators ----

\* createTask: a root, outline or retry task takes the next request ID and
\* starts a walk.
CreateTask ==
  /\ tasks' = tasks \cup {next}
  /\ open' = open \cup {next}
  /\ next' = next + 1
  /\ UNCHANGED <<defs, streams, sopen, iw, W>>

\* An import, hint or other-queue row takes an ID and no regular row.
Reserve ==
  /\ next' = next + 1
  /\ UNCHANGED <<tasks, open, defs, streams, sopen, iw, W>>

\* serializeTypedArray (or serializeLargeTextString, z = FALSE) inside the
\* walk o: a fresh ID and the atomic pair on the regular queue.
QueueDefinition(o, z) ==
  /\ o \in Walkers
  /\ defs' = defs \cup {next}
  /\ W' = Append(W, DefRow(next, z, o))
  /\ next' = next + 1
  /\ UNCHANGED <<tasks, open, streams, sopen, iw>>

\* retryTask returns: the walk's JSON is one model row at the task ID.
PushModel(t) ==
  /\ t \in open
  /\ W' = Append(W, Rw("model", t))
  /\ open' = open \ {t}
  /\ UNCHANGED <<next, tasks, defs, streams, sopen, iw>>

\* serializeReadableStream (object mode) or serializeAsyncIterable inside
\* the walk o: a stream task takes the next ID and queues its start row.
OpenStream(o) ==
  /\ o \in Walkers
  /\ streams' = streams \cup {next}
  /\ sopen' = sopen \cup {next}
  /\ W' = Append(W, Rw("start", next))
  /\ next' = next + 1
  /\ UNCHANGED <<tasks, open, defs, iw>>

\* progress with a value: tryStreamTask walks a non-binary item. Its
\* definitions are queued first, then emitChunk pushes the item row.
BeginItem(s) ==
  /\ s \in sopen \ iw
  /\ iw' = iw \cup {s}
  /\ UNCHANGED <<next, tasks, open, defs, streams, sopen, W>>

EndItem(s) ==
  /\ s \in iw
  /\ W' = Append(W, ItemRow(s, FALSE))
  /\ iw' = iw \ {s}
  /\ UNCHANGED <<next, tasks, open, defs, streams, sopen>>

\* progress with a typed array or ArrayBuffer: emitChunk pushes the atomic
\* pair at the stream ID. z is an empty view.
BinaryItem(s, z) ==
  /\ s \in sopen \ iw
  /\ W' = Append(W, ItemRow(s, z))
  /\ UNCHANGED <<next, tasks, open, defs, streams, sopen, iw>>

\* progress with done: the C row at the stream ID ends the stream.
Close(s) ==
  /\ s \in sopen \ iw
  /\ W' = Append(W, Rw("close", s))
  /\ sopen' = sopen \ {s}
  /\ UNCHANGED <<next, tasks, open, defs, streams, iw>>

Next ==
  \/ CreateTask \/ Reserve
  \/ \E o \in Walkers : \E z \in BOOLEAN : QueueDefinition(o, z)
  \/ \E o \in Walkers : OpenStream(o)
  \/ \E t \in open : PushModel(t)
  \/ \E s \in sopen : BeginItem(s) \/ EndItem(s) \/ Close(s)
                      \/ \E z \in BOOLEAN : BinaryItem(s, z)

\* ---- Inductive invariant ----

Ids == 0 .. next - 1
P == 1 .. Len(W)
Closing(x) == IF x \in tasks THEN "model" ELSE "close"
At(k, x, p) == W[p].k = k /\ W[p].id = x

(* Each row has one role. A definition ID is fresh and has one row. An
   item row lies between the start and close rows of its stream.
   Every conjunct ranges over at most two IDs or two rows.
   @ref LLP 0180#b2 *)
PlacementRole ==
  /\ tasks \cup defs \cup streams \subseteq Ids
  /\ tasks \cap defs = {} /\ tasks \cap streams = {} /\ defs \cap streams = {}
  /\ open \subseteq tasks /\ sopen \subseteq streams /\ iw \subseteq sopen
  /\ \A p \in P :
       \/ W[p].k = "def" /\ W[p].id \in defs
          /\ IF W[p].z THEN W[p].own \in tasks \cup streams ELSE W[p].own = W[p].id
       \/ W[p].k = "model" /\ W[p].id \in tasks \ open /\ W[p] = Rw("model", W[p].id)
       \/ W[p].k = "start" /\ W[p].id \in streams /\ W[p] = Rw("start", W[p].id)
       \/ W[p].k = "item" /\ W[p].id \in streams /\ W[p].own = W[p].id
       \/ W[p].k = "close" /\ W[p].id \in streams \ sopen /\ W[p] = Rw("close", W[p].id)
  /\ \A p, q \in P : p # q /\ W[p].id = W[q].id /\ W[p].k = W[q].k => W[p].k = "item"
  /\ \A d \in defs : \E p \in P : At("def", d, p)
  /\ \A t \in tasks \ open : \E p \in P : At("model", t, p)
  /\ \A s \in streams : \E p \in P : At("start", s, p)
  /\ \A s \in streams \ sopen : \E p \in P : At("close", s, p)
  /\ \A p, q \in P : W[p].k = "start" /\ At("close", W[p].id, q) => p < q
  /\ \A p \in P : W[p].k = "item" => \E q \in 1 .. p - 1 : At("start", W[p].id, q)
  /\ \A p, q \in P : W[p].k = "item" /\ At("close", W[p].id, q) => p < q

(* An empty row's owner is still open, or the owner's own newline row (a
   model row or a C row, never empty) follows it in the word.
   @ref LLP 0180#b3 *)
EmptyFollowed ==
  \A p \in P : W[p].z =>
    \/ W[p].own \in open \cup sopen
    \/ \E q \in p + 1 .. Len(W) : At(Closing(W[p].own), W[p].own, q) /\ ~W[q].z

(* A drained request has no open walk and no open stream. Then every empty
   row has a later nonempty row, so its dispatch needs no EOF.
   @ref LLP 0180#b3 *)
NoEofEmpty ==
  open = {} /\ sopen = {} =>
    \A p \in P : W[p].z => \E q \in p + 1 .. Len(W) : ~W[q].z

\* ---- Universe ----

Kinds == {"def", "task", "stream", "none"}
Items(s) == UNION {[1 .. n -> {ItemRow(s, FALSE), ItemRow(s, TRUE)}] : n \in 0 .. MaxItems}
\* The rows of one ID in their forced order.
PerId(x) ==
  IF x \in defs THEN {<<DefRow(x, FALSE, x)>>} \cup {<<DefRow(x, TRUE, o)>> : o \in tasks \cup streams}
  ELSE IF x \in tasks THEN {IF x \in open THEN <<>> ELSE <<Rw("model", x)>>}
  ELSE IF x \in streams
    THEN {<<Rw("start", x)>> \o i \o (IF x \in sopen THEN <<>> ELSE <<Rw("close", x)>>) : i \in Items(x)}
  ELSE {<<>>}

RECURSIVE Shuffles(_)
Shuffles(q) ==
  LET live == {x \in DOMAIN q : q[x] # <<>>} IN
  IF live = {} THEN {<<>>}
  ELSE UNION {{<<Head(q[x])>> \o u : u \in Shuffles([q EXCEPT ![x] = Tail(@)])} : x \in live}

\* Every state with at most MaxNext IDs and MaxItems items for each stream
\* that satisfies the invariant.
Universe ==
  /\ next \in 0 .. MaxNext
  /\ \E kind \in [Ids -> Kinds] :
       /\ defs = {x \in Ids : kind[x] = "def"}
       /\ tasks = {x \in Ids : kind[x] = "task"}
       /\ streams = {x \in Ids : kind[x] = "stream"}
  /\ open \in SUBSET tasks
  /\ sopen \in SUBSET streams
  /\ iw \in SUBSET sopen
  /\ \E q \in [Ids -> UNION {PerId(x) : x \in Ids}] :
       /\ \A x \in Ids : q[x] \in PerId(x)
       /\ W \in Shuffles(q)
  /\ PlacementRole
  /\ EmptyFollowed

\* The pinned request: the root task holds ID 0.
RealInit ==
  /\ next = 1 /\ tasks = {0} /\ open = {0} /\ defs = {}
  /\ streams = {} /\ sopen = {} /\ iw = {} /\ W = <<>>

ItemCount(s) == Cardinality({p \in P : At("item", s, p)})
Bounded == next <= MaxNext /\ \A s \in streams : ItemCount(s) <= MaxItems

ASSUME MaxNext \in Nat /\ MaxItems \in Nat
=============================================================================
