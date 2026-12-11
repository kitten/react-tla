---- MODULE FlightEvaluatedHostBridge ----
EXTENDS Naturals, Sequences

VARIABLE st

None == <<>>
Modes == {"use", "async", "lazy"}
Parents == {"section", "picture"}
Picture == st.parent = "picture"
Order == IF Picture THEN <<1, 0, 2>> ELSE <<0, 1>>
Owner == IF Picture THEN 1 ELSE 0
Target == Len(Order) - 1
Slot == IF Picture THEN 1 ELSE 0
RootReceived == Len(st.received) >= Len(Order) - 1
Format == IF Picture THEN 2 ELSE 0
Key == IF st.mode = "async" THEN "component" ELSE ""
Saved == <<Target, Key, st.implicit, Format, st.mode = "use">>
Restored == <<Owner, "", FALSE, Format>>
Leaf == <<IF Picture THEN "img" ELSE "b", "component,host", "$🍐", "ready",
          IF Picture THEN "/pear.png" ELSE "">>
Decoded == IF st.implicit THEN <<Leaf>> ELSE Leaf
RetryValue(frame) ==
  LET keyPath == IF st.mode = "async" THEN frame[2] ELSE "component"
      key == IF keyPath = "component" THEN "component,host" ELSE "host"
      leaf == [Leaf EXCEPT ![2] = key]
  IN IF frame[3] THEN <<leaf>> ELSE leaf
Unwrap(value) == IF st.implicit THEN value[1] ELSE value
Project(value) ==
  LET leaf == Unwrap(value) IN
  IF Picture THEN <<"picture", "source", leaf[1], leaf[3], leaf[4], leaf[5],
                    "/pear.webp", "image/webp", "">>
  ELSE <<"section", leaf[1], "i", leaf[3], leaf[4], leaf[5], "", "", "end">>

Init ==
  st = [mode |-> "", parent |-> "", implicit |-> FALSE,
        saved |-> None, restored |-> None, attempted |-> None,
        released |-> FALSE, payload |-> None, sent |-> None, received |-> None, prefix |-> FALSE,
        edge |-> None, demand |-> FALSE, root |-> FALSE, closed |-> FALSE,
        resolved |-> FALSE, initialized |-> None, mounted |-> FALSE,
        waited |-> FALSE, opened |-> "", fallback |-> FALSE, read |-> None, host |-> None]

Start(m, p, i) ==
  /\ st.mode = ""
  /\ m \in Modes /\ p \in Parents /\ i \in BOOLEAN
  /\ st' = [st EXCEPT !.mode = m, !.parent = p, !.implicit = i]

Save ==
  /\ st.mode \in Modes /\ st.saved = None
  /\ st' = [st EXCEPT !.saved = Saved]

Restore ==
  /\ st.saved # None /\ st.restored = None
  /\ st' = [st EXCEPT !.restored = Restored]

PublishRoot ==
  /\ st.restored # None /\ st.sent = None
  /\ st' = [st EXCEPT !.sent = SubSeq(Order, 1, Len(Order) - 1)]

Release ==
  /\ st.sent # None /\ ~st.released
  /\ st' = [st EXCEPT !.released = TRUE]

Attempt ==
  /\ st.released /\ st.attempted = None
  /\ st' = [st EXCEPT !.attempted = st.saved]

PublishChild ==
  /\ st.attempted # None /\ st.sent # Order
  /\ st' = [st EXCEPT !.sent = Append(@, st.attempted[1]), !.payload = RetryValue(st.attempted)]

Prefix ==
  /\ ~st.prefix /\ Len(st.received) < Len(st.sent)
  /\ st' = [st EXCEPT !.prefix = TRUE]

Receive(id) ==
  /\ Len(st.received) < Len(st.sent)
  /\ id = st.sent[Len(st.received) + 1]
  /\ st' = [st EXCEPT !.received = Append(@, id), !.prefix = FALSE]

Resolve ==
  /\ st.received = Order /\ ~st.resolved
  /\ st' = [st EXCEPT !.resolved = TRUE]

End ==
  /\ st.resolved /\ ~st.closed
  /\ st' = [st EXCEPT !.closed = TRUE]

