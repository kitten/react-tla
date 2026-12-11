---- MODULE FlightPictureLazy ----
EXTENDS Naturals, Sequences

VARIABLE st

None == <<>>
Order == <<1, 0, 2>>
Owner == <<"picture", "parent", "$1">>
Edge == <<"source", "sibling", "$L2">>
Leaf == <<"img", "component,host", "$🍐", "/pear.png">>
Host == <<"/pear.webp", "image/webp", "ready", "$🍐", "/pear.png">>
Paths == <<"picture", "source", "img">>
Modes == {"use", "async", "lazy"}

Init ==
  st = [mode |-> "", sent |-> <<>>, received |-> <<>>, prefix |-> FALSE,
        owner |-> None, edge |-> None, closed |-> FALSE, demanded |-> FALSE,
        root |-> FALSE, released |-> FALSE, mounted |-> FALSE,
        fallback |-> FALSE, child |-> None, read |-> None,
        paths |-> None, host |-> None]

Start(m) ==
  /\ st.mode = "" /\ m \in Modes
  /\ st' = [st EXCEPT !.mode = m]

PublishRoot ==
  /\ st.mode \in Modes /\ st.sent = None
  /\ st' = [st EXCEPT !.sent = <<1, 0>>, !.owner = Owner, !.edge = Edge]

Release ==
  /\ st.sent = <<1, 0>> /\ ~st.released
  /\ st' = [st EXCEPT !.released = TRUE]

PublishChild ==
  /\ st.released /\ st.sent = <<1, 0>>
  /\ st' = [st EXCEPT !.sent = Append(@, 2), !.child = Leaf]

Prefix ==
  /\ ~st.prefix /\ Len(st.received) < Len(st.sent)
  /\ st' = [st EXCEPT !.prefix = TRUE]

Receive(id) ==
  /\ Len(st.received) < Len(st.sent)
  /\ id = st.sent[Len(st.received) + 1]
  /\ st' = [st EXCEPT !.received = Append(@, id), !.prefix = FALSE]

Demand ==
  /\ st.mode \in Modes /\ ~st.demanded
  /\ st' = [st EXCEPT !.demanded = TRUE]

Deliver ==
  /\ st.demanded /\ Len(st.received) >= 2 /\ ~st.root
  /\ st' = [st EXCEPT !.root = TRUE]

Mount ==
  /\ st.root /\ ~st.mounted
  /\ st' = [st EXCEPT !.mounted = TRUE]

Fallback ==
  /\ st.mounted /\ Len(st.received) = 2 /\ ~st.fallback
  /\ st' = [st EXCEPT !.fallback = TRUE]

Read ==
  /\ st.root /\ st.received = Order /\ st.read = None
  /\ st' = [st EXCEPT !.read = st.child]

Commit ==
  /\ st.mounted /\ st.received = Order /\ st.paths = None
  /\ st' = [st EXCEPT !.paths = <<st.owner[1], st.edge[1], st.child[1]>>,
                    !.host = <<"/pear.webp", "image/webp", "ready", st.child[3], st.child[4]>>]

End ==
  /\ st.received = Order /\ ~st.closed
  /\ st' = [st EXCEPT !.closed = TRUE]

Producer == (\E m \in Modes: Start(m)) \/ PublishRoot \/ Release \/ PublishChild
Transport == Prefix \/ (\E id \in {0, 1, 2}: Receive(id)) \/ End
Reader == Demand \/ Deliver \/ Read
Renderer == Mount \/ Fallback \/ Commit
Done == st.closed /\ st.read # None /\ st.paths # None
Next == Producer \/ Transport \/ Reader \/ Renderer \/ (Done /\ UNCHANGED st)

Spec == Init /\ [][Next]_st
        /\ WF_st(Producer) /\ WF_st(Transport) /\ WF_st(Reader) /\ WF_st(Renderer)

\* @ref LLP 0248#b3 @invariant INV-PICTURELAZY-OWNERS
Owners ==
  /\ st.sent = SubSeq(Order, 1, Len(st.sent))
  /\ st.received = SubSeq(st.sent, 1, Len(st.received))
  /\ st.sent # None => st.owner = Owner /\ st.edge = Edge
  /\ st.child # None => st.sent = Order /\ st.released /\ st.child = Leaf
  /\ st.closed => st.received = Order

\* @ref LLP 0248#b3 @invariant INV-PICTURELAZY-READS
Reads ==
  /\ st.root => st.demanded /\ Len(st.received) >= 2
  /\ st.read # None => st.root /\ st.received = Order /\ st.read = Leaf

\* @ref LLP 0248#b3 @invariant INV-PICTURELAZY-HOST
Observed ==
  /\ st.fallback => st.mounted /\ st.root
  /\ st.paths # None =>
       st.mounted /\ st.received = Order /\ st.paths = Paths /\ st.host = Host

\* @ref LLP 0248#b4
Service == <>Done
====
