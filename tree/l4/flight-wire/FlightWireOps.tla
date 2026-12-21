---- MODULE FlightWireOps ----
\* @ref LLP 0093#b10
EXTENDS Naturals, Sequences
VARIABLES s

\* Logical operations, not TCP fragments. The numbered keys identify
\* occurrences, not Flight IDs. 3..6 share one stream ID.
Root == 1
Target == 2
Start == 3
Item == 4
NextItem == 5
Terminal == 6
Ops == 1..6
NoValue == [kind |-> "undefined", value |-> ""]
Text(v) == [kind |-> "text", value |-> v]
Records == [gone : {NoValue}, keep : {Text("pear"), Text("plum")}]
EncodeLeaf(v) == IF v.kind = "undefined" THEN "$undefined" ELSE v.value
Raw(record) == [i \in Ops |->
  CASE i = Root -> [id |-> 0, ordinal |-> 1, kind |-> "outline", payload |-> Target]
    [] i = Target -> [id |-> 1, ordinal |-> 1, kind |-> "record", payload |-> [f \in DOMAIN record |-> EncodeLeaf(record[f])]]
    [] i = Start -> [id |-> 2, ordinal |-> 1, kind |-> "start", payload |-> ""]
    [] i = Item -> [id |-> 2, ordinal |-> 2, kind |-> "outline", payload |-> Target]
    [] i = NextItem -> [id |-> 2, ordinal |-> 3, kind |-> "array", payload |-> <<"$undefined">>]
    [] OTHER -> [id |-> 2, ordinal |-> 4, kind |-> "close", payload |-> ""]]

