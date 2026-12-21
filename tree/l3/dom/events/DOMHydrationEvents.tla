---- MODULE DOMHydrationEvents ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea
\* ReactDOMEventListener.js:157-235; ReactDOMEventReplaying.js:152-310,386-515.
EXTENDS DOMHydrationEventContract, Naturals, Sequences
CONSTANTS Kinds, Budget
VARIABLES host, inputs, slot, log
vars == <<host, inputs, slot, log>>
Empty == [id |-> 0, waiting |-> FALSE]
Boundary == "boundary"
Hydration == INSTANCE DOMHydration
Tree == <<[id |-> Boundary, parent |-> "root", kind |-> "!", text |-> "$"],
           [id |-> "end", parent |-> "root", kind |-> "!", text |-> "/$"]>>
Notice == [op |-> "commitHydratedSuspenseInstance", a |-> Boundary, arg |-> "",
           result |-> "", bound |-> FALSE, retained |-> <<Boundary, "end", "root">>]


Init ==
  /\ host = Hydration!Initial(Tree)
  /\ inputs = <<>>
  /\ slot = Empty
  /\ log = <<>>

Result(id, kind, stage) == [id |-> id, kind |-> kind, stage |-> stage]
Commit == [host EXCEPT !.committed = {Boundary}]


Receive(kind, syncSucceeds) ==
  LET id == Len(inputs) + 1
      blocked == Boundary \notin host.committed
      outcome == Disposition(kind, blocked, syncSucceeds)
  IN /\ inputs' = Append(inputs, Result(id, kind, outcome))
     /\ CASE outcome = "queue" ->
              /\ slot' = [id |-> id, waiting |-> TRUE]
              /\ UNCHANGED <<host, log>>
          [] OTHER ->
              /\ slot' = IF kind \in {"mouseover", "mouseout"} THEN Empty
                 ELSE IF outcome = "sync" THEN [slot EXCEPT !.waiting = FALSE] ELSE slot
              /\ IF outcome = "sync" THEN Hydration!Step(Tree, Commit, Notice, host') ELSE host' = host
              /\ log' = IF outcome \in {"deliver", "sync"}
                         THEN Append(log, Result(id, kind, "native")) ELSE log

Hydrate == /\ Boundary \notin host.committed /\ host' = Commit
           /\ UNCHANGED <<inputs, slot, log>>

Notify ==
  /\ Boundary \in host.committed
  /\ Boundary \notin host.closed
  /\ Hydration!Step(Tree, host, Notice, host')
  /\ slot' = [slot EXCEPT !.waiting = FALSE]
  /\ UNCHANGED <<inputs, log>>

Replay ==
  /\ slot.id > 0
  /\ ~slot.waiting
  /\ Notified(host, Boundary)
  /\ log' = Append(log, Result(slot.id, "mouseover", "replay"))
  /\ slot' = Empty
  /\ UNCHANGED <<host, inputs>>

Next == Hydrate \/ Notify \/ Replay
  \/ (Len(inputs) < Budget /\ \E k \in Kinds, success \in BOOLEAN : Receive(k, success))
Spec == Init /\ [][Next]_vars

\* Check the explorer against the input and pre-event blocker, including
\* the absence of a native delivery when the attempt stays blocked.
Admitted(k, success) ==
  LET id == Len(inputs) + 1
      expected == CASE Boundary \in host.committed -> "deliver"
                    [] k = "click" -> IF success THEN "sync" ELSE "stop"
                    [] k = "mouseover" -> "queue"
                    [] OTHER -> "drop"
      native == expected \in {"sync", "deliver"}
  IN /\ inputs' = Append(inputs, [id |-> id, kind |-> k, stage |-> expected])
     /\ log' = (IF native THEN Append(log, [id |-> id, kind |-> k, stage |-> "native"]) ELSE log)
     /\ (IF expected = "sync" THEN Hydration!Step(Tree, Commit, Notice, host')
         ELSE host' = host)

Admission(k, success) ==
  /\ ENABLED (Receive(k, success) /\ Next /\ Admitted(k, success))
  /\ ~ENABLED (Receive(k, success) /\ Next /\ ~Admitted(k, success))

\* Check every possible successor in addition to the individual availability
\* probes. With no input the only operations are commit, notice and replay.
Handoff ==
  IF inputs' # inputs
    THEN Len(inputs) < Budget /\ \E k \in Kinds, s \in BOOLEAN : Admitted(k,s)
    ELSE CASE Boundary \notin host.committed ->
                host' = [host EXCEPT !.committed = {Boundary}] /\ UNCHANGED <<slot, log>>
           [] Boundary \notin host.closed ->
                /\ Hydration!Step(Tree, host, Notice, host')
                /\ slot' = [slot EXCEPT !.waiting = FALSE]
                /\ log' = log
           [] OTHER ->
                /\ slot.id > 0 /\ ~slot.waiting
                /\ host' = host /\ slot' = Empty
                /\ log' = Append(log, [id |-> slot.id, kind |-> "mouseover", stage |-> "replay"])

\* @ref LLP 0310#b1
BlockedDiscrete ==
  /\ (Len(inputs) < Budget /\ "click" \in Kinds =>
       \A success \in BOOLEAN : Admission("click", success))
  /\ \A i \in DOMAIN log: log[i].kind = "click" =>
       /\ log[i].stage = "native"
       /\ inputs[log[i].id].stage \in {"deliver", "sync"}

\* @ref LLP 0310#b2
ReplayAfterNotice ==
  /\ (Init => host = Hydration!Initial(Tree) /\ host.committed = {} /\ host.closed = {}
              /\ inputs = <<>> /\ slot = Empty /\ log = <<>>)
  /\ Notified(host, Boundary) = (Boundary \in host.closed)
  /\ ~ENABLED (Next /\ ~Handoff)
  /\ (Boundary \notin host.committed => ENABLED (Hydrate /\ Next /\ host' = Commit /\ UNCHANGED <<inputs, slot, log>>))
  /\ (Boundary \in host.committed \ host.closed =>
       ENABLED (Notify /\ Next /\ Hydration!Step(Tree, host, Notice, host') /\
                slot' = [slot EXCEPT !.waiting = FALSE] /\ UNCHANGED <<inputs, log>>))
  /\ (slot.id > 0 /\ Boundary \in host.closed =>
       ENABLED (Replay /\ Next /\ slot' = Empty /\ UNCHANGED <<host, inputs>> /\
                log' = Append(log, Result(slot.id, "mouseover", "replay"))))
  /\ \A i \in DOMAIN log:
       /\ log[i].id \in DOMAIN inputs
       /\ log[i].kind = inputs[log[i].id].kind
       /\ \A j \in 1..(i - 1): log[j].id # log[i].id
  /\ \A i \in DOMAIN log: log[i].stage = "replay" =>
       /\ Boundary \in host.closed
       /\ inputs[log[i].id].stage = "queue"

\* @ref LLP 0310#b2
LatestMouse ==
  /\ (Len(inputs) < Budget => \A k \in Kinds \ {"click"}, success \in BOOLEAN : Admission(k, success))
  /\ (slot.id = 0 => slot = Empty)
  /\ (slot.id # 0 => slot.id \in DOMAIN inputs /\ slot.waiting = (Boundary \notin host.closed))
  /\ \A i \in DOMAIN inputs :
       (slot.id = i) <=>
         /\ inputs[i].kind = "mouseover" /\ inputs[i].stage = "queue"
         /\ \A j \in (i + 1)..Len(inputs): inputs[j].kind \notin {"mouseover", "mouseout"}
         /\ \A j \in DOMAIN log: log[j].id # i
====
