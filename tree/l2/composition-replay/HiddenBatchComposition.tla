---- MODULE HiddenBatchComposition ----
EXTENDS Naturals, Sequences

CONSTANT Depth
VARIABLE h

A == INSTANCE ActivityContract WITH MaxDepth <- 0, MaxChanges <- 0, Changes <- {}, observation <- h
Identity(value) == value
Add(value, action) == value + action
U == INSTANCE UseReducerContract WITH Initialize <- Identity, Reduce <- Add

VisiblePath == [i \in 1..Depth |-> "visible"]
Owner == 1
Key == <<"parent", "key", "type">>
Argument == 4
Words == IF Depth = 2 THEN {<<1>>} ELSE {<<1, 2>>, <<2, 1>>}
EmptyPhases == [layout |-> <<>>, passive |-> <<>>]

Init ==
  \E boundary \in 1..Depth, site \in {"layout", "passive"}, input \in Words :
    h = [pc |-> "visible", boundary |-> boundary, site |-> site, input |-> input,
         modes |-> VisiblePath, shown |-> TRUE, owner |-> Owner, value |-> Argument,
         publications |-> <<[owner |-> Owner, value |-> Argument]>>,
         callbacks |-> EmptyPhases, disconnect |-> EmptyPhases,
         receipt |-> <<>>, admitted |-> <<>>, entries |-> <<>>]

Record(state, site) ==
  LET callback == [site |-> site, kind |-> "cleanup", owner |-> state.owner]
  IN [state EXCEPT !.callbacks[site] = <<callback.kind>>,
                   !.receipt = IF site = h.site
                               THEN [callback |-> callback, actions |-> h.input] ELSE @]

Hide ==
  /\ h.pc = "visible"
  /\ h' = Record([h EXCEPT !.pc = "disconnect", !.modes[h.boundary] = "hidden", !.shown = FALSE],
                 "layout")

Disconnect ==
  /\ h.pc = "disconnect"
  /\ LET post == Record(h, "passive")
     IN h' = [post EXCEPT !.pc = "hidden", !.disconnect = post.callbacks]

RECURSIVE Accumulate(_, _)
Accumulate(value, actions) ==
  IF actions = <<>> THEN value ELSE Accumulate(value + Head(actions), Tail(actions))

Body ==
  /\ h.pc = "hidden"
  /\ ~h.shown /\ A!Display(h.modes, h.shown)
  /\ LET batch == IF h.receipt.callback.owner = h.owner THEN h.receipt.actions ELSE <<>>
         result == Accumulate(h.value, batch)
     IN h' = [h EXCEPT !.pc = "reveal", !.admitted = batch, !.value = result,
                      !.entries = Append(@, [owner |-> h.owner, value |-> result])]

Reveal ==
  /\ h.pc = "reveal"
  /\ h' = [h EXCEPT !.pc = "done", !.modes = VisiblePath, !.shown = TRUE,
                     !.callbacks = [layout |-> <<"setup">>, passive |-> <<"setup">>],
                     !.publications = Append(@, [owner |-> h.owner, value |-> h.value])]

Next == Hide \/ Disconnect \/ Body \/ Reveal
Spec == Init /\ [][Next]_h /\ WF_h(Next)

\* @ref LLP 0467#b1
RetainedBatch ==
  /\ h.owner = Owner /\ h.publications[1] = [owner |-> Owner, value |-> Argument]
  /\ h.site \in {"layout", "passive"} /\ h.boundary \in 1..Depth /\ h.input \in Words
  /\ (h.pc \in {"visible", "done"} => h.shown /\ h.modes = VisiblePath)
  /\ (h.pc = "visible" => h.callbacks = EmptyPhases)
  /\ (h.pc = "disconnect" =>
       h.callbacks = [layout |-> <<"cleanup">>, passive |-> <<>>])
  /\ (h.pc \in {"visible", "disconnect"} => h.disconnect = EmptyPhases)
  /\ (h.pc \in {"hidden", "reveal"} => h.callbacks = h.disconnect)
  /\ (h.pc = "done" => h.disconnect = [layout |-> <<"cleanup">>, passive |-> <<"cleanup">>])
  /\ IF h.pc = "visible" \/ (h.pc = "disconnect" /\ h.site = "passive")
     THEN h.receipt = <<>>
     ELSE /\ h.receipt.callback = [site |-> h.site, kind |-> "cleanup", owner |-> h.owner]
          /\ h.receipt.actions = h.input
  /\ IF h.pc \in {"reveal", "done"}
     THEN /\ h.admitted = h.receipt.actions
          /\ h.entries = <<[owner |-> h.owner, value |-> h.value]>>
          /\ A!Retain(Argument, h.admitted, h.value)
     ELSE /\ h.value = Argument /\ h.admitted = <<>> /\ h.entries = <<>>
  /\ U!Mount(Argument, FALSE, <<>>, h.publications[1].value)
  /\ A!Display(h.modes, h.shown)
  /\ A!Lifetime(Key, Key, h.publications[1].owner, h.owner, {})
  /\ (h.pc \in {"disconnect", "hidden", "reveal"} =>
       /\ ~h.shown
       /\ h.modes = [VisiblePath EXCEPT ![h.boundary] = "hidden"])
  /\ (h.pc \in {"hidden", "reveal"} =>
       A!Effects(TRUE, h.modes, h.disconnect.layout, h.disconnect.passive))
  /\ (h.pc # "done" => Len(h.publications) = 1)
  /\ (h.pc = "done" =>
       LET published == h.publications[2]
           before == h.publications[1].value
       IN /\ A!Effects(FALSE, h.modes, h.callbacks.layout, h.callbacks.passive)
          /\ published.owner = h.owner
          /\ A!Retain(before, h.receipt.actions, published.value)
          /\ h.admitted = h.receipt.actions
          /\ U!Dispatch(h.receipt.callback.site, before, h.admitted, published.value,
                         Len(h.entries), Len(h.publications) - 1)
          /\ h.entries = <<published>>)

\* @ref LLP 0467#b1
CleanupOrder ==
  [][ /\ UNCHANGED <<h.boundary, h.site, h.input>>
      /\ <<h.pc, h'.pc>> \in {<<"visible", "disconnect">>, <<"disconnect", "hidden">>,
                                <<"hidden", "reveal">>, <<"reveal", "done">>}
    ]_h

\* @ref LLP 0467#b8
EnabledTurn == h.pc = "done" \/ ENABLED Next

\* @ref LLP 0467#b8
Serviced == <>(h.pc = "done")
====
