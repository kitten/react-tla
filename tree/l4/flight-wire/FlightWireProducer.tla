---- MODULE FlightWireProducer ----
EXTENDS Naturals, Sequences
CONSTANTS Suspensions, StreamIDs
VARIABLE s

Left == "left.fruit"
Right == "right.fruit"
Item == "items[0]"
Copy == "items[1]"
Paths == {Left, Right, Item, Copy}
Branches == {Left, Right}
Handles == {"items", "empty"}
NoSite == "unwritten"
AuthoredClass(p) == IF p = Copy THEN "copy" ELSE "shared"
AuthoredValue == <<"$pear", "undefined", "-0", "NaN", "23n">>
Tokens == <<"$$pear", "$undefined", "$-0", "$NaN", "$n23">>
Decode(t) == CASE t = "$$pear" -> "$pear"
               [] t = "$undefined" -> "undefined"
               [] t = "$-0" -> "-0"
               [] t = "$NaN" -> "NaN"
               [] t = "$n23" -> "23n"
               [] OTHER -> t
Inline == [kind |-> "inline", payload |-> Tokens]
Ref(p) == [kind |-> "outline", payload |-> p]

Init == s = [remaining |-> Suspensions, phase |-> "ready",
             anchor |-> NoSite, rows |-> [p \in {} |-> NoSite],
             handles |-> [h \in {} |-> 0], finished |-> {}]

Suspend == /\ s.phase = "ready" /\ s.remaining > 0
           /\ s' = [s EXCEPT !.phase = "pending", !.remaining = @ - 1]
Ping == /\ s.phase = "pending" /\ s' = [s EXCEPT !.phase = "ready"]
Return == /\ s.phase = "ready" /\ s.remaining = 0
          /\ s' = [s EXCEPT !.phase = "walk"]

Put(f, k, v) == [x \in DOMAIN f \cup {k} |-> IF x = k THEN v ELSE f[x]]
Visit(p) ==
  /\ s.phase = "published" /\ p \in Branches \ DOMAIN s.rows
  /\ s' = [s EXCEPT !.anchor = IF @ = NoSite THEN p ELSE @,
           !.rows = Put(@, p, IF s.anchor = NoSite THEN Inline ELSE Ref(s.anchor))]
Allocate(h, id) ==
  /\ s.phase = "walk" /\ h \in Handles \ DOMAIN s.handles
  /\ id \in StreamIDs /\ \A k \in DOMAIN s.handles : s.handles[k] # id
  /\ s' = [s EXCEPT !.handles = Put(@, h, id)]
Publish ==
  /\ s.phase = "walk" /\ DOMAIN s.handles = Handles
  /\ s' = [s EXCEPT !.phase = "published"]
Emit(p) ==
  /\ s.phase = "published" /\ p \in {Item, Copy} \ DOMAIN s.rows
  /\ s.anchor # NoSite
  /\ (p = Copy => Item \in DOMAIN s.rows)
  /\ s' = [s EXCEPT !.rows = Put(@, p, IF p = Item THEN Ref(s.anchor) ELSE Inline)]
Close(h) ==
  /\ s.phase = "published" /\ h \in Handles \ s.finished
  /\ (h = "items" => {Item, Copy} \subseteq DOMAIN s.rows)
  /\ s' = [s EXCEPT !.finished = @ \cup {h}]

Next == Suspend \/ Ping \/ Return \/ Publish
        \/ (\E p \in Branches : Visit(p))
        \/ (\E h \in Handles, id \in StreamIDs : Allocate(h, id))
        \/ (\E p \in {Item, Copy} : Emit(p))
        \/ (\E h \in Handles : Close(h))
Spec == Init /\ [][Next]_s

Site(p) == IF s.rows[p].kind = "inline" THEN p ELSE s.rows[p].payload

