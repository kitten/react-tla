---- MODULE FlightTransportRefinement ----
\* @ref LLP 0093#b4
EXTENDS FlightWireContract
T == INSTANCE FlightTransportContract WITH Branches <- Branches

\* Map each independent client slot 1 back to its authored position.
Project(s) ==
  [input |-> s.input, reserved |-> s.server.used, published |-> Server!Sent(s.server),
   received |-> Ids(s.send.arrival),
   reads |-> (IF 0 \in s.send.clients[1].reads THEN {0} ELSE {})
              \cup {i \in Children : 1 \in s.send.clients[i].reads},
   closed |-> s.send.ended, replay |-> s.replayed]

\* @ref LLP 0093#b4
TransportRefinement ==
  LET p == Project(wire) IN
  /\ (events = 0 => p = T!Initial(wire.input))
  /\ T!View(p) = View(wire)
  /\ T!Ready(p) = Ready(wire)
  /\ T!Complete(p) = Complete(wire)
  /\ (Complete(wire) => T!Tree(p) = Tree(wire))
  /\ Alphabet = T!Alphabet
  /\ \A e \in Alphabet :
       /\ Enabled(wire,e) = T!Enabled(p,e)
       /\ (T!Enabled(p,e) /\ events < ExplorerBudget => ENABLED (Offer(wire,e,wire') /\ Next))
       /\ (Enabled(wire,e) => T!Offer(p,e,Project(Apply(wire,e))))
       \* Bind the offered successor before comparing it. Testing only the
       \* expected successor would admit an additional wrong event outcome.
       /\ ~ENABLED (T!Offer(p,e,wire') /\
            IF Enabled(wire,e) THEN wire' # Project(Apply(wire,e)) ELSE TRUE)
       /\ ~ENABLED (Offer(wire,e,wire') /\
            IF T!Enabled(p,e) THEN wire' # Apply(wire,e) ELSE TRUE)
====