Prior(i) == {j \in Ops : s.raw[j].id = s.raw[i].id /\ s.raw[j].ordinal < s.raw[i].ordinal}
FieldKeys == {"gone", "keep"}
DecodeLeaf(token) == IF token = "$undefined" THEN NoValue ELSE Text(token)
ReviveRecord(r) == [k \in {f \in FieldKeys : r[f] # "$undefined"} |-> DecodeLeaf(r[k])]
ReviveArray(a) == [j \in 1..Len(a) |-> DecodeLeaf(a[j])]
Expected == [keep |-> s.authored.keep]
ExpectedItems == <<Expected, <<NoValue>>>>

Init == \E r \in Records :
  s = [authored |-> r, raw |-> Raw(r), sent |-> {}, received |-> {},
       demand |-> FALSE, target |-> <<>>, root |-> <<>>,
       opened |-> FALSE, closed |-> FALSE, ended |-> FALSE, items |-> <<>>]

\* Publish/feed track an immutable operation through the bridge. A received
\* outline retains its dependency rather than initializing on arrival.
Publish(i) == /\ i \notin s.sent /\ Prior(i) \subseteq s.sent
              /\ s' = [s EXCEPT !.sent = @ \cup {i}]
Feed(i) == /\ i \in s.sent \ s.received /\ Prior(i) \subseteq s.received
           /\ s' = [s EXCEPT !.received = @ \cup {i}]

TargetNeeded == (s.demand /\ Root \in s.received)
             \/ (s.opened /\ Item \in s.received)
Drain ==
  \/ /\ ~s.opened /\ Start \in s.received
     /\ s' = [s EXCEPT !.opened = TRUE]
  \/ /\ s.opened /\ Len(s.items) = 0 /\ Item \in s.received /\ Len(s.target) = 1
     /\ s' = [s EXCEPT !.items = Append(@, s.target[1])]
  \/ /\ Len(s.items) = 1 /\ NextItem \in s.received
     /\ s' = [s EXCEPT !.items = Append(@, ReviveArray(s.raw[NextItem].payload))]
  \/ /\ Len(s.items) = 2 /\ Terminal \in s.received /\ ~s.closed
     /\ s' = [s EXCEPT !.closed = TRUE]
Next ==
  \/ \E i \in Ops : Publish(i) \/ Feed(i)
  \/ /\ ~s.demand /\ s' = [s EXCEPT !.demand = TRUE]
  \/ /\ Len(s.target) = 0 /\ Target \in s.received /\ TargetNeeded
     /\ s' = [s EXCEPT !.target = <<ReviveRecord(s.raw[Target].payload)>>]
  \/ /\ s.demand /\ Root \in s.received /\ Len(s.target) = 1 /\ Len(s.root) = 0
     /\ s' = [s EXCEPT !.root = s.target]
  \/ Drain
  \/ /\ ~s.ended /\ s.received = Ops /\ s' = [s EXCEPT !.ended = TRUE]
Spec == Init /\ [][Next]_s
Done == s.ended /\ s.closed /\ Len(s.root) = 1

\* @ref LLP 0093#b9
ProjectedRoundTrip == (Len(s.target) = 1 => s.target[1] = Expected)
  /\ (Len(s.items) = 2 => s.items[2] = ExpectedItems[2])

\* The authored stream order does not depend on Raw or Prior.
Before(i) == Start..(i-1)
NeedsRecord == (Root \in s.received /\ s.demand) \/ (Item \in s.received /\ s.opened)

\* @ref LLP 0093#b10
DecodedNormalForm ==
  /\ s.raw = Raw(s.authored)
  /\ s.raw[Root].payload = Target /\ s.raw[Item].payload = Target
  /\ \A i \in Ops :
       /\ s.raw[i].kind = <<"outline", "record", "start", "outline", "array", "close">>[i]
       /\ s.raw[i].id = <<0,1,2,2,2,2>>[i]
       /\ s.raw[i].ordinal = <<1,1,1,2,3,4>>[i]
  /\ s.received \subseteq s.sent /\ s.sent \subseteq Ops
  /\ \A i \in s.sent : Before(i) \subseteq s.sent
  /\ \A i \in s.received : Before(i) \subseteq s.received
  /\ s.opened => Start \in s.received
  /\ Len(s.target) = 1 => Target \in s.received /\ NeedsRecord
  /\ Len(s.root) = 1 => s.demand /\ Root \in s.received /\ s.target = s.root
  /\ Len(s.items) > 0 => Item \in s.received /\ s.opened /\ Len(s.target) = 1
  /\ Len(s.items) = 2 => NextItem \in s.received
  /\ (Len(s.root) = 1 => s.root[1] = Expected)
  /\ s.items = SubSeq(ExpectedItems, 1, Len(s.items))
  /\ (s.closed => Len(s.items) = 2 /\ Terminal \in s.received)
  /\ (s.ended => s.received = Ops)
  /\ (Done => s.root[1] = Expected /\ s.items = ExpectedItems)

OneStep ==
  \/ \E i \in Ops \ s.sent : s' = [s EXCEPT !.sent = {i} \cup s.sent]
  \/ \E i \in Ops \ s.received : s' = [s EXCEPT !.received = {i} \cup s.received]
  \/ ~s.demand /\ [s EXCEPT !.demand = TRUE] = s'
  \/ ~s.opened /\ s' = [s EXCEPT !.opened = TRUE]
  \/ ~s.closed /\ s' = [s EXCEPT !.closed = TRUE]
  \/ ~s.ended /\ s' = [s EXCEPT !.ended = TRUE]
  \/ s.target = <<>> /\ Len(s'.target) = 1 /\ s' = [s EXCEPT !.target = s'.target]
  \/ s.root = <<>> /\ Len(s'.root) = 1 /\ s' = [s EXCEPT !.root = s'.root]
  \/ Len(s'.items) = 1 + Len(s.items) /\ s' = [s EXCEPT !.items = s'.items]

\* @ref LLP 0093#b10
CanFinish ==
  /\ ~Done => ENABLED (Next /\ s' # s)
  /\ ~ENABLED (Next /\ ~OneStep)
  /\ \A i \in Ops \ s.sent :
       Before(i) \subseteq s.sent => ENABLED (Next /\ i \in s'.sent)
  /\ \A i \in (s.sent \ s.received) :
       Before(i) \subseteq s.received => ENABLED (Next /\ i \in s'.received)
  /\ ~s.demand => ENABLED (Next /\ s'.demand)
  /\ ~s.ended /\ Ops = s.received => ENABLED (Next /\ s'.ended)
  /\ Start \in s.received /\ ~s.opened => ENABLED (Next /\ s'.opened)
  /\ NeedsRecord /\ Target \in s.received /\ s.target = <<>> => ENABLED (Next /\ Len(s'.target) = 1)
  /\ Root \in s.received /\ s.demand /\ s.target # <<>> /\ s.root = <<>> =>
       ENABLED (Next /\ Len(s'.root) = 1)
  /\ Item \in s.received /\ s.opened /\ s.target # <<>> /\ s.items = <<>> =>
       ENABLED (Next /\ Len(s'.items) = 1)
  /\ NextItem \in s.received /\ Len(s.items) = 1 => ENABLED (Next /\ Len(s'.items) = 2)
  /\ ~s.closed /\ Terminal \in s.received /\ Len(s.items) = 2 => ENABLED (Next /\ s'.closed)
====