\* @ref LLP 0093#b12
AuthoredPaths ==
  /\ DOMAIN s.rows \subseteq Paths
  /\ DOMAIN s.handles \subseteq Handles
  /\ \A h \in DOMAIN s.handles : s.handles[h] \in StreamIDs
  /\ s.phase = "published" => Handles = DOMAIN s.handles
  /\ Copy \in DOMAIN s.rows => Item \in DOMAIN s.rows
  /\ "items" \in s.finished => {Copy, Item} \subseteq DOMAIN s.rows
  /\ s.rows # [p \in {} |-> NoSite] =>
       /\ s.anchor \in Branches \cap DOMAIN s.rows
       /\ s.rows[s.anchor].kind = "inline"
  /\ \A p \in DOMAIN s.rows :
       /\ Site(p) \in DOMAIN s.rows
       /\ s.rows[Site(p)].kind = "inline"
       /\ LET word == s.rows[Site(p)].payload IN
          [i \in 1..Len(word) |-> Decode(word[i])] = AuthoredValue
  /\ \A p, q \in DOMAIN s.rows :
       (Site(p) = Site(q)) <=> (AuthoredClass(p) = AuthoredClass(q))
  /\ \A h, k \in DOMAIN s.handles : (s.handles[h] = s.handles[k]) <=> (h = k)

AvailableIDs == StreamIDs \ {s.handles[h] : h \in DOMAIN s.handles}
Unwritten ==
  (Branches \ DOMAIN s.rows) \cup
  (IF s.anchor = NoSite THEN {}
   ELSE IF Item \notin DOMAIN s.rows THEN {Item} ELSE {Copy} \ DOMAIN s.rows)
Closable == (IF Copy \in DOMAIN s.rows THEN Handles ELSE {"empty"}) \ s.finished

\* Distinguish one attempt, one fresh handle, one authored visit and one end.
ProducerStep ==
  CASE s.phase = "pending" -> s' = [s EXCEPT !.phase = "ready"]
    [] s.phase = "ready" ->
         IF s.remaining = 0 THEN s' = [s EXCEPT !.phase = "walk"]
         ELSE s' = [s EXCEPT !.remaining = s.remaining - 1, !.phase = "pending"]
    [] s.phase = "walk" ->
         IF Handles = DOMAIN s.handles THEN s' = [s EXCEPT !.phase = "published"]
         ELSE \E h \in Handles \ DOMAIN s.handles, id \in AvailableIDs :
                s' = [s EXCEPT !.handles = Put(s.handles,h,id)]
    [] OTHER ->
         \/ \E h \in Closable : s' = [s EXCEPT !.finished = {h} \cup s.finished]
         \/ \E p \in Unwritten :
              /\ DOMAIN s'.rows = {p} \cup DOMAIN s.rows
              /\ s' = [s EXCEPT !.anchor = IF s.anchor = NoSite THEN p ELSE s.anchor,
                                !.rows = Put(s.rows,p,s'.rows[p])]

\* @ref LLP 0093#b12
ProducerProgress ==
  /\ s.remaining \in 0..Suspensions
  /\ s.phase \in {"ready", "pending", "walk", "published"}
  /\ s.phase \in {"walk", "published"} => s.remaining = 0
  /\ s.phase # "published" => s.finished = {} /\ DOMAIN s.rows = {}
  /\ ~ENABLED (Next /\ ~ProducerStep)
  /\ s.phase = "walk" =>
       \A h \in Handles \ DOMAIN s.handles, id \in AvailableIDs :
         ENABLED (Next /\ h \in DOMAIN s'.handles /\ s'.handles[h] = id)
  /\ s.phase = "published" =>
       /\ \A p \in Unwritten : ENABLED (Next /\ p \in DOMAIN s'.rows)
       /\ \A h \in Closable : ENABLED (Next /\ h \in s'.finished)
  /\ (s.phase \in {"ready", "pending"} =>
       /\ s.rows = [p \in {} |-> NoSite]
       /\ s.anchor = NoSite
       /\ DOMAIN s.handles = {})
  /\ (s.phase # "published" \/ s.finished # Handles \/ DOMAIN s.rows # Paths => ENABLED Next)
====
