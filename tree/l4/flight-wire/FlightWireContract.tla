---- MODULE FlightWireContract ----
\* @ref LLP 0093
\* React pin f732f2ad70f3334c7631b4cf7da413b0471521ea
\* packages/react-server/src/ReactFlightServer.js
\* packages/react-client/src/ReactFlightClient.js
\* packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js
\* packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js
EXTENDS Naturals, Sequences
CONSTANTS Branches, Atoms, DollarAtoms, ExplorerBudget
ASSUME Branches \in Nat /\ Branches > 0 /\ ExplorerBudget \in Nat
ASSUME Atoms # {} /\ DollarAtoms \subseteq Atoms
VARIABLES wire, events
Children == 1..Branches
Slots == 0..Branches
\* Independent string-valued slots only. This is not the Flight value graph.
\* The full round-trip contract does not promise shared backing buffers
\* or that a shared ordinary record remains shared.
\* Under ordinary-record projection (R-090), repeated successful top-level object-stream plain-array
\* items may lose only their shared identity when the authored walk supplies
\* no independent ordinary-model address for that array. Item boundaries,
\* order, content, completion and all other identity comparisons still apply.
\* Error and field projection uses generic Error-as-data content in production, not in development.
\* Error and field projection also permits omission of own enumerable string-keyed fields set to
\* undefined on plain records (R-087), not array positions or values.
\* This slice observes none of those qualifications. OrderIndependent is unchanged.
Inputs == [Slots -> Atoms]

\* Lexical abstraction of plain strings and Flight's doubled dollar prefix.
Encode(a) == IF a \in DollarAtoms THEN <<"$", a>> ELSE <<a>>
AtomRows == {[label |-> Encode(a), refs |-> <<>>] : a \in Atoms}
Decode(bytes) == IF Len(bytes) = 2 THEN bytes[2] ELSE bytes[1]
Frame(v) == [label |-> Encode(v[0]), refs |-> [i \in Children |-> i]]
Payload(v,i) == IF i = 0 THEN Frame(v) ELSE [label |-> Encode(v[i]), refs |-> <<>>]
Server == INSTANCE FlightServerContract WITH
  MaxSlots <- Branches+1, Values <- AtomRows \cup {Frame(v) : v \in Inputs},
  MaxEvents <- ExplorerBudget, response <- wire, events <- events
Client == INSTANCE FlightClientContract WITH
  MaxSlots <- 2, Values <- Atoms, Escaped <- DollarAtoms,
  MaxEvents <- ExplorerBudget, client <- wire, events <- events

Event(kind,i) == [kind |-> kind, slot |-> i]
Reserve(i) == Event("reserve",i)
Publish(i) == Event("publish",i)
Feed(i) == Event("feed",i)
ReadRoot == Event("root",0)
Demand(i) == Event("demand",i)
Finish == Event("end",0)
Again == Event("again",0)
Alphabet == {Reserve(i) : i \in Children} \cup {Publish(i) : i \in Slots}
  \cup {Feed(i) : i \in Slots} \cup {Demand(i) : i \in Children}
  \cup {ReadRoot, Finish, Again}

Fresh == [clients |-> [i \in Children |-> Client!Initial],
          arrival |-> <<>>, label |-> "", ended |-> FALSE]
Initial(v) == [input |-> v, server |-> Server!Initial, send |-> Fresh, first |-> [i \in Slots |-> ""], replayed |-> FALSE]
Ids(xs) == {xs[j] : j \in 1..Len(xs)}
RowAt(s,i) == LET xs == s.server.output IN
  xs[CHOOSE j \in 1..Len(xs) : xs[j].slot = i]
RootFor(i,frame) == Client!Row("reference",0,"",IF frame.refs[i] = i THEN 1 ELSE 0)
ChildFor(i,s) ==
  LET bytes == RowAt(s,i).value.label IN
    Client!Row(IF Len(bytes) = 2 THEN "escaped" ELSE "model",1,Decode(bytes),0)
Delivered(c,r) == [c EXCEPT !.rows[r.slot] = r,
  !.results[r.slot] = IF r.slot \in c.reads THEN Client!Decoded(r) ELSE @]
Read(c,i) == [c EXCEPT !.reads = @ \cup {i}, !.results[i] = Client!PendingResult(c,i)]
Complete(s) == s.send.ended /\ \A i \in Children : 1 \in s.send.clients[i].reads
Ready(s) == \A i \in Children : s.send.clients[i].results[1].kind = "fulfilled"
Tree(s) == [i \in Slots |-> IF i = 0 THEN s.send.label ELSE s.send.clients[i].results[1].value]
View(s) == [root |-> s.send.clients[1].results[0].kind, label |-> s.send.label,
            branches |-> [i \in Children |-> s.send.clients[i].results[1]],
            closed |-> s.send.ended]
Enabled(s,e) ==
  LET i == e.slot IN
  CASE e.kind = "reserve" -> i \notin s.server.used
    [] e.kind = "publish" -> i \in Server!Pending(s.server)
    [] e.kind = "feed" -> i \in Server!Sent(s.server) \ Ids(s.send.arrival) /\ ~s.send.ended
    [] e = ReadRoot -> 0 \notin s.send.clients[1].reads
    [] e.kind = "demand" -> Client!Visible(s.send.clients[i],1) /\ 1 \notin s.send.clients[i].reads
    [] e = Finish -> Ids(s.send.arrival) = Slots /\ ~s.send.ended
    [] e = Again -> Complete(s) /\ ~s.replayed
    [] OTHER -> FALSE