Demand ==
  /\ st.mode \in Modes /\ ~st.demand
  /\ st' = [st EXCEPT !.demand = TRUE]

Bind ==
  /\ st.demand /\ RootReceived /\ st.edge = None
  /\ st' = [st EXCEPT !.edge = <<Owner, Slot, Target>>]

Deliver ==
  /\ st.edge # None /\ ~st.root
  /\ st' = [st EXCEPT !.root = TRUE]

Mount ==
  /\ st.root /\ ~st.mounted
  /\ st' = [st EXCEPT !.mounted = TRUE]

Wait ==
  /\ st.mounted /\ ~st.resolved /\ ~st.waited
  /\ st' = [st EXCEPT !.waited = TRUE]

Fallback ==
  /\ st.waited /\ st.read = None /\ ~st.fallback
  /\ st' = [st EXCEPT !.fallback = TRUE]

Open ==
  /\ st.mounted /\ st.resolved /\ st.opened = ""
  /\ st.waited => st.initialized # None
  /\ st' = [st EXCEPT !.opened = IF st.initialized = None THEN "resolved_model" ELSE "fulfilled"]

Initialize ==
  /\ st.resolved /\ st.edge # None /\ st.mounted /\ st.initialized = None
  /\ st.waited \/ st.opened = "resolved_model"
  /\ st' = [st EXCEPT !.initialized = st.payload]

Read ==
  /\ st.opened # "" /\ st.initialized # None /\ st.read = None
  /\ st' = [st EXCEPT !.read = st.initialized]

Commit ==
  /\ st.read # None /\ st.host = None
  /\ st' = [st EXCEPT !.host = Project(st.read)]

Producer == (\E m \in Modes, p \in Parents, i \in BOOLEAN: Start(m,p,i))
            \/ Save \/ Restore \/ PublishRoot \/ Release \/ Attempt \/ PublishChild
Transport == Prefix \/ (\E id \in {0, 1, 2}: Receive(id)) \/ Resolve \/ End
Decoder == Demand \/ Bind \/ Deliver \/ Initialize
Renderer == Mount \/ Wait \/ Fallback \/ Open \/ Read \/ Commit
Done == st.closed /\ st.host # None
Next == Producer \/ Transport \/ Decoder \/ Renderer \/ (Done /\ UNCHANGED st)
Spec == Init /\ [][Next]_st
        /\ WF_st(Producer) /\ WF_st(Transport) /\ WF_st(Decoder) /\ WF_st(Renderer)

\* @ref LLP 0248#b5 @invariant INV-HOSTBRIDGE-SAVED
Context ==
  /\ st.saved # None => st.saved = Saved
  /\ st.restored # None => st.restored = Restored
  /\ st.attempted # None => st.released /\ st.attempted = st.saved
  /\ st.payload # None => st.sent = Order /\ st.payload = Decoded
  /\ st.sent = SubSeq(Order, 1, Len(st.sent))
  /\ st.received = SubSeq(st.sent, 1, Len(st.received))

\* @ref LLP 0248#b6 @invariant INV-HOSTBRIDGE-READY
Ready ==
  /\ st.edge # None => st.demand /\ RootReceived /\ st.edge = <<Owner, Slot, Target>>
  /\ st.root => st.edge # None
  /\ st.resolved => st.received = Order
  /\ st.initialized # None => st.resolved /\ st.initialized = Decoded /\ (st.waited \/ st.opened = "resolved_model")
  /\ st.opened = "resolved_model" => st.resolved /\ ~st.waited
  /\ st.opened = "fulfilled" => st.initialized # None /\ st.waited
  /\ st.read # None => st.opened # "" /\ st.mounted /\ st.initialized # None /\ st.read = st.initialized
  /\ st.fallback => st.waited /\ st.mounted

\* @ref LLP 0248#b7 @invariant INV-HOSTBRIDGE-FACTOR
Factor ==
  st.host # None =>
    /\ st.read # None
    /\ st.host = IF Picture THEN <<"picture", "source", "img", "$🍐", "ready", "/pear.png",
                               "/pear.webp", "image/webp", "">>
                     ELSE <<"section", "b", "i", "$🍐", "ready", "", "", "", "end">>

\* @ref LLP 0248#b8
Service == <>Done
====
