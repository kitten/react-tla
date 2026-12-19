---- MODULE FlightTransportContract ----
\* @ref LLP 0093#b4
\* One successful logical response. Callers supply an immutable vector of
\* validated string tokens indexed by 0..Branches, with the label at 0.
EXTENDS Naturals
CONSTANT Branches
ASSUME Branches \in {1, 2}

Children == 1..Branches
Slots == 0..Branches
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

Initial(input) == [input |-> input, reserved |-> {0}, published |-> {},
                  received |-> {}, reads |-> {}, closed |-> FALSE, replay |-> FALSE]
Fulfilled(s,i) == i \in s.received \cap s.reads
Ready(s) == \A i \in Children : Fulfilled(s,i)
Complete(s) == s.closed /\ s.reads = Slots
Tree(s) == [i \in Slots |-> IF Fulfilled(s,i) THEN s.input[i] ELSE ""]
View(s) == [root |-> IF Fulfilled(s,0) THEN "fulfilled" ELSE "waiting",
            label |-> IF 0 \in s.received THEN s.input[0] ELSE "",
            branches |-> [i \in Children |->
              [kind |-> IF Fulfilled(s,i) THEN "fulfilled" ELSE "waiting",
               value |-> Tree(s)[i], ref |-> 0]],
            closed |-> s.closed]

\* Demand can follow a normal end. Replay keeps exactly the same response.
Enabled(s,e) ==
  LET i == e.slot IN
  CASE e.kind = "reserve" -> i \notin s.reserved
    [] e.kind = "publish" -> i \in s.reserved \ s.published
    [] e.kind = "feed" -> i \in s.published \ s.received /\ ~s.closed
    [] e = ReadRoot -> 0 \notin s.reads
    [] e.kind = "demand" -> Fulfilled(s,0) /\ i \notin s.reads
    [] e = Finish -> s.received = Slots /\ ~s.closed
    [] e = Again -> Complete(s) /\ ~s.replay
    [] OTHER -> FALSE

Apply(s,e) ==
  LET i == e.slot IN
  CASE e.kind = "reserve" -> [s EXCEPT !.reserved = @ \cup {i}]
    [] e.kind = "publish" -> [s EXCEPT !.published = @ \cup {i}]
    [] e.kind = "feed" -> [s EXCEPT !.received = @ \cup {i}]
    [] e = ReadRoot \/ e.kind = "demand" -> [s EXCEPT !.reads = @ \cup {i}]
    [] e = Finish -> [s EXCEPT !.closed = TRUE]
    [] e = Again -> [s EXCEPT !.received = {}, !.reads = {}, !.closed = FALSE, !.replay = TRUE]

Offer(s,e,t) == e \in Alphabet /\ Enabled(s,e) /\ t = Apply(s,e)
====