Reserved(s,i) == [s.server EXCEPT !.used = @ \cup {i}]
Settled(s,i) == [s.server EXCEPT !.outcome[i] = "value", !.values[i] = Payload(s.input,i)]
Emitted(s,i) == [Settled(s,i) EXCEPT !.output =
  Append(@, Server!Event("value",i,Payload(s.input,i)))]
Apply(s,e) ==
  LET i == e.slot
      cs == s.send.clients IN
  CASE e.kind = "reserve" -> [s EXCEPT !.server = Reserved(s,i)]
    [] e.kind = "publish" -> [s EXCEPT !.server = Emitted(s,i)]
    [] e.kind = "feed" ->
      IF i = 0
      THEN LET f == RowAt(s,0).value IN
        [s EXCEPT !.send.arrival = Append(@,0), !.send.label = Decode(f.label),
                  !.send.clients = [j \in Children |-> Delivered(cs[j],RootFor(j,f))]]
      ELSE [s EXCEPT !.send.arrival = Append(@,i),
                     !.send.clients[i] = Delivered(cs[i],ChildFor(i,s))]
    [] e = ReadRoot -> [s EXCEPT !.send.clients = [j \in Children |-> Read(cs[j],0)]]
    [] e.kind = "demand" -> [s EXCEPT !.send.clients[i] = Read(cs[i],1)]
    [] e = Finish -> [s EXCEPT !.server.phase = "closed", !.send.ended = TRUE,
                              !.send.clients = [j \in Children |-> [cs[j] EXCEPT !.closed = TRUE]]]
    [] e = Again -> [s EXCEPT !.first = Tree(s), !.replayed = TRUE, !.send = Fresh]

\* Offer does not consume the cfg exploration counter.
Offer(s,e,t) == e \in Alphabet /\ Enabled(s,e) /\ t = Apply(s,e)
LeafStep(s,e,t) ==
  LET i == e.slot IN
  /\ (e.kind \in {"reserve","publish"} => t.send = s.send)
  /\ (e.kind \notin {"reserve","publish","end"} => t.server = s.server)
  /\ (i \in Children /\ e.kind \in {"feed","demand"} =>
        \A j \in Children \ {i} : t.send.clients[j] = s.send.clients[j])
  /\ CASE e.kind = "reserve" -> Server!Offer(s.server,Server!Event("reserve",i,""),t.server)
       [] e.kind = "publish" ->
         /\ Server!Offer(s.server,Server!Event("value",i,Payload(s.input,i)),Settled(s,i))
         /\ Server!Offer(Settled(s,i),Server!Event("emit",i,Payload(s.input,i)),t.server)
       [] e.kind = "feed" ->
         IF i = 0 THEN \A j \in Children :
           Client!Offer(s.send.clients[j],Client!Deliver(RootFor(j,RowAt(s,0).value)),t.send.clients[j])
         ELSE Client!Offer(s.send.clients[i],Client!Deliver(ChildFor(i,s)),t.send.clients[i])
       [] e = ReadRoot -> \A j \in Children :
         Client!Offer(s.send.clients[j],Client!Read(0),t.send.clients[j])
       [] e.kind = "demand" -> Client!Offer(s.send.clients[i],Client!Read(1),t.send.clients[i])
       [] e = Finish ->
         /\ (s.server.phase = "closed" \/ Server!Offer(s.server,Server!Signal("end"),t.server))
         /\ \A j \in Children : Client!Offer(s.send.clients[j],Client!End,t.send.clients[j])
       [] e = Again -> t.send = Fresh

Init == \E v \in Inputs : wire = Initial(v) /\ events = 0
Next == events < ExplorerBudget /\ events' = events+1
        /\ \E e \in Alphabet : Offer(wire,e,wire')
Spec == Init /\ [][Next]_<<wire,events>>

\* @ref LLP 0093#b1 @invariant INV-WIRE
RoundTrip == Complete(wire) => Ready(wire) /\ Tree(wire) = wire.input

\* Tree here is the completed decoded label/slot projection, not rendered DOM.
\* @ref LLP 0093#b2 @invariant INV-WIRE
OrderIndependent == Complete(wire) /\ wire.replayed =>
  Ready(wire) /\ Tree(wire) = wire.first

\* @ref LLP 0093#b3
LeafRefinement == \A e \in Alphabet :
  Enabled(wire,e) => LeafStep(wire,e,Apply(wire,e))

\* @ref LLP 0093#b4
Progress ==
  /\ (~(Complete(wire) /\ wire.replayed) => \E e \in Alphabet : Enabled(wire,e))
  /\ (events < ExplorerBudget =>
       \A e \in Alphabet : Enabled(wire,e) => ENABLED (Offer(wire,e,wire') /\ Next))
\* @ref LLP 0093#b4
Exhaustive == events = ExplorerBudget => Complete(wire) /\ wire.replayed
====
